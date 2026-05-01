import { VideoPlayer } from "@/components/video-player";
import { rpc } from "@/lib/rpc";
import type { VideoSource } from "@/components/video-player/types";

async function getVideoSource(): Promise<VideoSource> {
  const res = await rpc.api.video.$get(undefined, {
    init: { cache: "no-store" },
  });
  if (!res.ok) throw new Error(`Failed to load video: ${res.status}`);
  return (await res.json()) as VideoSource;
}

export default async function Home() {
  const source = await getVideoSource();

  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-950 px-4 py-10">
      <div className="w-full max-w-5xl">
        <VideoPlayer source={source} />
      </div>
    </main>
  );
}
