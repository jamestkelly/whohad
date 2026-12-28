import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 320, height: 720 }, hasTouch: true });

test("the public home page exposes the roadmap by keyboard", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Who had the squid?" })).toBeVisible();
  await page.getByRole("link", { name: "GitHub" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Split a bill" })).toBeFocused();
  await page.keyboard.press("Tab");
  const roadmap = page.getByRole("link", { name: "View roadmap" });
  await expect(roadmap).toBeFocused();
  await expect(roadmap).toHaveAttribute("href", "https://github.com/users/jamestkelly/projects/5");
});

test("check the sample receipt total by keyboard", async ({ page }) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Check total" });
  await expect(trigger).toBeVisible();
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Check total" });
  const amount = dialog.getByRole("textbox", { name: "Receipt total (AUD)" });
  await expect(amount).toBeFocused();
  await amount.fill("144.10");
  await expect(dialog.getByRole("status")).toHaveText("Matches the sample bill.");
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(amount).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`check total fits a narrow touch screen in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/");
    await page.getByRole("button", { name: "Check total" }).tap();
    const dialog = page.getByRole("dialog", { name: "Check total" });
    const amount = dialog.getByLabel("Receipt total (AUD)");
    await amount.tap();
    await amount.fill("144.101");
    const status = dialog.getByRole("status");
    await expect(status).toHaveText("Use up to two decimal places.");
    await amount.fill("144");
    await expect(status).toHaveText("The sample bill totals $144.10.");
    await amount.fill("144,1");
    await expect(status).toHaveText("Matches the sample bill.");
    await expect(dialog).toBeInViewport({ ratio: 1 });
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await dialog.getByRole("button", { name: "Close" }).tap();
    await expect(dialog).toBeHidden();
  });
}
