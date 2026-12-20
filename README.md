# Workflow Automation Simulator

[Open the live simulator](https://jzahm.github.io/workflow-automation-simulator/) · [Deployment verification](QA_REPORT.md)

An independent, AI-assisted portfolio project by **Julia Zahm**. Design a branching process, inspect how it handles exceptions and estimate the human effort behind a proposed automation.

The simulator runs in the browser with fictional records. It sends no messages, assigns no real tasks and makes no purchasing decisions. All estimates use adjustable assumptions.

![Workflow map with service triage branches and a node inspector](docs/design.png)

[Fixture expectations](docs/FIXTURES.md) · [QA results](QA_REPORT.md) · [Pages workflow](.github/workflows/pages.yml)

## Try a three-minute walkthrough

1. Open **Simulate → Fresh sample batch (11)**. Nine service requests qualify for the estimate. S6 has an unknown category and the repeated S1 produces no actions.
2. Select **S2** to see the urgent Billing assignment and notification. Compare **S4**. Missing details stop an urgent request before routing.
3. Open **Impact**. The sample takes 72 modeled manual minutes versus 30 proposed minutes. Increase follow-up time to see how exceptions affect the forecast.
4. Clear the session. Select **S11**, run the JSON, then choose **Load selected input · clear failure** and **Retry edited record**. In **Activity**, filter by S11. The assignment succeeded before the notification failed, so retry skips that assignment.
5. Export the simulation report before changing designs. In **Approval routing**, use **List** to select **Senior threshold?**, change the comparison to 6000 and run the fresh batch. P3 now routes to the standard approver. **Reset** restores the original threshold.

## Run locally

Use Node.js 26 and npm. The project has no backend, credentials or environment variables.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Production builds include a separate, self-contained **Simulator.html** that can be opened directly. Local file storage permissions depend on the browser. Use the served build for consistent persistence.

```sh
npm test
npm run build
npx playwright install firefox webkit
npm run demo
```

Browser tests also require installed Google Chrome. Playwright starts a loopback server on port 4277 for the production build. For manual inspection, run `node preview.mjs` and open [the local project subpath](http://127.0.0.1:4277/workflow-automation-simulator/).

## Design and simulation

- Select a card or use **List**, Tab and Enter. Add an action, choose its success destination, then redirect the preceding node to the new action. Edit the label, predefined action and target in the inspector. Delete removes incoming connections. Reconnect the affected nodes before running.
- The graph has one trigger, Yes/No decisions, actions with required success and optional failure paths, and named ends. A notification can represent an escalation. Each end has one effort category. Validation rejects missing, dangling or unexpected branches, duplicate IDs, incompatible values, cycles and disconnected nodes.
- Save a valid design explicitly. The first edit opens a draft revision and every edit clears the simulation session. Saving retains the current session. Template switching and reset prompt before discarding a draft. Reload loses unsaved work. Reset affects the current design. Impact has a separate assumptions reset.
- **Run JSON** appends one record or an array to the current session. **Fresh sample batch** replaces it with the template fixtures. Clear the session before testing a fresh custom batch. Failure injection applies to the selected action wherever reached in that submission.
- Successful terminal events suppress repeats by workflow ID, revision and event ID. This includes completed information requests, manual handoffs and no-action outcomes. A failed event requires explicit retry. Previously successful node IDs are skipped even when the input target changes. Use a new event ID for a genuinely new request.
- Failure follows the configured branch or stops for manual follow-up. A recovery path retains failed status and exception effort. Only simulated successes count. The trace assigns zero human minutes to simulated actions. Human handling is estimated once at disposition to avoid charging twice for multistep routes.
- Only saved designs, template selection and valid assumptions use local storage. Run history stays in memory. Workflow JSON contains the versioned definition. Report JSON also includes input records, attempts, injection settings, ordered traces, modeled results and limitations. Keep all inputs and saved labels fictional. Exports are for inspection, with no import or executable expressions.

## Record contract and operators

Use a flat JSON object or an array of 1–100 records, at most 500,000 UTF-8 bytes. Workflows and traversal are capped at 100 nodes. Text fields accept up to 500 characters. Required strings must contain non-whitespace text. Unknown fields fail validation. Nested values are rejected and omitted from retained invalid records. Each event needs a case-sensitive string `eventId`.

| Template | Additional fields and decisions |
|---|---|
| Service | `category` is support, billing or other. `priority` is normal or urgent. `requiredDetailsPresent` is boolean. `receivedAt` is an ISO timestamp with seconds and Z or a numeric offset. Optional `assignedTeam` does not override category routing. Missing or invalid `requesterEmail` goes to review. Otherwise missing details request information. |
| Onboarding | Require `customerEmail`, `owner`, `milestoneStatus` (complete, pending or blocked), `dueDate` and `scenarioDate`. Invalid records stop before evaluation. Only pending items strictly before the fixed scenario date receive reminders. Blocked items escalate for review. |
| Approval | `amountUSD` is a finite nonnegative JSON number with up to two decimals and safe integer cents. `requestedCategory` is standard or restricted. If boolean `supportingDocumentPresent` is false, request information or flag review when `requesterEmail` is absent or invalid. Otherwise restricted requests go to specialists before the inclusive $5,000 threshold is evaluated. |

Equality and difference use strict typed comparisons. Boolean comparisons require true or false. Numbers and real YYYY-MM-DD dates support <, <=, > and >=. Canonical dates compare in UTC calendar order without a local clock. Use `$scenarioDate` for the record's scenario date. Timestamps use literal equality. Optional text supports a nonblank presence check. Contact validity is a basic email syntax check with no delivery verification.

Targets may be fictional labels or supported field references. `$team` resolves to Support, Billing or General Operations. Other references are `$requesterEmail`, `$owner` and `$customerEmail` where available. Node labels describe the process. Fields, operators, connections and effort selectors control behavior.

## Impact methodology

The default manual baseline is 8 minutes per eligible event. Oversight takes 1 minute, exceptions 8 minutes and no-action review 0.5 minutes. Volume defaults to 300 requests per month, labor to $40/hour, operating cost to $20/month and setup to 10 hours. Each input accepts 0–1,000,000, with whole requests only.

1. Keep the latest eligible result per event. Exclude invalid, duplicate and retry-required attempts. Baseline minutes equal eligible count times manual minutes. Proposed minutes sum counts times the handling rate for each category.
2. Multiply manual minutes and mean proposed minutes by monthly volume and divide by 60 for monthly hours. Subtract proposed from manual to obtain hours saved. Effort reduction divides the difference in batch minutes by baseline minutes.
3. Multiply hours saved by the labor rate for gross labor value. Subtract operating cost for net value. Divide setup hours times labor rate by positive net value for payback in months.

Calculations retain precision until display. Negative estimates remain visible. Undefined ratios and projections without an eligible sample show N/A. The model assumes a constant sample mix, rates and volume. Small fictional samples cannot establish production results or cash savings.

## Architecture and trade-offs

| Module | Responsibility |
|---|---|
| [model](src/model.ts) and [templates](src/templates.ts) | Versioned TypeScript node variants, typed field definitions, stable IDs and labeled connections |
| [engine](src/engine.ts) | Graph and record validation, bounded traversal, action suppression and trace construction |
| [session](src/session.ts) | Batch sequencing, preference recovery and report assembly |
| [impact](src/impact.ts) | Independent aggregation and scenario economics |
| [main](src/main.tsx), [Design](src/Design.tsx), [Simulation](src/Simulation.tsx), [Forecast](src/Forecast.tsx) | React workspace, keyboard editing, simulation, activity and projections |

A fixed action vocabulary and acyclic graphs make paths explainable and bounded. Session history provides replay evidence without a database. Multiple tabs, distributed delivery guarantees, concurrent edits and live integrations are outside scope. The engine enforces structural rules. Designers remain responsible for meaningful custom labels, targets and effort classifications.

## GitHub Pages deployment

The [public repository](https://github.com/JZahm/workflow-automation-simulator) deploys from main using GitHub Actions. Each push installs locked dependencies, runs the unit tests, builds the application and publishes only `dist/`. Vite uses relative assets and the app has one entry point.

The live site returned HTTP 200 and passed **21 of 21 browser checks** across Chrome, Firefox and WebKit. All 42 unit tests and all 24 local browser tests passed. The three local-only checks open the standalone HTML file.

To verify the public site again with the browser prerequisites installed, run the following command from the repository root.

```sh
TEST_PAGES=1 npm run demo
```
