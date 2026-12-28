import { useEffect, useRef, useState } from "react";
import { action, type Account, type Bills } from "./account";
import type { Draft } from "./receipt";

export type SavedBill = Awaited<ReturnType<Bills["loadBill"]>>;
type Invite = Awaited<ReturnType<Bills["readInvitation"]>>;

export function hasContent(draft: Draft) {
  return Boolean(
    draft.title?.trim() ||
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
}

export function Autosave({
  account: { client, user },
  initial,
  draft,
  restore,
  guest,
}: {
  account: Account;
  initial?: SavedBill;
  draft: Draft;
  restore: (draft: Draft) => void;
  guest: boolean;
}) {
  const [approved, setApproved] = useState(!guest || !hasContent(draft));
  const [id, setId] = useState(() => initial?.id ?? client.newBillId());
  const [version, setVersion] = useState<number | null>(initial?.version ?? null);
  const text = JSON.stringify(draft);
  const [saved, setSaved] = useState(initial ? text : "");
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<"offline" | "error" | "conflict">();
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(initial?.shared ?? false);
  const [invite, setInvite] = useState<Invite>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const dirty = approved && (version !== null || hasContent(draft)) && saved !== text;
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    function online() {
      setFailure((old) => (old === "offline" || old === "error" ? undefined : old));
    }
    window.addEventListener("online", online);
    return () => {
      mounted.current = false;
      window.removeEventListener("online", online);
    };
  }, []);
  useEffect(() => {
    if (!dirty && !saving) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, saving]);
  useEffect(() => {
    if (!dirty || saving || failure) return;
    const timer = setTimeout(async () => {
      if (!navigator.onLine) {
        setFailure("offline");
        return;
      }
      setSaving(true);
      try {
        const next = await client.saveDraft(user.uid, id, version, JSON.parse(text));
        if (!mounted.current) return;
        if (next === null) {
          setFailure("conflict");
          return;
        }
        if (version === null) history.replaceState(null, "", `/split?bill=${id}`);
        setVersion(next);
        setSaved(text);
        setCopied(false);
      } catch {
        setFailure(navigator.onLine ? "error" : "offline");
      } finally {
        setSaving(false);
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [client, user.uid, id, version, text, dirty, saving, failure]);
  async function share(mode: "open" | "refresh" | "revoke" | "renew") {
    if (version === null) return;
    setBusy(true);
    setMessage("");
    try {
      if (mode === "revoke" && invite) await client.revokeInvitation(invite.id);
      const result =
        invite && (mode === "refresh" || mode === "revoke")
          ? await client.readInvitation(invite.id)
          : await client.openInvitation(id, version, mode === "renew");
      setInvite(result);
      setShared(true);
    } catch {
      setMessage("Could not update the invitation. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  function apply(invitation: Invite) {
    const items = draft.items.map((item) => ({
      ...item,
      units: item.units.map((unit) => {
        const name = invitation.claims[`s${unit.id}`];
        return !unit.participants.length && draft.people.includes(name)
          ? { ...unit, participants: [name] }
          : unit;
      }),
    }));
    restore({ ...draft, items });
    setMessage("Claims applied.");
  }
  if (!approved)
    return (
      <button type="button" className={action} onClick={() => setApproved(true)}>
        Save this bill to my account
      </button>
    );
  const url = invite ? `${location.origin}/claim#${invite.id}` : "";
  const conflict = failure === "conflict";
  return (
    <section className="mb-6 grid max-w-xl gap-3 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <span role="status" className="mr-auto text-muted-foreground">
          {conflict
            ? "This bill changed elsewhere. Save a copy to keep your edits."
            : failure === "offline"
              ? "Offline · Changes haven’t saved. Keep this tab open."
              : failure
                ? "Could not save. Keep this tab open."
                : dirty || saving
                  ? "Saving…"
                  : version
                    ? "Saved"
                    : "Changes save automatically."}
        </span>
        {failure && !conflict && (
          <button className={action} type="button" onClick={() => setFailure(undefined)}>
            Retry save
          </button>
        )}
        {version !== null && (
          <button
            type="button"
            className={action}
            disabled={saving || busy || copied}
            onClick={() => {
              setId(client.newBillId());
              setVersion(null);
              setSaved("");
              setFailure(undefined);
              setShared(false);
              setInvite(undefined);
              setMessage("");
              setCopied(true);
            }}
          >
            Save as copy
          </button>
        )}
      </div>
      {version !== null && (
        <fieldset className="grid min-w-0 gap-2" disabled={busy}>
          {!invite ? (
            <>
              <p>Anyone with a new link can see all bill details and claim items for 24 hours.</p>
              <button
                type="button"
                className={action}
                disabled={dirty || saving}
                onClick={() => share("open")}
              >
                {shared ? "Manage guest link" : "Invite guests"}
              </button>
            </>
          ) : (
            <>
              {invite.revoked ? (
                <p>Link revoked.</p>
              ) : invite.expires.getTime() <= Date.now() ? (
                <p>Link expired.</p>
              ) : (
                <>
                  <label>
                    Guest link
                    <input
                      readOnly
                      value={url}
                      className="mt-1 h-11 w-full rounded-lg border border-border px-3"
                      onFocus={(e) => e.target.select()}
                    />
                  </label>
                  <p>
                    Expires {invite.expires.toLocaleString()}. Edits stay private until you replace
                    the link.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={action}
                      onClick={() =>
                        navigator.clipboard.writeText(url).then(
                          () => setMessage("Link copied."),
                          () => setMessage("Select the link and copy it manually."),
                        )
                      }
                    >
                      Copy link
                    </button>
                    <button type="button" className={action} onClick={() => share("revoke")}>
                      Revoke link
                    </button>
                  </div>
                </>
              )}
              {Object.entries(invite.servings).map(([key, label]) => (
                <p key={key} className="wrap-anywhere">
                  {label}: {invite.claims[key] ?? "Unclaimed"}
                </p>
              ))}
              <button className={action} type="button" onClick={() => share("refresh")}>
                Refresh claims
              </button>
              {invite.version !== version ? (
                <p>
                  This link shows an earlier version. Review the claims above and assign them
                  manually.
                </p>
              ) : (
                Object.keys(invite.claims).length > 0 && (
                  <button
                    type="button"
                    className={action}
                    disabled={dirty || saving}
                    onClick={() => apply(invite)}
                  >
                    Apply claims
                  </button>
                )
              )}
              <button
                className={action}
                type="button"
                disabled={dirty || saving}
                onClick={() => {
                  if (
                    confirm(
                      "Replace this link? The new link shares all current bill details. Unapplied claims will be lost.",
                    )
                  )
                    share("renew");
                }}
              >
                Replace guest link
              </button>
            </>
          )}
          <p role="status">{message}</p>
        </fieldset>
      )}
    </section>
  );
}
