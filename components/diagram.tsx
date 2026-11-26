import { flowchartFromSteps } from "@/lib/diagram";
import { Mermaid } from "./mermaid";

/** A figure for architecture/flow diagrams.
 *
 * Content can supply Mermaid source directly or an ordered list of steps,
 * which becomes a flowchart. The step list stays available in a disclosure so
 * the diagram remains readable without JavaScript and for screen readers.
 */
export function Diagram({
  steps = [],
  chart,
  caption,
  direction,
  className,
}: {
  steps?: readonly string[];
  chart?: string;
  caption?: string;
  direction?: "LR" | "TD";
  className?: string;
}) {
  const authored = Boolean(chart?.trim());
  /** A chain of four or more steps reads better vertically in the 68ch column
   * than as a wide strip of small boxes. */
  const autoDirection = steps.length >= 4 ? "TD" : "LR";
  const source = authored
    ? chart!.trim()
    : flowchartFromSteps(steps, direction ?? autoDirection);
  return (
    <figure className={className ? `diagram ${className}` : "diagram"}>
      <Mermaid
        chart={source}
        label={caption ?? "Architecture diagram"}
        showSource={authored}
      />
      {caption ? <figcaption>{caption}</figcaption> : null}
      {steps.length > 1 ? (
        <details className="diagram-steps">
          <summary>View the diagram as steps</summary>
          <ol>
            {steps.map((step, index) => (
              <li key={`${index}-${step}`}>{step}</li>
            ))}
          </ol>
        </details>
      ) : null}
    </figure>
  );
}
