import { notFound } from "next/navigation";
import Link from "next/link";
import { catalog } from "@/lib/catalog";
import { SiteFrame } from "@/components/site-frame";
import { VehicleDetail } from "@/components/vehicle-detail";
export async function generateStaticParams() {
  return (await catalog()).map(({ slug }) => ({ slug }));
}
export default async function DetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const vehicle = (await catalog()).find((v) => v.slug === slug);
  if (!vehicle) notFound();
  return (
    <SiteFrame>
      <div className="shell page-space">
        <Link href="/vehicles" className="text-link breadcrumb">
          Collection / {vehicle.name}
        </Link>
        <VehicleDetail vehicle={vehicle} />
      </div>
    </SiteFrame>
  );
}
