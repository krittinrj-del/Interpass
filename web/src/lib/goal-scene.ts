// An original pen-and-watercolour scene for the "My goal" painting: a domed university library on a square.
// This is a stand-in until commissioned artwork arrives (one painting per university, in layers).
// paint=false gives the pencil drawing the student starts from; paint=true gives the finished painting.
import type { ActKind } from "./store";

const TONES = [
  { sky: "#8fbfe6", sky2: "#cfe3f3", stone: "#e3b274", shade: "#b98451", dome: "#8ea3b8", ground: "#d9b48a" }, // clear morning
  { sky: "#f0b884", sky2: "#f7dcc0", stone: "#eab06a", shade: "#c07d45", dome: "#9a94a8", ground: "#e2b383" }, // golden hour
  { sky: "#a596d4", sky2: "#eab8c9", stone: "#d79c70", shade: "#a8704f", dome: "#7f86a8", ground: "#caa088" }, // dusk
  { sky: "#b5c6d8", sky2: "#e6edf3", stone: "#dcc29c", shade: "#a99272", dome: "#a7b4c2", ground: "#e9e6e2" }, // winter
];

function rand(seed: number) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296; }

const person = (x: number, b: number, coat: string, flip = 1, extra = "") => `
  <g class="w">
    <path fill="${coat}" stroke="${coat}" d="M${x - 9} ${b - 50} Q${x} ${b - 56} ${x + 9} ${b - 50} L${x + 8} ${b - 24} L${x - 8} ${b - 24} Z"/>
    <path fill="#5a6a86" stroke="#5a6a86" d="M${x - 8} ${b - 25} L${x + 8} ${b - 25} L${x + 6} ${b} L${x + 1} ${b} L${x} ${b - 14} L${x - 1} ${b} L${x - 6} ${b} Z"/>
    <circle cx="${x}" cy="${b - 60}" r="7.5" fill="#e9c4a2" stroke="#e9c4a2"/>
  </g>
  <g class="i">
    <circle cx="${x}" cy="${b - 60}" r="7.5"/>
    <path d="M${x - 9} ${b - 50} Q${x} ${b - 56} ${x + 9} ${b - 50} L${x + 8} ${b - 24} L${x - 8} ${b - 24} Z M${x - 6} ${b - 24} L${x - 6} ${b} M${x + 6} ${b - 24} L${x + 6 * flip} ${b} M${x - 9} ${b - 48} L${x - 12} ${b - 28} M${x + 9} ${b - 48} L${x + 12} ${b - 28}"/>
    ${extra}
  </g>`;

const DETAIL: Record<ActKind, (t: typeof TONES[number]) => string> = {
  reading: () => `<g class="w"><path fill="#9b6b43" stroke="#9b6b43" d="M140 806h120v8H140z"/></g>
    <g class="i"><path d="M140 806h120M140 814h120M148 814v22M252 814v22M146 796h108"/></g>
    ${person(200, 806, "#c0504d", 1, `<path d="M190 770l10-4 10 4v10l-10-4-10 4z"/>`)}`,
  volunteer: () => person(400, 842, "#4f7cc2") + person(426, 846, "#e0a63a", -1) + person(452, 842, "#6b9e5a"),
  "sport-arts": () => `<g class="i" stroke-width="1.6"><circle cx="652" cy="826" r="19"/><circle cx="712" cy="826" r="19"/>
    <path d="M652 826l20-30h28l12 30M672 796l12 30 16-30M668 790h12M700 796l-4-10h10"/></g>
    <g class="w"><path fill="none" stroke="#c0504d" stroke-width="3" d="M672 796l12 30 16-30"/></g>`,
  course: () => person(330, 830, "#8a6bb8", 1, `<path d="M318 786h12v14h-12z"/>`),
  work: () => person(566, 846, "#3f5f7f", -1, `<path d="M576 812h12v12h-12zM578 812v-4h8v4"/>`),
  competition: () => `<g class="i"><path d="M450 84V44"/></g><g class="w"><path fill="#d9443b" stroke="#d9443b" d="M451 45l30 8-30 9z"/></g><g class="i"><path d="M451 45l30 8-30 9"/></g>`,
  project: () => `<g class="w"><path fill="#e0a63a" stroke="#e0a63a" d="M742 160l22 30-22 32-20-32z"/><path fill="#d9443b" stroke="#d9443b" d="M742 160l22 30h-42z"/></g>
    <g class="i"><path d="M742 160l22 30-22 32-20-32zM722 190h42M742 160v62M742 222q-20 60 8 110t-40 120"/></g>`,
  leadership: () => `<g class="w"><path fill="#4f7cc2" stroke="#4f7cc2" d="M706 600h40v66l-20-12-20 12z"/></g><g class="i"><path d="M700 598h52M706 600v66l20-12 20 12v-66"/></g>`,
  other: () => `<g class="i" stroke-width="1.5"><path d="M190 214q8-8 14 0q6-8 14 0M236 196q7-7 12 0q5-7 12 0M262 226q6-6 10 0q4-6 10 0M300 204q5-5 9 0q4-5 9 0"/></g>`,
};

