import { ProfileBar } from "@/components/profile/ProfileBar";
import { PageShell } from "@/components/SiteNav";
import { ViewReady } from "@/components/TLink";
import { ToolsHub } from "@/components/tools/ToolsHub";
import { todayBangkok } from "@/lib/dates";
import adm from "../../../../data/admissions-tests.json";
import { Eyebrow } from "@/components/Eyebrow";

export const metadata = {
  title: "Study abroad tools",
  description: "Free tools for Thai international-school students: a timeline to university, application tracker, A-Level and IB grade checker, deadlines in Thai time, admissions test finder, revision planner, a weekly planner, a pre-departure checklist, a budget for students abroad and a daily question.",
  alternates: { canonical: "/tools" },
};

export default function Page() {
  const jan = adm.tests[0].sittings.find((s) => s.label === "January sitting")!;
  return (
    <PageShell current="tools">
      <header className="vhead band"><div className="wrap">
        <Eyebrow trail="Tools" /><h1>Study abroad <em>tools</em></h1>
        <p>Free tools in the order you need them, following the application timeline for the UK, the US or the IB Diploma. Your work is saved on this device, separately for each child.</p>
      </div></header>
      <section className="band"><div className="wrap" style={{ display: "grid", gap: 20 }}>
        <ProfileBar />
        <ViewReady />
        <ToolsHub serverToday={todayBangkok()} testDeadline={jan.booking!.slice(0, 10)} />
      </div></section>
    </PageShell>
  );
}
