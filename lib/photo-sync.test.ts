import { describe, expect, it } from 'vitest';
import {
  buildManifest,
  emptyManifest,
  fallbackAlt,
  fileNameFor,
  frenchDateOf,
  isGeneratedFile,
  isGraphic,
  parseExclusionList,
  parseManifest,
  shortCaption,
} from './photo-sync.ts';
import type {
  ExclusionList,
  FetchedImage,
  FetchedPost,
  FetchReport,
  Manifest,
  ManifestPhoto,
} from './photo-sync.ts';

// Identifiants réels du compte : instaloader nomme une image
// « 2026-06-15_01-48-38_UTC », et ajoute « _3 » à la troisième d'un carrousel.
// Le nom de fichier publié et le garde-fou des fichiers produits lisent tous
// les deux cette forme, donc des identifiants inventés ne les exerceraient pas.
function image(id: string, overrides: Partial<FetchedImage> = {}): FetchedImage {
  return {
    id,
    kind: 'image',
    file: `/tmp/fetch/${id}.jpg`,
    width: 1200,
    height: 900,
    darkShare: 0.1,
    modalShare: 0.05,
    edgeShare: 0.1,
    colours: 1500,
    ...overrides,
  };
}

function post(overrides: Partial<FetchedPost> & { shortcode: string }): FetchedPost {
  return {
    date: '2026-06-15',
    caption: 'Une pratique au parc.',
    url: `https://www.instagram.com/p/${overrides.shortcode}/`,
    media: [],
    ...overrides,
  };
}

function report(posts: FetchedPost[], complete = true): FetchReport {
  return {
    username: 'lacompagniemedievale',
    fetchedAt: '2026-12-04T12:00:00Z',
    complete,
    posts,
  };
}

function photo(id: string, overrides: Partial<ManifestPhoto> = {}): ManifestPhoto {
  return {
    id,
    date: '2025-08-03',
    postUrl: 'https://www.instagram.com/p/DM3_o-esdno/',
    file: '2025-08-03-dm3-o-esdno.jpg',
    width: 1200,
    height: 900,
    caption: 'Légende écrite à la main.',
    alt: 'Texte alternatif écrit à la main',
    ...overrides,
  };
}

function manifest(photos: ManifestPhoto[]): Manifest {
  return {
    syncedAt: '2026-12-04T00:00:00Z',
    source: 'https://www.instagram.com/lacompagniemedievale/',
    photos,
  };
}

const noExclusions: ExclusionList = { excluded: [] };
const options = { maxPhotos: 12, maxPerPost: 4 };
const noFiles: ReadonlySet<string> = new Set();

describe('poster detection', () => {
  it('keeps a photograph below every threshold', () => {
    expect(isGraphic(image('2026-06-15_01-48-38_UTC'))).toBe(false);
  });

  it('rejects a dark session plan', () => {
    expect(isGraphic(image('2026-06-15_01-48-38_UTC', { darkShare: 0.63 }))).toBe(true);
  });

  it('rejects a flat announcement card', () => {
    expect(isGraphic(image('2026-06-15_01-48-38_UTC', { modalShare: 0.41 }))).toBe(true);
  });

  it('rejects line art with few colours, the room map and the plates', () => {
    expect(
      isGraphic(image('2026-06-15_01-48-38_UTC', { edgeShare: 0.38, colours: 443 })),
    ).toBe(true);
  });

  it('keeps a busy photograph even with many edges', () => {
    // Une salle pleine peut avoir beaucoup de contours : c'est son nombre de
    // teintes qui la sauve.
    expect(
      isGraphic(image('2026-06-15_01-48-38_UTC', { edgeShare: 0.31, colours: 1646 })),
    ).toBe(false);
  });

  it('treats the threshold itself as a rejection, not a photo', () => {
    expect(isGraphic(image('2026-06-15_01-48-38_UTC', { darkShare: 0.45 }))).toBe(true);
    expect(isGraphic(image('2026-06-15_01-48-38_UTC', { modalShare: 0.3 }))).toBe(true);
    expect(
      isGraphic(image('2026-06-15_01-48-38_UTC', { edgeShare: 0.3, colours: 600 })),
    ).toBe(false);
  });
});

