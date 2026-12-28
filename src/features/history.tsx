import { Fragment, useEffect, useEffectEvent, useRef, useState } from "react";
import { TextInput } from "../ui/text-input";
import { type Draft, validDraft } from "./receipt";

const redirectDraft = "whohad:google-draft";
const blocked = "Your browser blocked the Google sign-in window.";
type Bills = typeof import("../data/bills");
type Entries = Awaited<ReturnType<Bills["loadHistory"]>>;
function googleError(error: unknown) {
  const code = error instanceof Error && "code" in error ? error.code : "";
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Google sign-in cancelled.";
    case "auth/popup-blocked":
      return blocked;
    case "auth/account-exists-with-different-credential":
      return "Sign in with your password first, then select Link Google account.";
    case "auth/credential-already-in-use":
    case "auth/email-already-in-use":
      return "That Google account belongs to another account. Your bills are unchanged.";
    default:
      return "Could not connect to Google. Try again.";
  }
}
function snapshot({
  people,
  items,
  equal,
  rate,
  receipt,
  title,
  description,
  date,
  location,
  currency,
  count,
}: Draft) {
  return JSON.stringify([
    people,
    items,
    equal,
    rate,
    receipt,
    title,
    description,
    date,
    location,
    currency,
    count,
  ]);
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
  const [sharing, setSharing] = useState<{
    billId: string;
    invite: Awaited<ReturnType<Bills["readInvitation"]>>;
  }>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const panel = useRef<HTMLDetailsElement>(null);
  const [saved, setSaved] = useState("");
  const current = snapshot(draft);
  const dirty =
    current !== saved &&
    Boolean(
      draft.title ||
        draft.location ||
        draft.description ||
        draft.count ||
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

  async function signedInAs(client: Bills, user: Awaited<ReturnType<Bills["authenticate"]>>) {
    setPassword("");
    setEmail(user.email ?? "");
    setLinked(user.providerData.some((provider) => provider.providerId === "google.com"));
    setSignedIn(true);
    await refresh(client);
  }

  const resume = useEffectEvent(() => {
    let raw: string | null;
    try {
      raw = sessionStorage.getItem(redirectDraft);
      if (!raw) return;
      sessionStorage.removeItem(redirectDraft);
    } catch {
      return;
    }
    if (panel.current) panel.current.open = true;
    run(async () => {
      const previous = JSON.parse(raw);
      if (!validDraft(previous)) throw new Error("Invalid draft");
      restore(previous);
      const client = await import("../data/bills");
      setBills(client);
      const user = await client.googleReturn();
      if (user) await signedInAs(client, user);
      else setMessage("Google sign-in did not finish. Your bill is still here.");
    }, "Could not finish Google sign-in. Try again or use email.");
  });

  useEffect(() => {
    resume();
    function onShow(event: PageTransitionEvent) {
      if (event.persisted) resume();
    }
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  function login(method: "google" | "create" | "password") {
    if (!bills) return;
    return run(
      async () => {
        const user =
          method === "google"
            ? await bills.googleSignIn()
            : await bills.authenticate(email.trim(), password, method === "create");
        await signedInAs(bills, user);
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
      ref={panel}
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
      {message === blocked &&
        bills &&
        (account ? (
          <p>Allow pop-ups for WhoHad to link Google, then try again.</p>
        ) : (
          <div className="mt-2 grid max-w-md gap-2">
            <p className="text-sm">
              Keep a temporary copy of this bill in this tab while you sign in with Google.
            </p>
            <button
              type="button"
              className={action}
              onClick={() =>
                run(async () => {
                  sessionStorage.setItem(redirectDraft, JSON.stringify(draft));
                  try {
                    await bills.redirectToGoogle();
                  } catch (error) {
                    sessionStorage.removeItem(redirectDraft);
                    throw error;
                  }
                }, "Could not start sign-in in this tab. Allow pop-ups or use email.")
              }
            >
              Continue in this tab
            </button>
          </div>
        ))}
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
                    setSharing(undefined);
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
            {entries?.map((entry) => {
              const invite = sharing?.billId === entry.id ? sharing.invite : undefined;
              return (
                <Fragment key={entry.id}>
                  <button
                    type="button"
                    className="min-h-11 border-t border-border py-2 text-left wrap-anywhere"
                    onClick={() => {
                      if (!replace()) return;
                      restore(entry.draft);
                      setSaved(snapshot(entry.draft));
                      setMessage("");
                    }}
                  >
                    {entry.draft.title?.trim() ||
                      entry.draft.items[0].name.trim() ||
                      "Untitled bill"}
                    <span className="block text-sm text-muted-foreground">
                      {entry.date.toLocaleString()}
                    </span>
                  </button>
                  {!invite && (
                    <>
                      <p className="text-sm text-muted-foreground">
                        Anyone with a new link can see all bill details and claim available items
                        for 24 hours.
                      </p>
                      <button
                        type="button"
                        className={action}
                        onClick={() =>
                          run(async () => {
                            const invite = await account.openInvitation(entry.id);
                            setSharing({ billId: entry.id, invite });
                            setEntries(
                              entries.map((row) =>
                                row === entry ? { ...row, shared: true } : row,
                              ),
                            );
                          }, "Could not open invitation. Try again.")
                        }
                      >
                        {entry.shared ? "Review claims" : "Invite guests"}
                      </button>
                    </>
                  )}
                  {invite && (
                    <div className="grid min-w-0 gap-3 text-sm wrap-anywhere">
                      {invite.revoked ? (
                        <p>Link revoked.</p>
                      ) : invite.expires.getTime() <= Date.now() ? (
                        <p>Link expired.</p>
                      ) : (
                        <>
                          <label>
                            Guest link
                            <input
                              className="mt-1 h-11 w-full rounded-lg border border-border px-3"
                              readOnly
                              onFocus={(event) => event.target.select()}
                              value={`${location.origin}/claim#${invite.id}`}
                            />
                          </label>
                          <p>
                            Expires {invite.expires.toLocaleString()}. Anyone with the link can
                            claim as any participant.
                          </p>
                          <button
                            className={action}
                            type="button"
                            onClick={() =>
                              run(async () => {
                                await navigator.clipboard.writeText(
                                  `${location.origin}/claim#${invite.id}`,
                                );
                                setMessage("Link copied.");
                              }, "Select the guest link and copy it manually.")
                            }
                          >
                            Copy link
                          </button>
                          <button
                            className={action}
                            type="button"
                            onClick={() =>
                              run(async () => {
                                await account.revokeInvitation(invite.id);
                                setSharing({
                                  billId: entry.id,
                                  invite: await account.readInvitation(invite.id),
                                });
                              }, "Could not confirm revocation. Refresh claims.")
                            }
                          >
                            Revoke link
                          </button>
                        </>
                      )}
                      {Object.entries(invite.servings).map(([key, label]) => (
                        <p key={key}>
                          {label}: {invite.claims[key] ?? "Unclaimed"}
                        </p>
                      ))}
                      <button
                        className={action}
                        type="button"
                        onClick={() =>
                          run(async () => {
                            setSharing({
                              billId: entry.id,
                              invite: await account.readInvitation(invite.id),
                            });
                          }, "Could not refresh claims.")
                        }
                      >
                        Refresh claims
                      </button>
                      {Object.keys(invite.claims).length > 0 && (
                        <>
                          <p>
                            Open this saved bill with the claims shown above. Save a new draft to
                            keep them.
                          </p>
                          <button
                            type="button"
                            className={action}
                            onClick={() => {
                              if (!replace()) return;
                              const items = entry.draft.items.map((item) => ({
                                ...item,
                                units: item.units.map((unit) => {
                                  const name = invite.claims[`s${unit.id}`];
                                  return !unit.participants.length &&
                                    entry.draft.people.includes(name)
                                    ? { ...unit, participants: [name] }
                                    : unit;
                                }),
                              }));
                              restore({ ...entry.draft, items });
                              setSaved(snapshot(entry.draft));
                              setMessage("Claims applied. Save a new draft to keep them.");
                            }}
                          >
                            Apply claims
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </Fragment>
              );
            })}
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
