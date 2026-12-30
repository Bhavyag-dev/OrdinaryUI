"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, Download, Pause, Play, RotateCcw } from "lucide-react";

export type DitherShape = "knot" | "bloom" | "orbit";

export interface DitherFormProps {
  shape?: DitherShape;
  spacing?: number;
  controls?: boolean;
  autoRotate?: boolean;
  className?: string;
}

type Point = [number, number, number];
const poses: Record<DitherShape, Point> = {
  knot: [-0.08, 0.07, -0.39],
  bloom: [0.5, -0.26, 0.28],
  orbit: [-0.33, -0.42, -0.6],
};

// Sample the center line of a tube. The final frame uses a depth buffer, so
// crossings and the cast shadows between different lobes survive rotation.
function path(shape: DitherShape, t: number): Point {
  const { sin, cos } = Math;
  if (shape === "bloom") {
    const r = 2.08 + 0.66 * cos(t * 5);
    return [r * cos(t), r * sin(t), 0.75 * sin(5 * t)];
  }
  if (shape === "orbit") {
    const r = 2.35 + 0.48 * cos(3 * t);
    return [r * cos(2 * t), r * sin(2 * t), 1.08 * sin(3 * t)];
  }
  return [sin(t) + 2 * sin(2 * t), cos(t) - 2 * cos(2 * t), -1.06 * sin(3 * t)];
}

function project(shape: DitherShape, model: Point[], [pitch, yaw, roll]: Point) {
  const [a, b, c] = poses[shape];
  const { sin, cos } = Math;
  const cx = cos(a + pitch),
    sx = sin(a + pitch);
  const cy = cos(b + yaw),
    sy = sin(b + yaw);
  const cz = cos(c + roll),
    sz = sin(c + roll);
  const points: Point[] = [];
  for (const [x, y, z] of model) {
    const u = x * cz - y * sz,
      v = x * sz + y * cz;
    const h = v * sx + z * cx;
    points.push([u * cy + h * sy, v * cx - z * sx, h * cy - u * sy]);
  }
  return points;
}

// Reuse geometry and raster buffers until the canvas needs resizing.
function renderer(canvas: HTMLCanvasElement, shape: DitherShape, spacing: number) {
  const context = canvas.getContext("2d");
  const { width, height } = canvas.getBoundingClientRect();
  if (!context || !width || !height) return;
  const ratio = Math.max(2, Math.min(3, window.devicePixelRatio));
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const step = Math.max(1.2, spacing) / Math.SQRT2;
  const cols = Math.ceil(width / step),
    rows = Math.ceil(height / step);
  const model = Array.from({ length: 360 }, (_, i) => path(shape, (i * Math.PI) / 180));
  const tube = shape === "knot" ? 0.7 : shape === "orbit" ? 0.68 : 0.81;
  const depth = new Float32Array(cols * rows);
  const light = new Float32Array(cols * rows);
  const sizes = Array.from({ length: 24 }, (_, i) => 0.09 + 0.89 * (i / 23) ** 0.72);
  context.setTransform(ratio * step, 0, 0, ratio * step, 0, 0);
  context.fillStyle = getComputedStyle(canvas).color;
  return (angles: Point) => {
    context.clearRect(0, 0, cols + 1, rows + 1);
    depth.fill(-Infinity);
    const points = project(shape, model, angles);
    const xs = points.map((p) => p[0]),
      ys = points.map((p) => p[1]);
    const x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      y0 = Math.min(...ys),
      y1 = Math.max(...ys);
    // Keep the print at a consistent magnification as the silhouette turns.
    const scale =
      0.97 *
      Math.min(cols / (x1 - x0 + 2 * tube), rows / (y1 - y0 + 2 * tube), Math.min(cols, rows) / 7);
    const radius = tube * scale;

    for (const [px, py, pz] of points) {
      const x = cols / 2 + (px - (x0 + x1) / 2) * scale;
      const y = rows / 2 + (py - (y0 + y1) / 2) * scale;
      const left = Math.max(0, Math.ceil(x - radius)),
        right = Math.min(cols - 1, x + radius);
      for (let j = Math.max(0, Math.ceil(y - radius)); j <= Math.min(rows - 1, y + radius); j++) {
        const dy = j - y;
        const r2 = radius * radius - dy * dy;
        for (let i = left + ((left + j) & 1); i <= right; i += 2) {
          const dx = i - x;
          const dz2 = r2 - dx * dx;
          if (dz2 < 0) continue;
          const dz = Math.sqrt(dz2);
          const z = pz * scale + dz;
          const n = j * cols + i;
          if (z <= depth[n]) continue;
          depth[n] = z;
          light[n] = (-0.48 * dx - 0.68 * dy + 0.55 * dz) / radius;
        }
      }
    }

    const shades: Path2D[] = Array.from({ length: 24 }, () => new Path2D());
    for (let y = 0; y < rows; y++) {
      for (let x = y & 1; x < cols; x += 2) {
        const n = y * cols + x;
        if (depth[n] === -Infinity) continue;
        let occlusion = 0;
        for (let k = 1; k <= 7; k++) {
          const d = Math.ceil((k * radius) / 5);
          if (y >= d && x >= d && depth[n - d * (cols + 1)] > depth[n] + 0.9 * d) {
            occlusion = 0.72 - k * 0.06;
            break;
          }
        }
        const ink = Math.min(1, Math.max(0, 0.74 - light[n] * 0.64 + occlusion));
        const level = Math.round(23 * ink);
        const size = sizes[level];
        shades[level].moveTo(x + size, y);
        shades[level].arc(x, y, size, 0, Math.PI * 2);
      }
    }
    for (const group of shades) context.fill(group);
  };
}

