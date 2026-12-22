// The /tools pages (client-safe).
export type StageKey = "plan" | "exams" | "apply" | "abroad";
export interface ToolMeta { slug: string; title: string; short: string; intro: string; wide?: boolean; icon: string; stage: StageKey }

/** The /tools hub groups tools by where the student is in the journey. */
export const STAGES: { key: StageKey; title: string; when: string; text: string }[] = [
  { key: "plan", title: "Plan ahead", when: "Year 9 onwards", text: "Map the years to university and keep each week on track." },
  { key: "exams", title: "Exams and tests", when: "Year 10–13", text: "Revise for school exams and find the admissions tests your course asks for." },
  { key: "apply", title: "Apply", when: "Year 12–13", text: "Track every application, check grades against offers, and never miss a deadline." },
  { key: "abroad", title: "Go abroad", when: "After your offer", text: "Get ready to fly, then manage money in your first months away." },
];
export const TOOLS: ToolMeta[] = [
  { slug: "my-week", title: "My week", short: "This week at a glance: tasks, revision goal, habits and what’s next.", intro: "Plan each day, tick tasks off, and carry unfinished ones to today with one tap.", wide: true, icon: "M4 7l2 2 3-3M12 8h8M4 15l2 2 3-3M12 16h8", stage: "plan" },
  { slug: "timeline", title: "Timeline to university", short: "Your plan year by year, from now to the first term at university.", intro: "Start from an IGCSE, IB or US template, then make it yours: drag and stretch blocks, pick colours and icons, rename types. Print it or add it to your calendar.", wide: true, icon: "M3 6h18M3 12h18M3 18h18M7 4v4M15 10v4M10 16v4", stage: "plan" },
  { slug: "applications", title: "Application tracker", short: "A checklist and deadline countdown for every application.", intro: "Add each university or scholarship, tick off the steps, and see how many days are left.", icon: "M4 5h16v14H4zM8 9h8M8 13h5", stage: "apply" },
  { slug: "grades", title: "Grades vs offer", short: "Check A-Level or IB grades against an offer.", intro: "A-Level offers are checked grade by grade; IB offers by total and HL grades.", icon: "M5 19V9M12 19V5M19 19v-7", stage: "apply" },
  { slug: "thai-time", title: "Deadline in Thai time", short: "Convert UK, US and other deadlines to Thai time.", intro: "Pick the deadline and its time zone to see the date and time in Thailand.", icon: "M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16zM12 8v4l3 2", stage: "apply" },
  { slug: "admissions-tests", title: "Admissions test finder", short: "ESAT, TMUA, TARA, LNAT and UCAT dates and who asks for them.", intro: "UK admissions tests for 2027 entry, with booking deadlines in Thai time.", wide: true, icon: "M6 4h9l3 3v13H6zM9 11h6M9 15h6", stage: "exams" },
  { slug: "revision", title: "Revision planner", short: "A week-by-week plan that works back from exam day.", intro: "Pick subjects and hours a week. The last 3 weeks are past papers in every subject.", wide: true, icon: "M5 6h14v13H5zM5 10h14M9 4v4M15 4v4", stage: "exams" },
  { slug: "before-you-fly", title: "Before you fly", short: "A pre-departure checklist from 3 months out to the day you land.", intro: "Pick the country and flight date. Each step shows when it should be done.", icon: "M3 11l18-7-7 18-2-8-9-3z", stage: "abroad" },
  { slug: "money", title: "Money abroad", short: "A monthly budget for students abroad: bills, spending and what’s left.", intro: "Log money in, monthly bills and day-to-day spending. See what’s left and where it went.", wide: true, icon: "M4 7h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4zM4 7V6a2 2 0 0 1 2-2h11M16 13h.01", stage: "abroad" },
  { slug: "daily-question", title: "Question of the day", short: "One question a day. Answer to earn a stamp.", intro: "A new question every day in Thailand time. Keep a streak going.", icon: "M9 9a3 3 0 1 1 4 2.8c-.6.3-1 .9-1 1.6V15M12 18h.01", stage: "plan" },
];
export const toolBySlug = (s: string) => TOOLS.find((t) => t.slug === s);
