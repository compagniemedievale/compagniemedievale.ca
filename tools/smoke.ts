import assert from 'node:assert/strict';
import { setTimeout } from 'node:timers/promises';

const url = process.argv[2];
const revision = process.env.GITHUB_SHA;
assert.ok(
  url,
  'Usage: yarn smoke https://compagniemedievale.github.io/compagniemedievale.ca/',
);
assert.ok(revision, 'Set GITHUB_SHA to the deployed commit to verify the live revision.');

// Keep in sync with next.config.ts: the PR-preview workflow builds with
// NEXT_PUBLIC_BASE_PATH=/compagniemedievale.ca/pr-preview/pr-N and smoke
// checks the preview URL with the same variable set.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '/compagniemedievale.ca';
// Same env knob the cocktails repo uses: branch-based Pages builds go live
// asynchronously, so the CI smoke step allows a longer wait than the default.
const timeoutSeconds = Number(process.env.SMOKE_TIMEOUT_S ?? 120);
assert.ok(
  Number.isInteger(timeoutSeconds) && timeoutSeconds > 0,
  'SMOKE_TIMEOUT_S must be a positive integer.',
);
const assetPattern = new RegExp(`(?:src|href)="(${basePath}/_next/[^"?#]+)`, 'g');

const deadline = Date.now() + timeoutSeconds * 1_000;
let failure = 'No response received.';

while (Date.now() < deadline) {
  try {
    const response: Response = await fetch(`${url}?revision=${revision}`, {
      signal: AbortSignal.timeout(15_000),
      headers: { 'Cache-Control': 'no-cache' },
    });
    assert.equal(response.status, 200, 'The home page must return HTTP 200.');
    const html = await response.text();
    assert.ok(html.includes(`<meta name="build-revision" content="${revision}"`));
    assert.ok(html.includes('<html lang="fr"'));
    // The page carries its main landmark and heading; the class list varies
    // by route (home vs migrated pages), so only the tag itself is checked.
    assert.ok(html.includes('<main'));
    assert.ok(html.includes('<h1>'));

    const assets = [...html.matchAll(assetPattern)];
    assert.ok(assets.length > 0, 'The live page must reference project assets.');
    for (const [, asset] of assets) {
      const result = await fetch(new URL(asset, url), {
        method: 'HEAD',
        signal: AbortSignal.timeout(15_000),
      });
      assert.equal(result.status, 200, `Asset must be available: ${asset}`);
    }

    process.stdout.write(`Live site serves commit ${revision} with reachable assets.\n`);
    process.exit(0);
  } catch (error) {
    failure = error instanceof Error ? error.message : String(error);
  }
  await setTimeout(5_000);
}

throw new Error(`Live site verification failed: ${failure}`);
