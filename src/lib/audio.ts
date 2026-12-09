import { ALL_FORMATS, Input, UrlSource } from "mediabunny";
import { staticFile } from "remotion";

/** True when the file exists in `public/` (a missing file returns 404 from the static server). */
export const staticFileExists = async (file: string): Promise<boolean> => {
  try {
    const response = await fetch(staticFile(file), { method: "HEAD" });
    const type = response.headers.get("content-type") ?? "";
    return response.ok && !type.includes("text/html");
  } catch {
    return false;
  }
};

/**
 * Measures the real duration of a WAV or MP3 in `public/` (seconds).
 * Returns null when the file is missing or cannot be decoded.
 */
export const getAudioDurationSec = async (file: string): Promise<number | null> => {
  if (!(await staticFileExists(file))) {
    return null;
  }
  const input = new Input({ formats: ALL_FORMATS, source: new UrlSource(staticFile(file)) });
  try {
    const seconds = await input.computeDuration();
    return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
  } catch {
    return null;
  } finally {
    input.dispose();
  }
};

export const fetchStaticText = async (file: string): Promise<string | null> => {
  try {
    const response = await fetch(staticFile(file));
    const type = response.headers.get("content-type") ?? "";
    if (!response.ok || type.includes("text/html")) {
      return null;
    }
    return await response.text();
  } catch {
    return null;
  }
};
