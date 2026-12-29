import { expect, test } from "vitest";
import en from "../messages/en.json";
import { languages } from "./messages";

test("all catalogues render every message with the same ICU arguments", () => {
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
  for (const { t, messages, locale } of Object.values(languages)) {
    expect(Object.keys(messages).sort(), locale).toEqual(Object.keys(en).sort());
    const variables = (text: string) =>
      Array.from(text.matchAll(/\{(\w+)[},]/g), (m) => m[1]).sort();
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(variables(messages[key]), `${locale}: ${key}`).toEqual(variables(en[key]));
      const value = t(key, args);
      expect(value.trim(), key).not.toBe("");
      expect(value, key).not.toBe(key);
    }
  }
});
