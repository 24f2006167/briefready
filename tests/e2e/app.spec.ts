import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const AI = "http://localhost:3211";
const NO_KEY = "http://localhost:3212";
const BAKERY =
  "Hey, we need a modern website for our bakery quickly. It should show our menu, let customers order a cake online, and go live before Diwali. We have our logo.";

test.beforeEach(async ({ context }, info) => {
  // A different visitor for each test, so the rate limit does not mix them up.
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `${info.testId}-${info.retry}` });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
});

async function review(page: Page, text: string, base = NO_KEY) {
  await page.goto(`${base}/app`);
  await page.getByLabel("Your client’s message").fill(text);
  await page.getByRole("button", { name: "Find what to ask" }).click();
  await expect(page.getByRole("button", { name: "New message" })).toBeVisible({ timeout: 20_000 });
}
/** On a phone only one panel shows at a time. */
async function show(page: Page, tab: "Message" | "Brief" | "Questions") {
  const button = page.getByRole("button", { name: tab, exact: true });
  if (await button.isVisible()) await button.click();
}
const pasted = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

test("the main path: paste, review, edit, copy", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await review(page, BAKERY);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("1 of 5 tasks ready to start");
  await expect(page.getByText("5 confirmed")).toBeVisible();
  await expect(page.getByText("2 unclear")).toBeVisible();
  await expect(page.getByText("7 missing")).toBeVisible();

  await show(page, "Questions");
  await page.getByRole("button", { name: "Copy questions" }).click();
  expect(await pasted(page)).toContain("1. Who will supply the photos, prices and text, and when?");

  await show(page, "Brief");
  await page.getByRole("button", { name: "Fill in Budget" }).click();
  await page.getByLabel("Budget, your wording").fill("40,000 rupees");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Added by you")).toBeVisible();
  await page.getByRole("button", { name: "Edit Feature: show our menu" }).click();
  await page.getByLabel("Feature, your wording").fill("Menu page with prices");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Edited by you")).toBeVisible();
  await page.getByRole("button", { name: "Copy brief" }).click();
  const brief = await pasted(page);
  expect(brief).toContain("Budget: 40,000 rupees (added by us)");
  expect(brief).toContain("Menu page with prices (edited by us)");
  expect(brief).toContain("Payments: To be confirmed");
  await page.getByRole("button", { name: "Copy as Markdown" }).click();
  expect(await pasted(page)).toContain("## Deliverables checklist");
  expect(errors).toEqual([]);
});

test("the AI's guesses are stopped, and its request is private", async ({ page, request }) => {
  await review(page, BAKERY, AI);
  await expect(page.getByText("Read by AI, then checked by our rules.")).toBeVisible();
  await expect(page.getByText("7 missing")).toBeVisible();
  await page.getByText("What our checks stopped (3)").click();
  await expect(page.getByText("These words are not in the client's message.")).toBeVisible();
  const sent = await (await request.get("http://localhost:4010/last")).json();
  expect(sent.body.store).toBe(false);
});

for (const [name, marker] of [["fails", "[broken-ai]"], ["is out of quota", "[quota]"], ["never answers", "[slow]"], ["replies with nonsense", "[not-json]"], ["replies in the wrong shape", "[wrong-shape]"]]) {
  test(`still works when the AI ${name}`, async ({ page }) => {
    await review(page, `${marker} We need a website for our shop. Budget is 20k.`, AI);
    await expect(page.getByText("The AI was not available")).toBeVisible();
    await expect(page.getByText("2 confirmed")).toBeVisible();
  });
}

test("tries again when Google is busy", async ({ page }, info) => {
  await review(page, `[busy-once] ${info.project.name} website for our bakery. We have our logo.`, AI);
  await expect(page.getByText("Read by AI, then checked by our rules.")).toBeVisible();
});

test("still works when the network drops", async ({ page }) => {
  await page.goto(`${NO_KEY}/app`);
  await page.route("**/api/suggest", (r) => r.abort());
  await page.getByLabel("Your client’s message").fill(BAKERY);
  await page.getByRole("button", { name: "Find what to ask" }).click();
  await expect(page.getByText("5 confirmed")).toBeVisible();
});

test("bad input gets a clear message and keeps what was typed", async ({ page }) => {
  await page.goto(`${NO_KEY}/app`);
  const box = page.getByLabel("Your client’s message");
  const go = page.getByRole("button", { name: "Find what to ask" });
  await go.click();
  await expect(page.getByText("Paste the client's request first.")).toBeVisible();
  await box.fill("   \n  ");
  await go.click();
  await expect(page.getByText("Paste the client's request first.")).toBeVisible();
  await box.fill("website");
  await go.click();
  await expect(page.getByText("That is very short.")).toBeVisible();
  await box.fill("a website please ".repeat(400));
  await go.click();
  await expect(page.getByText("Please keep it under 6,000.")).toBeVisible();
  await expect(box).toHaveValue(/a website please/);
});

test("the landing page explains the product and opens an example", async ({ page }) => {
  await page.goto(NO_KEY);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("before you give a price");
  await expect(page.getByText("1 of 5")).toBeVisible();
  await page.getByRole("button", { name: "Who will supply the photos, prices and text, and when?" }).click();
  await page.getByRole("button", { name: "Should customers pay online, or on pickup or delivery?" }).click();
  await expect(page.getByText("3 of 5")).toBeVisible();
  await page.getByRole("link", { name: "See an example" }).click();
  await expect(page.getByText("Next: send your client the questions below.")).toBeVisible();
  await expect(page.getByText("5 confirmed")).toBeVisible();
  // A link to another example must not wipe the draft that is already open.
  await page.goto(`${NO_KEY}/app?sample=1`);
  await expect(page.getByText("Your earlier draft is still here")).toBeVisible();
  await expect(page.getByText("5 confirmed")).toBeVisible();
});

