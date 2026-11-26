import { expect, test } from "@playwright/test";
import { ready } from "./helpers";

test("renders a highlighted code example with its filename", async ({
  page,
}) => {
  await ready(page, "/writing/the-friday-deploy-curse-is-real");
  const block = page.locator(".code-block").first();
  await expect(block).toBeVisible();
  await expect(block.locator(".code-filename")).toHaveText(
    "capture-recovery-set.sh",
  );
  await expect(block.locator(".code-language")).toHaveText("bash");
  await expect(
    block.locator('pre code span[class^="hljs-"]').first(),
  ).toBeVisible();
  await block.getByRole("button", { name: "Copy code" }).click();
  await expect(page.getByRole("status")).toContainText(
    /Copied to clipboard|Copy unavailable/,
  );
});

test("renders an architecture diagram with an accessible step fallback", async ({
  page,
}) => {
  await ready(page, "/work/campusdesk");
  const figure = page.locator("figure.diagram").first();
  await expect(figure).toBeVisible();
  await expect(figure.locator(".mermaid-svg svg")).toBeVisible({
    timeout: 15000,
  });
  await expect(figure.locator("figcaption")).not.toBeEmpty();
  await figure.getByText("View the diagram as steps").click();
  await expect(figure.locator(".diagram-steps li")).toHaveCount(6);
});

test("keeps article prose readable as Markdown-derived HTML", async ({
  page,
}) => {
  await ready(page, "/writing/the-friday-deploy-curse-is-real");
  await expect(page.locator("article.prose .markdown").first()).toBeVisible();
  await expect(
    page.locator("article.prose h2", {
      hasText: "What this incident taught me",
    }),
  ).toBeVisible();
});
