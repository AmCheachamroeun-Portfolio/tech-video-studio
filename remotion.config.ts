/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);
// Social platforms expect H.264 video with AAC audio in an MP4 container.
Config.setCodec("h264");

// macOS: Remotion's own headless shell sits under node_modules, here inside ~/Documents, and its
// helper processes abort on start ("Target closed"; see PROGRESS.md). Render with the installed
// Google Chrome when it exists. Everything stays inside these two calls so Studio applies it live.
Config.setBrowserExecutable(
  process.platform === "darwin" && require("node:fs").existsSync("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    : null,
);
Config.setChromeMode(
  process.platform === "darwin" && require("node:fs").existsSync("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    ? "chrome-for-testing"
    : "headless-shell",
);