test("nonsense and code are shown as plain text", async ({ page }) => {
  await review(page, '<img src=x onerror="document.title=1"> asdf qwer 😀😀');
  await expect(page.getByText("We could not find a project in this message.")).toBeVisible();
  await expect(page).toHaveTitle(/BriefReady/);
});

test("a second message, a reload and undo all behave", async ({ page }) => {
  await review(page, BAKERY);
  await page.reload();
  await expect(page.getByText("5 confirmed")).toBeVisible();
  await show(page, "Brief");
  await page.getByRole("button", { name: "Remove Feature: show our menu" }).click();
  await expect(page.getByText("4 confirmed")).toBeVisible();
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(page.getByText("5 confirmed")).toBeVisible();
  await page.getByRole("button", { name: "New message" }).click();
  await page.getByRole("button", { name: "Keep working" }).click();
  await expect(page.getByText("5 confirmed")).toBeVisible();
  await page.getByRole("button", { name: "New message" }).click();
  await page.getByRole("button", { name: "Clear draft" }).click();
  await expect(page.getByLabel("Your client’s message")).toHaveValue("");
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  await review(page, "Build a modern website quickly");
  await expect(page.getByText("1 confirmed")).toBeVisible();
});

test("a damaged saved draft does not break the page", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("briefready.draft.v1", '{"text":"x","brief":{"points":5}}'));
  await page.goto(`${NO_KEY}/app`);
  await expect(page.getByRole("button", { name: "Find what to ask" })).toBeEnabled();
});

test("works when the browser refuses to save or copy", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error("blocked");
    };
    navigator.clipboard.writeText = () => Promise.reject(new Error("blocked"));
  });
  await review(page, BAKERY);
  await expect(page.getByText("This browser is not saving your draft.")).toBeVisible();
  await show(page, "Questions");
  await page.getByRole("button", { name: "Copy questions" }).click();
  await expect(page.getByLabel("Text to copy")).toHaveValue(/Who will supply/);
});

test("a client reply updates the brief only after it is accepted", async ({ page }) => {
  await review(page, BAKERY);
  await show(page, "Questions");
  await page.getByRole("button", { name: "Copy questions" }).click();
  await page.getByLabel("Got a reply?").fill("1. We will send photos and prices by Monday\n2. Cash on pickup\n3. not sure\n4. 20 October");
  await page.getByRole("button", { name: "Read the reply" }).click();
  await expect(page.getByText("Check these before they go in")).toBeVisible();
  await expect(page.getByText("This does not answer the question yet.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("1 of 5 tasks ready to start");
  await page.getByRole("button", { name: "Update the brief" }).click();
  await expect(page.getByText("added to the brief.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).not.toHaveText("1 of 5 tasks ready to start");
});

test("contradictions can be settled", async ({ page }) => {
  await review(page, "Website for my salon. No rush on this, but I need it by Friday.");
  await expect(page.getByText("The message disagrees with itself")).toBeVisible();
  await page.getByRole("button", { name: "Keep the second" }).click();
  await expect(page.getByText("The message disagrees with itself")).toBeHidden();
  await expect(page.getByText("0 unclear")).toBeVisible();
});

test("works with the keyboard alone", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop check");
  await page.goto(`${NO_KEY}/app`);
  await expect(page.getByRole("button", { name: "Find what to ask" })).toBeEnabled();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.type(BAKERY);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    if (await page.getByRole("button", { name: "Fill in Pages" }).evaluate((e) => e === document.activeElement)) break;
  }
  await page.keyboard.press("Enter");
  await page.keyboard.type("Home and menu");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Added by you")).toBeVisible();
});

test("passes automated accessibility checks and fits the screen", async ({ page }) => {
  const check = async () => {
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  };
  await page.goto(NO_KEY);
  await page.waitForTimeout(3500); // let the opening animation finish
  await check();
  await page.goto(`${NO_KEY}/app`);
  // The button fades in once the saved draft has been read, so measure it after that.
  const go = page.getByRole("button", { name: "Find what to ask" });
  await expect(go).toBeEnabled();
  await expect(go).toHaveCSS("opacity", "1");
  await check();
  await review(page, "Website for my salon. No rush on this, but I need it by Friday. https://example.com/" + "a".repeat(150));
  for (const t of ["Message", "Brief", "Questions"] as const) {
    await show(page, t);
    await check();
  }
  await page.setViewportSize({ width: 320, height: 640 });
  await check();
});

test("the API refuses bad requests", async ({ request }) => {
  const post = (data: unknown) => request.post(`${NO_KEY}/api/suggest`, { data: data as string, headers: { "content-type": "application/json" } });
  expect((await post("{oops")).status()).toBe(400);
  expect((await post({ text: 5 })).status()).toBe(400);
  expect((await post({ text: "" })).status()).toBe(400);
  expect((await post({ text: "x".repeat(7000) })).status()).toBe(400);
  expect((await post({ text: "x".repeat(50_000) })).status()).toBe(413);
  expect(await (await post({ text: "We need a website" })).json()).toEqual({ source: "rules", reason: "no-key" });
});

test("one visitor cannot use up the AI", async ({ request }) => {
  const headers = { "x-forwarded-for": `burst-${Math.random()}` };
  const sources = await Promise.all(Array.from({ length: 24 }, async () => (await (await request.post(`${AI}/api/suggest`, { data: { text: "We need a website" }, headers })).json()).source));
  expect(sources.filter((s) => s === "ai")).toHaveLength(20);
  expect(sources.filter((s) => s === "rules")).toHaveLength(4);
});
