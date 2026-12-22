"use client";
import { useEffect, useRef, useState } from "react";
import { downloadIcs } from "@/lib/ics";
import { activeProfile, updateTool, useToday, useUserState, type TlEvent, type TlKind, type Timeline, type TlView } from "@/lib/store";
import { blockColor, buildTimeline, evLen, ICONS, isPast, kindLook, lanes, monthKey, MONTHS, PALETTE, TEMPLATES, upcoming, yearFromProfile, KIND } from "@/lib/timeline";
import { newId } from "@/lib/week";
import { changed, officialDates, toBlock, withBlocks } from "@/lib/official";
import { OfficialDates } from "./OfficialDates";
import { NoteItem, SharePlan } from "../family/Family";
import { TimelineCalendar } from "./TimelineCalendar";

const YEARS = [7, 8, 9, 10, 11, 12, 13];
const KINDS = (Object.keys(KIND) as TlKind[]).filter((k) => k !== "school");
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const span = (e: { m: number; len?: number; day?: number }) => { const l = evLen(e); return l > 1 ? `${MONTHS[e.m]}–${MONTHS[e.m + l - 1]}` : `${e.day ? `${e.day} ` : ""}${MONTHS[e.m]}`; };

function Setup({ today, initial, onDone }: { today: string; initial?: Timeline; onDone: () => void }) {
  const { state, setTool } = useUserState();
  const kid = activeProfile(state);
  // null = follow the profile (it loads after the first render), until the student picks.
  const [pickRoute, setRoute] = useState<string | null>(null);
  const [pickYr, setYr] = useState<number | null>(null);
  const route = pickRoute ?? initial?.route ?? (/IB/.test(kid?.curriculum ?? "") ? "ib" : /AP/.test(kid?.curriculum ?? "") ? "us" : "igcse-alevel");
  const yr = pickYr ?? (initial?.yearNow || yearFromProfile(kid?.year) || 9);
  return (
    <div className="panel tlsetup">
      <h2>{initial ? "Start again from a template" : "Make your timeline"}</h2>
      <p className="note" style={{ margin: 0 }}>Pick a route and the year you’re in now. You get a ready-made plan to the first year of university, built from blocks. Then make it yours: drag blocks, stretch them, change colours, icons and names.</p>
      <div className="tlroutes" role="radiogroup" aria-label="Route">
        {Object.entries(TEMPLATES).map(([k, t]) => (
          <button key={k} role="radio" aria-checked={route === k} className="tlroute" onClick={() => setRoute(k)}>
            <b>{t.name}</b><span>{k === "blank" ? "An empty plan to fill in yourself" : `${t.rows.filter((r) => r[3] !== "school").length} suggested blocks`}</span>
          </button>
        ))}
      </div>
      <label className="row" style={{ gap: 10 }}>Year now
        <select value={yr} onChange={(e) => setYr(Number(e.target.value))}>{YEARS.map((y) => <option key={y} value={y}>Year {y} (Grade {y - 1})</option>)}</select>
      </label>
      <div className="row">
        <button className="pri" onClick={() => { if (!initial || confirm("Replace your timeline with the template? Your changes will be lost.")) { setTool("timeline", { ...buildTimeline(route, yr, today), view: initial?.view }); onDone(); } }}>{initial ? "Replace my timeline" : "Make my timeline"}</button>
        {initial && <button className="ghost" onClick={onDone}>Cancel</button>}
      </div>
    </div>
  );
}

/** Small row of colour dots. "" = the type's own colour. */
function Swatches({ value, onPick, auto, label }: { value?: string; onPick: (k: string) => void; auto?: string; label: string }) {
  return (
    <div className="tlsw" role="radiogroup" aria-label={label}>
      {auto !== undefined && <button type="button" role="radio" aria-checked={!value} className="auto" style={{ "--c": auto } as React.CSSProperties} onClick={() => onPick("")} title="Same as its type">Auto</button>}
      {Object.entries(PALETTE).map(([k, p]) => <button key={k} type="button" role="radio" aria-checked={value === k} style={{ "--c": p.c } as React.CSSProperties} onClick={() => onPick(k)} aria-label={p.name} title={p.name} />)}
    </div>
  );
}

