"use client";
import Link from "next/link";
import { useState } from "react";
import { activeProfile, useToday, useUserState, type ActKind, type Activity } from "@/lib/store";
import { yearFromProfile } from "@/lib/timeline";

/** Kinds of activity. "sup" = usually super-curricular (about the subject you want to study). */
export const KINDS: { k: ActKind; name: string; hint: string; sup?: boolean }[] = [
  { k: "reading", name: "Reading", hint: "A book, article or podcast about your subject", sup: true },
  { k: "course", name: "Course or lecture", hint: "An online course, summer school or talk", sup: true },
  { k: "project", name: "Project", hint: "Something you built, researched or made", sup: true },
  { k: "competition", name: "Competition", hint: "An olympiad, essay prize or challenge", sup: true },
  { k: "work", name: "Work experience", hint: "A placement, shadowing or a job" },
  { k: "volunteer", name: "Volunteering", hint: "Helping in your school or community" },
  { k: "sport-arts", name: "Sport, music or art", hint: "Something you keep up and practise" },
  { k: "leadership", name: "Leadership", hint: "A role where others rely on you" },
  { k: "other", name: "Other", hint: "Anything else that matters to you" },
];
const kindName = (k: ActKind) => KINDS.find((x) => x.k === k)?.name ?? "Other";
// Common App's Activities section: up to 10 activities, with these character limits.
const CA = { max: 10, role: 50, org: 100, what: 150 };
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtM = (ym?: string) => (ym ? `${MON[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}` : "");
/** School year a month falls in (a year starts in September), as the calendar year it starts in. */
const schoolYear = (ym: string) => Number(ym.slice(0, 4)) - (Number(ym.slice(5, 7)) < 9 ? 1 : 0);

type Draft = Omit<Activity, "id">;
const blank = (today: string): Draft => ({ kind: "reading", title: "", org: "", role: "", start: today.slice(0, 7), end: today.slice(0, 7), what: "", learned: "", sup: true });

