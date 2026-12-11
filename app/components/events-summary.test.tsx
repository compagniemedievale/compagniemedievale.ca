import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { upcomingEvents } from '../../lib/events.ts';
import { EventsSummary } from './events-summary.tsx';

// Le manifeste publie une liste vide, périmée ou pleine : c'est lib/events.ts
// qui décide (testé dans lib/events.test.ts). Ici, on fige la décision pour
// vérifier ce que la carte rend dans chaque état.
vi.mock('../../lib/events.ts', () => ({
  upcomingEvents: vi.fn(),
}));

const mockedUpcomingEvents = vi.mocked(upcomingEvents);

/** La carte rendue en HTML statique. */
function render(): string {
  return renderToStaticMarkup(createElement(EventsSummary));
}

describe('EventsSummary', () => {
  it('renders the upcoming events with their day chip, hour and place', () => {
    mockedUpcomingEvents.mockReturnValue({
      events: [
        {
          day: 'jeu. 17 décembre',
          time: '19 h 30',
          title: 'TOUS NIVEAUX ST-LAMBERT',
          location: 'Centre de loisirs de St-Lambert',
          mapsUrl: 'https://www.google.com/maps/search/?api=1&query=600+avenue+Oak',
          description: 'Groupe 7',
        },
      ],
    });

    const html = render();

    expect(html).toContain('<h2 id="upcoming-heading">Prochaines activités</h2>');
    expect(html).toContain('jeu.<span class="upcoming-day-date">17 décembre</span>');
    expect(html).toContain('TOUS NIVEAUX ST-LAMBERT');
    expect(html).toContain('19 h 30');
    expect(html).toContain('Centre de loisirs de St-Lambert');
    expect(html).toContain(
      'href="https://www.google.com/maps/search/?api=1&amp;query=600+avenue+Oak"',
    );
    expect(html).toContain('Groupe 7');
  });

  it('omits the hour, place and note when the event carries none', () => {
    mockedUpcomingEvents.mockReturnValue({
      events: [
        {
          day: 'sam. 20 février',
          time: null,
          title: 'Stage de sabre',
          location: 'Salle du presbytère Saint-Édouard',
          mapsUrl: null,
          description: '',
        },
      ],
    });

    const html = render();

    expect(html).toContain('Stage de sabre');
    expect(html).not.toContain('upcoming-time');
    // Un lieu inconnu du club reste du texte plein, sans lien inventé.
    expect(html).toContain('Salle du presbytère Saint-Édouard');
    expect(html).not.toContain('google.com/maps');
    expect(html).not.toContain('upcoming-note');
  });

  it('renders the between-sessions fallback with the club channels', () => {
    mockedUpcomingEvents.mockReturnValue({
      fallback: { reason: 'empty' },
    });

    const html = render();

    // L'apostrophe rendue par React : &#x27; — le repli de l'utilisateur :
    // rien au calendrier, mais peut-être une mise à jour sur Facebook, et
    // l'invitation à écrire au club.
    expect(html).toContain('Rien n&#x27;est au calendrier');
    expect(html).toContain('peut-être une mise à jour');
    expect(html).toContain('https://www.facebook.com/compagniemedievale.mtl');
    expect(html).toContain('page Facebook du club');
    expect(html).toContain('N&#x27;hésitez pas non plus à nous écrire');
    expect(html).toContain('mailto:lacompagniemedievale.mtl@gmail.com');
    // Le repli n'est pas une carte vide : le titre reste, la liste parle.
    expect(html).toContain('Prochaines activités');
  });

  it('renders the same club channels when the manifest is stale', () => {
    mockedUpcomingEvents.mockReturnValue({
      fallback: { reason: 'stale' },
    });

    const html = render();

    expect(html).toContain('Rien n&#x27;est au calendrier');
    expect(html).toContain('mailto:lacompagniemedievale.mtl@gmail.com');
  });
});
