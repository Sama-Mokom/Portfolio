/** Markdown helpers shared by the article, case-study, and RSS renderers.
 *
 * Section prose is written as Markdown. A section's `paragraphs` entries are
 * joined with blank lines, so each entry stays a small, diff-friendly block.
 * Fenced code blocks use a `title="…"`/`label="…"` info string and
 * ```mermaid fences render as diagrams.
 */

export type MarkdownAstNode = {
  type?: string;
  value?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: MarkdownAstNode[];
  data?: { meta?: string; hProperties?: Record<string, unknown> };
  meta?: string;
  lang?: string;
};

/** hast camel-cases `data-*` properties; mdast-util-to-hast preserves them. */
const CODE_META_PROPERTY = "dataCodeMeta";

const FENCE_LINE = /^\s*(?:`{3,}|~{3,})/;

export type FenceMeta = {
  title?: string;
  label?: string;
  caption?: string;
};

/** Parse the info string of a fenced code block.
 *
 * ```ts title="src/lock.ts"
 * ```text label="Illustrative sequence"
 * ```mermaid caption="Request lifecycle"
 */
export function parseFenceMeta(meta: string | undefined): FenceMeta {
  const result: FenceMeta = {};
  if (!meta) return result;
  const attributes = /([a-zA-Z-]+)=(?:"([^"]*)"|'([^']*)'|(\S+))/g;
  let match: RegExpExecArray | null;
  let sawAttribute = false;
  while ((match = attributes.exec(meta)) !== null) {
    sawAttribute = true;
    const key = match[1].toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? "";
    if (!value) continue;
    if (key === "title" || key === "label" || key === "caption")
      result[key] = value;
  }
  if (!sawAttribute && !result.title) {
    // Convenience: ```bash capture-recovery-set.sh
    const loose = meta.split(/\s+/).filter(Boolean);
    if (loose.length > 0) result.title = loose.join(" ");
  }
  return result;
}

/** Number of fence delimiters (openers and closers) in a Markdown block. */
export function countFences(text: string): number {
  return text.split("\n").filter((line) => FENCE_LINE.test(line)).length;
}

/** An odd number of delimiters means an unclosed fence swallowed the rest of
 * the article during rendering, so content validation rejects it. */
export function hasBalancedFences(text: string): boolean {
  return countFences(text) % 2 === 0;
}

/** Read the language from a `language-…` class produced by remark-rehype. */
export function languageFromClassName(className: unknown): string | undefined {
  const values = Array.isArray(className)
    ? className.map(String)
    : typeof className === "string"
      ? className.split(/\s+/)
      : [];
  for (const value of values) {
    if (value.startsWith("language-")) return value.slice(9).toLowerCase();
  }
  return undefined;
}

/** The class list that remark-rehype assigns to a fenced block's `<code>`. */
export function metaFromProperties(
  properties: Record<string, unknown> | undefined,
): FenceMeta {
  const raw = properties?.[CODE_META_PROPERTY];
  return parseFenceMeta(typeof raw === "string" ? raw : undefined);
}

/** Concatenate the literal text of a hast subtree (used for copy buttons). */
export function textOf(node: MarkdownAstNode | undefined): string {
  if (!node) return "";
  if (node.type === "text") return node.value ?? "";
  let text = "";
  for (const child of node.children ?? []) text += textOf(child);
  return text;
}

/** A remark plugin that keeps the fenced block's info string on the generated
 * `<code>` element, so the renderer can recover filenames and captions. */
export function remarkCodeMeta() {
  return (tree: MarkdownAstNode) => {
    visit(tree, (node) => {
      if (node.type !== "code" || typeof node.meta !== "string") return;
      const properties = { ...node.data?.hProperties };
      properties[CODE_META_PROPERTY] = node.meta;
      node.data = { ...node.data, hProperties: properties };
    });
  };
}

function visit(
  node: MarkdownAstNode,
  callback: (node: MarkdownAstNode) => void,
) {
  callback(node);
  for (const child of node.children ?? []) visit(child, callback);
}
