import { expect, test } from "@playwright/test";

test.skip(process.env.NEXT_PUBLIC_FIREBASE_EMULATORS !== "1", "Requires local Firebase emulators");
test.use({ viewport: { width: 320, height: 720 }, hasTouch: true });

test("save a guest draft, isolate accounts and reopen from history", async ({ page }) => {
  const owner = `${crypto.randomUUID()}@example.com`;
  const password = crypto.randomUUID();
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  async function authenticate(email: string, action: string) {
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await button(action).tap();
    await expect(page.getByText(email, { exact: true })).toBeVisible();
  }
  await page.goto("/split");
  const person = page.getByLabel("Name", { exact: true });
  await person.fill("Alex");
  await person.press("Enter");
  await page.getByLabel("Item name").fill("Squid");
  await page.getByLabel("Unit price").fill("12");
  await button("Increase quantity").tap();
  await page.getByRole("group", { name: "Squid 1" }).getByText("Alex").tap();
  await page.getByLabel("Surcharge (%)").fill("10");
  const history = page.getByText("Bill history", { exact: true });
  await history.tap();
  await expect(page.getByText(/Local emulator/)).toBeVisible();
  await authenticate(owner, "Create account");
  await button("Save draft").tap();
  await expect(page.getByText("Draft saved.")).toBeVisible();
  await page.getByLabel("Item name").fill("Chips");
  await page.getByRole("button", { name: /Squid/ }).tap();
  await expect(page.getByLabel("Item name")).toHaveValue("Chips");
  await page.getByLabel("Item name").fill("Squid");
  await button("Sign out").tap();
  await expect(page.getByLabel("Item name")).toHaveValue("");
  await authenticate(`${crypto.randomUUID()}@example.com`, "Create account");
  await expect(page.getByText("No saved bills yet.")).toBeVisible();
  await expect(page.getByText("Squid", { exact: false })).toHaveCount(0);
  await button("Sign out").tap();
  await page.reload();
  await history.press("Enter");
  await authenticate(owner, "Sign in");
  await page.getByRole("button", { name: /Squid/ }).tap();
  await expect(page.getByLabel("Unit price")).toHaveValue("12");
  await expect(page.getByLabel("Surcharge (%)")).toHaveValue("10");
  await page.getByRole("group", { name: "Squid 2" }).getByText("Alex").tap();
  await page.getByLabel("Receipt total (AUD)").fill("26.40");
  await expect(button("Copy summary")).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
