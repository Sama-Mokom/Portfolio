# Rich content in writing and case studies

Article and project sections render as Markdown. A section's `paragraphs` array
is a list of Markdown blocks that are joined with blank lines, which keeps diffs
small while allowing inline formatting, lists, tables, code, and diagrams.
Content still lives in `content/articles.ts` and `content/projects.ts` and is
validated at build time by `lib/content.ts`.

## Inline Markdown

Supported through `remark-gfm`: `**bold**`, `*italic*`, `` `inline code` ``,
`[links](/writing)`, `~~strikethrough~~`, ordered and unordered lists, task
lists, blockquotes, tables, horizontal rules, and headings (`###` inside a
section renders below its `h2`).

Raw HTML is not rendered; it is dropped rather than injected into the page.

## Code blocks

Use a fence with an optional filename and caption metadata:

````markdown
```ts title="src/claim.ts" label="Claim guard"
await db.transaction(async (tx) => {
  // ...
});
```
````

- `title` or `label` appears in the toolbar. A bare info string
  (` ```bash capture-recovery-set.sh `) is treated as the title.
- The language badge shows the fence's language. Aliases such as `ts`, `sh`,
  `yml`, and `js` resolve through highlight.js.
- Highlighting runs on the server through `rehype-highlight`; the browser only
  receives plain HTML, so there is no highlighting JavaScript.
- The copy button copies the original source, never the highlighted markup.
- Languages rendered as plain text include `text`, `txt`, `plaintext`, and
  `output`. An unregistered language degrades to unhighlighted code.

## Mermaid diagrams

A `mermaid` fence renders as a diagram with a caption and a collapsible source
view:

````markdown
```mermaid caption="Stage claim lifecycle"
flowchart LR
  request["Request submitted"] --> claim["Stage claimed"]
  claim --> approve["Stage approved"]
```
````

Mermaid is loaded only on pages that contain a diagram. It initialises with
`securityLevel: "strict"` and is re-rendered when the reader changes theme. If a
diagram fails, its source is printed below the error so the content stays
readable.

## Structured diagrams

`Article.diagram` and `Project.architecture` describe a diagram as an ordered
step list plus a caption:

```ts
diagram: {
  steps: ["Check eligibility", "Claim within a transaction"],
  caption: "An explanatory view of the claim path.",
  mermaid: "flowchart LR ...", // optional; overrides the generated chart
}
```

Without `mermaid`, a flowchart is generated from the steps (`lib/diagram.ts`).
The step list stays available in a disclosure, and the diagram is labelled for
screen readers, so the information does not depend on JavaScript.

## Validation

`lib/content.ts` rejects content that would render as a broken page:

- an odd number of fence delimiters in a paragraph (an unclosed fence),
- a diagram with no steps or caption,
- a blank `mermaid` override,
- empty paragraphs, invalid slugs, unknown relations, and the existing metadata
  rules.

Reading time counts fenced code at half weight, matching the previous estimate
for a single inline example.

## Rendering dependencies

- `react-markdown`, `remark-gfm`, and `rehype-highlight` render prose and
  highlight code on the server, so no highlighting JavaScript is shipped.
- `mermaid` is imported dynamically only when a page contains a diagram. Its
  optional diagram chunks import `@mermaid-js/parser` at build time, so that
  package is listed as a direct dependency even though the site only generates
  flowcharts.
- `remark-parse`, `remark-rehype`, and `rehype-stringify` power the RSS feed.
  Feed readers receive plain HTML code blocks and diagram steps instead of
  client-rendered SVG.
