import { NavLink } from "./nav-link";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { Brand, repositoryUrl } from "./brand";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-map">
          <div className="footer-intro">
            <Brand />
            <p>Open-source React components for everyday interfaces.</p>
          </div>
          <nav aria-label="Library">
            <h2>Library</h2>
            <NavLink href="/components">All components</NavLink>
            <NavLink href="/backgrounds">Backgrounds</NavLink>
            <NavLink href="/changelog">Changelog</NavLink>
          </nav>
          <nav aria-label="Resources">
            <h2>Resources</h2>
            <NavLink href="/docs">Documentation</NavLink>
            <NavLink href="/docs/installation">Installation</NavLink>
            <a href="/llms.txt">
              llms.txt <ArrowUpRight size={13} />
            </a>
          </nav>
          <nav aria-label="Project">
            <h2>Project</h2>
            <a href={repositoryUrl} target="_blank" rel="noopener noreferrer">
              GitHub <ArrowUpRight size={13} />
            </a>
            <a href={repositoryUrl + "/issues"} target="_blank" rel="noopener noreferrer">
              Issues <ArrowUpRight size={13} />
            </a>
            <a href={repositoryUrl + "/blob/main/LICENSE"}>MIT license</a>
          </nav>
        </div>
        <div className="footer-base">
          <small>© {new Date().getFullYear()} OrdinaryUI</small>
          <a href="#top">
            Back to top <ArrowUp size={15} />
          </a>
        </div>
      </div>
    </footer>
  );
}
