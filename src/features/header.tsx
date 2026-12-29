import type { ReactNode } from "react";
import { Language, useLanguage } from "./language";

export function Header({
  navigation = false,
  children,
}: {
  navigation?: boolean;
  children?: ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <header className="mx-auto box-content max-w-[66rem] px-5 sm:px-10">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border py-4 sm:gap-x-4">
        <a
          href="/"
          className="mr-auto flex min-h-11 min-w-11 items-center gap-2 text-xl font-[650] tracking-tighter"
        >
          <span
            aria-hidden="true"
            className="size-8 bg-[url('./icon.svg')] bg-contain [filter:invert(var(--logo-invert))]"
          />
          <span className={children ? "max-[25rem]:sr-only" : undefined}>WhoHad</span>
        </a>
        {navigation && (
          <nav className="order-last flex w-full flex-wrap items-center justify-between gap-x-3 text-sm font-medium md:order-none md:mr-3 md:w-auto md:gap-x-6 [&_a]:min-w-11 [&_a]:py-3 [&_a:last-child]:text-right [&_a:hover]:underline">
            <a href="/split">{t("newBill")}</a>
            <a href="/bills">{t("myBills")}</a>
            <a href="/account">{t("account")}</a>
          </nav>
        )}
        <div className="flex items-center gap-3 sm:gap-4">
          <Language />
          {children}
        </div>
      </div>
    </header>
  );
}
