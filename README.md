# WhoHad

WhoHad is a mobile-first bill splitter. Enter a receipt, tap who shared each dish, and see what everyone owes after surcharges. You can also split the total evenly.

**Status: early development.** The app currently displays a project introduction and roadmap link. The bill editor is planned for [M2](https://github.com/jamestkelly/whohad/milestone/3).

Use the Node.js LTS version in [.nvmrc](.nvmrc) and the pnpm version in [package.json](package.json). Run `pnpm install --frozen-lockfile` and `pnpm dev`, then open [localhost:3000](http://localhost:3000). No cloud credentials are required.

For local Auth and Firestore development, see [Firebase emulators](CONTRIBUTING.md#firebase-emulators).

The first usable release will work without an account or paid services. Saved bills, invitations and receipt scanning come later. WhoHad calculates amounts; participants settle up separately.

- [Project board](https://github.com/users/jamestkelly/projects/5) · [Milestones](https://github.com/jamestkelly/whohad/milestones)
- [Architecture and source layout](src/README.md) · [Glossary](GLOSSARY.md)
- [Contributing](CONTRIBUTING.md) · [Agent guidance](AGENTS.md)

Released under the [MIT licence](LICENSE). Bundled agent skills retain their [upstream licence](.agents/skills/LICENSE).
