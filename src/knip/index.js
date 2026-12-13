/** @import { KnipConfig } from "knip" */

/**
 * Shared knip settings. Knip finds entry files through its framework plugins
 * (Vite, Next, Vitest, ...), so a project usually adds nothing but `entry`
 * for anything unusual:
 *
 * ```js
 * // knip.config.js
 * import shared from "@conf/config/knip";
 *
 * export default { ...shared, entry: ["src/main.tsx"] };
 * ```
 *
 * @type {KnipConfig}
 */
const config = {
  // A stale `ignore*` entry is an error, so the config cannot rot.
  treatConfigHintsAsErrors: true,
  // An exported type that only its own file uses (a component's `Props`) is
  // still part of the file's contract.
  ignoreExportsUsedInFile: { interface: true, type: true },
};

export default config;
