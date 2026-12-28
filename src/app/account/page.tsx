"use client";

import { Profile, useAccount } from "../../features/account";
import { Header } from "../../features/header";
import { useLanguage, Preferences } from "../../features/language";

export default function AccountPage() {
  const { t } = useLanguage();
  const { account, login } = useAccount();
  return (
    <>
      <Header navigation />
      <main className="mx-auto max-w-[30.5rem] px-5 pb-16">
        <h1 className="my-7 text-4xl font-semibold tracking-tight">{t("account")}</h1>
        <Preferences />
        {account ? <Profile account={account} /> : login()}
      </main>
    </>
  );
}
