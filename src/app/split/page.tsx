"use client";

import { useRef, useState } from "react";
import { History } from "../../features/history";
import { type Draft, dollars, type Item, reconcile } from "../../features/receipt";
import { AmountInput } from "../../ui/amount-input";
import { TextInput } from "../../ui/text-input";

const primary =
  "min-h-12 rounded-full bg-foreground px-5 text-sm font-medium text-background disabled:opacity-40";
const pill =
  "min-h-11 min-w-11 rounded-full border border-border px-4 text-sm font-medium hover:border-foreground aria-pressed:bg-foreground aria-pressed:text-background disabled:opacity-40";
const heading = "text-2xl font-semibold tracking-tight";
const historyEnabled =
  process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === "1" ||
  Boolean(process.env.NEXT_PUBLIC_FIREBASE_API_KEY && process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);

function blankItem(id: number): Item {
  return { id, name: "", price: "", units: [{ id, participants: [] }] };
}

export default function SplitPage() {
  const [people, setPeople] = useState<string[]>([]);
  const [name, setName] = useState("");
  const nextId = useRef(1);
  const [items, setItems] = useState([blankItem(0)]);
  const [equal, setEqual] = useState(false);
  const [rate, setRate] = useState("");
  const [receipt, setReceipt] = useState("");
  const [copy, setCopy] = useState<{ text: string; success: boolean }>();
  const result = reconcile(people, items, equal, rate, receipt);
  const summary = "summary" in result ? result.summary : undefined;
  const duplicate = people.some((person) => person.toLowerCase() === name.trim().toLowerCase());

  function restore(draft?: Draft) {
    const rows = draft?.items ?? [blankItem(0)];
    nextId.current = rows.reduce(
      (max, item) => item.units.reduce((n, unit) => Math.max(n, unit.id + 1), max),
      1,
    );
    setItems(rows);
    setPeople(draft?.people ?? []);
    setName("");
    setRate(draft?.rate ?? "");
    setReceipt(draft?.receipt ?? "");
    setEqual(draft?.equal ?? false);
    setCopy(undefined);
  }

  function removePerson(person: string) {
    setPeople(people.filter((p) => p !== person));
    setItems(
      items.map((item) => ({
        ...item,
        units: item.units.map((unit) => ({
          ...unit,
          participants: unit.participants.filter((p) => p !== person),
        })),
      })),
    );
  }

  async function copySummary() {
    const text = summary;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopy({ text, success: true });
    } catch {
      setCopy({ text, success: false });
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-5 pb-16 sm:px-10 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-offset-2">
      <header className="flex items-center justify-between border-b border-border py-4">
        <a
          href="/"
          className="flex min-h-11 items-center gap-2 text-xl font-[650] tracking-tighter"
        >
          <span
            aria-hidden="true"
            className="size-8 bg-[url('./icon.svg')] bg-contain dark:invert"
          />
          WhoHad
        </a>
        <span className="font-mono text-sm text-muted-foreground">AUD</span>
      </header>
      <h1 className="mt-9 text-5xl font-semibold tracking-[-0.065em]">Split a bill</h1>
      <p className="mt-3 mb-9 text-sm text-muted-foreground">
        {historyEnabled
          ? "Save a draft in Bill history or copy the summary before leaving."
          : "This bill stays on this page. Copy the summary before leaving."}
      </p>
      {historyEnabled && (
        <History draft={{ people, items, equal, rate, receipt }} restore={restore} />
      )}
      <div className="grid items-start gap-10 md:grid-cols-[1fr_20rem] lg:gap-16">
        <div className="min-w-0">
          <h2 className={heading}>Who’s sharing?</h2>
          <form
            className="mt-4 grid grid-cols-[1fr_auto] items-end gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (!name.trim() || duplicate) return;
              setPeople([...people, name.trim()]);
              setName("");
              event.currentTarget.querySelector("input")?.focus();
            }}
          >
            <TextInput label="Name" value={name} onValueChange={setName} />
            <button type="submit" className={primary} disabled={!name.trim() || duplicate}>
              Add person
            </button>
          </form>
          {duplicate && (
            <p role="status" className="mt-2 text-sm">
              Use a different name for each person.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {people.map((person) => (
              <button
                key={person}
                type="button"
                className={`${pill} wrap-anywhere`}
                aria-label={`Remove ${person}`}
                onClick={() => removePerson(person)}
              >
                {person}{" "}
                <span aria-hidden="true" className="ml-1">
                  ×
                </span>
              </button>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
            <h2 className={heading}>Items</h2>
            <div className="flex gap-1">
              <button
                type="button"
                className={pill}
                aria-pressed={!equal}
                onClick={() => setEqual(false)}
              >
                By item
              </button>
              <button
                type="button"
                className={pill}
                aria-pressed={equal}
                onClick={() => setEqual(true)}
              >
                Equally
              </button>
            </div>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            {equal
              ? "Everyone shares the final total equally."
              : "Tap everyone who shared each serving."}
          </p>
          {items.map((item, index) => {
            function update(change: Partial<Item>) {
              setItems(items.map((row) => (row === item ? { ...row, ...change } : row)));
            }
            return (
              <section
                key={item.id}
                aria-label={`Item ${index + 1}`}
                className="grid gap-4 border-b border-border py-6"
              >
                <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-3">
                  <TextInput
                    label="Item name"
                    value={item.name}
                    onValueChange={(name) => update({ name })}
                  />
                  <AmountInput
                    label="Unit price"
                    value={item.price}
                    onValueChange={(price) => update({ price })}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  Quantity
                  <button
                    type="button"
                    className={pill}
                    aria-label="Decrease quantity"
                    disabled={item.units.length === 1}
                    onClick={() => update({ units: item.units.slice(0, -1) })}
                  >
                    −
                  </button>
                  <span className="min-w-5 text-center font-mono tabular-nums">
                    {item.units.length}
                  </span>
                  <button
                    type="button"
                    className={pill}
                    aria-label="Increase quantity"
                    onClick={() =>
                      update({ units: [...item.units, { id: nextId.current++, participants: [] }] })
                    }
                  >
                    +
                  </button>
                  {items.length > 1 && (
                    <button
                      type="button"
                      className="ml-auto min-h-11 underline underline-offset-4"
                      onClick={() => setItems(items.filter((row) => row !== item))}
                    >
                      Remove
                    </button>
                  )}
                </div>
                {!equal &&
                  people.length > 0 &&
                  item.units.map((unit, position) => (
                    <fieldset key={unit.id} className="min-w-0">
                      <legend className="mb-2 text-sm font-medium wrap-anywhere">
                        {item.name.trim() || "Serving"} {position + 1}
                      </legend>
                      <div className="flex flex-wrap gap-2">
                        {people.map((person) => (
                          <button
                            type="button"
                            className={`${pill} wrap-anywhere`}
                            key={person}
                            aria-pressed={unit.participants.includes(person)}
                            onClick={() => {
                              const participants = unit.participants.includes(person)
                                ? unit.participants.filter((p) => p !== person)
                                : [...unit.participants, person];
                              update({
                                units: item.units.map((row) =>
                                  row === unit ? { ...unit, participants } : row,
                                ),
                              });
                            }}
                          >
                            {person}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  ))}
              </section>
            );
          })}
          <button
            type="button"
            className={`${pill} mt-5 w-full`}
            onClick={() => setItems([...items, blankItem(nextId.current++)])}
          >
            + Add item
          </button>
        </div>
        <section className="grid min-w-0 gap-5 rounded-xl border border-border p-5 shadow-raised md:sticky md:top-6">
          <h2 className={heading}>Summary</h2>
          <AmountInput label="Surcharge (%)" value={rate} onValueChange={setRate} />
          {"total" in result && (
            <dl className="grid grid-cols-[1fr_auto] gap-2 border-y border-dashed border-border py-4 text-sm [&_dd]:text-right [&_dd]:font-mono [&_dd]:tabular-nums">
              <dt>Subtotal</dt>
              <dd>{dollars(result.subtotal)}</dd>
              <dt>Surcharge</dt>
              <dd>{dollars(result.total - result.subtotal)}</dd>
              <dt className="font-semibold">Total</dt>
              <dd className="font-semibold">{dollars(result.total)}</dd>
            </dl>
          )}
          <AmountInput label="Receipt total (AUD)" value={receipt} onValueChange={setReceipt} />
          <div role="status" className="grid gap-2 text-sm">
            {result.error ??
              result.rows?.map((row) => (
                <p key={row.name} className="flex flex-wrap justify-between gap-2 wrap-anywhere">
                  {row.name} <span className="font-mono tabular-nums">{row.amount}</span>
                </p>
              ))}
          </div>
          <button type="button" disabled={!summary} className={primary} onClick={copySummary}>
            Copy summary
          </button>
          {copy && copy.text === summary && (
            <div role="status" className="text-sm">
              {copy.success ? (
                "Summary copied."
              ) : (
                <>
                  <p>Select and copy this summary:</p>
                  <pre className="mt-2 whitespace-pre-wrap wrap-anywhere select-all">
                    {copy.text}
                  </pre>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
