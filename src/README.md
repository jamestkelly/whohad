# Application layout

WhoHad will ship as one mobile-first Next.js application on Vercel, using strict TypeScript and pnpm. Create each directory with its first implementation.

| Path under `src/` | Responsibility |
| --- | --- |
| `app/` | App Router pages and route handlers. Validate inputs, authorise requests and call the relevant operation. |
| `features/` | Editor state, history and user actions. |
| `blocks/` | Compositions such as the participant picker, driven by props and callbacks. |
| `ui/` | Accessible controls built with Vercel UI SDK for React and Tailwind CSS. |
| `domains/` | Bill rules and pure splitting functions. Keep framework and cloud imports out of calculations. |
| `data/` | Firebase client repositories, typed converters and runtime validation. |
| `server/` | Trusted operations, including optional Vercel AI SDK receipt extraction. Keep credentials server-side. |

Store amounts in integer minor units with the currency's precision. Apply a stable tie-breaker when dividing remainders. Block finalisation when amounts are unassigned or totals disagree. Treat extracted items as an editable draft until confirmed.

Keep unit tests beside their subjects. Put browser journeys in `tests/e2e/` and shared synthetic inputs in `tests/fixtures/`.

See [the persistence decision](../docs/adr/0001-local-bills.md) for the boundary between drafts and saved bills.
