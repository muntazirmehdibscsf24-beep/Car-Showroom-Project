import Link from "next/link";
import { SiteFrame, PageIntro } from "@/components/site-frame";
export default function NotFound() {
  return (
    <SiteFrame>
      <div className="shell page-space">
        <PageIntro
          eyebrow="Off the beaten path"
          title="Let’s get you back on the road."
          text="This page or vehicle could not be found."
        />
        <Link className="button button-primary" href="/vehicles">
          Explore the collection
        </Link>
      </div>
    </SiteFrame>
  );
}
