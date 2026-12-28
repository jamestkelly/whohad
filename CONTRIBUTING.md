# Contributing

Pick an [issue](https://github.com/jamestkelly/whohad/issues) and comment before starting to avoid duplicate work. Fork the repo, branch from `main` (for example `feat/2-app-scaffold`), and keep each pull request focused on one outcome. Include `Closes #N`, describe how you verified it and flag any remaining gaps.

During setup, run `git diff --check` and `git diff --cached --check`, and open changed relative links. No dependency install or hosted account is required for documentation. The scaffold issue includes adding development and test commands here.

Use fictional names, amounts and receipts in examples. Report security problems privately via [GitHub security advisories](https://github.com/jamestkelly/whohad/security/advisories/new).

## Optional agent tools

Eight skills from [Matt Pocock's skills](https://github.com/mattpocock/skills/tree/a4351dd7ce7ab86cc94a183efb05abaccbae2470) are checked into `.agents/skills` with their MIT licence. No global installation is required. See [AGENTS.md](AGENTS.md) for when to use them.

To update, review the upstream diff, copy the selected directories from `skills/engineering` and `skills/productivity` plus the upstream licence, and update the revision link in the same PR. Check the tracker and glossary conventions against upstream before merging.
