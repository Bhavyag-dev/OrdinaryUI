"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { itemHref, library, type Background, type Item } from "@ordinary/registry/catalog";
import { PreviewContent } from "./demo-preview";

type Target = { anchor: HTMLAnchorElement; item: Item | Background };
const entries = new Map(library.map((item) => [itemHref(item), item]));
const selector = "a[data-preview]";

// One preview at a time, shared by the documentation links and the gallery list.
// Keep it outside the sticky, independently scrolling navigation.
export function LibraryMain({ children }: { children: React.ReactNode }) {
  const main = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const path = usePathname();
  const [preview, setPreview] = useState<Target | null>(null);

  useLayoutEffect(() => {
    const node = card.current;
    if (!node || !preview) return;
    const rect = preview.anchor.getBoundingClientRect();
    const side = !!preview.anchor.closest(".wide-nav");
    const margin = 12;
    const width = node.offsetWidth;
    const height = node.offsetHeight;
    const x = side ? rect.right + margin : rect.left + (rect.width - width) / 2;
    const below = rect.bottom + margin;
    const y = side
      ? rect.top + (rect.height - height) / 2
      : below + height + margin <= innerHeight
        ? below
        : rect.top - height - margin;
    node.style.left = Math.max(margin, Math.min(x, innerWidth - width - margin)) + "px";
    node.style.top = Math.max(margin, Math.min(y, innerHeight - height - margin)) + "px";
    node.style.transformOrigin = side
      ? "left center"
      : y < rect.top
        ? "bottom center"
        : "top center";
  }, [preview]);

  useEffect(() => {
    const root = main.current!;
    let timer = 0;
    let pointerActive = false;
    function clear() {
      window.clearTimeout(timer);
    }
    function dismiss() {
      clear();
      setPreview(null);
    }
    function show(link: HTMLAnchorElement) {
      if (
        !link.isConnected ||
        !link.getClientRects().length ||
        document.querySelector("dialog[open]")
      )
        return;
      const item = entries.get(link.pathname);
      if (!item) return;
      const rect = link.getBoundingClientRect();
      const bounds = link.closest(".wide-nav")?.getBoundingClientRect();
      if (
        rect.bottom <= Math.max(0, bounds?.top ?? 0) ||
        rect.top >= Math.min(innerHeight, bounds?.bottom ?? innerHeight)
      )
        return;
      setPreview((current) => (current?.anchor === link ? current : { anchor: link, item }));
    }
    function schedule(link: HTMLAnchorElement, delay: number) {
      clear();
      timer = window.setTimeout(() => show(link), delay);
    }
    function anchor(target: EventTarget | null) {
      return target instanceof Element ? target.closest<HTMLAnchorElement>(selector) : null;
    }
    // Navigation can put a different row under a stationary cursor. Only a real
    // movement or a wheel gesture should start a new preview on the next page.
    function activate(event: PointerEvent | WheelEvent) {
      if (pointerActive || ("pointerType" in event && event.pointerType === "touch")) return;
      pointerActive = true;
      const link = anchor(event.target);
      if (link) schedule(link, 160);
    }
    function hover(event: PointerEvent) {
      if (event.pointerType === "touch" || !pointerActive) return;
      if (card.current?.contains(event.target as Node)) {
        clear();
        return;
      }
      const link = anchor(event.target);
      if (link && link !== anchor(event.relatedTarget)) schedule(link, 160);
    }
    function leave(event: PointerEvent) {
      if (event.pointerType === "touch" || !pointerActive) return;
      const from = anchor(event.target);
      const panel = card.current;
      if (
        (from && from !== anchor(event.relatedTarget)) ||
        (panel?.contains(event.target as Node) &&
          !panel.contains(event.relatedTarget as Node | null))
      ) {
        clear();
        // Let the pointer cross the gap into the preview to pause or resume.
        timer = window.setTimeout(dismiss, 120);
      }
    }
    function focus(event: FocusEvent) {
      const link = anchor(event.target);
      if (link?.matches(":focus-visible")) {
        pointerActive = false;
        schedule(link, 100);
      } else if (!card.current?.contains(event.target as Node)) dismiss();
    }
    function blur(event: FocusEvent) {
      if (!card.current?.contains(event.relatedTarget as Node | null)) dismiss();
    }
    function click(event: MouseEvent) {
      if (!card.current?.contains(event.target as Node)) {
        pointerActive = false;
        dismiss();
      }
    }
    function keyboard(event: KeyboardEvent) {
      if (event.key === "Escape") dismiss();
      if (event.code === "Space" && anchor(event.target) && card.current) {
        const toggle = card.current.querySelector<HTMLButtonElement>(".demo-playback");
        if (toggle) {
          event.preventDefault();
          if (!event.repeat) toggle.click();
        }
      }
    }
    function scroll(event: Event) {
      if (
        event.target !== document &&
        !(event.target instanceof Element && event.target.matches(".wide-nav"))
      )
        return;
      // Scrolling can change the link under an unmoving mouse. Wait for it to settle.
      dismiss();
      timer = window.setTimeout(() => {
        if (!pointerActive) {
          const focused = root.querySelector<HTMLAnchorElement>(selector + ":focus-visible");
          if (focused) show(focused);
          return;
        }
        const hovered = root.querySelector<HTMLAnchorElement>(selector + ":hover");
        if (hovered && matchMedia("(hover: hover)").matches) show(hovered);
      }, 150);
    }
    const abort = new AbortController();
    const options = { signal: abort.signal };
    root.addEventListener("pointermove", activate, { ...options, passive: true });
    root.addEventListener("wheel", activate, { ...options, passive: true });
    root.addEventListener("pointerover", hover, options);
    root.addEventListener("pointerout", leave, options);
    root.addEventListener("focusin", focus, options);
    root.addEventListener("focusout", blur, options);
    root.addEventListener("click", click, options);
    document.addEventListener("keydown", keyboard, options);
    document.addEventListener("scroll", scroll, { ...options, capture: true, passive: true });
    window.addEventListener("blur", dismiss, options);
    window.addEventListener("popstate", dismiss, options);
    window.addEventListener("resize", dismiss, options);
    return () => {
      clear();
      abort.abort();
    };
  }, [path]);

  return (
    <main id="main" tabIndex={-1} ref={main}>
      {children}
      {preview && preview.anchor.isConnected && (
        <div
          className="link-preview"
          ref={card}
          data-slug={preview.item.slug}
          key={preview.item.slug}
        >
          <PreviewContent item={preview.item} />
        </div>
      )}
    </main>
  );
}
