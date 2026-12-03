import { SiteFrame, PageIntro } from "@/components/site-frame";
import { RequestForm } from "@/components/request-form";
export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<{ vehicle?: string; variant?: string; color?: string }>;
}) {
  return (
    <SiteFrame>
      <div className="shell page-space">
        <PageIntro
          eyebrow="Make it yours"
          title="Your next chapter awaits."
          text="Choose your Toyota and save a demo reservation."
        />
        <RequestForm kind="booking" initial={await searchParams} />
      </div>
    </SiteFrame>
  );
}
