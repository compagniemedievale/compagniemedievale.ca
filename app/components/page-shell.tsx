import type { ReactNode } from 'react';
import { pageHref } from '../../lib/navigation.ts';
import { ClubSeal } from './club-seal.tsx';
import { SiteFooter } from './site-footer.tsx';
import { SiteHeader } from './site-header.tsx';

// La coquille commune des pages : l'en-tête et le pied de page sombres
// autour d'une surface de lecture claire (#F5F4F0). Chaque page rend son
// propre <main> ; la page courante passe son segment à la coquille pour
// marquer aria-current dans les menus, sans JavaScript.

/**
 * L'enveloppe d'une page. `current` est le segment de la page affichée
 * ('' pour l'accueil) ; `children` est le contenu de la page, dans son
 * <main>.
 */
export function PageShell({
  current,
  children,
}: {
  current: string;
  children: ReactNode;
}) {
  return (
    <div className="page-shell">
      <SiteHeader current={current} />
      <main className="page-main">{children}</main>
      <SiteFooter current={current} />
    </div>
  );
}

/**
 * L'accueil a sa propre coquille : la surface de lecture y laisse place à
 * un bandeau d'ouverture sombre (le titre du club, son sceau, les liens
 * d'action) posé sur l'en-tête structurel, avant le retour à la lecture.
 */
export function HomeShell({ children }: { children: ReactNode }) {
  return (
    <div className="page-shell">
      <SiteHeader current="" />
      <main className="page-main home-main">
        <div className="home-hero">
          <ClubSeal className="home-hero-seal" />
          <p className="home-hero-lead">
            Arts martiaux historiques européens — épée longue, rapière, épée-bocle —
            enseignés à Montréal depuis 1995.
          </p>
          <p className="home-hero-actions">
            <a className="cta-primary" href={pageHref('politiques')}>
              Essayer un cours
            </a>
            <a className="cta-ghost" href={pageHref('calendrier')}>
              Horaires &amp; tarifs
            </a>
          </p>
        </div>
        {children}
      </main>
      <SiteFooter current="" />
    </div>
  );
}
