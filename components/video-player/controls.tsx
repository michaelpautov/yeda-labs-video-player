"use client";

import { useState } from "react";
import type { Chapter } from "./types";
import type { VideoPlayerControls } from "./use-video-player";
import { Timeline } from "./timeline";
import { QualityMenu } from "./quality-menu";
import { formatTime } from "./format";
import {
  PlayIcon,
  PauseIcon,
  VolumeIcon,
  MuteIcon,
  SettingsIcon,
  FullscreenIcon,
  FullscreenExitIcon,
} from "./icons";

type Props = {
  controls: VideoPlayerControls;
  chapters: ReadonlyArray<Chapter>;
};

export function Controls({ controls, chapters }: Props) {
  const { state, togglePlay, seek, toggleMute, setLevel, toggleFullscreen } =
    controls;
  const [qualityOpen, setQualityOpen] = useState(false);

  return (
    <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 pb-3 pt-10">
      <Timeline
        chapters={chapters}
        duration={state.duration}
        currentTime={state.currentTime}
        buffered={state.buffered}
        onSeek={seek}
      />

      <div className="flex items-center gap-3 text-white">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={state.isPlaying ? "Pause" : "Play"}
          className="grid size-9 place-items-center rounded-full transition hover:bg-white/10"
        >
          {state.isPlaying ? <PauseIcon /> : <PlayIcon />}
        </button>

        <button
          type="button"
          onClick={toggleMute}
          aria-label={state.isMuted ? "Unmute" : "Mute"}
          className="grid size-9 place-items-center rounded-full transition hover:bg-white/10"
        >
          {state.isMuted || state.volume === 0 ? <MuteIcon /> : <VolumeIcon />}
        </button>

        <div className="font-mono text-sm tabular-nums">
          {formatTime(state.currentTime)} /{" "}
          {formatTime(state.duration || chapters.at(-1)?.end || 0)}
        </div>

        <div className="ml-auto flex items-center gap-1">
          <div className="relative">
            <button
              type="button"
              onClick={() => setQualityOpen((o) => !o)}
              aria-label="Settings"
              aria-haspopup="menu"
              aria-expanded={qualityOpen}
              className="grid size-9 place-items-center rounded-full transition hover:bg-white/10"
            >
              <SettingsIcon />
            </button>
            <QualityMenu
              open={qualityOpen}
              levels={state.levels}
              current={state.currentLevel}
              onSelect={setLevel}
              onClose={() => setQualityOpen(false)}
            />
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={state.isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            className="grid size-9 place-items-center rounded-full transition hover:bg-white/10"
          >
            {state.isFullscreen ? <FullscreenExitIcon /> : <FullscreenIcon />}
          </button>
        </div>
      </div>
    </div>
  );
}
