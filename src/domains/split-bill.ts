import { addMoney, type Money } from "./money";

type Bill = {
  total: Money;
  items: readonly { amount: Money; participants: readonly string[] }[];
  /** Signed basis points on the subtotal: 1000 adds 10%, -500 deducts 5%. */
  adjustmentBps?: number;
};

export function adjustedTotal(subtotal: Money, adjustmentBps: number): Money {
  if (!Number.isSafeInteger(adjustmentBps) || adjustmentBps < -10000) {
    throw new RangeError("Invalid adjustment in basis points");
  }
  const minor = Number(
    (BigInt(subtotal.minor) * (10000n + BigInt(adjustmentBps)) + 5000n) / 10000n,
  );
  if (!Number.isSafeInteger(minor)) throw new RangeError("Total is too large");
  return { currency: subtotal.currency, minor };
}

export function splitBill({ items, total, adjustmentBps = 0 }: Bill): Map<string, Money> {
  if (!items.length) throw new RangeError("A bill needs at least one item");
  const { currency } = total;
  let subtotal: Money = { currency, minor: 0 };
  const portions = new Map<string, number>();
  for (const { amount, participants } of items) {
    subtotal = addMoney(subtotal, amount);
    const ids = [...participants].sort();
    if (!ids.length || ids.some((id, i) => !id.trim() || id === ids[i - 1])) {
      throw new RangeError("Each item needs distinct participant IDs");
    }
    const each = Math.floor(amount.minor / ids.length);
    const extra = amount.minor % ids.length;
    ids.forEach((id, index) => {
      const portion = each + (index < extra ? 1 : 0);
      portions.set(id, (portions.get(id) ?? 0) + portion);
    });
  }

  // Round the receipt once, then give spare units to the largest fractional shares.
  if (total.minor !== adjustedTotal(subtotal, adjustmentBps).minor) {
    throw new RangeError("Receipt total does not match the adjusted subtotal");
  }
  const factor = 10000n + BigInt(adjustmentBps);
  let remaining = total.minor;
  const ranked = Array.from(portions, ([id, portion]) => {
    const scaled = BigInt(portion) * factor;
    const minor = Number(scaled / 10000n);
    remaining -= minor;
    return { id, minor, fraction: Number(scaled % 10000n) };
  });
  ranked.sort((a, b) => b.fraction - a.fraction || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return new Map(
    ranked.map(({ id, minor }, i) => [id, { currency, minor: minor + (i < remaining ? 1 : 0) }]),
  );
}
