"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Chapter } from "./types";
import { formatTime } from "./format";

const SEGMENT_GAP_PX = 3;
const TOOLTIP_HALF_WIDTH = 90;

type Props = {
  chapters: ReadonlyArray<Chapter>;
  duration: number;
  currentTime: number;
  buffered: number;
  onSeek: (time: number) => void;
};

export function Timeline({
  chapters,
  duration,
  currentTime,
  buffered,
  onSeek,
}: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ time: number; xPx: number } | null>(
    null,
  );
  const [trackWidth, setTrackWidth] = useState(0);
  const [draggingTime, setDraggingTime] = useState<number | null>(null);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setTrackWidth(el.clientWidth));
    ro.observe(el);
    setTrackWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const total = duration || chapters.at(-1)?.end || 0;
  const displayTime = draggingTime ?? currentTime;

  const segments = useMemo(
    () =>
      chapters.map((c) => ({
        ...c,
        leftPct: total > 0 ? (c.start / total) * 100 : 0,
        widthPct: total > 0 ? ((c.end - c.start) / total) * 100 : 0,
      })),
    [chapters, total],
  );

  const hoveredChapter = useMemo(() => {
    if (!hover) return null;
    return chapters.find((c) => hover.time >= c.start && hover.time <= c.end);
  }, [hover, chapters]);

  const pointerToTime = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el || total <= 0) return { time: 0, xPx: 0, width: 0 };
      const rect = el.getBoundingClientRect();
      const xPx = Math.max(0, Math.min(clientX - rect.left, rect.width));
      return {
        time: (xPx / rect.width) * total,
        xPx,
        width: rect.width,
      };
    },
    [total],
  );

  const handleMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const { time, xPx } = pointerToTime(e.clientX);
      setHover({ time, xPx });
      if (isDraggingRef.current) setDraggingTime(time);
    },
    [pointerToTime],
  );

  const handleLeave = useCallback(() => {
    if (!isDraggingRef.current) setHover(null);
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      const target = e.currentTarget;
      target.setPointerCapture(e.pointerId);
      isDraggingRef.current = true;
      const { time } = pointerToTime(e.clientX);
      setDraggingTime(time);
    },
    [pointerToTime],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const target = e.currentTarget;
      try {
        target.releasePointerCapture(e.pointerId);
      } catch {}
      const { time } = pointerToTime(e.clientX);
      onSeek(time);
      setDraggingTime(null);
      isDraggingRef.current = false;
    },
    [onSeek, pointerToTime],
  );

  useEffect(() => {
    const onUp = () => {
      isDraggingRef.current = false;
      setDraggingTime(null);
    };
    window.addEventListener("pointercancel", onUp);
    return () => window.removeEventListener("pointercancel", onUp);
  }, []);

  const tooltipLeftPx =
    hover && trackWidth > 0
      ? Math.max(
          TOOLTIP_HALF_WIDTH,
          Math.min(trackWidth - TOOLTIP_HALF_WIDTH, hover.xPx),
        )
      : 0;

  return (
    <div className="relative w-full select-none">
      {hover && hoveredChapter && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded-md bg-black/85 px-3 py-1.5 text-center text-xs text-white shadow-lg"
          style={{ left: `${tooltipLeftPx}px`, bottom: "calc(100% + 14px)" }}
        >
          <div className="max-w-[260px] truncate font-medium">
            {hoveredChapter.title}
          </div>
          <div className="font-mono text-[11px] text-white/70">
            {formatTime(hover.time)}
          </div>
          <div
            className="absolute top-full -translate-x-1/2 border-4 border-transparent border-t-black/85"
            style={{ left: `calc(50% + ${hover.xPx - tooltipLeftPx}px)` }}
            aria-hidden
          />
        </div>
      )}

      <div
        ref={trackRef}
        className="group/track relative h-6 cursor-pointer touch-none"
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      >
        <div
          className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex items-center"
          style={{ gap: `${SEGMENT_GAP_PX}px` }}
        >
          {segments.map((seg) => {
            const segDur = seg.end - seg.start;
            const localProgress = Math.max(
              0,
              Math.min(1, (displayTime - seg.start) / segDur),
            );
            const localBuffered = Math.max(
              0,
              Math.min(1, (buffered - seg.start) / segDur),
            );
            return (
              <div
                key={`${seg.start}-${seg.end}`}
                className="relative h-1 overflow-hidden rounded-full bg-white/30 transition-[height] group-hover/track:h-1.5"
                style={{ flexGrow: segDur }}
              >
                {localBuffered > 0 && (
                  <div
                    className="absolute inset-y-0 left-0 bg-white/40"
                    style={{ width: `${localBuffered * 100}%` }}
                  />
                )}
                {localProgress > 0 && (
                  <div
                    className="absolute inset-y-0 left-0 bg-white"
                    style={{ width: `${localProgress * 100}%` }}
                  />
                )}
              </div>
            );
          })}
        </div>

        {total > 0 && (
          <div
            className="pointer-events-none absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow opacity-0 transition group-hover/track:opacity-100"
            style={{ left: `${(displayTime / total) * 100}%` }}
          />
        )}
      </div>
    </div>
  );
}
