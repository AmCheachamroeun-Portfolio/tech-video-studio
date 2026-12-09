export type VideoFormat = {
  width: number;
  height: number;
  fps: number;
  /** Areas covered by social-media UI (Reels, TikTok, Shorts), in pixels. */
  safeArea: { top: number; bottom: number; left: number; right: number };
  /** Distance from the bottom edge to the bottom of the subtitle block. */
  captionBottom: number;
};

/** 9:16, the default for Reels, TikTok and Shorts. */
export const PORTRAIT: VideoFormat = {
  width: 1080,
  height: 1920,
  fps: 30,
  safeArea: { top: 220, bottom: 440, left: 72, right: 128 },
  captionBottom: 470,
};

/** 16:9, ready for future landscape videos. */
export const LANDSCAPE: VideoFormat = {
  width: 1920,
  height: 1080,
  fps: 30,
  safeArea: { top: 80, bottom: 120, left: 120, right: 120 },
  captionBottom: 100,
};

export const getFormat = (width: number, height: number): VideoFormat =>
  height >= width ? PORTRAIT : LANDSCAPE;
