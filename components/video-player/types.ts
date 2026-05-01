export type Chapter = {
  title: string;
  start: number;
  end: number;
};

export type VideoSource = {
  hlsPlaylistUrl: string;
  videoLength: number;
  chapters: ReadonlyArray<Chapter>;
};

export type QualityLevel = {
  index: number;
  height: number;
  bitrate: number;
};
