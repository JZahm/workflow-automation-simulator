import {
  actions,
  operators,
  ports,
  rule,
  type Flow,
  type Field,
  type Step,
  type Row,
  type Value,
  type Effort,
} from "./model";
import { templates } from "./templates";
const email = (v: unknown) =>
  typeof v === "string" &&
  !v.includes("..") &&
  !v.startsWith(".") &&
  !v.includes(".@") &&
  /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(v);
const date = (s: string) =>
  /^\d{4}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().startsWith(s);
function valid(f: Field, v: unknown): boolean {
  if (f === "money")
    return (
      typeof v === "number" &&
      v >= 0 &&
      Number.isSafeInteger(Math.round(v * 100)) &&
      Number(v.toFixed(2)) === v
    );
  if (f === "boolean") return typeof v === "boolean";
  if (f === "contact" || f === "optional")
    return v === undefined || (typeof v === "string" && v.length <= 500);
  if (typeof v !== "string" || !v.trim() || v.length > 500) return false;
  if (Array.isArray(f)) return f.includes(v);
  if (f === "email") return email(v);
  if (f === "date") return date(v);
  if (f === "timestamp")
    return (
      date(v.slice(0, 10)) &&
      /T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d+)?(Z|[+-]\d\d:\d\d)$/.test(v) &&
      Number.isFinite(Date.parse(v))
    );
  return true;
}
export function recordErrors(w: Flow, r: unknown) {
  if (!r || typeof r !== "object" || Array.isArray(r))
    return ["Expected a record object"];
  const errors = Object.keys(r)
    .filter((k) => !Object.hasOwn(w.fields, k))
    .map((k) => "Unknown field " + k);
  for (const [k, f] of Object.entries(w.fields))
    if (!valid(f, (r as Row)[k]))
      errors.push(
        k +
          " requires " +
          (Array.isArray(f)
            ? f.join(" / ")
            : f === "money"
              ? "nonnegative USD with up to two decimals"
              : f),
      );
  return errors;
}
export function targets(w: Flow) {
  return w.id === "service"
    ? ["$team", "$requesterEmail"]
    : w.id === "approval"
      ? ["$requesterEmail"]
      : ["$owner", "$customerEmail"];
}
export function validate(w: Flow) {
  const errors: string[] = [];
  const base = templates.find((t) => t.id === w.id);
  if (
    !base ||
    w.templateId !== w.id ||
    w.schemaVersion !== 1 ||
    JSON.stringify(base.fields) !== JSON.stringify(w.fields) ||
    !w.name.trim() ||
    !Number.isSafeInteger(w.revision) ||
    w.revision < 1
  )
    errors.push("Restore the template schema");
  if (w.nodes.length > 100) return ["Limit design to 100 nodes"];
  const map = new Map(w.nodes.map((n) => [n.id, n]));
  if (
    map.get(w.trigger)?.kind !== "Trigger" ||
    w.nodes.filter((n) => n.kind === "Trigger").length !== 1
  )
    errors.push("Define one start trigger");
  for (const n of w.nodes) {
    const issue = (s: string) => errors.push(n.id + " · " + s);
    if (
      !/^[a-zA-Z][\w-]{0,49}$/.test(n.id) ||
      w.nodes.filter((m) => m.id === n.id).length !== 1
    )
      issue("Use a unique node ID");
    if (!Object.hasOwn({ Trigger: 1, Condition: 1, Action: 1, End: 1 }, n.kind))
      return ["Unknown node kind"];
    if (!n.label.trim() || n.label.length > 80)
      issue("Enter a label (1–80 characters)");
    for (const p of ports(n))
      if ((p !== "Failure" || n.links[p]) && !map.has(n.links[p]))
        issue("Connect " + p);
    for (const p of Object.keys(n.links))
      if (!ports(n).includes(p)) issue("Unexpected branch " + p);
    if (n.kind === "Condition") {
      const f = w.fields[n.field];
      if (
        !Object.hasOwn(w.fields, n.field) ||
        !operators(f).includes(n.op) ||
        (["valid", "present"].includes(n.op)
          ? n.value !== ""
          : !(f === "date" && n.value === "$scenarioDate") &&
            (n.value === undefined || !valid(f, n.value)))
      )
        issue("Check field, operator and comparison value");
    }
    if (
      n.kind === "Action" &&
      (!actions.includes(n.action) ||
        !n.target.trim() ||
        n.target.length > 100 ||
        (n.target.startsWith("$") && !targets(w).includes(n.target)))
    )
      issue("Choose a valid action and target");
    if (
      n.kind === "End" &&
      !["exception", "idle", "oversight"].includes(n.effort)
    )
      issue("Select an effort category");
  }
  const seen = new Set<string>(),
    active = new Set<string>();
  function visit(id: string) {
    if (active.has(id)) errors.push(id + " · Break cycle");
    const n = map.get(id);
    if (!n || seen.has(id)) return;
    seen.add(id);
    active.add(id);
    Object.values(n.links).forEach(visit);
    active.delete(id);
  }
  visit(w.trigger);
  for (const id of map.keys())
    if (!seen.has(id))
      errors.push(id + " · Connect or delete unreachable node");
  return errors;
}
export function evaluate(a: Value, op: string, b: Value) {
  switch (op) {
    case "valid":
      return email(a);
    case "present":
      return !!String(a ?? "").trim();
    case "equals":
      return a === b;
    case "differs":
      return a !== b;
    case "<":
      return a < b;
    case "<=":
      return a <= b;
    case ">":
      return a > b;
    case ">=":
      return a >= b;
    default:
      throw Error("Unknown operator");
  }
}
export type Entry = {
  id: string;
  label: string;
  detail: string;
  next?: string;
  input?: Value | null;
  branch?: string;
  target?: string;
  outcome?: "Succeeded" | "Failed" | "Skipped";
  humanMinutes?: number;
};
export type Result = {
  eventId: string;
  record: Row;
  workflow: string;
  inject: string;
  retry: boolean;
  status: "Retry required" | "Invalid" | "Duplicate" | "Failed" | "Completed";
  disposition: string;
  effort?: Effort;
  trace: Entry[];
};
export function run(
  w: Flow,
  r: Row,
  history: Result[] = [],
  inject = "",
  retry = false,
): Result {
  const errors = validate(w);
  if (errors.length) throw Error(errors.join(", "));
  const workflow = w.id + "@" + w.revision,
    eventId = typeof r?.eventId === "string" ? r.eventId : "—";
  const trace: Entry[] = [];
  function finish(
    status: Result["status"],
    disposition: string,
    effort?: Effort,
  ): Result {
    return {
      workflow,
      eventId,
      record: r,
      inject,
      retry,
      status,
      disposition,
      effort,
      trace,
    };
  }
  const issues = recordErrors(w, r);
  if (issues.length) {
    trace.push({
      id: "input",
      label: "Correct record",
      detail: issues.join(" · "),
    });
    return finish("Invalid", "Invalid input");
  }
  const prior = history.filter(
    (h) =>
      h.workflow === workflow &&
      h.eventId === eventId &&
      h.status !== "Invalid",
  );
  if (prior.some((h) => h.status === "Completed")) {
    trace.push({
      id: "registry",
      label: "Duplicate suppressed",
      detail: "Already completed in this session",
    });
    return finish("Duplicate", "Duplicate event");
  }
  if (prior.length && !retry) {
    trace.push({
      id: "registry",
      label: "Retry required",
      detail: "Load this record and use Retry to resume safely.",
    });
    return finish("Retry required", "Retry required");
  }
  const done = new Set(
    prior.flatMap((h) =>
      h.trace.filter((t) => t.outcome === "Succeeded").map((t) => t.id),
    ),
  );
  let id = w.trigger,
    failed = false;
  for (let i = 0; i < 100; i++) {
    const n = w.nodes.find((x) => x.id === id)!;
    const entry: Entry = { id, label: n.label, detail: rule(n) };
    trace.push(entry);
    if (n.kind === "End")
      return failed
        ? finish("Failed", "Failed · " + n.label, "exception")
        : finish("Completed", n.label, n.effort);
    let branch = "Start";
    if (n.kind === "Condition") {
      entry.input = r[n.field] ?? null;
      const b =
        n.value === "$scenarioDate" && w.fields[n.field] === "date"
          ? r.scenarioDate
          : n.value;
      branch = evaluate(r[n.field], n.op, b) ? "Yes" : "No";
      if (n.value === "$scenarioDate") entry.detail += " (" + b + ")";
    }
    if (n.kind === "Action") {
      const target =
        n.target === "$team"
          ? (
              {
                support: "Support",
                billing: "Billing",
                other: "General Operations",
              } as Record<string, string>
            )[String(r.category)]
          : n.target.startsWith("$")
            ? String(r[n.target.slice(1)] ?? "")
            : n.target;
      const skip = done.has(id),
        bad =
          !skip &&
          (inject === id ||
            !target ||
            (n.target === "$requesterEmail" && !email(target)));
      entry.target = target;
      entry.humanMinutes = 0;
      entry.outcome = skip ? "Skipped" : bad ? "Failed" : "Succeeded";
      entry.detail =
        n.action +
        " · " +
        (skip
          ? "Previously succeeded"
          : bad
            ? inject === id
              ? "Injected failure"
              : "Invalid target"
            : "Simulated only");
      branch = bad ? "Failure" : "Success";
      if (bad) failed = true;
    }
    entry.branch = branch;
    entry.next = n.links[branch];
    if (!entry.next)
      return finish("Failed", "Failed / needs manual follow-up", "exception");
    id = entry.next;
  }
  throw Error("Traversal limit");
}
export function parse(raw: string): Row[] {
  if (new TextEncoder().encode(raw).length > 500000)
    throw Error("Limit JSON to 500 KB");
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw Error("Correct JSON syntax or reload a sample");
  }
  const rows = Array.isArray(data) ? data : [data];
  if (!rows.length || rows.length > 100) throw Error("Provide 1–100 records");
  return rows.map((row) => {
    // Reject deeply nested payloads per row without retaining unexportable objects.
    if (
      row &&
      typeof row === "object" &&
      Object.values(row).some((v) => v !== null && typeof v === "object")
    ) {
      return {
        eventId: typeof row.eventId === "string" ? row.eventId : "",
        "Nested data omitted. Use a flat record": true,
      };
    }
    return row;
  });
}
