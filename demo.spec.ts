import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (err) => {
    throw err;
  });
  await page.goto("./");
});
test("keyboard graph and persistence", async ({ page: p }) => {
  await button(p, "Condition").press("Enter");
  await expect(p.getByRole("alert")).toContainText("unreachable");
  await expect(button(p, "Simulate workflow")).toBeDisabled();
  await button(p, "Delete node").press("Enter");
  await button(p, "Action").press("Space");
  await p.getByLabel("Node label").fill("Log arrival");
  await p.getByLabel("Success →").selectOption("email");
  await p.locator(".Trigger").press("Enter");
  await p.getByLabel("Start →").selectOption("node1");
  await button(p, "Save design").press("Enter");
  await p.reload();
  await expect(
    p.locator(".node").filter({ hasText: "Log arrival" }),
  ).toBeVisible();
  await p.getByLabel("Node label").fill("Unsaved");
  p.once("dialog", (d) => d.dismiss());
  await button(p, "Reset").click();
  await expect(p.getByLabel("Node label")).toHaveValue("Unsaved");
  p.once("dialog", (d) => d.accept());
  await button(p, "Reset").click();
  await expect(p.getByLabel("Node label")).toHaveValue("Request received");
});
test("batch audit impact export and reload", async ({ page: p }) => {
  await button(p, "Simulate").click();
  await button(p, "Fresh sample batch (11)").click();
  await expect(p.locator(".results button")).toHaveCount(11);
  await expect(p.locator("section details")).toContainText(
    "Duplicate suppressed",
  );
  await p.locator(".results button").nth(1).click();
  await expect(p.locator("section details")).toContainText("Yes → high");
  await button(p, "Activity").click();
  await p.getByLabel("Event ID").fill("S2");
  await expect(p.locator("article")).toHaveCount(1);
  await button(p, "Impact").click();
  await p.getByLabel("Labor ·").fill("50");
  await expect(p.locator(".metrics")).toContainText("Net USD/month1,146.667");
  await p.locator("header summary").click();
  for (const name of ["Workflow JSON", "Simulation report"]) {
    const event = p.waitForEvent("download");
    await button(p, name).click();
    const data = JSON.parse(await readFile(await (await event).path(), "utf8"));
    if (name === "Workflow JSON") expect(data.nodes.length).toBe(13);
    else {
      expect(data.results.length).toBe(11);
      expect(data.settings.hourly).toBe(50);
    }
  }
  await p.reload();
  await button(p, "Impact").click();
  await expect(p.getByLabel("Labor ·")).toHaveValue("50");
  await expect(p.getByText(/0 unique eligible/)).toBeVisible();
});
test("failure retry duplicate", async ({ page: p }) => {
  await button(p, "Simulate").click();
  await p.getByLabel("Fictional sample").selectOption("11");
  await button(p, "Run JSON").click();
  await expect(p.locator("section details")).toContainText("Injected failure");
  await button(p, "Load selected input · clear failure").click();
  await button(p, "Retry edited record").click();
  await expect(p.locator("section details")).toContainText(
    "Previously succeeded",
  );
  await button(p, "Run JSON").click();
  await expect(p.locator("section details")).toContainText(
    "Duplicate suppressed",
  );
});
test("narrow screen", async ({ page: p }) => {
  await p.setViewportSize({ width: 375, height: 812 });
  await p.getByLabel("Workflow template").selectOption("2");
  await button(p, "List").click();
  await p.locator(".node").filter({ hasText: "Senior threshold" }).click();
  await p.getByLabel("Compare with").fill("6000");
  for (const tab of ["Design", "Simulate", "Activity", "Impact"]) {
    await button(p, tab).press("Enter");
    if (tab === "Simulate") await button(p, "Fresh sample batch (8)").click();
    if (tab === "Activity") await p.getByLabel("Event ID").fill("P3");
    if (tab === "Impact") await p.getByLabel("Setup ·").fill("4");
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(375);
  }
});
test("inert JSON and isolated errors", async ({ page: p }) => {
  const requests: string[] = [];
  p.on("request", (r) => requests.push(r.url()));
  await button(p, "Simulate").click();
  const input = p.locator("textarea");
  await input.fill("{");
  await button(p, "Run JSON").click();
  await expect(p.getByRole("alert")).toBeVisible();
  await input.fill('[null,{"eventId":"<img src=x>"}]');
  await button(p, "Run JSON").click();
  await expect(p.locator(".results button")).toHaveCount(2);
  await expect(p.locator("img")).toHaveCount(0);
  expect(requests).toEqual([]);
});
test("accessibility", async ({ page: p }, info) => {
  for (const tab of ["Design", "Simulate", "Activity", "Impact"]) {
    await button(p, tab).click();
    if (tab === "Design")
      await p.screenshot({ path: info.outputPath("design.png") });
    if (tab === "Simulate") await button(p, "Fresh sample batch (11)").click();
    const audit = await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect
      .soft(audit.violations.map((v) => [v.id, v.nodes[0].target]))
      .toEqual([]);
  }
});
test("onboarding boundaries and edited invalid record", async ({ page: p }) => {
  await p.getByLabel("Workflow template").selectOption("1");
  await button(p, "Simulate").click();
  await button(p, "Fresh sample batch (7)").click();
  await expect(p.locator(".results button").nth(1)).toContainText("No action");
  await button(p, "Load selected input · clear failure").click();
  const editor = p.locator("textarea");
  await editor.fill(
    JSON.stringify({
      ...JSON.parse(await editor.inputValue()),
      customerEmail: "j@demo.example.test",
    }),
  );
  await button(p, "Retry edited record").click();
  await expect(p.locator("section details")).toContainText("Follow-up routed");
  await button(p, "Impact").click();
  await p.getByLabel("Manual ·").fill("-2");
  await expect(p.getByText(/Correct the highlighted/)).toBeVisible();
  await expect(p.locator(".metrics")).toHaveCount(0);
  await button(p, "Restore assumptions").click();
  await expect(p.locator(".metrics")).toBeVisible();
});
test("standalone offline build", async ({ page: p }) => {
  const { pathToFileURL } = await import("node:url");
  await p.goto(pathToFileURL("Simulator.html").href);
  await button(p, "Simulate").click();
  await button(p, "Run JSON").click();
  await expect(p.locator("section details")).toContainText("Final · Routed");
});
