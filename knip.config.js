import shared from "./src/knip/index.js";

/** @type {import("knip").KnipConfig} */
export default {
  ...shared,
  // The fixtures are consumer projects with deliberate problems; the
  // integration tests run knip on them.
  ignoreWorkspaces: ["tests/fixtures/*"],
};
