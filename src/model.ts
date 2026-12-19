export type Value = string | number | boolean;
export type Row = Record<string, Value>;
export type Field =
  | "text"
  | "date"
  | "timestamp"
  | "money"
  | "boolean"
  | "email"
  | "contact"
  | "optional"
  | string[];
export const actions = [
  "Assign task",
  "Send notification",
  "Request information",
  "Create review task",
  "Log outcome",
] as const;
export type Effort = "oversight" | "exception" | "idle";
export type Step = {
  id: string;
  label: string;
  links: Record<string, string>;
} & (
  | { kind: "Trigger" }
  | { kind: "Condition"; field: string; op: string; value: Value }
  | { kind: "Action"; action: (typeof actions)[number]; target: string }
  | { kind: "End"; effort: Effort }
);
export type Flow = {
  schemaVersion: 1;
  id: string;
  templateId: string;
  name: string;
  revision: number;
  trigger: string;
  fields: Record<string, Field>;
  nodes: Step[];
};
export const words = (s: string) =>
  s.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
export const ports = (n: Step): string[] =>
  ({
    Trigger: ["Start"],
    Condition: ["Yes", "No"],
    Action: ["Success", "Failure"],
    End: [],
  })[n.kind];
export const operators = (f: Field) => [
  "equals",
  "differs",
  ...(f === "date" || f === "money" ? ["<", "<=", ">", ">="] : []),
  ...(f === "contact" ? ["valid"] : []),
  ...(f === "optional" ? ["present"] : []),
];
export const initial = (f: Field) =>
  Array.isArray(f)
    ? f[0]
    : f === "boolean"
      ? true
      : f === "money"
        ? 0
        : f === "date"
          ? "2026-12-18"
          : "";
export function rule(n: Step) {
  switch (n.kind) {
    case "Condition":
      return (
        words(n.field) +
        " " +
        (n.op === "valid"
          ? "is valid"
          : n.op === "present"
            ? "is present"
            : n.op +
              " " +
              (n.value === "$scenarioDate" ? "scenario date" : n.value))
      );
    case "Action":
      return n.action + " → " + n.target;
    case "End":
      return {
        idle: "No action",
        exception: "Manual follow-up",
        oversight: "Human oversight",
      }[n.effort];
    default:
      return "Start of workflow";
  }
}
