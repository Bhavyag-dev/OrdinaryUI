// Run against a local OrdinaryUI server with Playwright Chromium and FFmpeg (libx264).
// pnpm record:previews [component-slug ...]  — never run as part of the site build.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium, type Browser, type Locator, type Page } from "@playwright/test";
import { catalog, findItem, type Slug } from "../packages/registry/catalog.ts";

const origin = process.env.ORDINARY_URL ?? "http://localhost:3000";
const output = "apps/site/public/previews";
const fps = 30;
const width = 400;
const height = 300;
const scale = 2;
type Point = { x: number; y: number };
type Target = Locator | Point;
const queries: Partial<Record<Slug, string>> = {
  "voice-transcript": "?autoPlay=false",
  "image-compare": "?reveal=false",
  "dither-form": "?variant=Bloom",
};

async function prepare(page: Page, slug: Slug, theme: string) {
  await page.addInitScript((value) => localStorage.setItem("ordinary-theme", value), theme);
  await page.route("**/sessions", (route) => route.abort());
  const start = new Date("2026-10-28T12:00:00Z");
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 1000));
  await page.goto(origin + "/demo/" + slug + (queries[slug] ?? ""), { waitUntil: "networkidle" });
  // Frame the existing standalone demo. Leave space for the split menu when it opens.
  await page.addStyleTag({
    content:
      `.demo { width: ${width}px; height: ${height}px; min-height: 0; padding: 0; overflow: hidden }` +
      ".demo > :not(.stage), agentation-toolbar { display: none !important }" +
      ".demo .stage { min-height: 0; width: " +
      (slug === "dither-form" ? 272 : 360) +
      "px; margin: auto; padding: 0; padding-bottom:" +
      (slug === "split-button" ? 114 : 0) +
      "px }",
  });
  await page
    .locator("html." + theme + " .stage > *")
    .first()
    .waitFor({ state: "attached" });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(Array.from(document.images, (img) => img.decode()));
    const pointer = document.createElement("div");
    pointer.id = "demo-pointer";
    pointer.style.cssText = "position:fixed;top:0;left:0;z-index:99;opacity:0;pointer-events:none";
    pointer.innerHTML =
      '<div style="position:absolute;inset:-15px auto auto -15px;width:30px;height:30px;border-radius:50%;background:#4588ff40;box-shadow:0 0 0 1.3px #4588ffab,inset 0 0 0 1px #ffffff78"></div>' +
      '<svg width="26" height="30" viewBox="0 0 26 30" style="position:absolute;top:-3px;left:-3px;filter:drop-shadow(0 2px 2px #0005);transform-origin:3px 3px"><path d="M3 3 22 16.2 13.8 17.4 9.2 25Z" fill="#151517" stroke="white" stroke-width="2.1" stroke-linejoin="round"/></svg>';
    document.body.append(pointer);
  });
  await page.clock.runFor(700);
  await page.evaluate(() => {
    for (const a of document.getAnimations()) {
      if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish();
    }
  });
}

