# QA report · Workflow Automation Simulator v1.0

## Public deployment

[Open the live simulator](https://jzahm.github.io/workflow-automation-simulator/) · [Successful deployment](https://github.com/JZahm/workflow-automation-simulator/actions/runs/50634150976)

The public URL returned **HTTP 200**. The tested application at commit `bbd008d` passed **21 of 21 live checks** in 9.3 seconds with no failures or skips. The deployment job completed a clean npm ci, unit tests, production build and Pages publication. GitHub flagged a non-blocking runtime deprecation warning for several Actions.

| Browser | Live tests | Accessibility scans |
|---|---:|---:|
| Chrome | 7/7 | 4 |
| Firefox | 7/7 | 4 |
| WebKit | 7/7 | 4 |

Run `TEST_PAGES=1 npm run demo` to target the public URL without a local server. The seven scenarios per browser cover keyboard editing and persistence, batch results and exports, failure recovery and duplicate suppression, narrow layouts, inert JSON, accessibility and onboarding corrections. Each accessibility scenario scans four views. The three standalone HTML checks apply only to local files.

The pre-publication review covered tracked source files, test fixtures, workflow configuration and documentation. No credentials, private keys or confidential records were identified. The fictional sample address uses example.test.

## Local execution record · December 18, 2026

| Check | Observed result |
|---|---|
| Node.js v26.15.0, npm 11.21.3, macOS | Local dependencies reused from a matching portfolio toolchain. npm ci --dry-run --offline passed. A fresh registry install was not exercised. |
| npm test | **42 passed**, 0 failed, 0 skipped. Includes 26 independent fixture comparisons. |
| npm run build | TypeScript and Vite 8.4.4 passed. Standalone HTML generated. Vite warned about two Lucide use-client directives. Browser checks confirmed the icons and controls rendered. |
| npm run demo | **24 passed**, 0 failed, 0 skipped in 15.9 seconds. Playwright ran eight tests in each of Chrome, Firefox and WebKit. |
| axe-core | 12 scans across four views in three browsers. Zero violations reported for the selected wcag2a, wcag2aa and wcag21aa rule tags. |
| Static serving | Local HTTP project subpath, relative CSS/JS, refresh, JSON downloads and direct file launch passed. |

Reproduce using the [README](README.md). Assertions are in [tests.ts](tests.ts) and [demo.spec.ts](demo.spec.ts). The browser suite exercises production output at 1440 × 970 and a 375 × 812 viewport. It covers keyboard editing and persistence, batch audit and export, failure and retry, narrow layouts, inert input, accessibility, onboarding corrections and standalone launch.

## Acceptance evidence

| Criteria | Coverage and result |
|---|---|
| AC01–03 | Loaded all three designs. Added and removed nodes using Enter and Space, rewired the start path and saved a new action. Orphaned nodes disabled simulation. Invalid edge labels, cycles, missing links, duplicate IDs, wrong field types and incompatible operators triggered validation. |
| AC04–06 | Matched dispositions, successful action counts and ordered targets for all [manifest records](docs/FIXTURES.md). Service had 12 successful actions, onboarding 4 and approval 9. Verified strict overdue boundaries and inclusive senior routing. |
| AC07–08 | Selected S2 and verified Yes → high. S11 trace stopped at the failed notification. Eleven service rows included one invalid category and one duplicate. Mixed invalid and valid rows remained isolated. |
| AC09–11 | Successful repeats generated zero actions. Revision change allowed execution. S11 retry skipped the previous assignment, succeeded at notification and counted once in impact. Explicit failure routing reached manual review. Corrected onboarding email allowed retry. |
| AC12–14 | Independent example below passed. Tested negative savings, zero baseline, nonpositive net, invalid inputs, empty sample, retries and exclusions. Editing hourly labor to $50 produced $1,146.667 modeled monthly net on the service batch. |
| AC15–16 | Parsed both downloads. Verified 13 service nodes, 11 result rows and edited hourly cost. Confirmed saved edits survived refresh, canceled reset retained unsaved edits, accepted reset restored the trigger, and results disappeared on refresh. |
| AC17 | Malformed JSON, oversized UTF-8 input, 101 records, 101 nodes and deep nesting tested. Markup-like ID produced no image or network request during the interaction. Browser policy blocks outbound connections in the built app. |
| AC18 | All four screens fit the narrow viewport without page-level horizontal overflow. The diagram scrolls internally and List offers a stacked alternative. Keyboard actions and automated accessibility scans passed. |
| AC19 | GitHub Actions installed dependencies, tested, built and deployed the site. Anonymous HTTP access, live navigation, downloads and reloads passed in all three engines. |
| AC20 | README, versioned manifest, screenshot, QA evidence, deployment procedure and limitations included. |

## Independent calculation check

Four eligible events comprise two routes, one exception and one no-action review. The test also includes one invalid input and one duplicate. With the documented defaults the expected and observed results agreed.

| Measure | Expected | Observed |
|---|---:|---:|
| Manual batch minutes | 32 | 32 |
| Proposed batch minutes | 10.5 | 10.5 |
| Manual monthly hours | 40 | 40 |
| Proposed monthly hours | 13.125 | 13.125 |
| Monthly hours saved | 26.875 | 26.875 |
| Gross monthly labor value | $1,075 | $1,075 |
| Net monthly labor value | $1,055 | $1,055 |
| Setup labor | $400 | $400 |
| Payback months, rounded | 0.379 | 0.379 |
| Effort reduction | 67.1875% | 67.1875% |

## Defects resolved during implementation

- Type checking exposed a case-insensitive filename collision and ambiguous sample and port types. Renamed the forecast component and gave the collections explicit types.
- Repeating a failed event without retry could interrupt a batch. The runner now returns a Retry required row and continues. A regression test verifies the next valid event still executes.
- Deeply nested invalid values could make report serialization unsafe. The parser now isolates nested payloads and retains a flat diagnostic. Tested with 12,000 array levels.
- The initial browser assertion assumed the wrong exception mix. Reconciliation against the manifest gave six oversight events and three exceptions, or 30 proposed minutes over nine eligible requests. Corrected the test and added an independent unit assertion.
- Centered the workflow map on narrow screens and added focus to newly created nodes.

## Limits of the evidence

Automated scans cover selected rules and states. No manual screen-reader study, physical mobile device test, branded Safari test, production load test or independent security audit was performed. WebKit coverage uses Playwright's engine. The standalone file smoke test covers launch and a successful run. Browser storage rules for local files may vary. The forecast represents a fictional scenario. No real labor savings or delivery guarantees were measured.
