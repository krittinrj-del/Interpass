"use client";
// Per-user state (stamps, follows, saved posts, quiz answers, read log).
// MVP-0: localStorage. Next step: Supabase tables Stamp/Follow/Saved keyed by userId (brief §5),
// with this hook as the only call site to change.
import { useCallback, useSyncExternalStore } from "react";

export interface UserState {
  stamps: string[];          // Stamp.source: "post:3", "newsquiz:2026-w46", "mission:2026-11-16" — unique per user
  follows: number[];         // event ids
  saved: number[];           // post ids
  newsQuiz: Record<string, (number | null)[]>;
  readLog: Record<string, string>; // postId -> date first read (for weekly missions)
  tools: ToolsState;                 // the active child's tool data
  profiles: ChildProfile[];
  active: string;                    // id of the active profile ("" = none yet)
  toolsBy: Record<string, ToolsState>; // other children's tool data, by profile id
  signedIn?: string;                 // profile id of the student signed in on /my (this device only)
}
/** One child. Kept on this device only; a nickname is enough. */
export interface ChildProfile {
  id: string; name: string; year: string; curriculum: string; entry: string;
  countries: string[]; subjects: string[]; course: string; ielts?: { o: number; b: number };
  pin?: string; // SHA-256 of a 4-digit PIN for student sign-in on this device
}
/** Saved inputs for /tools, so a student finds their work where they left it. */
export interface TrackedApp { id: string; tpl: string; name: string; due: string; done: number[] }
export type Pri = "h" | "m" | "l" | "n";
/** A to-do on the My week board. kind "rev" counts towards the weekly revision goal; ref = subject or app id. */
export interface Task { id: string; title: string; date: string; time?: string; pri: Pri; done: boolean; kind: "rev" | "app" | "other"; ref?: string }
/** One mark on the plan-to-university timeline. m = month 0–11. */
export type TlKind = "school" | "exam" | "apply" | "test" | "activity" | "reading" | "other";
/** len = months the block covers (1 if missing); color = palette key overriding the type colour; icon = one emoji. */
export interface TlEvent { id: string; y: number; m: number; title: string; kind: TlKind; note?: string; done?: boolean; len?: number; color?: string; icon?: string; day?: number; ref?: string } // day = exact day of month; ref = official date it came from
/** How the timeline looks. Every field is optional so older saved timelines still work. */
export interface TlView { style?: "soft" | "bold" | "outline"; size?: "compact" | "roomy"; goals?: boolean; hide?: TlKind[]; hideDone?: boolean; kinds?: Partial<Record<TlKind, { name?: string; color?: string }>>; rows?: Record<string, string> }
export interface Timeline { title: string; route: string; yearNow: number; start: number; end: number; events: TlEvent[]; goals: Record<string, string>; view?: TlView }
export interface ToolsState {
  apps?: TrackedApp[];
  daily?: Record<string, number>;   // date -> chosen option
  plan?: { subs: string[]; date: string; hrs: number };
  cost?: { k: string; area: string; tu: number; lv: number; mo: number; rate: number };
  eng?: { o: number; b: number; extra: { name: string; o: number; b: number }[] };
  tasks?: Task[];
  goal?: number;                    // revision sessions a week
  fly?: { k: string; date: string; done: string[] }; // before-you-fly checklist
  labels?: Record<string, string>;  // date -> day label ("Exam day")
  notes?: Record<string, string>;   // date -> day note
  reminders?: { id: string; text: string }[]; // stay every day until ticked off
  habits?: { id: string; name: string; target: number }[]; // target = times a week
  habitLog?: Record<string, string[]>; // habit id -> dates done
  check?: Record<string, { m?: number; e?: number; w?: number }>; // date -> mood 0-4, energy 1-5, water glasses
  money?: Money;
  timeline?: Timeline;
  remind?: { time: string; notify: boolean }; // daily reminder time (Thai time)
  reading?: Record<string, "want" | "read">; // reading list book id -> shelf
  careers?: string[];               // career ids the student is interested in
  quiz?: { a: (number | null)[]; at: string }; // career quiz answers 0–4 per question
  parentNotes?: ParentNote[];       // 👍 and comments sent back by parents
  acts?: Activity[];                // Activity log
  ps?: { a: [string, string, string]; course?: string; check?: number[] }; // UCAS personal statement: answers to the three questions
  req?: { mode: "al" | "ib"; al: { s: string; g: string }[]; ib: { total: number; hl: { s: string; g: number }[] } }; // Course requirement checker
  dream?: { uni: string; course: string; why: string; sky: number; ticks: string[]; since?: string }; // "My goal" painting: the goal and checks ticked by hand ("part.check")
  essay?: { p: number; text: string }; // Common App essay: prompt index (-1 = none yet) and draft
  grade?: { mode: "al" | "ib"; al: string[]; offer: string; hl: number[]; sl: number[]; core: number; target: number; hlNeed: string };
}
/** A note from a parent: on one timeline block (ev) or a general message. r = reaction emoji, t = text. */
export interface ParentNote { id: string; from: string; at: string; ev?: string; title?: string; r?: string; t?: string; seen?: boolean }
/** One thing done beyond lessons, for the Activity log. Months are "yyyy-mm"; end "" = still going.
 *  sup = about the subject the student wants to study; star = in the Common App top 10; ref = where it came from ("book:<id>"). */
