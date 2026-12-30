import { DocsLayout } from "@/components/docs-nav";

export default function Guides({ children }: { children: React.ReactNode }) {
  return (
    <DocsLayout>
      <div className="prose">{children}</div>
    </DocsLayout>
  );
}
