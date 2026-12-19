# Fixture manifest · v1.0

These are the expected outcomes for the original designs in fresh sessions. Tests use literal expected paths and successful action counts (one target per action) independently of the runner. Source records live in [fixtures.ts](../src/fixtures.ts). Lee represents lee@harbor.example.test. Targets appear in execution order.

## Service request triage

| Event | Case | Disposition | Successful actions | Targets |
|---|---|---|---:|---|
| S1 | Normal support | Routed | 1 | Support |
| S2 | Urgent billing | Escalated | 2 | Billing, Billing |
| S3 | Normal other | Routed | 1 | General Operations |
| S4 | Urgent without details | Needs information | 1 | Lee |
| S5 | Urgent with invalid address | Manual review | 1 | Operations |
| S6 | Unknown category | Invalid input | 0 | — |
| S7 | Normal billing | Routed | 1 | Billing |
| S8 | Urgent other | Escalated | 2 | General Operations, General Operations |
| S9 | Empty address and missing details | Manual review | 1 | Operations |
| S10 | Urgent support | Escalated | 2 | Support, Support |
| S1 | Repeated success | Duplicate event | 0 | — |

The batch has 11 attempts, 9 eligible events, 12 successful simulated actions and 2 exclusions. An urgent route assigns high priority and then notifies the team lead.

**Separate failure case** — S11 is urgent support. Inject failure at alert. Expect Failed / needs manual follow-up with one successful assignment to Support and one failed notification to Support. Clear failure and retry. Expect one skipped assignment, one successful notification and Escalated. A subsequent run yields Duplicate event and zero actions.

## Onboarding follow-up

Scenario date is 2026-12-18. All dates use December 2026.

| Event | Case | Disposition | Successful actions | Targets |
|---|---|---|---:|---|
| O1 | Pending, 17th | Follow-up routed | 2 | Lee, Robin |
| O2 | Pending, 18th | No action | 0 | — |
| O3 | Pending, 19th | No action | 0 | — |
| O4 | Complete, 17th | No action | 0 | — |
| O5 | Blocked, 19th | Escalated for review | 2 | Robin, Robin |
| O6 | Missing owner | Invalid input | 0 | — |
| O7 | Missing email | Invalid input | 0 | — |

Five eligible events, four actions. The blocked path requires a human review and uses exception effort.

## Approval routing

| Event | Case | Disposition | Successful actions | Targets |
|---|---|---|---:|---|
| P1 | $0 | Standard routed | 1 | Standard approver |
| P2 | $4,999.99 | Standard routed | 1 | Standard approver |
| P3 | $5,000 | Senior routed | 2 | Senior approver, Senior approver |
| P4 | $5,000.01 | Senior routed | 2 | Senior approver, Senior approver |
| P5 | Restricted, $8,000 | Specialist review | 1 | Specialist |
| P6 | No document, $6,000 | Needs information | 1 | Lee |
| P7 | Text amount | Invalid input | 0 | — |
| P8 | No document, invalid address | Manual review | 1 | Operations |

Seven eligible events, nine actions. Missing documents take precedence over restricted status and amount. Every assignment routes to a fictional human. No approval or financial commitment occurs.
