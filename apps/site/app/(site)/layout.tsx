import { Header } from "@/components/header";
import { LibraryMain } from "@/components/link-previews";
import { Footer } from "@/components/footer";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Header />
      <LibraryMain>{children}</LibraryMain>
      <Footer />
    </>
  );
}