export type ActKind = "reading" | "course" | "project" | "competition" | "work" | "volunteer" | "sport-arts" | "leadership" | "other";
export interface Activity { id: string; kind: ActKind; title: string; org?: string; role?: string; start: string; end: string; hrs?: number; wks?: number; what: string; learned?: string; sup?: boolean; star?: boolean; ref?: string }
/** Monthly budget for a student abroad. Amounts are in the country's currency. */
export interface Money {
  k: string;
  income: { id: string; name: string; amt: number }[];
  bills: { id: string; name: string; amt: number; day: number; cat: string; paid: string[] }[]; // paid = months "yyyy-mm"
  spend: { id: string; amt: number; cat: string; date: string; note?: string }[];
}
const KEY = "ip-state-en-v1";
const EMPTY: UserState = { stamps: [], follows: [], saved: [], newsQuiz: {}, readLog: {}, tools: {}, profiles: [], active: "", toolsBy: {} };
let cache: UserState | null = null;
const subs = new Set<() => void>();

/** Set when a stamp was just earned in this page session, so the passport can animate it once. */
let freshStamp = false;
export const takeFreshStamp = () => { const f = freshStamp; freshStamp = false; return f; };

function load(): UserState {
  if (cache) return cache;
  try { cache = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { cache = EMPTY; }
  return cache!;
}
function save(next: UserState) {
  cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: keep in memory */ }
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  subs.add(f);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cache = null; f(); } };
  window.addEventListener("storage", onStorage);
  return () => { subs.delete(f); window.removeEventListener("storage", onStorage); };
};
const toggle = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

/** Adds a stamp; returns true if it is new. */
export function addStamp(source: string, extra?: Partial<UserState>) {
  const s = load();
  if (s.stamps.includes(source)) { if (extra) save({ ...s, ...extra }); return false; }
  freshStamp = true;
  save({ ...s, ...extra, stamps: [...s.stamps, source] });
  return true;
}

export function useUserState() {
  const state = useSyncExternalStore(subscribe, load, () => EMPTY);
  const markRead = useCallback((postId: number, today: string) => {
    const s = load();
    const readLog = s.readLog[postId] ? s.readLog : { ...s.readLog, [postId]: today };
    return addStamp(`post:${postId}`, { readLog });
  }, []);
  const toggleFollow = useCallback((id: number) => { const s = load(); save({ ...s, follows: toggle(s.follows, id) }); }, []);
  const toggleSaved = useCallback((id: number) => { const s = load(); save({ ...s, saved: toggle(s.saved, id) }); }, []);
  const answerQuiz = useCallback((quizId: string, i: number, j: number) => {
    const s = load(); const a = [...(s.newsQuiz[quizId] ?? [])]; a[i] = j;
    save({ ...s, newsQuiz: { ...s.newsQuiz, [quizId]: a } });
    return a;
  }, []);
  const setTool = useCallback(<K extends keyof ToolsState>(k: K, v: ToolsState[K]) => {
    const s = load(); save({ ...s, tools: { ...s.tools, [k]: v } });
  }, []);
  return { state, addStamp, markRead, toggleFollow, toggleSaved, answerQuiz, setTool };
}

