import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, transformWithEsbuild } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { withScriptHashes } from "./scripts/content-security-policy.mjs";
import { conditionalDatasetRequests } from "./scripts/pwa-cache.mjs";
import { inlineThemePrepaint } from "./scripts/theme-prepaint.mjs";
import { addSplitCardFiles } from "./pipelines/lib/split-card-db.mjs";

let outDir = "dist";

export default defineConfig({
  base: "./",
  plugins: [
    {
      // The page loads the card database as two files split from cards.json (119, ADR 0011): served from
      // memory by the dev server, written into the build. Deploys add them again after assembling the
      // published data (pipelines/lib/assemble-datasets.mjs).
      name: "card-database-split",
      configResolved(config) {
        outDir = resolve(config.root, config.build.outDir);
      },
      configureServer(server) {
        let cached;
        const split = () => {
          const cards = readFileSync("public/data/cards.json", "utf8");
          if (cached?.cards !== cards) {
            const manifest = JSON.parse(readFileSync("public/data/manifest.json", "utf8"));
            const files = addSplitCardFiles({ "cards.json": cards }, manifest);
            files["manifest.json"] = JSON.stringify(manifest, null, 2) + "\n";
            cached = { cards, files };
          }
          return cached.files;
        };
        server.middlewares.use((req, res, next) => {
          const name = /\/data\/(manifest|cards-core|cards-text)\.json$/.exec(
            (req.url || "").split("?")[0],
          )?.[1];
          if (!name) return next();
          res.setHeader("Content-Type", "application/json");
          res.end(split()[`${name}.json`]);
        });
      },
      closeBundle() {
        const dir = join(outDir, "data");
        if (!existsSync(join(dir, "cards.json"))) return;
        const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
        const files = addSplitCardFiles(
          { "cards.json": readFileSync(join(dir, "cards.json"), "utf8") },
          manifest,
        );
        for (const name of ["cards-core.json", "cards-text.json"])
          writeFileSync(join(dir, name), files[name]);
        writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
      },
    },
    {
      // Before Vite's own HTML handling, so the classic tag is matched as written.
      name: "development-theme-prepaint",
      apply: "serve",
      transformIndexHtml: { order: "pre", handler: inlineThemePrepaint },
    },
    {
      name: "development-csp",
      apply: "serve",
      transformIndexHtml: { order: "post", handler: withScriptHashes },
    },
    {
      name: "page-html",
      apply: "build",
      async generateBundle(_options, bundle) {
        let html = await inlineThemePrepaint(
          readFileSync(new URL("./index.html", import.meta.url), "utf8"),
        );
        // `main` is the page's one module tag.
        const main = Object.values(bundle).find(
          (output) => output.type === "chunk" && output.isEntry && output.name === "main",
        );
        if (!main) throw new Error("Missing main entry");
        html = html.replaceAll("./src/main.ts", `./${main.fileName}`);
        for (const source of [
          "./src/styles/tokens.css",
          "./src/styles/base.css",
          "./src/features/deck-chart/deck-chart.css",
          "./src/features/deck-chart/report.css",
          "./src/features/deck-chart/results/results.css",
          "./src/features/deck-chart/results/chart-vfx.css",
          "./src/features/deck-chart/story/story.css",
          "./src/features/deck-chart/story/finale.css",
          "./src/features/deck-form/preview.css",
          "./src/features/deck-form/deck-form.css",
          "./src/ui/resume-bar.css",
          "./src/ui/tad-modal.css",
          "./src/ui/card-search.css",
          "./src/ui/decks-table.css",
          "./src/ui/avatar.css",
          "./src/ui/deck-art.css",
          "./src/ui/badges.css",
          "./src/ui/collapse-footer.css",
          "./src/features/try-a-deck/try-a-deck.css",
          "./src/features/export/export.css",
          "./src/features/card-viewer/card-viewer.css",
          "./src/features/scan-cards/scan-cards.css",
          "./src/features/deck-crafter/deck-crafter.css",
          "./src/features/saved-decks/saved-decks.css",
          "./src/features/auth/auth.css",
          "./src/features/profile/profile.css",
          "./src/features/profile/avatar-picker.css",
          "./src/features/profile/public-profile.css",
          "./src/features/profile/pod/pod-profile.css",
          "./src/features/profile/pod/pod-graphics.css",
          "./src/features/pods/pods.css",
          "./src/features/gatherings/gatherings.css",
          "./src/features/chronicles/chronicles.css",
          "./src/features/maelstrom/maelstrom.css",
          "./src/features/maelstrom/boon-frames.css",
          "./src/ui/turn-tracker.css",
          "./src/features/guilds/guilds.css",
          "./src/features/guilds/finale.css",
          "./src/features/guilds/finale-scenes.css",
          "./src/features/impact/impact.css",
          "./src/features/spoiler-bait/spoiler-bait.css",
          "./src/features/trades/trades.css",
          "./src/features/notifications/notifications.css",
          "./src/features/comparison/comparison.css",
          "./src/features/table-mode/table-mode.css",
          "./src/features/comparison/comparison-vfx.css",
          "./src/features/comparison/detail.css",
          "./src/features/ledger/ledger.css",
          "./src/features/themes/themes.css",
          "./src/features/home-lands/home-lands.css",
          "./src/features/deck-log/deck-log.css",
          "./src/features/matchups/matchups.css",
          "./src/features/deck-notes/deck-notes.css",
          "./src/features/tutorials/tutorials.css",
          "./src/features/pricescry/pricescry.css",
        ]) {
          const css = readFileSync(new URL(source, import.meta.url), "utf8");
          const reference = this.emitFile({
            type: "asset",
            name: source.split("/").pop(),
            // Minified like the code (102); these linked files are the only stylesheets.
            source: (await transformWithEsbuild(css, source, { loader: "css", minify: true })).code,
          });
          html = html.replaceAll(source, `./${this.getFileName(reference)}`);
        }
        this.emitFile({
          type: "asset",
          fileName: "index.html",
          source: withScriptHashes(html),
        });
      },
    },
    VitePWA({
      registerType: "prompt",
      injectRegister: false,
      manifest: false,
      // The page logo and favicon are files (104), cached with the icons for offline use.
      includeAssets: ["manifest.webmanifest", "*.png", "*.jpg"],
      workbox: {
        globPatterns: ["**/*.{html,js,css,woff2}"],
        globIgnores: ["**/db.worker-*.js"],
        maximumFileSizeToCacheInBytes: 4_000_000,
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: false,
        navigateFallback: "index.html",
        navigateFallbackAllowlist: [/\/(?:index\.html)?$/],
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin && url.pathname.endsWith("/data/manifest.json"),
            handler: "NetworkFirst",
            options: {
              cacheName: "pm-data-manifest",
              plugins: [conditionalDatasetRequests],
              networkTimeoutSeconds: 3,
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin &&
              /\/data\/[A-Za-z0-9_-]+\.json$/.test(url.pathname) &&
              /^[a-f0-9]{64}$/.test(url.searchParams.get("v") ?? ""),
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "pm-datasets",
              plugins: [conditionalDatasetRequests],
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 64 },
            },
          },
          {
            urlPattern: ({ url }) => url.origin === "https://cards.scryfall.io",
            handler: "CacheFirst",
            options: {
              cacheName: "pm-card-art-2",
              // Asked for with CORS so a failure is visible: a plain image request hides its status (0),
              // and one failed picture was then kept, blank, for 30 days (173).
              fetchOptions: { mode: "cors", credentials: "omit" },
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 250, maxAgeSeconds: 30 * 24 * 60 * 60 },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    // Firestore's Pipelines regex engine, which the app never uses (103).
    alias: { re2js: fileURLToPath(new URL("./scripts/re2js-stub.mjs", import.meta.url)) },
  },
  test: {
    // Newer Node versions have a `localStorage` of their own, which hides the test browser's (172).
    poolOptions: { forks: { execArgv: ["--no-experimental-webstorage"] } },
  },
  build: {
    // esbuild minification (102). It was off while index.html still held large inline scripts.
    minify: "esbuild",
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("./src/main.ts", import.meta.url)),
      },
      preserveEntrySignatures: "strict",
    },
  },
});