describe('captions', () => {
  it('keeps the first line and drops hashtags and web addresses', () => {
    const caption =
      'Pratique au parc Père-Marquette!\n\nhttps://example.org/x #HEMA #MTL';

    expect(shortCaption(caption)).toBe('Pratique au parc Père-Marquette!');
  });

  it('cuts a long first line at a word and marks the cut', () => {
    const result = shortCaption(`${'mot '.repeat(60)}fin`);

    expect(result.endsWith('…')).toBe(true);
    expect(result.length).toBeLessThanOrEqual(141);
    expect(result).not.toContain('  ');
  });

  it('cuts inside the limit when the line has no space at all', () => {
    expect(shortCaption('x'.repeat(200), 10)).toBe(`${'x'.repeat(10)}…`);
  });

  it('handles a caption with no text at all', () => {
    expect(shortCaption('#HEMA\n')).toBe('');
  });

  it('removes Markdown emphasis and squeezes spaces', () => {
    expect(shortCaption('Un *cours*   avancé')).toBe('Un cours avancé');
  });

  it('keeps a caption that fits exactly', () => {
    expect(shortCaption('Douze signes', 12)).toBe('Douze signes');
  });
});

describe('dates and fallbacks', () => {
  it('writes a publication date in French', () => {
    expect(frenchDateOf('2026-06-15')).toBe('15 juin 2026');
  });

  it('labels a photo the club has not described yet', () => {
    expect(fallbackAlt('2026-06-15')).toBe(
      'Photographie du club publiée sur Instagram le 15 juin 2026.',
    );
  });
});

describe('published file names', () => {
  it('builds a name from the date and the post code', () => {
    const target = post({ shortcode: 'DZlrKjpkTup' });

    expect(fileNameFor(target, image('2026-06-15_01-48-38_UTC'))).toBe(
      '2026-06-15-dzlrkjpktup.jpg',
    );
  });

  it('keeps the slide number of a carousel', () => {
    const target = post({ shortcode: 'DZlrKjpkTup' });

    expect(fileNameFor(target, image('2026-06-15_01-48-38_UTC_3'))).toBe(
      '2026-06-15-dzlrkjpktup-3.jpg',
    );
  });

  it('recognises the files it named itself, and only those', () => {
    expect(isGeneratedFile('2026-06-15-dzlrkjpktup-3.jpg')).toBe(true);
    expect(isGeneratedFile('2026-06-15-dzlrkjpktup.jpg')).toBe(true);
    // Les fichiers du club — portraits, photos de pages — ne sont jamais
    // touchés par le rafraîchissement.
    expect(isGeneratedFile('portrait-jeremi-cyr.jpg')).toBe(false);
    expect(isGeneratedFile('epee-longue-neige.jpg')).toBe(false);
    expect(isGeneratedFile('2026-06-15-dzlrkjpktup.png')).toBe(false);
  });

  it('turns a shortcode with an underscore into a URL-safe file name', () => {
    const target = post({ shortcode: 'DM3_o-esdno', date: '2025-08-03' });

    expect(fileNameFor(target, image('2025-08-03_01-45-45_UTC_5'))).toBe(
      '2025-08-03-dm3-o-esdno-5.jpg',
    );
    expect(isGeneratedFile('2025-08-03-dm3-o-esdno-5.jpg')).toBe(true);
    expect(isGeneratedFile('2025-08-03-dm3-o-esdno.jpg')).toBe(true);
  });
});

