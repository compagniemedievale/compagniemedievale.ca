import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

// Publishes the static export to the GitHub Pages branch (gh-pages) from CI:
//   node tools/gh-pages.ts deploy <artifact.tar>    replace the site root
//   node tools/gh-pages.ts preview <pr> <out-dir>  (re)publish pr-preview/pr-<pr>
//   node tools/gh-pages.ts cleanup <pr>            remove pr-preview/pr-<pr>
// Everything goes through a scratch clone of gh-pages — never the main
// checkout, whose node_modules and build caches must not leak into the deploy
// tree. The CI deploy (ci.yml) and the PR previews (preview.yml) share the
// branch, so a push that loses a race with another writer is retried on a
// fresh clone.
//
// Requires: SITE_URL (the repository clone URL) and git credentials for it
// (the workflows route pushes through gh's credential helper), plus the
// runner's default GITHUB_SHA.

function env(name: string): string {
  const value = process.env[name];
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const siteUrl = env('SITE_URL');
const commitSha = env('GITHUB_SHA');

const [command, ...args] = process.argv.slice(2);
const siteDir = resolve('site');

function run(command: string, argv: string[], cwd?: string): number {
  return spawnSync(command, argv, { cwd, stdio: 'inherit' }).status ?? 1;
}

function git(argv: string[], cwd = siteDir): void {
  assert.equal(run('git', argv, cwd), 0, `git ${argv.join(' ')}`);
}

function ghPagesBranchExists(): boolean {
  return run('git', ['ls-remote', '--exit-code', '--heads', siteUrl, 'gh-pages']) === 0;
}

function prepareScratchClone(): void {
  rmSync(siteDir, { recursive: true, force: true });
  if (ghPagesBranchExists()) {
    git(['clone', '--quiet', '--depth=1', '--branch', 'gh-pages', siteUrl, siteDir], '.');
  } else {
    mkdirSync(siteDir);
    git(['init', '--quiet', '--initial-branch=gh-pages']);
    git(['remote', 'add', 'origin', siteUrl]);
  }
  git(['config', 'user.name', 'github-actions[bot]']);
  git(['config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com']);
}

// true: done — published, or nothing to publish. false: the push lost a race
// with another gh-pages writer; the caller retries on a fresh clone.
function commitAndPush(message: string): boolean {
  git(['add', '-A']);
  if (run('git', ['diff', '--cached', '--quiet'], siteDir) === 0) {
    process.stdout.write('Nothing to publish — gh-pages is already current.\n');
    return true;
  }
  git(['commit', '--quiet', '--message', message]);
  return run('git', ['push', '--quiet', 'origin', 'gh-pages'], siteDir) === 0;
}

function publish(message: string, mutate: () => void): void {
  for (let attempt = 1; ; attempt++) {
    prepareScratchClone();
    mutate();
    if (commitAndPush(message)) return;
    assert.ok(attempt < 3, `gh-pages push lost its race ${attempt} times`);
    process.stdout.write('Push lost a race on gh-pages — retrying on a fresh clone.\n');
  }
}

function deployMain(tarPath: string): void {
  publish(`Deploy ${commitSha.slice(0, 7)} to GitHub Pages`, () => {
    // Replace the site root wholesale; keep the PR previews and the Jekyll
    // opt-out marker.
    for (const entry of readdirSync(siteDir)) {
      if (entry === '.git' || entry === 'pr-preview' || entry === '.nojekyll') {
        continue;
      }
      rmSync(join(siteDir, entry), { recursive: true, force: true });
    }
    assert.equal(
      run('tar', ['--extract', '--file', resolve(tarPath), '--directory', siteDir]),
      0,
      'extract the Pages artifact',
    );
    // Branch-based Pages runs Jekyll unless told not to — Jekyll skips
    // _next/, which is the entire static export's asset tree.
    writeFileSync(join(siteDir, '.nojekyll'), '');
  });
}

function deployPreview(prNumber: number, sourceDir: string): void {
  publish(`Preview PR #${prNumber} @ ${commitSha.slice(0, 7)}`, () => {
    const previewDir = join(siteDir, 'pr-preview', `pr-${prNumber}`);
    mkdirSync(join(siteDir, 'pr-preview'), { recursive: true });
    rmSync(previewDir, { recursive: true, force: true });
    cpSync(resolve(sourceDir), previewDir, { recursive: true });
    writeFileSync(join(siteDir, '.nojekyll'), '');
  });
}

function cleanupPreview(prNumber: number): void {
  // No branch, or no folder for this PR: the scratch clone comes up with
  // nothing to change and publish() no-ops cleanly.
  publish(`Remove preview of PR #${prNumber}`, () => {
    rmSync(join(siteDir, 'pr-preview', `pr-${prNumber}`), {
      recursive: true,
      force: true,
    });
  });
}

function parsePrNumber(value: string | undefined): number {
  const prNumber = Number(value);
  assert.ok(
    Number.isInteger(prNumber) && prNumber > 0,
    `Invalid PR number: ${String(value)}`,
  );
  return prNumber;
}

switch (command) {
  case 'deploy': {
    const tarPath = args[0];
    assert.ok(tarPath, 'Usage: gh-pages.ts deploy <artifact.tar>');
    deployMain(tarPath);
    break;
  }
  case 'preview': {
    const prNumber = parsePrNumber(args[0]);
    const sourceDir = args[1];
    assert.ok(sourceDir, 'Usage: gh-pages.ts preview <pr-number> <out-dir>');
    deployPreview(prNumber, sourceDir);
    break;
  }
  case 'cleanup': {
    cleanupPreview(parsePrNumber(args[0]));
    break;
  }
  default:
    throw new Error(`Unknown command: ${String(command)}`);
}
