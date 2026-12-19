import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  Zap,
  GitBranch,
  Send,
  Flag,
  Plus,
  Trash2,
  List,
  Network,
  SlidersHorizontal,
  ArrowDown,
  Save,
} from "lucide-react";
import { action, condition, end } from "./templates";
import {
  actions,
  initial,
  operators,
  ports,
  rule,
  words,
  type Flow,
  type Step,
} from "./model";
import { targets } from "./engine";
const icons = { Trigger: Zap, Condition: GitBranch, Action: Send, End: Flag };
export function Design({
  w,
  edit,
  save,
  dirty,
  selected,
  select,
}: {
  w: Flow;
  edit: (nodes: Step[]) => void;
  save: () => void;
  dirty: boolean;
  selected: string;
  select: (s: string) => void;
}) {
  const [list, setList] = useState(false);
  const canvas = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = canvas.current;
    if (box) {
      box.scrollLeft = list ? 0 : (box.scrollWidth - box.clientWidth) / 2;
    }
  }, [list, w.id]);
  const n = w.nodes.find((t) => t.id === selected) ?? w.nodes[0];
  function update(change: Partial<Step>) {
    edit(w.nodes.map((t) => (t === n ? ({ ...n, ...change } as Step) : t)));
  }
  function add(kind: string) {
    let i = 1;
    while (w.nodes.some((t) => t.id === "node" + i)) i++;
    const id = "node" + i;
    const item =
      kind === "Condition"
        ? condition(id, "New condition", "eventId", "S1")
        : kind === "Action"
          ? action(id, "New action", 4, "Operations")
          : end(id, "New outcome");
    edit([...w.nodes, item]);
    select(id);
    requestAnimationFrame(() =>
      canvas.current
        ?.querySelector<HTMLButtonElement>("button[aria-pressed=true]")
        ?.focus(),
    );
  }
  const seen = new Set<string>();
  function draw(t: Step, branch = ""): ReactNode {
    const repeat = seen.has(t.id);
    seen.add(t.id);
    const Icon = icons[t.kind];
    const children = ports(t).filter((p) => t.links[p] || p !== "Failure");
    return (
      <div key={branch || t.id} className="tree">
        {branch && <span className="edge">{branch}</span>}
        <button
          className={"node " + t.kind}
          aria-pressed={t === n}
          onClick={() => select(t.id)}
        >
          <span>
            <Icon />
            {t.kind} {repeat ? "· linked" : ""}
          </span>
          <strong>{t.label || t.id}</strong>
          {list && (
            <small>
              {rule(t)}
              <br />
              {Object.entries(t.links)
                .map(([k, v]) => k + " → " + v)
                .join(" · ")}
            </small>
          )}
        </button>
        {!list && !repeat && children.length > 0 && (
          <>
            <ArrowDown className="arrow" />
            <div className="children">
              {children.map((p) => {
                const next = w.nodes.find((x) => x.id === t.links[p]);
                return next ? (
                  draw(next, p)
                ) : (
                  <small key={p}>{p} · Unlinked</small>
                );
              })}
            </div>
          </>
        )}
      </div>
    );
  }
  const f = n.kind === "Condition" ? w.fields[n.field] : "text";
  return (
    <div className="layout">
      <section className="board">
        <div className="toolbar">
          <h2>Workflow map</h2>
          <div className="row">
            {["Condition", "Action", "End"].map((k) => (
              <button
                key={k}
                disabled={w.nodes.length >= 100}
                onClick={() => add(k)}
              >
                <Plus />
                {k}
              </button>
            ))}
            <button onClick={() => setList(!list)}>
              {list ? (
                <>
                  <Network />
                  Map
                </>
              ) : (
                <>
                  <List />
                  List
                </>
              )}
            </button>
          </div>
        </div>
        <div
          ref={canvas}
          className={"canvas " + (list ? "list" : "")}
          tabIndex={0}
          aria-label="Workflow nodes"
        >
          {list ? (
            w.nodes.map((t) => draw(t))
          ) : (
            <>
              {draw(w.nodes[0])}
              {w.nodes
                .filter((t) => !seen.has(t.id))
                .map((t) => (
                  <div key={t.id}>
                    <p>Unlinked · {t.id}</p>
                    {draw(t)}
                  </div>
                ))}
            </>
          )}
        </div>
      </section>
      <section className="inspector">
        <h2>
          <SlidersHorizontal />
          Node inspector
        </h2>
        <p className="meta">
          {n.kind} · {n.id}
        </p>
        <label>
          Node label
          <input
            maxLength={80}
            value={n.label}
            onChange={(e) => update({ label: e.target.value })}
          />
        </label>
        {n.kind === "Condition" && (
          <>
            <label>
              Field
              <select
                value={n.field}
                onChange={(e) =>
                  update({
                    field: e.target.value,
                    op: "equals",
                    value: initial(w.fields[e.target.value]),
                  })
                }
              >
                {Object.keys(w.fields).map((k) => (
                  <option key={k} value={k}>
                    {words(k)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Operator
              <select
                value={n.op}
                onChange={(e) =>
                  update({
                    op: e.target.value,
                    value: ["valid", "present"].includes(e.target.value)
                      ? ""
                      : initial(f),
                  })
                }
              >
                {operators(f).map((op) => (
                  <option key={op}>{op}</option>
                ))}
              </select>
            </label>
            {!["valid", "present"].includes(n.op) && (
              <label>
                Compare with
                {Array.isArray(f) || f === "boolean" ? (
                  <select
                    value={String(n.value)}
                    onChange={(e) =>
                      update({
                        value:
                          f === "boolean"
                            ? e.target.value === "true"
                            : e.target.value,
                      })
                    }
                  >
                    {(Array.isArray(f) ? f : ["true", "false"]).map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    key={n.id + n.field}
                    maxLength={500}
                    type={f === "money" ? "number" : "text"}
                    value={String(n.value)}
                    onChange={(e) =>
                      update({
                        value:
                          f === "money" && e.target.value !== ""
                            ? Number(e.target.value)
                            : e.target.value,
                      })
                    }
                  />
                )}
                {f === "date" && <small>YYYY-MM-DD or $scenarioDate</small>}
              </label>
            )}
          </>
        )}
        {n.kind === "Action" && (
          <>
            <label>
              Simulated action
              <select
                value={n.action}
                onChange={(e) =>
                  update({ action: e.target.value as typeof n.action })
                }
              >
                {actions.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
            <label>
              Target
              <input
                list="targets"
                maxLength={100}
                value={n.target}
                onChange={(e) => update({ target: e.target.value })}
              />
              <datalist id="targets">
                {targets(w).map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </datalist>
            </label>
            <small>
              Use a fictional name or {targets(w).join(", ")}.{" "}
              {w.id === "service" &&
                "$team routes support to Support, billing to Billing and other to General Operations."}
            </small>
          </>
        )}
        {n.kind === "End" && (
          <label>
            Handling effort
            <select
              value={n.effort}
              onChange={(e) =>
                update({ effort: e.target.value as typeof n.effort })
              }
            >
              <option value="exception">Exception</option>
              <option value="oversight">Oversight</option>
              <option value="idle">No action</option>
            </select>
          </label>
        )}
        {ports(n).map((p) => (
          <label key={p}>
            {p} →
            <select
              value={n.links[p] ?? ""}
              onChange={(e) =>
                update({ links: { ...n.links, [p]: e.target.value } })
              }
            >
              <option value="">
                {p === "Failure" ? "Stop for manual follow-up" : "Choose node"}
              </option>
              {w.nodes
                .filter((t) => t !== n && t.kind !== "Trigger")
                .map((t) => (
                  <option value={t.id} key={t.id}>
                    {t.label} · {t.id}
                  </option>
                ))}
            </select>
          </label>
        ))}
        <div className="note">
          <b>Rule preview</b>
          <p>{rule(n)}</p>
          {ports(n).map((p) => (
            <div key={p}>
              {p} →{" "}
              {w.nodes.find((t) => t.id === n.links[p])?.label ||
                (p === "Failure" ? "Stop & flag" : "Unlinked")}
            </div>
          ))}
        </div>
        <button className="primary wide" disabled={!dirty} onClick={save}>
          <Save />
          Save design
        </button>
        {n.kind !== "Trigger" && (
          <button
            className="wide danger"
            onClick={() => {
              edit(
                w.nodes
                  .filter((t) => t !== n)
                  .map((t) => ({
                    ...t,
                    links: Object.fromEntries(
                      Object.entries(t.links).filter(([, v]) => v !== n.id),
                    ),
                  })),
              );
              select(w.trigger);
            }}
          >
            <Trash2 />
            Delete node
          </button>
        )}
      </section>
    </div>
  );
}
