"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Currency } from "../../domains/money";
import { enabled, useAccount } from "../../features/account";
import { useLanguage, defaultCurrency, currencies } from "../../features/language";
import { Header } from "../../features/header";
import { Select } from "../../ui/select";
import { DisclosureSummary } from "../../ui/disclosure";
import { Autosave, type SavedBill } from "../../features/autosave";
import { type Draft, amount, type Item, reconcile, totalOnly } from "../../features/receipt";
import { Ticket } from "../../features/ticket";
import { AmountInput } from "../../ui/amount-input";
import { TextInput } from "../../ui/text-input";

const primary =
  "min-h-12 rounded-full bg-foreground px-5 text-sm font-medium text-background disabled:opacity-40";
const pill =
  "min-h-11 min-w-11 rounded-full border border-border px-4 text-sm font-medium hover:border-foreground aria-pressed:bg-foreground aria-pressed:text-background disabled:opacity-40";
const heading = "text-2xl font-semibold tracking-tight";

function blankItem(id: number): Item {
  return { id, name: "", price: "", units: [{ id, participants: [] }] };
}

export default function SplitPage() {
  const { t } = useLanguage();
  const session = useAccount();
  const [requested, setRequested] = useState<string | null>();
  const [initial, setInitial] = useState<SavedBill>();
  const [failed, setFailed] = useState(false);
  const client = session.account?.client;
  const uid = session.account?.user.uid;
  const previous = useRef<string>(undefined);
  const [signedOut, setSignedOut] = useState(false);
  useEffect(() => {
    setRequested(new URLSearchParams(window.location.search).get("bill"));
  }, []);
  useEffect(() => {
    if (previous.current && previous.current !== uid) {
      setSignedOut(true);
      window.location.replace("/split");
      return;
    }
    previous.current = uid;
    if (requested == null || !client) return;
    let active = true;
    client.loadBill(requested).then(
      (bill) => {
        if (active) setInitial(bill);
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [requested, client, uid]);
  if (requested === undefined || signedOut) return null;
  if (requested !== null && !initial)
    return (
      <>
        <Header navigation />
        <main className="mx-auto max-w-md px-5 pb-10">
          <h1 className="my-6 text-3xl font-semibold">
            {failed ? t("unavailable") : uid || session.loading ? t("opening") : t("signInFirst")}
          </h1>
          {failed ? <p>{t("checkLink")}</p> : !uid && session.login()}
        </main>
      </>
    );
  return <Editor initial={initial} session={session} />;
}

function Editor({
  initial,
  session,
}: {
  initial?: SavedBill;
  session: ReturnType<typeof useAccount>;
}) {
  const { account, login, loading, returned } = session;
  const source = initial?.draft;
  const [guest, setGuest] = useState(false);
  const [title, setTitle] = useState(source?.title ?? "");
  const titleInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (initial && window.location.hash === "#bill-title") {
      titleInput.current?.focus();
      titleInput.current?.select();
      history.replaceState(history.state, "", window.location.pathname + window.location.search);
    }
  }, [initial]);
  const [location, setLocation] = useState(source?.location ?? "");
  const [description, setDescription] = useState(source?.description ?? "");
  const [date, setDate] = useState(source?.date ?? new Date().toLocaleDateString("sv-SE"));
  const language = useLanguage();
  const { t, locale } = language;
  const [currency, setCurrency] = useState<Currency>(() =>
    source ? (source.currency ?? "AUD") : defaultCurrency(),
  );
  const [count, setCount] = useState(source?.count ?? "");
  const [people, setPeople] = useState<string[]>(source?.people ?? []);
  const [name, setName] = useState("");
  const nextId = useRef(
    source?.items.reduce(
      (max, item) => item.units.reduce((n, u) => Math.max(n, u.id + 1), max),
      1,
    ) ?? 1,
  );
  const [items, setItems] = useState(source?.items ?? [blankItem(0)]);
  const [equal, setEqual] = useState(source?.equal ?? false);
  const [rate, setRate] = useState(source?.rate ?? "");
  const [receipt, setReceipt] = useState(source?.receipt ?? "");
  const [copy, setCopy] = useState<{ text: string; success: boolean }>();
  const draft = {
    title,
    location,
    description,
    date,
    currency,
    count,
    people,
    items,
    equal,
    rate,
    receipt,
  };
  const result = reconcile(draft, language);
  const dollars = (value: number) => amount(value, currency, locale);
  const summary = "summary" in result ? result.summary : undefined;
  const duplicate = people.some((person) => person.toLowerCase() === name.trim().toLowerCase());

  function restore(draft?: Draft) {
    setTitle(draft?.title ?? "");
    setLocation(draft?.location ?? "");
    setDescription(draft?.description ?? "");
    setDate(draft?.date ?? new Date().toLocaleDateString("sv-SE"));
    setCount(draft?.count ?? "");
    setCurrency(draft?.currency ?? "AUD");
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

  useEffect(() => {
    if (!account && !loading) setGuest(true);
  }, [account, loading]);
  const restoreRedirect = useEffectEvent(restore);
  useEffect(() => {
    if (returned && !initial) restoreRedirect(returned);
  }, [returned, initial]);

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
    <>
      <Header navigation={Boolean(account)}>
        <Select
          label={t("currency")}
          className="w-24"
          items={currencies}
          value={currency}
          onChange={(value) => setCurrency(value as Currency)}
        />
      </Header>
      <main className="mx-auto box-content max-w-[66rem] px-5 pb-16 sm:px-10 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-offset-2">
        <h1 className="sr-only">{t("split")}</h1>
        <label htmlFor="bill-title" className="mt-6 mb-2 block text-sm font-medium">
          {t("title")}
        </label>
        <input
          id="bill-title"
          ref={titleInput}
          className="min-h-12 w-full min-w-0 rounded-lg border border-muted-foreground bg-background px-3 py-2 text-xl font-semibold tracking-tight placeholder:text-muted-foreground focus:outline-2 focus:outline-offset-2 sm:text-2xl"
          maxLength={100}
          placeholder={t("untitled")}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <details className="my-3">
          <DisclosureSummary>{t("details")}</DisclosureSummary>
          <div className="grid min-w-0 gap-4 py-3 sm:grid-cols-2">
            <TextInput label={t("location")} value={location} onValueChange={setLocation} />
            <label className="grid gap-2 text-sm font-medium">
              {t("date")}
              <input
                className="h-12 min-w-0 rounded-lg border border-muted-foreground bg-background px-3"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <label className="grid gap-2 text-sm font-medium sm:col-span-2">
              {t("description")}
              <textarea
                maxLength={500}
                className="rounded-lg border border-muted-foreground bg-background p-3"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <p className="text-sm text-muted-foreground sm:col-span-2">{t("privacy")}</p>
          </div>
        </details>
        {account ? (
          <Autosave
            account={account}
            draft={draft}
            initial={initial}
            guest={guest || Boolean(returned)}
            restore={restore}
          />
        ) : (
          <>
            <p className="mb-3 text-sm text-muted-foreground">{t("guestWarning")}</p>
            {enabled && (
              <details className="mb-5" open={returned ? true : undefined}>
                <DisclosureSummary>{t("signInSave")}</DisclosureSummary>
                {login(draft)}
              </details>
            )}
          </>
        )}
        <div className="grid items-start gap-10 md:grid-cols-[1fr_20rem] lg:gap-16">
          <div className="min-w-0">
            <div className="mb-6 flex gap-2">
              <button
                type="button"
                className={pill}
                aria-pressed={!equal}
                onClick={() => setEqual(false)}
              >
                {t("byItem")}
              </button>
              <button
                type="button"
                className={pill}
                aria-pressed={equal}
                onClick={() => setEqual(true)}
              >
                {t("equally")}
              </button>
            </div>
            {equal && !people.length && (
              <div className="mb-5 grid gap-2">
                <AmountInput label={t("headcount")} value={count} onValueChange={setCount} />
                <p className="text-sm text-muted-foreground">{t("orNames")}</p>
              </div>
            )}
            <h2 className={heading}>{t("who")}</h2>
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
              <TextInput label={t("name")} value={name} onValueChange={setName} />
              <button type="submit" className={primary} disabled={!name.trim() || duplicate}>
                {t("addPerson")}
              </button>
            </form>
            {duplicate && (
              <p role="status" className="mt-2 text-sm">
                {t("duplicate")}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {people.map((person) => (
                <button
                  key={person}
                  type="button"
                  className={`${pill} wrap-anywhere`}
                  aria-label={t("removePerson", { name: person })}
                  onClick={() => removePerson(person)}
                >
                  {person}{" "}
                  <span aria-hidden="true" className="ml-1">
                    ×
                  </span>
                </button>
              ))}
            </div>
            <div hidden={totalOnly(draft)}>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
                <h2 className={heading}>{t("items")}</h2>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                {equal ? t("equalHelp") : t("itemHelp")}
              </p>
              {items.map((item, index) => {
                function update(change: Partial<Item>) {
                  setItems(items.map((row) => (row === item ? { ...row, ...change } : row)));
                }
                return (
                  <section
                    key={item.id}
                    aria-label={t("numbered", { n: index + 1 })}
                    className="grid gap-4 border-b border-border py-6"
                  >
                    <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-3">
                      <TextInput
                        label={t("itemName")}
                        value={item.name}
                        onValueChange={(name) => update({ name })}
                      />
                      <AmountInput
                        label={t("price")}
                        value={item.price}
                        onValueChange={(price) => update({ price })}
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      {t("quantity")}
                      <button
                        type="button"
                        className={pill}
                        aria-label={t("decrease")}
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
                        aria-label={t("increase")}
                        onClick={() =>
                          update({
                            units: [...item.units, { id: nextId.current++, participants: [] }],
                          })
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
                          {t("remove")}
                        </button>
                      )}
                    </div>
                    {!equal &&
                      people.length > 0 &&
                      item.units.map((unit, position) => (
                        <fieldset key={unit.id} className="min-w-0">
                          <legend className="mb-2 text-sm font-medium wrap-anywhere">
                            {item.name.trim() || t("serving")} {position + 1}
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
                {t("addItem")}
              </button>
            </div>
          </div>
          <section className="grid min-w-0 gap-5 rounded-xl border border-border p-5 shadow-raised md:sticky md:top-6">
            <h2 className={heading}>{t("summary")}</h2>
            {!totalOnly(draft) && (
              <AmountInput label={t("fee")} value={rate} onValueChange={setRate} />
            )}
            {result.total !== undefined && !result.rows && (
              <dl className="grid grid-cols-[1fr_auto] gap-2 border-y border-dashed border-border py-4 text-sm [&_dd]:text-right [&_dd]:font-mono [&_dd]:tabular-nums">
                <dt>{t("subtotal")}</dt>
                <dd>{dollars(result.subtotal)}</dd>
                <dt>{t("surcharge")}</dt>
                <dd>{dollars(result.total - result.subtotal)}</dd>
                <dt className="font-semibold">{t("total")}</dt>
                <dd className="font-semibold">{dollars(result.total)}</dd>
              </dl>
            )}
            <AmountInput
              label={t("receiptTotal", { currency })}
              value={receipt}
              onValueChange={setReceipt}
            />
            <div role="status" className="grid gap-2 text-sm">
              {result.error ?? <Ticket draft={draft} />}
            </div>
            <button type="button" disabled={!summary} className={primary} onClick={copySummary}>
              {t("copy")}
            </button>
            {summary && (
              <button
                type="button"
                className={pill}
                onClick={async () => {
                  if (!navigator.share) return window.print();
                  try {
                    await navigator.share({ text: summary });
                  } catch (error) {
                    if (!(error instanceof Error && error.name === "AbortError"))
                      await copySummary();
                  }
                }}
              >
                {t("share")}
              </button>
            )}
            {copy && copy.text === summary && (
              <div role="status" className="text-sm">
                {copy.success ? (
                  t("copied")
                ) : (
                  <>
                    <p>{t("manualCopy")}</p>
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
    </>
  );
}
