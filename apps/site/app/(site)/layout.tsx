import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Header } from "@/components/header";
import { LibraryMain } from "@/components/link-previews";
import { Brand, repositoryUrl } from "@/components/brand";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Header />
      <LibraryMain>{children}</LibraryMain>
      <footer className="site-footer">
        <div className="wrap">
          <Brand />
          <span>
            Open source under the <a href={repositoryUrl + "/blob/main/LICENSE"}>MIT license</a>.
          </span>
          <nav aria-label="Footer">
            <Link href="/docs">Docs</Link>
            <a href={repositoryUrl} target="_blank" rel="noopener noreferrer">
              GitHub <ArrowUpRight size={13} />
            </a>
          </nav>
        </div>
      </footer>
    </>
  );
}