describe('building the next manifest', () => {
  it('publishes the newest photographs first', () => {
    const plan = buildManifest(
      report([
        post({
          shortcode: 'C_ZdF3usD_X',
          date: '2025-01-05',
          media: [image('2025-01-05_03-24-13_UTC')],
        }),
        post({
          shortcode: 'DZlrKjpkTup',
          date: '2026-06-15',
          media: [image('2026-06-15_01-48-38_UTC')],
        }),
      ]),
      emptyManifest,
      noExclusions,
      noFiles,
      options,
    );

    expect(plan.manifest.photos.map((entry) => entry.id)).toEqual([
      '2026-06-15_01-48-38_UTC',
      '2025-01-05_03-24-13_UTC',
    ]);
    expect(plan.manifest.syncedAt).toBe('2026-12-04T12:00:00Z');
    expect(plan.manifest.source).toBe('https://www.instagram.com/lacompagniemedievale/');
  });

  it('leaves the date alone when the gallery does not change', () => {
    // Sans cela, chaque récolte quotidienne réécrirait le fichier et ferait un
    // commit pour rien, alors que le workflow saute les journées sans
    // changement.
    const existing = photo('2026-06-15_01-48-38_UTC', {
      file: '2026-06-15-dzlrkjpktup.jpg',
    });
    const plan = buildManifest(
      report([
        post({ shortcode: 'DZlrKjpkTup', media: [image('2026-06-15_01-48-38_UTC')] }),
      ]),
      manifest([existing]),
      noExclusions,
      new Set([existing.file]),
      options,
    );

    expect(plan.manifest.syncedAt).toBe('2026-12-04T00:00:00Z');
  });

  it('moves the date when a photo enters the gallery', () => {
    const plan = buildManifest(
      report([
        post({ shortcode: 'DZlrKjpkTup', media: [image('2026-06-15_01-48-38_UTC')] }),
      ]),
      manifest([]),
      noExclusions,
      noFiles,
      options,
    );

    expect(plan.manifest.syncedAt).toBe('2026-12-04T12:00:00Z');
  });

  it('writes a caption and an alt for a photo the club has not described', () => {
    const plan = buildManifest(
      report([
        post({
          shortcode: 'DM3_o-esdno',
          date: '2025-08-03',
          caption: 'Un été occupé.\n#HEMA',
          media: [image('2025-08-03_01-45-45_UTC_5')],
        }),
      ]),
      emptyManifest,
      noExclusions,
      noFiles,
      options,
    );

    expect(plan.manifest.photos[0]).toMatchObject({
      file: '2025-08-03-dm3-o-esdno-5.jpg',
      caption: 'Un été occupé.',
      alt: 'Photographie du club publiée sur Instagram le 3 août 2025.',
    });
  });

  it('keeps the caption and the alt the club already wrote', () => {
    const existing = photo('2025-08-03_01-45-45_UTC_5', {
      file: '2025-08-03-dm3-o-esdno-5.jpg',
      caption: 'Texte du club.',
    });
    const plan = buildManifest(
      report([
        post({
          shortcode: 'DM3_o-esdno',
          date: '2025-08-03',
          caption: 'Une nouvelle légende Instagram.',
          media: [image('2025-08-03_01-45-45_UTC_5')],
        }),
      ]),
      manifest([existing]),
      noExclusions,
      new Set([existing.file]),
      options,
    );

    expect(plan.manifest.photos[0]).toMatchObject({
      file: existing.file,
      caption: 'Texte du club.',
      alt: existing.alt,
    });
    // Une photo déjà publiée garde son fichier : rien n'est recopié.
    expect(plan.copies).toEqual([]);
    expect(plan.added).toEqual([]);
  });

  it('copies only the files of the photos that are actually new', () => {
    const existing = photo('2025-08-03_01-45-45_UTC', {
      file: '2025-08-03-dm3-o-esdno.jpg',
    });
    const plan = buildManifest(
      report([
        post({
          shortcode: 'DM3_o-esdno',
          date: '2025-08-03',
          media: [image('2025-08-03_01-45-45_UTC_5'), image('2025-08-03_01-45-45_UTC')],
        }),
      ]),
      manifest([existing]),
      noExclusions,
      new Set([existing.file]),
      options,
    );

    expect(plan.copies).toEqual([
      {
        source: '/tmp/fetch/2025-08-03_01-45-45_UTC_5.jpg',
        file: '2025-08-03-dm3-o-esdno-5.jpg',
      },
    ]);
    expect(plan.added.map((entry) => entry.id)).toEqual(['2025-08-03_01-45-45_UTC_5']);
    // La photo déjà publiée passe avant la nouvelle du même carrousel, et
    // garde son fichier : elle n'est ni recopiée ni supprimée.
    expect(plan.manifest.photos.map((entry) => entry.id)).toEqual([
      '2025-08-03_01-45-45_UTC',
      '2025-08-03_01-45-45_UTC_5',
    ]);
    expect(plan.removed).toEqual([]);
    expect(plan.deleteFiles).toEqual([]);
  });

  it('keeps an already published photo even when the walk no longer names it', () => {
    // Une photo publiée et encore en ligne n'est pas retirée parce qu'une
    // récolte ne la nomme plus : sa publication est toujours là, et son post
    // peut simplement ne plus faire partie de la fenêtre téléchargée.
    const existing = photo('2025-08-03_01-45-45_UTC', {
      file: '2025-08-03-dm3-o-esdno.jpg',
    });
    const plan = buildManifest(
      report([
        post({
          shortcode: 'DM3_o-esdno',
          date: '2025-08-03',
          // Le carrousel ne renvoie plus que l'image 5 ; l'image déjà publiée
          // reste dans la galerie.
          media: [image('2025-08-03_01-45-45_UTC_5')],
        }),
      ]),
      manifest([existing]),
      noExclusions,
      new Set([existing.file]),
      options,
    );

    expect(plan.manifest.photos.map((entry) => entry.id)).toEqual([
      '2025-08-03_01-45-45_UTC_5',
      '2025-08-03_01-45-45_UTC',
    ]);
    expect(plan.removed).toEqual([]);
    expect(plan.deleteFiles).toEqual([]);
  });

  it('never deletes a file the club named itself', () => {
    const clubPhoto = photo('portrait_1', { file: 'portrait-jeremi-cyr.jpg' });
    const plan = buildManifest(
      report([
        post({ shortcode: 'DZlrKjpkTup', media: [image('2026-06-15_01-48-38_UTC')] }),
      ]),
      manifest([clubPhoto]),
      noExclusions,
      new Set([clubPhoto.file]),
      { maxPhotos: 1, maxPerPost: 1 },
    );

    expect(plan.removed.map((entry) => entry.id)).toEqual(['portrait_1']);
    expect(plan.deleteFiles).toEqual([]);
  });

  it('cleans up a generated file the manifest no longer names', () => {
    // Une récolte interrompue, ou un manifeste remis à zéro, laisserait un
    // fichier orphelin servi sous une adresse devinable alors que plus rien ne
    // le référence.
    const orphan = '2025-06-27-dlafrknvqzc.jpg';
    const plan = buildManifest(
      report([
        post({ shortcode: 'DZlrKjpkTup', media: [image('2026-06-15_01-48-38_UTC')] }),
      ]),
      emptyManifest,
      noExclusions,
      new Set([orphan, 'portrait-jeremi-cyr.jpg']),
      options,
    );

    expect(plan.deleteFiles).toEqual([orphan]);
  });

  it('drops a photo whose publication left the account', () => {
    const gone = photo('2025-07-22_15-07-09_UTC_1', {
      postUrl: 'https://www.instagram.com/p/DELETED123/',
      file: '2025-07-22-deleted123-1.jpg',
    });
    const stayed = photo('2025-08-03_01-45-45_UTC_5', {
      file: '2025-08-03-dm3-o-esdno-5.jpg',
    });
    const plan = buildManifest(
      report([post({ shortcode: 'DM3_o-esdno', date: '2025-08-03', media: [] })]),
      manifest([gone, stayed]),
      noExclusions,
      new Set([gone.file, stayed.file]),
      options,
    );

    expect(plan.manifest.photos.map((entry) => entry.id)).toEqual([
      '2025-08-03_01-45-45_UTC_5',
    ]);
    expect(plan.skipped).toContainEqual({
      id: '2025-07-22_15-07-09_UTC_1',
      reason: 'deleted',
      detail: 'DELETED123',
    });
    // Le fichier d'une publication supprimée ne reste pas servi.
    expect(plan.deleteFiles).toEqual(['2025-07-22-deleted123-1.jpg']);
  });

  it('does not call a photo deleted when the walk of the account was cut short', () => {
    // Une récolte interrompue ne prouve rien : la publication peut simplement
    // se trouver hors de la fenêtre parcourue.
    const kept = photo('2025-07-22_15-07-09_UTC_1', {
      file: '2025-07-22-deleted123-1.jpg',
    });
    const plan = buildManifest(
      report([post({ shortcode: 'DM3_o-esdno', media: [] })], false),
      manifest([kept]),
      noExclusions,
      new Set([kept.file]),
      options,
    );

    expect(plan.manifest.photos.map((entry) => entry.id)).toEqual([
      '2025-07-22_15-07-09_UTC_1',
    ]);
    expect(plan.skipped).toEqual([]);
  });

  it('keeps a photo whose post sits outside the downloaded window', () => {
    const older = photo('2020-02-27_19-17-28_UTC', {
      postUrl: 'https://www.instagram.com/p/B9FO3-2HQ57/',
      file: '2020-02-27-b9fo3-2hq57.jpg',
    });
    const plan = buildManifest(
      report([
        post({ shortcode: 'DZlrKjpkTup', date: '2026-06-15', media: [] }),
        post({ shortcode: 'B9FO3-2HQ57', date: '2020-02-27', media: [] }),
      ]),
      manifest([older]),
      noExclusions,
      new Set([older.file]),
      options,
    );

    expect(plan.manifest.photos.map((entry) => entry.id)).toEqual([
      '2020-02-27_19-17-28_UTC',
    ]);
  });

  it('keeps a photo whose address the manifest cannot parse', () => {
    const odd = photo('2019-09-15_22-18-23_UTC', {
      postUrl: 'https://www.instagram.com/lacompagniemedievale/',
      file: '2019-09-15-b2csapoa9t9.jpg',
    });
    const plan = buildManifest(
      report([post({ shortcode: 'DM3_o-esdno', media: [] })]),
      manifest([odd]),
      noExclusions,
      new Set([odd.file]),
      options,
    );

    expect(plan.manifest.photos.map((entry) => entry.id)).toEqual([
      '2019-09-15_22-18-23_UTC',
    ]);
  });

  it('drops a photo whose file disappeared from public/photos/', () => {
    const missing = photo('2019-09-15_22-18-23_UTC', {
      file: '2019-09-15-b2csapoa9t9.jpg',
    });
    const plan = buildManifest(
      report([post({ shortcode: 'DM3_o-esdno', media: [] })]),
      manifest([missing]),
      noExclusions,
      noFiles,
      options,
    );

    expect(plan.manifest.photos).toEqual([]);
    expect(plan.skipped).toContainEqual({
      id: '2019-09-15_22-18-23_UTC',
      reason: 'missing-file',
      detail: '2019-09-15-b2csapoa9t9.jpg',
    });
  });

  it('skips session plans and announcement cards, and says so', () => {
    const plan = buildManifest(
      report([
        post({
          shortcode: 'DZlrKjpkTup',
          media: [
            image('2026-06-15_01-48-38_UTC_1'),
            image('2026-06-15_01-48-38_UTC_2', { darkShare: 0.63 }),
            image('2026-06-15_01-48-38_UTC_3', { modalShare: 0.41 }),
          ],
        }),
      ]),
      emptyManifest,
      noExclusions,
      noFiles,
      options,
    );

    expect(plan.manifest.photos.map((entry) => entry.id)).toEqual([
      '2026-06-15_01-48-38_UTC_1',
    ]);
    expect(plan.skipped).toContainEqual({
      id: '2026-06-15_01-48-38_UTC_2',
      reason: 'poster',
    });
    expect(plan.skipped).toContainEqual({
      id: '2026-06-15_01-48-38_UTC_3',
      reason: 'poster',
    });
  });

  it('honours the exclusion list, by image and by whole publication', () => {
    const exclusions: ExclusionList = {
      excluded: [
        { id: '2025-07-28_02-57-47_UTC_7', reason: 'mineur identifiable' },
        { shortcode: 'DMorHViMT50', reason: 'mineur identifiable' },
      ],
    };
    const plan = buildManifest(
      report([
        post({
          shortcode: 'DM3_o-esdno',
          media: [image('2025-08-03_01-45-45_UTC_5'), image('2025-07-28_02-57-47_UTC_7')],
        }),
        post({
          shortcode: 'DMorHViMT50',
          date: '2025-07-28',
          media: [image('2025-07-28_02-57-47_UTC_2')],
        }),
      ]),
      emptyManifest,
      exclusions,
      noFiles,
      options,
    );

    expect(plan.manifest.photos.map((entry) => entry.id)).toEqual([
      '2025-08-03_01-45-45_UTC_5',
    ]);
    expect(plan.skipped).toContainEqual({
      id: '2025-07-28_02-57-47_UTC_7',
      reason: 'excluded',
      detail: 'DM3_o-esdno',
    });
    expect(plan.skipped).toContainEqual({
      id: '2025-07-28_02-57-47_UTC_2',
      reason: 'excluded',
      detail: 'DMorHViMT50',
    });
  });

  it('removes a photo the club excludes after it was published', () => {
    const published = photo('2025-07-28_02-57-47_UTC_7', {
      file: '2025-07-28-dmorhvimt50-7.jpg',
    });
    const exclusions: ExclusionList = {
      excluded: [{ id: '2025-07-28_02-57-47_UTC_7', reason: 'mineur identifiable' }],
    };
    const plan = buildManifest(
      report([post({ shortcode: 'DM3_o-esdno', media: [] })]),
      manifest([published]),
      exclusions,
      new Set([published.file]),
      options,
    );

    expect(plan.manifest.photos).toEqual([]);
    expect(plan.deleteFiles).toEqual(['2025-07-28-dmorhvimt50-7.jpg']);
  });

  it('takes at most a few slides from one carousel', () => {
    const plan = buildManifest(
      report([
        post({
          shortcode: 'DM3_o-esdno',
          media: [
            image('2025-08-03_01-45-45_UTC_1'),
            image('2025-08-03_01-45-45_UTC_2'),
            image('2025-08-03_01-45-45_UTC_3'),
          ],
        }),
      ]),
      emptyManifest,
      noExclusions,
      noFiles,
      { maxPhotos: 12, maxPerPost: 2 },
    );

    expect(plan.manifest.photos.map((entry) => entry.id)).toEqual([
      '2025-08-03_01-45-45_UTC_1',
      '2025-08-03_01-45-45_UTC_2',
    ]);
    expect(plan.skipped).toContainEqual({
      id: '2025-08-03_01-45-45_UTC_3',
      reason: 'extra',
      detail: 'DM3_o-esdno',
    });
  });

  it('caps the gallery, newest first, and reports what fell out', () => {
    const older = photo('2020-02-27_19-17-28_UTC', {
      file: '2020-02-27-b9fo3-2hq57.jpg',
    });
    const plan = buildManifest(
      report([
        post({ shortcode: 'DZlrKjpkTup', media: [image('2026-06-15_01-48-38_UTC')] }),
      ]),
      manifest([older]),
      noExclusions,
      new Set([older.file]),
      { maxPhotos: 1, maxPerPost: 4 },
    );

    expect(plan.manifest.photos.map((entry) => entry.id)).toEqual([
      '2026-06-15_01-48-38_UTC',
    ]);
    expect(plan.removed.map((entry) => entry.id)).toEqual(['2020-02-27_19-17-28_UTC']);
    expect(plan.skipped).toContainEqual({
      id: '2020-02-27_19-17-28_UTC',
      reason: 'extra',
    });
  });

  it('counts videos instead of publishing a still the account never gave', () => {
    const plan = buildManifest(
      report([
        post({
          shortcode: 'DTt3Gabglt_',
          media: [
            { id: '2026-01-20_02-59-09_UTC', kind: 'video' },
            image('2026-01-20_02-59-09_UTC_1'),
          ],
        }),
      ]),
      emptyManifest,
      noExclusions,
      noFiles,
      options,
    );

    expect(plan.videos).toBe(1);
    expect(plan.manifest.photos.map((entry) => entry.id)).toEqual([
      '2026-01-20_02-59-09_UTC_1',
    ]);
  });
});

