import { expect, test } from "@playwright/test";

test.skip(process.env.NEXT_PUBLIC_FIREBASE_EMULATORS !== "1", "Requires local Firebase emulators");
test.use({ viewport: { width: 320, height: 720 }, hasTouch: true });

test("later edits stay private and deleting the bill revokes the guest snapshot", async ({
  page,
  browser,
}) => {
  await page.goto("/split");
  await page.getByText("Sign in to save or invite guests").tap();
  await page.getByLabel("Email").fill(`${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Password").fill(crypto.randomUUID());
  await page.getByRole("button", { name: "Create account" }).tap();
  await expect(page.getByText("Changes save automatically.")).toBeVisible();
  await page.getByLabel("Bill title").fill("Shared title");
  await page.getByRole("button", { name: "Invite guests" }).tap();
  const url = await page.getByLabel("Guest link").inputValue();
  const privateUrl = page.url();
  await page.getByRole("link", { name: "My bills" }).tap();
  await page.getByRole("link", { name: "Rename" }).tap();
  await expect(page.getByText("Bill title", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Bill title")).toBeFocused();
  await page.keyboard.type("Private revision");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(privateUrl);
  await page.reload();
  await expect(page.getByLabel("Bill title")).toHaveValue("Private revision");
  const guest = await browser.newPage();
  await guest.goto(url);
  await expect(guest.getByText("Shared title")).toBeVisible();
  await expect(guest.getByText("Private revision")).toHaveCount(0);
  await page.getByRole("link", { name: "My bills" }).tap();
  await expect(page.getByRole("link", { name: /Private revision/ })).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete" }).tap();
  await expect(page.getByText("No saved bills yet.")).toBeVisible();
  await guest.reload();
  await expect(guest.getByText(/Link unavailable/)).toBeVisible();
  await guest.close();
  await page.getByRole("link", { name: "Account" }).tap();
  await page.getByLabel("Display name").fill("Alex");
  await page.getByRole("button", { name: "Save profile" }).tap();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Display name")).toHaveValue("Alex");
  await page.getByText("Close account").tap();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete account" }).tap();
  await expect(page.getByLabel("Email")).toBeVisible();
});

test("autosave keeps one private URL, retries offline and detects another tab's edits", async ({
  page,
  context,
  browser,
}) => {
  await page.goto("/account");
  await page.getByLabel("Email").fill(`${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Password").fill(crypto.randomUUID());
  await page.getByRole("button", { name: "Create account" }).tap();
  await expect(page.getByLabel("Display name")).toBeVisible();
  await page.getByRole("link", { name: "New bill" }).tap();
  await page.getByLabel("Bill title").fill("Dinner");
  await expect(page).toHaveURL(/\/split\?bill=\w{20}$/);
  const url = page.url();
  await context.setOffline(true);
  await page.getByLabel("Bill title").fill("Birthday dinner");
  await expect(page.getByText(/Offline/)).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Bill title")).toHaveValue("Birthday dinner");
  const other = await context.newPage();
  await other.goto(url);
  await expect(other.getByLabel("Bill title")).toHaveValue("Birthday dinner");
  await page.getByLabel("Bill title").fill("First edit");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await other.getByLabel("Bill title").fill("Second edit");
  await expect(other.getByText(/changed elsewhere/)).toBeVisible();
  await other.getByRole("button", { name: "Save as copy" }).click();
  await expect(other).not.toHaveURL(url);
  await other.close();
  await page.getByRole("link", { name: "My bills" }).tap();
  await expect(page.getByRole("link", { name: /First edit/ })).toHaveCount(1);
  await expect(page.getByRole("link", { name: /Second edit/ })).toHaveCount(1);
  const stranger = await browser.newPage();
  await stranger.goto(url);
  await stranger.getByLabel("Email").fill(`${crypto.randomUUID()}@example.com`);
  await stranger.getByLabel("Password").fill(crypto.randomUUID());
  await stranger.getByRole("button", { name: "Create account" }).click();
  await expect(stranger.getByText(/Bill unavailable/)).toBeVisible();
  await expect(stranger.getByLabel("Bill title")).toHaveCount(0);
  await stranger.close();
});

test("invite a guest, review their serving and revoke the link", async ({ page, browser }) => {
  await page.goto("/split");
  await page.getByText("Sign in to save or invite guests", { exact: true }).press("Enter");
  await page.getByLabel("Email").fill(`${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Password").fill(crypto.randomUUID());
  await page.getByRole("button", { name: "Create account" }).tap();
  await expect(page.getByText("Changes save automatically.")).toBeVisible();
  await page.getByLabel("Bill title").fill("Friday dinner");
  await page.getByText("Bill details", { exact: true }).tap();
  await page.getByLabel("Description").fill("Birthday");
  await page.getByLabel("Location").fill("Sydney");
  for (const name of ["Alex", "Sam"]) {
    const input = page.getByLabel("Name", { exact: true });
    await input.fill(name);
    await input.press("Enter");
  }
  await page.getByLabel("Item name").fill("Rice");
  await page.getByLabel("Unit price").fill("7");
  await page.getByRole("button", { name: "Increase quantity" }).tap();
  await page.getByRole("group", { name: "Rice 1" }).getByText("Alex").tap();
  await page.getByLabel("Receipt total (AUD)").fill("14");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Invite guests" }).tap();
  const link = page.getByLabel("Guest link");
  await expect(link).toBeVisible();
  const guest = await browser.newPage({
    viewport: { width: 320, height: 720 },
    colorScheme: "dark",
    hasTouch: true,
  });
  await guest.goto(await link.inputValue());
  await guest.getByRole("button", { name: "Sam" }).tap();
  await expect(guest.getByText("Friday dinner")).toBeVisible();
  await expect(guest.getByText("Birthday")).toBeVisible();
  await expect(guest.getByText(/Sydney/)).toBeVisible();
  await expect(guest.getByText(/Rice 1/)).toBeVisible();
  await expect(guest.getByRole("button", { name: "Claim Rice 1" })).toHaveCount(0);
  await expect(guest.getByText("$14.00")).toBeVisible();
  const late = await browser.newPage({
    viewport: { width: 320, height: 720 },
    colorScheme: "light",
  });
  await late.goto(await link.inputValue());
  await late.getByRole("button", { name: "Alex" }).press("Enter");
  await guest.getByRole("button", { name: "Claim Rice 2" }).tap();
  await expect(guest.getByText("Claimed by Sam")).toBeVisible();
  await late.getByRole("button", { name: "Claim Rice 2" }).press("Enter");
  await expect(late.getByText(/Could not claim/)).toBeVisible();
  await expect(late.getByText("Claimed by Sam")).toBeVisible();
  await late.close();
  await expect.poll(() => guest.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole("button", { name: "Refresh claims" }).press("Enter");
  await expect(page.getByText("Rice 2: Sam")).toBeVisible();
  await page.getByRole("button", { name: "Revoke link" }).tap();
  await expect(page.getByText("Link revoked.")).toBeVisible();
  await guest.reload();
  await expect(guest.getByText(/Link unavailable/)).toBeVisible();
  await guest.close();
  await page.getByRole("button", { name: "Apply claims" }).tap();
  await expect(
    page.getByRole("group", { name: "Rice 2" }).getByRole("button", { name: "Sam" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("group", { name: "Rice 1" }).getByRole("button", { name: "Alex" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Copy summary" })).toBeEnabled();
});

test.describe("when Google popups are blocked", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.open = () => null;
    });
    await page.goto("/split");
    await page.getByLabel("Item name").fill("Rice");
    await page.getByLabel("Unit price").fill("9.50");
    await page.getByText("Sign in to save or invite guests", { exact: true }).click();
    await expect(page.getByText(/Local emulator/)).toBeVisible();
    await page.getByRole("button", { name: "Continue with Google" }).click();
    await expect(page.getByRole("button", { name: "Continue in this tab" })).toBeVisible();
  });

  test("going back keeps the guest draft", async ({ page }) => {
    await page.getByRole("button", { name: "Continue in this tab" }).click();
    await expect(page).toHaveURL(/^http:\/\/127\.0\.0\.1:9099\//);
    await page.goBack();
    await expect(page.getByLabel("Item name")).toHaveValue("Rice");
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeEnabled();
  });

  test("unavailable tab storage leaves the editor open", async ({ page }) => {
    await page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new Error("Storage unavailable");
      };
    });
    await page.getByRole("button", { name: "Continue in this tab" }).click();
    await expect(page.getByText(/Could not start sign-in/)).toBeVisible();
    await expect(page.getByLabel("Item name")).toHaveValue("Rice");
  });

  test("same-tab login restores the draft once", async ({ page }) => {
    await page.getByRole("button", { name: "Continue in this tab" }).click();
    await expect(page).toHaveURL(/^http:\/\/127\.0\.0\.1:9099\//);
    await page.waitForLoadState("domcontentloaded");
    await page.getByText("Add new account").click();
    await page.locator("#email-input").fill(`${crypto.randomUUID()}@example.com`);
    await page.locator("#sign-in").click();
    await expect(page.getByRole("button", { name: "Save this bill to my account" })).toBeEnabled();
    await expect(page.getByLabel("Item name")).toHaveValue("Rice");
    await expect(page.getByLabel("Unit price")).toHaveValue("9.50");
    await page.reload();
    await expect(page.getByLabel("Item name")).toHaveValue("");
  });
});

test("a failed sign-in download keeps the guest draft and offers a retry", async ({ page }) => {
  await page.route("**/_next/static/**/*.js*", async (route) => {
    const response = await route.fetch();
    if ((await response.text()).includes("demo-whohad")) return route.abort();
    await route.fulfill({ response });
  });
  await page.goto("/split");
  await page.getByLabel("Item name").fill("Tea");
  await page.getByText("Sign in to save or invite guests", { exact: true }).click();
  await expect(page.getByText(/Could not load sign-in/)).toBeVisible();
  await page.unroute("**/_next/static/**/*.js*");
  await page.getByRole("button", { name: "Retry sign-in" }).click();
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeEnabled();
  await expect(page.getByLabel("Item name")).toHaveValue("Tea");
});

test("the first visible Google button opens sign-in even on a cold load", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 850 });
  const loading = Promise.withResolvers<void>();
  const ready = Promise.withResolvers<void>();
  await page.route("**/_next/static/**/*.js*", async (route) => {
    const response = await route.fetch();
    if (!(await response.text()).includes("demo-whohad")) return route.fulfill({ response });
    loading.resolve();
    await ready.promise;
    await route.fulfill({ response });
  });
  const google = page.getByRole("button", { name: "Continue with Google" });
  try {
    await page.goto("/split", { waitUntil: "domcontentloaded" });
    await page.getByText("Sign in to save or invite guests", { exact: true }).click();
    await loading.promise;
    expect(await google.isVisible()).toBe(false);
    await expect(page.getByText("Loading sign-in…")).toBeVisible();
  } finally {
    ready.resolve();
  }
  await google.waitFor();
  expect(await google.isEnabled()).toBe(true);
  const opened = page.waitForEvent("popup");
  await google.click();
  const popup = await opened;
  await expect(popup).toHaveURL(/^http:\/\/127\.0\.0\.1:9099\//);
  await popup.close();
});

test("cancel Google, then link a password account and reopen its private bill with Google", async ({
  page,
}) => {
  const email = `${crypto.randomUUID()}@example.com`;
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  async function popup(action: string) {
    const opened = page.waitForEvent("popup");
    await button(action).tap();
    const provider = await opened;
    await expect(provider).toHaveURL(/^http:\/\/127\.0\.0\.1:9099\//);
    await provider.waitForLoadState("domcontentloaded");
    return provider;
  }
  await page.goto("/split");
  await page.getByText("Sign in to save or invite guests", { exact: true }).press("Enter");
  await expect(page.getByText(/Local emulator/)).toBeVisible();
  await page.getByLabel("Item name").fill("Noodles");
  const google = "Continue with Google";
  await expect(button(google)).toBeEnabled();
  await (await popup(google)).close();
  await expect(page.getByText("Google sign-in cancelled.")).toBeVisible({ timeout: 10000 });
  await expect(page.getByLabel("Item name")).toHaveValue("Noodles");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(crypto.randomUUID());
  await button("Create account").tap();
  await button("Save this bill to my account").tap();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Account" }).tap();
  const link = await popup("Link Google account");
  await link.getByText("Add new account").click();
  await link.locator("#email-input").fill(email);
  await link.locator("#sign-in").click();
  await expect(page.getByText("Google account linked.")).toBeVisible();
  await button("Sign out").tap();
  const login = await popup(google);
  await login.getByText(email, { exact: true }).click();
  await expect(page.getByLabel("Display name")).toBeVisible();
  await page.getByRole("link", { name: "My bills" }).tap();
  await page.getByRole("link", { name: /Noodles/ }).tap();
  await expect(page.getByLabel("Item name")).toHaveValue("Noodles");
  await page.getByRole("link", { name: "Account" }).tap();
  await expect(page.getByLabel("Display name")).toBeVisible();
  await expect(button("Link Google account")).toHaveCount(0);
  await button("Sign out").tap();
  await page.getByLabel("Email").fill(`${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Password").fill(crypto.randomUUID());
  await button("Create account").tap();
  const conflict = await popup("Link Google account");
  await conflict.getByText(email, { exact: true }).click();
  await expect(page.getByText(/Your bills are unchanged/)).toBeVisible();
  await page.getByRole("link", { name: "My bills" }).tap();
  await expect(page.getByText("No saved bills yet.")).toBeVisible();
});

test("save a guest draft, isolate accounts and reopen from history", async ({ page }) => {
  const owner = `${crypto.randomUUID()}@example.com`;
  const password = crypto.randomUUID();
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  async function authenticate(email: string, action: string) {
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await button(action).tap();
    await expect(page.getByRole("button", { name: action, exact: true })).toHaveCount(0);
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
  const history = page.getByText("Sign in to save or invite guests", { exact: true });
  await history.tap();
  await expect(page.getByText(/Local emulator/)).toBeVisible();
  await authenticate(owner, "Create account");
  await button("Save this bill to my account").tap();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.getByLabel("Item name").fill("Chips");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("link", { name: "My bills" }).tap();
  await expect(page.getByLabel("Item name")).toHaveValue("Chips");
  await page.getByLabel("Item name").fill("Squid");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Account" }).tap();
  await button("Sign out").tap();
  await authenticate(`${crypto.randomUUID()}@example.com`, "Create account");
  await page.getByRole("link", { name: "My bills" }).tap();
  await expect(page.getByText("No saved bills yet.")).toBeVisible();
  await expect(page.getByText("Squid", { exact: false })).toHaveCount(0);
  await page.getByRole("link", { name: "Account" }).tap();
  await button("Sign out").tap();
  await authenticate(owner, "Sign in");
  await page.getByRole("link", { name: "My bills" }).tap();
  await page.getByRole("link", { name: /Bill for 1/ }).tap();
  await expect(page.getByLabel("Unit price")).toHaveValue("12");
  await expect(page.getByLabel("Surcharge (%)")).toHaveValue("10");
  await page.getByRole("group", { name: "Squid 2" }).getByText("Alex").tap();
  await page.getByLabel("Receipt total (AUD)").fill("26.40");
  await expect(button("Copy summary")).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
