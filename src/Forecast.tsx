import { defaults, impact, keys, labels, type Settings } from "./impact";
import type { Result } from "./engine";
import { limitations } from "./session";
const fmt = (x: number | null) =>
  x === null || !Number.isFinite(x)
    ? "N/A"
    : x.toLocaleString("en-US", { maximumFractionDigits: 3 });
export function Impact({
  rows,
  s,
  set,
}: {
  rows: Result[];
  s: Settings;
  set: (s: Settings) => void;
}) {
  let valid = true;
  try {
    impact(rows, s);
  } catch {
    valid = false;
  }
  const m = impact(rows, valid ? s : defaults);
  return (
    <div className="layout">
      <section>
        {!valid ? (
          <p role="alert">
            Correct the highlighted assumptions to calculate estimates.
          </p>
        ) : (
          <>
            <h2>Projected handling effort</h2>
            <p>
              {m.eligible} unique eligible · {m.invalid} invalid ·{" "}
              {m.duplicates} duplicates
            </p>
            {!m.eligible && (
              <div className="note">
                Run a valid sample to estimate savings.
              </div>
            )}
            {[m.baselineMinutes, m.proposedMinutes].map((x, i) => (
              <div key={i} className="bar">
                {i ? "Proposed" : "Manual"} · {fmt(x)} batch minutes
                <div>
                  <i
                    style={{
                      width:
                        (x * 100) /
                          Math.max(1, m.baselineMinutes, m.proposedMinutes) +
                        "%",
                    }}
                  />
                </div>
              </div>
            ))}
            <div className="metrics">
              {Object.entries({
                "Manual h/month": m.manualHours,
                "Proposed h/month": m.proposedHours,
                "Hours saved/month": m.saved,
                "Effort reduction (%)": m.reduction,
                "Gross USD/month": m.gross,
                "Operating USD/month": s.operating,
                "Net USD/month": m.net,
                "Setup USD": m.setupValue,
                "Payback (months)": m.payback,
              }).map(([k, x]) => (
                <div key={k}>
                  {k}
                  <b>{fmt(x)}</b>
                </div>
              ))}
            </div>
            <h3>Scenario mix</h3>
            {Object.entries(m.counts).map(([k, v], i) => (
              <p key={k}>
                {["Oversight", "Exceptions", "No action"][i]} · {v} (
                {m.eligible ? fmt((v * 100) / m.eligible) + "%" : "N/A"})
              </p>
            ))}
            <small>{limitations}</small>
          </>
        )}
      </section>
      <section>
        <h2>Assumptions</h2>
        <p>0–1,000,000 · Whole requests only</p>
        {keys.map((k) => (
          <label key={k}>
            {labels[k]}
            <input
              type="number"
              required
              min="0"
              max="1000000"
              step={k === "volume" ? 1 : "any"}
              value={Number.isNaN(s[k]) ? "" : s[k]}
              onChange={(e) => set({ ...s, [k]: e.target.valueAsNumber })}
            />
          </label>
        ))}
        <button className="wide" onClick={() => set(defaults)}>
          Restore assumptions
        </button>
      </section>
    </div>
  );
}
