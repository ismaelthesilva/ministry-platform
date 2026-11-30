import { expect, test, type Page } from "@playwright/test";

const errors = new WeakMap<Page, string[]>();

test.beforeEach(({ page }) => {
  const seen: string[] = [];
  errors.set(page, seen);
  page.on("pageerror", (e) => seen.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") seen.push(m.text());
  });
});

test.afterEach(({ page }) => {
  expect(errors.get(page), "browser errors").toEqual([]);
});

async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth
  );
  expect(overflow, "horizontal overflow in px").toBeLessThanOrEqual(0);
}

const verse = (page: Page, n: number) =>
  page.getByRole("button", { name: new RegExp(`^Verse ${n}\\b`) });

test("read, bookmark, highlight and write a note as a guest", async ({
  page,
}) => {
  await page.goto("/bible/en/john/3");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("John");

  await verse(page, 16).click();
  await page.getByRole("button", { name: "Highlight in green" }).click();
  await page.getByRole("button", { name: "Bookmark", exact: true }).click();
  await page.getByRole("button", { name: "My note" }).click();
  await page.getByRole("textbox", { name: "My note" }).fill("Loved by God");
  await page.getByRole("button", { name: "Save" }).click();
  await expectNoSidewaysScroll(page);

  // Everything survives a reload.
  await page.reload();
  await expect(
    page.locator('[data-verse="16"][data-hl="green"]').first()
  ).toBeVisible();
  await verse(page, 16).click();
  await expect(page.getByText("Loved by God")).toBeVisible();
  await expect(page.getByRole("button", { name: "Bookmarked" })).toBeVisible();

  await page.getByRole("link", { name: "Me", exact: true }).click();
  await expect(page.getByText("Loved by God")).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Sign in or create account/ })
  ).toHaveAttribute("href", "/login?callbackUrl=/bible/me");
  await expectNoSidewaysScroll(page);

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export my data" }).click();
  expect((await download).suggestedFilename()).toBe("veni-bible-study.json");
});

test("follow a plan and mark today as read", async ({ page }) => {
  await page.goto("/bible/plans");
  await page.getByRole("link", { name: /Bible in 1 Year/ }).click();
  await page.getByRole("button", { name: "Use this plan" }).click();
  await expect(
    page.getByRole("button", { name: "Stop following" })
  ).toBeVisible();

  const today = page.locator(".veni-today");
  await today.getByRole("button", { name: /^Mark as read/ }).click();
  await expect(page.getByText("1-day streak")).toBeVisible();
  await expect(page.getByText("1 of 365 days")).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.reload();
  await expect(page.getByText("1-day streak")).toBeVisible();

  await today.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/bible\/en\/[\w-]+\/\d+/);
  await page.getByRole("link", { name: "Plans", exact: true }).click();
  await expect(page.getByText("Your plan")).toBeVisible();
});

test("search finds a passage", async ({ page }) => {
  await page.goto("/bible/search");
  await page
    .getByRole("searchbox", { name: "Search the Bible" })
    .fill("John 3:16");
  await page.getByRole("link", { name: /Go to John 3:16/ }).click();
  await expect(page).toHaveURL(/\/bible\/en\/john\/3#v16/);
});

test("the home page fits the screen", async ({ page }) => {
  await page.goto("/bible");
  await expect(
    page.getByRole("heading", { name: "Veni Bible Study" })
  ).toBeVisible();
  await expectNoSidewaysScroll(page);
});
