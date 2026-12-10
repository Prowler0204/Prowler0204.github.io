// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://prowler0204.github.io',
  output: 'static',
  devToolbar: { enabled: false },
  // Shiki (the default) writes inline styles, which the CSP below forbids; Prism uses classes.
  markdown: { syntaxHighlight: 'prism' },
  security: {
    // Astro hashes its own scripts and styles into a <meta> CSP. The extra directives are what the
    // 3D stack needs and nothing more: Spark runs WebAssembly ('wasm-unsafe-eval') inside a worker it
    // creates from a blob: URL. No third-party origin appears anywhere (ARCHITECTURE.md §8).
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data: blob:",
        "connect-src 'self'",
        "worker-src 'self' blob:",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'none'",
      ],
      scriptDirective: { resources: ["'self'", "'wasm-unsafe-eval'"] },
    },
  },
});
