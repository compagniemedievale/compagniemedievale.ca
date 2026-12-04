// Rafraîchit les prochaines activités du club depuis son calendrier Google
// public.
//
//   node tools/events-sync.ts [--dry-run]
//
// Le flux ICS anonyme (lib/calendar.ts en construit l'adresse) devient le
// manifeste publié, public/events.json, que la page d'accueil lit pour la
// liste « Prochaines activités ». Les règles — combien d'activités, ce qui
// est gardé du calendrier — vivent dans lib/events-sync.ts et lib/ics.ts,
// où elles sont testées ; ici, on ne fait que les entrées-sorties.
//
// Une récolte qui échoue (flux injoignable, HTML au lieu d'un ICS) ne casse
// rien : le manifeste précédent reste en place, la commande sort en 0 avec
// un avertissement, et le site continue de servir la dernière bonne liste —
// jusqu'à sa garde de fraîcheur (7 jours), qui prend alors le relais.

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildCalendarIcsUrl, calendarConfig } from '../lib/calendar.ts';
import { buildManifest, emptyManifest, isEventsManifest } from '../lib/events-sync.ts';
import { upcomingFromIcs } from '../lib/ics.ts';

const manifestPath = resolve('public/events.json');

// La carte de l'accueil montre les cinq prochaines activités ; la
// synchronisation en retient un peu plus pour que le passage d'une
// activité n'attende pas la suivante.
const maxEvents = 8;

type Options = { dryRun: boolean };

function parseArgs(argv: string[]): Options {
  let dryRun = false;

  for (const arg of argv) {
    if (arg === '--dry-run') {
      dryRun = true;
    } else {
      throw new Error(`Option inconnue : ${arg}`);
    }
  }

  return { dryRun };
}

/** Lit le manifeste publié. Absent, il veut dire une liste jamais
 * rafraîchie : la première récolte la remplit. */
function readManifest(): ReturnType<typeof buildManifest> {
  try {
    const raw = JSON.parse(readFileSync(manifestPath, 'utf8')) as unknown;

    return isEventsManifest(raw) ? raw : emptyManifest;
  } catch {
    return emptyManifest;
  }
}

/** Le flux ICS du calendrier public, ou null si Google ne le sert pas. */
async function fetchIcs(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(20_000),
    });

    if (!response.ok) {
      process.stdout.write(`::warning::Le calendrier a répondu ${response.status}.\n`);
      return null;
    }

    const body = await response.text();

    // Un corps qui n'est pas un ICS (une page de connexion, une erreur
    // HTML) ne doit pas écraser la dernière bonne liste : il n'a pas la
    // forme d'un calendrier, il n'entre pas.
    if (!body.includes('BEGIN:VCALENDAR')) {
      process.stdout.write(
        '::warning::La réponse n’est pas un flux iCalendar ; le manifeste publié est conservé.\n',
      );
      return null;
    }

    return body;
  } catch (error) {
    process.stdout.write(
      `::warning::Le calendrier est injoignable (${
        error instanceof Error ? error.message : String(error)
      }) ; le manifeste publié est conservé.\n`,
    );

    return null;
  }
}

async function main(): Promise<number> {
  const { dryRun } = parseArgs(process.argv.slice(2));
  const url = buildCalendarIcsUrl(calendarConfig);
  const ics = await fetchIcs(url);

  if (ics === null) {
    return 0;
  }

  const now = Date.now();
  const manifest = buildManifest(
    upcomingFromIcs(ics, now, maxEvents),
    url,
    new Date(now).toISOString(),
    maxEvents,
  );

  process.stdout.write(
    `Calendrier lu : ${manifest.events.length} activité(s) à venir` +
      (manifest.events.length > 0
        ? `, la prochaine le ${manifest.events[0] ? new Date(manifest.events[0].start).toISOString().slice(0, 10) : ''}.`
        : '.'),
  );

  const previous = readManifest();
  const changed = JSON.stringify(previous.events) !== JSON.stringify(manifest.events);

  process.stdout.write(
    changed
      ? ' La liste change.\n'
      : ' La liste est inchangée — seul le jeton de fraîcheur est renouvelé.\n',
  );

  if (dryRun) {
    process.stdout.write('--dry-run : rien n’a été écrit.\n');
    return 0;
  }

  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  process.stdout.write('Manifeste mis à jour.\n');

  return 0;
}

if (import.meta.main) {
  main()
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error: unknown) => {
      // Une panne inattendue (dépôt abîmé, droits) doit se voir : le
      // workflow échoue, mais le site publié reste la dernière bonne liste.
      process.exitCode = 1;
      process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    });
}
