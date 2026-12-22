"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { DETAILS, SKIES, goalProgress } from "@/lib/goal";
import { goalSceneSvg } from "@/lib/goal-scene";
import { artFor, type GoalArt } from "@/lib/goal-art";
import { activeProfile, reducedMotion, useToday, useUserState, type ActKind } from "@/lib/store";
import { routeForProfile } from "@/lib/tool-routes";
import { yearFromProfile } from "@/lib/timeline";

const SEEN_KEY = "ip-goal-seen-v1"; // profile id -> progress shown on the last visit (this device)
const W = 760;

function seedFrom(s: string) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
function noise(seed: number) {
  const hash = (x: number, y: number) => { let h = (x * 374761393 + y * 668265263 + seed) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  const v = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, s = (t: number) => t * t * (3 - 2 * t);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * s(xf) + (c - a) * s(yf) + (a - b - c + d) * s(xf) * s(yf);
  };
  return (x: number, y: number) => { let t = 0, a = .5, f = 1; for (let o = 0; o < 5; o++) { t += a * v(x * f, y * f); a *= .5; f *= 2.1; } return t; };
}
// site paths ("/goal-art/…") also work in the preview, where the site lives under a sub-path
const sitePath = (src: string) => { const nx = (globalThis as { __ipNx?: string }).__ipNx; return nx && src.startsWith("/") ? nx.replace(/nx\/$/, "") + src.slice(1) : src; };
const loadSrc = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = sitePath(src); });
const loadImg = (svg: string) => loadSrc("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
/** Draw an image to fill the square, cropping the longer side. */
function cover(ctx: CanvasRenderingContext2D, img: HTMLImageElement) {
  const s = Math.min(img.naturalWidth, img.naturalHeight);
  ctx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, W, W);
}
/** The pencil drawing a painting starts from, made from the finished painting: its edges as graphite lines over a faint tone. */
function pencilFrom(B: Uint8ClampedArray, seed: number) {
  const L = new Float32Array(W * W), A = new Uint8ClampedArray(B.length), n = noise(seed + 7);
  for (let i = 0, k = 0; i < L.length; i++, k += 4) L[i] = .3 * B[k] + .59 * B[k + 1] + .11 * B[k + 2];
  for (let y = 0, i = 0, k = 0; y < W; y++) for (let x = 0; x < W; x++, i++, k += 4) {
    const g = (dx: number, dy: number) => L[Math.min(W - 1, Math.max(0, y + dy)) * W + Math.min(W - 1, Math.max(0, x + dx))];
    const gx = g(1, -1) + 2 * g(1, 0) + g(1, 1) - g(-1, -1) - 2 * g(-1, 0) - g(-1, 1);
    const gy = g(-1, 1) + 2 * g(0, 1) + g(1, 1) - g(-1, -1) - 2 * g(0, -1) - g(1, -1);
    const e = Math.min(1, Math.hypot(gx, gy) / 260) ** 1.2;                     // line strength
    const grain = .75 + .5 * n(x / 1.6, y / 1.6);                               // graphite catches the paper
    const v = 255 - e * 150 * grain - (255 - L[i]) * .08;                     // same paper as the painting
    A[k] = v; A[k + 1] = v * .995; A[k + 2] = v * .985; A[k + 3] = 255;
  }
  return A;
}

