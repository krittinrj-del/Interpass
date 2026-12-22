import scholarships from "../../../../data/scholarships.json";
import competitions from "../../../../data/competitions.json";
import { Camps } from "@/components/Camps";
import { PageShell } from "@/components/SiteNav";
import { CTRY, getCamps } from "@/lib/content";
import type { Country } from "@/lib/types";
import { Eyebrow } from "@/components/Eyebrow";

export const metadata = { title: "Summer camps, scholarships and competitions", description: "Summer programmes from official university and school websites, plus scholarships and competitions for international-school students." };

export default function Page() {
  return (
    <PageShell current="explore">
      <header className="vhead band"><div className="wrap"><Eyebrow trail="Explore" /><h1>Summer camps, <em>scholarships</em> and competitions</h1>
        <p>Programmes from each institution’s official website. Filter by country, age and budget, then apply on the official page.</p></div></header>
      <section className="band"><div className="wrap">
        <div className="sec" id="camps"><h2>Summer camps</h2><span className="note">From each institution’s official website, checked 20 Nov 2026 · baht prices are estimates · where the next year isn’t announced, the latest round is shown</span></div>
        <Camps camps={getCamps()} countries={CTRY} />
      </div></section>
      <section className="band alt"><div className="wrap two">
        <div className="panel" id="scholarships"><h2>Scholarships</h2>
          {(scholarships as { n: string; k: Country; d: string; u: string }[]).map((s) => (
            <div className="res" key={s.n}><div><b>{s.n}</b> <span className="note">· {CTRY[s.k]}</span><br /><span className="note">{s.d}</span></div><a className="lnk" href={s.u} target="_blank" rel="noopener">Details ↗</a></div>
          ))}</div>
        <div className="panel" id="competitions"><h2>Competitions that strengthen an application</h2><p className="note">2027 closing dates not yet officially announced</p>
          {(competitions as { n: string; d: string; w: string; u: string }[]).map((s) => (
            <div className="res" key={s.n}><div><b>{s.n}</b><br /><span className="note">{s.d} · {s.w}</span></div><a className="lnk" href={s.u} target="_blank" rel="noopener">Details ↗</a></div>
          ))}</div>
      </div></section>
    </PageShell>
  );
}
