import plugin from "../eslint-plugin/index.js";
import { base } from "./configs/base.js";
import { oxlint } from "./configs/oxlint.js";
import { react } from "./configs/react.js";
import { tailwind } from "./configs/tailwind.js";

export { base, oxlint, plugin, react, tailwind };
export { DEFAULT_EXPORT_FILES, IGNORED, JS_FILES, SOURCE_FILES, TS_FILES } from "./globs.js";

export default { base, react, tailwind };
