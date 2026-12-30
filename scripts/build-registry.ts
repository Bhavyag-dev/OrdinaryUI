import { mkdir, readFile, writeFile } from "node:fs/promises";
import { backgroundExample, backgrounds, catalog } from "../packages/registry/catalog.ts";
import { guides } from "../packages/registry/guides.ts";

const root = new URL("../apps/site/public/", import.meta.url);
const sourceRoot = new URL("../packages/registry/src/", import.meta.url);
const site = process.env.ORDINARY_URL?.replace(/\/$/, "") || "http://localhost:3000";
const write = (path: string, value: string) => writeFile(new URL(path, root), value);
const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
const items = [];
const docs = [];
const index = [
  "# OrdinaryUI",
  "",
  "Copy individual React 19 components in JavaScript (JSX) or TypeScript (TSX) into a project with Tailwind CSS v4.",
  "",
];

await mkdir(new URL("r/", root), { recursive: true });
await mkdir(new URL("md/", root), { recursive: true });
for (const component of catalog) {
  const { slug, name, dependencies, description, collection, extension } = component;
  const guide = guides[slug];
  const filename = `${slug}.${extension}`;
  const code = await readFile(new URL(filename, sourceRoot), "utf8");
  const file = { path: `ui/${filename}`, type: "registry:ui" };
  const item = {
    name: slug,
    type: "registry:ui",
    title: name,
    description,
    dependencies,
    categories: [collection],
    files: [file],
  };
  items.push(item);
  await write(
    `r/${slug}.json`,
    json({
      $schema: "https://ui.shadcn.com/schema/registry-item.json",
      ...item,
      files: [{ ...file, content: code }],
    }),
  );
  const markdown = [
    `# ${name}`,
    description,
    guide.note,
    "## Install",
    "~~~sh\nnpx shadcn@latest add " + site + "/r/" + slug + ".json\n~~~",
    `The component file is ${filename}. Dependencies include ${dependencies.join(", ")}.`,
    "## Example",
    `~~~${extension}\n${guide.usage}\n~~~`,
    "## Props",
    guide.props.map(([key, type, note]) => `- ${key} (${type}) — ${note}`).join("\n"),
    "- className (string) — Extra classes on the outer element.",
    "## Keyboard",
    guide.keyboard,
    "",
  ].join("\n\n");
  index.push(`- [${name}](/md/${slug}.md) (${extension.toUpperCase()}) — ${description}`);
  docs.push(markdown);
  await write(`md/${slug}.md`, markdown);
}
await write(
  "r/registry.json",
  json({
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "ordinary-ui",
    homepage: site,
    items,
  }),
);
const artwork = [
  "## Backgrounds",
  "",
  "Save each PNG under public/backgrounds/ and reference it in CSS by its URL.",
  "",
  ...backgrounds.map(
    (image) =>
      `- [${image.name}](/md/${image.slug}.md) — ${image.width} × ${image.height}. ${image.description}`,
  ),
];
index.push("", ...artwork);
docs.push(artwork.join("\n"));
for (const image of backgrounds) {
  const markdown = [
    `# ${image.name}`,
    image.description,
    `[Download PNG](${site}${image.src}) · ${image.width} × ${image.height}`,
    "## Text placement",
    image.placement,
    "## Usage",
    `Save the PNG as public${image.src} and apply the ${image.slug} class to your section.`,
    "~~~css\n" + backgroundExample(image) + "\n~~~",
    "## Accessibility",
    `Use CSS for decorative images. Suggested alt text for an informative image — ${image.alt}`,
    "",
  ].join("\n\n");
  docs.push(markdown);
  await write(`md/${image.slug}.md`, markdown);
}
await write("llms.txt", index.join("\n") + "\n");
await write("llms-full.txt", docs.join("\n---\n\n"));
console.log(`Generated ${items.length} registry items and guides.`);
