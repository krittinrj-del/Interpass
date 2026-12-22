// The /tools hub follows the application timeline of each route (UK A-Level, US, IB Diploma).
// Each step says when it happens, what to do, which official dates fall in it, and which tools help.
// Steps are placed by school year (UK Year numbers; Grade = Year − 1) and month, with the year starting in September.
import events from "../../../data/events.json";

export type RouteKey = "uk" | "us" | "ib";
export interface RouteStep {
  id: string;
  at: [year: number, month: number]; // UK Year number and 0-based month the step starts
  when: string;
  title: string;
  todo: string[];
  tools: string[]; // tool slugs, most useful first
  dates?: { tag: string; re: RegExp }; // official dates from data/events.json shown in this step
  end?: [year: number, month: number]; // where its official dates stop, when a later step overlaps it (default: the next step's start)
  links?: { href: string; label: string }[]; // other InterPass pages that help in this step
}
const READING = { href: "/reading", label: "Reading list" };
const COMPS = { href: "/explore#competitions", label: "Competitions" };
const CAMPS = { href: "/explore#camps", label: "Summer programmes" };
const SCHOL = { href: "/explore#scholarships", label: "Scholarships" };
const INTERVIEW_TODO = ["Oxford and Cambridge interview most shortlisted applicants in December", "Medical schools interview between December and March: check each one", "Re-read what you wrote and logged, and be ready to talk about it"];
export interface Route { key: RouteKey; name: string; short: string; steps: RouteStep[] }