export function goalSceneSvg({ paint, details, sky, seed }: { paint: boolean; details: ActKind[]; sky: number; seed: number }) {
  const t = TONES[sky] ?? TONES[0];
  const r = rand(seed);
  const ink = paint ? "#3b3236" : "#77727a";
  // sky: loose washes with white paper left between them, placed a little differently for each student
  const clouds = Array.from({ length: 9 }, (_, i) => {
    const x = 60 + (i % 5) * 180 + r() * 70, y = 70 + Math.floor(i / 5) * 150 + r() * 90, w = 90 + r() * 110, h = 40 + r() * 45;
    return `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${i % 3 ? t.sky : t.sky2}" stroke="${t.sky}"/>`;
  }).join("");
  const rails = Array.from({ length: 76 }, (_, i) => `M${122 + i * 9} 694v42`).join("");
  const cobbles = Array.from({ length: 46 }, () => { const x = 40 + r() * 820, y = 760 + r() * 120; return `M${x.toFixed(0)} ${y.toFixed(0)}q6 -4 12 0`; }).join("");
  const cols = [300, 344, 396, 450, 504, 556, 600].map((x) => `M${x - 3} 372V512M${x + 3} 372V512`).join("");
  const wins = [322, 370, 423, 477, 530, 578].map((x) => `M${x - 9} 474V428h18V474ZM${x - 12} 428l12-10 12 10`).join("");
  const rust = Array.from({ length: 9 }, (_, i) => `M258 ${540 + i * 20}H642`).join("");
  const gwin = [92, 140, 188, 236].map((x) => `M${x} 628v-30q11-16 22 0v30zM${x} 690v-30q11-16 22 0v30z`).join("");
  const rwin = [652, 700, 748, 796].map((x) => `M${x} 600h22v30h-22zM${x} 650h22v30h-22z`).join("");
  const pinn = [644, 712, 780, 846].map((x) => `M${x - 8} 570L${x} 512L${x + 8} 570`).join("");
  const crenel = "M66 572" + Array.from({ length: 10 }, (_, i) => `h10v-14h10v14`).join("") + "H274";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="0 0 900 900">
<defs>
  <filter id="rough"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="${seed % 97}"/><feDisplacementMap in="SourceGraphic" scale="2.6"/></filter>
  <filter id="wash" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="0.014" numOctaves="3" seed="${(seed >> 3) % 97}" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="16" result="d"/>
    <feGaussianBlur in="d" stdDeviation="0.7" result="b"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="5" result="g"/>
    <feColorMatrix in="g" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -0.9 1.12" result="ga"/>
    <feComposite in="b" in2="ga" operator="in"/>
  </filter>
  <filter id="paper"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3"/><feColorMatrix type="matrix" values="0 0 0 0 0.45 0 0 0 0 0.38 0 0 0 0 0.3 0 0 0 0.09 0"/></filter>
  <style>.i{fill:none;stroke:${ink};stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.i2{fill:none;stroke:${ink};stroke-width:.8;opacity:.55}.w *{fill-opacity:.82;stroke-width:3;stroke-opacity:.45}</style>
</defs>
<rect width="900" height="900" fill="#fbf7ee"/>
${paint ? `<g filter="url(#wash)" opacity=".85" class="w">${clouds}</g>
<g filter="url(#wash)" class="w" transform="translate(5 -4)">
  <path fill="${t.ground}" stroke="${t.shade}" opacity=".55" d="M40 726H860L840 850Q640 880 450 860Q240 885 60 850Z"/>
  <path fill="${t.shade}" stroke="${t.shade}" opacity=".5" d="M250 730H700L760 790H300Z"/>
  <path fill="${t.stone}" stroke="${t.shade}" d="M66 572H274V724H66Z"/>
  <path fill="${t.stone}" stroke="${t.shade}" d="M630 570H858V724H630Z"/>
  <path fill="${t.stone}" stroke="${t.shade}" d="M255 520H645V724H255Z"/>
  <path fill="${t.shade}" stroke="${t.shade}" opacity=".55" d="M520 524H645V724H520Z"/>
  <path fill="${t.stone}" stroke="${t.shade}" d="M290 362H610V520H290Z"/>
  <path fill="${t.shade}" stroke="${t.shade}" opacity=".5" d="M520 362H610V520H520Z"/>
  <path fill="${t.dome}" stroke="${t.dome}" d="M300 338C300 232 380 182 450 180C520 182 600 232 600 338Z"/>
  ${sky === 3 ? `<path fill="#ffffff" stroke="#ffffff" d="M330 268C360 210 420 186 450 184C480 186 540 210 570 268C520 250 380 250 330 268Z"/>` : ""}
  <path fill="${t.stone}" stroke="${t.shade}" d="M424 132H476V180H424Z"/>
  <path fill="${t.dome}" stroke="${t.dome}" d="M420 132Q450 100 480 132Z"/>
  <path fill="#5b4a44" stroke="#5b4a44" opacity=".6" d="${wins}"/>
  <path fill="#5b4a44" stroke="#5b4a44" opacity=".55" d="M300 720V655Q330 618 360 655V720ZM420 720V655Q450 618 480 655V720ZM540 720V655Q570 618 600 655V720Z"/>
  <path fill="#5b4a44" stroke="#5b4a44" opacity=".45" d="${gwin}${rwin}"/>
  <ellipse cx="450" cy="372" rx="168" ry="14" fill="${t.shade}" stroke="${t.shade}" opacity=".5"/>
  <ellipse cx="450" cy="532" rx="196" ry="16" fill="${t.shade}" stroke="${t.shade}" opacity=".5"/>
  <path fill="#4b5a70" stroke="#4b5a70" opacity=".35" d="M500 190C560 220 596 270 600 338H520C520 280 512 230 500 190Z"/>
  <path fill="${t.shade}" stroke="${t.shade}" opacity=".35" d="M640 600H858V724H640Z"/>
  <ellipse cx="120" cy="560" rx="90" ry="80" fill="#8fae6a" stroke="#6f9150"/><ellipse cx="70" cy="610" rx="60" ry="64" fill="#7aa05a" stroke="#5f8a4a"/>
  <ellipse cx="190" cy="610" rx="60" ry="58" fill="#9cba74" stroke="#6f9150"/><path fill="#7b5a3d" stroke="#7b5a3d" d="M118 640h10v84h-10z"/>
  <ellipse cx="872" cy="640" rx="40" ry="60" fill="#8fae6a" stroke="#6f9150"/>
</g>` : ""}
<g filter="url(#rough)">
  <g class="i">
    <path d="${crenel}V724M66 572V724"/><path d="${pinn}M630 570H858V724M630 570V724"/>
    <path d="M255 724V520M645 724V520"/><ellipse cx="450" cy="520" rx="200" ry="28"/>
    <path d="M290 520V362M610 520V362"/><ellipse cx="450" cy="362" rx="172" ry="24"/><ellipse cx="450" cy="338" rx="166" ry="20"/>
    <path d="M300 338C300 232 380 182 450 180C520 182 600 232 600 338"/>
    <path d="M450 180C420 230 405 290 404 336M450 180C480 230 495 290 496 336M450 180C385 220 352 280 346 334M450 180C515 220 548 280 554 334"/>
    <path d="M424 180V132H476V180M420 132Q450 100 480 132ZM450 102V84"/><circle cx="450" cy="81" r="3"/>
    <path d="${wins}"/>
    <path d="M300 724V655Q330 618 360 655V724M420 724V655Q450 618 480 655V724M540 724V655Q570 618 600 655V724"/>
    <path d="${gwin}${rwin}"/>
    <path d="M110 694H790M110 700H790"/>
    <path d="M20 724H880"/>
    <path d="M60 640q-30-60 20-100q10-50 70-40q50-10 70 40q40 30 20 80q-10 50-60 50q-20 20-60 10q-60 10-60-40zM118 650V724M128 650V724"/>
    <path d="M836 600q10-40 40-30q30 20 20 60q10 50-40 60q-30-10-20-90z"/>
  </g>
  <g class="i2"><path d="${cols}"/><path d="${rust}"/><path d="${rails}"/><path d="${cobbles}"/>
    <path d="M506 200q40 40 52 130M522 212q36 40 44 120M538 226q30 40 36 106M554 244q22 36 26 90"/>
    <path d="M300 692q30-26 60 0M420 692q30-26 60 0M540 692q30-26 60 0" stroke-width="2"/>
    <path d="M528 380l60 60M528 410l60 60M528 440l60 60M528 470l50 50M560 380l40 40M540 560l90 90M540 600l90 90M560 540l80 80"/></g>
</g>
${details.map((k) => `<g filter="url(#rough)">${DETAIL[k](t).replace(/class="w"/g, paint ? 'class="w" filter="url(#wash)"' : 'class="w" opacity="0"')}</g>`).join("")}
<rect width="900" height="900" filter="url(#paper)"/>
</svg>`;
}
