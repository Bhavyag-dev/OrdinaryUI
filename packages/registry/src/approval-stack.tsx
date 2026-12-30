"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Check, CheckCheck, Files, RotateCcw, Undo2, X } from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useIsPresent,
  useMotionValue,
  usePresenceData,
  useTransform,
} from "motion/react";

export type ApprovalItem = { id: string; title: string; detail: string; icon?: ReactNode };
export type Decision = { id: string; verdict: "approved" | "skipped" };
export interface ApprovalStackProps {
  items: ApprovalItem[];
  onChange?: (decisions: Decision[]) => void;
  swipe?: boolean;
  className?: string;
}

const motionQuery = "(prefers-reduced-motion: reduce)";
function watchMotion(notify: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

const spring = { type: "spring", duration: 0.36, bounce: 0 } as const;
// Each card keeps its print as it moves through the deck.
const prints = [
  "bg-[#3035ee] text-white [--line-ink:#67faff]",
  "bg-[#ff66c5] text-[#320d36] [--line-ink:#930059]",
  "bg-[#c0fb30] text-[#123021] [--line-ink:#008343]",
];
const finish = "bg-[#13182c] text-white [--line-ink:#52fac2]";

function Ribbon({ variant, playing }: { variant: number; playing: boolean }) {
  // Slice a twisting ribbon into ellipses. Staggering the rotation sends a
  // wave along the contour without a frame loop or any React updates.
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 164 105"
      fill="none"
      stroke="var(--line-ink)"
      strokeWidth="1.6"
      className="block size-full overflow-visible"
    >
      {Array.from({ length: 23 }, (_, i) => {
        const t = i / 22;
        const x = variant === 1 ? 94 : 38 + 119 * t;
        const y = variant === 1 ? 45 : 41 + 16 * Math.sin(t * Math.PI);
        const angle = variant === 1 ? t * 180 : variant === 2 ? 37 - t * 125 : t * 155 - 28;
        return (
          <g
            key={i}
            transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(2)})`}
          >
            <ellipse rx={variant === 1 ? 22 : 19} ry={variant === 1 ? 58 : variant === 2 ? 49 : 45}>
              {playing && (
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  values="0;32;0;-32;0"
                  dur="5s"
                  begin={`-${(t * (variant === 1 ? 5 : 1.8)).toFixed(2)}s`}
                  repeatCount="indefinite"
                  calcMode="spline"
                  keySplines=".33 .53 .66 1; .33 0 .66 .47; .33 .53 .66 1; .33 0 .66 .47"
                />
              )}
            </ellipse>
          </g>
        );
      })}
    </svg>
  );
}

type Move = { id: string; distance: number; undo: boolean };
type TicketProps = {
  item?: ApprovalItem;
  index: number;
  count: number;
  depth: number;
  summary: string;
  swipe: boolean;
  holding: boolean;
  setHolding: (holding: boolean) => void;
  decide: (verdict: Decision["verdict"]) => void;
  visible: boolean;
  reduced: boolean;
};

function Ticket({
  item,
  index,
  count,
  depth,
  summary,
  swipe,
  holding,
  setHolding,
  decide,
  reduced,
  visible,
}: TicketProps) {
  const present = useIsPresent();
  const move: Move | undefined = usePresenceData();
  const front = depth === 0;
  const interactive = front && present && swipe && !!item;
  const gesture = useRef<{
    id: number;
    start: number;
    origin: number;
    y: number;
    last: number;
    time: number;
    speed: number;
    moved: boolean;
    width: number;
  } | null>(null);
  const x = useMotionValue(0);
  const tilt = useTransform(x, [-250, 0, 250], [-11, 0, 11]);
  const icon = useTransform(x, [5, 27], [1, 0]);
  const approve = useTransform(x, [21, 60], [0, 1]);
  const drift = useTransform(x, [-100, 0, 150], [64, 0, -24]);
  const skip = useTransform(x, [-60, -21], [1, 0]);
  const fan = holding && !reduced;
  const layer = depth > 0 && fan ? depth - 0.48 : depth;
  const color = index % prints.length;
  const returning = move?.undo && item?.id === move.id;
  const departing = !present && item && move?.id === item.id && !move.undo;
  const approved = departing && move.distance > 0;
  const skipped = departing && move.distance < 0;
  const stamp =
    "absolute flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-semibold tracking-tight shadow-sm";
  const showStamp = front && (holding || departing);
  const imprint = reduced || holding ? false : { scale: 0.75 };

  function start(event: PointerEvent<HTMLDivElement>) {
    if (!interactive || !event.isPrimary || event.button !== 0 || gesture.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    x.stop();
    gesture.current = {
      id: event.pointerId,
      start: event.clientX,
      origin: x.get(),
      y: event.clientY,
      last: event.clientX,
      time: event.timeStamp,
      speed: 0,
      moved: false,
      width: event.currentTarget.offsetWidth,
    };
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || event.pointerId !== g.id) return;
    const travel = event.clientX - g.start;
    if (!g.moved) {
      if (Math.abs(travel) < 5 || Math.abs(travel) < Math.abs(event.clientY - g.y)) return;
      g.moved = true;
      setHolding(true);
    }
    const dt = Math.max(8, event.timeStamp - g.time);
    g.speed = 0.6 * ((event.clientX - g.last) / dt) + 0.4 * g.speed;
    g.last = event.clientX;
    g.time = event.timeStamp;
    // Direct tracking near the decision point, a little resistance near the edge.
    const dx = g.origin + travel;
    const limit = g.width * 0.55;
    const extra = Math.max(0, Math.abs(dx) - limit);
    x.set(
      Math.sign(dx) *
        (Math.min(Math.abs(dx), limit) + limit * 0.4 * (1 - Math.exp(-extra / limit))),
    );
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || event.pointerId !== g.id) return;
    gesture.current = null;
    setHolding(false);
    const dx = g.last - g.start;
    const speed = event.timeStamp - g.time < 80 ? g.speed * Math.sign(dx) : 0;
    const far = Math.abs(dx) >= g.width * 0.28;
    const flick = Math.abs(dx) >= g.width * 0.14 && speed > 0.7;
    if (event.type === "pointerup" && interactive && g.moved && (far || flick)) {
      decide(dx > 0 ? "approved" : "skipped");
    } else if (reduced) x.jump(0);
    else animate(x, 0, spring);
  }

  return (
    <motion.div
      aria-hidden={!front || !present}
      inert={!front || !present}
      data-depth={depth}
      className={`relative col-start-1 row-start-1 flex min-h-[150px] min-w-0 flex-col justify-between gap-6 overflow-hidden rounded-[19px] px-[clamp(14px,6cqw,18px)] pt-[14px] pb-[17px] shadow-[inset_0_1px_0_#ffffff38,0_1px_2px_#0e10210f,0_9px_17px_-10px_#17162b55] ${item ? prints[color] : finish} ${interactive ? "touch-pan-y cursor-grab select-none active:cursor-grabbing" : ""}`}
      style={{
        x,
        rotate: reduced || !front ? 0 : tilt,
        zIndex: !present && front ? 5 : 3 - depth,
        originY: 0,
      }}
      initial={
        reduced
          ? false
          : returning
            ? { x: move.distance, opacity: 0 }
            : { opacity: 0, scale: 0.9, y: -10 }
      }
      animate={{
        x: 0,
        opacity: 1,
        y: -9 * layer,
        scale: 1 - 0.072 * layer,
        rotateZ: front ? 0 : (depth === 1 ? -1 : 1) * (fan ? 4 : 2.6),
      }}
      transition={
        reduced
          ? { duration: 0 }
          : { ...spring, opacity: { type: "tween", duration: 0.14, ease: "easeOut" } }
      }
      exit="leave"
      variants={{
        leave: (action: Move | undefined) => {
          if (reduced || !front || !item || action?.id !== item.id || action.undo)
            return { opacity: 0, transition: { duration: reduced ? 0 : 0.1 } };
          // A button press gets a short stamp impression. An active swipe
          // continues in the same direction as soon as the pointer lifts.
          return {
            x: action.distance,
            y: -13,
            opacity: 0,
            transition: {
              duration: holding ? 0.2 : 0.25,
              delay: holding ? 0 : 0.065,
              ease: holding ? [0.15, 0.56, 0.35, 1] : [0.32, 0, 0.36, 1],
              opacity: { delay: holding ? 0.04 : 0.14, duration: 0.13, ease: "easeIn" },
            },
          };
        },
      }}
      onPointerDown={start}
      onPointerMove={drag}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      <motion.div
        className="pointer-events-none absolute -top-[26px] -right-[8px] h-[105px] w-[56%] origin-right"
        style={{ x: reduced ? 0 : drift }}
        animate={{ scale: reduced || front ? 1 : 0.84, opacity: skipped ? 0.22 : front ? 1 : 0 }}
        transition={
          reduced ? { duration: 0 } : { ...spring, opacity: { duration: 0.13, ease: "easeOut" } }
        }
      >
        <Ribbon variant={color} playing={front && visible && !reduced} />
      </motion.div>
      <div key={showStamp ? "mark" : "idle"} className="relative flex h-8 items-center">
        <motion.span
          style={{ opacity: approved || depth > 1 ? 0 : showStamp ? icon : 1 }}
          aria-hidden="true"
          className="flex items-center gap-2.5 font-mono text-[12px] font-medium tracking-normal tabular-nums [&>svg]:size-[21px]"
        >
          {item ? (item.icon ?? <Files />) : count ? <CheckCheck /> : <Files />}
          {item && (
            <span>
              {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
            </span>
          )}
        </motion.span>
        {showStamp && (
          <>
            <motion.span
              aria-hidden="true"
              data-verdict="approved"
              initial={imprint}
              animate={{ scale: 1 }}
              transition={{ ...spring, duration: 0.2 }}
              style={{ opacity: approved ? 1 : approve }}
              className={`${stamp} left-0 bg-[#b4ff45] text-[#0a2e25]`}
            >
              <Check size={16} /> {approved ? "Approved" : "Approve"}
            </motion.span>
            <motion.span
              aria-hidden="true"
              data-verdict="skipped"
              initial={imprint}
              animate={{ scale: 1 }}
              transition={{ ...spring, duration: 0.2 }}
              style={{ opacity: skipped ? 1 : skip }}
              className={`${stamp} right-0 bg-white text-[#22152b]`}
            >
              <X size={16} /> {skipped ? "Skipped" : "Skip"}
            </motion.span>
          </>
        )}
      </div>
      <motion.div
        className="relative mt-2 [overflow-wrap:anywhere]"
        animate={{ y: reduced || front ? 0 : 7 }}
        transition={reduced ? { duration: 0 } : spring}
      >
        <p className="text-[clamp(18px,8.4cqw,22px)] leading-[1.18] font-[650] tracking-[-.04em] text-balance">
          {item?.title ?? (count ? "All reviewed" : "No requests")}
        </p>
        <p className="mt-1 text-[13px] leading-normal font-medium tracking-[-.01em]">
          {item?.detail ?? summary}
        </p>
      </motion.div>
    </motion.div>
  );
}

export function ApprovalStack({
  items,
  onChange,
  swipe = true,
  className = "",
}: ApprovalStackProps) {
  const [history, setHistory] = useState<Decision[]>([]);
  const [move, setMove] = useState<Move>();
  const [holding, setHolding] = useState(false);
  const deck = useRef<HTMLDivElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const reduced = useSyncExternalStore(
    watchMotion,
    () => window.matchMedia(motionQuery).matches,
    () => false,
  );
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!deck.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(deck.current);
    return () => observer.disconnect();
  }, []);

  const ids = new Set(items.map((item) => item.id));
  const decisions = history.filter((entry) => ids.has(entry.id));
  const done = new Set(decisions.map((entry) => entry.id));
  const pending = items.filter((item) => !done.has(item.id));
  const current = pending[0];
  const approved = decisions.filter((entry) => entry.verdict === "approved").length;
  const summary = `${approved} approved · ${decisions.length - approved} skipped`;
  const tickets: Array<ApprovalItem | undefined> = pending.length
    ? pending.slice(0, 3)
    : [undefined];

  function update(next: Decision[], decision?: Decision, undo = false) {
    setHolding(false);
    setMove(
      decision
        ? {
            id: decision.id,
            undo,
            distance:
              (decision.verdict === "approved" ? 1 : -1) *
              (deck.current?.offsetWidth || 280) *
              1.04,
          }
        : undefined,
    );
    setHistory(next);
    onChange?.(next);
  }

  function decide(verdict: Decision["verdict"]) {
    if (!current) return;
    const decision = { id: current.id, verdict };
    update([...decisions, decision], decision);
  }

  function undo() {
    const last = decisions.at(-1);
    if (!last) return;
    if (decisions.length === 1) primary.current?.focus({ preventScroll: true });
    update(decisions.slice(0, -1), last, true);
  }

  const action =
    "flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-[13px] border text-[13px] font-semibold tracking-[-.01em] shadow-[0_1px_2px_#0000000b] motion-safe:transition-[scale,background-color] motion-safe:duration-150 motion-safe:ease-out motion-safe:enabled:active:scale-[.96] disabled:opacity-40";
  const light =
    "border-black/10 bg-white text-neutral-800 enabled:hover:bg-neutral-100 dark:border-white/15 dark:bg-[#292928] dark:text-neutral-100 dark:enabled:hover:bg-neutral-700";

  return (
    <section
      aria-label="Approval queue"
      className={`isolate w-full max-w-[580px] overflow-x-clip text-neutral-950 [mask-image:linear-gradient(to_right,transparent,black_10px,black_calc(100%_-_10px),transparent)] dark:text-neutral-50 ${className}`}
    >
      <div className="mx-auto w-[calc(100%-20px)] max-w-[296px]">
        <div ref={deck} className="@container relative grid grid-cols-1 pt-[25px] pb-3">
          <AnimatePresence initial={false} custom={move}>
            {tickets.map((item, depth) => (
              <Ticket
                key={item ? "request-" + item.id : "summary"}
                item={item}
                index={decisions.length + depth}
                count={items.length}
                depth={depth}
                swipe={swipe}
                holding={holding}
                setHolding={setHolding}
                decide={decide}
                visible={visible}
                reduced={reduced}
                summary={summary}
              />
            ))}
          </AnimatePresence>
        </div>
        <div className="relative z-10 flex items-center">
          <div
            aria-hidden={!current}
            inert={!current}
            className={`min-w-0 basis-0 motion-safe:transition-[flex-grow,margin-right,opacity] motion-safe:duration-[260ms,260ms,100ms] motion-safe:ease-[cubic-bezier(0.2,0,0,1)] ${current ? "mr-2 grow opacity-100" : "grow-0 opacity-0"}`}
          >
            <button
              type="button"
              onClick={() => {
                if (pending.length === 1) primary.current?.focus({ preventScroll: true });
                decide("skipped");
              }}
              disabled={!current}
              className={`${action} ${light} w-full overflow-hidden whitespace-nowrap`}
            >
              <X size={15} /> Skip
            </button>
          </div>
          <button
            type="button"
            aria-label="Undo last decision"
            title="Undo last decision"
            onClick={undo}
            disabled={!decisions.length}
            className={`${action} ${light} mr-2 w-10 shrink-0`}
          >
            <Undo2 size={16} />
          </button>
          <button
            ref={primary}
            type="button"
            disabled={!items.length}
            onClick={() => (current ? decide("approved") : update([]))}
            className={`${action} flex-1 border-black/10 bg-[#181820] text-white enabled:hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-950 dark:enabled:hover:bg-white`}
          >
            <motion.span
              key={current ? "approve" : "review"}
              className="flex items-center gap-1.5 whitespace-nowrap"
              initial={reduced || !move ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.13, delay: current ? 0 : 0.07 }}
            >
              {current ? <Check size={15} /> : <RotateCcw size={14} />}
              {current ? "Approve" : "Review again"}
            </motion.span>
          </button>
        </div>
      </div>
      <span className="sr-only" role="status">
        {current
          ? `Reviewing ${current.title}. ${pending.length} remaining.`
          : items.length
            ? `Review complete. ${summary}.`
            : "No requests"}
      </span>
    </section>
  );
}
