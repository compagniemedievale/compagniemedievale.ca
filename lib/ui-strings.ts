// Les textes non éditoriaux du site — boutons, libellés aria, replis —
// réunis ici pour qu'une future passe de traduction les trouve en un seul
// endroit au lieu de chasser les composants. Ce sont des textes d'interface,
// pas des textes de rédaction : ce qui relève de l'éditeur vit dans
// content/layout.yml, content/club.yml ou le front matter des pages.
//
// Rien ne se traduit aujourd'hui : le français reste la seule langue servie.
// Chaque clé porte sa valeur française, et le rendu lit ces clés — jamais une
// chaîne en clair dans un composant.

export const uiStrings = {
  // ── En-tête et pied de page ────────────────────────────────────────────
  /** Le libellé du bouton du menu mobile (<details>). */
  menuToggle: 'Menu',
  /** aria-label de la navigation principale de l'en-tête. */
  mainNav: 'Navigation principale',
  /** aria-label de la liste des liens du haut de l'en-tête. */
  headerPages: 'Pages du club',
  /** aria-label du plan du site du pied de page. */
  footerSitemap: 'Plan du site',
  /** Titre du lien du regroupement « Le club & contact » du pied de page. */
  footerClubContact: 'Le club & contact',
  /** aria-label du bloc des réseaux sociaux du pied de page. */
  footerSocials: 'Nous joindre et nous suivre',

  // ── Carton d'ouverture de l'accueil ────────────────────────────────────
  /** aria-label du hero de l'accueil (la section Présentation du club). */
  homeHero: 'Présentation du club',
  /** aria-label de la liste des horaires en bref du hero. */
  homeHeroHours: 'Horaires et tarifs en bref',

  // ── Disciplines de l'accueil ────────────────────────────────────────────
  /** aria-label de la navigation des disciplines de l'accueil. */
  homeDisciplines: 'Disciplines principales',

  // ── Prochaines activités ────────────────────────────────────────────────
  /** Le repli, premier paragraphe : rien de programmé, mais la page
   * Facebook du club peut avoir du neuf. */
  upcomingQuiet:
    "Rien n'est au calendrier pour les prochains jours — mais on a peut-être une mise à jour sur la [page Facebook du club].",
  /** Le repli, indice : l'invitation à écrire au club. Le site tisse les
   * liens du texte sur la page Facebook et le courriel officiels du club
   * (lib/socials.ts), sans que le texte porte les adresses. */
  upcomingQuietHint: "N'hésitez pas non plus à nous écrire à [courriel].",

  // ── Calendrier public ────────────────────────────────────────────────────
  /** Titre de la section du calendrier public de l'accueil. */
  calendarTitle: 'Calendrier des activités',
  /** title de l'iframe du calendrier public. */
  calendarFrame: 'Calendrier public des activités de la Compagnie médiévale',
  /** Libellé du lien vers Google Calendar, sous la grille. */
  calendarOpen: "Ouvrir ou s'abonner dans Google\u00A0Calendar",

  // ── Appels à l'action des pages ─────────────────────────────────────────
  /** L'appel sous une carte liée à une autre page. */
  readMore: 'En apprendre plus',
  /** L'aria-label de l'appel à la lecture, avec le nom de la carte. */
  readMoreAbout: 'En apprendre plus sur',
  /** Le bouton d'inscription du bandeau de Cours & Sources. */
  signup: 'Inscriptions',
  /** Le bouton horaires du bandeau de Cours & Sources. */
  schedule: 'Horaires & tarifs',

  // ── Cours & Sources ──────────────────────────────────────────────────────
  /** aria-label du bandeau d'inscription de la page des cours. */
  coursesCta: 'Inscriptions aux cours',
  /** L'intertitre du bandeau d'inscription. */
  coursesCtaTitle: 'Prêt à essayer un cours ?',
  /** Le texte du bandeau d'inscription. */
  coursesCtaText:
    'Le premier cours est gratuit et sans engagement. Consultez les modalités et remplissez le contrat du participant.',
  /** aria-label du bandeau des activités sur demande. */
  coursesOndemand: 'Activités sur demande',
  /** L'annonce des activités sur demande, avec le lien intégré. */
  ondemandLead: 'Activités sur demande :',
  /** Le texte descriptif des activités sur demande. */
  ondemandText:
    'ateliers privés, initiations de groupe et démonstrations pour événements.',
  /** Le lien vers les tarifs sur demande. */
  ondemandLink: 'Voir les tarifs sur demande',

  // ── Lieux et horaires ────────────────────────────────────────────────
  /** title du lien d'un lieu de pratique vers Google Maps ; l'adresse
   * prend la place de « {address} ». */
  venueMapsTitle: 'Ouvrir {address} dans Google Maps',
  /** La ligne d'audience d'une carte de session, ex. « Tous niveaux : » —
   * un fait du club rendu dans les cartes composées depuis club.yml. */
  sessionAudience: 'Tous niveaux :',
  /** L'intertitre de la liste des tarifs, dans une carte de session. */
  sessionPricesHeading: 'Tarifs',
  /** L'intertitre de la liste des lieux, dans une carte de session. */
  sessionVenueHeading: 'Lieu',

  // ── Planches gravées (textes alternatifs) ──────────────────────────────
  /** Alt de la planche Meyer du hero. */
  plateMeyer: 'Gravure du traité d\u2019escrime de Joachim Meyer, 1570',
  /** Alt des planches Talhoffer. */
  plateTalhoffer: 'Planche du Fechtbuch de Hans Talhoffer, 1467',
  /** Alt des planches Marozzo. */
  plateMarozzo: 'Gravure d\u2019Opera Nova d\u2019Achille Marozzo, édition de 1568',
  /** Alt des planches Ettenhard. */
  plateEttenhard:
    'Gravure du Compendio de la verdadera destreza de Francisco Antonio de Ettenhard, 1675',
  /** Alt des planches Thibault. */
  plateThibault: 'Gravure de l\u2019Académie de l\u2019épée de Gérard Thibault, 1628',

  // ── Contact ──────────────────────────────────────────────────────────
  /** aria-label de la liste des réseaux sociaux de la page Contact. */
  contactSocials: 'Réseaux sociaux du club',
} as const;
