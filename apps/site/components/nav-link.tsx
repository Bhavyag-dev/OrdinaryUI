"use client";

import type { ComponentProps } from "react";
import Link from "next/link";

type Props = Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & { href: string };

export function NavLink({ href, ...props }: Props) {
  return (
    <Link
      {...props}
      href={href}
      onNavigate={(event) => {
        // Re-selecting the current page should return to its beginning without
        // resetting a live example or adding a duplicate history entry.
        if (href !== location.pathname + location.search) return;
        event.preventDefault();
        if (location.hash) history.replaceState(null, "", href);
        document.getElementById("main")?.focus({ preventScroll: true });
        window.scrollTo(0, 0);
      }}
    />
  );
}
