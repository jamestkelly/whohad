import { useState } from "react";
import { TextInput } from "../ui/text-input";
import type { Draft } from "./receipt";

type Bills = typeof import("../data/bills");
type Entries = Awaited<ReturnType<Bills["loadHistory"]>>;
function googleError(error: unknown) {
  const code = error instanceof Error && "code" in error ? error.code : "";
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Google sign-in cancelled.";
    case "auth/popup-blocked":
      return "Allow pop-ups for WhoHad and try again.";
    case "auth/account-exists-with-different-credential":
      return "Sign in with your password first, then select Link Google account.";
    case "auth/credential-already-in-use":
    case "auth/email-already-in-use":
      return "That Google account belongs to another account. Your bills are unchanged.";
    default:
      return "Could not connect to Google. Try again.";
  }
}
function snapshot({ people, items, equal, rate, receipt }: Draft) {
  return JSON.stringify([people, items, equal, rate, receipt]);
}
const action =
  "min-h-11 rounded-full border border-border px-4 text-sm font-medium hover:border-foreground disabled:opacity-50";

export function History({ draft, restore }: { draft: Draft; restore: (draft?: Draft) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [bills, setBills] = useState<Bills>();
  const [signedIn, setSignedIn] = useState(false);
  const [linked, setLinked] = useState(false);
  const account = signedIn ? bills : undefined;
  const [entries, setEntries] = useState<Entries>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState("");
  const current = snapshot(draft);
  const dirty =
    current !== saved &&
    Boolean(
      draft.people.length ||
        draft.receipt ||
        draft.rate ||
        draft.items.length > 1 ||
        draft.items[0].name ||
        draft.items[0].price ||
        draft.items[0].units.length > 1,
    );

  async function run(task: () => Promise<void>, failure: string | typeof googleError) {
    setBusy(true);
    setMessage("");
    try {
      await task();
    } catch (error) {
      setMessage(typeof failure === "string" ? failure : failure(error));
    } finally {
      setBusy(false);
    }
  }

  async function refresh(bills: Bills) {
    try {
      setEntries(await bills.loadHistory());
    } catch {
      setEntries(undefined);
      setMessage("Could not load history. Check your connection and retry.");
    }
  }

  function login(method: "google" | "create" | "password") {
    if (!bills) return;
    return run(
      async () => {
        const user =
          method === "google"
            ? await bills.googleSignIn()
            : await bills.authenticate(email.trim(), password, method === "create");
        setPassword("");
        setEmail(user.email ?? "");
        setLinked(user.providerData.some((provider) => provider.providerId === "google.com"));
        setSignedIn(true);
        await refresh(bills);
      },
      method === "google"
        ? googleError
        : "Could not sign in. Check your email, password and connection.",
    );
  }

  function replace() {
    return !dirty || window.confirm("Discard unsaved changes to this bill?");
  }

  function loadSignIn() {
    // The popup must open directly from a click, after the auth module is ready.
    if (!bills && !busy) {
      run(
        async () => setBills(await import("../data/bills")),
        "Could not load sign-in. Check your connection.",
      );
    }
  }

  return (
    <details
      className="mb-7 border-b border-border pb-3"
      onToggle={(event) => {
        if (event.currentTarget.open) loadSignIn();
      }}
    >
      <summary className="min-h-11 cursor-pointer py-2 font-medium">Bill history</summary>
      <p role="status" className="text-sm">
        {!bills
          ? message || "Loading sign-in…"
          : busy
            ? "Working…"
            : message || (saved && (dirty ? "Unsaved changes." : "Draft saved."))}
      </p>
      {!bills && message && (
        <button type="button" className={`${action} mt-2`} onClick={loadSignIn}>
          Retry sign-in
        </button>
      )}
      <fieldset disabled={busy} className="grid min-w-0 max-w-md gap-3 py-3">
        {process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === "1" && (
          <p className="text-sm">Local emulator · Use test accounts and synthetic bills only.</p>
        )}
        {account ? (
          <>
            <p className="wrap-anywhere">{email}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={action}
                onClick={() =>
                  run(async () => {
                    await account.saveDraft(draft);
                    setSaved(current);
                    await refresh(account);
                  }, "Could not save. Your draft is still on this page.")
                }
              >
                Save draft
              </button>
              <button
                type="button"
                className={action}
                onClick={() => {
                  if (!replace()) return;
                  run(async () => {
                    await account.logout();
                    setSignedIn(false);
                    setEntries(undefined);
                    setEmail("");
                    setSaved("");
                    restore();
                  }, "Could not sign out. Try again.");
                }}
              >
                Sign out
              </button>
            </div>
            {!linked && (
              <>
                <p className="text-sm text-muted-foreground">
                  The Google account you choose will have access to your saved bills.
                </p>
                <button
                  type="button"
                  className={action}
                  onClick={() =>
                    run(async () => {
                      await account.linkGoogle();
                      setLinked(true);
                      setMessage("Google account linked.");
                    }, googleError)
                  }
                >
                  Link Google account
                </button>
              </>
            )}
            <p className="text-sm text-muted-foreground">
              Each save creates a copy. Signing out clears the editor.
            </p>
            {!entries && !busy && (
              <button
                type="button"
                className={action}
                onClick={() => run(() => refresh(account), "Could not load history.")}
              >
                Retry
              </button>
            )}
            {entries?.length === 0 && <p>No saved bills yet.</p>}
            {entries?.map((entry) => (
              <button
                type="button"
                key={entry.id}
                className="min-h-11 border-t border-border py-2 text-left wrap-anywhere"
                onClick={() => {
                  if (!replace()) return;
                  restore(entry.draft);
                  setSaved(snapshot(entry.draft));
                  setMessage("");
                }}
              >
                {entry.draft.items[0].name.trim() || "Untitled bill"}
                <span className="block text-sm text-muted-foreground">
                  {entry.date.toLocaleString()}
                </span>
              </button>
            ))}
          </>
        ) : bills ? (
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              login(
                event.nativeEvent instanceof SubmitEvent &&
                  event.nativeEvent.submitter?.id === "register"
                  ? "create"
                  : "password",
              );
            }}
          >
            <p className="text-sm">Sign in to save private copies. Reloading signs you out.</p>
            <button type="button" className={action} onClick={() => login("google")}>
              Continue with Google
            </button>
            <p className="text-sm text-muted-foreground">
              Already use a password? Sign in below first to link Google to your bills.
            </p>
            <TextInput label="Email" type="email" value={email} onValueChange={setEmail} />
            <TextInput
              label="Password"
              type="password"
              value={password}
              onValueChange={setPassword}
            />
            <p className="text-sm text-muted-foreground">
              Use at least six characters for a new account.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="submit" className={action}>
                Sign in
              </button>
              <button type="submit" id="register" className={action}>
                Create account
              </button>
            </div>
          </form>
        ) : null}
      </fieldset>
    </details>
  );
}
