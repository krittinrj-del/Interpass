"use client";
import { daysBetween } from "@/lib/dates";
import { activeProfile, useToday, useUserState } from "@/lib/store";
import { TOOLS, toolBySlug } from "@/lib/tools-meta";
import { goalProgress } from "@/lib/goal";
import { ROUTES, currentStep, routeForProfile, stepDates, type RouteKey } from "@/lib/tool-routes";
import { useEffect, useState } from "react";
import { MONTHS, upcoming, yearFromProfile } from "@/lib/timeline";
import { weekStats } from "@/lib/week";
import { ToolIcon } from "./ToolIcon";
import { TLink } from "../TLink";

/** Tools in the order of the application timeline for the chosen route (UK, US or IB), each card with a live line from the active child's saved data. */
export function ToolsHub({ serverToday, testDeadline }: { serverToday: string; testDeadline: string }) {
  const today = useToday(serverToday);
  const { state } = useUserState();
  const kid = activeProfile(state);
  const [picked, setPicked] = useState<RouteKey | null>(null);
  useEffect(() => { try { const r = localStorage.getItem(ROUTE_KEY); if (r === "uk" || r === "us" || r === "ib") setPicked(r); } catch {} }, []);
  const choose = (r: RouteKey) => { setPicked(r); try { localStorage.setItem(ROUTE_KEY, r); } catch {} };
  const routeKey = picked ?? routeForProfile(kid?.curriculum, kid?.countries);
  const route = ROUTES.find((r) => r.key === routeKey)!;
  const year = yearFromProfile(kid?.year);
  const here = currentStep(route, year, today);
  const t = state.tools;
  const dream = t.dream;
  const goal = { name: [dream?.uni.trim(), dream?.course.trim()].filter(Boolean).join(" · "), pct: Math.round(goalProgress(routeForProfile(kid?.curriculum, kid?.countries), { t, year }, dream?.ticks ?? []).p * 100) };
  const status: Record<string, string> = {};
  const apps = (t.apps ?? []).filter((a) => a.due >= today).sort((a, b) => a.due.localeCompare(b.due));
  status.applications = apps.length ? `${apps.length} on the list · next deadline in ${daysBetween(today, apps[0].due)} days` : "Nothing tracked yet";
  if (t.grade) status.grades = t.grade.mode === "ib" ? `IB target ${t.grade.target}` : t.grade.offer ? `A-Level offer ${t.grade.offer}` : "";
  const td = daysBetween(today, testDeadline);
  status["admissions-tests"] = td >= 0 ? `January test booking closes in ${td} days` : "";
  if (t.plan?.subs.length) { const w = Math.max(0, Math.ceil(daysBetween(today, t.plan.date) / 7)); status.revision = `${t.plan.subs.length} subjects · ${w} weeks to exams`; }
  const wk = weekStats(t, today);
  status["my-week"] = wk.of ? `${wk.pct}% of this week done` : "Plan your week";
  if (t.fly) status["before-you-fly"] = `${t.fly.done.length} steps done${t.fly.date ? ` · flight in ${Math.max(0, daysBetween(today, t.fly.date))} days` : ""}`;
  if (t.money) { const m = today.slice(0, 7), mn = t.money; const left = mn.income.reduce((s, x) => s + x.amt, 0) - mn.bills.reduce((s, x) => s + x.amt, 0) - mn.spend.filter((x) => x.date.startsWith(m)).reduce((s, x) => s + x.amt, 0); status.money = `${left < 0 ? "Over budget by" : "Left this month:"} ${Math.abs(Math.round(left)).toLocaleString("en-US")}`; }
  if (t.timeline) { const nx = upcoming(t.timeline, today, 6)[0]; status.timeline = nx ? `Next: ${nx.title} (${MONTHS[nx.m]} ${nx.y})` : `${t.timeline.events.length} marks`; } else status.timeline = "Make your plan";
  const nActs = t.acts?.length ?? 0;
  status["activity-log"] = nActs ? `${nActs} ${nActs === 1 ? "activity" : "activities"} logged` : "Nothing logged yet";
  const psLen = (t.ps?.a ?? []).reduce((n, x) => n + [...x].length, 0), esW = t.essay?.text.trim() ? t.essay.text.trim().split(/\s+/).length : 0;
  const rq = t.req;
  status.requirements = rq && (rq.mode === "al" ? rq.al.some((x) => x.s && x.g) : rq.ib.total > 0) ? "Grades entered: see which courses you meet" : "Add your predicted grades";
  status.statement = psLen ? `UCAS: ${psLen.toLocaleString("en-GB")} / 4,000 characters` : esW ? `Common App essay: ${esW} words` : "Not started";
  status["daily-question"] = t.daily?.[today] != null ? "Answered today ✓" : "Today’s question is waiting";
  return (
    <div className="troute">
      <TLink href="/tools/goal" className="gphero">
        <span className="gpheroart" aria-hidden="true" />
        <span className="gpherot">
          <small>My goal painting</small>
          <b>{goal.name || "Set your university goal"}</b>
          <span>{goal.name ? `${goal.pct}% painted · every step you finish adds colour` : "Watch it fill with watercolour as you make progress"}</span>
        </span>
        <span className="tarr" aria-hidden="true">→</span>
      </TLink>
      <div className="trpick" role="group" aria-label="Choose your route">
        {ROUTES.map((r) => (
          <button key={r.key} type="button" aria-pressed={r.key === routeKey} onClick={() => choose(r.key)}>
            <b>{r.name}</b><span>{r.short}</span>
          </button>
        ))}
      </div>
      <p className="trnote">
        {kid && year ? <>Showing where <b>{kid.name || "your child"}</b> is now ({kid.year}).</> : <>Add a profile with the year group to see where you are now.</>}
        {" "}Steps follow the application timeline from Year 9 to the first term at university.
      </p>
      <ol className="trsteps">
        {route.steps.map((st, i) => {
          const dates = stepDates(route, i, today, year);
          const cls = here < 0 ? "" : i < here ? " past" : i === here ? " now" : "";
          return (
            <li key={`${route.key}-${st.id}`} className={`trstep${cls}`} aria-current={i === here ? "step" : undefined}>
              <span className="trdot" aria-hidden="true">{i + 1}</span>
              <div className="trinfo">
                <p className="trwhen">{st.when}{i === here && <span className="trhere">You are here</span>}</p>
                <h2>{st.title}</h2>
                {i >= here && <ul className="trtodo">{st.todo.map((t) => <li key={t}>{t}</li>)}</ul>}
                {i >= here && st.links && <p className="trlinks">Also useful: {st.links.map((l, j) => <span key={l.href}>{j > 0 && " · "}<TLink href={l.href}>{l.label}</TLink></span>)}</p>}
                {dates.length > 0 && (
                  <ul className="trdates" aria-label="Official dates">
                    <li className="trfor">Next official dates</li>
                    {dates.map((d) => <li key={d.id}><b>{fmt(d.date)}</b> {d.title}{d.note ? <span> · {d.note}</span> : null}</li>)}
                  </ul>
                )}
              </div>
              {i < here ? (
                <div className="trdone">
                  {st.tools.map((slug) => { const x = toolBySlug(slug)!; return <TLink key={slug} href={`/tools/${x.slug}`}><ToolIcon d={x.icon} />{x.title}</TLink>; })}
                </div>
              ) : (
              <div className="tsc">
                {st.tools.map((slug) => {
                  const x = toolBySlug(slug)!;
                  return (
                    <TLink key={slug} href={`/tools/${x.slug}`} className="tool tmini">
                      <ToolIcon d={x.icon} />
                      <span className="tmb">
                        <h3>{x.title}</h3>
                        <span className="tms">{x.short}</span>
                        {status[x.slug] && <span className="tstat">{status[x.slug]}</span>}
                      </span>
                      <span className="tarr" aria-hidden="true">→</span>
                    </TLink>
                  );
                })}
              </div>
              )}
            </li>
          );
        })}
      </ol>
      <section className="tall" aria-labelledby="tall-h">
        <h2 id="tall-h">All tools</h2>
        <div className="tallg">
          {TOOLS.map((x) => (
            <TLink key={x.slug} href={`/tools/${x.slug}`} style={{ viewTransitionName: `tc-${x.slug}` }}>
              <ToolIcon d={x.icon} name={`ti-${x.slug}`} /><span style={{ viewTransitionName: `tt-${x.slug}` }}>{x.title}</span>
            </TLink>
          ))}
        </div>
      </section>
    </div>
  );
}

const ROUTE_KEY = "ip-tools-route-v1";
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (iso: string) => `${Number(iso.slice(8, 10))} ${MON[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
