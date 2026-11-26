/** Mermaid emits `width="100%"` plus an inline `max-width` equal to the chart's
 * natural width. Replacing that with a real width keeps diagrams at their
 * intended size on wide screens while CSS still shrinks them in narrow columns.
 */
export function normalizeMermaidSvg(svg: string): string {
  const natural = /max-width:\s*([\d.]+)px/.exec(svg)?.[1];
  if (!natural) return svg;
  return svg
    .replace(/(<svg\b[^>]*?)\swidth="100%"/, `$1 width="${natural}"`)
    .replace(/\sstyle="max-width:\s*[\d.]+px;?"/g, "")
    .replace(/max-width:\s*[\d.]+px;?/g, "");
}

/** Turn an ordered list of architectural steps into Mermaid flowchart source.
 *
 * Diagrams authored as steps keep their accessible fallback list while still
 * gaining a real diagram. A `mermaid` field on the content overrides the
 * generated chart when a diagram needs explicit shapes or branching.
 */
export function flowchartFromSteps(
  steps: readonly string[],
  direction: "LR" | "TD" = "LR",
): string {
  if (steps.length === 0) return `flowchart ${direction}`;
  const nodes = steps.map((step, index) => {
    const label = step.replace(/\s+/g, " ").replace(/"/g, "#quot;").trim();
    return `  step${index}["${label}"]`;
  });
  const links = steps
    .slice(1)
    .map((_, index) => `  step${index} --> step${index + 1}`);
  return [`flowchart ${direction}`, ...nodes, ...links].join("\n");
}
