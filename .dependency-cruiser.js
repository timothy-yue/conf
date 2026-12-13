import shared from "./src/dependency-cruiser/index.js";

/** @type {import("dependency-cruiser").IConfiguration} */
export default {
  ...shared,
  options: {
    ...shared.options,
    exclude: { path: "^tests/fixtures/" },
  },
};
