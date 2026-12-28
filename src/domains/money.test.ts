import { expect, test } from "vitest";
import { addMoney, parseMoney } from "./money";

test("parse decimal amounts without rounding through floating point", () => {
  expect(parseMoney("0.29", "AUD")).toEqual({ currency: "AUD", minor: 29 });
  expect(parseMoney("00144,1", "AUD")?.minor).toBe(14410);
  expect(parseMoney("1200", "JPY")?.minor).toBe(1200);
  expect(parseMoney("1.234", "KWD")?.minor).toBe(1234);
  expect(parseMoney("0", "KWD")?.minor).toBe(0);
  expect(parseMoney("90071992547409.91", "AUD")?.minor).toBe(Number.MAX_SAFE_INTEGER);
});

test("reject malformed, overprecise and unsafe amounts", () => {
  for (const value of ["", "-1", "1e2", "1.", "1,2.3", "1.000", "90071992547409.92"]) {
    expect(parseMoney(value, "AUD")).toBeUndefined();
  }
  expect(parseMoney("1.0", "JPY")).toBeUndefined();
  expect(parseMoney("1.2345", "KWD")).toBeUndefined();
});

test("only add amounts in one currency within the safe integer range", () => {
  const cent = { currency: "AUD", minor: 1 } as const;
  expect(addMoney(cent, cent)).toEqual({ currency: "AUD", minor: 2 });
  expect(() => addMoney(cent, { currency: "JPY", minor: 1 })).toThrow(/currency/);
  expect(() => addMoney(cent, { currency: "AUD", minor: Number.MAX_SAFE_INTEGER })).toThrow();
});
