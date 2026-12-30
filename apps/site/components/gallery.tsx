"use client";

import Link from "next/link";
import { ArrowUpRight, LayoutGrid, Rows3, Search, X } from "lucide-react";
import { collections, findCollection, itemHref, searchCatalog } from "@ordinary/registry/catalog";
import { BackgroundCard, BackgroundTools } from "./backgrounds";
import { galleryExample } from "./example";
import { PreviewButton } from "./demo-preview";
import { usePageQuery } from "./use-page-query";

export function Gallery({ mode = "home" }: { mode?: "home" | "catalog" | "backgrounds" }) {
  const isHome = mode === "home";
  const art = mode === "backgrounds";
  const [params, update] = usePageQuery();
  const query = isHome ? "" : (params.get("q") ?? "");
  const list = params.get("view") === "list";
  const filter = art ? "Backgrounds" : findCollection(params.get("collection"));
  const items = searchCatalog(query, filter);
  const components = items.filter((item) => item.collection !== "Backgrounds");
  const images = items.filter((item) => item.collection === "Backgrounds");
  const mixed = components.length > 0 && images.length > 0;
  const grouped = !filter && !query.trim();
  const groups = grouped
    ? collections
        .map((name) => ({
          name,
          entries: components.filter((entry) => entry.collection === name),
        }))
        .filter((group) => group.entries.length)
    : [{ name: filter, entries: components }];
  return (
    <section
      className={`gallery ${isHome ? "home-gallery" : ""}`}
      id="components"
      aria-label={art ? "Background gallery" : "Component gallery"}
    >
      <div className="wrap">
        {!isHome && (
          <div className="page-head">
            <h1>{art ? "Backgrounds" : "Components"}</h1>
            <p>
              {art
                ? "Preview a background, copy its CSS or download the original PNG."
                : "Explore by category, try a live demo and copy the code."}
            </p>
          </div>
        )}
        <div className={art ? "gallery-toolbar artwork-toolbar" : "gallery-toolbar"}>
          {isHome ? (
            <h2>
              {filter ?? "Components"}{" "}
              <sup>{mixed && !list ? components.length : items.length}</sup>
            </h2>
          ) : (
            <label className="catalog-search">
              <Search size={16} />
              <input
                type="search"
                aria-label={art ? "Filter backgrounds" : "Filter components"}
                placeholder={art ? "Filter backgrounds..." : "Filter components..."}
                value={query}
                onChange={(e) => update({ q: e.target.value || undefined })}
              />
            </label>
          )}
          {art && <BackgroundTools />}
          {!art && (
            <div className="filters" role="group" aria-label="Filter by collection">
              <button
                type="button"
                aria-pressed={!filter}
                onClick={() => update({ collection: undefined })}
              >
                All
              </button>
              {collections.map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={name === filter}
                  onClick={() => update({ collection: name.toLowerCase() })}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
          <div className="layout-controls" role="group" aria-label="View">
            <button
              type="button"
              aria-label="Grid view"
              aria-pressed={!list}
              onClick={() => update({ view: undefined })}
            >
              <LayoutGrid size={16} />
            </button>
            <button
              type="button"
              aria-label="List view"
              aria-pressed={list}
              onClick={() => update({ view: "list" })}
            >
              <Rows3 size={17} />
            </button>
          </div>
        </div>
        <p className="sr-only" role="status">
          {items.length} {items.length === 1 ? "result" : "results"} found
        </p>
        {list ? (
          <div className="component-list">
            {items.map((item) => (
              <Link href={itemHref(item)} key={item.slug} data-preview>
                <strong>{item.name}</strong>
                <p>{item.description}</p>
                <span>{item.collection}</span>
                <ArrowUpRight size={17} />
              </Link>
            ))}
          </div>
        ) : (
          <>
            {groups.map(
              ({ name, entries }) =>
                entries.length > 0 && (
                  <section
                    className="gallery-group"
                    key={name ?? "results"}
                    aria-label={name || "Component results"}
                  >
                    {grouped && (
                      <h2 className="group-title">
                        {name}
                        <sup>{entries.length}</sup>
                      </h2>
                    )}
                    <div className="component-grid" data-count={entries.length}>
                      {entries.map((item) => {
                        const { href, preview } = galleryExample(item.slug);
                        return (
                          <article className="gallery-card" key={item.slug} aria-label={item.name}>
                            <div className="example-surface">{preview}</div>
                            <h3>
                              <Link href={href}>
                                {item.name} <ArrowUpRight size={15} />
                                {!grouped && !filter && <span>{item.collection}</span>}
                              </Link>
                            </h3>
                            <PreviewButton item={item} />
                          </article>
                        );
                      })}
                    </div>
                  </section>
                ),
            )}
            {mixed && (
              <div className="gallery-group">
                <h2 className="group-title">
                  <Link href="/backgrounds">
                    Backgrounds <sup>{images.length}</sup> <ArrowUpRight size={18} />
                  </Link>
                </h2>
              </div>
            )}
            {images.length > 0 && (
              <div className="component-grid artwork-grid">
                {images.map((item, index) => (
                  <BackgroundCard
                    item={item}
                    href={itemHref(item)}
                    eager={(!mixed || (components.length < 4 && !isHome)) && index < 2}
                    key={item.slug}
                  />
                ))}
              </div>
            )}
          </>
        )}
        {items.length === 0 && (
          <div className="empty-catalog">
            <p>{art ? "No backgrounds match this search." : "No components match this search."}</p>
            <button
              type="button"
              className="button"
              onClick={() => {
                update({ q: undefined, collection: undefined });
              }}
            >
              <X size={15} /> Clear filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
