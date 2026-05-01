# Yeda Labs — Video Player Assignment

A from-scratch HLS video player built per the [Yeda Labs assignment](./ASSIGNMENT.md).
Stack mirrors the team's stack: **Next.js 16 (App Router) + Hono** for the API,
React 19 client components for the player itself, and Tailwind CSS 4 for styling.
The only third-party media library is **hls.js**, which the assignment explicitly hints to use.

## Quick start

```bash
pnpm install
pnpm dev
```

Then open http://localhost:3000.

```bash
pnpm build && pnpm start  # production
pnpm lint                 # static checks
```

Node ≥ 20, pnpm ≥ 9 (npm/yarn/bun also work — package manager is not pinned beyond the lockfile).

## What's implemented

All assignment requirements:

| # | Requirement | Where |
|---|---|---|
| 1 | Player built from scratch — no third-party player libraries | `components/video-player/*` |
| 2 | Layout follows the Figma design (controls, tooltip, scrubber, gradient overlay, rounded corners) | `components/video-player/{controls,timeline}.tsx` |
| 3 | HLS streaming + quality selector (Auto + every level from the manifest) | `use-video-player.ts`, `quality-menu.tsx` |
| 4 | Chapters rendered as discrete segments on the timeline with gaps | `timeline.tsx` |
| 5a | Hover tooltip showing chapter title + time (clamped to track edges, with arrow that follows the cursor) | `timeline.tsx` |
| 5b | Click-to-seek (also drag-to-scrub) | `timeline.tsx` |

Plus a few quality-of-life additions that aren't strictly required but I'd ship anyway:

- **Drag to scrub** — pointer-down anywhere on the track, drag, release to seek
- **Keyboard shortcuts** — `Space`/`K` play-pause, `M` mute, `F` fullscreen, `←`/`→` ±5s, `↑`/`↓` ±10% volume
- **Buffering spinner** when the video stalls on `waiting`
- **Auto-hide controls** after 2.2s of inactivity while playing
- **Buffered ranges** rendered as a lighter overlay on the progress bar
- **SSR-safe** — the page is server-rendered; the player itself is a client component (it has to be — it owns the `<video>` element ref)

## Architecture

```
app/
├── api/[[...route]]/route.ts   # mounts Hono under /api/*
├── layout.tsx                  # Tailwind + fonts
└── page.tsx                    # server component, fetches /api/video via RPC, renders <VideoPlayer />

lib/
├── api.ts                      # Hono app definition + AppType export
└── rpc.ts                      # typed hc<AppType> client

components/video-player/
├── index.tsx                   # <VideoPlayer> client component (orchestrates state, kbd, autohide)
├── use-video-player.ts         # hook: hls.js wiring + reactive video state
├── controls.tsx                # bottom control bar
├── timeline.tsx                # chaptered timeline (seek, drag, hover tooltip)
├── quality-menu.tsx            # settings popover
├── icons.tsx                   # inline SVG icons (no icon lib)
├── format.ts                   # M:SS / H:MM:SS formatter
└── types.ts
```

### Why Next.js + Hono

- The team uses this stack — submission should reflect that.
- Hono mounts under `app/api/[[...route]]/route.ts` as a single catch-all. The
  `lib/api.ts` file is the actual app and exports `AppType`, which feeds Hono RPC's typed
  client (`hc<AppType>`). `app/page.tsx` calls `rpc.api.video.$get()` — fully typed
  end-to-end, no manual fetch typing.
- The chapter list and HLS URL come from the API, not hardcoded in the React tree.
  In production this would be backed by a database; here it just returns the test
  payload from `ASSIGNMENT.md`.

### Why a custom hook for state

`useVideoPlayer` owns the `<video>` ref, the `Hls` instance, and exposes a single
state object + actions. Keeping this in one hook avoids prop drilling and makes the
control components (Timeline, Controls, QualityMenu) trivially pure — they receive
state and dispatch actions.

The hook subscribes to standard media events (`timeupdate`, `play`, `pause`, etc.)
plus hls.js's `MANIFEST_PARSED`, mirroring everything into React state on each tick.

### HLS detection order: hls.js first

The intuitive check is "use native HLS where supported (Safari) and fall back to hls.js."
Reversed, in fact — Chromium returns `canPlayType('application/vnd.apple.mpegurl') === "maybe"`
even though it cannot actually play HLS. So the player checks `Hls.isSupported()` first
and only falls back to `video.src = url` when hls.js is unavailable (Safari + iOS).

This also matters for the quality selector — native playback gives you no level info,
so without hls.js the menu would be empty.

### Quality selector

Every level from the master playlist is shown, plus an explicit **Auto** entry that
maps to `hls.currentLevel = -1` (ABR). The selected level is tracked as the user's
intent, not the actual level being streamed — picking Auto stays Auto even as
hls.js bounces between bitrates.

> The assignment lists "720p, 1080p, etc..." as an example. The provided test stream's
> manifest only contains 240p / 360p / 480p / 720p — there is no 1080p variant
> upstream. The menu shows whatever the manifest exposes.

### Timeline geometry

Chapter segments are rendered as flex children with `flex-grow` proportional to
`(chapter.end - chapter.start)`, with a fixed 3px gap between them. Per-segment
progress is computed locally — `(currentTime - chapter.start) / chapterDuration`,
clamped — so the white fill flows naturally across the gaps as time advances.

The hover tooltip is positioned with the cursor X but clamped to keep its body inside
the track. The arrow then offsets within the tooltip to keep pointing at the cursor,
not at the tooltip's center.

## Things I deliberately didn't add

- **Volume slider** — Figma showed only a mute toggle, so that's all you get on click. Use `↑`/`↓` for fine control.
- **Picture-in-picture, captions, playback speed** — not in scope.
- **Tests** — for a UI-heavy player like this I'd reach for Playwright + a real HLS test stream rather than Jest + jsdom; out of scope for a few-hour assignment.
- **Pixel-perfect Figma parity** — design implementation is by-eye approximation. Without Figma Dev Mode I couldn't pull exact tokens (paddings, hex colors, font weights). Layout and feel are close; pixel matching would need the design tokens.

## Trade-offs and notes

- Calling `/api/video` from a server component is a small extra hop in dev (the server
  fetches its own route). In production on Vercel both run in the same function. For a
  toy fetch this is fine; in real life I'd colocate the data via a direct
  `app.request("/api/video")` to avoid the network roundtrip. Left as-is to keep the
  RPC pattern visible.
- `videoLength` from the API is currently unused — `<video>.duration` is the source of
  truth. I kept the field in the response so the schema mirrors the assignment.
- The page is intentionally minimal. The interesting code is the player itself.

## Browsers tested

- Chromium (via Playwright during development) — uses hls.js
- Native HLS path (Safari/iOS) is on the code path but not actively tested in this session.
