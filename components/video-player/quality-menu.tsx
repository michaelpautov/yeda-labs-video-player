"use client";

import { useEffect, useRef } from "react";
import type { QualityLevel } from "./types";

type Props = {
  open: boolean;
  levels: QualityLevel[];
  current: number;
  onSelect: (index: number) => void;
  onClose: () => void;
};

export function QualityMenu({ open, levels, current, onSelect, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("pointerdown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const sorted = [...levels].sort((a, b) => b.height - a.height);

  return (
    <div
      ref={ref}
      role="menu"
      aria-label="Video quality"
      className="absolute bottom-full right-0 mb-2 min-w-[140px] overflow-hidden rounded-lg bg-black/90 py-1 text-sm text-white shadow-xl backdrop-blur"
    >
      <button
        type="button"
        role="menuitemradio"
        aria-checked={current === -1}
        onClick={() => {
          onSelect(-1);
          onClose();
        }}
        className={`flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-white/10 ${
          current === -1 ? "font-semibold" : ""
        }`}
      >
        <span>Auto</span>
        {current === -1 && <span aria-hidden>✓</span>}
      </button>
      {sorted.map((lvl) => (
        <button
          key={lvl.index}
          type="button"
          role="menuitemradio"
          aria-checked={current === lvl.index}
          onClick={() => {
            onSelect(lvl.index);
            onClose();
          }}
          className={`flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-white/10 ${
            current === lvl.index ? "font-semibold" : ""
          }`}
        >
          <span>{lvl.height}p</span>
          {current === lvl.index && <span aria-hidden>✓</span>}
        </button>
      ))}
    </div>
  );
}
