"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  ImagePlus,
  Maximize,
  Maximize2,
  Minimize,
  Monitor,
  Smartphone,
  Type,
  X,
} from "lucide-react";
import { backgroundCSS, backgrounds, type Background } from "@ordinary/registry/catalog";
import { CopyButton } from "./copy-button";

export function BackgroundCard({
  item,
  eager,
  href,
}: {
  item: Background;
  eager: boolean;
  href: string;
}) {
  return (
    <article className="print-card" aria-label={item.name}>
      <Link href={href}>
        <Image
          src={item.src}
          width={item.width}
          height={item.height}
          alt=""
          loading={eager ? "eager" : "lazy"}
          unoptimized
        />
        <h3>
          {item.name} <ArrowUpRight size={15} />
        </h3>
        <span>
          {item.width} × {item.height}
        </span>
      </Link>
      <a
        href={item.src}
        download
        className="icon-button"
        aria-label={`Download ${item.name} PNG`}
        title="Download original PNG"
      >
        <Download size={16} />
      </a>
    </article>
  );
}

type LocalFile = { name: string; src: string; video: boolean };

export function BackgroundTools() {
  const [local, setLocal] = useState<LocalFile>();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (local) return () => URL.revokeObjectURL(local.src);
  }, [local]);

  return (
    <>
      <input
        ref={input}
        type="file"
        hidden
        accept="image/*,video/*"
        aria-label="Choose a local background"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          setLocal({
            name: file.name,
            src: URL.createObjectURL(file),
            video: file.type.startsWith("video/"),
          });
          event.target.value = "";
        }}
      />
      <button type="button" className="button local-preview" onClick={() => input.current?.click()}>
        <ImagePlus size={16} /> Preview your own
      </button>
      {local && <Viewer item={local} close={() => setLocal(undefined)} />}
    </>
  );
}

export function BackgroundPreview({ item }: { item: Background }) {
  const [phone, setPhone] = useState(false);
  const [title, setTitle] = useState(false);
  const [expanded, setExpanded] = useState<Background>();
  const trigger = useRef<HTMLButtonElement>(null);
  function move(delta: number) {
    const current = backgrounds.findIndex((entry) => entry.slug === expanded?.slug);
    setExpanded(backgrounds[(current + delta + backgrounds.length) % backgrounds.length]);
  }

  return (
    <section className="component-preview print-preview" aria-label="Background preview">
      <div className="preview-toolbar">
        <div role="group" aria-label="Preview size">
          <button
            type="button"
            aria-label="Desktop preview"
            title="Desktop preview"
            className="icon-button"
            aria-pressed={!phone}
            onClick={() => setPhone(false)}
          >
            <Monitor size={17} />
          </button>
          <button
            type="button"
            aria-label="Mobile preview"
            title="Mobile preview"
            className="icon-button"
            aria-pressed={phone}
            onClick={() => setPhone(true)}
          >
            <Smartphone size={17} />
          </button>
        </div>
        <button
          type="button"
          className="icon-button customize-button"
          aria-pressed={title}
          onClick={() => setTitle(!title)}
        >
          <Type size={16} /> Sample title
        </button>
        <button
          className="icon-button"
          type="button"
          aria-label="Open full-screen preview"
          title="Open full-screen preview"
          ref={trigger}
          onClick={() => setExpanded(item)}
        >
          <Maximize2 size={16} />
        </button>
      </div>
      <div className="print-stage" data-phone={phone}>
        <div className="print-crop">
          <Image
            src={item.src}
            alt={item.alt}
            width={item.width}
            height={item.height}
            style={{ objectPosition: item.position }}
            unoptimized
            loading="eager"
          />
          {title && (
            <span aria-hidden="true" data-align={item.align}>
              {item.title}
            </span>
          )}
        </div>
      </div>
      <div className="print-caption">
        <span>
          {item.width} × {item.height} · PNG
        </span>
        <CopyButton text={backgroundCSS(item)} label="Copy CSS" />
        <a className="button primary" href={item.src} download>
          <Download size={15} /> Download PNG
        </a>
      </div>
      {expanded && (
        <Viewer
          item={expanded}
          close={() => {
            setExpanded(undefined);
            trigger.current?.focus({ preventScroll: true });
          }}
          move={backgrounds.length > 1 ? move : undefined}
        />
      )}
    </section>
  );
}

function Viewer({
  item,
  close,
  move,
}: {
  item: Background | LocalFile;
  close: () => void;
  move?: (delta: number) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [cover, setCover] = useState(true);
  const [failedSource, setFailed] = useState<string>();
  const failed = failedSource === item.src;
  const original = "width" in item;
  const fit = cover ? "cover" : "contain";
  const position = original && cover ? item.position : "center";
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  function dismiss() {
    dialog.current?.close();
    close();
  }

  return (
    <dialog
      className="background-viewer"
      ref={dialog}
      aria-label={item.name}
      onKeyDown={(event) => {
        if (!move || event.altKey || event.metaKey || event.ctrlKey || event.defaultPrevented)
          return;
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          move(event.key === "ArrowRight" ? 1 : -1);
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
    >
      <div className="viewer-bar">
        <div aria-live="polite">
          <h2>{item.name}</h2>
          <p>
            {original
              ? `${item.width} × ${item.height} · PNG`
              : "Local preview · Only on this device"}
          </p>
        </div>
        {move && (
          <div className="viewer-paging">
            <button
              type="button"
              aria-label="Previous background"
              className="icon-button"
              onClick={() => move(-1)}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              aria-label="Next background"
              className="icon-button"
              onClick={() => move(1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
        <button type="button" className="icon-button" onClick={dismiss} aria-label="Close preview">
          <X size={19} />
        </button>
      </div>
      <div className="viewer-image">
        {failed ? (
          <p role="alert">This file can’t be displayed. Try a PNG, JPEG or MP4.</p>
        ) : !original && item.video ? (
          <video
            src={item.src}
            muted
            controls
            playsInline
            loop
            aria-label={item.name}
            style={{ objectFit: fit }}
            onError={() => setFailed(item.src)}
          />
        ) : (
          <Image
            src={item.src}
            alt={original ? item.alt : item.name}
            fill
            loading="eager"
            unoptimized
            style={{ objectFit: fit, objectPosition: position }}
            onError={() => setFailed(item.src)}
          />
        )}
      </div>
      <div className="viewer-actions">
        <button type="button" className="button" onClick={() => setCover(!cover)} disabled={failed}>
          {cover ? <Minimize size={15} /> : <Maximize size={15} />}
          {cover ? "Fit" : "Fill"}
        </button>
        {original && (
          <>
            <CopyButton key={item.src} text={backgroundCSS(item, fit)} label="Copy CSS" />
            <a href={item.src} download className="button primary">
              <Download size={15} /> Download PNG
            </a>
          </>
        )}
      </div>
    </dialog>
  );
}
