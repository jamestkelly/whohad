"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { Ticket } from "../../features/ticket";
import { Language, useLanguage } from "../../features/language";

type Bills = typeof import("../../data/bills");
type Invitation = Awaited<ReturnType<Bills["readInvitation"]>>;
const button =
  "min-h-11 rounded-full border border-border px-4 text-sm font-medium wrap-anywhere aria-pressed:bg-foreground aria-pressed:text-background disabled:opacity-50";

export default function ClaimPage() {
  const { t } = useLanguage();
  const [id, setId] = useState<string>();
  useEffect(() => {
    function readLink() {
      setId(location.hash.slice(1));
    }
    readLink();
    window.addEventListener("hashchange", readLink);
    return () => window.removeEventListener("hashchange", readLink);
  }, []);
  return (
    <main className="mx-auto max-w-md px-5 py-10 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-offset-2">
      <Language />
      <a className="ml-4 text-xl font-semibold" href="/">
        WhoHad
      </a>
      <h1 className="my-6 text-4xl font-semibold tracking-tight">{t("shared")}</h1>
      {id !== undefined && <Guest key={id} id={id} />}
    </main>
  );
}

function Guest({ id }: { id: string }) {
  const { t, locale } = useLanguage();
  const [invite, setInvite] = useState<Invitation>();
  const [name, setName] = useState("");
  const [message, setMessage] = useState<
    "loadingInvite" | "claimed" | "claimError" | "noLink" | ""
  >("loadingInvite");
  const [busy, setBusy] = useState(false);

  async function refresh(key?: string) {
    setBusy(true);
    try {
      const client = await import("../../data/bills");
      let status: typeof message = "";
      if (key) {
        try {
          await client.claimServing(id, key, name);
          status = "claimed";
        } catch {
          status = "claimError";
        }
      }
      setInvite(await client.readInvitation(id));
      setMessage(status);
    } catch {
      setInvite(undefined);
      setMessage("noLink");
    } finally {
      setBusy(false);
    }
  }

  const load = useEffectEvent(() => refresh());
  useEffect(() => {
    void load();
  }, []);

  return (
    <fieldset disabled={busy} className="grid min-w-0 gap-4">
      <p role="status" className="text-sm">
        {message && t(message)}
      </p>
      {invite && (
        <>
          {invite.draft && <Ticket draft={invite.draft} />}
          {Object.keys(invite.servings).length > 0 && (
            <>
              <h2 className="text-xl font-semibold">{t("whoGuest")}</h2>
              <div className="flex flex-wrap gap-2">
                {invite.people.map((person) => (
                  <button
                    key={person}
                    type="button"
                    className={button}
                    aria-pressed={person === name}
                    onClick={() => setName(person)}
                  >
                    {person}
                  </button>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">{t("choose")}</p>
              {Object.entries(invite.servings).map(([key, label]) => (
                <div
                  key={key}
                  className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3"
                >
                  <span className="font-medium wrap-anywhere">{label}</span>
                  {invite.claims[key] ? (
                    <span className="text-sm wrap-anywhere">
                      {t("claimedBy", { name: invite.claims[key] })}
                    </span>
                  ) : (
                    <button
                      type="button"
                      className={button}
                      disabled={!name}
                      aria-label={t("claimItem", { label })}
                      onClick={() => refresh(key)}
                    >
                      {t("claim")}
                    </button>
                  )}
                </div>
              ))}
            </>
          )}
          <p className="text-sm text-muted-foreground">
            {t("expires", { date: invite.expires.toLocaleString(locale) })}
          </p>
        </>
      )}
      <button type="button" className={button} onClick={() => refresh()}>
        {t("refresh")}
      </button>
    </fieldset>
  );
}
