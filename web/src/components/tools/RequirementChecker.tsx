"use client";
// Course requirement checker: the student's predicted grades against the published offer for top UK courses.
import Link from "next/link";
import { useMemo, useState } from "react";
import data from "../../../../data/course-requirements.json";
import tests from "../../../../data/admissions-tests.json";
import { activeProfile, saveProfile, useUserState } from "@/lib/store";
import { checkAL, checkHL } from "./GradeCheck";

interface Need { s: string[]; g: string | number; n?: number; ifTaken?: boolean; ifOffered?: boolean }
interface Course {
  id: string; uni: string; course: string; area: string; url: string; test?: string; testNote?: string; en?: { o?: number; e?: number; label?: string; note?: string }; interview?: string; colleges?: boolean;
  al: { offer: string; top?: string; need: Need[]; text: string; alt?: { offer: string; need: Need[] } }; // alt = the offer with four A-levels
  ib: { total: number; top?: number; label?: string; hl: string; need: Need[]; text: string }; // total 0 = no IB offer listed; top = the top of an offer range
}
const COURSES = data.courses as Course[];
const EN_SRC = Object.fromEntries(data.enSrc.map((x) => [x.uni, x.url]));
const UNIS = [...new Set(COURSES.map((c) => c.uni))];
const AREAS: [string, string][] = [["eng", "Engineering"], ["cs", "Computer science"], ["maths", "Maths"], ["sci", "Sciences"], ["med", "Medicine"], ["econ", "Economics and PPE"], ["law", "Law"]];
const SUBJ = ["Maths", "Further Maths", "Physics", "Chemistry", "Biology", "Economics", "Computer Science", "English", "History", "Geography", "Psychology", "Business", "Politics", "Chinese", "Other language", "Art", "Other"];
const GR = ["A*", "A", "B", "C", "D", "E"];
const rank = (g: string) => (g === "A*" ? 6 : g ? 6 - GR.indexOf(g) : 0);
const TEST = Object.fromEntries(tests.tests.map((t) => [t.id, t.name]));
const areaOf = (course: string) => (/engineer/i.test(course) ? "eng" : /comput|software|\bai\b/i.test(course) ? "cs" : /medic|dent|vet/i.test(course) ? "med" : /law/i.test(course) ? "law" : /econ|ppe|politic|business|finance/i.test(course) ? "econ" : /math/i.test(course) ? "maths" : /physic|chem|bio|natural/i.test(course) ? "sci" : "");

type Mine = { mode: "al" | "ib"; al: { s: string; g: string }[]; ib: { total: number; hl: { s: string; g: number }[] } };
type Line = { t: string; ok: boolean | null };

