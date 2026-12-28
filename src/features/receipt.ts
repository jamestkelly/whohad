import { addMoney, type Currency, type Money, parseMoney, precision } from "../domains/money";
import { adjustedTotal, splitBill } from "../domains/split-bill";

export type Item = {
  id: number;
  name: string;
  price: string;
  units: { id: number; participants: string[] }[];
};

export type Draft = {
  title?: string;
  description?: string;
  location?: string;
  date?: string;
  currency?: Currency;
  count?: string;
  people: string[];
  items: Item[];
  equal: boolean;
  rate: string;
  receipt: string;
};

export function validDraft(value: unknown): value is Draft {
  if (!value || typeof value !== "object") return false;
  const draft = value as Partial<Draft>;
  const people = draft.people;
  if (!Array.isArray(people) || !people.every((p) => typeof p === "string" && p.trim()))
    return false;
  const names = new Set(people);
  const ids = new Set<number>();
  function unique(id: number) {
    if (!Number.isSafeInteger(id) || id < 0 || ids.has(id)) return false;
    ids.add(id);
    return true;
  }
  return (
    [draft.title, draft.description, draft.location, draft.date, draft.count].every(
      (value) => value === undefined || typeof value === "string",
    ) &&
    (draft.currency === undefined ||
      (typeof draft.currency === "string" && Object.hasOwn(precision, draft.currency))) &&
    names.size === people.length &&
    typeof draft.equal === "boolean" &&
    typeof draft.rate === "string" &&
    typeof draft.receipt === "string" &&
    Array.isArray(draft.items) &&
    draft.items.length > 0 &&
    draft.items.every(
      (item) =>
        item &&
        typeof item.name === "string" &&
        typeof item.price === "string" &&
        Number.isSafeInteger(item.id) &&
        Array.isArray(item.units) &&
        item.units.length > 0 &&
        item.units[0]?.id === item.id &&
        item.units.every(
          (unit) =>
            unit &&
            unique(unit.id) &&
            Array.isArray(unit.participants) &&
            new Set(unit.participants).size === unit.participants.length &&
            unit.participants.every((person) => names.has(person)),
        ),
    )
  );
}

export function amount(minor: number, currency: Currency = "AUD", locale = "en-AU") {
  const places = precision[currency];
  const digits = String(minor).padStart(places + 1, "0");
  const whole = places ? digits.slice(0, -places) : digits;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  })
    .formatToParts(BigInt(whole))
    .map((part) => (part.type === "fraction" ? digits.slice(-places) : part.value))
    .join("");
}

export function billName(draft: Draft) {
  const count = draft.people.length || (draft.equal && Number(draft.count));
  return (
    draft.title?.trim() ||
    (count ? `Bill for ${count}` : draft.items[0].name.trim() || "Untitled bill")
  );
}

export function totalOnly(draft: Draft) {
  return draft.equal && draft.items.length === 1 && !draft.items[0].name && !draft.items[0].price;
}

type Totals = { subtotal: number; total: number };
type Result =
  | ({ error: string; rows?: never; rounding?: never } & (
      | Totals
      | { total?: never; subtotal?: never }
    ))
  | (Totals & {
      error?: never;
      rows: { name: string; amount: string }[];
      summary: string;
      rounding: boolean;
    });
export function reconcile(draft: Draft, locale = "en-AU"): Result {
  const { items, equal, rate, receipt, currency = "AUD" } = draft;
  const format = (value: number) => amount(value, currency, locale);
  let people = draft.people;
  if (equal && !people.length) {
    const count = Number(draft.count);
    if (!Number.isInteger(count) || count < 1 || count > 100)
      return { error: "Enter 1 to 100 people or add names." };
    people = Array.from({ length: count }, (_, i) => `Person ${i + 1}`);
  }
  const quick = totalOnly(draft);
  const adjustmentBps = parseMoney(quick ? "0" : rate || "0", "AUD")?.minor;
  if (adjustmentBps === undefined)
    return { error: "Enter a percentage with up to two decimal places." };
  let subtotal: Money = { currency, minor: 0 };
  const lines = [];
  const dishes = [];
  try {
    if (quick) {
      const entered = parseMoney(receipt, currency);
      if (!entered) return { error: `Enter the final total in ${currency}.` };
      subtotal = entered;
    }
    for (const item of quick ? [] : items) {
      const price = parseMoney(item.price, currency);
      if (!item.name.trim() || !price)
        return { error: `Enter a name and valid ${currency} unit price for each item.` };
      for (const [i, { participants }] of item.units.entries()) {
        subtotal = addMoney(subtotal, price);
        lines.push({ amount: price, participants });
        dishes.push({
          label: item.name.trim() + (item.units.length > 1 ? ` ${i + 1}` : ""),
          names: equal ? "" : participants.join(" + "),
          price: format(price.minor),
        });
      }
    }
    const total = adjustedTotal(subtotal, quick ? 0 : adjustmentBps);
    const totals = { subtotal: subtotal.minor, total: total.minor };
    if (!people.length) return { ...totals, error: "Add a person to split the bill." };
    if (!equal && lines.some((line) => !line.participants.length)) {
      return { ...totals, error: "Assign every serving to at least one person." };
    }
    if (parseMoney(receipt, currency)?.minor !== total.minor) {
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
    const rows = people.map((name) => ({ name, amount: format(shares.get(name)?.minor ?? 0) }));
    const details = [billName(draft), draft.location, draft.date, draft.description].filter(
      Boolean,
    );
    const fees = total.minor - subtotal.minor;
    const rounding = equal && total.minor % people.length !== 0;
    const summary = [
      `WhoHad · ${currency}`,
      ...details,
      equal ? "Split equally" : "Split by item",
      ...rows.map((row) => `${row.name}: ${row.amount}`),
      ...(rounding ? ["Shares differ by one minor unit to match the total."] : []),
      ...dishes.map((row) => `${row.label}${row.names ? ` · ${row.names}` : ""}: ${row.price}`),
      ...(fees
        ? [`Subtotal: ${format(subtotal.minor)}`, `Surcharge (${rate}%): ${format(fees)}`]
        : []),
      `Total: ${format(total.minor)}`,
    ].join("\n");
    return { ...totals, rows, summary, rounding };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return { error: "Check the amounts. The bill is too large." };
  }
}
