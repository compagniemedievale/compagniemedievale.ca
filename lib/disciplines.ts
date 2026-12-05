// Les trois disciplines mises en avant sur l'accueil : le titre affiché et
// sa source historique, un fait du club plutôt qu'un texte d'éditeur — les
// pages des disciplines (content/<slug>.md) restent la source de tout le
// reste. La liste des autres armes et des activités sur demande n'y est
// pas : l'accueil met en avant les trois disciplines enseignées.

import type { NavPage } from './navigation.ts';

/** Une discipline mise en avant sur l'accueil. */
type HomeDiscipline = NavPage & {
  /** La source historique, ex. « Manuscrit I.33 & tradition italienne ». */
  source: string;
};

/** Les trois disciplines de la liste de l'accueil, dans l'ordre d'affichage. */
export const homeDisciplines: readonly HomeDiscipline[] = [
  {
    slug: 'epee-longue',
    short: 'Épée longue',
    source: 'Tradition allemande · Liechtenauer & Meyer (1570)',
  },
  {
    slug: 'rapiere',
    short: 'Rapière',
    source: 'Verdadera Destreza · Ettenhard (1675) & Thibault',
  },
  {
    slug: 'epee-bocle',
    short: 'Épée & bocle',
    source: 'Manuscrit I.33 & tradition italienne (Marozzo)',
  },
];
