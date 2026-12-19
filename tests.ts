import test from "node:test";
import assert from "node:assert/strict";
import { templates } from "./src/templates";
import { fixtures, failureCase } from "./src/fixtures";
import { evaluate, run, validate, parse, type Result } from "./src/engine";
import { impact, defaults } from "./src/impact";
import { preferences, restore, report, simulate } from "./src/session";
const [w, b, c] = templates;
const expected = [
  [
    "Routed|Support",
    "Escalated|Billing|Billing",
    "Routed|General Operations",
    "Needs information|lee@harbor.example.test",
    "Manual review|Operations",
    "Invalid input",
    "Routed|Billing",
    "Escalated|General Operations|General Operations",
    "Manual review|Operations",
    "Escalated|Support|Support",
    "Duplicate event",
  ],
  [
    "Follow-up routed|lee@harbor.example.test|Robin",
    "No action",
    "No action",
    "No action",
    "Escalated for review|Robin|Robin",
    "Invalid input",
    "Invalid input",
  ],
  [
    "Standard routed|Standard approver",
    "Standard routed|Standard approver",
    "Senior routed|Senior approver|Senior approver",
    "Senior routed|Senior approver|Senior approver",
    "Specialist review|Specialist",
    "Needs information|lee@harbor.example.test",
    "Invalid input",
    "Manual review|Operations",
  ],
];
const batches = templates.map((t, i) =>
  simulate(t, JSON.stringify(fixtures[i]), [], "", false),
);
expected.forEach((list, i) =>
  list.forEach((answer, j) =>
    test(templates[i].id + " " + j, () => {
      const r = batches[i][j];
      assert.equal(
        [
          r.disposition,
          ...r.trace.filter((t) => t.outcome).map((t) => t.target),
        ].join("|"),
        answer,
      );
      assert.ok(r.trace.every((t) => !t.outcome || t.outcome === "Succeeded"));
    }),
  ),
);
for (const change of [
  { links: {} },
  { id: "start" },
  { links: { Yes: "gone", No: "review" } },
  { op: ">" },
  { links: { Yes: "start", No: "details" } },
  { links: { Yes: "details", No: "details" } },
  { links: { Yes: "details", No: "review", Maybe: "manual" } },
])
  test("invalid graph " + JSON.stringify(change), () => {
    const f = structuredClone(w);
    Object.assign(f.nodes[1], change);
    assert.ok(validate(f).length);
    assert.throws(() => run(f, failureCase));
  });
