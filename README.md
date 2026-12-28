# WhoHad

WhoHad is a mobile-first bill splitter. Enter a receipt, tap who shared each dish, and see what everyone owes after surcharges. You can also split the total evenly.

[Split a bill](https://whohad.vercel.app/split) in AUD without signing in. Add people, enter unit prices and tap everyone who shared each serving, or choose **Equally**. Enter the receipt total including any surcharge to check the split. Copy the summary before leaving: the draft lives only in the open page.

Use the Node.js LTS version in [.nvmrc](.nvmrc) and the pnpm version in [package.json](package.json). Run `pnpm install --frozen-lockfile` and `pnpm dev`, then open [localhost:3000](http://localhost:3000). No cloud credentials are required.

To keep a private copy, open **Bill history**, sign in with Google or email and password, then select **Save draft**. Each save creates a separate copy. Reopen one by selecting its name and date. If you already use a password, sign in with it first and choose **Link Google account** to keep your existing history.

If your browser blocks the Google pop-up, choose **Continue in this tab**. WhoHad temporarily stores your draft in that tab and restores it when you return. Save the draft after signing in to keep it in history.

### Invite guests

Choose the bill currency before entering prices. Changing it does not convert amounts. Enter a title, date, location and description if useful. For an equal split, enter the total and headcount or add names. For item splits, leave servings guests will claim unassigned.

Save a draft, select **Invite guests** beside that copy and share the link privately. Anyone with a new link can see the full shared bill, including all entered details, prices, assignments and totals, and can claim as any participant without signing in. Earlier links keep their original limited view. The first claim for a serving wins.

Select **Refresh claims** to see changes. **Revoke link** stops new claims and guest access immediately. Links expire after 24 hours. **Apply claims** opens the saved bill with the reviewed claims in your editor. Correct any mistakes and save a new draft to keep the changes or issue a fresh link.

For local development with synthetic accounts, see [Firebase emulators](CONTRIBUTING.md#firebase-emulators).

WhoHad calculates amounts; participants settle up separately.

- [Project board](https://github.com/users/jamestkelly/projects/5) · [Milestones](https://github.com/jamestkelly/whohad/milestones)
- [Architecture and source layout](src/README.md) · [Glossary](GLOSSARY.md)
- [Contributing](CONTRIBUTING.md) · [Agent guidance](AGENTS.md)

Released under the [MIT licence](LICENSE). Bundled agent skills retain their [upstream licence](.agents/skills/LICENSE).
