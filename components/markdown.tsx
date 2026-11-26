import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";
import {
  languageFromClassName,
  metaFromProperties,
  remarkCodeMeta,
  textOf,
  type MarkdownAstNode,
} from "@/lib/markdown";
import { CodeBlock } from "./code-block";
import { Diagram } from "./diagram";

function element(
  node: MarkdownAstNode | undefined,
  tagName: string,
): MarkdownAstNode | undefined {
  return node?.children?.find((child) => child.tagName === tagName);
}

function isExternal(href: string | undefined): boolean {
  return typeof href === "string" && /^(?:https?:)?\/\//.test(href);
}

const components: Components = {
  pre({ node, children }) {
    const code = element(node as MarkdownAstNode | undefined, "code");
    const language = languageFromClassName(code?.properties?.className);
    const meta = metaFromProperties(code?.properties);

    if (language === "mermaid") {
      return (
        <Diagram
          chart={textOf(code)}
          caption={meta.caption}
          className="diagram-embedded"
        />
      );
    }

    return (
      <CodeBlock
        code={textOf(code)}
        language={language ?? "text"}
        label={meta.title ?? meta.label}
        title={meta.title}
      >
        {children}
      </CodeBlock>
    );
  },
  code({ className, children }) {
    if (/(?:^|\s)(?:language-|hljs)/.test(className ?? "")) {
      return <code className={className}>{children}</code>;
    }
    return <code className="markdown-inline-code">{children}</code>;
  },
  a({ href, children, title }) {
    if (typeof href === "string" && isExternal(href)) {
      return (
        <a href={href} title={title} target="_blank" rel="noopener noreferrer">
          {children}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      );
    }
    if (typeof href === "string" && href.startsWith("/")) {
      return <Link href={href}>{children}</Link>;
    }
    return (
      <a href={href} title={title}>
        {children}
      </a>
    );
  },
  table({ children }) {
    return (
      <div className="markdown-table-wrap">
        <table>{children}</table>
      </div>
    );
  },
  input({ type, checked, disabled }) {
    return (
      <input
        type={type}
        checked={checked}
        disabled={disabled}
        readOnly
        tabIndex={-1}
      />
    );
  },
  img({ src, alt, title }) {
    return (
      // Markdown images are authored in-repo and may use any public path.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={typeof src === "string" ? src : undefined}
        alt={alt ?? ""}
        title={title}
        loading="lazy"
        decoding="async"
      />
    );
  },
};

/** Render a Markdown block with the site's typography, highlighted code
 * fences, and Mermaid diagrams. Runs on the server, so prose ships as HTML. */
export function Markdown({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  return (
    <div className={className ? `markdown ${className}` : "markdown"}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkCodeMeta]}
        rehypePlugins={[
          [
            rehypeHighlight,
            {
              detect: false,
              plainText: ["text", "txt", "plaintext", "mermaid", "output"],
            },
          ],
        ]}
        components={components}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
