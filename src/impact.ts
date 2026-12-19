import type { Result } from "./engine";
export const defaults = {
  baseline: 8,
  oversight: 1,
  exception: 8,
  idle: 0.5,
  volume: 300,
  hourly: 40,
  operating: 20,
  setup: 10,
};
export type Settings = typeof defaults;
export const labels = {
  baseline: "Manual · min/request",
  oversight: "Oversight · min/route",
  exception: "Follow-up · min/exception",
  idle: "Review · min/no action",
  volume: "Requests/month",
  hourly: "Labor · USD/hour",
  operating: "Operating · USD/month",
  setup: "Setup · hours",
};
export const keys = Object.keys(defaults) as (keyof Settings)[];
export function impact(rows: Result[], s: Settings) {
  if (
    keys.some((k) => !Number.isFinite(s[k]) || s[k] < 0 || s[k] > 1000000) ||
    !Number.isInteger(s.volume)
  )
    throw Error("Use 0–1,000,000 and whole requests");
  const latest = new Map(
    rows.filter((r) => r.effort).map((r) => [r.eventId, r.effort!]),
  );
  const eligible = latest.size,
    counts = { oversight: 0, exception: 0, idle: 0 };
  latest.forEach((e) => counts[e]++);
  const baselineMinutes = eligible * s.baseline,
    proposedMinutes =
      counts.oversight * s.oversight +
      counts.exception * s.exception +
      counts.idle * s.idle;
  const manualHours = (s.volume * s.baseline) / 60,
    proposedHours = eligible
      ? (s.volume * (proposedMinutes / eligible)) / 60
      : null;
  const saved = proposedHours === null ? null : manualHours - proposedHours,
    gross = saved === null ? null : saved * s.hourly,
    net = gross === null ? null : gross - s.operating,
    setupValue = s.setup * s.hourly;
  return {
    eligible,
    invalid: rows.filter((r) => r.status === "Invalid").length,
    duplicates: rows.filter((r) => r.status === "Duplicate").length,
    counts,
    baselineMinutes,
    proposedMinutes,
    manualHours,
    proposedHours,
    saved,
    gross,
    net,
    setupValue,
    payback:
      net !== null && net > 0 && Number.isFinite(setupValue / net)
        ? setupValue / net
        : null,
    reduction:
      baselineMinutes &&
      Number.isFinite(
        ((baselineMinutes - proposedMinutes) / baselineMinutes) * 100,
      )
        ? ((baselineMinutes - proposedMinutes) / baselineMinutes) * 100
        : null,
  };
}
