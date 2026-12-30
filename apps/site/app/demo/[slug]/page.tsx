import { notFound } from "next/navigation";
import { catalog, findItem } from "@ordinary/registry/catalog";
import { Demo } from "@/components/component-preview";

export function generateStaticParams() {
  return catalog.map(({ slug }) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const item = findItem((await params).slug);
  return { title: item?.name + " demo" };
}

export default async function DemoPage({ params }: Props) {
  const item = findItem((await params).slug);
  if (!item) notFound();
  return <Demo slug={item.slug} name={item.name} />;
}