/** Each requirement as a line with ✓ (met), ✗ (not met) or ? (can't tell yet). */
type Ielts = { o: number; b: number } | undefined;
/** Adds the IELTS line: a score below the course's needs makes the course "close" at best (a test can be retaken). */
function check(c: Course, m: Mine, ie: Ielts): ReturnType<typeof check1> {
  const r = checkGrades(c, m);
  if (!c.en?.o || !ie || r.status === "todo") return r;
  const ok = ie.o >= c.en.o && ie.b >= (c.en.e ?? 0);
  const lines = [...r.lines, { t: `IELTS ${c.en.o} (${c.en.e} in each skill): you have ${ie.o} (lowest ${ie.b})`, ok }];
  return { ...r, lines, status: ok || r.status === "no" ? r.status : "close" };
}
function checkGrades(c: Course, m: Mine): ReturnType<typeof check1> {
  // with four A-levels some courses accept another offer: use whichever the student meets, or the closer one
  if (m.mode === "al" && c.al.alt && m.al.filter((x) => x.s && x.g).length >= 4) {
    const a = check1(c, m), b = check1({ ...c, al: { ...c.al, ...c.al.alt } }, m), o = { ok: 0, close: 1, no: 2, todo: 3 };
    return o[b.status] < o[a.status] ? b : a;
  }
  return check1(c, m);
}
function check1(c: Course, m: Mine): { lines: Line[]; status: "ok" | "close" | "no" | "todo"; short: number; missing: boolean; low?: boolean } {
  const lines: Line[] = [];
  let short = 0, missing = false, low = false; // low = meets a range's lower end but not its top
  if (m.mode === "ib" && !c.ib.total) return { lines: [{ t: "IB offer: see the course page", ok: null }], status: "todo", short, missing };
  if (m.mode === "al") {
    const xs = m.al.filter((x) => x.s && x.g);
    if (!xs.length) return { lines, status: "todo", short, missing };
    const r = checkAL(xs.map((x) => x.g), c.al.offer);
    short = r.rows.reduce((n, x) => n + Math.max(0, rank(x.need) - rank(x.have)), 0);
    if (c.al.top) low = !checkAL(xs.map((x) => x.g), c.al.top).ok;
    lines.push({ t: `Grades ${c.al.top ? `${c.al.top} to ${c.al.offer}` : c.al.offer}: you're predicted ${[...xs].sort((a, b) => rank(b.g) - rank(a.g)).map((x) => x.g).join("")}`, ok: r.ok });
    for (const nd of c.al.need) {
      const g = String(nd.g), n = nd.n ?? 1;
      const have = xs.filter((x) => nd.s.includes(x.s));
      if ((nd.ifTaken || nd.ifOffered) && !have.length) { lines.push({ t: `${nd.s.join(" or ")}${g !== "E" ? ` at ${g}` : ""} ${nd.ifTaken ? "if you take it" : "if your school offers it"}`, ok: null }); continue; }
      const good = have.filter((x) => rank(x.g) >= rank(g)).length;
      if (have.length < n) missing = true;
      else if (good < n) short = Math.max(short, [...have].sort((a, b) => rank(b.g) - rank(a.g)).slice(0, n).reduce((k, x) => k + Math.max(0, rank(g) - rank(x.g)), 0));
      const what = n > 1 ? `${n} of ${nd.s.join(", ")}` : nd.s.join(" or ");
      lines.push({ t: g === "E" ? `Take ${what}` : `${what} at ${g}${n > 1 ? " or above" : ""}`, ok: good >= n });
    }
  } else {
    const hl = m.ib.hl.filter((x) => x.s && x.g);
    if (!m.ib.total && !hl.length) return { lines, status: "todo", short, missing };
    const okT = m.ib.total >= c.ib.total;
    short = Math.max(0, c.ib.total - m.ib.total);
    if (c.ib.top) low = m.ib.total < c.ib.top;
    lines.push({ t: `${c.ib.top ? `${c.ib.top} to ${c.ib.total}` : c.ib.label ?? c.ib.total} points: you're predicted ${m.ib.total || "?"}`, ok: m.ib.total ? okT : null });
    if (c.ib.hl) { const h = checkHL(hl.map((x) => x.g), c.ib.hl); lines.push({ t: `HL ${c.ib.hl}: you have ${[...hl].sort((a, b) => b.g - a.g).map((x) => x.g).join("") || "?"}`, ok: hl.length ? h.ok : null }); }
    for (const nd of c.ib.need) {
      const g = Number(nd.g), n = nd.n ?? 1;
      const good = hl.filter((x) => nd.s.includes(x.s) && x.g >= g).length;
      if (hl.length && hl.filter((x) => nd.s.includes(x.s)).length < n) missing = true;
      lines.push({ t: `HL ${n > 1 ? `${n} of ` : ""}${nd.s.join(" or ")}${g > 1 ? ` at ${g}` : ""}`, ok: hl.length ? good >= n : null });
    }
  }
  const bad = lines.filter((l) => l.ok === false);
  const status = !bad.length ? "ok" : !missing && short <= 2 ? "close" : "no";
  return { lines, status, short, missing, low };
}

