import { base, react, tailwind } from "@conf/config/oxlint";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [base, react, tailwind],
  options: {
    typeAware: true,
    respectEslintDisableDirectives: false,
    reportUnusedDisableDirectives: "error",
  },
  settings: {
    "better-tailwindcss": { entryPoint: "src/styles.css" },
  },
});