describe('reading the published files', () => {
  const valid: Manifest = {
    syncedAt: '2026-12-04T12:00:00Z',
    source: 'https://www.instagram.com/lacompagniemedievale/',
    photos: [
      {
        id: '2026-06-15_01-48-38_UTC',
        date: '2026-06-15',
        postUrl: 'https://www.instagram.com/p/DZlrKjpkTup/',
        file: '2026-06-15-dzlrkjpktup.jpg',
        width: 1400,
        height: 1400,
        caption: 'Une pratique.',
        alt: 'Escrimeurs au gymnase',
      },
    ],
  };

  it('accepts the manifest the refresh writes', () => {
    expect(parseManifest(valid)).toEqual(valid);
  });

  it('trims the values it reads', () => {
    const padded = structuredClone(valid);
    padded.source = '  https://example.org/  ';

    expect(parseManifest(padded).source).toBe('https://example.org/');
  });

  it.each([
    ['a manifest without a photo list', {}],
    ['a photo that is not an object', { ...valid, photos: ['x'] }],
    ['a manifest without its date', { ...valid, syncedAt: '' }],
    ['a manifest without its source', { ...valid, source: '   ' }],
    ['a photo without an id', { ...valid, photos: [{ ...valid.photos[0], id: 3 }] }],
    ['a photo without a date', { ...valid, photos: [{ ...valid.photos[0], date: '' }] }],
    [
      'a photo without a post address',
      { ...valid, photos: [{ ...valid.photos[0], postUrl: 1 }] },
    ],
    ['a photo without a file', { ...valid, photos: [{ ...valid.photos[0], file: '' }] }],
    ['a photo without a width', { ...valid, photos: [{ ...valid.photos[0], width: 0 }] }],
    [
      'a photo with a negative width',
      { ...valid, photos: [{ ...valid.photos[0], width: -4 }] },
    ],
    [
      'a photo whose height is not a number',
      { ...valid, photos: [{ ...valid.photos[0], height: '900' }] },
    ],
    [
      'a photo without a caption',
      { ...valid, photos: [{ ...valid.photos[0], caption: '' }] },
    ],
    ['a photo without an alt', { ...valid, photos: [{ ...valid.photos[0], alt: ' ' }] }],
  ])('refuses %s, and says which field', (_label, broken) => {
    expect(() => parseManifest(broken)).toThrow(/manifeste|photo|Champ/iu);
  });
});