async function record(browser: Browser, slug: Slug, theme: string, dest: string) {
  const page = await browser.newPage({
    // Leave room for the full scaled capture. Chromium can otherwise cull animated
    // layers on the right or bottom of the frame while their transforms change.
    viewport: { width: width * scale, height: height * scale },
    deviceScaleFactor: scale,
    reducedMotion: "no-preference",
  });
  page.setDefaultTimeout(5000);
  const name = slug + "-" + theme;
  const file = join(dest, name);
  try {
    await prepare(page, slug, theme);
    const cdp = await page.context().newCDPSession(page);
    const capture = async (format: "png" | "webp") => {
      const { data } = await cdp.send("Page.captureScreenshot", {
        format,
        quality: 96,
        // CDP interprets the clip scale separately from the page's device scale.
        clip: { x: 0, y: 0, width, height, scale },
      });
      return Buffer.from(data, "base64");
    };
    const poster = await capture("webp");
    await writeFile(file + ".webp", poster);
    await page.evaluate(
      async (url) => {
        const cover = new Image();
        cover.id = "demo-cover";
        cover.src = url;
        cover.style.cssText =
          "position:fixed;top:0;left:0;z-index:100;width:400px;opacity:0;pointer-events:none";
        await cover.decode();
        document.body.append(cover);
      },
      "data:image/webp;base64," + poster.toString("base64"),
    );

    const encoder = spawn(
      "ffmpeg",
      [
        "-loglevel",
        "error",
        "-y",
        "-framerate",
        String(fps),
        "-f",
        "image2pipe",
        "-i",
        "pipe:0",
        "-an",
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "18",
        "-threads",
        "3",
        "-vf",
        "scale=out_color_matrix=bt709",
        "-colorspace",
        "bt709",
        "-color_trc",
        "bt709",
        "-color_primaries",
        "bt709",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        file + ".mp4",
      ],
      { stdio: ["pipe", "ignore", "inherit"] },
    );
    const encoded = once(encoder, "close");
    let frame = 0;
    let pos = { x: 344, y: 247 };
    let down = false;
    let pressFrame = -100;
    async function tick(opacity = 1, cover = 0) {
      const dt = Math.round(((frame + 1) * 1000) / fps) - Math.round((frame * 1000) / fps);
      await page.clock.runFor(dt);
      await page.evaluate(
        ({ pos, dt, down, age, alpha, cover }) => {
          // Playwright controls JS time. Advance CSS and Web Animations by the same interval.
          for (const a of document.getAnimations()) {
            if (a.playState === "finished") continue;
            if (a.playState !== "paused") {
              a.pause();
              a.currentTime = 0;
            } else a.currentTime = Number(a.currentTime) + dt;
            if (Number(a.currentTime) >= Number(a.effect?.getComputedTiming().endTime)) a.finish();
          }
          const pointer = document.getElementById("demo-pointer")!;
          pointer.style.opacity = String(alpha);
          pointer.style.transform = "translate(" + pos.x + "px," + pos.y + "px)";
          const ring = pointer.firstElementChild as HTMLElement;
          const progress = Math.min(1, age / 12);
          ring.style.transform = "scale(" + (0.35 + 0.95 * (1 - (1 - progress) ** 2)) + ")";
          ring.style.opacity = String(Math.max(down ? 0.5 : 0, 1 - progress));
          (pointer.lastElementChild as SVGElement).style.transform = down ? "scale(.91)" : "";
          document.getElementById("demo-cover")!.style.opacity = String(cover);
        },
        { pos, dt, down, age: frame - pressFrame, alpha: Math.min(opacity, frame / 5), cover },
      );
      const chunk = await capture("png");
      if (!encoder.stdin.write(chunk)) await once(encoder.stdin, "drain");
      frame++;
    }
    async function wait(ms: number, opacity = 1) {
      for (let i = 0; i < Math.round((ms * fps) / 1000); i++) await tick(opacity);
    }
    async function at(target: Locator, x = 0.5, y = 0.5) {
      const box = await target.boundingBox();
      if (!box) throw new Error("Missing target: " + target);
      return { x: box.x + box.width * x, y: box.y + box.height * y };
    }
    async function move(target: Target, ms = 560, bend = 16) {
      const to = "x" in target ? target : await at(target);
      if (to.x < 0 || to.x >= width || to.y < 0 || to.y >= height)
        throw new Error("Outside frame " + JSON.stringify(to));
      const from = pos;
      const steps = Math.round((ms * fps) / 1000);
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const s = t * t * (3 - 2 * t);
        pos = {
          x: from.x + (to.x - from.x) * s,
          y: from.y + (to.y - from.y) * s - bend * Math.sin(s * Math.PI),
        };
        await page.mouse.move(pos.x, pos.y);
        await tick();
      }
    }
    async function press() {
      await wait(100);
      down = true;
      pressFrame = frame;
      await page.mouse.down();
      await wait(100);
    }
    async function release() {
      await page.mouse.up();
      down = false;
      await wait(100);
    }
    async function click(target: Target, ms = 480) {
      await move(target, ms, 7);
      await press();
      await release();
    }
    const stage = page.locator(".stage");
    const button = (name: string | RegExp) =>
      stage.getByRole("button", { name, exact: typeof name === "string" });
    const slider = stage.getByRole("slider").first();
    try {
      await actions[slug]({ stage, button, slider, at, move, click, wait, press, release });
      await wait(300);
      const from = pos;
      for (let i = 1; i <= 12; i++) {
        const t = i / 12;
        pos = { x: from.x + 32 * t * t, y: from.y + 18 * t * t };
        await tick(1 - t);
      }
      await wait(480, 0);
      // Dissolve back to the first frame, so a loop never visibly resets a control.
      for (let i = 1; i <= 8; i++) await tick(0, i / 8);
    } finally {
      encoder.stdin.end();
      const [code] = await encoded;
      if (code !== 0) throw new Error("Encoding failed for " + name);
    }
    for (const ext of [".webp", ".mp4"]) await rename(file + ext, join(output, name + ext));
    console.log(name, frame + " frames");
  } finally {
    await page.close();
  }
}

