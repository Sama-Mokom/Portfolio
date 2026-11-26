"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** A code example with a copy control.
 *
 * `children` may contain syntax-highlighted markup produced on the server;
 * `code` stays the canonical plain text so copying never includes markup or
 * line numbers.
 */
export function CodeBlock({
  code,
  language = "text",
  label,
  title,
  children,
}: {
  code: string;
  language?: string;
  label?: string;
  title?: string;
  children?: ReactNode;
}) {
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  useEffect(() => () => clearTimeout(resetTimer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setMessage("Copied to clipboard.");
      clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      setMessage("Copy unavailable. Select and copy the code below.");
    }
  }

  const heading = label ?? title ?? `${language} snippet`;
  return (
    <div className="code-block">
      <div className="code-toolbar">
        <span className="code-toolbar-title">
          <span className="code-filename">{heading}</span>
          <span className="code-language">{language}</span>
        </span>
        <button
          type="button"
          onClick={copy}
          aria-label="Copy code"
          data-copied={copied || undefined}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre tabIndex={0} aria-label={`${language} code`} className="code-pre">
        {children ?? <code>{code}</code>}
      </pre>
      <span role="status" className="sr-only">
        {message}
      </span>
    </div>
  );
}
