"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  CornerDownLeft,
  Menu,
  Search,
  X,
} from "lucide-react";
import { catalog, collections, itemHref, searchCatalog } from "@ordinary/registry/catalog";
import { Brand, GithubIcon, repositoryUrl } from "./brand";
import { ThemeToggle } from "./theme-toggle";
import { NavLink } from "./nav-link";

const navigation = [
  { name: "Home", href: "/" },
  { name: "Components", href: "/components" },
  { name: "Docs", href: "/docs" },
  { name: "Backgrounds", href: "/backgrounds" },
  { name: "Changelog", href: "/changelog" },
];

const categories = collections
  .filter((name) => name !== "Backgrounds")
  .map((name) => ({
    name,
    count: catalog.filter((item) => item.collection === name).length,
    href: "/components?collection=" + name.toLowerCase(),
  }));

function CategoryMenu() {
  return (
    <Dropdown.Root modal={false}>
      <Dropdown.Trigger className="category-trigger" aria-label="Browse component categories">
        <ChevronDown size={14} />
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content
          className="category-menu"
          align="start"
          alignOffset={-94}
          sideOffset={12}
          collisionPadding={12}
          loop
        >
          <Dropdown.Item asChild>
            <NavLink href="/components">
              All components <ArrowRight size={15} />
            </NavLink>
          </Dropdown.Item>
          <Dropdown.Separator />
          {categories.map(({ name, href, count }) => (
            <Dropdown.Item asChild key={name}>
              <NavLink href={href}>
                {name} <span>{count}</span>
              </NavLink>
            </Dropdown.Item>
          ))}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}

function MobileCategories({ close }: { close: () => void }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <button
        type="button"
        className="category-trigger"
        aria-label="Browse component categories"
        aria-expanded={expanded}
        aria-controls={expanded ? "mobile-categories" : undefined}
        onClick={() => setExpanded(!expanded)}
      >
        <ChevronDown size={18} />
      </button>
      {expanded && (
        <div id="mobile-categories">
          {categories.map(({ name, href, count }) => (
            <NavLink key={name} href={href} onClick={close}>
              {name} <span>{count}</span>
            </NavLink>
          ))}
        </div>
      )}
    </>
  );
}

const pages = [
  {
    name: "Installation",
    slug: "installation",
    href: "/docs/installation",
    keywords: "setup install CLI shadcn manual registry pnpm npm yarn bun tailwind",
  },
  {
    name: "Introduction",
    slug: "introduction",
    href: "/docs",
    keywords: "getting started overview quickstart",
  },
  { name: "Changelog", slug: "changelog", href: "/changelog", keywords: "releases new updates" },
];
const subscribe = () => () => {};

function SearchDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const router = useRouter();
  const mac = useSyncExternalStore(
    subscribe,
    () => /Mac|iPhone|iPad/.test(navigator.platform),
    () => true,
  );
  const words = query.trim().toLowerCase().split(/\s+/);
  const matches = [
    ...searchCatalog(query).map((item) => ({
      slug: item.slug,
      name: item.name,
      collection: item.collection,
      href: itemHref(item),
    })),
    ...pages
      .filter((page) =>
        words.every((word) =>
          ("docs documentation " + page.keywords + " " + page.name).toLowerCase().includes(word),
        ),
      )
      .map((page) => ({ ...page, collection: "Docs" })),
  ];

  function open() {
    setIndex(0);
    setQuery("");
    ref.current?.showModal();
    input.current?.focus();
    ref.current?.querySelector(".search-results")?.scrollTo(0, 0);
  }

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (ref.current?.open) ref.current.close();
        else if (!document.querySelector("dialog[open]")) open();
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);

  return (
    <>
      <button
        type="button"
        className="search-trigger"
        onClick={open}
        aria-haspopup="dialog"
        aria-keyshortcuts="Meta+K Control+K"
      >
        <Search size={16} />
        <span className="max-[941px]:sr-only">
          Search<span className="sr-only"> components</span>
        </span>
        <kbd aria-hidden="true">{mac ? "⌘ K" : "Ctrl K"}</kbd>
      </button>
      <dialog
        ref={ref}
        className="search-dialog"
        aria-label="Search components"
        onClick={(event) => {
          if (event.target === ref.current) ref.current.close();
        }}
      >
        <div>
          <div className="search-box">
            <Search size={19} />
            <input
              ref={input}
              autoComplete="off"
              type="text"
              role="combobox"
              aria-label="Search components"
              aria-expanded="true"
              aria-controls="search-results"
              aria-autocomplete="list"
              aria-activedescendant={matches[index] ? `option-${matches[index].slug}` : undefined}
              placeholder="Search OrdinaryUI…"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setIndex(0);
                ref.current?.querySelector(".search-results")?.scrollTo(0, 0);
              }}
              onKeyDown={(event) => {
                if (!matches.length || event.nativeEvent.isComposing) return;
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  const delta = event.key === "ArrowDown" ? 1 : -1;
                  const next = (index + delta + matches.length) % matches.length;
                  setIndex(next);
                  document
                    .getElementById(`option-${matches[next].slug}`)
                    ?.scrollIntoView({ block: "nearest" });
                }
                if (event.key === "Enter" && matches[index]) {
                  event.preventDefault();
                  ref.current?.close();
                  router.push(matches[index].href);
                }
              }}
            />
            <button
              type="button"
              className="icon-button"
              aria-label="Close search"
              onClick={() => ref.current?.close()}
            >
              <X size={18} />
            </button>
          </div>
          <div
            role="listbox"
            id="search-results"
            aria-label="Matching components"
            className="search-results"
          >
            {matches.map((item, i) => (
              <Link
                key={item.slug}
                id={`option-${item.slug}`}
                role="option"
                aria-selected={index === i}
                href={item.href}
                tabIndex={-1}
                onPointerMove={() => setIndex(i)}
                onClick={() => ref.current?.close()}
              >
                {item.name} <small>{item.collection}</small>
                {i === index && <CornerDownLeft size={14} />}
              </Link>
            ))}
          </div>
          {!matches.length && (
            <p className="empty-search" role="status">
              No matches. Try “dial” or “review”.
            </p>
          )}
        </div>
      </dialog>
    </>
  );
}

export function Header() {
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuPanel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!menu) return;
    function outside(event: Event) {
      if (
        event.target instanceof Node &&
        !menuPanel.current?.contains(event.target) &&
        !trigger.current?.contains(event.target)
      )
        setMenu(false);
    }
    const wide = window.matchMedia("(min-width: 781px)");
    const close = () => setMenu(false);
    wide.addEventListener("change", close);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      wide.removeEventListener("change", close);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [menu]);

  const links = (mobile = false) =>
    navigation.map(({ name, href }) => {
      const link = (
        <NavLink
          key={href}
          href={href}
          aria-current={
            pathname === href ? "page" : pathname.startsWith(href + "/") ? "location" : undefined
          }
          onClick={() => setMenu(false)}
        >
          {name}
        </NavLink>
      );
      return href === "/components" ? (
        <div key={href} className="category-link">
          {link}
          {mobile ? <MobileCategories close={() => setMenu(false)} /> : <CategoryMenu />}
        </div>
      ) : (
        link
      );
    });

  return (
    <header
      className="site-header"
      onKeyDown={(event) => {
        if (event.key === "Escape" && menu) {
          setMenu(false);
          trigger.current?.focus();
        }
      }}
    >
      <div className="wrap header-inner">
        <Brand />
        <nav className="main-nav" aria-label="Main">
          {links()}
        </nav>
        <div className="header-actions">
          <SearchDialog />
          <a
            href={repositoryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="icon-button github"
            aria-label="OrdinaryUI on GitHub"
          >
            <GithubIcon />
          </a>
          <span className="separator" aria-hidden="true" />
          <ThemeToggle />
          <button
            type="button"
            ref={trigger}
            className="icon-button mobile-toggle"
            aria-label={menu ? "Close menu" : "Open menu"}
            aria-expanded={menu}
            aria-controls={menu ? "mobile-nav" : undefined}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
        {menu && (
          <nav ref={menuPanel} id="mobile-nav" className="mobile-nav" aria-label="Mobile">
            {links(true)}
            <NavLink href="/docs/installation" onClick={() => setMenu(false)}>
              Installation
            </NavLink>
            <a
              href={repositoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMenu(false)}
            >
              GitHub <ArrowUpRight size={15} />
            </a>
          </nav>
        )}
      </div>
    </header>
  );
}
