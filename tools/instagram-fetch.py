#!/usr/bin/env python3
"""Fetch the club's recent Instagram posts anonymously, for tools/instagram-sync.ts.

Instaloader reads the public profile @lacompagniemedievale with no login and no
API key — the same anonymous route the hand-frozen gallery was assembled with
(see docs/photos.md). Nothing here takes a credential: if Instagram answers
with a login wall or a 429, the run fails loudly with a non-zero status and the
orchestrator keeps the previous manifest, so the site never depends on us
getting through.

The script downloads the images the gallery might use, re-encodes them through
the club's pipeline (long edge <= 1400 px, EXIF dropped, progressive JPEG),
measures each one, and writes a report the orchestrator turns into a manifest.
Deciding which photos are published is the orchestrator's job, not this
script's: here we only gather facts.

Usage:
    python3 tools/instagram-fetch.py --out <dir> --report <file> [--posts N]
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path

import instaloader
from PIL import Image, ImageFilter, ImageOps

# Same pipeline as the photos the club already publishes (docs/photos.md): the
# long edge never passes 1400 px, metadata is dropped, the JPEG is progressive.
MAX_DIMENSION = 1400
JPEG_QUALITY = 82

# Measurements run on small copies: only the shares matter.
GREY_SIZE = 320
COLOUR_SIZE = 160
# How dark a pixel counts as "ink" for the dark-field measure.
DARK_LIMIT = 40
# How strong a local contrast counts as an edge, for the line-art measure.
EDGE_LIMIT = 60

DEFAULT_USERNAME = "lacompagniemedievale"
DEFAULT_POSTS = 40
# Upper bound on the listing walk. The gallery never reaches past the newest
# few posts; the walk exists to prove a post is gone, not to archive the
# account, and the club's account is small (a few dozen posts). The cap keeps
# an account that grows without bound from running past the job's timeout.
DEFAULT_MAX_WALK = 400


def measure(image: Image.Image) -> dict[str, float | int]:
    """Three cheap signals that separate the club's posters from its photographs.

    A session plan is a dark table on a black field: most pixels are near-black
    (darkShare). An announcement card is a flat bright field: one colour holds
    most of the image (modalShare). A room map or an engraved plate is line art
    over a few tints: sharp edges and few distinct colours at once (edgeShare
    with colours). The thresholds, their calibration against the club's own
    corpus, and why a misread stays harmless are in docs/photos.md.
    """
    grey = image.convert("L")
    grey.thumbnail((GREY_SIZE, GREY_SIZE))
    histogram = grey.histogram()
    total = sum(histogram) or 1
    dark_share = sum(histogram[:DARK_LIMIT]) / total

    low = grey.filter(ImageFilter.MinFilter(3))
    high = grey.filter(ImageFilter.MaxFilter(3))
    spans = [
        high_pixel - low_pixel
        for low_pixel, high_pixel in zip(low.get_flattened_data(), high.get_flattened_data())
    ]
    edge_share = sum(1 for span in spans if span > EDGE_LIMIT) / (len(spans) or 1)

    small = image.copy()
    small.thumbnail((COLOUR_SIZE, COLOUR_SIZE))
    pixels = (small.width * small.height) or 1
    palette = small.quantize(colors=32, method=Image.MEDIANCUT).convert("RGB")
    counts = palette.getcolors(pixels) or [(0, (0, 0, 0))]
    modal_share = max(count for count, _ in counts) / pixels
    colours = len(
        {
            (pixel[0] >> 3, pixel[1] >> 3, pixel[2] >> 3)
            for pixel in small.get_flattened_data()
        }
    )

    return {
        "darkShare": round(dark_share, 4),
        "modalShare": round(modal_share, 4),
        "edgeShare": round(edge_share, 4),
        "colours": colours,
    }


def process(loader: instaloader.Instaloader, url: str, dest: Path) -> dict[str, object]:
    """Download one image and write the club's re-encoded copy of it."""
    response = loader.context.get_raw(url)
    source = Image.open(BytesIO(response.content))
    # exif_transpose bakes the orientation into the pixels, then dropping the
    # image metadata leaves no EXIF, no GPS and no credit behind.
    source = ImageOps.exif_transpose(source).convert("RGB")

    long_edge = max(source.size)
    if long_edge > MAX_DIMENSION:
        scale = MAX_DIMENSION / long_edge
        size = (max(1, round(source.width * scale)), max(1, round(source.height * scale)))
        source = source.resize(size, Image.LANCZOS)

    source.save(dest, "JPEG", quality=JPEG_QUALITY, optimize=True, progressive=True)

    return {
        "file": str(dest),
        "width": source.width,
        "height": source.height,
        **measure(source),
    }


