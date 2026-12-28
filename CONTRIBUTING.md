# Contributing

Pick an [issue](https://github.com/jamestkelly/whohad/issues) and comment before starting to avoid duplicate work. Fork the repo, branch from `main` (for example `feat/2-app-scaffold`), and keep each pull request focused on one outcome. Include `Closes #N`, describe how you verified it and flag any remaining gaps.

Follow the [local setup](README.md). Run `pnpm check` before opening a PR. To run the checks individually:

- `pnpm format:check` checks formatting. Run `pnpm format` to apply Biome's changes.
- `pnpm lint` reports code issues and fails on warnings.
- `pnpm typecheck` generates Next.js route types and checks TypeScript without emitting JavaScript.

Run `pnpm test` for unit tests under `src/`. For the browser smoke test, install Chromium once with `pnpm exec playwright install --only-shell chromium`. Stop the development server, run `pnpm build`, then `pnpm test:e2e`. Playwright starts the production server on port 3100. Pull requests run these checks without cloud credentials.

For UI changes, check the home page and editor at a narrow width in light and dark modes. Tab through GitHub and Split a bill to View roadmap and confirm it opens the public project.

Run `git diff --check` and `git diff --cached --check`, and open changed relative links. No dependency install or hosted account is required for documentation.

Use fictional names, amounts and receipts in examples. Report security problems privately via [GitHub security advisories](https://github.com/jamestkelly/whohad/security/advisories/new).

## Firebase emulators

Use Docker with Compose for Auth and Firestore work. The image includes Java and the Firebase CLI. The landing page and unit tests run without Docker.

1. Start Docker and run `pnpm emulators`. The first build downloads the emulator binaries.
2. Open the [Emulator UI](http://127.0.0.1:4000). Auth and Firestore listen on loopback ports 9099 and 8080 respectively. Port 9150 serves Firestore's live request view. Use only synthetic data.
3. Run `pnpm test:rules` to exercise private bill access using accounts created in the local Auth emulator.
4. `pnpm emulators:stop` removes the container and discards its data. `pnpm emulators:reset` does the same and starts a clean instance.

Keep the project ID `demo-whohad`. The container only mounts `firebase.json` and `firestore.rules`. Leave cloud credentials and real project IDs out of this setup. Run `pnpm emulators:reset` after changing configuration.

### Private bill history

With the emulators running, start `NEXT_PUBLIC_FIREBASE_EMULATORS=1 pnpm dev` and open [the editor](http://127.0.0.1:3000/split). Check for the local emulator notice under **Bill history** before creating a synthetic account. A reload signs you out. Signing back in restores access to saved copies while the container runs.

To run the two-account browser test, stop the dev server and run `NEXT_PUBLIC_FIREBASE_EMULATORS=1 pnpm build` followed by `NEXT_PUBLIC_FIREBASE_EMULATORS=1 pnpm test:e2e`. The test creates disposable accounts and bills in the emulator. Rebuild without the flag for the default guest-only app.

Use the Auth emulator’s Google account picker with synthetic addresses to test linking and cancellation. Never enter real Google credentials in the emulator.

For a hosted deployment, enable email/password and Google sign-in, authorise the production hostname in Firebase Authentication and create a Firestore database in a dedicated personal Firebase project. Publish `firestore.rules` and verify owner-only access before enabling history. Set the Firebase web app's public `NEXT_PUBLIC_FIREBASE_PROJECT_ID` and `NEXT_PUBLIC_FIREBASE_API_KEY` only in the matching Vercel environment, then rebuild. Never expose service account credentials. Keep the emulator flag unset on hosted deployments.

For same-tab Google sign-in, add `https://<production-host>/__/auth/handler` to the Google OAuth web client's authorised redirect URIs. Keep the existing Firebase URI. Once Google accepts the new URI, set `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` to the production hostname without a scheme or path in Production only and rebuild. The app proxies Firebase's sign-in helpers so the callback and editor share browser storage. Run `pnpm test:e2e auth-domain` with the same build environment to check the proxy.

## Preview deployments

Vercel builds the `jamestkelly/whohad` project through its GitHub integration. Open the Vercel check on a pull request and verify that the deployment says **Preview** and matches the PR head before testing it. If the preview requires sign-in, ask a maintainer to review it. Local checks work without Vercel access.

When connecting a fresh project, deploy `main` first. The initial deployment can become Production even when triggered by a feature branch.

| Environment | Source | Data and access |
| --- | --- | --- |
| Development | Local checkout | Use synthetic data. Keep `.env.local` and `.vercel` out of Git. |
| Preview | PR branch | Use synthetic data and isolated test services only. Review unfamiliar fork code before authorising a deployment. |
| Production | `main` | Scope any future production credentials to Production only. |

The landing page needs no application credentials. Keep deployment tokens out of PR workflows. Vercel deployments and GitHub releases run independently: a documentation change can deploy without creating a version tag.

## Releases

Use a Conventional Commit title for the PR because GitHub uses it for the squash commit. After a successful build on `main`, semantic-release considers all commits since the last release. The highest applicable change wins:

- `feat!: Change how shared items are allocated` or a `BREAKING CHANGE:` footer: major.
- `feat: Add equal splitting`: minor.
- `fix: Correct rounding`, `perf:`, `chore:` and `revert:`: patch.
- `docs:`, `refactor:`, `test:` and `ci:` alone skip release.

The Release workflow publishes a `vX.Y.Z` tag and [GitHub release notes](https://github.com/jamestkelly/whohad/releases). It leaves `main` and the npm registry untouched. To retry a failed run, dispatch Release on `main`.

## Optional agent tools

Eight skills from [Matt Pocock's skills](https://github.com/mattpocock/skills/tree/a4351dd7ce7ab86cc94a183efb05abaccbae2470) are checked into `.agents/skills` with their MIT licence. No global installation is required. See [AGENTS.md](AGENTS.md) for when to use them.

To update, review the upstream diff, copy the selected directories from `skills/engineering` and `skills/productivity` plus the upstream licence, and update the revision link in the same PR. Check the tracker and glossary conventions against upstream before merging.
