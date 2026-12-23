import { describe, expect, it } from 'vitest';
import { heroFeeSummary, practiceSummaries } from './club-schedule.ts';

// Les créneaux affichés viennent du fichier de données du club ; la session
// courante se choisit à l'instant donné, donc les tests fixent des dates
// connues de chaque session plutôt que l'horloge du build.

describe('practiceSummaries', () => {
  it('lists the current standard session slots in week order', () => {
    const standard = practiceSummaries(Date.parse('2026-12-04T12:00:00Z'));

    expect(
      standard.map((slot) => `${slot.day} ${slot.time} ${slot.venue.short}`),
    ).toEqual(['Jeu 20h00 St-Brendan', 'Sam 16h15 Centre du Plateau']);
  });

  it('switches to the summer session once its dates arrive', () => {
    const summer = practiceSummaries(Date.parse('2027-07-01T12:00:00Z'));

    expect(summer.map((slot) => `${slot.day} ${slot.time} ${slot.venue.short}`)).toEqual([
      'Mar 20h00 Centre Cartier',
      'Jeu 20h00 St-Brendan',
      'Sam 10h00 Parc du Père Marquette',
    ]);
  });

  it('shows the next session during the gap between two sessions', () => {
    const gap = practiceSummaries(Date.parse('2027-06-20T12:00:00Z'));

    expect(gap[0]?.venue.short).toBe('Centre Cartier');
  });
});

describe('heroFeeSummary', () => {
  it('gives the current session fee with its short duration', () => {
    expect(heroFeeSummary(Date.parse('2026-12-04T12:00:00Z'))).toEqual({
      amount: '150 $',
      short: '12 sem.',
    });
  });

  it('follows the summer session once its dates arrive', () => {
    expect(heroFeeSummary(Date.parse('2027-07-01T12:00:00Z'))).toEqual({
      amount: '150 $',
      short: '3 mois',
    });
  });
});
