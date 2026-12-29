import { addMoney, type Currency, type Money, parseMoney, precision } from "../domains/money";
import { adjustedTotal, splitBill } from "../domains/split-bill";
import { languages, formatDate } from "./messages";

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

export function billName(draft: Draft, t = languages.en.t) {
  const count = draft.people.length || (draft.equal && Number(draft.count));
  return (
    draft.title?.trim() ||
    (count ? t("billFor", { count }) : draft.items[0].name.trim() || t("untitled"))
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
export function reconcile(draft: Draft, { locale, t } = languages.en): Result {
  const { items, equal, rate, receipt, currency = "AUD" } = draft;
  const format = (value: number) => amount(value, currency, locale);
  let people = draft.people;
  if (equal && !people.length) {
    const count = Number(draft.count);
    if (!Number.isInteger(count) || count < 1 || count > 100) return { error: t("badCount") };
    people = Array.from({ length: count }, (_, i) => String(i + 1));
  }
  const quick = totalOnly(draft);
  const adjustmentBps = parseMoney(quick ? "0" : rate || "0", "AUD")?.minor;
  if (adjustmentBps === undefined) return { error: t("badRate") };
  let subtotal: Money = { currency, minor: 0 };
  const lines = [];
  const dishes = [];
  try {
    if (quick) {
      const entered = parseMoney(receipt, currency);
      if (!entered) return { error: t("final", { currency }) };
      subtotal = entered;
    }
    for (const item of quick ? [] : items) {
      const price = parseMoney(item.price, currency);
      if (!item.name.trim() || !price) return { error: t("badPrice", { currency }) };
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
    if (!people.length) return { ...totals, error: t("needPerson") };
    if (!equal && lines.some((line) => !line.participants.length)) {
      return { ...totals, error: t("assign") };
    }
    if (parseMoney(receipt, currency)?.minor !== total.minor) {
      return {
        ...totals,
        error: receipt ? t("mismatch") : t("confirm"),
      };
    }
    const shares = equal
      ? splitBill({ total, items: [{ amount: total, participants: people }] })
      : splitBill({ total, items: lines, adjustmentBps });
    const rows = people.map((id) => ({
      name: draft.people.length ? id : t("person", { n: id }),
      amount: format(shares.get(id)?.minor ?? 0),
    }));
    const details = [
      billName(draft, t),
      draft.location,
      formatDate(draft.date, locale),
      draft.description,
    ].filter(Boolean);
    const fees = total.minor - subtotal.minor;
    const rounding = equal && total.minor % people.length !== 0;
    const summary = [
      `WhoHad · ${currency}`,
      ...details,
      equal ? t("equalSplit") : t("itemSplit"),
      ...rows.map((row) => `${row.name}: ${row.amount}`),
      ...(rounding ? [t("rounding", { unit: format(1) })] : []),
      ...dishes.map((row) => `${row.label}${row.names ? ` · ${row.names}` : ""}: ${row.price}`),
      ...(fees
        ? [
            `${t("subtotal")}: ${format(subtotal.minor)}`,
            `${t("surcharge")} (${rate}%): ${format(fees)}`,
          ]
        : []),
      `${t("total")}: ${format(total.minor)}`,
    ].join("\n");
    return { ...totals, rows, summary, rounding };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return { error: t("tooLarge") };
  }
}
