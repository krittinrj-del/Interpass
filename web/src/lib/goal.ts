// "My goal" painting: progress towards a university goal, built from checks in each part of the application.
// A check is ticked automatically from the child's tools where we can tell, or by the student where we can't.
import type { ActKind, ToolsState } from "./store";
import type { RouteKey } from "./tool-routes";

export interface GoalCtx { t: ToolsState; year: number }
export interface Check { id: string; t: string; auto?: (c: GoalCtx) => boolean; href?: string }
export interface Part { id: string; t: string; checks: Check[] }

const acts = (c: GoalCtx) => c.t.acts ?? [];
const readCount = (c: GoalCtx) => new Set([...Object.entries(c.t.reading ?? {}).filter(([, v]) => v === "read").map(([k]) => `b:${k}`), ...acts(c).filter((a) => a.kind === "reading").map((a) => a.ref ?? a.id)]).size;
const apps = (c: GoalCtx, tpl: string) => (c.t.apps ?? []).filter((a) => a.tpl === tpl);
const STEPS: Record<string, number> = { ucas: 7, common: 8 };
const sent = (c: GoalCtx, tpl: string) => apps(c, tpl).some((a) => a.done.length >= STEPS[tpl]);
const words = (s = "") => (s.trim() ? s.trim().split(/\s+/).length : 0);

const PLAN: Part = { id: "plan", t: "Plan from Year 9", checks: [
  { id: "timeline", t: "Make your plan to university", auto: (c) => (c.t.timeline?.events.length ?? 0) >= 3, href: "/tools/timeline" },
  { id: "act1", t: "Log your first activity", auto: (c) => acts(c).length >= 1, href: "/tools/activity-log" },
  { id: "week", t: "Plan a week", auto: (c) => (c.t.tasks?.length ?? 0) > 0 || (c.t.habits?.length ?? 0) > 0, href: "/tools/my-week" },
] };
const UCAS_APPLY = (statement: string): Part => ({ id: "ucas", t: "UCAS application", checks: [
  { id: "ps", t: statement, auto: (c) => (c.t.ps?.a ?? []).filter((x) => [...x].length >= 350).length === 3, href: "/tools/statement" },
  { id: "track", t: "Your choices added to the tracker", auto: (c) => apps(c, "ucas").length > 0, href: "/tools/applications" },
  { id: "sent", t: "Application sent", auto: (c) => sent(c, "ucas"), href: "/tools/applications" },
] });
const INTERVIEW: Part = { id: "interview", t: "Interview", checks: [
  { id: "prac", t: "Practised talking about your subject and your log", href: "/tools/activity-log" },
  { id: "done", t: "Interview done, or not needed for your course" },
] };

