"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, UserRound } from "lucide-react";
export function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="site-header premium-header">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="shell header-inner">
        <Link href="/" className="brand" aria-label="Muntazir Motors home">
          <span className="mm-mark" aria-hidden>
            MM
          </span>
          <span>
            MUNTAZIR <strong>MOTORS</strong>
          </span>
        </Link>
        <nav
          className={open ? "premium-nav is-open" : "premium-nav"}
          aria-label="Main navigation"
        >
          {[
            ["/", "Home"],
            ["/showroom", "Showroom"],
            ["/vehicles", "Collection"],
            ["/compare", "Compare"],
          ].map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="header-tools">
          <Link
            href="/dashboard"
            aria-label="My garage"
            className="icon-button"
          >
            <UserRound size={19} />
          </Link>
          <Link
            href="/test-drive"
            className="button button-outline header-action"
          >
            Book a test drive
          </Link>
          <button
            className="icon-button mobile-menu"
            aria-expanded={open}
            aria-label="Toggle navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
