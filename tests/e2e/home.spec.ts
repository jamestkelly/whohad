import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 320, height: 720 } });

test("the public home page exposes the roadmap by keyboard", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Who had the squid?" })).toBeVisible();
  await page.getByRole("link", { name: "GitHub" }).focus();
  await page.keyboard.press("Tab");
  const roadmap = page.getByRole("link", { name: "View roadmap" });
  await expect(roadmap).toBeFocused();
  await expect(roadmap).toHaveAttribute("href", "https://github.com/users/jamestkelly/projects/5");
});
