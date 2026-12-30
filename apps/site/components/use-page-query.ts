"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";

const changed = "ordinary:query";

// Next links can change a query without a popstate event, including when a
// visitor uses the header to clear filters on the current page.
export function PageQueryEvents() {
  const params = useSearchParams();
  useEffect(() => {
    window.dispatchEvent(new Event(changed));
  }, [params]);
  return null;
}

function subscribe(update: () => void) {
  window.addEventListener("popstate", update);
  window.addEventListener(changed, update);
  window.addEventListener("pageshow", update);
  return () => {
    window.removeEventListener("popstate", update);
    window.removeEventListener(changed, update);
    window.removeEventListener("pageshow", update);
  };
}

// Keep the gallery prerendered, then read this visit's filter and preview state.
// Replacing the entry avoids filling browser history with individual keystrokes.
export function usePageQuery() {
  const query = useSyncExternalStore(
    subscribe,
    () => location.search,
    () => "",
  );
  return [new URLSearchParams(query), updatePageQuery] as const;
}

function updatePageQuery(values: Record<string, string | undefined>) {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  if (url.search === location.search) return;
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(changed));
}
