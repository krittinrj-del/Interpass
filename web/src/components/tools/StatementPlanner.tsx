"use client";
import Link from "next/link";
import { useState } from "react";
import { activeProfile, useUserState, type Activity } from "@/lib/store";

// UCAS personal statement from 2026 entry: three questions, 4,000 characters in all (spaces count), at least 350 per answer.
export const UCAS_QS = [
  {
    q: "Why do you want to study this course or subject?",
    tips: ["Start with the subject, not with a quote or your life story", "Name the ideas, problems or questions that pull you in", "Show it lasts: what did you do next after something caught your interest?"],
    from: (a: Activity) => !!a.sup,
  },
  {
    q: "How have your qualifications and studies helped you to prepare for this course or subject?",
    tips: ["Pick a few school subjects and say what each gave you for this course", "Include projects, the EPQ or Extended Essay, and independent study", "Skills count when you show them in use, e.g. a method you applied"],
    from: (a: Activity) => !!a.sup && ["reading", "course", "project", "competition"].includes(a.kind),
  },
  {
    q: "What else have you done to prepare outside of education, and why are these experiences useful?",
    tips: ["Work experience, volunteering, jobs, responsibilities at home, clubs", "For each one, say what you learned and why it matters for this course", "Two or three examples with reflection beat a long list"],
    from: (a: Activity) => !a.sup,
  },
];
const MIN = 350, MAX = 4000;
// Common App first-year essay prompts, 2026–2027 (unchanged from 2025–2026). One essay, 250–650 words.
export const CA_PROMPTS = [
  "Some students have a background, identity, interest, or talent that is so meaningful they believe their application would be incomplete without it. If this sounds like you, then please share your story.",
  "The lessons we take from obstacles we encounter can be fundamental to later success. Recount a time when you faced a challenge, setback, or failure. How did it affect you, and what did you learn from the experience?",
  "Reflect on a time when you questioned or challenged a belief or idea. What prompted your thinking? What was the outcome?",
  "Reflect on something that someone has done for you that has made you happy or thankful in a surprising way. How has this gratitude affected or motivated you?",
  "Discuss an accomplishment, event, or realization that sparked a period of personal growth and a new understanding of yourself or others.",
  "Describe a topic, idea, or concept you find so engaging that it makes you lose all track of time. Why does it captivate you? What or who do you turn to when you want to learn more?",
  "Share an essay on any topic of your choice. It can be one you've already written, one that responds to a different prompt, or one of your own design.",
];
const WMIN = 250, WMAX = 650;
const CHECKS = [
  "Every answer is about the course, not about one university",
  "Each example says what I did and what I learned from it",
  "Nothing is exaggerated: I can talk about all of it at an interview",
  "It is my own writing. Others gave feedback, not sentences",
  "I read it aloud, and checked spelling and grammar",
];

export const chars = (s: string) => [...s].length;
export const words = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);

