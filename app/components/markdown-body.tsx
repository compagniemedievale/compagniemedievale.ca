import Markdown from 'react-markdown';
import type { PageCard } from '../../lib/content.ts';
import { MarkdownLink } from '../../lib/markdown-links.ts';
import { markdownComponents } from '../../lib/page-photos.ts';
import { inlineSegments } from '../../lib/ui-links.ts';
import { uiStrings } from '../../lib/ui-strings.ts';

type MarkdownBodyProps = {
  children: string;
};

/**
 * Rend un bloc Markdown du CMS en toute sécurité : HTML brut ignoré
 * (`skipHtml`), photos mises en carte et liens externes ouverts dans un nouvel
 * onglet.
 */
export function MarkdownBody({ children }: MarkdownBodyProps) {
  return (
    <Markdown skipHtml components={markdownComponents}>
      {children}
    </Markdown>
  );
}

type InlineMarkdownProps = {
  /** Un texte portant des liens Markdown inline : « [libellé](adresse) ». */
  children: string;
};

/**
 * Rend les liens inline d'une phrase sans paragraphe autour : le composant
 * d'appel garde son propre <p> (ou son <li>), et le texte éditable tisse
 * ses liens dedans. Les liens externes s'ouvrent dans un nouvel onglet,
 * comme partout ailleurs.
 */
export function InlineMarkdown({ children }: InlineMarkdownProps) {
  return (
    <>
      {inlineSegments(children).map((segment) =>
        'link' in segment ? (
          <MarkdownLink
            key={`${segment.link.label}-${segment.link.href}`}
            href={segment.link.href}
          >
            {segment.link.label}
          </MarkdownLink>
        ) : (
          segment.text
        ),
      )}
    </>
  );
}

type PageIntroProps = {
  title: string;
  body: string;
};

/** Titre de page et bloc d'introduction Markdown facultatif. */
export function PageIntro({ title, body }: PageIntroProps) {
  return (
    <>
      <h1>{title}</h1>
      {body && (
        <div className="page-intro">
          <MarkdownBody>{body}</MarkdownBody>
        </div>
      )}
    </>
  );
}

type SectionCardProps = {
  card: PageCard;
  as?: 'article' | 'aside';
  className?: string;
};

/**
 * Une carte structurée : son intertitre (cliquable quand `href` est défini),
 * son contenu Markdown, et l'appel « En apprendre plus → » quand la carte
 * renvoie vers une autre page.
 */
export function SectionCard({
  card,
  as = 'article',
  className = 'section-card',
}: SectionCardProps) {
  const Tag = as;

  return (
    <Tag className={className}>
      <h2>
        {card.href ? (
          <MarkdownLink href={card.href}>{card.heading}</MarkdownLink>
        ) : (
          card.heading
        )}
      </h2>
      {card.text && <MarkdownBody>{card.text}</MarkdownBody>}
      {card.href && (
        <p className="section-card-more">
          <a href={card.href} aria-label={`${uiStrings.readMoreAbout} ${card.heading}`}>
            {uiStrings.readMore} <span aria-hidden="true">→</span>
          </a>
        </p>
      )}
    </Tag>
  );
}
