import shared from "@conf/config/prettier/tailwind";

/** @type {import("prettier").Config} */
export default {
  ...shared,
  tailwindStylesheet: "./src/styles.css",
};
