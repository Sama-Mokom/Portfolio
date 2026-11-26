import { articles, type Article } from "@/content/articles";
import { renderRssMarkdown } from "@/lib/rss-markdown";
import { siteUrl } from "@/lib/metadata";
export const dynamic = "force-static";
function xml(s: string) {
  return s.replace(
    /[<>&"']/g,
    (c) =>
      ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        '"': "&quot;",
        "'": "&apos;",
      })[c]!,
  );
}

/** Feed readers get the same prose as the page, with code fences kept as
 * preformatted text and diagrams described by their caption and step list. */
function articleHtml(article: Article): string {
  const sections = article.sections
    .map(
      (section) =>
        `<h2>${xml(section.title)}</h2>${renderRssMarkdown(
          section.paragraphs.join("\n\n"),
        )}`,
    )
    .join("");
  const diagram = article.diagram
    ? `<h2>Diagram</h2><p>${xml(article.diagram.caption)}</p><ol>${article.diagram.steps
        .map((step) => `<li>${xml(step)}</li>`)
        .join("")}</ol>`
    : "";
  return `${sections}${diagram}`;
}

export function GET() {
  const items = articles
    .map(
      (a) =>
        `<item><title>${xml(a.title)}</title><link>${siteUrl}/writing/${a.slug}</link><guid>${siteUrl}/writing/${a.slug}</guid><pubDate>${new Date(a.date).toUTCString()}</pubDate><description>${xml(a.summary)}</description><content:encoded>${xml(articleHtml(a))}</content:encoded></item>`,
    )
    .join("");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><title>Mokom — Writing</title><link>${siteUrl}/writing</link><description>Engineering notes from Nkeng Sama Mokom.</description><language>en</language>${items}</channel></rss>`,
    {
      headers: {
        "Content-Type": "application/rss+xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    },
  );
}