type Steps = {
  stage: Locator;
  button: (name: string | RegExp) => Locator;
  slider: Locator;
  at: (loc: Locator, x?: number, y?: number) => Promise<Point>;
  move: (target: Target, ms?: number, bend?: number) => Promise<void>;
  click: (target: Target, ms?: number) => Promise<void>;
  wait: (ms: number) => Promise<void>;
  press: () => Promise<void>;
  release: () => Promise<void>;
};

const actions: Record<Slug, (steps: Steps) => Promise<void>> = {
  async "automation-builder"({ stage, button, click, at, move, wait }) {
    await click(button("Test run"), 510);
    await move({ x: 339, y: 202 }, 370);
    await wait(2320);
    for (const [name, letter] of [
      ["AI action", "o"],
      ["Save to", "j"],
    ]) {
      const choice = stage.getByRole("combobox", { name });
      await move(await at(choice, 0.62, 0.87), 470);
      await choice.press(letter);
      await wait(230);
    }
    await click(button("Test run"), 470);
    await move({ x: 320, y: 207 }, 450);
    await wait(2170);
  },
  async "agent-schedule"({ slider, at, move, press, release, click, wait, button }) {
    await move(await at(slider, 0.365), 540);
    await press();
    await move(await at(slider, 0.825), 1500, 0);
    await release();
    await wait(560);
    await click(button("Saturday"), 420);
    await wait(400);
    await move(await at(slider, 0.825), 350);
    await press();
    await move(await at(slider, 0.385), 1200, 0);
    await release();
  },
  async "context-chat"({ button, click, move, wait }) {
    await click(button("Who owns it?"), 620);
    await move({ x: 224, y: 160 }, 450);
    await wait(1080);
    await click(button("Any blockers?"), 460);
    await move({ x: 321, y: 197 }, 510);
    await wait(1140);
  },
  async "workflow-router"({ button, click, wait, move }) {
    await click(button("Run Double charge"), 530);
    await move({ x: 335, y: 201 }, 530, 12);
    await wait(1430);
    await click(button("Run Order status"), 640);
    await move({ x: 218, y: 229 }, 470);
    await wait(1440);
  },
  async "voice-transcript"({ button, slider, click, at, wait }) {
    await click(button("Play transcript"), 620);
    await wait(710);
    await click(await at(slider, 0.64, 0.37), 540);
    await wait(720);
    await click(button("Pause transcript"));
  },
  async "prompt-blend"({ at, slider, button, move, press, release, click }) {
    await move(await at(slider, 0.64, 0.91));
    await press();
    await move(await at(slider, 0.26, 0.91), 720, 0);
    await release();
    await click(button("Swap weights"), 580);
  },
  async "citation-tabs"({ button, click, wait }) {
    await click(button(/^Source 02/), 600);
    await wait(560);
    await click(button(/^Source 03/), 360);
    await wait(420);
  },
  async "agent-trace"({ button, click, move, wait }) {
    await click(button("Retry"), 630);
    await move({ x: 325, y: 228 }, 420, -5);
    await wait(600);
    await click(button(/^Read two sources/), 540);
  },
  async "context-budget"({ button, click, wait }) {
    await click(button("Fit to limit"), 650);
    await wait(670);
    await click(button("Select all"), 320);
  },
  async "prompt-builder"({ button, click, wait, move }) {
    await click(button("Shuffle"), 600);
    await move({ x: 106, y: 223 }, 360, -4);
    await wait(500);
    await click(button("Shuffle"), 330);
  },
  async "intent-button"({ button, click, wait, at }) {
    await click(button("Archive"));
    await wait(320);
    await click(button("Confirm archive"), 300);
    await wait(440);
    await click(await at(button("Archived Undo"), 0.78), 440);
  },
  async "hold-button"({ button, at, move, press, release, wait }) {
    await move(await at(button("Hold to publish"), 0.84, 0.67), 640);
    await press();
    await wait(1420);
    await release();
    await wait(420);
  },
  async "split-button"({ button, stage, click, wait }) {
    await click(button("Choose action"));
    await wait(300);
    await click(stage.getByRole("menuitemradio", { name: "Markdown" }), 620);
  },
  async "approval-stack"({ stage, at, move, press, release, button, click, wait }) {
    const card = await at(stage.locator('[data-depth="0"]'), 0.42, 0.53);
    await move(card);
    await press();
    await move({ x: card.x + 119, y: card.y - 12 }, 660, -6);
    await release();
    await wait(480);
    await click(button("Undo last decision"));
  },
  async "patch-review"({ button, click, wait }) {
    await click(button("Apply"));
    await wait(380);
    await click(button("Keep"), 350);
    await wait(380);
    await click(button("Result"));
  },
  async "revision-rail"({ button, click, wait }) {
    await click(button(/^Preview 03/));
    await wait(250);
    await click(button(/^Preview 02/), 350);
    await wait(310);
    await click(button("Restore"), 540);
  },
  async "paper-receipt"({ button, click, wait, move }) {
    await click(button("View 3 items"), 620);
    await move({ x: 293, y: 167 }, 520, -6);
    await wait(560);
    await click(button("Hide details"));
  },
  async "overlap-clock"({ slider, at, move, press, release, wait, button, click }) {
    await move(await at(slider, 0.61));
    await press();
    await move(await at(slider, 0.29), 800, 0);
    await release();
    await wait(370);
    await click(button("Find overlap"));
  },
  async "mechanical-dial"({ at, slider, move, press, release, wait }) {
    const start = await at(slider, 0.66, 0.37);
    await move(start);
    await press();
    await move({ x: start.x - 43, y: start.y + 29 }, 720, 8);
    await wait(160);
    await move({ x: start.x + 8, y: start.y - 21 }, 820, 10);
    await release();
  },
  async "image-compare"({ at, slider, move, press, release }) {
    await move(slider);
    await press();
    for (const x of [0.19, 0.83, 0.5]) await move(await at(slider, x), x === 0.83 ? 890 : 660, 0);
    await release();
  },
  async "dither-form"({ stage, at, move, press, release, wait }) {
    const start = await at(stage.locator("canvas"), 0.35, 0.57);
    await move(start);
    await press();
    await move({ x: start.x + 105, y: start.y - 58 }, 990, -14);
    await release();
    await wait(710);
  },
  async "signal-window"({ stage, at, move, press, release, button, click, wait }) {
    const start = await at(stage.locator('label:has([aria-label="Selection start"])'));
    await move(start);
    await press();
    await move({ x: start.x + 59, y: start.y }, 800, 0);
    await release();
    await wait(430);
    await click(button("Reset selection"));
  },
};

const requested = process.argv.slice(2);
if (requested.some((name) => !findItem(name)))
  throw new Error("Use a component slug from the catalog.");
const jobs = catalog
  .filter((c) => !requested.length || requested.includes(c.slug))
  .flatMap(({ slug }) => ["light", "dark"].map((theme) => ({ slug, theme })));
await mkdir(output, { recursive: true });
const dest = await mkdtemp(join(output, ".capture-"));
const browser = await chromium.launch();
try {
  async function worker() {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      try {
        await record(browser, job.slug, job.theme, dest);
      } catch (error) {
        console.error(job, error);
        process.exitCode = 1;
      }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
} finally {
  await browser.close();
  await rm(dest, { recursive: true, force: true });
}