export function RequirementChecker() {
  const { state, setTool } = useUserState();
  const kid = activeProfile(state);
  const t = state.tools;
  const g = t.grade;
  // start from the profile's subjects and the grades already in the Grade checker
  const start: Mine = {
    mode: /IB/.test(kid?.curriculum ?? "") || g?.mode === "ib" ? "ib" : "al",
    al: Array.from({ length: 4 }, (_, i) => ({ s: SUBJ.includes(kid?.subjects?.[i] ?? "") ? kid!.subjects[i] : "", g: g?.al?.[i] ?? "" })),
    ib: { total: g ? g.hl.reduce((a, b) => a + b, 0) + g.sl.reduce((a, b) => a + b, 0) + g.core : 0, hl: Array.from({ length: 3 }, (_, i) => ({ s: SUBJ.includes(kid?.subjects?.[i] ?? "") ? kid!.subjects[i] : "", g: g?.hl?.[i] ?? 0 })) },
  };
  const m: Mine = t.req ?? start;
  const save = (p: Partial<Mine>) => setTool("req", { ...m, ...p });
  const [uni, setUni] = useState<string>("");
  const [pickArea, setArea] = useState<string | null>(null); // null = follow the goal or profile course (they load after the first render)
  const area = pickArea ?? areaOf(t.dream?.course || kid?.course || "");
  const [open, setOpen] = useState<string | null>(null);
  const ie = kid?.ielts;
  const rows = useMemo(() => COURSES.filter((c) => (!uni || c.uni === uni) && (!area || c.area === area)).map((c) => ({ c, r: check(c, m, ie) })), [uni, area, m, ie]);
  const order = { ok: 0, close: 1, no: 2, todo: 3 };
  const goal = (c: Course) => setTool("dream", { ...(t.dream ?? { why: "", sky: 0, ticks: [] }), uni: c.uni, course: c.course });
  const isGoal = (c: Course) => t.dream?.uni === c.uni && t.dream?.course === c.course;

  return (
    <div className="req">
      <section className="panel reqmine">
        <div className="reqhead">
          <h2>Your predicted grades</h2>
          <div className="seg" role="group" aria-label="Qualification">
            <button aria-pressed={m.mode === "al"} onClick={() => save({ mode: "al" })}>A-Level</button>
            <button aria-pressed={m.mode === "ib"} onClick={() => save({ mode: "ib" })}>IB Diploma</button>
          </div>
        </div>
        {m.mode === "al" ? (
          <div className="reqgrid">
            {m.al.map((x, i) => (
              <div key={i} className="reqsub">
                <label>Subject {i + 1}{i === 3 ? " (optional)" : ""}
                  <select value={x.s} onChange={(e) => save({ al: m.al.map((y, k) => (k === i ? { ...y, s: e.target.value } : y)) })}><option value="">–</option>{SUBJ.map((s) => <option key={s}>{s}</option>)}</select>
                </label>
                <label>Grade<select value={x.g} onChange={(e) => save({ al: m.al.map((y, k) => (k === i ? { ...y, g: e.target.value } : y)) })}><option value="">–</option>{GR.map((s) => <option key={s}>{s}</option>)}</select></label>
              </div>
            ))}
          </div>
        ) : (
          <div className="reqgrid">
            {m.ib.hl.map((x, i) => (
              <div key={i} className="reqsub">
                <label>HL subject {i + 1}<select value={x.s} onChange={(e) => save({ ib: { ...m.ib, hl: m.ib.hl.map((y, k) => (k === i ? { ...y, s: e.target.value } : y)) } })}><option value="">–</option>{SUBJ.map((s) => <option key={s}>{s}</option>)}</select></label>
                <label>Grade<select value={x.g || ""} onChange={(e) => save({ ib: { ...m.ib, hl: m.ib.hl.map((y, k) => (k === i ? { ...y, g: Number(e.target.value) } : y)) } })}><option value="">–</option>{[7, 6, 5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</select></label>
              </div>
            ))}
            <div className="reqsub"><label>Total points (with core)<input type="number" min={0} max={45} value={m.ib.total || ""} onChange={(e) => save({ ib: { ...m.ib, total: Math.max(0, Math.min(45, Number(e.target.value) || 0)) } })} placeholder="e.g. 40" /></label></div>
          </div>
        )}
        <div className="reqie">
          <b>IELTS Academic</b>
          {kid ? <>
            <label>Overall<input type="number" step={0.5} min={0} max={9} value={kid.ielts?.o ?? ""} placeholder="e.g. 7.0" onChange={(e) => saveProfile({ ...kid, ielts: e.target.value === "" ? undefined : { o: +e.target.value, b: kid.ielts?.b ?? +e.target.value } })} /></label>
            <label>Lowest skill<input type="number" step={0.5} min={0} max={9} value={kid.ielts?.b ?? ""} disabled={!kid.ielts} onChange={(e) => kid.ielts && saveProfile({ ...kid, ielts: { ...kid.ielts, b: +e.target.value } })} /></label>
            <span className="note">{kid.ielts ? "Saved to the profile." : "Leave empty if you haven't taken it yet."}</span>
          </> : <span className="note"><Link href="/profile">Add a profile</Link> to check IELTS too.</span>}
        </div>
        <p className="note" style={{ margin: 0 }}>Use the grades your school predicts. Saved on this device{kid ? ` for ${kid.name}` : ""}. For US colleges there are no grade offers: see each college’s testing policy and the <Link href="/tools/applications">Applications tracker</Link>.</p>
      </section>

      <div className="reqfilters">
        <div className="row" role="group" aria-label="University" style={{ gap: 6 }}>
          <button className="chip" aria-pressed={!uni} onClick={() => setUni("")}>All universities</button>
          {UNIS.map((u) => <button key={u} className="chip" aria-pressed={uni === u} onClick={() => setUni(uni === u ? "" : u)}>{u}</button>)}
        </div>
        <div className="row" role="group" aria-label="Subject area" style={{ gap: 6 }}>
          <button className="chip" aria-pressed={!area} onClick={() => setArea("")}>All subjects</button>
          {AREAS.map(([k, n]) => <button key={k} className="chip" aria-pressed={area === k} onClick={() => setArea(area === k ? "" : k)}>{n}</button>)}
        </div>
      </div>

      {rows.length === 0 ? <p className="empty">No courses here yet. Try another subject or university.</p> : (
        <ul className="reqlist">
          {[...rows].sort((a, b) => order[a.r.status] - order[b.r.status]).map(({ c, r }) => (
            <li key={c.id} className={`reqc s-${r.status}`}>
              <div className="reqtop">
                <div><small>{c.uni}</small><h3>{c.course}</h3></div>
                <span className="reqbadge">{r.status === "ok" ? (r.low ? "✓ In the offer range" : "✓ Meets the offer") : r.status === "close" ? (!r.short && r.lines.some((l) => l.ok === false && l.t.startsWith("IELTS")) ? "Close: IELTS below" : m.mode === "al" ? `Close: ${r.short} grade${r.short === 1 ? "" : "s"} short` : r.lines.filter((l) => l.ok === false).length > 1 || !r.short ? "Close" : `Close: ${r.short} point${r.short === 1 ? "" : "s"} short`) : r.status === "no" ? "Not yet" : m.mode === "ib" && !c.ib.total ? "Check the page" : "Add your grades"}</span>
              </div>
              <p className="reqoffer">{m.mode === "al" ? c.al.text : c.ib.text}</p>
              {r.lines.length > 0 && <ul className="reqlines">{r.lines.map((l) => <li key={l.t} className={l.ok === true ? "y" : l.ok === false ? "n" : "q"}><span aria-hidden="true">{l.ok === true ? "✓" : l.ok === false ? "✗" : "?"}</span>{l.t}</li>)}</ul>}
              <div className="reqmeta">
                {c.test && <span><b>Test:</b> <Link href="/tools/admissions-tests">{TEST[c.test] ?? c.test.toUpperCase()}</Link>{c.testNote ? `. ${c.testNote}` : ""}</span>}
                {r.low && <span>Your grades are in the range; offers near the top of it are more common for competitive applicants.</span>}
                {c.en && <span><b>English:</b> {c.en.o ? `IELTS ${c.en.o} overall, ${c.en.e} in each skill` : ""}{c.en.label ? `${c.en.o ? " · " : ""}${c.en.label}` : ""}{c.en.note ? `${c.en.o || c.en.label ? ". " : ""}${c.en.note}` : ""} <a href={EN_SRC[c.uni]} target="_blank" rel="noopener noreferrer">source ↗</a></span>}
                {c.interview && <span><b>Interview:</b> {c.interview}</span>}
                {c.colleges && <span>Colleges can ask for more than this minimum.</span>}
              </div>
              <div className="row">
                {isGoal(c) ? <span className="note">★ Your goal</span> : <button className="mini" onClick={() => goal(c)}>Set as my goal</button>}
                <a className="mini" href={c.url} target="_blank" rel="noopener noreferrer">Course page ↗</a>
                {r.status === "close" || r.status === "no" ? <button className="mini" aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? null : c.id)}>What can I do?</button> : null}
              </div>
              {open === c.id && (
                <ul className="reqhelp">
                  <li>Talk to your teachers early: predicted grades are set from your work this year.</li>
                  <li>Plan revision for the subjects that are short. <Link href="/tools/revision">Revision planner →</Link></li>
                  <li>Keep this course and add a choice with a lower offer: UCAS gives you five.</li>
                  {r.lines.some((l) => l.ok === false && l.t.startsWith("IELTS")) && <li>Your IELTS is below what this course asks for. You can retake it; book early so the result arrives before the offer deadline (usually by the summer).</li>}
                  {r.missing && <li>A required subject is missing. Ask your school whether you can still change, or look at related courses that don’t need it.</li>}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="note">{data.note} Checked {new Date(data.checked).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} for {data.entry}. IELTS scores are for IELTS Academic, taken in one sitting and usually within two years of the course start; most universities also accept other tests and some school qualifications.</p>
    </div>
  );
}
