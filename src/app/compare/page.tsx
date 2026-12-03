import { SiteFrame, PageIntro } from "@/components/site-frame";
import { Comparison } from "@/components/comparison";
export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ vehicle?: string }>;
}) {
  const { vehicle } = await searchParams;
  return (
    <SiteFrame>
      <div className="shell page-space">
        <PageIntro
          eyebrow="Side by side"
          title="Find your perfect fit."
          text="Compare the details that shape your next journey."
        />
        <Comparison initial={vehicle} />
      </div>
    </SiteFrame>
  );
}
