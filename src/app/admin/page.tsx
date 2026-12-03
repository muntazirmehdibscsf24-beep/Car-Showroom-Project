import { SiteFrame, PageIntro } from "@/components/site-frame";
import { Dashboard } from "@/components/dashboard";
export default function AdminPage() {
  return (
    <SiteFrame>
      <div className="shell page-space">
        <PageIntro
          eyebrow="Muntazir Motors · Admin demo"
          title="The dealership, at a glance."
          text="A preview of your operations workspace."
        />
        <Dashboard admin />
      </div>
    </SiteFrame>
  );
}
