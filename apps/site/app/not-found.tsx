import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Sculpture } from "@/components/sculpture";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="wrap hero" id="main">
        <div className="hero-copy">
          <h1>
            Page <em>not found.</em>
          </h1>
          <p>
            This address doesn’t match a page in OrdinaryUI. Browse the collection or use search to
            find a component.
          </p>
          <Link className="button primary" href="/components">
            Browse components <ArrowRight size={16} />
          </Link>
        </div>
        <Sculpture />
      </main>
      <Footer />
    </>
  );
}
