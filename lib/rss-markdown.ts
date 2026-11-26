import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeStringify);

/** Render Markdown to HTML for the RSS feed.
 *
 * Feed readers cannot run the site's client components, so code fences become
 * plain `<pre><code>` and diagrams keep their readable step list instead of an
 * interactive SVG. This deliberately avoids React DOM server rendering, which
 * the App Router disallows in components and route handlers.
 */
export function renderRssMarkdown(markdown: string): string {
  return String(processor.processSync(markdown));
}