export function ActivityLog({ serverToday, books }: { serverToday: string; books: { id: string; title: string; author: string }[] }) {
  const today = useToday(serverToday);
  const { state, setTool } = useUserState();
  const acts = state.tools.acts ?? [];
  const kid = activeProfile(state);
  const year = yearFromProfile(kid?.year);
  const [view, setView] = useState<"all" | "ucas" | "ca">("all");
  const [filter, setFilter] = useState<ActKind | "">("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editing, setEditing] = useState("");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState("");

  const save = (list: Activity[]) => setTool("acts", list);
  const open = (a?: Activity) => { setErr(""); setEditing(a?.id ?? ""); setDraft(a ? { ...a } : blank(today)); };
  const submit = () => {
    if (!draft) return;
    if (!draft.title.trim()) return setErr("Give it a name, e.g. the book title or the competition.");
    if (draft.end && draft.end < draft.start) return setErr("The end month is before the start month.");
    const a: Activity = { ...draft, id: editing || Date.now().toString(36), title: draft.title.trim().slice(0, 100) };
    save(editing ? acts.map((x) => (x.id === editing ? a : x)) : [a, ...acts]);
    setDraft(null); setEditing("");
  };
  const remove = (a: Activity) => { if (confirm(`Delete “${a.title}”?`)) save(acts.filter((x) => x.id !== a.id)); };
  const star = (a: Activity) => save(acts.map((x) => (x.id === a.id ? { ...x, star: !x.star } : x)));

  // books marked "read" on the Reading list that are not logged yet
  const readIds = Object.entries(state.tools.reading ?? {}).filter(([, v]) => v === "read").map(([k]) => k);
  const toImport = books.filter((b) => readIds.includes(b.id) && !acts.some((a) => a.ref === `book:${b.id}`));
  const importBooks = () => save([...toImport.map((b, i): Activity => ({ id: Date.now().toString(36) + i, kind: "reading", title: `${b.title} (${b.author})`, start: today.slice(0, 7), end: today.slice(0, 7), what: "", sup: true, ref: `book:${b.id}` })), ...acts]);

  /** Grades 9–12 this activity ran in, from the profile's year group (US grade = UK year − 1). */
  const grades = (a: Activity) => {
    if (!year) return "";
    const nowSY = schoolYear(today.slice(0, 7)), gNow = year - 1;
    const g = (ym: string) => gNow - (nowSY - schoolYear(ym));
    const out: number[] = [];
    for (let x = g(a.start); x <= g(a.end || today.slice(0, 7)); x++) if (x >= 9 && x <= 12) out.push(x);
    return out.join(", ");
  };
  const sorted = [...acts].sort((a, b) => (b.end || "9999").localeCompare(a.end || "9999") || b.start.localeCompare(a.start));
  const shown = sorted.filter((a) => !filter || a.kind === filter);
  const caList = (acts.some((a) => a.star) ? sorted.filter((a) => a.star) : sorted.filter((a) => a.kind !== "reading")).slice(0, CA.max);
  const dates = (a: Activity) => `${fmtM(a.start)}${a.end === a.start ? "" : ` – ${a.end ? fmtM(a.end) : "now"}`}`;
  const asText = (a: Activity) => [
    `${a.title}${a.org ? ` · ${a.org}` : ""}${a.role ? ` · ${a.role}` : ""}`,
    `${kindName(a.kind)} · ${dates(a)}${a.hrs ? ` · ${a.hrs} hrs/week` : ""}${a.wks ? ` · ${a.wks} weeks/year` : ""}`,
    a.what, a.learned ? `What I took from it: ${a.learned}` : "",
  ].filter(Boolean).join("\n");
  const copy = async (key: string, text: string) => { try { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(() => setCopied(""), 1800); } catch { setCopied(""); } };

  const Card = ({ a, compact }: { a: Activity; compact?: boolean }) => (
    <article className="act">
      <div className="acthead">
        <span className={`actk k-${a.kind}`}>{kindName(a.kind)}</span>
        {a.sup && <span className="actsup">About my subject</span>}
        <span className="note actd">{dates(a)}</span>
      </div>
      <h3>{a.title}</h3>
      {(a.org || a.role) && <p className="note">{[a.role, a.org].filter(Boolean).join(" · ")}</p>}
      {a.what && <p>{a.what}</p>}
      {!compact && a.learned && <p className="actl"><b>What I took from it:</b> {a.learned}</p>}
      {!compact && (
        <div className="row actbtns">
          <button className="mini" aria-pressed={!!a.star} onClick={() => star(a)}>{a.star ? "★ In my top 10" : "☆ Add to top 10"}</button>
          <button className="mini" onClick={() => open(a)}>Edit</button>
          <button className="mini danger" onClick={() => remove(a)} aria-label={`Delete ${a.title}`}>Delete</button>
        </div>
      )}
    </article>
  );

  const field = (k: keyof Draft, v: string | number | boolean | undefined) => draft && setDraft({ ...draft, [k]: v });
  const count = (n: number, max: number) => <span className={`cnt${n > max ? " over" : ""}`}>{n}/{max}</span>;

  return (
    <div className="panel actlog">
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h2>Activity log</h2>
          <p className="note" style={{ margin: 0 }}>Everything you do beyond lessons, in one place. It becomes your notes for a UK personal statement and your US Activities list. Saved on this device.</p>
        </div>
        {!draft && <button className="pri" onClick={() => open()}>Add an activity</button>}
      </div>

      {draft && (
        <div className="actform" role="group" aria-label={editing ? "Edit activity" : "New activity"}>
          <div className="kinds" role="radiogroup" aria-label="Type">
            {KINDS.map((x) => (
              <button key={x.k} type="button" role="radio" aria-checked={draft.kind === x.k} className="chip" aria-pressed={draft.kind === x.k}
                onClick={() => setDraft({ ...draft, kind: x.k, sup: editing ? draft.sup : !!x.sup })}>{x.name}</button>
            ))}
          </div>
          <p className="note" style={{ margin: 0 }}>{KINDS.find((x) => x.k === draft.kind)?.hint}</p>
          <div className="form f2">
            <label>Name<input value={draft.title} maxLength={100} onChange={(e) => field("title", e.target.value)} placeholder={draft.kind === "reading" ? "e.g. Structures, J.E. Gordon" : "e.g. UKMT Senior Maths Challenge"} /></label>
            <label>Organisation (optional) {count(draft.org?.length ?? 0, CA.org)}<input value={draft.org} onChange={(e) => field("org", e.target.value)} placeholder="e.g. school robotics club" /></label>
            <label>Your role (optional) {count(draft.role?.length ?? 0, CA.role)}<input value={draft.role} onChange={(e) => field("role", e.target.value)} placeholder="e.g. Team captain" /></label>
            <div className="form f2" style={{ gap: 8 }}>
              <label>From<input type="month" value={draft.start} onChange={(e) => field("start", e.target.value)} /></label>
              <label>To<input type="month" value={draft.end} disabled={!draft.end} onChange={(e) => field("end", e.target.value)} /></label>
            </div>
          </div>
          <label className="check" style={{ borderBottom: 0, padding: 0 }}><input type="checkbox" checked={!draft.end} onChange={(e) => field("end", e.target.checked ? "" : today.slice(0, 7))} /><span>I’m still doing this</span></label>
          {draft.kind !== "reading" && (
            <div className="form" style={{ maxWidth: 360 }}>
              <label>Hours a week<input type="number" min={0} max={80} value={draft.hrs ?? ""} onChange={(e) => field("hrs", e.target.value ? Math.min(80, Math.max(0, +e.target.value)) : undefined)} /></label>
              <label>Weeks a year<input type="number" min={0} max={52} value={draft.wks ?? ""} onChange={(e) => field("wks", e.target.value ? Math.min(52, Math.max(0, +e.target.value)) : undefined)} /></label>
            </div>
          )}
          <label>What you did {count(draft.what.length, CA.what)}<textarea value={draft.what} onChange={(e) => field("what", e.target.value)} style={{ minHeight: 80 }}
            placeholder="Short and specific: what you did and what came of it. 150 characters fits the Common App." /></label>
          <label>What you took from it (optional)<textarea value={draft.learned} maxLength={600} onChange={(e) => field("learned", e.target.value)} style={{ minHeight: 80 }}
            placeholder="An idea that stayed with you, a question it raised, a skill you built. These notes help you write your personal statement." /></label>
          <label className="check" style={{ borderBottom: 0, padding: 0 }}><input type="checkbox" checked={!!draft.sup} onChange={(e) => field("sup", e.target.checked)} /><span>It’s about the subject I want to study (super-curricular)</span></label>
          {err && <p className="no" role="alert" style={{ margin: 0 }}>{err}</p>}
          <div className="row"><button className="pri" onClick={submit}>{editing ? "Save changes" : "Add to my log"}</button><button className="ghost" onClick={() => { setDraft(null); setEditing(""); }}>Cancel</button></div>
        </div>
      )}

      {toImport.length > 0 && !draft && (
        <div className="actimport"><span>You marked {toImport.length === 1 ? "1 book" : `${toImport.length} books`} as read on the <Link href="/reading">Reading list</Link>.</span><button className="mini" onClick={importBooks}>Add {toImport.length === 1 ? "it" : "them"} to my log</button></div>
      )}

      {acts.length === 0 && !draft ? (
        <div className="empty">Nothing logged yet. Start with one thing you did this term: a book, a course, a club, a competition or some work experience.</div>
      ) : acts.length > 0 && (
        <>
          <div className="seg" role="group" aria-label="View">
            <button aria-pressed={view === "all"} onClick={() => setView("all")}>All ({acts.length})</button>
            <button aria-pressed={view === "ucas"} onClick={() => setView("ucas")}>For UCAS</button>
            <button aria-pressed={view === "ca"} onClick={() => setView("ca")}>For Common App</button>
          </div>

          {view === "all" && (
            <>
              <div className="row actfilter" role="group" aria-label="Show only">
                <button className="chip" aria-pressed={!filter} onClick={() => setFilter("")}>Everything</button>
                {KINDS.filter((x) => acts.some((a) => a.kind === x.k)).map((x) => (
                  <button key={x.k} className="chip" aria-pressed={filter === x.k} onClick={() => setFilter(filter === x.k ? "" : x.k)}>{x.name} · {acts.filter((a) => a.kind === x.k).length}</button>
                ))}
              </div>
              <div className="actlist">{shown.map((a) => <Card key={a.id} a={a} />)}</div>
              <div><button className="ghost" onClick={() => copy("all", sorted.map(asText).join("\n\n"))}>{copied === "all" ? "Copied" : "Copy everything as text"}</button></div>
            </>
          )}

          {view === "ucas" && (
            <div className="actcols">
              <p className="note" style={{ margin: 0, gridColumn: "1/-1" }}>Notes for your personal statement, which UCAS asks for as answers to three questions. Write the answers in your own words; use these to remember what you did and what you took from it.</p>
              {[["About your subject", acts.filter((a) => a.sup)], ["Everything else", acts.filter((a) => !a.sup)]].map(([h, list]) => (
                <section key={h as string}>
                  <h3>{h as string} <span className="note">({(list as Activity[]).length})</span></h3>
                  {(list as Activity[]).length === 0 ? <p className="note">Nothing here yet.</p> : (list as Activity[]).map((a) => <Card key={a.id} a={a} compact />)}
                  {(list as Activity[]).some((a) => !a.learned) && <p className="note">Tip: add “What you took from it” to the ones you might write about.</p>}
                </section>
              ))}
            </div>
          )}

          {view === "ca" && (
            <div className="calist">
              <p className="note" style={{ margin: 0 }}>The Common App lists up to {CA.max} activities, most important first. {acts.some((a) => a.star) ? "These are the ones you starred." : "Star your top 10 in “All”; until then this shows your latest activities that aren’t reading."} Check the limits before you paste.</p>
              {caList.map((a, i) => {
                const over = (a.role?.length ?? 0) > CA.role || (a.org?.length ?? 0) > CA.org || a.what.length > CA.what;
                const txt = `Position/leadership: ${a.role || "-"}\nOrganisation: ${a.org || "-"}\nDescription: ${a.what}\nGrade levels: ${grades(a) || "-"}\nHours per week: ${a.hrs ?? "-"}\nWeeks per year: ${a.wks ?? "-"}`;
                return (
                  <div className="caitem" key={a.id}>
                    <span className="can">{i + 1}</span>
                    <div>
                      <h3>{a.title}</h3>
                      <dl>
                        <dt>Position</dt><dd>{a.role || <i>Add your role</i>} {count(a.role?.length ?? 0, CA.role)}</dd>
                        <dt>Organisation</dt><dd>{a.org || <i>Add the organisation</i>} {count(a.org?.length ?? 0, CA.org)}</dd>
                        <dt>Description</dt><dd>{a.what || <i>Add what you did</i>} {count(a.what.length, CA.what)}</dd>
                        <dt>Grades</dt><dd>{grades(a) || <i>{year ? "Before Grade 9" : "Add the year group in the profile"}</i>}</dd>
                        <dt>Time</dt><dd>{a.hrs ?? "–"} hrs a week · {a.wks ?? "–"} weeks a year</dd>
                      </dl>
                      <div className="row">
                        <button className="mini" onClick={() => copy(a.id, txt)}>{copied === a.id ? "Copied" : "Copy"}</button>
                        <button className="mini" onClick={() => { setView("all"); open(a); }}>Edit</button>
                        {over && <span className="no" style={{ fontSize: 14 }}>Over a Common App limit</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
