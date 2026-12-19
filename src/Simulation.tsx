import { useState } from "react";
import { Play, Layers, RefreshCcw } from "lucide-react";
import type { Flow } from "./model";
import type { Result } from "./engine";
import { fixtures, failureCase } from "./fixtures";
import { simulate } from "./session";
export function Trace({ r }: { r: Result }) {
  return (
    <details open>
      <summary>
        {r.eventId} · {r.disposition} · {r.trace.length} steps
      </summary>
      <ol>
        {r.trace.map((t, i) => (
          <li key={i}>
            <b>{t.label}</b> · {t.id}
            <br />
            {t.detail}
            {t.input !== undefined && " · Input " + JSON.stringify(t.input)}
            {t.outcome && (
              <strong>
                {" "}
                · {t.target} · {t.outcome} · 0 human min
              </strong>
            )}
            {t.branch && (
              <div>
                {t.branch} → {t.next || "Stop"}
              </div>
            )}
          </li>
        ))}
      </ol>
      <b>Final · {r.disposition}</b>
    </details>
  );
}
export function Activity({ rows }: { rows: Result[] }) {
  const [query, q] = useState(""),
    [status, set] = useState("");
  const filtered = rows.filter(
    (r) =>
      r.eventId.toLowerCase().includes(query.toLowerCase()) &&
      (!status || r.status === status || r.disposition === status),
  );
  return (
    <section>
      <h2>Simulation audit log</h2>
      <div className="row">
        <label>
          Event ID
          <input value={query} onChange={(e) => q(e.target.value)} />
        </label>
        <label>
          Outcome
          <select value={status} onChange={(e) => set(e.target.value)}>
            <option value="">All outcomes</option>
            {[...new Set(rows.flatMap((r) => [r.status, r.disposition]))].map(
              (s) => (
                <option key={s}>{s}</option>
              ),
            )}
          </select>
        </label>
      </div>
      {!filtered.length && (
        <p>No matching events. Run a sample or clear filters.</p>
      )}
      {filtered.map((r, i) => (
        <article key={i}>
          <small>
            #{rows.indexOf(r) + 1} · {r.workflow} · {r.retry ? "Retry" : "Run"}{" "}
            · {r.status} · Failure setting {r.inject || "off"}
          </small>
          <Trace r={r} />
        </article>
      ))}
    </section>
  );
}
export function Simulation({
  w,
  index,
  rows,
  set,
  blocked,
}: {
  w: Flow;
  index: number;
  rows: Result[];
  set: (r: Result[]) => void;
  blocked: boolean;
}) {
  const samples: (typeof fixtures)[number] =
    index === 0 ? [...fixtures[index], failureCase] : fixtures[index];
  const [sample, pick] = useState("0"),
    [raw, write] = useState(JSON.stringify(samples[0], null, 2)),
    [inject, fail] = useState(""),
    [message, show] = useState(""),
    [chosen, choose] = useState(-1);
  const current = rows[chosen] ?? rows.at(-1);
  function execute(batch = false, retry = false) {
    try {
      const data = batch ? JSON.stringify(fixtures[index]) : raw;
      const results = simulate(w, data, batch ? [] : rows, inject, retry);
      set(results);
      choose(results.length - 1);
      show("");
    } catch (e) {
      show((e as Error).message);
    }
  }
  return (
    <div className="layout reverse">
      <section>
        <h2>Scenario input</h2>
        <label>
          Fictional sample
          <select
            value={sample}
            onChange={(e) => {
              const k = e.target.value;
              pick(k);
              write(JSON.stringify(samples[+k], null, 2));
              fail(index === 0 && +k === 11 ? "alert" : "");
              show("");
            }}
          >
            <option value="" disabled>
              Custom JSON
            </option>
            {samples.map((s, i) => (
              <option key={i} value={i}>
                {s.eventId} ·{" "}
                {index === 0 && i === 11
                  ? "Failure after assignment"
                  : index === 0 && i === 10
                    ? "Repeat event"
                    : [
                        s.category,
                        s.priority,
                        s.milestoneStatus,
                        s.dueDate,
                        s.amountUSD,
                        s.requestedCategory,
                      ]
                        .filter((x) => x !== undefined)
                        .join(" · ")}
              </option>
            ))}
          </select>
        </label>
        <label>
          Record or array · 100 max · 500 KB
          <textarea
            spellCheck={false}
            rows={12}
            value={raw}
            onChange={(e) => {
              write(e.target.value);
              pick("");
              show("");
            }}
          />
        </label>
        <label>
          Inject action failure for this run
          <select value={inject} onChange={(e) => fail(e.target.value)}>
            <option value="">Off</option>
            {w.nodes
              .filter((n) => n.kind === "Action")
              .map((t) => (
                <option value={t.id} key={t.id}>
                  {t.label} · {t.id}
                </option>
              ))}
          </select>
        </label>
        <button
          className="primary wide"
          disabled={blocked}
          onClick={() => execute()}
        >
          <Play />
          Run JSON
        </button>
        <button
          className="wide"
          disabled={blocked}
          onClick={() => execute(false, true)}
        >
          <RefreshCcw />
          Retry edited record
        </button>
        {message && <p role="alert">{message}</p>}
        <p>
          Retry one failed event after fixing the input or disabling failure.
          Completed actions are skipped.
        </p>
        <button
          className="wide"
          disabled={blocked}
          onClick={() => execute(true)}
        >
          <Layers />
          Fresh sample batch ({fixtures[index].length})
        </button>
        <button
          className="wide"
          onClick={() => {
            set([]);
            show("");
          }}
        >
          Clear session
        </button>
        <p>
          Fresh batch replaces this session with template samples. Failure
          applies to all matching runs.
        </p>
      </section>
      <section>
        <h2>Simulation results</h2>
        {!current ? (
          <div className="note">
            Run JSON for a single example or start a fresh sample batch to
            compare branches.
          </div>
        ) : (
          <>
            <p role="status">
              {rows.length} attempts ·{" "}
              {
                rows
                  .flatMap((r) => r.trace)
                  .filter((t) => t.outcome === "Succeeded").length
              }{" "}
              successful simulated actions
            </p>
            <div className="row">
              {[
                "Completed",
                "Invalid",
                "Duplicate",
                "Failed",
                "Retry required",
              ].map((k) => (
                <span className="pill" key={k}>
                  {k} {rows.filter((r) => r.status === k).length}
                </span>
              ))}
            </div>
            <div className="results">
              {rows.map((r, i) => (
                <button
                  key={i}
                  aria-pressed={current === r}
                  onClick={() => choose(i)}
                >
                  <b>
                    {i + 1}. {r.eventId}
                  </b>
                  <span>{r.disposition}</span>
                  <small>
                    {r.trace.filter((t) => t.outcome === "Succeeded").length}{" "}
                    succeeded
                  </small>
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                write(JSON.stringify(current.record, null, 2));
                pick("");
                fail("");
              }}
            >
              Load selected input · clear failure
            </button>
            <Trace key={rows.indexOf(current)} r={current} />
          </>
        )}
      </section>
    </div>
  );
}
