"use client";

import { useEffect, useState } from "react";
import { TextInput } from "../ui/text-input";
import { type Draft, validDraft } from "./receipt";

export type Bills = typeof import("../data/bills");
type User = Awaited<ReturnType<Bills["authenticate"]>>;
export type Account = { client: Bills; user: User };
export const action =
  "min-h-11 rounded-full border border-border px-4 text-sm font-medium hover:border-foreground disabled:opacity-50";
export const enabled =
  process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === "1" ||
  Boolean(process.env.NEXT_PUBLIC_FIREBASE_API_KEY && process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);
const pending = "whohad:google-draft";
const blocked = "Your browser blocked the Google sign-in window.";

function googleError(error: unknown) {
  switch (error instanceof Error && "code" in error ? error.code : "") {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Google sign-in cancelled.";
    case "auth/popup-blocked":
      return blocked;
    case "auth/account-exists-with-different-credential":
      return "Sign in with your password first, then link Google in Account.";
    case "auth/credential-already-in-use":
    case "auth/email-already-in-use":
      return "That Google account belongs to another account. Your bills are unchanged.";
    default:
      return "Could not connect to Google. Try again.";
  }
}

export function useAccount() {
  const [client, setClient] = useState<Bills>();
  const [user, setUser] = useState<User | null>();
  const [error, setError] = useState("");
  const [attempt, retry] = useState(0);
  const [returned, setReturned] = useState<Draft>();
  useEffect(() => {
    if (!enabled) return;
    if (attempt > 0) setError("");
    let active = true;
    let stop: (() => void) | undefined;
    async function load() {
      try {
        const api = await import("../data/bills");
        if (!active) return;
        let raw: string | null = null;
        try {
          raw = sessionStorage.getItem(pending);
        } catch {
          /* Storage can be disabled. */
        }
        if (raw) {
          try {
            sessionStorage.removeItem(pending);
            const draft = JSON.parse(raw);
            if (validDraft(draft)) setReturned(draft);
            if (!(await api.googleReturn()))
              setError("Google sign-in did not finish. Your bill is still here.");
          } catch {
            setError("Could not finish Google sign-in. Try again or use email.");
          }
        }
        if (!active) return;
        setClient(api);
        stop = api.observeAccount(setUser);
      } catch {
        if (active) setError("Could not load sign-in. Check your connection.");
      }
    }
    void load();
    function show(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }
    window.addEventListener("pageshow", show);
    return () => {
      active = false;
      stop?.();
      window.removeEventListener("pageshow", show);
    };
  }, [attempt]);
  const account = client && user ? { client, user } : undefined;
  const loading = enabled && user === undefined && !error;
  return {
    account,
    returned,
    loading,
    login: (draft?: Draft) =>
      !enabled ? (
        <p>Accounts are unavailable on this deployment.</p>
      ) : (
        <div className="grid max-w-md gap-3 py-3">
          {error && <p role="status">{error}</p>}
          {loading ? (
            <p role="status">Loading sign-in…</p>
          ) : client ? (
            <Login client={client} draft={draft} />
          ) : (
            <button
              type="button"
              className={action}
              onClick={() => {
                setError("");
                retry(attempt + 1);
              }}
            >
              Retry sign-in
            </button>
          )}
        </div>
      ),
  };
}

