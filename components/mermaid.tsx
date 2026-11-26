"use client";

import { useEffect, useId, useRef, useState } from "react";

import { normalizeMermaidSvg } from "@/lib/diagram";

type RenderState =
  | { status: "loading" }
  | { status: "ready"; svg: string }
  | { status: "error" };

type MermaidApi = {
  initialize: (config: Record<string, unknown>) => void;
  render: (
    id: string,
    text: string,
  ) => Promise<{ svg: string; bindFunctions?: (element: Element) => void }>;
};

let mermaidPromise: Promise<MermaidApi> | null = null;

/** Mermaid is large and browser-only, so it is fetched the first time a page
 * actually contains a diagram instead of shipping inside the article bundle. */
function loadMermaid(): Promise<MermaidApi> {
  mermaidPromise ??= import("mermaid").then(
    (module) => (module.default ?? module) as unknown as MermaidApi,
  );
  return mermaidPromise;
}

function currentTheme(): "light" | "dark" {
  const explicit = document.documentElement.dataset.theme;
  if (explicit === "dark" || explicit === "light") return explicit;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function readToken(
  styles: CSSStyleDeclaration,
  name: string,
  fallback: string,
) {
  return styles.getPropertyValue(name).trim() || fallback;
}

/** Mermaid needs concrete colours, so read the design tokens at render time and
 * re-render when the reader switches theme. */
function mermaidConfig(theme: "light" | "dark"): Record<string, unknown> {
  const styles = getComputedStyle(document.documentElement);
  const dark = theme === "dark";
  return {
    startOnLoad: false,
    securityLevel: "strict",
    theme: "base",
    themeVariables: {
      background: readToken(styles, "--bg", dark ? "#121618" : "#faf9f6"),
      primaryColor: dark ? "#243241" : "#e7edf5",
      primaryTextColor: readToken(
        styles,
        "--text",
        dark ? "#efeee9" : "#111c24",
      ),
      primaryBorderColor: readToken(
        styles,
        "--accent",
        dark ? "#91baec" : "#174e91",
      ),
      secondaryColor: readToken(
        styles,
        "--surface",
        dark ? "#1d2326" : "#f0efeb",
      ),
      tertiaryColor: readToken(styles, "--bg", dark ? "#121618" : "#faf9f6"),
      lineColor: readToken(styles, "--control", dark ? "#7f898e" : "#7b8286"),
      noteBkgColor: readToken(
        styles,
        "--surface",
        dark ? "#1d2326" : "#f0efeb",
      ),
      noteTextColor: readToken(styles, "--text", dark ? "#efeee9" : "#111c24"),
      noteBorderColor: readToken(
        styles,
        "--rule",
        dark ? "#363e43" : "#d8d8d3",
      ),
      fontFamily: getComputedStyle(document.body).fontFamily,
      fontSize: "13px",
    },
    flowchart: {
      htmlLabels: true,
      curve: "basis",
      padding: 14,
      wrappingWidth: 240,
    },
  };
}

function removeRenderedNode(id: string) {
  document.getElementById(id)?.remove();
  document.getElementById(`d${id}`)?.remove();
}

export function Mermaid({
  chart,
  label = "Diagram",
  showSource = false,
}: {
  chart: string;
  label?: string;
  showSource?: boolean;
}) {
  const reactId = useId();
  const [state, setState] = useState<RenderState>({ status: "loading" });
  const renderCount = useRef(0);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function draw() {
      const source = chart.trim();
      if (!source) {
        setState({ status: "error" });
        return;
      }
      const renderId = `mermaid-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}-${++renderCount.current}`;
      try {
        const mermaid = await loadMermaid();
        if (!active) return;
        mermaid.initialize(mermaidConfig(currentTheme()));
        const result = await mermaid.render(renderId, source);
        removeRenderedNode(renderId);
        if (!active) return;
        setState({ status: "ready", svg: normalizeMermaidSvg(result.svg) });
        if (container.current && result.bindFunctions) {
          result.bindFunctions(container.current);
        }
      } catch {
        removeRenderedNode(renderId);
        if (!active) return;
        setState({ status: "error" });
      }
    }

    function scheduleDraw() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        if (active) void draw();
      }, 80);
    }

    void draw();

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const observer = new MutationObserver(scheduleDraw);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    media.addEventListener("change", scheduleDraw);
    window.addEventListener("themechange", scheduleDraw);

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
      observer.disconnect();
      media.removeEventListener("change", scheduleDraw);
      window.removeEventListener("themechange", scheduleDraw);
    };
  }, [chart, reactId]);

  return (
    <>
      <div
        ref={container}
        className="mermaid-canvas"
        data-state={state.status}
        role={state.status === "error" ? "alert" : "img"}
        aria-label={label}
        aria-busy={state.status === "loading"}
      >
        {state.status === "ready" ? (
          <div
            className="mermaid-svg"
            // Mermaid builds this markup from the repository's own diagram
            // source using securityLevel "strict", which sanitises labels.
            dangerouslySetInnerHTML={{ __html: state.svg }}
          />
        ) : null}
        {state.status === "loading" ? (
          <span className="mermaid-status" aria-hidden="true">
            Rendering diagram…
          </span>
        ) : null}
        {state.status === "error" ? (
          <p className="mermaid-status mermaid-status-error">
            <strong>Diagram unavailable.</strong> The source is shown below so
            the content is still readable.
          </p>
        ) : null}
      </div>
      {state.status === "error" ? (
        <pre className="mermaid-source-pre">
          <code>{chart}</code>
        </pre>
      ) : null}
      {showSource && state.status !== "error" ? (
        <details className="mermaid-source">
          <summary>Diagram source</summary>
          <pre>
            <code>{chart}</code>
          </pre>
        </details>
      ) : null}
    </>
  );
}
