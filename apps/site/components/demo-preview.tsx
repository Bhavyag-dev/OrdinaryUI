"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { ArrowUpRight, CirclePlay, Eye, Pause, Play, X } from "lucide-react";
import { useTheme } from "next-themes";
import { itemHref, type Background, type Item, type Slug } from "@ordinary/registry/catalog";

const gestures: Record<Slug, string> = {
  "automation-builder": "Extract a task, owner and deadline in parallel, then save the brief.",
  "agent-schedule": "Slide from morning to night and add Saturday to the schedule.",
  "context-chat": "Ask about the owner, then check for blockers.",
  "workflow-router": "Run a billing request, then switch to an order update.",
  "voice-transcript": "Play, seek to a word and pause.",
  "prompt-blend": "Drag the slider and swap the weights.",
  "citation-tabs": "Switch between sources.",
  "agent-trace": "Retry a failed step and inspect the run.",
  "context-budget": "Fit the sources within the token limit.",
  "prompt-builder": "Shuffle the words in a prompt.",
  "intent-button": "Archive a draft, then undo it.",
  "hold-button": "Hold to publish and release to confirm.",
  "split-button": "Choose a different export format.",
  "approval-stack": "Swipe to approve, then undo.",
  "patch-review": "Review changes and read the result.",
  "revision-rail": "Preview and restore an earlier version.",
  "paper-receipt": "Expand and collapse the line items.",
  "overlap-clock": "Find a time when everyone is available.",
  "mechanical-dial": "Drag the dial to adjust the volume.",
  "image-compare": "Drag the divider to compare prints.",
  "dither-form": "Catch, turn and release the sculpture.",
  "signal-window": "Trim the selection and reset it.",
};

type Entry = Item | Background;

function Recording({ item, modal }: { item: Item; modal: boolean }) {
  const { resolvedTheme } = useTheme();
  const file = "/previews/" + item.slug + (resolvedTheme === "dark" ? "-dark" : "-light");
  const video = useRef<HTMLVideoElement>(null);
  const progress = useRef<SVGCircleElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const player = video.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function sync() {
      player.loop = !motion.matches;
      if (motion.matches) {
        player.pause();
      } else {
        // A browser can decline autoplay. The poster and play button stay usable.
        player.play().catch(() => {});
      }
    }
    sync();
    motion.addEventListener("change", sync);
    return () => {
      motion.removeEventListener("change", sync);
      player.pause();
    };
  }, [file]);

  useEffect(() => {
    if (!playing) return;
    const player = video.current!;
    let frame: number;
    function update() {
      if (progress.current && player.duration) {
        progress.current.style.strokeDashoffset = String(1 - player.currentTime / player.duration);
      }
      frame = requestAnimationFrame(update);
    }
    update();
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const action = playing ? "Pause demo" : "Play demo";
  return (
    <figure className="demo-recording">
      <video
        ref={video}
        width={800}
        height={600}
        aria-label={gestures[item.slug]}
        muted
        playsInline
        disablePictureInPicture
        preload="none"
        poster={file + ".webp"}
        src={file + ".mp4"}
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setFailed(true)}
      />
      <figcaption>
        <div>
          <strong>{item.name}</strong>
          <p>{gestures[item.slug]}</p>
        </div>
        {!failed && (
          <button
            type="button"
            className="demo-playback icon-button"
            aria-label={action}
            title={action}
            tabIndex={modal ? 0 : -1}
            onClick={() => {
              const player = video.current!;
              if (player.paused) player.play().catch(() => {});
              else player.pause();
            }}
          >
            <svg aria-hidden="true" viewBox="0 0 36 36" className="demo-progress">
              <circle cx="18" cy="18" r="15" />
              <circle
                ref={progress}
                cx="18"
                cy="18"
                r="15"
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={1}
              />
            </svg>
            {playing ? (
              <Pause size={12} fill="currentColor" />
            ) : (
              <Play size={12} fill="currentColor" />
            )}
          </button>
        )}
      </figcaption>
    </figure>
  );
}

export function PreviewContent({ item, modal = false }: { item: Entry; modal?: boolean }) {
  return item.collection === "Backgrounds" ? (
    <figure className="demo-recording">
      <Image
        src={item.src}
        alt={item.alt}
        width={item.width}
        height={item.height}
        loading="eager"
        unoptimized
      />
      <figcaption>
        <div>
          <strong>{item.name}</strong>
          <p>
            {item.width} × {item.height} · PNG
          </p>
        </div>
      </figcaption>
    </figure>
  ) : (
    <Recording key={item.slug} item={item} modal={modal} />
  );
}

function PreviewDialog({ item, dismiss }: { item: Entry; dismiss: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return createPortal(
    <dialog
      className="demo-dialog"
      ref={ref}
      aria-label={item.name + " preview"}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <div>
        <button
          className="icon-button close-demo"
          type="button"
          aria-label="Close preview"
          onClick={dismiss}
        >
          <X size={17} />
        </button>
        <PreviewContent item={item} modal />
        {path !== itemHref(item) && (
          <Link className="open-guide" href={itemHref(item)} onClick={dismiss}>
            {item.collection === "Backgrounds" ? "Open background" : "Open component"}
            <ArrowUpRight size={15} />
          </Link>
        )}
      </div>
    </dialog>,
    document.body,
  );
}

export function PreviewButton({
  item,
  className = "",
  label = false,
}: {
  item: Entry;
  className?: string;
  label?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const title =
    item.collection === "Backgrounds" ? `Preview ${item.name}` : `Watch ${item.name} demo`;
  return (
    <>
      <button
        type="button"
        className={"icon-button watch-demo " + className}
        aria-label={title}
        title={title}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {item.collection === "Backgrounds" ? (
          <Eye size={17} />
        ) : (
          <CirclePlay size={label ? 16 : 18} />
        )}
        {label && <span>Watch</span>}
      </button>
      {open && <PreviewDialog item={item} dismiss={() => setOpen(false)} />}
    </>
  );
}