/** The painting: a pencil drawing that fills with watercolour from the ground up as progress grows. Each student's colour spreads in its own pattern. */
function Painting({ p, last, seed, details, sky, art, onShown }: { p: number; last: number; seed: number; details: ActKind[]; sky: number; art?: GoalArt; onShown: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const shown = useRef(onShown); shown.current = onShown;
  const target = useRef(p); target.current = p;
  // the drawing engine for the current scene: frame(q, wet) paints up to q; run() animates; q = level on screen
  const eng = useRef<{ run: (a: number, b: number, ms: number, wet: (t: number) => number) => Promise<void>; frame: (q: number, wet: number) => void; q: number; ready: boolean } | null>(null);
  const key = `${seed}|${details.join(",")}|${sky}|${art?.id ?? ""}`;
  useEffect(() => {
    let stop = false, raf = 0;
    const cv = ref.current!, ctx = cv.getContext("2d", { willReadFrequently: true })!;
    (async () => {
      let A: Uint8ClampedArray, B: Uint8ClampedArray;
      if (art) {
        // a commissioned painting, with the artist's detail layers for this student's activities on top
        const layers = details.map((k) => art.details?.[k]).filter((x): x is string => !!x);
        const [img, ...over] = await Promise.all([loadSrc(art.src), ...layers.map((l) => loadSrc(l).catch(() => null))]);
        if (stop) return;
        cover(ctx, img); over.forEach((o) => o && cover(ctx, o));
        B = ctx.getImageData(0, 0, W, W).data; A = pencilFrom(B, seed);
      } else {
        const [ink, paint] = await Promise.all([goalSceneSvg({ paint: false, details, sky, seed }), goalSceneSvg({ paint: true, details, sky, seed })].map(loadImg));
        if (stop) return;
        ctx.drawImage(ink, 0, 0, W, W); A = ctx.getImageData(0, 0, W, W).data;
        ctx.drawImage(paint, 0, 0, W, W); B = ctx.getImageData(0, 0, W, W).data;
      }
      const n = noise(seed), T = new Float32Array(W * W);
      let lo = 9, hi = -9;
      for (let y = 0, i = 0; y < W; y++) for (let x = 0; x < W; x++, i++) {
        const t = (1 - y / W) * .78 + n(x / 80, y / 80) * .42 + n(x / 19, y / 19) * .05;
        T[i] = t; if (t < lo) lo = t; if (t > hi) hi = t;
      }
      for (let i = 0; i < T.length; i++) T[i] = (T[i] - lo) / (hi - lo) * .95; // top out below 1, so 100% covers every pixel
      const out = ctx.createImageData(W, W), o = out.data;
      let wetFrom = 0;
      const frame = (q: number, wet: number) => {
        const edge = Math.min(1, (1 - q) / .05);                                     // no drying edge once it is finished
        for (let i = 0, k = 0; i < T.length; i++, k += 4) {
          const d = (q - T[i]) / .03, a = d <= 0 ? 0 : d >= 1 ? 1 : d;
          const rim = d > 0 && d < 3 ? edge * Math.max(0, 1 - Math.abs(d - 1.2) / 1.8) : 0; // pigment pools at the drying edge
          let sh = 1 - .16 * rim;
          if (wet > 0 && T[i] > wetFrom && T[i] <= q) sh *= 1 - .14 * wet;         // new paint looks wet
          o[k] = A[k] * (1 - a) + B[k] * sh * a; o[k + 1] = A[k + 1] * (1 - a) + B[k + 1] * sh * a; o[k + 2] = A[k + 2] * (1 - a) + B[k + 2] * sh * a; o[k + 3] = 255;
        }
        ctx.putImageData(out, 0, 0);
        if (eng.current) eng.current.q = q;
      };
      const ease = (t: number) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
      const run = (a: number, b: number, ms: number, wet: (t: number) => number) => new Promise<void>((done) => {
        cancelAnimationFrame(raf);
        if (wet(0) > 0 && b > a) wetFrom = a;
        const t0 = performance.now();
        const step = (now: number) => { if (stop) return; const t = Math.min(1, (now - t0) / ms); frame(a + (b - a) * ease(t), wet(t)); t < 1 ? (raf = requestAnimationFrame(step)) : done(); };
        raf = requestAnimationFrame(step);
      });
      eng.current = { run, frame, q: 0, ready: false };
      const p0 = target.current;
      if (reducedMotion()) { frame(p0, 0); eng.current.ready = true; shown.current(); return; }
      frame(0, 0);
      await new Promise((r) => setTimeout(r, 400));
      const from = Math.min(last, p0);
      if (from > 0) await run(0, from, 1400 + from * 1400, () => 0);   // what was painted before rises quickly
      if (stop) return;
      if (p0 > from) { await new Promise((r) => setTimeout(r, 500)); await run(from, p0, 2600, () => 1); } // then the new progress, wet
      if (stop) return;
      eng.current.ready = true;
      shown.current();
      if (p0 > from) await run(p0, p0, 3200, (t) => 1 - t);             // and it dries
      if (!stop && target.current !== p0) eng.current.run(p0, target.current, 1400, (t) => (target.current > p0 ? 1 - t * t : 0));
    })();
    return () => { stop = true; cancelAnimationFrame(raf); eng.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  // a tick after the first showing moves the paint from where it is to the new level
  useEffect(() => {
    const e = eng.current;
    if (!e || !e.ready || e.q === p) return;
    if (reducedMotion()) { e.frame(p, 0); shown.current(); return; }
    const from = e.q;
    e.run(from, p, 1400, (t) => (p > from ? 1 - t * t : 0)).then(() => shown.current());
  }, [p]);
  return <canvas ref={ref} width={W} height={W} className="gpcanvas" role="img" aria-label={`Your goal painting, ${Math.round(p * 100)}% painted`} />;
}

export function GoalPainting({ serverToday, ucasMain }: { serverToday: string; ucasMain?: string }) {
  const today = useToday(serverToday);
  const { state, setTool } = useUserState();
  const kid = activeProfile(state);
  const t = state.tools;
  const d = t.dream ?? { uni: "", course: kid?.course ?? "", why: "", sky: 0, ticks: [] };
  const year = yearFromProfile(kid?.year);
  const route = routeForProfile(kid?.curriculum, kid?.countries);
  const { parts, p } = goalProgress(route, { t, year }, d.ticks);
  const details = useMemo(() => DETAILS.filter((x) => (t.acts ?? []).some((a) => a.kind === x.k)).map((x) => x.k), [t.acts]);
  const id = kid?.id ?? "_";
  const art = artFor(d.uni);
  const seed = seedFrom(`${id}|${kid?.name ?? ""}`);
  const [last, setLast] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [edit, setEdit] = useState(false);
  useEffect(() => { try { setLast(JSON.parse(localStorage.getItem(SEEN_KEY) || "{}")[id] ?? 0); } catch { setLast(0); } setDone(false); }, [id]);
  const markSeen = () => { setDone(true); try { const m = JSON.parse(localStorage.getItem(SEEN_KEY) || "{}"); m[id] = p; localStorage.setItem(SEEN_KEY, JSON.stringify(m)); } catch {} };
  const save = (x: Partial<typeof d>) => setTool("dream", { ...d, ...x });
  const tick = (k: string) => save({ ticks: d.ticks.includes(k) ? d.ticks.filter((x) => x !== k) : [...d.ticks, k] });
  const nowPart = parts.findIndex((x) => x.frac < 1);
  const next = nowPart >= 0 ? parts[nowPart].done.find((x) => !x.on) : undefined;
  const delta = last == null ? 0 : Math.round((p - last) * 100);

  // the next UCAS deadline this student applies to (UK and IB): 15 October for Oxford, Cambridge and medicine-type courses
  const sy = Number(today.slice(0, 4)) - (Number(today.slice(5, 7)) < 9 ? 1 : 0); // school year this is
  const y13 = year ? sy + (13 - year) : 0;                                        // year Year 13 starts in
  const early = /oxford|cambridge/i.test(d.uni) || /medic|dentist|veterin/i.test(d.course);
  const deadline = route === "us" || !y13 || year > 13 ? null
    : early ? { date: `${y13}-10-15`, label: `UCAS closes for ${/oxford|cambridge/i.test(d.uni) ? d.uni.trim() : "your course"}` }
    : ucasMain && ucasMain.slice(0, 4) === String(y13 + 1) ? { date: ucasMain, label: "UCAS main deadline" } : null;
  const days = deadline ? Math.round((Date.parse(deadline.date) - Date.parse(today)) / 864e5) : 0;
  const goalName = [d.uni.trim(), d.course.trim()].filter(Boolean).join(" · ");

  return (
    <div className="gp">
      <figure className="gpframe">
        {last == null ? <div className="gpcanvas" /> : <Painting p={p} last={last} seed={seed} details={details} sky={d.sky} art={art} onShown={markSeen} />}
        <figcaption><span>{Math.round(p * 100)}% painted</span><span className={`gpsig${done ? " on" : ""}`}>{kid?.name ? `${kid.name}’s` : "My"} painting{d.since ? ` · since ${d.since}` : ""}</span></figcaption>
      </figure>

      <div className="gpside">
        <p className="eyebrow-s">My goal</p>
        {edit || !goalName ? (
          <div className="form f2 gpform">
            <label>University<input value={d.uni} maxLength={60} onChange={(e) => save({ uni: e.target.value })} placeholder="e.g. Oxford" /></label>
            <label>Course<input value={d.course} maxLength={60} onChange={(e) => save({ course: e.target.value })} placeholder="e.g. Engineering" /></label>
            <label style={{ gridColumn: "1/-1" }}>Why it matters to you<input value={d.why} maxLength={120} onChange={(e) => save({ why: e.target.value })} placeholder="In your own words" /></label>
            {goalName && <div><button className="pri" onClick={() => { setEdit(false); if (!d.since) save({ since: `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(today.slice(5, 7)) - 1]} ${today.slice(0, 4)}` }); }}>Done</button></div>}
          </div>
        ) : (
          <>
            <h2 className="gpgoal">{goalName}</h2>
            {d.why && <p className="gpwhy">“{d.why}”</p>}
            <button className="mini" style={{ padding: 0, minHeight: 32, justifySelf: "start" }} onClick={() => setEdit(true)}>Edit goal</button>
          </>
        )}

        <div className="gpscore"><b>{Math.round(p * 100)}%</b><span>painted</span>{done && delta > 0 && <span className="gpup">+{delta}% since your last visit</span>}</div>
        {deadline && days > 0 && <p className="gpcount"><b>{days} days</b> until {deadline.label} ({new Date(deadline.date + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}, 18:00 UK time)</p>}

        {next && (
          <div className="gpnext">
            <b>Next: {next.c.t}</b>
            <span>It paints the “{parts[nowPart].part.t}” part of your picture.</span>
            {next.c.href ? <Link href={next.c.href}>Open the tool →</Link> : <button className="mini" style={{ padding: 0 }} onClick={() => tick(`${parts[nowPart].part.id}.${next.c.id}`)}>I’ve done this</button>}
          </div>
        )}

        <ol className="gpparts">
          {parts.map((x, i) => (
            <li key={x.part.id} className={x.frac === 1 ? "done" : i === nowPart ? "now" : ""}>
              <details open={i === nowPart}>
                <summary><span>{x.part.t}</span><small>{x.frac === 1 ? "done" : `${x.done.filter((c) => c.on).length}/${x.done.length}`}</small></summary>
                {x.done.map(({ c, on, auto }) => (
                  <label key={c.id} className={`check${on ? " done" : ""}`}>
                    <input type="checkbox" checked={on} disabled={auto} onChange={() => tick(`${x.part.id}.${c.id}`)} />
                    <span>{c.t}{auto && <em> · from your tools</em>}{!on && c.href && <> · <Link href={c.href}>open</Link></>}</span>
                  </label>
                ))}
              </details>
            </li>
          ))}
        </ol>

        <div className="gpextras">
          {(!art || art.details) && <p className="gph">Your activities paint details into the picture</p>}
          <ul className="gpdet">
            {DETAILS.filter((x) => !art || art.details?.[x.k]).map((x) => {
              const has = details.includes(x.k);
              return <li key={x.k} className={has ? "on" : ""}>{has ? "✓" : "+"} {x.t} <span className="note">· {has ? "from your log" : `log ${x.k === "sport-arts" ? "a sport or art" : x.k === "other" ? "anything else" : `a ${x.k === "work" ? "work placement" : x.k === "volunteer" ? "volunteering role" : x.k}`}`}</span></li>;
            })}
          </ul>
          {!art && <>
            <p className="gph">Sky</p>
            <div className="row" role="radiogroup" aria-label="Sky" style={{ gap: 6 }}>
              {SKIES.map((s, i) => <button key={s} className="chip gpsky" role="radio" aria-checked={d.sky === i} aria-pressed={d.sky === i} onClick={() => save({ sky: i })}>{s}</button>)}
            </div>
          </>}
          {art && <p className="note">{art.credit}</p>}
        </div>
      </div>
    </div>
  );
}
