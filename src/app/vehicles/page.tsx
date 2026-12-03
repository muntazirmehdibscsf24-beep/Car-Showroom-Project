import { SiteFrame, PageIntro } from "@/components/site-frame";
import { Catalog } from "@/components/catalog";
export default function VehiclesPage() {
  return (
    <SiteFrame>
      <div className="shell page-space">
        <PageIntro
          eyebrow="The Toyota collection"
          title="Engineered for your world."
          text="Five distinct personalities. One extraordinary journey ahead."
        />
        <Catalog />
      </div>
    </SiteFrame>
  );
}
