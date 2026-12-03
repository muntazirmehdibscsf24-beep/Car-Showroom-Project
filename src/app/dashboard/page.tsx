import { SiteFrame, PageIntro } from "@/components/site-frame";
import { Dashboard } from "@/components/dashboard";
export default function DashboardPage() {
  return (
    <SiteFrame>
      <div className="shell page-space">
        <PageIntro
          eyebrow="Your personal space"
          title="Welcome to your garage."
          text="Your chosen models. Your upcoming experiences."
        />
        <Dashboard />
      </div>
    </SiteFrame>
  );
}
