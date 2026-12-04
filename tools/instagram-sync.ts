// Rafraîchit la galerie du club depuis son compte Instagram public.
//
//   node tools/instagram-sync.ts [--posts N] [--dry-run]
//
// La récolte (tools/instagram-fetch.py) lit @lacompagniemedievale sans compte
// ni clé ; ce script en tire le manifeste publié, public/photos/manifest.json,
// et les fichiers de public/photos/ que la galerie sert. Les décisions — quelles
// photos entrent, ce qui sort, ce qui est écarté — vivent dans lib/photo-sync.ts,
// où elles sont testées ; ici, on ne fait que les entrées-sorties.
//
// Une récolte qui échoue (Instagram renvoie 429, 401, un mur de connexion) ne
// casse rien : le manifeste précédent reste en place, la commande sort en 0
// avec un avertissement, et le site continue de servir la dernière bonne
// galerie. Les règles complètes sont dans docs/photos.md.

import { spawn } from 'node:child_process';
import {
  cpSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  buildManifest,
  emptyManifest,
  parseExclusionList,
  parseFetchReport,
  parseManifest,
} from '../lib/photo-sync.ts';
import type { ExclusionList, Manifest } from '../lib/photo-sync.ts';

const photosDir = resolve('public/photos');
const manifestPath = join(photosDir, 'manifest.json');
const exclusionsPath = resolve('docs/photo-exclusions.json');
const fetchScript = resolve('tools/instagram-fetch.py');

// La galerie de l'accueil : douze photos, deux au plus par publication, pour
// qu'un carrousel ne la remplisse pas à lui seul (un atelier en publie sept
// presque identiques) et que la galerie garde des scènes variées.
const defaultOptions = { maxPhotos: 12, maxPerPost: 2 };

type Options = { posts: number; dryRun: boolean };

function parseArgs(argv: string[]): Options {
  let posts = 40;
  let dryRun = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--posts') {
      index += 1;
      const value = Number(argv[index]);
      if (!Number.isInteger(value) || value <= 0) {
        throw new Error('--posts attend un entier positif.');
      }
      posts = value;
    } else {
      throw new Error(`Option inconnue : ${arg}`);
    }
  }

  return { posts, dryRun };
}

/**
 * Lit un JSON du dépôt. Un fichier absent rend `undefined` : c'est un cas
 * normal, pas une panne (le dépôt peut n'avoir ni manifeste ni liste
 * d'exclusion).
 */
function readJson(path: string): unknown {
  let source: string;
  try {
    source = readFileSync(path, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return undefined;
    }
    throw error;
  }

  return JSON.parse(source);
}

function runFetch(outDir: string, reportPath: string, posts: number): Promise<number> {
  return new Promise((done, fail) => {
    const child = spawn(
      'python3',
      [fetchScript, '--out', outDir, '--report', reportPath, '--posts', String(posts)],
      { stdio: ['ignore', 'inherit', 'inherit'] },
    );
    child.on('error', fail);
    child.on('close', (code) => done(code ?? 1));
  });
}

/** Fichiers du dossier des photos tels qu'ils sont sur le disque. */
function listPhotoFiles(): Set<string> {
  try {
    return new Set(readdirSync(photosDir));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return new Set();
    }
    throw error;
  }
}

/**
 * Liste l'exclusion tenue par le club. Un fichier illisible ou mal formé
 * arrête le rafraîchissement : publier malgré une liste d'exclusion abîmée
 * pourrait remettre en ligne une photo que le club a écartée exprès. Une liste
 * absente, elle, veut simplement dire que rien n'a encore été écarté.
 */
function readExclusions(): ExclusionList {
  const raw = readJson(exclusionsPath);

  return raw === undefined ? { excluded: [] } : parseExclusionList(raw);
}

/**
 * Manifeste publié. Absent, il veut dire une galerie jamais rafraîchie : la
 * première récolte la remplit.
 */
function readManifest(): Manifest {
  const raw = readJson(manifestPath);

  return raw === undefined ? emptyManifest : parseManifest(raw);
}

function describe(skipped: { reason: string }[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const entry of skipped) {
    counts[entry.reason] = (counts[entry.reason] ?? 0) + 1;
  }

  return counts;
}

async function main(): Promise<number> {
  const { posts, dryRun } = parseArgs(process.argv.slice(2));
  const workDir = mkdtempSync(join(tmpdir(), 'instagram-sync-'));

  try {
    const outDir = join(workDir, 'images');
    const reportPath = join(workDir, 'report.json');

    const code = await runFetch(outDir, reportPath, posts);
    if (code !== 0) {
      // Instagram a refusé la récolte (429, mur de connexion, panne réseau) :
      // la dernière bonne galerie reste en ligne, et rien n'échoue.
      process.stdout.write(
        `::warning::La récolte Instagram a échoué (code ${code}); la galerie publiée est conservée telle quelle.\n`,
      );
      return 0;
    }

    const report = parseFetchReport(JSON.parse(readFileSync(reportPath, 'utf8')));
    const previous = readManifest();
    const plan = buildManifest(
      report,
      previous,
      readExclusions(),
      listPhotoFiles(),
      defaultOptions,
    );

    const counts = describe(plan.skipped);
    process.stdout.write(
      `Récolte: ${report.posts.length} publications ${
        report.complete ? '(marche complète)' : "(MARCHE COUPÉE : rien n'est retiré)"
      }, ${plan.videos} vidéo(s) ignorée(s).\n` +
        `Galerie: ${plan.manifest.photos.length} photo(s), ${plan.added.length} ajout(s), ${plan.removed.length} retrait(s).\n`,
    );
    if (plan.skipped.length > 0) {
      process.stdout.write(
        `Écarté: ${Object.entries(counts)
          .map(([reason, count]) => `${count} ${reason}`)
          .join(', ')}.\n`,
      );
      for (const entry of plan.skipped) {
        process.stdout.write(
          `  - ${entry.id} (${entry.reason}${entry.detail === undefined ? '' : ` : ${entry.detail}`})\n`,
        );
      }
    }

    if (dryRun) {
      process.stdout.write('--dry-run: rien n’a été écrit.\n');
      return 0;
    }

    for (const copy of plan.copies) {
      cpSync(copy.source, join(photosDir, copy.file));
    }
    for (const file of plan.deleteFiles) {
      rmSync(join(photosDir, file), { force: true });
    }
    writeFileSync(manifestPath, `${JSON.stringify(plan.manifest, null, 2)}\n`, 'utf8');

    process.stdout.write(
      plan.added.length + plan.removed.length === 0
        ? 'La galerie est déjà à jour.\n'
        : 'Galerie mise à jour.\n',
    );
    return 0;
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  main()
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error: unknown) => {
      // Une panne inattendue (dépôt abîmé, droits) doit se voir : le workflow
      // échoue, mais le site publié reste la dernière bonne galerie.
      process.exitCode = 1;
      process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    });
}
