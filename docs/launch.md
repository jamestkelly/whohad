# Public release checks · 29 December 2026

**Hold wider release.** The [readiness audit](https://github.com/jamestkelly/whohad/issues/14) used synthetic data. Recovery and abuse controls, erasure and physical-device testing remain open.

## Access and editing

Run the [emulator checks](../CONTRIBUTING.md#private-bill-history) and `pnpm test:rules`. Both rules tests and 28 browser tests passed locally. The hosted auth proxy test requires production configuration.

- Create a guest draft, sign in and explicitly save. Rename from My bills, reload and check the title and private URL. A second account must have no access. Check both equal and item splits and copy the summary.
- Wait for **Saved**, disconnect, edit and reconnect in the same tab. Check that the new value survives reload. Edit an older version in another tab and use **Save as copy** after the conflict. Closing or refreshing before saving can lose changes. Guest drafts also depend on the open page.
- Invite a guest, claim a serving and review it as owner. Rules tests cover competing claims, expiry and revocation. Private edits stay out of the existing snapshot. Deleting the bill invalidates its link. Delete saved bills before closing the account.

## Accessibility and presentation

Chrome checks covered all six languages on `/`, `/split`, `/account`, `/bills` and `/claim` at 320 and 768 pixels in light mode and 390 and 1440 in dark mode. Including open controls and equal splits, 144 layout checks found no remaining horizontal overflow or undersized visible targets in the sampled controls after widening short links. Repeat with the language menu, sample dialog and editor disclosures open.

Reviewed screenshots of the five routes at 320 and 1280 pixels in both themes for each language. Also inspected narrow menus, dialogs and expanded details in each language, plus an English signed-in profile, saved bill, invitation and guest receipt.

Keyboard and touch tests cover menu scrolling, Escape and return focus, dialog tab order, labelled inputs and assignments. Across 24 English axe scans, no violations were reported; contrast and visible label matching had incomplete results. Check both manually with large text and spoken amounts on [physical phones (#58)](https://github.com/jamestkelly/whohad/issues/58). Native-speaker review remains outstanding.

## Privacy and availability

Anyone with a live link can read the snapshot and claim as any listed name. The invitation ID travels in the URL fragment. Treat copied links, history and screenshots as sensitive. Search directives and generic previews do not enforce privacy. Firestore checks ownership for private bills. Revoked and expired invitations still retain the owner ID, snapshot and claims, including after account closure. [Resolve retention and erasure (#57)](https://github.com/jamestkelly/whohad/issues/57).

Links last 24 hours and permit one successful claim per available serving. There is no application rate limit on repeated reads or per-account bill creation. [Firestore free quotas](https://firebase.google.com/docs/firestore/pricing) are shared: 50,000 reads, 20,000 writes and 20,000 deletes daily, with 1 GiB storage. No production load test was run. If saves fail, keep tabs open, copy summaries, check Firebase usage and provider status, and revoke exposed links where possible.

The daily [production check](../.github/workflows/production.yml) requests five pages and five authentication helpers without credentials. Run it manually from Actions after deployment. Check the failing path, production deployment and Firebase configuration before retrying. Successful responses cannot establish sign-in or database health.

## Disposable restore drill

Run from the repository root. This creates a separate container without publishing ports. Its export disappears with the container.

```sh
docker compose run --rm --no-deps -v "$PWD/tests/rules/restore.mjs:/home/node/restore.mjs:ro" firebase sh -ec '
firebase emulators:exec --project demo-whohad --only auth,firestore --export-on-exit=/home/node/fixture "node restore.mjs seed"
firebase emulators:exec --project demo-whohad --only auth,firestore --import=/home/node/fixture "node restore.mjs restore"
'
```

Passed: after restart the restored account signed in, its UID matched the fixture owner, title and total matched, and guest access returned 403. This checks a minimal record. Full application recovery, production backups, usage alerts and recovery targets remain [open (#56)](https://github.com/jamestkelly/whohad/issues/56). Never restore stale links or deleted records into production.
