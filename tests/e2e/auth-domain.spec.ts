import { expect, test } from "@playwright/test";

test("Firebase helpers load on the editor origin without redirects", async ({ request }) => {
  test.skip(!process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, "Requires hosted auth configuration");
  for (const path of ["handler", "iframe", "handler.js", "iframe.js", "experiments.js"]) {
    const response = await request.get(`/__/auth/${path}`, { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain(
      path.endsWith(".js") ? "javascript" : "html",
    );
  }
});
