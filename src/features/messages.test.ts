import { expect, test } from "vitest";
import en from "../messages/en.json";
import fr from "../messages/fr.json";
import { languages } from "./messages";

test("both catalogues render every message with the same ICU arguments", () => {
  expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
  const args = {
    count: 2,
    n: 1,
    currency: "EUR",
    name: "Alex",
    label: "Rice",
    unit: "0.01",
    date: "2026",
    total: "12",
  };
  for (const key of Object.keys(en) as (keyof typeof en)[]) {
    const variables = (text: string) =>
      Array.from(text.matchAll(/\{(\w+)[},]/g), (m) => m[1]).sort();
    expect(variables(fr[key]), key).toEqual(variables(en[key]));
    for (const { t } of Object.values(languages)) {
      const value = t(key, args);
      expect(value.trim(), key).not.toBe("");
      expect(value, key).not.toBe(key);
    }
  }
});