test("typed comparison", () => {
  const f = structuredClone(w);
  Object.assign(f.nodes[2], { value: "true" });
  assert.ok(validate(f).length);
  for (const op of ["<", "<=", "differs"]) assert.ok(evaluate(1, op, 2));
  assert.ok(evaluate("2026-01-01", ">", "2025-12-31"));
  assert.ok(!evaluate("1", "equals", 1));
});
test("failure and retry", () => {
  const first = run(w, Object.freeze(failureCase), [], "alert");
  assert.equal(first.status, "Failed");
  assert.deepEqual(
    first.trace.map((t) => t.id),
    ["start", "email", "details", "priority", "high", "alert"],
  );
  assert.equal(run(w, failureCase, [first]).status, "Retry required");
  const second = run(w, failureCase, [first], "", true);
  assert.deepEqual(
    second.trace.filter((t) => t.outcome).map((t) => t.outcome),
    ["Skipped", "Succeeded"],
  );
  assert.equal(impact([first, second], defaults).proposedMinutes, 1);
  assert.equal(run(w, failureCase, [second]).status, "Duplicate");
  assert.equal(
    run({ ...w, revision: 2 }, failureCase, [second]).status,
    "Completed",
  );
  const graph = structuredClone(w);
  graph.nodes[4].links.Failure = "review";
  const fallback = run(graph, failureCase, [], "high");
  assert.equal(fallback.disposition, "Failed · Manual review");
  assert.ok(!fallback.trace.some((t) => t.id === "alert"));
});
test("record boundaries and corrections", () => {
  for (const amountUSD of [-1, 0.001, Infinity, NaN, "20"])
    assert.equal(run(c, { ...fixtures[2][0], amountUSD }).status, "Invalid");
  const invalid = run(b, { ...fixtures[1][0], dueDate: "2026-02-29" });
  assert.equal(invalid.status, "Invalid");
  assert.equal(run(b, fixtures[1][0], [invalid], "", true).status, "Completed");
  assert.equal(
    run(w, { ...failureCase, receivedAt: "2026-02-30T10:00:00Z" }).status,
    "Invalid",
  );
  assert.equal(
    run(w, { ...failureCase, requesterEmail: "" }).disposition,
    "Manual review",
  );
});
test("limits", () => {
  for (const raw of [
    "{",
    "[]",
    "é".repeat(250001),
    JSON.stringify(Array(101).fill({})),
  ])
    assert.throws(() => parse(raw));
  assert.equal(parse(JSON.stringify(Array(100).fill({}))).length, 100);
  assert.ok(validate({ ...w, nodes: Array(101).fill(w.nodes[0]) }).length);
});
const sample = [
  batches[0][0],
  batches[0][1],
  batches[0][3],
  batches[1][1],
  batches[0][5],
  batches[0][10],
];
test("independent economics", () =>
  assert.deepEqual(impact(sample, defaults), {
    eligible: 4,
    invalid: 1,
    duplicates: 1,
    counts: { oversight: 2, exception: 1, idle: 1 },
    baselineMinutes: 32,
    proposedMinutes: 10.5,
    manualHours: 40,
    proposedHours: 13.125,
    saved: 26.875,
    gross: 1075,
    net: 1055,
    setupValue: 400,
    payback: 400 / 1055,
    reduction: 67.1875,
  }));
test("undefined and negative returns", () => {
  assert.equal(impact([], defaults).net, null);
  const bad = impact(sample, { ...defaults, baseline: 0 });
  assert.equal(bad.reduction, null);
  assert.equal(bad.payback, null);
  assert.ok(bad.saved! < 0);
  for (const hourly of [Infinity, NaN, -1, 1000001])
    assert.throws(() => impact(sample, { ...defaults, hourly }));
});
test("report and preferences", () => {
  const raw = preferences(templates, defaults, 1);
  assert.equal(restore(raw).index, 1);
  assert.equal(restore("oops").index, 0);
  assert.ok(!raw.includes("S11"));
  const out = report(w, [run(w, failureCase, [], "alert")], defaults);
  assert.equal(out.results[0].inject, "alert");
  assert.equal(out.impact.counts.exception, 1);
});
test("service economics and batch isolation", () => {
  const m = impact(batches[0], { ...defaults, hourly: 50 });
  assert.deepEqual(m.counts, { oversight: 6, exception: 3, idle: 0 });
  assert.equal(m.proposedMinutes, 30);
  assert.equal(m.baselineMinutes, 72);
  assert.equal(m.net?.toFixed(2), "1146.67");
  const mixed = simulate(
    w,
    JSON.stringify([failureCase, failureCase, null, fixtures[0][0]]),
    [],
    "alert",
    false,
  );
  assert.deepEqual(
    mixed.map((r) => r.status),
    ["Failed", "Retry required", "Invalid", "Completed"],
  );
  assert.equal(impact(mixed, defaults).eligible, 2);
});
test("nested invalid payload is isolated and exportable", () => {
  const rows = simulate(
    w,
    '[{"eventId":"deep","a":' +
      "[".repeat(12000) +
      "0" +
      "]".repeat(12000) +
      "}," +
      JSON.stringify(failureCase) +
      "]",
    [],
    "",
    false,
  );
  assert.deepEqual(
    rows.map((r) => r.status),
    ["Invalid", "Completed"],
  );
  assert.doesNotThrow(() => JSON.stringify(report(w, rows, defaults)));
});