/** Look and types: style, size, goals, hidden types, and each type's name and colour. */
function Customise({ view, setView }: { view: TlView; setView: (p: Partial<TlView>) => void }) {
  const hide = view.hide ?? [];
  const setKind = (k: TlKind, p: { name?: string; color?: string }) => {
    const cur = { ...view.kinds?.[k], ...p };
    if (!cur.name) delete cur.name; if (!cur.color) delete cur.color;
    setView({ kinds: { ...view.kinds, [k]: cur } });
  };
  const seg = <K extends "style" | "size">(k: K, opts: [NonNullable<TlView[K]>, string][], def: NonNullable<TlView[K]>) => (
    <div className="tlseg" role="radiogroup" aria-label={k === "style" ? "Block style" : "Block size"}>
      {opts.map(([v, n]) => <button key={v} type="button" role="radio" aria-checked={(view[k] ?? def) === v} onClick={() => setView({ [k]: v } as Partial<TlView>)}>{n}</button>)}
    </div>
  );
  return (
    <div className="tlcustom">
      <section>
        <h3>Look</h3>
        <div className="tlopt"><span>Blocks</span>{seg("style", [["soft", "Soft"], ["bold", "Bold"], ["outline", "Outline"]], "soft")}</div>
        <div className="tlopt"><span>Size</span>{seg("size", [["compact", "Compact"], ["roomy", "Roomy"]], "compact")}</div>
        <label className="cbx"><input type="checkbox" checked={view.goals !== false} onChange={(e) => setView({ goals: e.target.checked })} /> Show goals column</label>
        <label className="cbx"><input type="checkbox" checked={!!view.hideDone} onChange={(e) => setView({ hideDone: e.target.checked })} /> Hide blocks I’ve finished</label>
      </section>
      <section>
        <h3>Types</h3>
        <p className="note" style={{ margin: 0 }}>Rename a type, change its colour or hide it. Blocks with their own colour keep it.</p>
        <ul className="tlkinds">
          {KINDS.map((k) => {
            const look = kindLook(view, k);
            return (
              <li key={k} className={hide.includes(k) ? "off" : ""}>
                <label className="cbx" title="Show on the timeline"><input type="checkbox" checked={!hide.includes(k)} onChange={(e) => setView({ hide: e.target.checked ? hide.filter((x) => x !== k) : [...hide, k] })} /><span className="sr">Show {look.name}</span></label>
                <input value={view.kinds?.[k]?.name ?? ""} placeholder={KIND[k].name} maxLength={30} onChange={(e) => setKind(k, { name: e.target.value })} aria-label={`Name for ${KIND[k].name}`} />
                <Swatches label={`Colour for ${look.name}`} value={view.kinds?.[k]?.color} auto={KIND[k].c} onPick={(c) => setKind(k, { color: c })} />
              </li>
            );
          })}
        </ul>
        {view.kinds && Object.keys(view.kinds).length > 0 && <button className="mini" type="button" onClick={() => setView({ kinds: undefined })}>Reset names and colours</button>}
      </section>
    </div>
  );
}

type Draft = TlEvent & { isNew?: boolean };
type Drag = { id: string; y: number; m: number; len: number; mode: "move" | "size" };

