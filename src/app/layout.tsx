import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/space-grotesk";
import "./globals.css";
import { catalog } from "@/lib/catalog";
import { CatalogProvider } from "@/components/catalog-provider";

export const metadata: Metadata = {
  title: "Muntazir Motors | Toyota Showroom Pakistan",
  description:
    "Explore five Toyota models in the Muntazir Motors virtual showroom.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-PK" data-scroll-behavior="smooth">
      <body>
        <CatalogProvider vehicles={await catalog()}>{children}</CatalogProvider>
      </body>
    </html>
  );
}

export const dynamic = "force-dynamic";
