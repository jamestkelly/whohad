# WhoHad

WhoHad is a mobile-first bill splitter. Enter a receipt, tap who shared each dish, and see what everyone owes after surcharges. You can also split the total evenly.

[Split a bill](https://whohad.vercel.app/split) in AUD without signing in. Add people, enter unit prices and tap everyone who shared each serving, or choose **Equally**. Enter the receipt total including any surcharge to check the split. Copy the summary before leaving: the draft lives only in the open page.

Use the Node.js LTS version in [.nvmrc](.nvmrc) and the pnpm version in [package.json](package.json). Run `pnpm install --frozen-lockfile` and `pnpm dev`, then open [localhost:3000](http://localhost:3000). No cloud credentials are required.

Sign in with Google or email and password to autosave bills. If you already started a guest bill, choose **Save this bill to my account**. Open **My bills** to resume a split, or bookmark its private `/split?bill=…` address. **Save as copy** starts a separate bill without a guest link. Wait for **Saved** before leaving. Offline edits stay in the open tab and retry when you reconnect.

You stay signed in on this device. Use **Account** to sign out, edit your display name or link Google to an existing password account.

Choose English, French, Korean, Japanese, Simplified Chinese or Traditional Chinese from the language menu. **Account** also lets guests set appearance and the default currency for new bills. These preferences stay in the current browser. Switching language changes how receipts display amounts and dates, while preserving names, prices and the bill currency.

If your browser blocks the Google pop-up, choose **Continue in this tab**. WhoHad temporarily stores your draft in that tab and restores it when you return. Save the draft after signing in to keep it in history.

### Invite guests

Choose the bill currency before entering prices. Changing it does not convert amounts. Enter a title, date, location and description if useful. For an equal split, enter the total and headcount or add names. For item splits, leave servings guests will claim unassigned.

Save a draft, select **Invite guests** beside that copy and share the link privately. Anyone with a new link can see the full shared bill, including all entered details, prices, assignments and totals, and can claim as any participant without signing in. Earlier links keep their original limited view. The first claim for a serving wins.

Select **Refresh claims** to see changes. **Revoke link** stops new claims and guest access immediately. Links expire after 24 hours. **Apply claims** adds reviewed claims to the matching bill version. Edits stay private until you choose **Replace guest link**. Review outstanding claims before replacing a link.

Revoking a link or deleting a bill stops guest access. Shared snapshots and claims remain stored even after account deletion. Avoid sensitive details. Keep your own receipt or summary; production recovery is unverified.

See [launch checks and outstanding risks](docs/launch.md) and [local Firebase emulators](CONTRIBUTING.md#firebase-emulators).

WhoHad calculates amounts; participants settle up separately.

- [Project board](https://github.com/users/jamestkelly/projects/5) · [Milestones](https://github.com/jamestkelly/whohad/milestones)
- [Architecture and source layout](src/README.md) · [Glossary](GLOSSARY.md)
- [Contributing](CONTRIBUTING.md) · [Agent guidance](AGENTS.md)

Released under the [MIT licence](LICENSE). Bundled agent skills retain their [upstream licence](.agents/skills/LICENSE).
