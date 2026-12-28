import { expect, test } from "vitest";
import { splitBill } from "./split-bill";

function aud(minor: number) {
  return { currency: "AUD", minor } as const;
}

test("split two shared drinks and a 10% Sunday surcharge on a $131 dinner", () => {
  const shares = splitBill({
    total: aud(14410),
    adjustmentBps: 1000,
    items: [
      { amount: aud(3400), participants: ["Alex"] },
      { amount: aud(2700), participants: ["Sam"] },
      { amount: aud(2200), participants: ["Jo"] },
      { amount: aud(2800), participants: ["Kit"] },
      { amount: aud(1200), participants: ["Alex", "Sam"] },
      { amount: aud(800), participants: ["Jo", "Kit"] },
    ],
  });
  expect(shares).toEqual(
    new Map([
      ["Alex", aud(4400)],
      ["Sam", aud(3630)],
      ["Jo", aud(2860)],
      ["Kit", aud(3520)],
    ]),
  );
  expect([...shares.values()].reduce((sum, share) => sum + share.minor, 0)).toBe(14410);
});

test("equal shares follow stable IDs when participants move or an item is reassigned", () => {
  const total = aud(100);
  const split = (participants: string[]) =>
    splitBill({ total, items: [{ amount: total, participants }] });
  const original = split(["C", "A", "B"]);
  expect(original).toEqual(
    new Map([
      ["A", aud(34)],
      ["B", aud(33)],
      ["C", aud(33)],
    ]),
  );
  expect(split(["B", "C", "A"])).toEqual(original);
  expect(split(["B", "C"])).toEqual(
    new Map([
      ["B", aud(50)],
      ["C", aud(50)],
    ]),
  );
});

test("round once and prioritise larger fractions, then stable IDs", () => {
  const items = [
    { amount: aud(1), participants: ["B"] },
    { amount: aud(1), participants: ["A"] },
    { amount: aud(3), participants: ["C"] },
  ];
  expect(splitBill({ items, total: aud(7), adjustmentBps: 3000 })).toEqual(
    new Map([
      ["A", aud(2)],
      ["B", aud(1)],
      ["C", aud(4)],
    ]),
  );
  expect(splitBill({ items, total: aud(4), adjustmentBps: -2000 })).toEqual(
    new Map([
      ["A", aud(1)],
      ["B", aud(1)],
      ["C", aud(2)],
    ]),
  );
});

test("shares reconcile to the last unit across currencies and rounding boundaries", () => {
  for (const currency of ["AUD", "JPY", "KWD"] as const) {
    for (let minor = 0; minor <= 100; minor++) {
      const items = [{ amount: { currency, minor }, participants: ["A", "B", "C"] }];
      const total = { currency, minor: minor + Math.round(minor / 10) };
      const shares = splitBill({ items, total, adjustmentBps: 1000 });
      expect([...shares.values()].reduce((sum, share) => sum + share.minor, 0)).toBe(total.minor);
    }
  }
});

test("reject unassigned or duplicate allocations and inconsistent receipts", () => {
  const total = aud(100);
  for (const participants of [[], [" "], ["A", "A"]]) {
    expect(() => splitBill({ total, items: [{ amount: total, participants }] })).toThrow(
      /participant/,
    );
  }
  const items = [{ amount: total, participants: ["A"] }];
  expect(() => splitBill({ items: [], total: aud(0) })).toThrow();
  expect(() => splitBill({ items, total: aud(99) })).toThrow(/total/);
  expect(() => splitBill({ items, total: { currency: "JPY", minor: 100 } })).toThrow(/currency/);
  expect(() => splitBill({ items, total: aud(0), adjustmentBps: -10001 })).toThrow();
});
