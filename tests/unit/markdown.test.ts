import { describe, expect, it } from "vitest";
import {
  countFences,
  hasBalancedFences,
  languageFromClassName,
  parseFenceMeta,
  textOf,
} from "@/lib/markdown";
import { flowchartFromSteps, normalizeMermaidSvg } from "@/lib/diagram";

describe("fence metadata", () => {
  it("reads a quoted title, label and caption", () => {
    expect(
      parseFenceMeta('title="src/lock.ts" label="Claim" caption="Lifecycle"'),
    ).toEqual({
      title: "src/lock.ts",
      label: "Claim",
      caption: "Lifecycle",
    });
  });

  it("treats a bare info string as the title", () => {
    expect(parseFenceMeta("capture-recovery-set.sh")).toEqual({
      title: "capture-recovery-set.sh",
    });
  });

  it("ignores unknown attributes and empty strings", () => {
    expect(parseFenceMeta('foo="bar" title=""')).toEqual({});
    expect(parseFenceMeta(undefined)).toEqual({});
  });
});

describe("fence counting", () => {
  it("counts openers and closers so a balanced block is accepted", () => {
    const markdown = ["Intro", "```bash", "echo hi", "```", "Outro"].join("\n");
    expect(countFences(markdown)).toBe(2);
    expect(hasBalancedFences(markdown)).toBe(true);
  });

  it("flags an unclosed fence that would swallow the rest of an article", () => {
    expect(hasBalancedFences("```bash\necho hi")).toBe(false);
  });
});

describe("hast helpers", () => {
  it("reads the language from a code class list", () => {
    expect(languageFromClassName(["hljs", "language-TypeScript"])).toBe(
      "typescript",
    );
    expect(languageFromClassName(undefined)).toBeUndefined();
  });

  it("collects the literal text of a syntax-highlighted subtree", () => {
    expect(
      textOf({
        type: "element",
        children: [
          { type: "element", children: [{ type: "text", value: "const " }] },
          { type: "text", value: "x = 1;" },
        ],
      }),
    ).toBe("const x = 1;");
  });
});

describe("mermaid flowchart generation", () => {
  it("numbers steps and links them in order", () => {
    const chart = flowchartFromSteps(["First", "Second", "Third"]);
    expect(chart.startsWith("flowchart LR")).toBe(true);
    expect(chart).toContain('step0["First"]');
    expect(chart).toContain("step0 --> step1");
    expect(chart).toContain("step1 --> step2");
  });

  it("quotes labels safely", () => {
    expect(flowchartFromSteps(['A "quoted"  step'])).toContain(
      'step0["A #quot;quoted#quot; step"]',
    );
  });

  it("supports a vertical direction and empty input", () => {
    expect(flowchartFromSteps([], "TD")).toBe("flowchart TD");
    expect(flowchartFromSteps(["Only"], "TD")).toBe(
      'flowchart TD\n  step0["Only"]',
    );
  });
});

describe("mermaid SVG sizing", () => {
  it("replaces the fluid width with the chart's natural width", () => {
    expect(
      normalizeMermaidSvg(
        '<svg width="100%" style="max-width: 288px;" viewBox="0 0 288 588"></svg>',
      ),
    ).toBe('<svg width="288" viewBox="0 0 288 588"></svg>');
  });

  it("leaves SVGs without a natural width untouched", () => {
    expect(normalizeMermaidSvg("<svg><text>rendered</text></svg>")).toBe(
      "<svg><text>rendered</text></svg>",
    );
  });
});
