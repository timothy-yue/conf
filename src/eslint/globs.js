export const TS_FILES = ["**/*.{ts,tsx,mts,cts}"];
export const JS_FILES = ["**/*.{js,jsx,mjs,cjs}"];
export const SOURCE_FILES = [...TS_FILES, ...JS_FILES];

export const IGNORED = [
  "**/node_modules/**",
  "**/dist/**",
  "**/build/**",
  "**/out/**",
  "**/coverage/**",
  "**/.next/**",
  "**/.turbo/**",
  "**/.vercel/**",
  "**/*.min.js",
];

/**
 * Files that frameworks and tools load by their default export, so the
 * named-exports-only rule does not apply to them.
 */
export const DEFAULT_EXPORT_FILES = [
  // Tool configs: vite.config.ts, eslint.config.js, tailwind.config.ts, ...
  "**/*.config.{ts,mts,cts,js,mjs,cjs}",
  // Storybook: the default export is the story's meta.
  "**/*.stories.{ts,tsx,js,jsx}",
  // Next.js App Router special files.
  "**/app/**/{page,layout,template,loading,error,global-error,not-found,forbidden,unauthorized,default}.{ts,tsx,js,jsx}",
  "**/app/**/{opengraph-image,twitter-image,icon,apple-icon,sitemap,robots,manifest}.{ts,tsx,js,jsx}",
  // Next.js Pages Router.
  "**/pages/**/*.{ts,tsx,js,jsx}",
  // Next.js root files.
  "**/{middleware,proxy,instrumentation}.{ts,js}",
];
