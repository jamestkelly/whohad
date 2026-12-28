"use client";
import { Language, useLanguage } from "../features/language";
import { amount } from "../features/receipt";
import { ButtonLink } from "../ui/button-link";
import { CheckTotal } from "./check-total";

const sampleTotal = 14410;

export default function Home() {
  const { t, locale } = useLanguage();
  const format = (minor: number) => amount(minor, "AUD", locale);
  return (
    <div className="mx-auto box-content max-w-[66rem] px-[clamp(1.25rem,6vw,5rem)]">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-4">
        <span className="flex items-center gap-2 text-xl font-[650] tracking-tighter">
          <span
            aria-hidden="true"
            className="size-8 bg-[url('./icon.svg')] bg-contain dark:invert"
          />
          WhoHad
        </span>
        <Language />
        <ButtonLink variant="ghost" href="https://github.com/jamestkelly/whohad">
          GitHub <span aria-hidden="true">↗</span>
        </ButtonLink>
      </header>
      <main className="grid items-center gap-12 py-[clamp(3rem,10vh,7rem)] md:grid-cols-2">
        <div>
          <h1 className="text-[clamp(3rem,8vw,6rem)] leading-none font-semibold tracking-[-0.075em]">
            {t("headline")}
          </h1>
          <p className="mt-6 mb-8 max-w-sm text-lg leading-normal text-muted-foreground">
            {t("intro")}
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <ButtonLink variant="primary" href="/split">
              {t("split")} <span aria-hidden="true">→</span>
            </ButtonLink>
            <ButtonLink variant="ghost" href="https://github.com/users/jamestkelly/projects/5">
              {t("roadmap")} <span aria-hidden="true">↗</span>
            </ButtonLink>
          </div>
        </div>
        <section
          aria-label={t("example")}
          className="bg-[radial-gradient(var(--color-border)_1px,transparent_1px)] bg-size-[14px_14px] bg-center px-3 py-12"
        >
          <div className="mx-auto max-w-[20.125rem] rounded-lg border border-border bg-background p-[clamp(1rem,4vw,2rem)] font-mono text-sm leading-[1.6] tabular-nums shadow-raised">
            <h2 className="text-base leading-[1.6] font-bold">{t("four")}</h2>
            <p className="text-xs leading-[1.6] text-muted-foreground">{t("sample")}</p>
            <dl className="my-5 grid grid-cols-[1fr_auto] gap-3 border-y border-dashed border-border py-5 [&_dd]:text-right">
              <dt>Alex</dt>
              <dd>{format(4400)}</dd>
              <dt>Sam</dt>
              <dd>{format(3630)}</dd>
              <dt>Jo</dt>
              <dd>{format(2860)}</dd>
              <dt>Kit</dt>
              <dd>{format(3520)}</dd>
            </dl>
            <div className="flex justify-between text-lg leading-[1.6] font-semibold">
              Total <span>{format(sampleTotal)}</span>
            </div>
            <small className="text-xs leading-[1.6] text-muted-foreground">{t("sunday")}</small>
            <CheckTotal total={sampleTotal} />
          </div>
        </section>
      </main>
      <footer className="flex flex-wrap gap-5 border-t border-border py-3 text-sm [&_a]:py-3 [&_a:hover]:underline">
        <a href="/account">{t("account")}</a>
        <a href="/bills">{t("myBills")}</a>
      </footer>
    </div>
  );
}
