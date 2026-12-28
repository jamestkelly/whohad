# WhoHad

WhoHad is a mobile-first bill splitter. Enter a receipt, tap who shared each dish, and see what everyone owes after surcharges. You can also split the total evenly.

[Split a bill](https://whohad.vercel.app/split) in AUD without signing in. Add people, enter unit prices and tap everyone who shared each serving, or choose **Equally**. Enter the receipt total including any surcharge to check the split. Copy the summary before leaving: the draft lives only in the open page.

Use the Node.js LTS version in [.nvmrc](.nvmrc) and the pnpm version in [package.json](package.json). Run `pnpm install --frozen-lockfile` and `pnpm dev`, then open [localhost:3000](http://localhost:3000). No cloud credentials are required.

To try private bill history with synthetic accounts, see [Firebase emulators](CONTRIBUTING.md#firebase-emulators). With history enabled, open **Bill history**, sign in and select **Save draft**. Each save creates a separate copy. Reopen one by selecting its name and date.

WhoHad calculates amounts; participants settle up separately.

- [Project board](https://github.com/users/jamestkelly/projects/5) · [Milestones](https://github.com/jamestkelly/whohad/milestones)
- [Architecture and source layout](src/README.md) · [Glossary](GLOSSARY.md)
- [Contributing](CONTRIBUTING.md) · [Agent guidance](AGENTS.md)

Released under the [MIT licence](LICENSE). Bundled agent skills retain their [upstream licence](.agents/skills/LICENSE).
