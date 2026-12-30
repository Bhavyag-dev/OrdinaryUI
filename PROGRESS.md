# OrdinaryUI preview

The site uses a plain wordmark while the logo is undecided. Open [the logo studies](./Ordinary-UI-Logo-Studies.html) directly in a browser to compare the twelve concepts offline.

## Available now

- [x] Review comparable libraries and document 50 concepts and 11 release choices.
- [x] Establish a pnpm workspace and compatible framework versions.
- [x] Add a homepage with the interactive Cloud Range print, six live examples, installation commands and shared navigation.
- [x] Build the grouped gallery, search, light default theme, documentation and standalone demos. Preference changes persist across visits.
- [x] Organize 22 components under AI, Buttons, Review, Time and Media. Keep the two PNGs and their guides under Backgrounds.
- [x] Add a parallel workflow builder with six editable presets, a branching workflow, streaming chat and a UTC schedule editor with local examples.
- [x] Animate the three sculptures, with pause controls and reduced motion support.
- [x] Support swiping, keyboard review and undo in Approval Stack.
- [x] Give each background a guide with responsive crop previews, sample headings, CSS and original PNG downloads.
- [x] Show cursor demos for all 22 components in both themes, with still previews for reduced motion.
- [x] Ship JSX and TSX source files with matching examples, syntax highlighting and Markdown guides.
- [x] Include copy and assistant actions for every component, using its current settings and package manager.
- [x] Install all 22 registry items in a clean ES2022 React project and compile the 22 usage snippets and all 50 preset examples.
- [x] Check unit behavior, browser flows, keyboard input, mobile layout, contrast and dark mode.
- [x] Run the production build and test it in Chromium and WebKit.

## Adding to the library

The [catalog](./packages/registry/catalog.ts) drives the filters, search results and documentation sidebar. To add another component category, add its display name to `collections` and use that name as the `collection` of a component in `catalog`.

For a new component, add its self-contained file in [registry source](./packages/registry/src) and its sample in [examples](./apps/site/examples). Match both filenames to the slug and `extension` in the catalog. Use `jsx` with JSDoc for a simple JavaScript control or `tsx` for a typed API. Add an explicit [package export](./packages/registry/package.json) for JSX files. Register the props and usage in [guides](./packages/registry/guides.ts) and the variants and controls in [the demo map](./apps/site/components/example.tsx). Running `pnpm registry` rebuilds the installable source and Markdown files.

For another PNG, place the original in [public/backgrounds](./apps/site/public/backgrounds) and add a record to `backgrounds` in the catalog. Use the filename without `.png` as the slug. Give it a description, alt text, placement advice and a sample title with its alignment. Include the pixel dimensions and set `position` to the part of the image that should stay in view in a narrow crop. Run `pnpm registry` to refresh the generated indexes.

Each component also needs a short caption in [the player](./apps/site/components/demo-preview.tsx) and a gesture in [the recording script](./scripts/record-previews.ts). Follow the [recording instructions](./README.md#record-a-cursor-demo) when the example changes.

The gallery’s **Preview your own** button opens a temporary local file. It leaves the catalog unchanged.

## Proposed for later

- [ ] Decide on a final logo.
- [ ] Review integration guides, agent support and release infrastructure before publishing.