describe('reading the exclusion list', () => {
  it('accepts an entry by image or by publication', () => {
    const list = parseExclusionList({
      excluded: [
        { id: '2025-07-28_02-57-47_UTC_7', reason: 'mineur identifiable' },
        { shortcode: 'DMorHViMT50', reason: 'lot republié ailleurs' },
      ],
    });

    expect(list.excluded).toEqual([
      {
        id: '2025-07-28_02-57-47_UTC_7',
        shortcode: undefined,
        reason: 'mineur identifiable',
      },
      { id: undefined, shortcode: 'DMorHViMT50', reason: 'lot republié ailleurs' },
    ]);
  });

  it('trims the values it reads', () => {
    const list = parseExclusionList({
      excluded: [
        { id: '  2025-07-28_02-57-47_UTC_7  ', reason: '  mineur identifiable  ' },
      ],
    });

    expect(list.excluded[0]).toEqual({
      id: '2025-07-28_02-57-47_UTC_7',
      shortcode: undefined,
      reason: 'mineur identifiable',
    });
  });

  it.each([
    ['a list that is not a list', []],
    ['a list without its entries', { excluded: 'x' }],
    ['an entry that is not an object', { excluded: ['x'] }],
    ['an entry with no reason', { excluded: [{ id: 'a' }] }],
    ['an entry that names nothing', { excluded: [{ reason: 'par précaution' }] }],
    [
      'an entry whose id is blank',
      { excluded: [{ id: '   ', reason: 'par précaution' }] },
    ],
    [
      'an entry whose shortcode is blank',
      { excluded: [{ shortcode: '', reason: 'par précaution' }] },
    ],
  ])('refuses %s', (_label, broken) => {
    expect(() => parseExclusionList(broken)).toThrow(/exclusion|Exclusion|Champ/iu);
  });
});