export const GOAL_PARTS: Record<RouteKey, Part[]> = {
  uk: [
    PLAN,
    { id: "igcse", t: "IGCSE grades", checks: [
      { id: "rev", t: "Make a revision plan", auto: (c) => !!c.t.plan, href: "/tools/revision" },
      { id: "igcse", t: "IGCSE exams done", auto: (c) => c.year >= 12 },
    ] },
    { id: "sup", t: "A-Level subjects and super-curricular", checks: [
      { id: "alevel", t: "A-Level subjects chosen", auto: (c) => c.year >= 12 },
      { id: "sup3", t: "3 activities about your subject", auto: (c) => acts(c).filter((a) => a.sup).length >= 3, href: "/tools/activity-log" },
      { id: "read2", t: "Read 2 books about your subject", auto: (c) => readCount(c) >= 2, href: "/reading" },
    ] },
    { id: "test", t: "Admissions test", checks: [
      { id: "which", t: "Find out which test your course needs", href: "/tools/admissions-tests" },
      { id: "booked", t: "Test booked", href: "/tools/admissions-tests" },
      { id: "taken", t: "Test taken" },
    ] },
    UCAS_APPLY("Personal statement: all three answers drafted"),
    INTERVIEW,
    { id: "offer", t: "Offer and A-Level results", checks: [
      { id: "offer", t: "Offer received", href: "/tools/applications" },
      { id: "grades", t: "Grades checked against the offer", auto: (c) => !!c.t.grade, href: "/tools/grades" },
      { id: "place", t: "Place confirmed" },
    ] },
  ],
  ib: [
    PLAN,
    { id: "myp", t: "MYP or IGCSE grades", checks: [
      { id: "rev", t: "Make a revision plan", auto: (c) => !!c.t.plan, href: "/tools/revision" },
      { id: "myp", t: "MYP or IGCSE done", auto: (c) => c.year >= 12 },
    ] },
    { id: "sup", t: "IB subjects and super-curricular", checks: [
      { id: "hl", t: "3 HL and 3 SL subjects chosen", auto: (c) => c.year >= 12 },
      { id: "ee", t: "Extended Essay topic chosen" },
      { id: "sup3", t: "3 activities about your subject", auto: (c) => acts(c).filter((a) => a.sup).length >= 3, href: "/tools/activity-log" },
      { id: "read2", t: "Read 2 books about your subject", auto: (c) => readCount(c) >= 2, href: "/reading" },
    ] },
    { id: "test", t: "Admissions tests", checks: [
      { id: "which", t: "Find out which tests your courses need", href: "/tools/admissions-tests" },
      { id: "taken", t: "Tests taken (or none needed)" },
    ] },
    UCAS_APPLY("Personal statement or essays drafted"),
    INTERVIEW,
    { id: "offer", t: "Offer and IB results", checks: [
      { id: "offer", t: "Offer received", href: "/tools/applications" },
      { id: "grades", t: "Points checked against the offer", auto: (c) => !!c.t.grade, href: "/tools/grades" },
      { id: "place", t: "Place confirmed" },
    ] },
  ],
  us: [
    PLAN,
    { id: "grades", t: "Steady grades from Grade 9", checks: [
      { id: "rev", t: "Make a revision plan", auto: (c) => !!c.t.plan, href: "/tools/revision" },
      { id: "g10", t: "Grades 9 and 10 done", auto: (c) => c.year >= 12 },
    ] },
    { id: "acts", t: "Activities", checks: [
      { id: "five", t: "5 activities in your log", auto: (c) => acts(c).length >= 5, href: "/tools/activity-log" },
      { id: "top", t: "Your top 10 starred", auto: (c) => acts(c).some((a) => a.star), href: "/tools/activity-log" },
      { id: "summer", t: "A summer programme, project or job", href: "/explore#camps" },
    ] },
    { id: "test", t: "SAT or ACT", checks: [
      { id: "policy", t: "Check each college's testing policy" },
      { id: "prac", t: "Practice test taken" },
      { id: "taken", t: "Test taken" },
    ] },
    { id: "essay", t: "Essays", checks: [
      { id: "ca", t: "Common App essay drafted (250+ words)", auto: (c) => words(c.t.essay?.text) >= 250, href: "/tools/statement" },
      { id: "supp", t: "Supplemental essays drafted" },
    ] },
    { id: "apply", t: "Applications", checks: [
      { id: "track", t: "Colleges added to the tracker", auto: (c) => apps(c, "common").length > 0, href: "/tools/applications" },
      { id: "recs", t: "Recommendations asked for" },
      { id: "sent", t: "Applications sent", auto: (c) => sent(c, "common"), href: "/tools/applications" },
    ] },
    { id: "decide", t: "Decision", checks: [
      { id: "offer", t: "Offers received" },
      { id: "chosen", t: "College chosen by 1 May" },
      { id: "i20", t: "I-20 received", href: "/tools/before-you-fly" },
    ] },
  ],
};

export interface PartState { part: Part; done: { c: Check; on: boolean; auto: boolean }[]; frac: number }
/** Each part with its checks, and overall progress 0–1 (every check counts the same). */
export function goalProgress(route: RouteKey, ctx: GoalCtx, ticks: string[]) {
  const parts: PartState[] = GOAL_PARTS[route].map((part) => {
    const done = part.checks.map((c) => { const auto = !!c.auto?.(ctx); return { c, auto, on: auto || ticks.includes(`${part.id}.${c.id}`) }; });
    return { part, done, frac: done.filter((d) => d.on).length / done.length };
  });
  const all = parts.flatMap((p) => p.done);
  return { parts, p: all.filter((d) => d.on).length / all.length };
}

/** Small scenes added to the painting by each kind of activity in the log: what you do shows up in your picture. */
export const DETAILS: { k: ActKind; t: string }[] = [
  { k: "reading", t: "a reader on the bench" },
  { k: "competition", t: "a flag on the dome" },
  { k: "volunteer", t: "friends in the square" },
  { k: "sport-arts", t: "a bicycle by the railings" },
  { k: "course", t: "a student with a notebook" },
  { k: "work", t: "someone heading to work" },
  { k: "project", t: "a kite over the roofs" },
  { k: "leadership", t: "a banner on the hall" },
  { k: "other", t: "birds in the sky" },
];
export const SKIES = ["Clear morning", "Golden hour", "Dusk", "Winter"] as const;
