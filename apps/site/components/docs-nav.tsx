"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { collections, itemHref, library } from "@ordinary/registry/catalog";
import { ArrowRight, ChevronDown } from "lucide-react";
import { PreviewButton } from "./demo-preview";

export function DocsActions() {
  return (
    <div className="docs-actions">
      <Link className="button primary" href="/docs/installation">
        Get started <ArrowRight size={16} />
      </Link>
      <Link className="button" href="/components">
        Browse components
      </Link>
    </div>
  );
}

const sections = [
  {
    name: "Overview",
    links: [
      { label: "Introduction", href: "/docs" },
      { label: "Installation", href: "/docs/installation" },
      { label: "All components", href: "/components" },
    ],
  },
  ...collections.map((name) => ({
    name,
    links: library
      .filter((item) => item.collection === name)
      .map((item) => ({
        item,
        label: item.name,
        href: itemHref(item),
      })),
  })),
];

export function DocsNav() {
  const path = usePathname();
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const menu = list.current;
    const current = menu?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!menu || !current) return;
    // The sidebar starts below the header, then sticks closer to the viewport edge.
    const fit = () => {
      const top = menu.getBoundingClientRect().top;
      menu.style.maxHeight = Math.max(160, innerHeight - top - 24) + "px";
    };
    fit();
    window.addEventListener("scroll", fit, { passive: true });
    window.addEventListener("resize", fit);
    // Keep the active guide in view without scrolling the page itself.
    const item = current.getBoundingClientRect();
    const bounds = menu.getBoundingClientRect();
    if (item.bottom > bounds.bottom || item.top < bounds.top) {
      menu.scrollTop += item.top - bounds.top - menu.clientHeight / 2;
    }
    return () => {
      window.removeEventListener("scroll", fit);
      window.removeEventListener("resize", fit);
    };
  }, [path]);
  const navigation = (
    <nav aria-label="Documentation">
      {sections.map(({ name, links }) => (
        <div key={name} className="nav-section">
          <strong>{name}</strong>
          {links.map((link) => (
            <div className="guide-row" key={link.href}>
              <Link
                aria-current={path === link.href ? "page" : undefined}
                href={link.href}
                data-preview={"item" in link || undefined}
              >
                {link.label}
              </Link>
              {"item" in link && <PreviewButton item={link.item} />}
            </div>
          ))}
        </div>
      ))}
    </nav>
  );
  return (
    <aside className="docs-nav">
      <div ref={list} className="wide-nav">
        {navigation}
      </div>
      <details key={path} className="narrow-nav">
        <summary>
          Browse documentation <ChevronDown size={16} />
        </summary>
        {navigation}
      </details>
    </aside>
  );
}

export function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="wrap docs-shell">
      <DocsNav />
      <article className="docs-body">{children}</article>
    </div>
  );
}