/** Update one tool field from its latest saved value (safe inside timeouts). */
export function updateTool<K extends keyof ToolsState>(k: K, f: (v: ToolsState[K]) => ToolsState[K]) {
  const s = load(); save({ ...s, tools: { ...s.tools, [k]: f(s.tools[k]) } });
}
/** Update one tool field for any child, active or not. */
export function updateToolFor<K extends keyof ToolsState>(id: string, k: K, f: (v: ToolsState[K]) => ToolsState[K]) {
  const s = load();
  if (id === s.active) return updateTool(k, f);
  const cur = s.toolsBy[id] ?? {};
  save({ ...s, toolsBy: { ...s.toolsBy, [id]: { ...cur, [k]: f(cur[k]) } } });
}
/** Adds parents' notes to a child's page, replacing earlier copies of the same note. Returns how many are new. */
export function addParentNotes(id: string, notes: ParentNote[]) {
  let fresh = 0;
  updateToolFor(id, "parentNotes", (v) => {
    const old = v ?? [], ids = new Set(notes.map((n) => n.id));
    const same = (n: ParentNote) => old.find((o) => o.id === n.id && o.r === n.r && o.t === n.t);
    fresh = notes.filter((n) => !same(n)).length;
    return [...old.filter((o) => !ids.has(o.id)), ...notes.map((n) => same(n) ?? n)].slice(-200);
  });
  return fresh;
}
/** The active child's profile, or null. */
export function activeProfile(s: UserState) {
  return s.profiles.find((p) => p.id === s.active) ?? null;
}
/** Adds or updates a profile. A new profile becomes active; the first one keeps any tool data already entered. */
export function saveProfile(p: ChildProfile) {
  const s = load();
  if (s.profiles.some((x) => x.id === p.id)) return save({ ...s, profiles: s.profiles.map((x) => (x.id === p.id ? p : x)) });
  if (!s.profiles.length) return save({ ...s, profiles: [p], active: p.id });
  save({ ...s, profiles: [...s.profiles, p], active: p.id, tools: {}, toolsBy: { ...s.toolsBy, [s.active]: s.tools } });
}
export function switchProfile(id: string) {
  const s = load();
  if (id === s.active || !s.profiles.some((p) => p.id === id)) return;
  const toolsBy = { ...s.toolsBy, [s.active]: s.tools };
  const tools = toolsBy[id] ?? {};
  delete toolsBy[id];
  save({ ...s, active: id, tools, toolsBy });
}
/** Student sign-in on this device: makes the profile active and remembers who is signed in. */
export function signIn(id: string) { switchProfile(id); const s = load(); save({ ...s, signedIn: id }); }
export function signOut() { const s = load(); save({ ...s, signedIn: undefined }); }
export async function hashPin(pin: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("interpass:" + pin));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}
export function setPin(id: string, pin?: string) { const s = load(); save({ ...s, profiles: s.profiles.map((p) => (p.id === id ? { ...p, pin } : p)) }); }
export function removeProfile(id: string) {
  const s = load();
  const profiles = s.profiles.filter((p) => p.id !== id);
  const toolsBy = { ...s.toolsBy }; delete toolsBy[id];
  if (id !== s.active) return save({ ...s, profiles, toolsBy });
  const next = profiles[0]?.id ?? "";
  const tools = next ? toolsBy[next] ?? {} : {};
  if (next) delete toolsBy[next];
  save({ ...s, profiles, active: next, tools, toolsBy });
}

/** Today in Asia/Bangkok, recomputed on the client so SSG/ISR pages never show stale countdowns. */
export function useToday(serverToday: string) {
  return useSyncExternalStore(
    () => () => {},
    () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date()),
    () => serverToday,
  );
}

/** Hour of day in Thailand on the client; -1 during server render. */
export function useBangkokHour() {
  return useSyncExternalStore(
    () => () => {},
    () => +new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", hour: "2-digit", hourCycle: "h23" }).format(new Date()),
    () => -1,
  );
}

export const reducedMotion = () => {
  try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; }
};
/** Paper confetti (brief §14). No-op when the user prefers reduced motion. */
export function burst(host: HTMLElement | null, n: number) {
  if (!host || reducedMotion()) return;
  const cols = ["#e8562c", "#082449", "#f2b632", "#1f9a6b", "#2f6fde"];
  for (let i = 0; i < n; i++) {
    const el = document.createElement("i");
    el.className = "conf";
    const a = Math.random() * Math.PI * 2, d = 50 + Math.random() * 130;
    el.style.cssText = `background:${cols[i % 5]};--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d - 50}px;--rr:${Math.random() * 540 - 270}deg`;
    host.appendChild(el);
    setTimeout(() => el.remove(), 1300);
  }
}