export const ROUTES: Route[] = [
  {
    key: "uk", name: "UK · A-Level", short: "IGCSE → A-Level → UCAS",
    steps: [
      { id: "plan", at: [9, 8], when: "Year 9–10", title: "Plan the years ahead", tools: ["timeline", "activity-log", "my-week", "daily-question"], links: [READING, COMPS],
        todo: ["Sketch your plan from now to university", "Build a weekly routine: school work, reading, one activity", "Try short courses or competitions in subjects you like, and log them"] },
      { id: "igcse", at: [11, 0], when: "Year 11 · Jan–Jun", title: "IGCSE exams and A-Level choices", tools: ["revision", "timeline"],
        todo: ["Revise with a plan that works back from exam day", "Choose A-Level subjects that your target courses ask for"] },
      { id: "prepare", at: [12, 8], when: "Year 12", title: "Choose courses and book tests", tools: ["requirements", "admissions-tests", "activity-log", "statement"], links: [COMPS, CAMPS, READING],
        todo: ["Read, build or enter something beyond the syllabus in your subject, and log it", "Shortlist courses and check their entry requirements", "Find out which admissions test your course asks for (UCAT is taken in the summer before Year 13)", "Take IELTS or another English test if your offers will ask for one", "Start notes for your personal statement in the summer"] },
      { id: "apply", at: [13, 8], end: [13, 1], when: "Year 13 · Sep–Jan", title: "Apply through UCAS", tools: ["statement", "applications", "thai-time", "admissions-tests"], dates: { tag: "uk", re: /UCAS main/ },
        todo: ["Oxford, Cambridge and most medicine, dentistry and veterinary courses close on 15 October at 18:00 UK time", "Sit ESAT, TMUA or LNAT if your course needs it", "Send everything else by the main UCAS deadline in January"] },
      { id: "interview", at: [13, 10], when: "Year 13 · Nov–Mar", title: "Interviews", tools: ["activity-log", "applications"], links: [READING], todo: INTERVIEW_TODO },
      { id: "offers", at: [13, 1], when: "Year 13 · Feb–Jun", title: "Offers and A-Level exams", tools: ["grades", "revision"], dates: { tag: "uk", re: /UCAS Extra/ },
        todo: ["Reply to your offers by the date UCAS gives you", "Check your predicted grades against each offer", "A-Level exams run in May and June"] },
      { id: "go", at: [13, 6], when: "Jul–Sep", title: "Results, visa and leaving", tools: ["grades", "before-you-fly", "money"], dates: { tag: "uk", re: /A Level results|Student visa/ }, links: [SCHOL],
        todo: ["Results day confirms your place", "Apply for the Student visa once your university sends a CAS", "Plan the move and your first months' budget"] },
    ],
  },
  {
    key: "us", name: "US · AP / SAT", short: "Grades 9–12 → Common App",
    steps: [
      { id: "plan", at: [10, 8], when: "Grade 9–10", title: "Plan the years ahead", tools: ["timeline", "activity-log", "my-week", "daily-question"], links: [COMPS, READING],
        todo: ["Sketch your plan from now to university", "Keep grades steady: US colleges read every year from Grade 9", "Pick a few activities and go deeper each year"] },
      { id: "ap", at: [11, 8], when: "Grade 10–11", title: "AP courses and test practice", tools: ["revision", "timeline"],
        todo: ["AP exams are in May each year", "Try a practice SAT or PSAT to see where you stand"] },
      { id: "list", at: [12, 8], when: "Grade 11", title: "SAT and a college list", tools: ["applications", "activity-log", "revision"], dates: { tag: "us", re: /SAT test day/ }, links: [CAMPS, SCHOL],
        todo: ["Take the SAT (many students sit it twice). Many selective colleges require SAT or ACT scores again: check each college", "Build a list of reach, match and likely colleges", "Use the summer for a programme, project or job"] },
      { id: "early", at: [12, 7], when: "Grade 12 · Aug–Nov", title: "Common App and early rounds", tools: ["statement", "activity-log", "applications", "thai-time"],
        todo: ["Common App opens on 1 August: your Activities list comes from your activity log", "Early Decision and Early Action deadlines are often 1 or 15 November: check each college", "Ask teachers for recommendations early"] },
      { id: "regular", at: [13, 11], when: "Grade 12 · Dec–Jan", title: "Early results and Regular Decision", tools: ["applications", "thai-time"],
        todo: ["Early results usually arrive in mid-December", "Most Regular Decision deadlines fall in early January", "Deadlines are US time: check them in Thai time"] },
      { id: "decide", at: [13, 2], when: "Grade 12 · Mar–May", title: "Decisions and AP exams", tools: ["applications", "revision"], links: [SCHOL],
        todo: ["Decisions arrive from March to early April", "Choose one college by 1 May", "Sit your last AP exams in May"] },
      { id: "go", at: [13, 5], when: "Jun–Aug", title: "Visa and leaving", tools: ["before-you-fly", "money"],
        todo: ["Your college sends an I-20; then book an F-1 visa interview at the US Embassy in Bangkok", "Plan the move and your first months' budget"] },
    ],
  },
  {
    key: "ib", name: "IB Diploma", short: "MYP or IGCSE → IB → UK, US and more",
    steps: [
      { id: "plan", at: [9, 8], when: "Year 9–10", title: "Plan the years ahead", tools: ["timeline", "activity-log", "my-week", "daily-question"], links: [READING, COMPS],
        todo: ["Sketch your plan from now to university", "Build a weekly routine: school work, reading, one activity", "Try short courses or competitions in subjects you like, and log them"] },
      { id: "choose", at: [11, 0], when: "Year 11 · Jan–Jun", title: "Choose IB subjects", tools: ["grades", "revision"],
        todo: ["Choose 3 Higher Level and 3 Standard Level subjects", "Check which HL subjects your target courses ask for", "Revise for MYP or IGCSE exams"] },
      { id: "dp1", at: [12, 8], when: "IB Year 1", title: "Extended Essay, IAs and tests", tools: ["requirements", "admissions-tests", "activity-log", "statement"], links: [COMPS, CAMPS, READING],
        todo: ["Pick an Extended Essay topic and keep internal assessments on schedule", "Your school sets predicted grades before you apply", "Book any admissions test your course needs"] },
      { id: "apply", at: [13, 8], end: [13, 1], when: "IB Year 2 · Sep–Jan", title: "Apply (UK, US or both)", tools: ["statement", "applications", "activity-log", "thai-time"], dates: { tag: "uk", re: /UCAS main/ },
        todo: ["UCAS: 15 October for Oxford, Cambridge and most medicine; January for everything else", "US: early rounds in November, Regular Decision in early January. Many selective colleges require SAT or ACT scores again", "Check Singapore and other deadlines too"] },
      { id: "interview", at: [13, 10], when: "IB Year 2 · Nov–Mar", title: "Interviews", tools: ["activity-log", "applications"], links: [READING], todo: INTERVIEW_TODO },
      { id: "exams", at: [13, 1], when: "IB Year 2 · Feb–May", title: "Offers and IB exams", tools: ["grades", "revision"], dates: { tag: "ib", re: /IB May .*exams/ },
        todo: ["Offers ask for a points total and often HL grades", "Finish internal assessments and the Extended Essay", "Revise for the May exams"] },
      { id: "go", at: [13, 6], when: "Jul–Sep", title: "Results, visa and leaving", tools: ["grades", "before-you-fly", "money"], dates: { tag: "ib", re: /IB May results/ }, links: [SCHOL],
        todo: ["Results confirm your place", "Apply for your student visa", "Plan the move and your first months' budget"] },
    ],
  },
];