const motionQuery = "(prefers-reduced-motion: no-preference)";
function watchMotion(notify: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

type Rotation = {
  angles: Point;
  velocity: [number, number];
  phase: number;
  lastInput: number;
  turn: { from: Point; to: Point; start: number } | null;
};

function advance(state: Rotation, now: number, dt: number, playing: boolean) {
  const { angles, velocity, turn } = state;
  if (turn) {
    const progress = Math.min(1, Math.max(0, (now - turn.start) / 260));
    const remaining = (1 - progress) ** 3;
    for (let i = 0; i < 3; i++) {
      angles[i] = turn.to[i] + (turn.from[i] - turn.to[i]) * remaining;
    }
    if (progress === 1) state.turn = null;
    return true;
  }
  if (!playing) return false;

  // Integrate the throw with exponential friction, independent of refresh rate.
  const coasting = Math.hypot(...velocity) > 0.012;
  if (coasting) {
    const decay = Math.exp(-5.5 * dt);
    for (let i = 0; i < 2; i++) {
      angles[i] += (velocity[i] * (1 - decay)) / 5.5;
      velocity[i] *= decay;
    }
  }
  const blend = Math.min(1, Math.max(0, (now - state.lastInput - 950) / 900));
  if (!blend) return coasting;

  // Add only the change in tilt so resuming never resets the user's pose.
  const phase = state.phase;
  const next = phase + dt * 0.21 * blend * blend * (3 - 2 * blend);
  angles[0] += 0.32 * (Math.sin(2 * next) - Math.sin(2 * phase));
  angles[1] += 0.43 * (Math.sin(1.5 * next) - Math.sin(1.5 * phase));
  angles[2] += next - phase;
  state.phase = next;
  return true;
}

export function DitherForm({
  shape = "knot",
  spacing = 3,
  controls = true,
  autoRotate = true,
  className = "",
}: DitherFormProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const allowMotion = useSyncExternalStore(
    watchMotion,
    () => window.matchMedia(motionQuery).matches,
    () => false,
  );
  const [playback, setPlayback] = useState<boolean | null>(null);
  const playing = autoRotate && (playback ?? allowMotion);
  const rotation = useRef<Rotation>({
    angles: [0, 0, 0],
    velocity: [0, 0],
    phase: 0,
    lastInput: -Infinity,
    turn: null,
  });
  const requestDraw = useRef<() => void>(() => {});
  const drag = useRef<{ x: number; y: number; time: number; id: number } | null>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (!canvas.current) return;
    const node = canvas.current;
    const state = rotation.current;
    let paint: ReturnType<typeof renderer>;
    let visible = !("IntersectionObserver" in window);
    let frame = 0,
      last = 0;
    let dirty = true;

    function schedule(force = false) {
      if ((visible || force) && !document.hidden && !frame) frame = requestAnimationFrame(tick);
    }
    function tick(now: number) {
      frame = 0;
      // Cap idle redraws at 30 fps. Pointer input always renders on the next frame.
      if (!dirty && !state.turn && last && now - last < 1000 / 30 - 1) {
        schedule();
        return;
      }
      const dt = last ? Math.min(0.065, (now - last) / 1000) : 0;
      last = now;
      const changed = visible && !drag.current && advance(state, now, dt, playing);
      if (!paint) paint = renderer(node, shape, spacing);
      if (dirty || changed) paint?.(state.angles);
      dirty = false;
      if (!drag.current && (playing || state.turn)) schedule();
    }
    function draw() {
      dirty = true;
      // Even below the fold, keep a first still frame ready for a quick scroll.
      schedule(!paint);
    }
    function refresh() {
      paint = undefined;
      draw();
    }
    function sync() {
      cancelAnimationFrame(frame);
      frame = last = 0;
      draw();
    }

    requestDraw.current = draw;
    const observer = visible
      ? null
      : new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          sync();
        });
    observer?.observe(node);
    const resize = new ResizeObserver(refresh);
    const theme = new MutationObserver(refresh);
    resize.observe(node);
    theme.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style", "data-theme"],
    });
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", refresh);
    document.addEventListener("visibilitychange", sync);
    draw();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      theme.disconnect();
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      scheme.removeEventListener("change", refresh);
    };
  }, [shape, spacing, playing, className]);

  function turn(pitch = 0, yaw = 0) {
    const state = rotation.current;
    const [p, y, r] = state.turn?.to ?? state.angles;
    const reset = !pitch && !yaw;
    const to: Point = reset ? [0, 0, 0] : [p + pitch, y + yaw, r];
    const from: Point = [...state.angles];
    if (reset) {
      state.phase = 0;
      // Take the shortest path back, even after several full turns.
      for (let i = 0; i < 3; i++) from[i] = Math.atan2(Math.sin(from[i]), Math.cos(from[i]));
    }
    state.velocity = [0, 0];
    state.lastInput = performance.now();
    state.turn = allowMotion ? { from, to, start: state.lastInput } : null;
    if (!state.turn) state.angles = to;
    requestDraw.current();
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x,
      dy = event.clientY - start.y;
    if (!moved.current && Math.hypot(dx, dy) < 3) return;
    moved.current = true;
    const state = rotation.current;
    const dt = Math.max(0.008, (event.timeStamp - start.time) / 1000);
    const distance = [-dy * 0.012, dx * 0.012];
    for (let i = 0; i < 2; i++) {
      state.angles[i] += distance[i];
      const speed = Math.max(-5, Math.min(5, distance[i] / dt));
      state.velocity[i] += (speed - state.velocity[i]) * 0.45;
    }
    start.x = event.clientX;
    start.y = event.clientY;
    start.time = event.timeStamp;
    requestDraw.current();
  }

  function release(event: PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    drag.current = null;
    const state = rotation.current;
    if (
      !playing ||
      !allowMotion ||
      event.type !== "pointerup" ||
      event.timeStamp - start.time > 85
    ) {
      state.velocity = [0, 0];
    }
    state.lastInput = performance.now();
    requestDraw.current();
  }

  function download() {
    const node = canvas.current;
    if (!node) return;
    const link = document.createElement("a");
    link.download = `${shape}.png`;
    link.href = node.toDataURL("image/png");
    link.click();
  }

  const icon =
    "col-start-1 row-start-1 motion-safe:transition-[scale,opacity] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.2,0,0,1)]";
  const action =
    "grid size-9 place-items-center rounded-full text-current hover:bg-black/5 motion-safe:transition-[scale,background-color] motion-safe:duration-150 motion-safe:ease-out motion-safe:enabled:active:scale-[.96] dark:hover:bg-white/10";
  const playbackLabel = playing ? "Pause rotation" : "Play rotation";
  const toggle = autoRotate && (
    <button
      type="button"
      aria-label={playbackLabel}
      title={playbackLabel}
      data-playback=""
      className={`${action} ${controls ? "" : "absolute right-0 bottom-0"}`}
      onClick={() => {
        rotation.current.velocity = [0, 0];
        rotation.current.lastInput = -Infinity;
        setPlayback(!playing);
      }}
    >
      <Pause
        size={15}
        fill="currentColor"
        className={`${icon} ${playing ? "opacity-100" : "scale-50 opacity-0"}`}
      />
      <Play
        size={15}
        fill="currentColor"
        className={`${icon} ${playing ? "scale-50 opacity-0" : "opacity-100"}`}
      />
    </button>
  );
  return (
    <div className={`relative flex w-full flex-col items-center ${className}`}>
      <button
        type="button"
        aria-label={`Rotate ${shape}. Drag or use arrow keys. Activate to turn right.`}
        className="block aspect-[1.25] min-h-0 w-full flex-1 cursor-grab touch-none select-none rounded-lg active:cursor-grabbing"
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          drag.current = {
            x: event.clientX,
            y: event.clientY,
            time: event.timeStamp,
            id: event.pointerId,
          };
          moved.current = false;
          rotation.current.turn = null;
          rotation.current.velocity = [0, 0];
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onClick={(event) => {
          if (!event.detail || !moved.current) turn(0, Math.PI / 6);
        }}
        onKeyDown={(event) => {
          const directions: Record<string, [number, number]> = {
            ArrowLeft: [0, -0.2],
            ArrowRight: [0, 0.2],
            ArrowUp: [0.2, 0],
            ArrowDown: [-0.2, 0],
          };
          if (event.key === "Home") {
            event.preventDefault();
            turn();
          }
          const direction = directions[event.key];
          if (direction) {
            event.preventDefault();
            turn(...direction);
          }
        }}
      >
        <canvas className="block size-full" aria-hidden="true" ref={canvas} />
      </button>
      {controls ? (
        <div className="mt-2 flex items-center justify-center gap-1">
          <button
            type="button"
            className={action}
            aria-label="Turn left"
            onClick={() => turn(0, -Math.PI / 6)}
          >
            <ArrowLeft size={16} />
          </button>
          <button
            type="button"
            className={action}
            aria-label="Reset orientation"
            onClick={() => turn()}
          >
            <RotateCcw size={15} />
          </button>
          <button
            type="button"
            className={action}
            aria-label="Turn right"
            onClick={() => turn(0, Math.PI / 6)}
          >
            <ArrowRight size={16} />
          </button>
          {toggle}
          <button type="button" className={action} aria-label="Download PNG" onClick={download}>
            <Download size={16} />
          </button>
        </div>
      ) : (
        toggle
      )}
    </div>
  );
}
