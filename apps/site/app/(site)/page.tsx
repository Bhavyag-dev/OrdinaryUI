import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { Landscape } from "@/components/landscape";
import { Spotlight } from "@/components/spotlight";

export default function Home() {
  return (
    <>
      <Landscape>
        <h1 id="intro-title">
          React components
          <br />
          with <em className="display-serif">character.</em>
        </h1>
        <p>
          Open-source UI and backgrounds built with Tailwind CSS. Try them live, then copy the code.
        </p>
        <div className="landing-links">
          <Link className="button primary" href="/components">
            Browse components <ArrowRight size={17} />
          </Link>
          <Link className="button" href="/docs">
            <BookOpen size={17} /> Documentation
          </Link>
        </div>
      </Landscape>
      <Spotlight />
    </>
  );
}
