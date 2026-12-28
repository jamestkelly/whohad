"use client";

import { Navigation, Profile, useAccount } from "../../features/account";

export default function AccountPage() {
  const { account, login } = useAccount();
  return (
    <main className="mx-auto max-w-2xl px-5 pb-16">
      <Navigation />
      <h1 className="my-7 text-4xl font-semibold tracking-tight">Account</h1>
      {account ? <Profile account={account} /> : login()}
    </main>
  );
}
