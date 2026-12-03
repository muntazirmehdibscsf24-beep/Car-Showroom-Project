import Link from "next/link";
import { SiteFrame } from "@/components/site-frame";
import { Studio } from "@/components/showroom/studio";
import { SketchfabViewer } from "@/components/showroom/sketchfab-viewer";
import { featuredExhibit } from "@/lib/showroom/featured-exhibit";

export default async function ShowroomPage({ searchParams }: PageProps<"/showroom">) {
  const { view } = await searchParams;
  const toyota = view === "toyota";

  return (
    <SiteFrame>
      <nav className="shell showroom-views" aria-label="Showroom collections">
        <Link href="/showroom" aria-current={!toyota ? "page" : undefined}>Featured 3D exhibit</Link>
        <Link href="/showroom?view=toyota" aria-current={toyota ? "page" : undefined}>Toyota showroom</Link>
      </nav>
      {toyota ? <Studio /> : (
        <section className="studio showroom-exhibit" aria-labelledby="exhibit-title">
          <div className="studio-top">
            <div>
              <p className="eyebrow"><span />Guest exhibit</p>
              <h1 id="exhibit-title">{featuredExhibit.name}</h1>
              <p>Interactive 3D model by {featuredExhibit.creator}.</p>
            </div>
          </div>
          <SketchfabViewer model={featuredExhibit} />
          <p className="small-note">Vehicle design credited to Porsche AG. This exhibit is for viewing only.</p>
        </section>
      )}
    </SiteFrame>
  );
}
