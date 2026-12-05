import type { Instructor, PageContent } from '../../../lib/content.ts';
import { publishedPhotoSize } from '../../../lib/photo-size.ts';
import { photoSrc } from '../../../lib/photos.ts';
import { MarkdownBody, PageIntro } from '../markdown-body.tsx';

const photosPrefix = '/photos/';

type TeamPageProps = {
  content: PageContent;
};

function InstructorCard({ instructor }: { instructor: Instructor }) {
  const size = publishedPhotoSize(instructor.portrait);
  const src = photoSrc(instructor.portrait.slice(photosPrefix.length));

  return (
    <article className="section-card">
      <h2>{instructor.name}</h2>
      <figure className="gallery-card gallery-portrait">
        <img
          src={src}
          alt={instructor.alt}
          width={size?.width}
          height={size?.height}
          loading="lazy"
        />
        {instructor.credit && (
          <figcaption className="gallery-caption">{instructor.credit}</figcaption>
        )}
      </figure>
      <MarkdownBody>{instructor.bio}</MarkdownBody>
    </article>
  );
}

/**
 * Page Équipe : chaque instructeur vient directement de la liste structurée du
 * front matter, sans passage par du Markdown recomposé ni détection du portrait
 * par le nom de fichier.
 */
export function TeamPage({ content }: TeamPageProps) {
  return (
    <>
      <PageIntro title={content.title} body={content.body} />
      {content.instructors.length > 0 && (
        <div className="sections-grid">
          {content.instructors.map((instructor) => (
            <InstructorCard key={instructor.name} instructor={instructor} />
          ))}
        </div>
      )}
    </>
  );
}