function Login({ client, draft }: { client: Bills; draft?: Draft }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function login(method: "password" | "create" | "google" | "redirect") {
    setBusy(true);
    setMessage("");
    try {
      if (method === "redirect") {
        sessionStorage.setItem(pending, JSON.stringify(draft ?? null));
        try {
          await client.redirectToGoogle();
        } catch (error) {
          sessionStorage.removeItem(pending);
          throw error;
        }
      } else if (method === "google") await client.googleSignIn();
      else await client.authenticate(email.trim(), password, method === "create");
    } catch (error) {
      setMessage(
        method === "google"
          ? googleError(error)
          : method === "redirect"
            ? "Could not start sign-in in this tab. Allow pop-ups or use email."
            : "Could not sign in. Check your email, password and connection.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        login(
          e.nativeEvent instanceof SubmitEvent && e.nativeEvent.submitter?.id === "register"
            ? "create"
            : "password",
        );
      }}
    >
      <fieldset disabled={busy} className="grid min-w-0 gap-3 text-sm">
        {process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === "1" && (
          <p>Local emulator · Use test accounts and synthetic bills only.</p>
        )}
        <p>Sign in to save bills and invite guests. You’ll stay signed in on this device.</p>
        <p role="status">{busy ? "Working…" : message}</p>
        {message === blocked && (
          <>
            {draft && <p>Keep a temporary copy of this bill in this tab while signing in.</p>}
            <button type="button" className={action} onClick={() => login("redirect")}>
              Continue in this tab
            </button>
          </>
        )}
        <button type="button" className={action} onClick={() => login("google")}>
          Continue with Google
        </button>
        <p>Already use a password? Sign in below first to link Google.</p>
        <TextInput label="Email" type="email" value={email} onValueChange={setEmail} />
        <TextInput label="Password" type="password" value={password} onValueChange={setPassword} />
        <p>Use at least six characters for a new account.</p>
        <div className="flex flex-wrap gap-2">
          <button type="submit" className={action}>
            Sign in
          </button>
          <button id="register" type="submit" className={action}>
            Create account
          </button>
        </div>
      </fieldset>
    </form>
  );
}

export function Navigation() {
  return (
    <nav className="flex flex-wrap items-center gap-x-5 border-b border-border py-2 text-sm font-medium [&_a]:py-3 [&_a:hover]:underline">
      <a href="/">WhoHad</a>
      <a href="/split">New bill</a>
      <a href="/bills">My bills</a>
      <a href="/account">Account</a>
    </nav>
  );
}

export function Profile({ account: { user, client } }: { account: Account }) {
  const [name, setName] = useState(user.displayName ?? "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(task: () => Promise<unknown>, success: string, google = false) {
    setBusy(true);
    try {
      await task();
      setMessage(success);
    } catch (error) {
      setMessage(google ? googleError(error) : "Could not update your account. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <fieldset disabled={busy} className="grid min-w-0 max-w-md gap-4 wrap-anywhere">
      <p>{user.email}</p>
      <TextInput label="Display name" value={name} onValueChange={setName} />
      <button
        type="button"
        className={action}
        onClick={() => run(() => client.renameProfile(name.trim()), "Profile saved.")}
      >
        Save profile
      </button>
      <h2 className="mt-4 text-xl font-semibold">Sign-in methods</h2>
      {user.providerData.map((provider) => (
        <p key={provider.providerId}>
          {provider.providerId === "password" ? "Email and password" : "Google"} · {provider.email}
        </p>
      ))}
      {!user.providerData.some((p) => p.providerId === "google.com") && (
        <>
          <p className="text-sm">
            The Google account you choose will have access to your saved bills.
          </p>
          <button
            type="button"
            className={action}
            onClick={() => run(client.linkGoogle, "Google account linked.", true)}
          >
            Link Google account
          </button>
        </>
      )}
      <p role="status">
        {message}
        {message === blocked && " Allow pop-ups to link Google."}
      </p>
      <button type="button" className={action} onClick={() => run(client.logout, "")}>
        Sign out
      </button>
      <details className="mt-4">
        <summary className="min-h-11 cursor-pointer py-2">Close account</summary>
        <p className="mb-3 text-sm">
          Delete your saved bills first. Previously revoked invitations stay inaccessible to guests.
          Deleting your sign-in cannot be undone.
        </p>
        <button
          type="button"
          className={action}
          onClick={async () => {
            if (!confirm("Permanently delete your WhoHad account?")) return;
            setBusy(true);
            try {
              if (!(await client.deleteAccount()))
                setMessage("Delete your bills in My bills first.");
            } catch {
              setMessage(
                "Could not delete your account. Sign out and sign in again before retrying.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          Delete account
        </button>
      </details>
    </fieldset>
  );
}
