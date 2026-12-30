import { readFile } from "node:fs/promises";
import { join } from "node:path";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, FileText } from "lucide-react";
import { backgrounds, catalog, collections, findItem, itemHref } from "@ordinary/registry/catalog";
import { guides } from "@ordinary/registry/guides";
import { CodeBlock } from "@/components/code-block";
import { ComponentPreview } from "@/components/component-preview";
import { DocsLayout } from "@/components/docs-nav";
import { InstallCommand } from "@/components/install-command";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return catalog.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const item = findItem((await params).slug);
  return { title: item?.name, description: item?.description };
}

export default async function ComponentDetail({ params }: Props) {
  const item = findItem((await params).slug);
  if (!item) notFound();
  const { slug, name, extension } = item;
  const filename = `${slug}.${extension}`;
  const guide = guides[slug];
  const order = collections.flatMap((category) =>
    catalog.filter((entry) => entry.collection === category),
  );
  const position = order.indexOf(item);
  const previous = order[position - 1];
  const next = order[position + 1];
  const example = await readFile(join(process.cwd(), "examples", filename), "utf8");
  const source = await readFile(
    join(process.cwd(), "..", "..", "packages", "registry", "src", filename),
    "utf8",
  );
  return (
    <DocsLayout>
      <header className="component-heading">
        <Link href={"/components?collection=" + item.collection.toLowerCase()}>
          {item.collection}
        </Link>
        <h1>{name}</h1>
        <p>{item.description}</p>
      </header>
      <ComponentPreview
        item={item}
        example={example.replace("@ordinary/registry/", "@/components/ui/")}
        source={source}
      >
        <CodeBlock name={filename} code={source} source />
      </ComponentPreview>
      <section className="detail-section">
        <p>{guide.note}</p>
        {slug === "image-compare" && (
          <div className="docs-actions">
            {backgrounds
              .filter((art) => art.slug === "cobalt-ridge" || art.slug === "cloud-range")
              .map((art) => (
                <Link className="button" key={art.slug} href={itemHref(art)}>
                  {art.name} <ArrowRight size={14} />
                </Link>
              ))}
          </div>
        )}
        <h2 id="installation">Installation</h2>
        <InstallCommand slug={slug} />
        <p>
          This {extension === "jsx" ? "JavaScript" : "TypeScript"} component uses React, Tailwind
          CSS v4 and {item.dependencies.join(" and ")}.{" "}
          <Link className="text-link" href="/docs/installation">
            See setup instructions
          </Link>
          .
        </p>
        <h2 id="usage">Usage</h2>
        <CodeBlock name={`example.${extension}`} code={guide.usage} />
        <h2 id="props">Props</h2>
        <dl className="prop-list">
          {[
            ...guide.props,
            ["className", "string", "Additional classes on the outer element."],
          ].map(([prop, type, description]) => (
            <div key={prop}>
              <dt>
                <code>{prop}</code>
                <span>{type}</span>
              </dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
        <h2 id="accessibility">Keyboard and accessibility</h2>
        <p>{guide.keyboard}</p>
        <a className="markdown-link" href={`/md/${slug}.md`}>
          <FileText size={15} />
          View guide as Markdown
        </a>
      </section>
      <nav aria-label="More components" className="page-turn">
        {previous && (
          <Link href={`/components/${previous.slug}`} rel="prev" data-preview>
            <ArrowLeft size={15} />
            {previous.name}
          </Link>
        )}
        {next && (
          <Link href={`/components/${next.slug}`} rel="next" data-preview>
            {next.name}
            <ArrowRight size={15} />
          </Link>
        )}
      </nav>
    </DocsLayout>
  );
}