def media_id(stamp: str, index: int | None) -> str:
    """Stable id of one image, the same shape instaloader named the originals."""
    return stamp if index is None else f"{stamp}_{index}"


def collect(
    loader: instaloader.Instaloader,
    username: str,
    want: int,
    out: Path,
    max_walk: int,
) -> dict:
    """Every post on the account, newest first; images for the newest `want`.

    The full walk is the point: the orchestrator drops a gallery photo whose
    post has disappeared from the account, and it can only tell "deleted" from
    "older than the window" if the walk reached the end of the account.
    Instagram reports no post count to an anonymous reader, so the walk says so
    itself: `complete` is true only when the profile listing was exhausted. A
    walk cut short — a rate limit, a dropped connection, or the `max_walk` cap
    — still reports the newest posts so they can be published, but marks itself
    incomplete and the orchestrator then removes nothing. The cap only exists
    so an account that grows without bound cannot run past the job's timeout.
    """
    profile = instaloader.Profile.from_username(loader.context, username)
    posts: list[dict] = []
    complete = False

    try:
        for post in profile.get_posts():
            if len(posts) >= max_walk:
                print(f"Walk capped at {max_walk} posts", file=sys.stderr)
                break
            stamp = post.date_utc.strftime("%Y-%m-%d_%H-%M-%S_UTC")
            record: dict = {
                "shortcode": post.shortcode,
                "date": post.date_utc.strftime("%Y-%m-%d"),
                "url": f"https://www.instagram.com/p/{post.shortcode}/",
                "caption": "",
                "media": [],
            }
            posts.append(record)
            print(
                f"  {len(posts):3d} {post.shortcode} {record['date']}",
                file=sys.stderr,
                flush=True,
            )

            # Older posts carry identity only — enough to prove they still exist.
            if len(posts) > want:
                continue

            record["caption"] = post.caption or ""
            if post.typename == "GraphSidecar":
                nodes = list(post.get_sidecar_nodes())
                entries = [
                    (media_id(stamp, index), node.is_video, node.display_url)
                    for index, node in enumerate(nodes, 1)
                ]
            else:
                entries = [(media_id(stamp, None), post.is_video, post.url)]

            for item_id, is_video, url in entries:
                # A video has no still we could put in a gallery; it is reported
                # as skipped so the orchestrator knows the post exists.
                if is_video:
                    record["media"].append({"id": item_id, "kind": "video"})
                    continue
                dest = out / f"{item_id}.jpg"
                record["media"].append(
                    {"id": item_id, "kind": "image", **process(loader, url, dest)}
                )
        else:
            # The for-else runs when the listing was exhausted, not when the
            # cap broke out of it.
            complete = True
    except instaloader.exceptions.ConnectionException as error:
        # A rate limit or a dropped connection mid-listing: keep what we have.
        print(f"Listing cut short: {error}", file=sys.stderr)

    return {"username": username, "posts": posts, "complete": complete}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", required=True, help="directory for the fetched images")
    parser.add_argument("--report", required=True, help="JSON report to write")
    parser.add_argument("--username", default=DEFAULT_USERNAME)
    parser.add_argument("--posts", type=int, default=DEFAULT_POSTS)
    parser.add_argument(
        "--max-walk",
        type=int,
        default=DEFAULT_MAX_WALK,
        help="stop listing after this many posts (a walk that stops is reported as incomplete)",
    )
    args = parser.parse_args()

    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)

    loader = instaloader.Instaloader(
        quiet=True,
        download_pictures=False,
        download_videos=False,
        download_video_thumbnails=False,
        download_geotags=False,
        download_comments=False,
        save_metadata=False,
        max_connection_attempts=2,
        request_timeout=60.0,
    )

    print(f"Fetching @{args.username} (newest {args.posts} posts, anonymous)", file=sys.stderr)
    collected = collect(loader, args.username, args.posts, out, args.max_walk)
    posts = collected["posts"]
    if not posts:
        print(f"@{args.username} returned no posts", file=sys.stderr)
        return 1

    report = {
        "username": collected["username"],
        "fetchedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "complete": collected["complete"],
        "posts": posts,
    }
    Path(args.report).write_text(json.dumps(report, ensure_ascii=False, indent=1) + "\n")

    images = sum(1 for post in posts for item in post["media"] if item["kind"] == "image")
    print(
        f"Reported {len(posts)} posts ({'complete walk' if report['complete'] else 'CUT SHORT'}), "
        f"{images} images",
        file=sys.stderr,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
