import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { initializeMock, renderMock } = vi.hoisted(() => ({
  initializeMock: vi.fn(),
  renderMock: vi.fn(),
}));

vi.mock("mermaid", () => ({
  default: { initialize: initializeMock, render: renderMock },
}));

import { Diagram } from "@/components/diagram";
import { Markdown } from "@/components/markdown";

beforeEach(() => {
  renderMock.mockResolvedValue({ svg: "<svg><text>diagram</text></svg>" });
});

describe("markdown rendering", () => {
  it("renders inline formatting, lists, tables and internal links", () => {
    render(
      <Markdown>
        {[
          "Some **bold**, *italic* and `inline` text with a [case study](/work).",
          "",
          "- first",
          "- second",
          "",
          "| Step | Owner |",
          "| --- | --- |",
          "| Claim | Staff |",
        ].join("\n")}
      </Markdown>,
    );

    expect(screen.getByText("bold").tagName).toBe("STRONG");
    expect(screen.getByText("italic").tagName).toBe("EM");
    expect(screen.getByText("inline")).toHaveClass("markdown-inline-code");
    expect(screen.getByRole("link", { name: "case study" })).toHaveAttribute(
      "href",
      "/work",
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("table")).toBeVisible();
    expect(
      screen.getByRole("columnheader", { name: "Owner" }),
    ).toBeInTheDocument();
  });

  it("marks external links so a new tab is announced", () => {
    render(<Markdown>{"[source](https://example.com/spec)"}</Markdown>);
    const link = screen.getByRole("link", { name: /source/ });
    expect(link).toHaveAttribute("href", "https://example.com/spec");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText(/opens in a new tab/)).toBeInTheDocument();
  });

  it("renders a highlighted code fence with its filename and copy control", () => {
    render(
      <Markdown>
        {['```ts title="src/lock.ts"', "const lock = true;", "```"].join("\n")}
      </Markdown>,
    );

    expect(screen.getByText("src/lock.ts")).toBeVisible();
    expect(screen.getByRole("button", { name: "Copy code" })).toBeVisible();
    expect(screen.getByLabelText("ts code").textContent).toContain(
      "const lock = true;",
    );
    expect(document.querySelector(".hljs-keyword")).not.toBeNull();
  });

  it("does not execute or emit raw HTML from content", () => {
    render(<Markdown>{'Visible text <script>alert("x")</script>'}</Markdown>);
    expect(screen.getByText(/Visible text/)).toBeVisible();
    expect(document.querySelector("script")).toBeNull();
  });
});

describe("diagrams in prose", () => {
  it("renders a mermaid fence as a captioned diagram with its source", async () => {
    render(
      <Markdown>
        {[
          '```mermaid caption="Request lifecycle"',
          "flowchart LR",
          "  a --> b",
          "```",
        ].join("\n")}
      </Markdown>,
    );

    expect(
      screen.getByRole("img", { name: "Request lifecycle" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Diagram source")).toBeVisible();
    await waitFor(() => expect(renderMock).toHaveBeenCalled());
    expect(renderMock.mock.calls.at(-1)?.[1]).toContain("flowchart LR");
  });

  it("builds a flowchart from ordered steps and keeps a readable fallback", async () => {
    render(
      <Diagram
        steps={["Check eligibility", "Claim within a transaction"]}
        caption="Claim lifecycle"
      />,
    );

    expect(screen.getByText("Claim lifecycle")).toBeVisible();
    expect(screen.getByText("View the diagram as steps")).toBeVisible();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    await waitFor(() => expect(renderMock).toHaveBeenCalled());
    expect(renderMock.mock.calls.at(-1)?.[1]).toContain(
      'step0["Check eligibility"]',
    );
  });

  it("uses authored Mermaid source instead of generating one", async () => {
    render(
      <Diagram
        steps={["Ignored"]}
        chart={"sequenceDiagram\n  A->>B: claim"}
        caption="Sequence"
      />,
    );
    await waitFor(() => expect(renderMock).toHaveBeenCalled());
    expect(renderMock.mock.calls.at(-1)?.[1]).toContain("sequenceDiagram");
  });

  it("stacks longer step chains vertically for readability", async () => {
    render(
      <Diagram steps={["One", "Two", "Three", "Four"]} caption="Pipeline" />,
    );
    await waitFor(() => expect(renderMock).toHaveBeenCalled());
    expect(renderMock.mock.calls.at(-1)?.[1]).toContain("flowchart TD");
  });
});
