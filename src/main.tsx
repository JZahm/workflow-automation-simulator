import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Workflow,
  Network,
  Play,
  History,
  ChartColumn,
  RotateCcw,
  Download,
  CircleCheck,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { templates } from "./templates";
import { validate, type Result } from "./engine";
import { impact, type Settings } from "./impact";
import { preferences, restore, report } from "./session";
import { Design } from "./Design";
import { Simulation, Activity } from "./Simulation";
import { Impact } from "./Forecast";
import type { Flow } from "./model";
import "./style.css";
const key = "workflow-simulator-v1";
function load() {
  try {
    return restore(localStorage.getItem(key));
  } catch {
    return restore(null);
  }
}
const start = load();
const tabs = ["Design", "Simulate", "Activity", "Impact"];
function App() {
  const [designs, store] = useState(start.designs),
    [index, setIndex] = useState(start.index),
    [w, set] = useState(designs[index]),
    [settings, configure] = useState(start.settings),
    [rows, results] = useState<Result[]>([]),
    [selected, select] = useState("start"),
    [tab, go] = useState(0),
    [notice, say] = useState("");
  const dirty = w !== designs[index],
    errors = validate(w);
  let ok = true;
  try {
    impact(rows, settings);
  } catch {
    ok = false;
  }
  function persist(d: Flow[], i: number, s: Settings) {
    try {
      impact([], s);
      localStorage.setItem(key, preferences(d, s, i));
      say("");
    } catch {
      say("Could not save. Check assumptions and browser storage.");
    }
  }
  function save(flow: Flow) {
    if (validate(flow).length) {
      say("Correct design errors before saving.");
      return;
    }
    const d = designs.map((t, i) => (i === index ? flow : t));
    store(d);
    set(flow);
    persist(d, index, settings);
  }
  function replace(i: number, reset = false) {
    if (
      (dirty || reset || rows.length) &&
      !confirm(
        (dirty ? "Discard unsaved changes? " : "") +
          (reset ? "Restore original design? " : "Switch templates? ") +
          "This clears session results.",
      )
    )
      return;
    results([]);
    select("start");
    setIndex(i);
    go(0);
    if (reset) save({ ...templates[i], revision: w.revision + 1 });
    else {
      set(designs[i]);
      persist(designs, i, settings);
    }
  }
  function download(full: boolean) {
    const a = document.createElement("a");
    a.download =
      w.id + "-r" + w.revision + (full ? "-report" : "-workflow") + ".json";
    a.href = URL.createObjectURL(
      new Blob(
        [JSON.stringify(full ? report(w, rows, settings) : w, null, 2)],
        { type: "application/json" },
      ),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  return (
    <>
      <header>
        <div className="wrap top">
          <div className="brand">
            <i>
              <Workflow />
            </i>
            Workflow Automation Simulator
          </div>
          <div className="row">
            <select
              aria-label="Workflow template"
              value={index}
              onChange={(e) => replace(+e.target.value)}
            >
              {templates.map((t, i) => (
                <option key={i} value={i}>
                  {t.name}
                </option>
              ))}
            </select>
            <button onClick={() => replace(index, true)}>
              <RotateCcw />
              Reset
            </button>
            <details className="export">
              <summary>
                <Download />
                Export
              </summary>
              <div>
                <button
                  disabled={!!errors.length}
                  onClick={() => download(false)}
                >
                  Workflow JSON
                </button>
                <button
                  disabled={!ok || !!errors.length}
                  onClick={() => download(true)}
                >
                  Simulation report
                </button>
              </div>
            </details>
          </div>
        </div>
      </header>
      <nav>
        <div className="wrap row">
          {tabs.map((t, i) => {
            const Icon = [Network, Play, History, ChartColumn][i];
            return (
              <button
                key={t}
                aria-current={tab === i ? "page" : undefined}
                onClick={() => go(i)}
              >
                <Icon />
                {t}
              </button>
            );
          })}
        </div>
      </nav>
      <main className="wrap">
        <div className="heading">
          <div>
            <div className="row">
              <h1>{w.name}</h1>
              <span className={"pill " + (errors.length ? "bad" : "good")}>
                {errors.length ? (
                  "Needs correction"
                ) : (
                  <>
                    <CircleCheck />
                    Valid
                  </>
                )}
              </span>
            </div>
            <p>
              {w.nodes.length} nodes · Revision {w.revision} ·{" "}
              {dirty ? "Unsaved changes" : "Local workspace"} ·{" "}
              {
                [
                  "Editing starts a new session",
                  "Simulated actions only",
                  "Session only, oldest first",
                  "Scenario forecast",
                ][tab]
              }
            </p>
          </div>
          {tab === 0 && (
            <button
              className="primary"
              disabled={!!errors.length}
              onClick={() => go(1)}
            >
              Simulate workflow
              <ArrowRight />
            </button>
          )}
        </div>
        {notice && <p role="alert">{notice}</p>}
        {errors.length > 0 && (
          <div role="alert">
            Fix in Design before running or exporting.
            {errors.map((e, i) => (
              <div key={i}>{e}</div>
            ))}
          </div>
        )}
        {tab === 0 && (
          <Design
            w={w}
            edit={(nodes) => {
              set({ ...w, nodes, revision: designs[index].revision + 1 });
              results([]);
              say("");
            }}
            selected={selected}
            select={select}
            dirty={dirty}
            save={() => save(w)}
          />
        )}
        {tab === 1 && (
          <Simulation
            index={index}
            w={w}
            rows={rows}
            set={results}
            blocked={!!errors.length}
          />
        )}
        {tab === 2 && <Activity rows={rows} />}
        {tab === 3 && (
          <Impact
            rows={rows}
            s={settings}
            set={(s) => {
              configure(s);
              persist(designs, index, s);
            }}
          />
        )}
        <footer>
          <ShieldCheck />
          Fictional data only. All actions are simulated locally. No messages
          are sent.
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
