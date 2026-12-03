import { SiteFrame, PageIntro } from "@/components/site-frame";
import { RequestForm } from "@/components/request-form";
export default async function TestDrivePage({
  searchParams,
}: {
  searchParams: Promise<{ vehicle?: string; variant?: string; color?: string }>;
}) {
  return (
    <SiteFrame>
      <div className="shell page-space">
        <PageIntro
          eyebrow="Get behind the wheel"
          title="Feel the difference."
          text="Explore your Toyota beyond the screen. Plan a demo test drive."
        />
        <RequestForm kind="test-drive" initial={await searchParams} />
      </div>
    </SiteFrame>
  );
}
