import { base, react, tailwind } from "@conf/config/eslint";
import { defineConfig } from "eslint/config";

export default defineConfig(base, react, tailwind, {
  name: "fixture/tailwind",
  settings: {
    "better-tailwindcss": { entryPoint: "src/styles.css" },
  },
});