export function StatementPlanner() {
  const { state, setTool } = useUserState();
  const kid = activeProfile(state);
  const acts = state.tools.acts ?? [];
  const ps = state.tools.ps ?? { a: ["", "", ""] as [string, string, string] };
  const essay = state.tools.essay ?? { p: -1, text: "" };
  const [mode, setMode] = useState<"ucas" | "ca">(state.tools.ps?.a.some(Boolean) || !state.tools.essay?.text ? "ucas" : "ca");
  const [copied, setCopied] = useState("");
  const [showLog, setShowLog] = useState(-1);

  const setPs = (next: Partial<typeof ps>) => setTool("ps", { ...ps, ...next });
  const setAns = (i: number, v: string) => setPs({ a: ps.a.map((x, j) => (j === i ? v : x)) as [string, string, string] });
  const lens = ps.a.map(chars), total = lens.reduce((a, b) => a + b, 0);
  const short = lens.map((n) => n > 0 && n < MIN);
  const ready = lens.every((n) => n >= MIN) && total <= MAX;
  const noteFor = (a: Activity) => `• ${a.title}${a.learned ? `: ${a.learned}` : a.what ? `: ${a.what}` : ""}`;
  const insert = (i: number, a: Activity) => setAns(i, ps.a[i] ? `${ps.a[i].trimEnd()}\n${noteFor(a)}` : noteFor(a));
  const copy = async (key: string, text: string) => { try { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(() => setCopied(""), 1800); } catch {} };
  const checks = ps.check ?? [];
  const wc = words(essay.text);

  return (
    <div className="panel stmt">
      <div className="seg" role="group" aria-label="Which application">
        <button aria-pressed={mode === "ucas"} onClick={() => setMode("ucas")}>UCAS statement</button>
        <button aria-pressed={mode === "ca"} onClick={() => setMode("ca")}>Common App essay</button>
      </div>

      {mode === "ucas" ? (
        <>
          <div className="stmthead">
            <label>Course you’re applying for<input value={ps.course ?? kid?.course ?? ""} maxLength={80} onChange={(e) => setPs({ course: e.target.value })} placeholder="e.g. Engineering" /></label>
            <div className="stmttotal" aria-live="polite">
              <span><b className={total > MAX ? "no" : ""}>{total.toLocaleString("en-GB")}</b> / {MAX.toLocaleString("en-GB")} characters</span>
              <div className="stmtbar" aria-hidden="true">{lens.map((n, i) => <i key={i} className={`q${i}`} style={{ width: `${Math.min(100, (n / MAX) * 100)}%` }} />)}</div>
              <span className="note">{total > MAX ? `${total - MAX} over the limit` : ready ? "All three answers are long enough" : `Each answer needs at least ${MIN} characters`}</span>
            </div>
          </div>
          <p className="note" style={{ margin: 0 }}>UCAS asks three questions. Spaces count as characters. One statement goes to all your choices, so write about the subject, not one university. Your notes and drafts are saved on this device.</p>

          {UCAS_QS.map((x, i) => {
            const pool = acts.filter(x.from);
            return (
              <section className={`stmtq q${i}`} key={i}>
                <div className="stmtqh">
                  <span className="stmtn">{i + 1}</span>
                  <h3>{x.q}</h3>
                  <span className={`cnt${short[i] ? " over" : ""}`}>{lens[i]} {lens[i] < MIN ? `· ${MIN - lens[i]} to go` : "✓"}</span>
                </div>
                <ul className="stmttips">{x.tips.map((t) => <li key={t}>{t}</li>)}</ul>
                <textarea value={ps.a[i]} onChange={(e) => setAns(i, e.target.value)} aria-label={`Answer ${i + 1}: ${x.q}`}
                  placeholder={i === 0 ? "Start with notes. Turn them into sentences when you know what you want to say." : "Notes first, sentences later."} />
                <div className="row" style={{ gap: 4 }}>
                  <button className="mini" aria-expanded={showLog === i} onClick={() => setShowLog(showLog === i ? -1 : i)}>
                    {pool.length ? `Ideas from your Activity log (${pool.length})` : "Ideas from your Activity log"}
                  </button>
                </div>
                {showLog === i && (
                  <div className="stmtlog">
                    {pool.length === 0 ? (
                      <p className="note" style={{ margin: 0 }}>Nothing that fits yet. <Link href="/tools/activity-log">Log what you’ve done</Link> and it shows up here.</p>
                    ) : pool.map((a) => (
                      <div key={a.id} className="stmtlogi">
                        <span><b>{a.title}</b>{a.learned ? <span className="note"> · {a.learned}</span> : !a.what ? <span className="note"> · add “What you took from it” in the log</span> : null}</span>
                        <button className="mini" onClick={() => insert(i, a)}>Add as a note</button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}

          <section className="stmtcheck">
            <h3>Before you send it</h3>
            {CHECKS.map((c, i) => (
              <label key={c} className={`check${checks.includes(i) ? " done" : ""}`}>
                <input type="checkbox" checked={checks.includes(i)} onChange={() => setPs({ check: checks.includes(i) ? checks.filter((x) => x !== i) : [...checks, i] })} />
                <span>{c}</span>
              </label>
            ))}
          </section>
          <div className="row">
            <button className="ghost" onClick={() => copy("ucas", UCAS_QS.map((x, i) => `${x.q}\n\n${ps.a[i].trim()}`).join("\n\n"))}>{copied === "ucas" ? "Copied" : "Copy all three answers"}</button>
            <Link className="mini" href="/book" style={{ display: "inline-flex", alignItems: "center" }}>Ask a counsellor to review</Link>
          </div>
        </>
      ) : (
        <>
          <p className="note" style={{ margin: 0 }}>Choose one of the seven prompts and write {WMIN}–{WMAX} words. Most colleges also ask their own supplemental questions; check each one in the Common App.</p>
          <ol className="caprompts">
            {CA_PROMPTS.map((p, i) => (
              <li key={i}>
                <button aria-pressed={essay.p === i} onClick={() => setTool("essay", { ...essay, p: i })}><span className="stmtn">{i + 1}</span><span>{p}</span></button>
              </li>
            ))}
          </ol>
          {essay.p >= 0 && (
            <section className="stmtq q0">
              <div className="stmtqh">
                <span className="stmtn">{essay.p + 1}</span>
                <h3>Your essay</h3>
                <span className={`cnt${wc > WMAX || (wc > 0 && wc < WMIN) ? " over" : ""}`}>{wc} words {wc < WMIN ? `· ${WMIN - wc} to the minimum` : wc > WMAX ? `· ${wc - WMAX} over` : "✓"}</span>
              </div>
              <textarea className="tall" value={essay.text} onChange={(e) => setTool("essay", { ...essay, text: e.target.value })} aria-label="Your Common App essay"
                placeholder="Tell one story only you could tell, and what it shows about how you think." />
              {acts.some((a) => a.learned) && (
                <details className="stmtlog"><summary>Moments from your Activity log</summary>
                  {acts.filter((a) => a.learned).map((a) => <p key={a.id} style={{ margin: "6px 0" }}><b>{a.title}</b> <span className="note">· {a.learned}</span></p>)}
                </details>
              )}
              <div className="row">
                <button className="ghost" onClick={() => copy("ca", essay.text.trim())}>{copied === "ca" ? "Copied" : "Copy essay"}</button>
                <Link className="mini" href="/book" style={{ display: "inline-flex", alignItems: "center" }}>Ask a counsellor to review</Link>
              </div>
            </section>
          )}
        </>
      )}
      <p className="srcs" style={{ margin: 0 }}>
        Rules from <a href="https://www.ucas.com/undergraduate/applying-to-university/writing-your-personal-statement" target="_blank" rel="noopener noreferrer">UCAS</a> (2026 entry onwards) and the <a href="https://www.commonapp.org/blog/announcing-2026-2027-common-app-essay-prompts" target="_blank" rel="noopener noreferrer">Common App 2026–2027 prompts</a>, checked 22 Dec 2026.
      </p>
    </div>
  );
}
