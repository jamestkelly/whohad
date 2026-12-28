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
import { Language, useLanguage } from "./language";

function googleError(error: unknown) {
  switch (error instanceof Error && "code" in error ? error.code : "") {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "cancelled";
    case "auth/popup-blocked":
      return "blocked";
    case "auth/account-exists-with-different-credential":
      return "passwordFirst";
    case "auth/credential-already-in-use":
    case "auth/email-already-in-use":
      return "belongs";
    default:
      return "googleFail";
  }
}

export function useAccount() {
  const { t } = useLanguage();
  const [client, setClient] = useState<Bills>();
  const [user, setUser] = useState<User | null>();
  const [error, setError] = useState<"" | "unfinished" | "returnFailed" | "loadLogin">("");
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
            if (!(await api.googleReturn())) setError("unfinished");
          } catch {
            setError("returnFailed");
          }
        }
        if (!active) return;
        setClient(api);
        stop = api.observeAccount(setUser);
      } catch {
        if (active) setError("loadLogin");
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
        <p>{t("disabled")}</p>
      ) : (
        <div className="grid max-w-md gap-3 py-3">
          {error && <p role="status">{t(error)}</p>}
          {loading ? (
            <p role="status">{t("loadingLogin")}</p>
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
              {t("retryLogin")}
            </button>
          )}
        </div>
      ),
  };
}

function Login({ client, draft }: { client: Bills; draft?: Draft }) {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<
    "" | "redirectFailed" | "passwordFailed" | ReturnType<typeof googleError>
  >("");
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
            ? "redirectFailed"
            : "passwordFailed",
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
        <p>{t("loginNotice")}</p>
        <p role="status">{busy ? t("working") : message && t(message)}</p>
        {message === "blocked" && (
          <>
            {draft && <p>{t("temporary")}</p>}
            <button type="button" className={action} onClick={() => login("redirect")}>
              {t("thisTab")}
            </button>
          </>
        )}
        <button type="button" className={action} onClick={() => login("google")}>
          {t("google")}
        </button>
        <p>{t("existing")}</p>
        <TextInput label={t("email")} type="email" value={email} onValueChange={setEmail} />
        <TextInput
          label={t("password")}
          type="password"
          value={password}
          onValueChange={setPassword}
        />
        <p>{t("minimum")}</p>
        <div className="flex flex-wrap gap-2">
          <button type="submit" className={action}>
            {t("login")}
          </button>
          <button id="register" type="submit" className={action}>
            {t("register")}
          </button>
        </div>
      </fieldset>
    </form>
  );
}

export function Navigation() {
  const { t } = useLanguage();
  return (
    <nav className="flex flex-wrap items-center gap-x-5 border-b border-border py-2 text-sm font-medium [&_a]:py-3 [&_a:hover]:underline">
      <a href="/">WhoHad</a>
      <a href="/split">{t("newBill")}</a>
      <a href="/bills">{t("myBills")}</a>
      <a href="/account">{t("account")}</a>
      <Language />
    </nav>
  );
}

export function Profile({ account: { user, client } }: { account: Account }) {
  const { t } = useLanguage();
  const [name, setName] = useState(user.displayName ?? "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(task: () => Promise<unknown>, success: string, google = false) {
    setBusy(true);
    try {
      await task();
      setMessage(success);
    } catch (error) {
      setMessage(google ? t(googleError(error)) : t("profileFail"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <fieldset disabled={busy} className="grid min-w-0 max-w-md gap-4 wrap-anywhere">
      <p>{user.email}</p>
      <TextInput label={t("display")} value={name} onValueChange={setName} />
      <button
        type="button"
        className={action}
        onClick={() => run(() => client.renameProfile(name.trim()), t("profileUpdated"))}
      >
        {t("saveProfile")}
      </button>
      <h2 className="mt-4 text-xl font-semibold">{t("methods")}</h2>
      {user.providerData.map((provider) => (
        <p key={provider.providerId}>
          {provider.providerId === "password" ? t("emailMethod") : "Google"} · {provider.email}
        </p>
      ))}
      {!user.providerData.some((p) => p.providerId === "google.com") && (
        <>
          <p className="text-sm">{t("linkNotice")}</p>
          <button
            type="button"
            className={action}
            onClick={() => run(client.linkGoogle, t("linked"), true)}
          >
            {t("linkGoogle")}
          </button>
        </>
      )}
      <p role="status">
        {message}
        {message === t("blocked") && ` ${t("allow")}`}
      </p>
      <button type="button" className={action} onClick={() => run(client.logout, "")}>
        {t("logout")}
      </button>
      <details className="mt-4">
        <summary className="min-h-11 cursor-pointer py-2">{t("closeAccount")}</summary>
        <p className="mb-3 text-sm">{t("deletion")}</p>
        <button
          type="button"
          className={action}
          onClick={async () => {
            if (!confirm(t("permanent"))) return;
            setBusy(true);
            try {
              if (!(await client.deleteAccount())) setMessage(t("deleteFirst"));
            } catch {
              setMessage(t("deleteFailed"));
            } finally {
              setBusy(false);
            }
          }}
        >
          {t("deleteAccount")}
        </button>
      </details>
    </fieldset>
  );
}
