import type { ComponentProps } from 'react';
import { createElement } from 'react';
import type { ExtraProps } from 'react-markdown';

// Les liens d'un site du club : une mention de lieu, une source de traité, un
// revendeur d'équipement. Un lien qui sort du site s'ouvre dans un nouvel
// onglet, pour ne pas interrompre la page en cours ; un lien interne y reste,
// sinon chaque clic ouvrirait un onglet de plus.

/** Vrai pour une URL absolue vers un autre site (http ou https). */
export function isExternalHref(href: string): boolean {
  return href.startsWith('http://') || href.startsWith('https://');
}

/**
 * Un lien Markdown. Les chemins du site (« ../protections/ », « /contact/ »),
 * les courriels et les téléphones gardent le comportement par défaut ; seules
 * les URL absolues reçoivent `target="_blank"`, avec le `rel` qui empêche la
 * page ouverte de manipuler celle d'origine.
 */
export function MarkdownLink({
  href,
  children,
  node: _node,
  ...rest
}: ComponentProps<'a'> & ExtraProps) {
  const external = typeof href === 'string' && isExternalHref(href);

  return createElement(
    'a',
    {
      ...rest,
      href,
      ...(external ? { target: '_blank', rel: 'noreferrer noopener' } : {}),
    },
    children,
  );
}
