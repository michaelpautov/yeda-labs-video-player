"use client";

import { useEffect, useState } from "react";
import type { VideoSource } from "./types";
import { useVideoPlayer } from "./use-video-player";
import { Controls } from "./controls";
import { PlayIcon } from "./icons";

type Props = {
  source: VideoSource;
};

export function VideoPlayer({ source }: Props) {
  const controls = useVideoPlayer({ src: source.hlsPlaylistUrl });
  const { videoRef, containerRef, state, togglePlay, seek, toggleMute, setVolume, toggleFullscreen } =
    controls;
  const [hovering, setHovering] = useState(true);
  const [isWaiting, setIsWaiting] = useState(false);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onWaiting = () => setIsWaiting(true);
    const onPlaying = () => setIsWaiting(false);
    const onCanPlay = () => setIsWaiting(false);
    v.addEventListener("waiting", onWaiting);
    v.addEventListener("playing", onPlaying);
    v.addEventListener("canplay", onCanPlay);
    return () => {
      v.removeEventListener("waiting", onWaiting);
      v.removeEventListener("playing", onPlaying);
      v.removeEventListener("canplay", onCanPlay);
    };
  }, [videoRef]);

  useEffect(() => {
    if (!state.isPlaying) return;
    const t = setTimeout(() => setHovering(false), 2200);
    return () => clearTimeout(t);
  }, [state.isPlaying, state.currentTime]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      switch (e.key) {
        case " ":
        case "k":
        case "K":
          e.preventDefault();
          togglePlay();
          break;
        case "m":
        case "M":
          toggleMute();
          break;
        case "f":
        case "F":
          toggleFullscreen();
          break;
        case "ArrowLeft":
          seek(state.currentTime - 5);
          break;
        case "ArrowRight":
          seek(state.currentTime + 5);
          break;
        case "ArrowUp":
          e.preventDefault();
          setVolume(Math.min(1, state.volume + 0.1));
          break;
        case "ArrowDown":
          e.preventDefault();
          setVolume(Math.max(0, state.volume - 0.1));
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    togglePlay,
    toggleMute,
    toggleFullscreen,
    seek,
    setVolume,
    state.currentTime,
    state.volume,
  ]);

  const showOverlay = !state.isPlaying || hovering;

  return (
    <div
      ref={containerRef}
      className="group relative aspect-video w-full overflow-hidden rounded-xl bg-black shadow-2xl"
      onMouseMove={() => setHovering(true)}
      onMouseLeave={() => state.isPlaying && setHovering(false)}
    >
      <video
        ref={videoRef}
        playsInline
        onClick={togglePlay}
        className="size-full bg-black"
      />

      {isWaiting && state.isPlaying && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="size-12 animate-spin rounded-full border-2 border-white/30 border-t-white" />
        </div>
      )}

      {!state.isPlaying && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Play"
          className="absolute inset-0 grid place-items-center"
        >
          <span className="grid size-20 place-items-center rounded-full bg-black/60 text-white shadow-xl backdrop-blur transition hover:scale-105 hover:bg-black/70">
            <PlayIcon width={36} height={36} />
          </span>
        </button>
      )}

      <div
        className={`pointer-events-none transition-opacity duration-200 ${
          showOverlay ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="pointer-events-auto">
          <Controls controls={controls} chapters={source.chapters} />
        </div>
      </div>
    </div>
  );
}
