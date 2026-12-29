import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 320, height: 720 }, hasTouch: true });

test("public previews use generic artwork and private routes opt out of indexing", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    /^https:\/\/whohad\.vercel\.app\/opengraph-image/,
  );
  for (const path of ["/account", "/bills", "/split?bill=test", "/claim"]) {
    const response = await request.get(path);
    expect(response.headers()["x-robots-tag"]).toContain("noindex");
  }
});

test("short translated navigation links keep a full touch target", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("combobox").tap();
  await page.getByRole("option", { name: "한국어" }).tap();
  for (const path of ["/", "/account", "/bills", "/split"]) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("lang", "ko");
    const small = await page
      .locator("header a, footer a")
      .evaluateAll((links) =>
        links.filter((el) => el.getBoundingClientRect().width < 44).map((el) => el.textContent),
      );
    expect(small).toEqual([]);
  }
});

test("keyboard selection scrolls to the last currency", async ({ page }) => {
  await page.goto("/split");
  const trigger = page.getByRole("combobox", { name: "Bill currency" });
  await trigger.press("Enter");
  await page.keyboard.press("End");
  await expect(page.getByRole("option", { name: "VND" })).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveText("VND");
  await expect(trigger).toBeFocused();
});

test("open menus match the trigger width and sit below it", async ({ page }) => {
  for (const width of [1920, 320]) {
    await page.setViewportSize({ width, height: 800 });
    for (const [path, name] of [
      ["/", "Language"],
      ["/split", "Bill currency"],
      ["/account", "Default currency"],
      ["/account", "Appearance"],
    ]) {
      await page.goto(path);
      const trigger = page.getByRole("combobox", { name, exact: true });
      if (width === 320) await trigger.tap();
      else await trigger.click();
      const menu = page.getByRole("listbox");
      await expect(menu).toBeVisible();
      const button = await trigger.boundingBox();
      const popup = await menu.boundingBox();
      if (!button || !popup) throw Error("Missing open menu");
      expect(popup.x).toBeCloseTo(button.x, 0);
      expect(popup.width).toBeCloseTo(button.width, 0);
      expect(popup.y - button.y - button.height).toBeCloseTo(6, 0);
      expect(popup.y + popup.height).toBeLessThanOrEqual(800);
      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();
      await expect(trigger).toBeFocused();
    }
  }
});

test("headers group controls and keep the same edges across pages", async ({ page }) => {
  for (const width of [1200, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    let edges: number[] | undefined;
    for (const path of ["/", "/split", "/account", "/bills", "/claim"]) {
      await page.goto(path);
      const header = page.locator("header");
      const language = header.getByRole("combobox").first();
      await expect(language).toBeVisible();
      const layout = await header.evaluate((el) => {
        const select = el.querySelector('[role="combobox"]');
        if (!select) throw Error("Missing language");
        const rect = select.getBoundingClientRect();
        const brand = el.querySelector("a")?.getBoundingClientRect();
        const bar = el.firstElementChild?.getBoundingClientRect();
        if (!brand || !bar) throw Error("Missing brand");
        const next = select.parentElement?.nextElementSibling?.getBoundingClientRect();
        return {
          edges: [brand.left, bar.right],
          top: brand.top,
          controlTop: rect.top,
          height: rect.height,
          padding: parseFloat(getComputedStyle(select).paddingRight),
          gap: next ? next.left - rect.right : 0,
        };
      });
      expect(layout.controlTop).toBe(layout.top);
      edges ??= layout.edges;
      expect(layout.edges).toEqual(edges);
      expect(layout.height).toBeGreaterThanOrEqual(44);
      expect(layout.padding).toBeGreaterThanOrEqual(32);
      if (path === "/" || path === "/split") expect(layout.gap).toBeGreaterThanOrEqual(8);
      expect(layout.gap).toBeLessThanOrEqual(24);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  }
});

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
