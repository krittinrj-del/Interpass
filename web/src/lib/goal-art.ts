// Commissioned paintings for "My goal". Each entry is one finished watercolour (square, about 1500px) that the
// artist owns or has licensed to InterPass. The pencil stage is made from it in the browser, so one file is enough.
// Optional detail layers are transparent PNGs the same size, one per activity kind, painted by the same artist.
// Until a university has a painting here, the page falls back to the drawn stand-in in goal-scene.ts.
import type { ActKind } from "./store";

export interface GoalArt { id: string; match: RegExp; src: string; credit: string; details?: Partial<Record<ActKind, string>> }

export const GOAL_ART: GoalArt[] = [
  { id: "oxford", match: /oxford/i, src: "/goal-art/oxford.jpg", credit: "Illustration made for InterPass" },
  // { id: "oxford", match: /oxford/i, src: "/goal-art/oxford.jpg", credit: "Painted for InterPass by …", details: { reading: "/goal-art/oxford-reading.png" } },
];

export const artFor = (uni: string) => GOAL_ART.find((a) => a.match.test(uni));
