import Link from "next/link";
import { notFound } from "next/navigation";
import { ProfileBar } from "@/components/profile/ProfileBar";
import { PageShell } from "@/components/SiteNav";
import { DailyQuestion, type DailyQ } from "@/components/tools/DailyQuestion";
import { GradeCheck } from "@/components/tools/GradeCheck";
import { Planner } from "@/components/tools/Planner";
import { ActivityLog } from "@/components/tools/ActivityLog";
import { StatementPlanner } from "@/components/tools/StatementPlanner";
import { GoalPainting } from "@/components/tools/GoalPainting";
import { RequirementChecker } from "@/components/tools/RequirementChecker";
import { BeforeFly, type FlyData } from "@/components/tools/BeforeFly";
import { MoneyAbroad, type Currencies } from "@/components/tools/MoneyAbroad";
import { TestFinder, type AdmTest } from "@/components/tools/TestFinder";
import { ThaiTime, type Preset } from "@/components/tools/ThaiTime";
import { ToolIcon } from "@/components/tools/ToolIcon";
import { TLink, ViewReady } from "@/components/TLink";
import { Tracker } from "@/components/tools/Tracker";
import { TimelineTool } from "@/components/tools/TimelineTool";
import { MyWeek } from "@/components/week/MyWeek";
import { getEvents } from "@/lib/content";
import { todayBangkok } from "@/lib/dates";
import { TOOLS, toolBySlug } from "@/lib/tools-meta";
import templates from "../../../../../data/application-templates.json";
import adm from "../../../../../data/admissions-tests.json";
import quiz from "../../../../../data/quiz-daily.json";
import subjects from "../../../../../data/revision-subjects.json";
import fly from "../../../../../data/predeparture.json";
import cost from "../../../../../data/cost-presets.json";
import tariff from "../../../../../data/ucas-tariff-alevel.json";
import reading from "../../../../../data/reading-list.json";
import { Eyebrow } from "@/components/Eyebrow";

export const dynamicParams = false;
export const generateStaticParams = () => TOOLS.map((t) => ({ tool: t.slug }));
export async function generateMetadata({ params }: { params: Promise<{ tool: string }> }) {
  const t = toolBySlug((await params).tool);
  return t ? { title: t.title, description: t.short, alternates: { canonical: `/tools/${t.slug}` } } : {};
}

const tests = adm.tests as AdmTest[];
/** Deadlines with a published clock time, for the Thai-time converter. */
const presets: Preset[] = [
  { title: "UCAS deadline, 2027 entry", local: "2027-01-13T18:00", tz: "Europe/London", src: "https://www.ucas.com/events/2027-entry-deadline-for-all-undergraduate-courses-except-those-with-a-15-october-deadline-475546" },
  ...tests.filter((t) => t.id === "tmua").flatMap((t) => t.sittings.filter((s) => s.booking?.endsWith("18:00")).map((s) => ({
    title: `ESAT, TMUA, TARA: booking closes for the ${s.label}`, local: s.booking!, tz: "Europe/London", src: t.src[0].url,
  }))),
];

export default async function Page({ params }: { params: Promise<{ tool: string }> }) {
  const t = toolBySlug((await params).tool);
  if (!t) notFound();
  const today = todayBangkok();
  const body = {
    "my-week": <MyWeek serverToday={today} templates={templates} subjects={subjects} events={getEvents()} />,
    timeline: <TimelineTool serverToday={today} />,
    money: <MoneyAbroad currencies={Object.fromEntries(Object.entries(cost.countries).map(([k, c]) => [k, { cur: c.cur, sym: c.sym, rate: c.rate }])) as Currencies} serverToday={today} />,
    "before-you-fly": <BeforeFly data={fly as FlyData} serverToday={today} />,
    "activity-log": <ActivityLog serverToday={today} books={reading.books.map((b) => ({ id: b.id, title: b.title, author: b.author }))} />,
    goal: <GoalPainting serverToday={today} ucasMain={getEvents().find((e) => /UCAS main/.test(e.title))?.date} />,
    statement: <StatementPlanner />,
    requirements: <RequirementChecker />,
    applications: <Tracker templates={templates} serverToday={today} />,
    grades: <GradeCheck tariff={tariff as Record<string, number>} />,
    "thai-time": <ThaiTime presets={presets} serverToday={today} />,
    "admissions-tests": <TestFinder tests={tests} checked={adm.checked} entry={adm.entry} serverToday={today} />,
    revision: <Planner subjects={subjects} serverToday={today} />,
    "daily-question": <DailyQuestion questions={quiz as DailyQ[]} serverToday={today} />,
  }[t.slug];
  return (
    <PageShell current="tools">
      <header className="vhead band" style={{ viewTransitionName: `tc-${t.slug}` }}><div className="wrap">
        <ViewReady />
        <TLink href="/tools" className="crumb">← All tools</TLink>
        <Eyebrow trail="Tools" /><h1 className="thead"><ToolIcon d={t.icon} name={`ti-${t.slug}`} /><span style={{ viewTransitionName: `tt-${t.slug}` }}>{t.title}</span></h1>
        <p>{t.intro}</p>
      </div></header>
      <section className="band"><div className={`wrap toolpage${t.wide ? "" : " narrow"}`}>
        <ProfileBar />
        {body}
      </div></section>
      <section className="band alt"><div className="wrap">
        <h2 style={{ marginBottom: 14 }}>Other tools</h2>
        <div className="tmore">{TOOLS.filter((x) => x.slug !== t.slug).map((x) => (
          <Link key={x.slug} href={`/tools/${x.slug}`} className="tool small"><ToolIcon d={x.icon} /><span><b>{x.title}</b><br /><span className="note">{x.short}</span></span></Link>
        ))}</div>
      </div></section>
    </PageShell>
  );
}
