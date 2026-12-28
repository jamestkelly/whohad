import { addMoney, type Money, parseMoney } from "../domains/money";
import { adjustedTotal, splitBill } from "../domains/split-bill";

export type Item = {
  id: number;
  name: string;
  price: string;
  units: { id: number; participants: string[] }[];
};

export type Draft = {
  people: string[];
  items: Item[];
  equal: boolean;
  rate: string;
  receipt: string;
};

export function dollars(minor: number) {
  const digits = String(minor).padStart(3, "0");
  return `$${digits.slice(0, -2)}.${digits.slice(-2)}`;
}

export function reconcile(
  people: string[],
  items: Item[],
  equal: boolean,
  rate: string,
  receipt: string,
) {
  const adjustmentBps = parseMoney(rate || "0", "AUD")?.minor;
  if (adjustmentBps === undefined)
    return { error: "Enter a percentage with up to two decimal places." };
  let subtotal: Money = { currency: "AUD", minor: 0 };
  const lines = [];
  try {
    for (const item of items) {
      const amount = parseMoney(item.price, "AUD");
      if (!item.name.trim() || !amount)
        return { error: "Enter a name and unit price for each item." };
      for (const { participants } of item.units) {
        subtotal = addMoney(subtotal, amount);
        lines.push({ amount, participants });
      }
    }
    const total = adjustedTotal(subtotal, adjustmentBps);
    const totals = { subtotal: subtotal.minor, total: total.minor };
    if (!people.length) return { ...totals, error: "Add a person to split the bill." };
    if (!equal && lines.some((line) => !line.participants.length)) {
      return { ...totals, error: "Assign every serving to at least one person." };
    }
    if (parseMoney(receipt, "AUD")?.minor !== total.minor) {
      return {
        ...totals,
        error: receipt
          ? "Check the receipt total against the calculated total."
          : "Enter the receipt total to confirm the split.",
      };
    }
    const shares = equal
      ? splitBill({ total, items: [{ amount: total, participants: people }] })
      : splitBill({ total, items: lines, adjustmentBps });
    const rows = people.map((name) => ({ name, amount: dollars(shares.get(name)?.minor ?? 0) }));
    const summary = [
      "WhoHad · AUD",
      ...rows.map((row) => `${row.name}: ${row.amount}`),
      `Total: ${dollars(total.minor)}`,
    ].join("\n");
    return { ...totals, rows, summary };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return { error: "Check the amounts. The bill is too large." };
  }
}
