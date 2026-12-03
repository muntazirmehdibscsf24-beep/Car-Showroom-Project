import Link from "next/link";
import { SiteHeader } from "./site-header";
import { Reveal } from "./ui/reveal";
export function SiteFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <Reveal />
      <main id="main">{children}</main>
      <footer className="site-footer">
        <div className="shell footer-inner">
          <Link href="/" className="brand">
            MUNTAZIR <strong>MOTORS</strong>
          </Link>
          <p>A new perspective on the road.</p>
          <div className="footer-links">
            <Link href="/dashboard">My garage</Link>
            <Link href="/admin">Admin demo</Link>
          </div>
        </div>
        <p className="shell legal">
          Independent dealership concept · Pakistan · Simulated payments
        </p>
      </footer>
    </>
  );
}
export function PageIntro({
  eyebrow,
  title,
  text,
}: {
  eyebrow: string;
  title: string;
  text?: string;
}) {
  return (
    <div className="page-intro">
      <p className="eyebrow">
        <span />
        {eyebrow}
      </p>
      <h1>{title}</h1>
      {text && <p className="intro-text">{text}</p>}
    </div>
  );
}
