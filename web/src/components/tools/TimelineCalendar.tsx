"use client";
// Calendar view of the plan to university: official deadlines and test dates that fit this student, their own timeline blocks,
// My week to-dos and Activity log, by week or month, with a side panel for what's coming up and what to do now.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import camps from "../../../../data/camps.json";
import competitions from "../../../../data/competitions.json";
import { downloadIcs } from "@/lib/ics";
import { CYCLE, entryYear, officialDates, relevance, toBlock, withBlocks, type OffDate } from "@/lib/official";
import { activeProfile, useToday, useUserState } from "@/lib/store";
import { KIND, MONTHS, blockColor, evLen, yearFromProfile } from "@/lib/timeline";
import { ROUTES, currentStep, routeForProfile } from "@/lib/tool-routes";

type K = "deadline" | "test" | "exam" | "plan" | "task" | "activity";
interface It { id: string; date: string; title: string; k: K; note?: string; src?: string; url?: string; href?: string; off?: OffDate; month?: boolean; c?: string; done?: boolean; mine?: boolean }

const LOOK: Record<K, { name: string; c: string }> = {
  deadline: { name: "Deadline", c: KIND.apply.c },
  test: { name: "Test", c: KIND.test.c },
  exam: { name: "Exam", c: KIND.exam.c },
  plan: { name: "My plan", c: KIND.reading.c },
  task: { name: "To-do", c: "var(--soft)" },
  activity: { name: "Activity", c: KIND.activity.c },
};
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MODE_KEY = "ip-tl-cal-v1";
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const at = (s: string) => new Date(s + "T00:00:00Z");
const addDays = (s: string, n: number) => { const d = at(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const monday = (s: string) => addDays(s, -((at(s).getUTCDay() + 6) % 7));
const daysBetween = (a: string, b: string) => Math.round((at(b).getTime() - at(a).getTime()) / 864e5);
const longDay = (s: string) => at(s).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const shortDay = (s: string) => at(s).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const inDays = (n: number) => (n === 0 ? "today" : n === 1 ? "tomorrow" : n < 0 ? `${-n} days ago` : `in ${n} days`);

/** UCAS deadlines close at 18:00 UK time: the same moment in Thailand (no daylight saving there). */
function ukSixPmInThai(date: string) {
  const noon = new Date(date + "T12:00:00Z");
  const ukHour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", hour12: false }).format(noon));
  const off = ukHour - 12;                 // 0 in winter, 1 in summer
  const th = 18 - off + 7;                 // Thai hour, past midnight
  return `${pad(th - 24)}:00 on ${shortDay(addDays(date, 1))} in Thailand`;
}

export function TimelineCalendar({ serverToday, onPlan }: { serverToday: string; onPlan: () => void }) {
  const today = useToday(serverToday);
  const { state, setTool } = useUserState();
  const kid = activeProfile(state);
  const t = state.tools;
  const year = yearFromProfile(kid?.year) || t.timeline?.yearNow || 0;
  const rk = routeForProfile(kid?.curriculum, kid?.countries);
  const route = ROUTES.find((r) => r.key === rk)!;
  const here = currentStep(route, year, today);
  const [mode, setMode] = useState<"week" | "month">("month");
  const [cursor, setCursor] = useState(today);
  const [sel, setSel] = useState<{ day?: string; id?: string }>({});
  const [hide, setHide] = useState<K[]>([]);
  useEffect(() => { try { const m = localStorage.getItem(MODE_KEY); if (m === "week" || m === "month") setMode(m); } catch {} }, []);
  useEffect(() => { setCursor(today); }, [today]);
  const pick = (m: "week" | "month") => { setMode(m); try { localStorage.setItem(MODE_KEY, m); } catch {} };

  // Everything on the calendar for this student
  const items = useMemo(() => {
    const out: It[] = [];
    const ib = rk === "ib", careers = t.careers ?? [];
    const onPlan = new Set((t.timeline?.events ?? []).map((e) => e.ref).filter(Boolean));
    for (const d of officialDates()) {
      if (!relevance(d, { kid, careers, ib, yearNow: year, today }).suggest || onPlan.has(d.ref)) continue;
      out.push({ id: d.ref, date: d.date, title: d.title, k: d.kind === "apply" ? "deadline" : d.kind === "exam" ? "exam" : d.kind === "test" ? "test" : "deadline", note: d.note, src: d.src, url: d.url, off: d });
    }
    // Application deadlines every student on this route meets in Year 13 (dates the same each year)
    if (year && year <= 13) {
      const sy = Number(today.slice(0, 4)) - (Number(today.slice(5, 7)) < 9 ? 1 : 0), y13 = sy + (13 - year);
      const entry = entryYear(year, today);
      if (rk !== "us") {
        const goal = `${t.dream?.uni ?? ""} ${t.dream?.course ?? kid?.course ?? ""}`;
        out.push({ id: `fix:ucas-early:${y13}`, date: `${y13}-10-15`, k: "deadline", title: "UCAS closes: Oxford, Cambridge, medicine, dentistry, veterinary",
          note: `For ${entry} entry.${/oxford|cambridge|medic|dentist|veterin/i.test(goal) ? " This is your deadline." : ""} 18:00 UK time.`, src: "UCAS", href: "/tools/statement" });
        if (entry !== CYCLE) out.push({ id: `fix:ucas-main:${y13}`, date: `${y13 + 1}-01-14`, k: "deadline", title: "UCAS main deadline (around mid-January)", note: `For ${entry} entry. UCAS confirms the exact date each year: usually the second or third Wednesday of January, 18:00 UK time.`, src: "UCAS" });
      }
      if (rk === "us" || kid?.countries?.includes("us")) {
        out.push({ id: `fix:ed:${y13}`, date: `${y13}-11-01`, k: "deadline", title: "Early Decision and Early Action deadlines start", note: "Many colleges close on 1 November, some on 15 November. Check each college's own date and time zone.", src: "Each college", href: "/tools/applications" });
        out.push({ id: `fix:rd:${y13 + 1}`, date: `${y13 + 1}-01-01`, k: "deadline", title: "Regular Decision deadlines start", note: "Many colleges close between 1 and 15 January. Check each college's own date.", src: "Each college", href: "/tools/applications" });
        out.push({ id: `fix:may1:${y13 + 1}`, date: `${y13 + 1}-05-01`, k: "deadline", title: "Decision day: accept one US offer", note: "Most US colleges ask you to accept by 1 May.", src: "Each college" });
      }
    }
    for (const e of t.timeline?.events ?? []) {
      if (e.kind === "school") continue;
      const date = `${e.y}-${pad(e.m + 1)}-${pad(e.day ?? 1)}`;
      out.push({ id: `tl:${e.id}`, date, title: e.title, k: "plan", note: e.note, month: !e.day, c: blockColor(t.timeline?.view, e), done: e.done, mine: true,
        ...(evLen(e) > 1 ? { note: `${MONTHS[e.m]}–${MONTHS[e.m + evLen(e) - 1]} ${e.y}${e.note ? `. ${e.note}` : ""}` } : {}) });
    }
    for (const x of t.tasks ?? []) out.push({ id: `task:${x.id}`, date: x.date, title: x.title, k: "task", note: x.time ? `At ${x.time}` : undefined, href: "/tools/my-week", done: x.done, mine: true });
    for (const a of t.acts ?? []) out.push({ id: `act:${a.id}`, date: `${a.start}-01`, title: a.title, k: "activity", month: true, note: `${a.start}${a.end !== a.start ? ` to ${a.end || "now"}` : ""}${a.what ? `. ${a.what}` : ""}`, href: "/tools/activity-log", mine: true });
    return out.sort((a, b) => a.date.localeCompare(b.date));
  }, [t, kid, year, rk, today]);

  // Activities running in a month, for the month strip
  const actsIn = (ym: string) => (t.acts ?? []).filter((a) => a.start <= ym && (a.end === "" ? ym <= today.slice(0, 7) : ym <= a.end));
  const shown = items.filter((x) => !hide.includes(x.k));
  const dayItems = (d: string) => shown.filter((x) => !x.month && x.date === d);
  const monthItems = (ym: string) => shown.filter((x) => x.month && x.k === "plan" && x.date.startsWith(ym));
  const selected = items.find((x) => x.id === sel.id);

  // Coming up, and busy weeks where deadlines, tests and exams fall close together
  const ahead = items.filter((x) => !x.month && !x.done && x.date >= today && (x.k !== "activity"));
  const soon = (from: number, to: number) => ahead.filter((x) => { const n = daysBetween(today, x.date); return n >= from && n <= to; });
  const big = ahead.filter((x) => x.k === "deadline" || x.k === "test" || x.k === "exam").filter((x) => daysBetween(today, x.date) <= 180);
  const clashes = big.flatMap((x, i) => { const near = big.slice(i + 1).filter((y) => daysBetween(x.date, y.date) <= 6); return near.length ? [[x, ...near]] : []; }).slice(0, 2);
  const nextBig = big[0];

  // Ideas for this time of year
  const cm = Number(cursor.slice(5, 7));
  const ym = cursor.slice(0, 7);
  const ctry = kid?.countries ?? [];
  const tips: { t: string; d: string; href: string; add?: { title: string; m: number; y: number; kind: "activity" | "reading" | "other"; len?: number } }[] = [];
  const cy = Number(cursor.slice(0, 4));
  if ([11, 12, 1, 2, 3].includes(cm)) {
    const c = (camps as { n: string; k: string; st?: string }[]).filter((x) => !ctry.length || ctry.includes(x.k)).slice(0, 2).map((x) => x.n).join(", ");
    tips.push({ t: "Apply for a summer programme", d: `Most open between November and March and fill up early${c ? `, e.g. ${c}` : ""}.`, href: "/explore#camps", add: { title: "Summer programme applications", m: cm - 1, y: cy, kind: "activity" } });
  }
  if ([6, 7, 8].includes(cm)) tips.push({ t: "Use the summer for your subject", d: "A project, a course or a book about your subject. Log it: it feeds your statement.", href: "/tools/activity-log", add: { title: "Summer project", m: 6, y: cy, kind: "activity", len: 2 } });
  if ([4, 5, 9, 10].includes(cm)) {
    const comp = (competitions as { n: string; w?: string }[])[0];
    tips.push({ t: "Enter a competition", d: comp ? `${comp.n}: ${comp.w ?? "check the dates"}.` : "Essay, maths and science competitions run through the year.", href: "/explore#competitions" });
  }
  const exam = ahead.find((x) => x.k === "exam" && daysBetween(today, x.date) <= 90);
  if (exam) tips.push({ t: "Plan your revision", d: `${exam.title} is ${inDays(daysBetween(today, exam.date))}.`, href: "/tools/revision" });
  const lastAct = (t.acts ?? []).map((a) => a.end || today.slice(0, 7)).sort().pop();
  if (!lastAct || lastAct < addDays(today, -60).slice(0, 7)) tips.push({ t: "Log what you did lately", d: "A book, a course, a club: it only takes a minute and you'll need it when you apply.", href: "/tools/activity-log" });
  tips.push({ t: "Read for your subject", d: "One book a term adds up to something to talk about.", href: "/reading" });

  const addToPlan = (x: It) => {
    if (!x.off && !x.id.startsWith("fix:")) return;
    const b = x.off ? toBlock(x.off) : { ...toBlock({ ref: x.id, date: x.date, title: x.title, kind: "apply", note: x.note ?? "", src: x.src ?? "", tags: [], cycle: false }) };
    const tl = withBlocks(t.timeline, [b], { kid, today }).timeline;
    setTool("timeline", tl);
    const e = tl.events.find((e) => e.ref === b.ref);
    if (e) setSel({ day: x.date, id: `tl:${e.id}` });
  };
  const addTip = (a: NonNullable<(typeof tips)[number]["add"]>) => {
    setTool("timeline", withBlocks(t.timeline, [{ id: `tip-${a.y}-${a.m}-${a.title}`, y: a.y, m: Math.max(0, a.m), title: a.title, kind: a.kind, ...(a.len ? { len: a.len } : {}) }], { kid, today }).timeline);
  };
  const onTimeline = (title: string, y: number) => (t.timeline?.events ?? []).some((e) => e.title === title && e.y === y);
  const ics = (x: It) => downloadIcs([{ uid: x.id.replace(/[^\w-]/g, "-"), date: x.date, title: x.title, desc: `${x.note ?? ""}${x.src ? ` Source: ${x.src}.` : ""}` }], x.title, "interpass-date.ics");

  // Grid
  const weekStart = monday(cursor);
  const first = `${ym}-01`, gridStart = monday(first);
  const lastDay = new Date(Date.UTC(cy, cm, 0)).getUTCDate();
  const rows = Math.ceil((daysBetween(gridStart, first) + lastDay) / 7);
  const days = mode === "week" ? Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)) : Array.from({ length: rows * 7 }, (_, i) => addDays(gridStart, i));
  const move = (n: number) => { if (mode === "week") setCursor(addDays(cursor, 7 * n)); else { const d = new Date(Date.UTC(cy, cm - 1 + n, 1)); setCursor(iso(d)); } setSel({}); };
  const title = mode === "week"
    ? `${shortDay(days[0])} – ${shortDay(days[6])} ${days[6].slice(0, 4)}`
    : at(first).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

  const chip = (x: It, full = false) => (
    <button key={x.id} className={`tcchip k-${x.k}${x.done ? " done" : ""}${sel.id === x.id ? " on" : ""}`} style={{ "--c": x.c ?? LOOK[x.k].c } as React.CSSProperties}
      onClick={(e) => { e.stopPropagation(); setSel({ day: x.date, id: x.id }); }} title={x.title}>
      {full && <small>{LOOK[x.k].name}</small>}<span>{x.title}</span>
    </button>
  );

  const Detail = ({ x }: { x: It }) => {
    const n = daysBetween(today, x.date);
    const planned = x.off ? (t.timeline?.events ?? []).some((e) => e.ref === x.off!.ref) : (t.timeline?.events ?? []).some((e) => e.ref === x.id);
    return (
      <div className="tcdetail" style={{ "--c": x.c ?? LOOK[x.k].c } as React.CSSProperties}>
        <small>{LOOK[x.k].name}{x.mine ? " · yours" : ""}</small>
        <b>{x.title}</b>
        <span>{x.month ? at(x.date).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }) : longDay(x.date)}{!x.month && ` · ${inDays(n)}`}</span>
        {x.k === "deadline" && /UCAS/.test(x.title) && n >= 0 && <span className="tcthai">Closes 18:00 UK time = {ukSixPmInThai(x.date)}</span>}
        {x.note && <p>{x.note}</p>}
        {x.src && <p className="note">Source: {x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer">{x.src}</a> : x.src}</p>}
        <div className="row">
          {!x.month && n >= 0 && <button className="mini" onClick={() => ics(x)}>Remind me (calendar)</button>}
          {!x.mine && !planned && (x.off || x.id.startsWith("fix:")) && <button className="mini" onClick={() => addToPlan(x)}>Add to my plan</button>}
          {planned && !x.mine && <span className="note">✓ On your plan</span>}
          {x.href && <Link className="mini" href={x.href}>Open the tool →</Link>}
        </div>
      </div>
    );
  };

  const step = here >= 0 ? route.steps[here] : undefined;
  return (
    <div className="tc">
      {/* Where the student is now */}
      <header className="tclevel">
        <div>
          <small>{step ? `Step ${here + 1} of ${route.steps.length} · ${route.name}` : route.name}</small>
          <h2>{step ? step.title : "Your plan to university"}</h2>
        </div>
        <ol className="tcsteps" aria-label="Steps">
          {route.steps.map((s, i) => <li key={s.id} className={i < here ? "past" : i === here ? "now" : ""} title={`${s.when}: ${s.title}`}><span className="sr">{s.title}</span></li>)}
        </ol>
        {nextBig && (
          <button className="tcnext" onClick={() => { setCursor(nextBig.date); setSel({ day: nextBig.date, id: nextBig.id }); }}>
            <small>Next deadline</small><b>{nextBig.title}</b><span>{shortDay(nextBig.date)} · <em>{inDays(daysBetween(today, nextBig.date))}</em></span>
          </button>
        )}
      </header>

      {/* Next three weeks at a glance */}
      <div className="tcstrip" role="list" aria-label="Next three weeks">
        {Array.from({ length: 21 }, (_, i) => addDays(today, i)).map((d) => {
          const xs = items.filter((x) => !x.month && x.date === d);
          return (
            <button key={d} role="listitem" className={`${d === today ? "now" : ""}${sel.day === d ? " on" : ""}${xs.length ? " has" : ""}`} onClick={() => { setCursor(d); setSel({ day: d }); }} aria-label={`${longDay(d)}: ${xs.length} item${xs.length === 1 ? "" : "s"}`}>
              <small>{DAYS[(at(d).getUTCDay() + 6) % 7].slice(0, 2)}</small><b>{Number(d.slice(8))}</b>
              <i aria-hidden="true">{xs.slice(0, 3).map((x) => <em key={x.id} style={{ background: x.c ?? LOOK[x.k].c }} />)}</i>
            </button>
          );
        })}
      </div>

      <div className="tcbar">
        <div className="row tcnav">
          <button className="ghost" onClick={() => move(-1)} aria-label={`Previous ${mode}`}>‹</button>
          <b aria-live="polite">{title}</b>
          <button className="ghost" onClick={() => move(1)} aria-label={`Next ${mode}`}>›</button>
          <button className="mini" onClick={() => { setCursor(today); setSel({ day: today }); }}>Today</button>
        </div>
        <div className="seg" role="group" aria-label="View">
          <button aria-pressed={mode === "week"} onClick={() => pick("week")}>Week</button>
          <button aria-pressed={mode === "month"} onClick={() => pick("month")}>Month</button>
          <button aria-pressed={false} onClick={onPlan}>Year plan</button>
        </div>
      </div>
      <ul className="tclegend" aria-label="Show or hide">
        {(Object.keys(LOOK) as K[]).map((k) => (
          <li key={k}><button aria-pressed={!hide.includes(k)} style={{ "--c": LOOK[k].c } as React.CSSProperties} onClick={() => setHide(hide.includes(k) ? hide.filter((x) => x !== k) : [...hide, k])}><i aria-hidden="true" />{LOOK[k].name}</button></li>
        ))}
      </ul>

      <div className="tcmain">
        <div className="tccal">
          {mode === "month" && (monthItems(ym).length > 0 || (!hide.includes("activity") && actsIn(ym).length > 0)) && (
            <div className="tcmonth">
              <span>All month</span>
              {monthItems(ym).map((x) => chip(x))}
              {!hide.includes("activity") && actsIn(ym).map((a) => chip(items.find((x) => x.id === `act:${a.id}`)!))}
            </div>
          )}
          <div className={`tcgrid tc-${mode}`}>
            {DAYS.map((d) => <span key={d} className="tcdow" aria-hidden="true">{d}</span>)}
            {days.map((d) => {
              const xs = dayItems(d), out = mode === "month" && !d.startsWith(ym), max = mode === "week" ? 8 : 3;
              return (
                <div key={d} className={`tcday${out ? " out" : ""}${d === today ? " now" : ""}${sel.day === d ? " on" : ""}${d < today ? " past" : ""}`}
                  onClick={() => setSel({ day: d })} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter") setSel({ day: d }); }}
                  aria-label={`${longDay(d)}${xs.length ? `: ${xs.map((x) => x.title).join(", ")}` : ""}`}>
                  <span className="tcnum">{mode === "week" && <small>{DAYS[(at(d).getUTCDay() + 6) % 7]}</small>}{Number(d.slice(8))}</span>
                  <div className="tcitems">{xs.slice(0, max).map((x) => chip(x, mode === "week"))}{xs.length > max && <span className="tcmore">+{xs.length - max} more</span>}</div>
                  {xs.length > 0 && <i className="tcdots" aria-hidden="true">{xs.slice(0, 4).map((x) => <em key={x.id} style={{ background: x.c ?? LOOK[x.k].c }} />)}</i>}
                </div>
              );
            })}
          </div>
        </div>

        <aside className="tcside">
          {selected ? <Detail x={selected} /> : sel.day && (
            <div className="tcdayp">
              <b>{longDay(sel.day)}</b>
              {dayItems(sel.day).length ? dayItems(sel.day).map((x) => chip(x, true)) : <span className="note">Nothing on this day.</span>}
              <Link className="mini" href="/tools/my-week">Add a to-do in My week →</Link>
            </div>
          )}

          <section>
            <h3>Coming up</h3>
            {[["Today", 0, 0], ["This week", 1, 7], ["Next 30 days", 8, 30]].map(([l, a, b]) => {
              const xs = soon(a as number, b as number);
              return xs.length ? (
                <div key={l as string} className="tcup"><small>{l}</small>
                  {xs.slice(0, 4).map((x) => (
                    <button key={x.id} className="tcupi" style={{ "--c": x.c ?? LOOK[x.k].c } as React.CSSProperties} onClick={() => { setCursor(x.date); setSel({ day: x.date, id: x.id }); }}>
                      <span>{x.title}</span><em>{shortDay(x.date)}</em>
                    </button>
                  ))}
                </div>
              ) : null;
            })}
            {!soon(0, 30).length && <p className="note">Nothing in the next 30 days.</p>}
          </section>

          {clashes.length > 0 && (
            <section className="tcwarn">
              <h3>Busy weeks ahead</h3>
              {clashes.map((g) => <p key={g[0].id}><b>{shortDay(g[0].date)} – {shortDay(g[g.length - 1].date)}:</b> {g.map((x) => x.title).join(" · ")}. Plan time for both well before.</p>)}
            </section>
          )}

          <section>
            <h3>Ideas for {at(first).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" })}</h3>
            <ul className="tctips">
              {tips.slice(0, 4).map((x) => (
                <li key={x.t}>
                  <Link href={x.href}><b>{x.t}</b></Link>
                  <span>{x.d}</span>
                  {x.add && (onTimeline(x.add.title, x.add.y) ? <span className="note">✓ On your plan</span> : <button className="mini" onClick={() => addTip(x.add!)}>Add to my plan</button>)}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
      <p className="note">Official dates are picked for your route{year ? `, Year ${year}` : ""} and courses from your profile. Dates marked “Each college” vary: always check the university’s own page.</p>
    </div>
  );
}
