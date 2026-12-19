import { parse, run, validate, type Result } from "./engine";
import { defaults, impact, type Settings } from "./impact";
import type { Flow } from "./model";
import { templates } from "./templates";
export const limitations =
  "Fictional sample mix extrapolated at constant volume and rates. Labor value is an estimate, not measured time or realized cash savings. Invalid and duplicate attempts excluded. Latest eligible result per event. All actions simulated.";
export function simulate(
  w: Flow,
  raw: string,
  history: Result[],
  inject: string,
  retry: boolean,
) {
  const rows = parse(raw);
  if (retry && rows.length !== 1) throw Error("Retry one record at a time");
  const results = [...history];
  for (const r of rows) results.push(run(w, r, results, inject, retry));
  return results;
}
export function report(workflow: Flow, results: Result[], settings: Settings) {
  return {
    fixtureVersion: "1.0",
    workflow,
    results,
    settings,
    impact: impact(results, settings),
    limitations,
  };
}
export function preferences(
  designs: Flow[],
  settings: Settings,
  index: number,
) {
  return JSON.stringify({ designs, settings, index });
}
export function restore(raw: string | null) {
  if (raw)
    try {
      const { designs, settings, index } = JSON.parse(raw);
      impact([], settings);
      if (
        Number.isInteger(index) &&
        templates[index] &&
        designs.length === templates.length &&
        templates.every(
          (t, i) => designs[i].id === t.id && !validate(designs[i]).length,
        )
      )
        return {
          designs: designs as Flow[],
          settings: settings as Settings,
          index: index as number,
        };
    } catch {}
  return { designs: templates, settings: defaults, index: 0 };
}
