import type { SocialIconKind, SocialLink } from '../../lib/socials.ts';

// Icônes sociales SVG inline peintes en currentColor : aucune police
// d'icônes ni CDN externe. Deux variantes partagent la même liste :
// - "icons" : rangée compacte de cibles tactiles 44×44 px (pied de page)
// - "list"  : rangées icône + libellé complet (section « Nous suivre »)

function SocialIcon({ kind }: { kind: SocialIconKind }) {
  switch (kind) {
    case 'mail': {
      return (
        <svg
          className="social-svg"
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <rect
            x="2.5"
            y="5"
            width="19"
            height="14"
            rx="2.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
          />
          <path
            d="M3.5 6.5 12 13l8.5-6.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    }
    case 'facebook': {
      return (
        <svg
          className="social-svg"
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <path
            fill="currentColor"
            d="M14.2 21v-8.1h2.7l.4-3.2h-3.1V7.6c0-.9.3-1.6 1.6-1.6h1.7V3.2c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H8.2v3.2h2.7V21h3.3Z"
          />
        </svg>
      );
    }
    case 'facebook-group': {
      // Même « f » reconnaissable, complété d'un repère de groupe (deux
      // silhouettes discrètes en bas à droite) pour distinguer visuellement
      // le groupe de discussion de la page principale, même sur écran tactile.
      return (
        <svg
          className="social-svg"
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <path
            fill="currentColor"
            d="M10.4 20.5v-7.6h2.4l.4-2.9h-2.8V8.1c0-.8.2-1.4 1.4-1.4h1.5V4.1c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8V10H5v2.9h2.4v7.6h3Z"
          />
          <circle cx="16.5" cy="14" r="2.1" fill="currentColor" />
          <path
            fill="currentColor"
            d="M13 20.5c0-2 1.6-3.4 3.5-3.4s3.5 1.4 3.5 3.4H13Z"
          />
        </svg>
      );
    }
    case 'instagram': {
      return (
        <svg
          className="social-svg"
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
          />
          <circle
            cx="12"
            cy="12"
            r="4.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
          />
          <circle cx="17.3" cy="6.7" r="1.2" fill="currentColor" />
        </svg>
      );
    }
    case 'youtube': {
      return (
        <svg
          className="social-svg"
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <path
            fill="currentColor"
            fillRule="evenodd"
            d="M21.6 7.4a2.7 2.7 0 0 0-1.9-1.9C18 5 12 5 12 5s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 9.1 2 12 2 12s0 2.9.4 4.6a2.7 2.7 0 0 0 1.9 1.9C6 19 12 19 12 19s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9C22 14.9 22 12 22 12s0-2.9-.4-4.6ZM10 15.1V8.9l5.3 3.1-5.3 3.1Z"
          />
        </svg>
      );
    }
    case 'linkedin': {
      return (
        <svg
          className="social-svg"
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <path
            fill="currentColor"
            d="M6.5 8.5a2 2 0 1 1 0-4 2 2 0 0 1 0 4ZM4.8 10.2h3.4V20H4.8v-9.8Zm5.4 0h3.2v1.4h.1c.5-.9 1.6-1.7 3.3-1.7 3.5 0 4.2 2.3 4.2 5.3V20h-3.4v-4.2c0-1 0-2.3-1.4-2.3s-1.6 1.1-1.6 2.2V20h-3.4v-9.8Z"
          />
        </svg>
      );
    }
    case 'discord': {
      return (
        <svg
          className="social-svg"
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <path
            fill="currentColor"
            d="M19.5 5.4A16.5 16.5 0 0 0 15.4 4l-.5 1a15.3 15.3 0 0 0-5.8 0l-.5-1a16.5 16.5 0 0 0-4.1 1.4C1.9 9.2 1.2 12.9 1.5 16.6a16.7 16.7 0 0 0 5 2.5l1.1-1.7a10.7 10.7 0 0 1-1.7-.8l.4-.3a11.7 11.7 0 0 0 11.4 0l.4.3c-.5.3-1.1.6-1.7.8l1.1 1.7a16.7 16.7 0 0 0 5-2.5c.4-4.3-.7-8-3-11.2ZM8.8 14.3c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.4 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z"
          />
        </svg>
      );
    }
  }
}

/**
 * Liste des liens sociaux du club. En mode `icons`, chaque lien est une cible
 * tactile 44×44 px nommée par aria-label/title ; en mode `list`, l'icône
 * accompagne le libellé complet.
 */
export function SocialLinks({
  links,
  variant,
  label,
}: {
  links: readonly SocialLink[];
  variant: 'icons' | 'list';
  label: string;
}) {
  return (
    <ul
      className={variant === 'icons' ? 'social-icons' : 'social-list'}
      aria-label={label}
    >
      {links.map((link) => {
        const external = link.href.startsWith('https://');

        return (
          <li key={link.id}>
            <a
              href={link.href}
              aria-label={variant === 'icons' ? link.label : undefined}
              title={variant === 'icons' ? link.label : undefined}
              target={external ? '_blank' : undefined}
              rel={external ? 'noreferrer noopener' : undefined}
            >
              <span className="social-icon-box" aria-hidden="true">
                <SocialIcon kind={link.icon} />
              </span>
              {variant === 'list' && <span className="social-label">{link.label}</span>}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
