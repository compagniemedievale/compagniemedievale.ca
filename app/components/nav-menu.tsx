import { homePage, navGroups, pageHref } from '../../lib/navigation.ts';

// Le menu complet du site : l'accueil, puis chaque groupe de pages avec son
// intertitre. Rendu une fois dans le menu déroulant de l'en-tête et une fois
// dans le plan du site du pied de page — le marquage de la page courante
// (aria-current) est le même aux deux endroits.

/** La liste des pages du club, destinée à vivre dans un <ul>. */
export function NavMenu({
  current,
  includeHome = true,
}: {
  current: string;
  includeHome?: boolean;
}) {
  return (
    <>
      {includeHome && (
        <li>
          <a href={pageHref('')} aria-current={current === '' ? 'page' : undefined}>
            {homePage.short}
          </a>
        </li>
      )}
      {navGroups.map((group) => (
        <li key={group.label} className="nav-group">
          <h3>{group.label}</h3>
          <ul>
            {group.pages.map((page) => (
              <li key={page.slug}>
                <a
                  href={pageHref(page.slug)}
                  aria-current={current === page.slug ? 'page' : undefined}
                >
                  {page.short}
                </a>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </>
  );
}
