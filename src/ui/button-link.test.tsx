import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { ButtonLink } from "./button-link";

test("button links work before JavaScript loads", () => {
  const html = renderToStaticMarkup(
    <ButtonLink variant="primary" href="/example">
      Example
    </ButtonLink>,
  );

  expect(html).toMatch(/<a\b[^>]*href="\/example"[^>]*>Example<\/a>/);
});
