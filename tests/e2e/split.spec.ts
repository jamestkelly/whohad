import { expect, test, type Page } from "@playwright/test";

async function choose(page: Page, name: string, option: string) {
  await page.getByRole("combobox", { name, exact: true }).tap();
  await page.getByRole("option", { name: option, exact: true }).tap();
}

test.use({ viewport: { width: 320, height: 720 }, isMobile: true, hasTouch: true });

for (const [label, lang, total, copy] of [
  ["한국어", "ko", "합계", "요약 복사"],
  ["日本語", "ja", "合計", "明細をコピー"],
  ["简体中文", "zh-CN", "合计", "复制明细"],
  ["繁體中文", "zh-TW", "合計", "複製明細"],
]) {
  test(`${label} keeps bill data, translates the receipt and survives navigation`, async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/split");
    await page.getByLabel("Bill title").fill("Lunch · 午餐");
    await choose(page, "Bill currency", "JPY");
    await page.getByRole("button", { name: "Equally" }).tap();
    await page.getByLabel("Number of people").fill("2");
    await page.getByLabel("Receipt total (JPY)").fill("501");
    await choose(page, "Language", label);
    await expect(page.locator("article")).toContainText("Lunch · 午餐");
    await expect(page.locator("article")).toContainText(total);
    await page.getByRole("button", { name: copy }).tap();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toContain("WhoHad · JPY");
    expect(text).toContain(`${total}:`);
    expect(text).toMatch(/251[\s\S]*250/);
    for (const path of ["/split", "/", "/account", "/bills", "/claim"]) {
      if (path !== "/split") await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.getByRole("combobox").first()).toHaveText(label);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    }
  });
}

test("disclosures line up with dropdown arrows and toggle by keyboard and touch", async ({
  page,
}) => {
  await page.goto("/split");
  const details = page.getByText("Bill details", { exact: true });
  await details.press("Enter");
  await expect(details.locator("svg")).toHaveCSS("rotate", "180deg");
  await expect(page.getByLabel("Location")).toBeVisible();
  await choose(page, "Language", "Français");
  const arrow = page.locator("header [role=combobox] svg").last();
  const x = await arrow.evaluate((el) => el.getBoundingClientRect().x);
  for (const trigger of await page.locator("summary").all()) {
    await expect(trigger.locator("svg")).toBeVisible();
    const offsets = await trigger.evaluate((el) => {
      const row = el.getBoundingClientRect();
      const icon = el.querySelector("svg")?.getBoundingClientRect();
      return icon && [icon.x, icon.y + icon.height / 2 - row.y - row.height / 2];
    });
    expect(offsets).toEqual([x, 0]);
  }
  await page.getByText("Détails de la note", { exact: true }).tap();
  await expect(page.getByLabel("Lieu")).toBeHidden();
});

test("language changes preserve the bill and currency while translating the receipt", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/split");
  await page.getByLabel("Bill title").fill("Sydney lunch");
  await choose(page, "Bill currency", "EUR");
  await page.getByRole("button", { name: "Equally" }).tap();
  await page.getByLabel("Number of people").fill("2");
  await page.getByLabel("Receipt total (EUR)").fill("12,50");
  await choose(page, "Language", "Français");
  await expect(page.getByLabel("Devise")).toHaveText("EUR");
  await expect(page.getByLabel("Titre de la note")).toHaveValue("Sydney lunch");
  await page.getByRole("button", { name: "Copier le résumé" }).tap();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain("Sydney lunch");
  expect(text).toMatch(/Personne 1: 6,25\s€/);
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await page.goto("/account");
  await choose(page, "Devise par défaut", "JPY");
  await choose(page, "Apparence", "Sombre");
  await page.getByRole("link", { name: "Nouvelle note" }).tap();
  await expect(page.getByLabel("Devise")).toHaveText("JPY");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("a named equal split uses the receipt currency and reconciles rounding", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/split");
  await page.getByLabel("Bill title").fill("Friday dinner");
  await page.getByText("Bill details", { exact: true }).tap();
  await page.getByLabel("Location").fill("Tokyo");
  await page.getByLabel("Description").fill("Birthday");
  await choose(page, "Bill currency", "JPY");
  await page.getByRole("button", { name: "Equally" }).tap();
  await page.getByLabel("Number of people").fill("3");
  await page.getByLabel("Receipt total (JPY)").fill("100.5");
  const copy = page.getByRole("button", { name: "Copy summary" });
  await expect(copy).toBeDisabled();
  await page.getByLabel("Receipt total (JPY)").fill("100");
  await copy.tap();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain("Friday dinner");
  expect(text).toContain("Tokyo");
  expect(text).toContain("Birthday");
  expect(text.match(/¥\d+/g)?.slice(0, 3)).toEqual(["¥34", "¥33", "¥33"]);
  await choose(page, "Bill currency", "KWD");
  await page.getByLabel("Receipt total (KWD)").fill("1.005");
  await expect(page.getByText(/0\.335/).first()).toBeVisible();
});

