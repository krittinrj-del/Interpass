"use client";
import { daysBetween } from "@/lib/dates";
import { useToday, useUserState } from "@/lib/store";
import { STAGES, TOOLS } from "@/lib/tools-meta";
import { MONTHS, upcoming } from "@/lib/timeline";
import { weekStats } from "@/lib/week";
import { ToolIcon } from "./ToolIcon";
import { TLink } from "../TLink";

/** Tools grouped by stage (plan, exams, apply, go abroad), each card with a live line from the active child's saved data. */
export function ToolsHub({ serverToday, testDeadline }: { serverToday: string; testDeadline: string }) {
  const today = useToday(serverToday);
  const { state } = useUserState();
  const t = state.tools;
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
  status["daily-question"] = t.daily?.[today] != null ? "Answered today ✓" : "Today’s question is waiting";
  return (
    <div className="tstages">
      <nav className="tsjump" aria-label="Jump to a stage">
        {STAGES.map((g, i) => <a key={g.key} href={`#stage-${g.key}`}><b>{i + 1}</b>{g.title}</a>)}
      </nav>
      {STAGES.map((g, i) => {
        const tools = TOOLS.filter((x) => x.stage === g.key);
        return (
          <section key={g.key} id={`stage-${g.key}`} className="tstage" aria-labelledby={`sh-${g.key}`}>
            <header className="tsh">
              <span className="tsn" aria-hidden="true">{i + 1}</span>
              <div>
                <p className="tswhen">{g.when}</p>
                <h2 id={`sh-${g.key}`}>{g.title}</h2>
                <p>{g.text}</p>
              </div>
            </header>
            <div className="tsc">
              {tools.map((x) => (
                <TLink key={x.slug} href={`/tools/${x.slug}`} className="tool tmini" style={{ viewTransitionName: `tc-${x.slug}` }}>
                  <ToolIcon d={x.icon} name={`ti-${x.slug}`} />
                  <span className="tmb">
                    <h3 style={{ viewTransitionName: `tt-${x.slug}`, width: "fit-content" }}>{x.title}</h3>
                    <span className="tms">{x.short}</span>
                    {status[x.slug] && <span className="tstat">{status[x.slug]}</span>}
                  </span>
                  <span className="tarr" aria-hidden="true">→</span>
                </TLink>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
