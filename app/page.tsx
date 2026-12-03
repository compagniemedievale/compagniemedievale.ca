import Markdown from 'react-markdown';
import { readHomeContent } from '../lib/content.ts';

export const dynamic = 'force-static';

export default async function HomePage() {
  const { title, body } = await readHomeContent();

  return (
    <main>
      <h1>{title}</h1>
      <Markdown skipHtml>{body}</Markdown>
    </main>
  );
}
