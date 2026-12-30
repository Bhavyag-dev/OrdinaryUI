import { createHighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import css from "shiki/langs/css.mjs";
import jsx from "shiki/langs/jsx.mjs";
import tsx from "shiki/langs/tsx.mjs";
import light from "shiki/themes/github-light.mjs";
import dark from "shiki/themes/github-dark.mjs";
import { CopyButton } from "./copy-button";

const highlighter = createHighlighterCore({
  engine: createJavaScriptRegexEngine(),
  langs: [jsx, tsx, css],
  themes: [light, dark],
});

export async function CodeBlock({
  code,
  name,
  source = false,
}: {
  code: string;
  name: string;
  source?: boolean;
}) {
  const shiki = await highlighter;
  const html = shiki.codeToHtml(code.trimEnd(), {
    lang: name.endsWith(".css") ? "css" : name.endsWith(".jsx") ? "jsx" : "tsx",
    themes: { light: "github-light", dark: "github-dark" },
    defaultColor: false,
  });
  return (
    <div className="code-block">
      <div className="code-bar">
        <span>{name}</span>
        <CopyButton text={code} label={source ? "Copy source" : "Copy example"} />
      </div>
      <div className="syntax" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
