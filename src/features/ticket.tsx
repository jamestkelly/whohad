import { amount, billName, type Draft, reconcile } from "./receipt";
import { parseMoney } from "../domains/money";

export function Ticket({ draft }: { draft: Draft }) {
  const result = reconcile(draft);
  const currency = draft.currency ?? "AUD";
  const format = (value: number) => amount(value, currency);
  return (
    <article
      aria-label="Receipt"
      className="grid min-w-0 gap-3 rounded-lg border border-border bg-background p-4 text-sm wrap-anywhere shadow-raised print:border-none print:shadow-none"
    >
      <div className="flex justify-between font-mono">
        <strong>WhoHad</strong>
        {currency}
      </div>
      <div>
        <h3 className="text-xl font-semibold tracking-tight">{billName(draft)}</h3>
        <p>{[draft.location, draft.date].filter(Boolean).join(" · ")}</p>
        <p className="whitespace-pre-wrap">{draft.description}</p>
      </div>
      <div className="grid gap-2 border-y border-dashed border-border py-3">
        <p className="text-muted-foreground">{draft.equal ? "Split equally" : "Split by item"}</p>
        {result.rows?.map((row) => (
          <div
            key={row.name}
            className="flex flex-wrap justify-between gap-2 text-base font-semibold"
          >
            {row.name}
            <span className="font-mono tabular-nums">{row.amount}</span>
          </div>
        ))}
        {result.rounding && <p>Shares differ by {format(1)} to match the total.</p>}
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
                  {unit.participants.join(" + ") || "Unclaimed"}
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
              Subtotal<span className="font-mono tabular-nums">{format(result.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              Surcharge ({draft.rate}%)
              <span className="font-mono tabular-nums">
                {format(result.total - result.subtotal)}
              </span>
            </div>
          </>
        )}
        {result.total === undefined && draft.rate && <p>Surcharge: {draft.rate}%</p>}
        <div className="flex flex-wrap justify-between gap-2 text-lg font-semibold">
          Total
          <span className="font-mono tabular-nums">
            {result.total === undefined ? draft.receipt || "—" : format(result.total)}
          </span>
        </div>
        {result.error && draft.receipt && <p>Receipt total: {draft.receipt}</p>}
      </div>
    </article>
  );
}
