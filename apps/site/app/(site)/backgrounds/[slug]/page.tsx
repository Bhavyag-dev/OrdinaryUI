import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, FileText } from "lucide-react";
import { backgroundExample, backgrounds, itemHref } from "@ordinary/registry/catalog";
import { BackgroundPreview } from "@/components/backgrounds";
import { CodeBlock } from "@/components/code-block";
import { DocsLayout } from "@/components/docs-nav";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return backgrounds.map(({ slug }) => ({ slug }));
}

function findBackground(slug: string) {
  const item = backgrounds.find((entry) => entry.slug === slug);
  if (!item) notFound();
  return item;
}

export async function generateMetadata({ params }: Props) {
  const { name, description } = findBackground((await params).slug);
  return { title: name, description };
}

export default async function BackgroundDetail({ params }: Props) {
  const item = findBackground((await params).slug);
  const index = backgrounds.indexOf(item);
  const previous = backgrounds[index - 1];
  const next = backgrounds[index + 1];
  return (
    <DocsLayout>
      <header className="component-heading">
        <Link href="/backgrounds">Backgrounds</Link>
        <h1>{item.name}</h1>
        <p>{item.description}</p>
      </header>
      <BackgroundPreview key={item.slug} item={item} />
      <section className="detail-section">
        <h2 id="placement">Text placement</h2>
        <p>{item.placement}</p>
        {(item.slug === "cobalt-ridge" || item.slug === "cloud-range") && (
          <p>
            <Link
              className="text-link"
              href={
                item.slug === "cloud-range"
                  ? "/components/image-compare?variant=Clouds+first"
                  : "/components/image-compare"
              }
            >
              Compare the two mountain prints
            </Link>{" "}
            with a draggable divider.
          </p>
        )}
        <h2 id="usage">Usage</h2>
        <p>
          Download the PNG and save it as <code>public{item.src}</code>. Add the following rule to
          your stylesheet and apply <code>{item.slug}</code> to the section you want to fill.
        </p>
        <CodeBlock name="styles.css" code={backgroundExample(item)} />
        <p>
          Use <code>cover</code> to fill the section. Switch to <code>contain</code> and center the
          image to show the entire illustration at any size.
        </p>
        <h2 id="accessibility">Accessibility</h2>
        <p>
          Leave decorative artwork in CSS. If the image is part of the story, use an image element
          with alt text such as “{item.alt}”
        </p>
        <a className="markdown-link" href={`/md/${item.slug}.md`}>
          <FileText size={15} /> View guide as Markdown
        </a>
      </section>
      <nav aria-label="More backgrounds" className="page-turn">
        {previous && (
          <Link href={itemHref(previous)} rel="prev" data-preview>
            <ArrowLeft size={15} />
            {previous.name}
          </Link>
        )}
        {next && (
          <Link href={itemHref(next)} rel="next" data-preview>
            {next.name}
            <ArrowRight size={15} />
          </Link>
        )}
      </nav>
    </DocsLayout>
  );
}