function PlanGrid({ serverToday }: { serverToday: string }) {
  const today = useToday(serverToday);
  const { state, setTool } = useUserState();
  const tl = state.tools.timeline, kid = activeProfile(state);
  const [setup, setSetup] = useState(false);
  const [custom, setCustom] = useState(false);
  const [off, setOff] = useState(false);
  const offDlg = useRef<HTMLDialogElement>(null);
  const [edit, setEdit] = useState<Draft | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [fresh, setFresh] = useState("");
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = dlg.current; if (!d) return; if (edit && !d.open) d.showModal(); if (!edit && d.open) d.close(); }, [edit]);
  useEffect(() => { const d = offDlg.current; if (!d) return; if (off && !d.open) d.showModal(); if (!off && d.open) d.close(); }, [off]);
  const editId = edit?.id;
  useEffect(() => { if (editId && (state.tools.parentNotes ?? []).some((n) => n.ev === editId && !n.seen)) updateTool("parentNotes", (v) => (v ?? []).map((n) => (n.ev === editId ? { ...n, seen: true } : n))); }, [editId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!fresh) return; const t = setTimeout(() => setFresh(""), 900); return () => clearTimeout(t); }, [fresh]);
  if (!tl || setup) return <Setup today={today} initial={setup ? tl : undefined} onDone={() => setSetup(false)} />;

  const view = tl.view ?? {};
  const cy = Number(today.slice(0, 4)), cm = Number(today.slice(5, 7)) - 1, cd = Number(today.slice(8, 10));
  const years = Array.from({ length: tl.end - tl.start + 1 }, (_, i) => tl.start + i);
  const save = (p: Partial<Timeline>) => setTool("timeline", { ...tl, ...p });
  const setView = (p: Partial<TlView>) => save({ view: { ...view, ...p } });
  const put = (e: TlEvent, pop = true) => { save({ events: tl.events.some((x) => x.id === e.id) ? tl.events.map((x) => (x.id === e.id ? e : x)) : [...tl.events, e] }); if (pop) setFresh(e.id); };
  const addAt = (y: number, m: number) => setEdit({ id: newId(), y, m, title: "", kind: "other", isNew: true });
  const shown = (e: TlEvent): TlEvent => (drag?.id === e.id ? { ...e, y: drag.y, m: drag.m, len: drag.len } : e);
  const visible = (e: TlEvent) => e.kind === "school" || (!(view.hide ?? []).includes(e.kind) && !(view.hideDone && e.done));
  const next = upcoming(tl, today, 3);
  const pNotes = state.tools.parentNotes ?? [];
  const notesFor = (id: string) => pNotes.filter((n) => n.ev === id);
  const badge = (id: string) => { const ns = notesFor(id); return ns.length ? <span className={`tlbn${ns.some((n) => !n.seen) ? " new" : ""}`} aria-label={`${ns.length} note${ns.length > 1 ? "s" : ""} from parents`}>{ns.find((n) => n.r)?.r ?? "💬"}</span> : null; };
  const moved = changed(tl, officialDates());
  const addOfficial = (blocks: TlEvent[]) => {
    const { timeline, added } = withBlocks(tl, blocks, { kid, today });
    setTool("timeline", timeline); setOff(false);
    if (added) setFresh(blocks[0]?.id ?? "");
  };
  const updateOfficial = (pairs: { e: TlEvent; d: Parameters<typeof toBlock>[0] }[]) => {
    const upd = new Map(pairs.map(({ e, d }) => { const b = toBlock(d); return [e.id, { ...e, y: b.y, m: b.m, day: b.day, len: b.len, note: b.note }]; }));
    const events = tl.events.map((e) => upd.get(e.id) ?? e), ys = events.map((e) => e.y);
    save({ events, start: Math.min(tl.start, ...ys), end: Math.max(tl.end, ...ys) });
  };
  const laneH = view.size === "roomy" ? 50 : 34;
  // The school year a calendar row starts in, e.g. "Y10 → Y11": Jan–Aug of row y is one year, Sep–Dec the next.
  const schoolYr = (y: number) => (tl.yearNow ? tl.yearNow + (y - (cm >= 8 ? cy + 1 : cy)) : 0);
  const autoRow = (y: number) => { const a = schoolYr(y); return a >= 6 && a <= 14 ? `Y${a} → Y${a + 1}` : ""; };

  // Pointer: drag a block to another month or year, or pull its right edge to make it longer. A click without moving opens it.
  const at = (x: number, y: number, year?: number) => {
    const tr = (year != null ? document.querySelector(`.tltrack[data-year="${year}"]`) : document.elementsFromPoint(x, y).find((el) => el instanceof HTMLElement && el.dataset.year)) as HTMLElement | null | undefined;
    if (!tr) return null;
    const r = tr.getBoundingClientRect();
    return { y: Number(tr.dataset.year), m: clamp(Math.floor(((x - r.left) / r.width) * 12), 0, 11) };
  };
  const onDown = (p: React.PointerEvent, ev: TlEvent, mode: Drag["mode"]) => {
    if (p.button !== 0) return;
    p.stopPropagation();
    const len = evLen(ev), sx = p.clientX, sy = p.clientY, off = (at(sx, sy)?.m ?? ev.m) - ev.m;
    let cur: Drag = { id: ev.id, y: ev.y, m: ev.m, len, mode }, moved = false;
    const move = (e: PointerEvent) => {
      if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) < 5) return;
      moved = true;
      if (mode === "size") { const t = at(e.clientX, e.clientY, ev.y); if (t) cur = { ...cur, len: clamp(t.m - ev.m + 1, 1, 12 - ev.m) }; }
      else { const t = at(e.clientX, e.clientY); if (t) cur = { ...cur, y: t.y, m: clamp(t.m - off, 0, 12 - len) }; }
      setDrag({ ...cur });
    };
    const up = () => {
      removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
      document.documentElement.classList.remove("tldragging");
      if (moved) { if (cur.y !== ev.y || cur.m !== ev.m || cur.len !== len) put({ ...ev, y: cur.y, m: cur.m, ...(cur.len > 1 ? { len: cur.len } : { len: undefined }) }); }
      else if (mode === "move") setEdit({ ...ev });
      setDrag(null);
    };
    document.documentElement.classList.add("tldragging");
    addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  };
  // Keyboard: arrows move a block, Shift + left/right changes its length, Enter opens it.
  const onKey = (k: React.KeyboardEvent, e: TlEvent) => {
    const len = evLen(e);
    if (k.key === "Enter" || k.key === " ") { k.preventDefault(); setEdit({ ...e }); return; }
    const d = { ArrowLeft: -1, ArrowRight: 1 }[k.key], dy = { ArrowUp: -1, ArrowDown: 1 }[k.key];
    if (d && k.shiftKey && e.kind !== "school") { k.preventDefault(); const l = clamp(len + d, 1, 12 - e.m); put({ ...e, len: l > 1 ? l : undefined }, false); }
    else if (d) { k.preventDefault(); put({ ...e, m: clamp(e.m + d, 0, 12 - len) }, false); }
    else if (dy) { k.preventDefault(); put({ ...e, y: clamp(e.y + dy, tl.start, tl.end) }, false); }
    requestAnimationFrame(() => (document.querySelector(`[data-ev="${e.id}"]`) as HTMLElement | null)?.focus());
  };
  const exportCal = () => downloadIcs(tl.events.filter((e) => e.kind !== "school" && !isPast(e, today)).map((e) => ({
    uid: `tl-${e.id}`, date: `${e.y}-${String(e.m + 1).padStart(2, "0")}-${String(e.day ?? 1).padStart(2, "0")}`, title: `${e.icon ? `${e.icon} ` : ""}${e.title}`,
    desc: `${kindLook(view, e.kind).name}${evLen(e) > 1 ? ` · ${span(e)} ${e.y}` : ""} · from your InterPass timeline${e.note ? `\n${e.note}` : ""}`,
  })), tl.title, "interpass-timeline.ics");

  const block = (raw: TlEvent, lane: number, i: number) => {
    const e = shown(raw), school = e.kind === "school", len = evLen(e), dragging = drag?.id === e.id;
    const style = { left: `${(e.m / 12) * 100}%`, width: school ? undefined : `calc(${(len / 12) * 100}% - 4px)`, top: school ? 0 : 26 + lane * laneH, "--c": blockColor(view, e), "--i": Math.min(i, 14) } as React.CSSProperties;
    return (
      <div key={e.id} data-ev={e.id} role="button" tabIndex={0}
        className={`tlb${school ? " sch" : ""}${e.ref ? " off" : ""}${e.done ? " done" : ""}${isPast({ y: e.y, m: e.m + len - 1 }, today) ? " past" : ""}${dragging ? ` drag ${drag.mode}` : ""}${fresh === e.id ? " fresh" : ""}`}
        style={style} onPointerDown={(p) => onDown(p, raw, "move")} onClick={(c) => c.stopPropagation()} onKeyDown={(k) => onKey(k, raw)}
        title={`${e.ref ? "📌 Official date · " : ""}${e.title} · ${span(e)} ${e.y}${e.note ? `\n${e.note}` : ""}`}
        aria-label={`${e.title}, ${span(e)} ${e.y}, ${kindLook(view, e.kind).name}${e.done ? ", done" : ""}. Enter to edit. Arrow keys move it${school ? "" : "; Shift and left or right changes its length"}.`}>
        {e.icon && <span className="tlbi" aria-hidden="true">{e.icon}</span>}
        <span className="tlbt">{e.title}</span>
        {e.done && <svg className="tlbok" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" /></svg>}
        {badge(e.id)}
        {!school && <span className="tlbr" aria-hidden="true" onPointerDown={(p) => onDown(p, raw, "size")} onClick={(c) => c.stopPropagation()} />}
      </div>
    );
  };

  const goals = view.goals !== false;
  return (
    <div className={`tlwrap st-${view.style ?? "soft"} sz-${view.size ?? "compact"}${goals ? "" : " nogoal"}`}>
      <div className="panel tltools">
        <div className="tltitle">
          <input value={tl.title} onChange={(e) => save({ title: e.target.value.slice(0, 50) })} aria-label="Timeline title" />
          {kid && <span className="note">for {kid.name}</span>}
        </div>
        <div className="row">
          <button className="pri" onClick={() => addAt(cy, cm)}>+ Add a block</button>
          <button className="ghost" onClick={() => setOff(true)}>📌 Official dates</button>
          <button className={`ghost tlcbtn${custom ? " on" : ""}`} aria-expanded={custom} onClick={() => setCustom(!custom)}>🎨 Customise</button>
          <SharePlan serverToday={serverToday} />
          <button className="ghost" onClick={exportCal}>Add to calendar</button>
          <button className="ghost" onClick={() => window.print()}>Print or save PDF</button>
          <button className="mini" onClick={() => setSetup(true)}>Start again</button>
        </div>
        <div className={`tlcwrap${custom ? " open" : ""}`} inert={!custom}><div><Customise view={view} setView={setView} /></div></div>
        <ul className="tllegend" aria-label="Types: tap to show or hide">
          {KINDS.map((k) => { const l = kindLook(view, k), off = (view.hide ?? []).includes(k); return (
            <li key={k}><button aria-pressed={!off} style={{ "--c": l.c } as React.CSSProperties} onClick={() => setView({ hide: off ? (view.hide ?? []).filter((x) => x !== k) : [...(view.hide ?? []), k] })}><i aria-hidden="true" />{l.name}</button></li>
          ); })}
        </ul>
        {moved.length > 0 && <p className="tlmoved" role="status">📌 {moved.length} official date{moved.length > 1 ? "s have" : " has"} changed since you added {moved.length > 1 ? "them" : "it"}. <button className="mini" onClick={() => setOff(true)}>Review</button></p>}
        {next.length > 0 && <p className="tlnext"><b>Coming up:</b> {next.map((e) => `${e.icon ? `${e.icon} ` : ""}${e.title} (${MONTHS[e.m]}${e.y !== cy ? ` ${e.y}` : ""})`).join(" · ")}</p>}
      </div>

      <div className="tl" aria-label={`${tl.title} timeline`}>
        <div className="tlhead" aria-hidden="true"><span />{MONTHS.map((m, i) => <span key={m} className={i === cm ? "now" : ""}>{i === cm && <small>Now</small>}{m}</span>)}{goals && <span>Goals for the year</span>}</div>
        {years.map((y, ri) => {
          // Lanes come from the saved blocks, so rows don't jump while a block is being dragged.
          const saved = tl.events.filter((e) => e.y === y && e.kind !== "school" && visible(e)), { lv, n } = lanes(saved);
          const evs = tl.events.filter((e) => shown(e).y === y && visible(e));
          const label = view.rows?.[y] ?? "";
          return (
            <div className="tlrow" key={y} style={{ "--h": `${34 + n * laneH}px` } as React.CSSProperties}>
              <div className="tlyc">
                <b className={`tly${ri % 2 ? " odd" : ""}`}>{y}</b>
                <input className="tlrl" value={label} placeholder={autoRow(y) || "Label"} maxLength={18} aria-label={`Label for ${y}`}
                  onChange={(e) => { const r = { ...view.rows }; if (e.target.value) r[y] = e.target.value; else delete r[y]; setView({ rows: r }); }} />
              </div>
              <div className="tltrack" data-year={y} title="Click an empty spot to add a block"
                onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); addAt(y, clamp(Math.floor(((e.clientX - r.left) / r.width) * 12), 0, 11)); }}>
                {MONTHS.map((m, j) => <i key={m} className={`tlcol${j % 2 ? "" : " alt2"}`} style={{ left: `${(j / 12) * 100}%` }} aria-hidden="true" />)}
                {y === cy && <i className="tlnow" style={{ left: `${((cm + (cd - 1) / 31) / 12) * 100}%` }} aria-hidden="true" />}
                {evs.map((e, i) => block(e, drag?.id === e.id && shown(e).y !== e.y ? 0 : lv[e.id] ?? 0, i))}
              </div>
              {goals && <textarea className="tlgoal" rows={2} value={tl.goals[y] ?? ""} placeholder="Add a goal" aria-label={`Goals for ${y}`} maxLength={60}
                onChange={(e) => { const g = { ...tl.goals }; if (e.target.value) g[y] = e.target.value.replace(/\n/g, " "); else delete g[y]; save({ goals: g }); }} />}
            </div>
          );
        })}
      </div>

      <ol className="tllist" aria-label={`${tl.title}, by year`}>
        {years.map((y) => (
          <li key={y}>
            <h3>{y} <small>{view.rows?.[y] || autoRow(y)}</small></h3>
            {goals && <input className="tlgoal" value={tl.goals[y] ?? ""} placeholder="Add a goal for the year" aria-label={`Goals for ${y}`} maxLength={60}
              onChange={(e) => { const g = { ...tl.goals }; if (e.target.value) g[y] = e.target.value; else delete g[y]; save({ goals: g }); }} />}
            <ul>{tl.events.filter((e) => e.y === y && visible(e)).sort((a, b) => monthKey(a) - monthKey(b)).map((e, i) => (
              <li key={e.id} className={`tlcard${e.kind === "school" ? " sch" : ""}${e.done ? " done" : ""}${isPast(e, today) ? " past" : ""}${fresh === e.id ? " fresh" : ""}`} style={{ "--c": blockColor(view, e), "--i": Math.min(i, 14) } as React.CSSProperties}>
                <button className="tlcard-b" onClick={() => setEdit({ ...e })}>
                  <span className="mo">{span(e)}</span>
                  <span className="tt">{e.icon ? `${e.icon} ` : ""}{e.title}{e.ref ? <span className="tloff" title="Official date"> 📌</span> : null}</span>
                </button>
                {badge(e.id)}
                {e.kind !== "school" && <button className="tldone" aria-pressed={!!e.done} aria-label={`${e.title}: ${e.done ? "mark not done" : "mark done"}`} onClick={() => put({ ...e, done: !e.done })}>
                  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" /></svg>
                </button>}
              </li>
            ))}</ul>
            <button className="mini" onClick={() => addAt(y, y === cy ? cm : 0)}>+ Add in {y}</button>
          </li>
        ))}
      </ol>

      <div className="row tlyears">
        <button className="mini" onClick={() => save({ end: tl.end + 1 })}>Add {tl.end + 1}</button>
        {tl.end > tl.start && <button className="mini" onClick={() => { const gone = tl.events.filter((e) => e.y === tl.end).length; if (!gone || confirm(`Remove ${tl.end} and its ${gone} blocks?`)) save({ end: tl.end - 1, events: tl.events.filter((e) => e.y !== tl.end) }); }}>Remove {tl.end}</button>}
        <span className="note">Drag a block to move it, pull its right edge to make it longer. Click an empty spot to add one. With the keyboard: arrows move, Shift + arrows change length. Saved on this device for {kid ? kid.name : "this student"}.</span>
      </div>

      <dialog ref={offDlg} className="tldlg offdlg" onClose={() => setOff(false)} aria-label="Official dates">
        {off && <OfficialDates tl={tl} kid={kid} careers={state.tools.careers ?? []} today={today} onAdd={addOfficial} onUpdate={updateOfficial} onClose={() => setOff(false)} />}
      </dialog>

      <dialog ref={dlg} className="tldlg" onClose={() => setEdit(null)} aria-label={edit?.isNew ? "Add a block" : "Edit block"}>
        {edit && (
          <form method="dialog" className="form" onSubmit={(e) => { e.preventDefault(); if (!edit.title.trim()) return; const { isNew: _n, ...ev } = edit; void _n; put({ ...ev, title: ev.title.trim() }); setEdit(null); }}>
            <div className="tldlg-prev" style={{ "--c": blockColor(view, edit) } as React.CSSProperties} aria-hidden="true">
              <div className={`tlb${edit.done ? " done" : ""}`} style={{ position: "relative", width: `${Math.max(30, (evLen(edit) / 12) * 100)}%` }}>{edit.icon && <span className="tlbi">{edit.icon}</span>}<span className="tlbt">{edit.title || "Your block"}</span></div>
            </div>
            <h3>{edit.isNew ? "Add a block" : "Edit block"}</h3>
            <label>What<input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value.slice(0, 60) })} placeholder="e.g. IELTS, Summer school, Submit UCAS" autoFocus required /></label>
            <div className="tlicons" role="radiogroup" aria-label="Icon">
              <button type="button" role="radio" aria-checked={!edit.icon} onClick={() => setEdit({ ...edit, icon: undefined })}>None</button>
              {ICONS.map((ic) => <button key={ic} type="button" role="radio" aria-checked={edit.icon === ic} onClick={() => setEdit({ ...edit, icon: ic })}>{ic}</button>)}
            </div>
            <div className="row" style={{ gap: 10 }}>
              {evLen(edit) === 1 && edit.kind !== "school" && <label style={{ flex: "0 0 84px" }}>Day<select value={edit.day ?? 0} onChange={(e) => setEdit({ ...edit, day: Number(e.target.value) || undefined })}><option value={0}>–</option>{Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label>}
              <label style={{ flex: 1 }}>{evLen(edit) === 1 ? "Month" : "From"}<select value={edit.m} onChange={(e) => { const m = Number(e.target.value); setEdit({ ...edit, m, len: Math.min(evLen(edit), 12 - m) }); }}>{MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}</select></label>
              {edit.kind !== "school" && <label style={{ flex: 1 }}>For<select value={evLen(edit)} onChange={(e) => { const len = Number(e.target.value); setEdit({ ...edit, len, ...(len > 1 ? { day: undefined } : {}) }); }}>{Array.from({ length: 12 - edit.m }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} month{n > 1 ? "s" : ""}</option>)}</select></label>}
              <label style={{ flex: 1 }}>Year<select value={edit.y} onChange={(e) => setEdit({ ...edit, y: Number(e.target.value) })}>{years.map((y) => <option key={y}>{y}</option>)}</select></label>
            </div>
            <label>Type<select value={edit.kind} onChange={(e) => setEdit({ ...edit, kind: e.target.value as TlKind })}>{(Object.keys(KIND) as TlKind[]).map((k) => <option key={k} value={k}>{kindLook(view, k).name}</option>)}</select></label>
            <div className="tlfield"><span>Colour</span><Swatches label="Block colour" value={edit.color} auto={kindLook(view, edit.kind).c} onPick={(c) => setEdit({ ...edit, color: c || undefined })} /></div>
            <label>Note<textarea rows={2} value={edit.note ?? ""} maxLength={200} onChange={(e) => setEdit({ ...edit, note: e.target.value || undefined })} placeholder="Optional: details, links, who to ask" /></label>
            {!edit.isNew && notesFor(edit.id).length > 0 && <div className="tlfield"><span>From your parents</span><ul className="fnotes">{notesFor(edit.id).map((n) => <NoteItem key={n.id} n={n} title={false} />)}</ul></div>}
            {!edit.isNew && <label className="cbx"><input type="checkbox" checked={!!edit.done} onChange={(e) => setEdit({ ...edit, done: e.target.checked })} /> Done</label>}
            <div className="row">
              <button className="pri" type="submit" disabled={!edit.title.trim()}>Save</button>
              <button className="ghost" type="button" onClick={() => setEdit(null)}>Cancel</button>
              {!edit.isNew && <button className="mini" type="button" style={{ marginLeft: "auto" }} onClick={() => { const { isNew: _n, ...ev } = edit; void _n; const copy = { ...ev, id: newId(), done: undefined }; put(copy); setEdit(null); }}>Duplicate</button>}
              {!edit.isNew && <button className="mini danger" type="button" onClick={() => { save({ events: tl.events.filter((x) => x.id !== edit.id) }); setEdit(null); }}>Delete</button>}
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}

const VIEW_KEY = "ip-tl-view-v1";
/** The Timeline page: a calendar of what's coming up (default) and the editable plan across the years. */
export function TimelineTool({ serverToday }: { serverToday: string }) {
  const [v, setV] = useState<"cal" | "plan">("cal");
  useEffect(() => { try { if (localStorage.getItem(VIEW_KEY) === "plan") setV("plan"); } catch {} }, []);
  const pick = (x: "cal" | "plan") => { setV(x); try { localStorage.setItem(VIEW_KEY, x); } catch {} window.scrollTo({ top: 0 }); };
  if (v === "cal") return <TimelineCalendar serverToday={serverToday} onPlan={() => pick("plan")} />;
  return (
    <>
      <div className="tcbar tcbar-plan">
        <b>Year plan</b>
        <div className="seg" role="group" aria-label="View">
          <button aria-pressed={false} onClick={() => pick("cal")}>Week</button>
          <button aria-pressed={false} onClick={() => pick("cal")}>Month</button>
          <button aria-pressed>Year plan</button>
        </div>
      </div>
      <PlanGrid serverToday={serverToday} />
    </>
  );
}
