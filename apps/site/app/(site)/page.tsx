import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { Sculpture } from "@/components/sculpture";
import { Gallery } from "@/components/gallery";

export default function Home() {
  return (
    <>
      <section className="wrap hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title">
            Nothing <em>ordinary</em>
            <br />
            about it.
          </h1>
          <p>
            Open-source React components for everyday interfaces. Try them here, then take the code.
          </p>
          <div className="hero-actions">
            <Link className="button primary" href="#components">
              Explore components <ArrowRight size={17} />
            </Link>
            <Link className="button" href="/docs">
              <BookOpen size={17} /> Documentation
            </Link>
          </div>
        </div>
        <Sculpture />
      </section>
      <Gallery />
    </>
  );
}