test("split and copy a receipt without a backend", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const start = page.getByRole("link", { name: "Split a bill" });
  await expect(start).toBeVisible();
  await start.tap();
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  for (const name of ["Alex", "Jo"]) {
    await page.getByLabel("Name", { exact: true }).fill(name);
    await button("Add person").tap();
  }
  await page.getByLabel("Item name").fill("Squid");
  await page.getByLabel("Unit price").fill("12.00");
  await button("Increase quantity").tap();
  await page.getByLabel("Surcharge (%)").fill("10");
  await page.getByLabel("Receipt total (AUD)").fill("26.40");
  const copy = button("Copy summary");
  await expect(copy).toBeDisabled();
  await page.getByRole("group", { name: "Squid 1" }).getByText("Alex").tap();
  const second = page.getByRole("group", { name: "Squid 2" });
  await second.getByText("Alex").tap();
  await second.getByText("Jo").tap();
  await expect(page.getByText("$19.80")).toBeVisible();
  await button("Equally").tap();
  await expect(page.getByText("$13.20")).toHaveCount(2);
  await button("By item").tap();
  await page.getByLabel("Receipt total (AUD)").fill("26.41");
  await expect(copy).toBeDisabled();
  await page.getByLabel("Receipt total (AUD)").fill("26.40");
  await copy.tap();
  await expect(page.getByText("Summary copied.")).toBeVisible();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain("Alex: $19.80");
  expect(text).toContain("Jo: $6.60");
  expect(text).toContain("Total: $26.40");
  expect(text).toContain("Squid 2 · Alex + Jo");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("edit items and remove assignments by keyboard in dark mode", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/split");
  const name = page.getByLabel("Name", { exact: true });
  await name.fill("Sam");
  await name.press("Enter");
  await expect(name).toBeFocused();
  await name.fill("sam");
  await expect(page.getByText("Use a different name for each person.")).toBeVisible();
  await name.fill("Kit");
  await name.press("Enter");
  await page.getByLabel("Item name").fill("Chips");
  await page.getByLabel("Unit price").fill("8");
  await page.getByRole("button", { name: "Sam", exact: true }).press("Space");
  await page.getByRole("button", { name: "+ Add item" }).press("Enter");
  const drink = page.getByRole("region", { name: "Item 2" });
  await drink.getByLabel("Item name").fill("Tea");
  await drink.getByLabel("Unit price").fill("3.5");
  await drink.getByRole("button", { name: "Kit" }).press("Space");
  await page.getByLabel("Receipt total (AUD)").fill("11.50");
  const copy = page.getByRole("button", { name: "Copy summary" });
  await expect(copy).toBeEnabled();
  await page.getByRole("button", { name: "Remove Kit" }).press("Enter");
  await expect(copy).toBeDisabled();
  await expect(page.getByText("Assign every serving to at least one person.")).toBeVisible();
  await drink.getByRole("button", { name: "Remove" }).press("Enter");
  await page.getByLabel("Receipt total (AUD)").fill("8");
  await expect(copy).toBeEnabled();
});