/** Months since the start of Year 0, with each school year starting in September. */
const pos = (year: number, month: number) => year * 12 + ((month + 4) % 12);

/** Where step i stops: its own end, else the next step's start. */
const stepEnd = (route: Route, i: number) => { const s = route.steps[i]; return s.end ? pos(...s.end) : i + 1 < route.steps.length ? pos(...route.steps[i + 1].at) : Infinity; };

/** Index of the step a student in `year` (UK Year number) is in on `today`; -1 before the first step. */
export function currentStep(route: Route, year: number, today: string) {
  if (!year) return -1;
  const now = pos(year, Number(today.slice(5, 7)) - 1);
  // the earliest step still open, so an overlapping later step (interviews) does not hide the main UCAS deadline
  const open = route.steps.findIndex((s, i) => pos(...s.at) <= now && now < stepEnd(route, i));
  if (open >= 0) return open;
  let at = -1;
  route.steps.forEach((s, i) => { if (pos(...s.at) <= now) at = i; });
  return at;
}

/** Route that suits a profile: IB curricula → ib, AP/US → us, otherwise uk. */
export function routeForProfile(curriculum?: string, countries: string[] = []): RouteKey {
  if (/IB/.test(curriculum ?? "")) return "ib";
  if (/AP|US/.test(curriculum ?? "") || (countries.includes("us") && !countries.includes("uk"))) return "us";
  return "uk";
}

/** Upcoming official dates for step `i` (from data/events.json), soonest first.
 *  With a known year, each date is placed on the student's own timeline and shown only in the step it falls in,
 *  so a Year 12 student is not shown this year's Year 13 deadlines. Without a year, dates are those for students applying now. */
export function stepDates(route: Route, i: number, today: string, year: number, max = 2) {
  const step = route.steps[i];
  if (!step.dates) return [];
  const { tag, re } = step.dates;
  const from = pos(...step.at), to = stepEnd(route, i);
  const nowPos = year ? pos(year, Number(today.slice(5, 7)) - 1) : 0;
  const todayMonths = Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7)) - 1;
  const fits = (d: string) => {
    if (!year) return true;
    const at = nowPos + (Number(d.slice(0, 4)) * 12 + Number(d.slice(5, 7)) - 1 - todayMonths);
    return at >= from && at < to;
  };
  return events.filter((e) => e.tag === tag && re.test(e.title) && e.date >= today && fits(e.date)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, max);
}
