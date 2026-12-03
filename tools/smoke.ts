import assert from 'node:assert/strict';
import { setTimeout } from 'node:timers/promises';

const url = process.argv[2];
const revision = process.env.GITHUB_SHA;
assert.ok(
  url,
  'Usage: yarn smoke https://compagniemedievale.github.io/compagniemedievale.ca/',
);
assert.ok(revision, 'Set GITHUB_SHA to the deployed commit to verify the live revision.');

const deadline = Date.now() + 120_000;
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
    assert.ok(html.includes('<main>') && html.includes('<h1>'));

    const assets = [
      ...html.matchAll(/(?:src|href)="(\/compagniemedievale\.ca\/_next\/[^"?#]+)/g),
    ];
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
