import Link from "@/components/link";
import { notFound } from "next/navigation";
import { articles } from "@/content/articles";
import {
  getArticle,
  getProject,
  articleReadingTime,
  isoDateTime,
} from "@/lib/content";
import { Arrow } from "@/components/ui";
import { Markdown } from "@/components/markdown";
import { Diagram } from "@/components/diagram";
import { ArticleReadTracker } from "@/components/article-read-tracker";
import {
  ReadingProgress,
  TableOfContents,
  MobileContents,
} from "@/components/reading-tools";
import { pageMetadata, siteUrl } from "@/lib/metadata";
export const dynamicParams = false;
export function generateStaticParams() {
  return articles.map((a) => ({ slug: a.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const article = getArticle((await params).slug);
  return article
    ? pageMetadata(article.title, article.summary, `/writing/${article.slug}`)
    : {};
}
export default async function Post({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const article = getArticle((await params).slug);
  if (!article) notFound();
  const index = articles.findIndex((a) => a.slug === article.slug);
  const nextArticle =
    articles.length > 1 ? articles[(index + 1) % articles.length] : null;
  return (
    <div className="container">
      <ReadingProgress />
      <ArticleReadTracker slug={article.slug} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: article.title,
            description: article.summary,
            datePublished: isoDateTime(article.date),
            author: {
              "@type": "Person",
              name: "Nkeng Sama Mokom",
              url: `${siteUrl}/about`,
            },
            url: `${siteUrl}/writing/${article.slug}`,
          }),
        }}
      />
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href="/writing">
          <Arrow direction="left" /> Writing
        </Link>
      </nav>
      <header className="article-header">
        <span className="eyebrow">
          <time dateTime={article.date}>
            {new Date(article.date).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "long",
              year: "numeric",
              timeZone: "UTC",
            })}
          </time>{" "}
          · {articleReadingTime(article)} min read
        </span>
        <h1>{article.title}</h1>
        <p className="lead">{article.summary}</p>
        <div className="tags">
          {article.tags.map((tag) => (
            <Link className="tag" href={`/writing/tags/${tag}`} key={tag}>
              {tag}
            </Link>
          ))}
        </div>
      </header>
      <MobileContents sections={article.sections} />
      <div className="editorial-layout">
        <article className="prose">
          {article.sections.map((section) => (
            <section id={section.id} key={section.id}>
              <h2>
                <a className="heading-anchor" href={`#${section.id}`}>
                  {section.title}
                </a>
              </h2>
              <Markdown>{section.paragraphs.join("\n\n")}</Markdown>
            </section>
          ))}
          {article.diagram && (
            <Diagram
              steps={article.diagram.steps}
              caption={article.diagram.caption}
              chart={article.diagram.mermaid}
            />
          )}
          <aside className="author-note">
            <h2>Written from the work.</h2>
            <p>
              I’m Mokom, a software engineer. These notes draw on my project
              record and the questions it left me with.
            </p>
            <Link className="text-link" href="/about">
              More about me <Arrow />
            </Link>
          </aside>
          {article.relatedWork.map((slug) => {
            const p = getProject(slug);
            return p ? (
              <p key={slug}>
                <Link href={`/work/${slug}`}>
                  Read the {p.title} case study
                </Link>
              </p>
            ) : null;
          })}
        </article>
        <TableOfContents sections={article.sections} />
      </div>
      <nav className="related-links" aria-label="More writing">
        <Link className="text-link" href="/writing">
          <Arrow direction="left" /> All writing
        </Link>
        {nextArticle && (
          <Link
            className="text-link"
            href={`/writing/${nextArticle.slug}`}
            title={nextArticle.title}
          >
            <span className="related-link-title">{nextArticle.title}</span>
            <Arrow />
          </Link>
        )}
      </nav>
    </div>
  );
}
