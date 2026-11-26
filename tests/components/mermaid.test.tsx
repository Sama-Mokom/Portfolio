import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { initializeMock, renderMock } = vi.hoisted(() => ({
  initializeMock: vi.fn(),
  renderMock: vi.fn(),
}));

vi.mock("mermaid", () => ({
  default: { initialize: initializeMock, render: renderMock },
}));

import { Mermaid } from "@/components/mermaid";

describe("mermaid diagram", () => {
  it("renders the library SVG and initialises with strict security", async () => {
    renderMock.mockResolvedValue({
      svg: '<svg role="img"><text>diagram</text></svg>',
    });
    render(<Mermaid chart={"flowchart LR\n  a --> b"} label="Data flow" />);

    await waitFor(() =>
      expect(screen.getByText("diagram")).toBeInTheDocument(),
    );
    expect(initializeMock).toHaveBeenCalledWith(
      expect.objectContaining({
        startOnLoad: false,
        securityLevel: "strict",
        theme: "base",
      }),
    );
    expect(renderMock).toHaveBeenCalledWith(
      expect.stringMatching(/^mermaid-/),
      "flowchart LR\n  a --> b",
    );
  });

  it("keeps the source readable when the diagram cannot render", async () => {
    renderMock.mockRejectedValueOnce(new Error("Parse error on line 1"));
    render(<Mermaid chart={"not a diagram"} label="Broken" />);

    await waitFor(() =>
      expect(screen.getByText(/Diagram unavailable/)).toBeVisible(),
    );
    expect(
      document.querySelector(".mermaid-source-pre code")?.textContent,
    ).toBe("not a diagram");
  });

  it("re-renders when the reader switches theme", async () => {
    renderMock.mockResolvedValue({
      svg: '<svg role="img"><text>diagram</text></svg>',
    });
    render(<Mermaid chart={"flowchart LR\n  a --> b"} label="Data flow" />);
    await waitFor(() => expect(renderMock).toHaveBeenCalledTimes(1));

    document.documentElement.dataset.theme = "dark";

    await waitFor(() => expect(renderMock).toHaveBeenCalledTimes(2), {
      timeout: 3000,
    });
  });
});
