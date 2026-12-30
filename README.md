# OrdinaryUI

OrdinaryUI is a collection of 22 interactive React components and two illustrated backgrounds. Watch a short cursor demo, try a component with your own settings, then copy its source or install it with the shadcn CLI.

Prompt Blend and Image Compare use JavaScript with JSX and JSDoc prop hints. The other components use TypeScript with TSX. Each ships as a single file. TypeScript projects can import both formats with `"allowJs": true` in their compiler options.

## Run locally

Use Node.js 22.18 or newer and pnpm 10.34.10.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [the homepage](http://localhost:3000) to try six featured components and copy the install command for your selection. Browse the full [gallery](http://localhost:3000/components) or read [the docs](http://localhost:3000/docs). Hover over a name in the docs sidebar to preview it. On a touchscreen, tap the play icon. Choose the name itself for the interactive playground, settings and code.

Use **Copy for AI** on a component page to copy a prompt, configured example, source file or install command. Opening Cursor, ChatGPT, Claude or v0 passes the selected settings to that service. The prompt links to the public component and example on GitHub, so web assistants can access them even during local development.

To install a component in a React 19 project with Tailwind CSS v4, leave OrdinaryUI running and run the following command in the consuming project.

```sh
npx shadcn@latest add http://localhost:3000/r/mechanical-dial.json
```

The development and production build commands regenerate the registry from [the source files](./packages/registry/src). If you serve the site at another address, set `ORDINARY_URL` to that origin when running the commands.

## AI workflows

Try the [AI collection](http://localhost:3000/components?collection=ai) without credentials. The demos use local data and never schedule a job or send a message.

- [Automation Builder](./packages/registry/src/automation-builder.tsx) runs actions in parallel, merges their output in the order you choose and shows a run log. Try six presets, add or reorder steps and retry a failure without rerunning successful steps.
- [Workflow Router](./packages/registry/src/workflow-router.tsx) animates the branch returned by your classifier.
- [Context Chat](./packages/registry/src/context-chat.tsx) accepts plain text or a stream of chunks and keeps a draft for each source.
- [Agent Schedule](./packages/registry/src/agent-schedule.tsx) emits a five-field UTC cron expression. Pausing or clearing the selection returns `null`.

See the [working examples](./apps/site/examples) for the sample callbacks. Use your own backend for model requests and job scheduling.

## Check the project

```sh
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
pnpm exec playwright install chromium webkit
pnpm build
pnpm test:e2e
```

The browser tests start the production build on port 3217. Set `ORDINARY_TEST_PORT` to use another port.

## Record a cursor demo

The site serves the checked-in recordings. Only contributors updating a demo need FFmpeg with libx264 and Playwright Chromium.

Start the site, then run the recording command in another terminal. Pass one or more component slugs or omit them to refresh the entire library.

```sh
pnpm record:previews prompt-blend hold-button
```

The [recorder](./scripts/record-previews.ts) drives the standalone examples with a mouse in an isolated browser. It saves a silent MP4 and a WebP poster for each theme in [the preview directory](./apps/site/public/previews). Check the recordings in both themes before committing them.

See [the contributor notes](./PROGRESS.md#adding-to-the-library) for adding a component, category or background.

## License

[MIT](./LICENSE)

The four provider icons come from [Lobe Icons](https://github.com/lobehub/lobe-icons) v1.107.0 under the [MIT license](./apps/site/public/providers/LICENSE).
