import { amount, billName, type Draft, reconcile } from "./receipt";
import { parseMoney } from "../domains/money";

import { useLanguage } from "./language";
import { formatDate } from "./messages";
export function Ticket({ draft }: { draft: Draft }) {
  const language = useLanguage();
  const { t, locale } = language;
  const result = reconcile(draft, language);
  const currency = draft.currency ?? "AUD";
  const format = (value: number) => amount(value, currency, locale);
  return (
    <article
      aria-label={t("receipt")}
      className="grid min-w-0 gap-3 rounded-lg border border-border bg-background p-4 text-sm wrap-anywhere shadow-raised print:border-none print:shadow-none"
    >
      <div className="flex justify-between font-mono">
        <strong>WhoHad</strong>
        {currency}
      </div>
      <div>
        <h3 className="text-xl font-semibold tracking-tight">{billName(draft, t)}</h3>
        <p>{[draft.location, formatDate(draft.date, locale)].filter(Boolean).join(" · ")}</p>
        <p className="whitespace-pre-wrap">{draft.description}</p>
      </div>
      <div className="grid gap-2 border-y border-dashed border-border py-3">
        <p className="text-muted-foreground">{draft.equal ? t("equalSplit") : t("itemSplit")}</p>
        {result.rows?.map((row) => (
          <div
            key={row.name}
            className="flex flex-wrap justify-between gap-2 text-base font-semibold"
          >
            {row.name}
            <span className="font-mono tabular-nums">{row.amount}</span>
          </div>
        ))}
        {result.rounding && <p>{t("rounding", { unit: format(1) })}</p>}
        {!result.rows && <p>{draft.people.join(", ")}</p>}
      </div>
      {draft.items.map((item) =>
        item.units.map((unit, i) => {
          if (!item.name && !item.price) return null;
          const price = parseMoney(item.price, currency);
          return (
            <div key={unit.id}>
              <div className="flex flex-wrap justify-between gap-2 font-medium">
                {item.name}
                {item.units.length > 1 ? ` ${i + 1}` : ""}
                <span className="ml-auto font-mono tabular-nums">
                  {price ? format(price.minor) : item.price}
                </span>
              </div>
              {!draft.equal && (
                <p className="text-muted-foreground">
                  {unit.participants.join(" + ") || t("unclaimed")}
                </p>
              )}
            </div>
          );
        }),
      )}
      <div className="grid gap-1 border-t border-dashed border-border pt-3">
        {result.total !== undefined && result.total !== result.subtotal && (
          <>
            <div className="flex justify-between">
              {t("subtotal")}
              <span className="font-mono tabular-nums">{format(result.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              {t("surcharge")} ({draft.rate}%)
              <span className="font-mono tabular-nums">
                {format(result.total - result.subtotal)}
              </span>
            </div>
          </>
        )}
        {result.total === undefined && draft.rate && (
          <p>
            {t("surcharge")}: {draft.rate}%
          </p>
        )}
        <div className="flex flex-wrap justify-between gap-2 text-lg font-semibold">
          {t("total")}
          <span className="font-mono tabular-nums">
            {result.total === undefined ? draft.receipt || "—" : format(result.total)}
          </span>
        </div>
        {result.error && draft.receipt && (
          <p>
            {t("receiptTotal", { currency })}: {draft.receipt}
          </p>
        )}
      </div>
    </article>
  );
}
