"use client";

import { useEffect, useState } from "react";
import { type Account, action, Navigation, useAccount } from "../../features/account";
import { amount, billName, reconcile } from "../../features/receipt";

export default function BillsPage() {
  const { account, login } = useAccount();
  return (
    <main className="mx-auto max-w-2xl px-5 pb-16">
      <Navigation />
      <h1 className="my-7 text-4xl font-semibold tracking-tight">My bills</h1>
      {account ? <Library key={account.user.uid} account={account} /> : login()}
    </main>
  );
}

function Library({ account: { client } }: { account: Account }) {
  const [bills, setBills] = useState<Awaited<ReturnType<typeof client.loadHistory>>>();
  const [error, setError] = useState("");
  useEffect(() => {
    client
      .loadHistory()
      .then(setBills)
      .catch(() => setError("Could not load bills. Check your connection and reload."));
  }, [client]);
  return (
    <>
      <p role="status">
        {error || (!bills ? "Loading bills…" : !bills.length ? "No saved bills yet." : "")}
      </p>
      {bills?.map(({ id, draft, date, version, shared }) => {
        const result = reconcile(draft);
        return (
          <div
            key={id}
            className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-4"
          >
            <a
              href={`/split?bill=${id}`}
              className="grid min-w-0 flex-1 gap-1 wrap-anywhere hover:underline"
            >
              <strong>{billName(draft)}</strong>
              <span className="text-sm text-muted-foreground">
                {[draft.location, draft.date || date.toLocaleDateString()]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              <span className="font-mono text-sm tabular-nums">
                {draft.currency ?? "AUD"}{" "}
                {result.total !== undefined ? amount(result.total, draft.currency) : "Draft"}
              </span>
            </a>
            <button
              className={action}
              type="button"
              onClick={async () => {
                if (
                  !confirm(
                    `Delete ${billName(draft)}${shared ? " and revoke its guest link" : ""}? This cannot be undone.`,
                  )
                )
                  return;
                try {
                  await client.deleteBill(id, version);
                  setBills((rows) => rows?.filter((row) => row.id !== id));
                  setError("");
                } catch {
                  setError("Could not delete this bill. Reload and try again.");
                }
              }}
            >
              Delete
            </button>
          </div>
        );
      })}
    </>
  );
}
