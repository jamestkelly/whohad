"use client";

import { useEffect, useState } from "react";
import { type Account, action, useAccount } from "../../features/account";
import { Header } from "../../features/header";
import { amount, billName, reconcile } from "../../features/receipt";
import { useLanguage } from "../../features/language";
import { formatDate } from "../../features/messages";

export default function BillsPage() {
  const { t } = useLanguage();
  const { account, login } = useAccount();
  return (
    <>
      <Header navigation />
      <main className="mx-auto max-w-2xl px-5 pb-16 sm:px-10">
        <h1 className="my-7 text-4xl font-semibold tracking-tight">{t("myBills")}</h1>
        {account ? <Library key={account.user.uid} account={account} /> : login()}
      </main>
    </>
  );
}

function Library({ account: { client } }: { account: Account }) {
  const language = useLanguage();
  const { t, locale } = language;
  const [bills, setBills] = useState<Awaited<ReturnType<typeof client.loadHistory>>>();
  const [error, setError] = useState("");
  useEffect(() => {
    client
      .loadHistory()
      .then(setBills)
      .catch(() => setError(t("loadError")));
  }, [client, t]);
  return (
    <>
      <p role="status">{error || (!bills ? t("loading") : !bills.length ? t("none") : "")}</p>
      {bills?.map(({ id, draft, date, version, shared }) => {
        const result = reconcile(draft, language);
        const href = `/split?bill=${id}`;
        return (
          <div
            key={id}
            className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-4"
          >
            <a href={href} className="grid min-w-36 flex-1 gap-1 wrap-anywhere hover:underline">
              <strong>{billName(draft, t)}</strong>
              <span className="text-sm text-muted-foreground">
                {[draft.location, formatDate(draft.date, locale) || date.toLocaleDateString(locale)]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              <span className="font-mono text-sm tabular-nums">
                {draft.currency ?? "AUD"}{" "}
                {result.total !== undefined
                  ? amount(result.total, draft.currency, locale)
                  : t("draft")}
              </span>
            </a>
            <div className="ml-auto flex items-center gap-4">
              <a
                href={`${href}#bill-title`}
                className="py-3 text-sm font-medium underline underline-offset-4"
              >
                {t("rename")}
              </a>
              <button
                className={action}
                type="button"
                onClick={async () => {
                  if (
                    !confirm(
                      t(shared ? "deleteShared" : "deleteBill", { name: billName(draft, t) }),
                    )
                  )
                    return;
                  try {
                    await client.deleteBill(id, version);
                    setBills((rows) => rows?.filter((row) => row.id !== id));
                    setError("");
                  } catch {
                    setError(t("deleteError"));
                  }
                }}
              >
                {t("delete")}
              </button>
            </div>
          </div>
        );
      })}
    </>
  );
}
