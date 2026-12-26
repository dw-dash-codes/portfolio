import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import react from "@vitejs/plugin-react";
import { build, defineConfig, type Plugin } from "vite";

const alias = { "@": path.resolve(__dirname, "./src") };

interface Rendered {
  sitemap: string;
  pages: { file: string; head: string; body: string }[];
}

/**
 * Writes every route as a complete HTML file, so crawlers and link previews get
 * real titles and text without running JavaScript. A plugin rather than a
 * script, so any plain `vite build` includes it.
 */
function prerender(): Plugin {
  let out = "";
  let scene = "";
  return {
    name: "prerender",
    apply: "build",
    configResolved(config) {
      out = path.resolve(config.root, config.build.outDir);
    },
    generateBundle(_, bundle) {
      scene = Object.values(bundle).find((file) => file.type === "chunk" && file.name === "createWorld")?.fileName ?? "";
      if (!scene) this.error("the 3D scene chunk was not found, so it cannot be preloaded");
    },
    closeBundle: {
      sequential: true,
      async handler() {
        const server = path.join(out, ".server");
        await build({
          configFile: false,
          logLevel: "warn",
          plugins: [react()],
          resolve: { alias },
          publicDir: false,
          ssr: { noExternal: true },
          build: { ssr: "src/entry-server.tsx", outDir: server, emptyOutDir: true },
        });
        const { render } = (await import(
          pathToFileURL(path.join(server, "entry-server.js")).href
        )) as { render: () => Rendered };
        const template = await readFile(path.join(out, "index.html"), "utf8");
        const marker = /<!-- seo:start[\s\S]*?<!-- seo:end -->/;
        if (!marker.test(template) || !template.includes('<div id="root"></div>')) {
          throw new Error("prerender: index.html is missing its seo markers or empty #root");
        }
        const { pages, sitemap } = render();
        for (const { file, head, body } of pages) {
          const target = path.join(out, file);
          await mkdir(path.dirname(target), { recursive: true });
          await writeFile(
            target,
            template
              // The loader waits for the 3D scene, so ask for it straight away.
              .replace(marker, () => `${head}\n    <link rel="modulepreload" fetchpriority="low" crossorigin href="/${scene}" />`)
              .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`)
          );
        }
        await writeFile(path.join(out, "sitemap.xml"), sitemap);
        await rm(server, { recursive: true, force: true });
        this.info(`wrote ${pages.length} pages and the sitemap`);
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), prerender()],
  resolve: { alias },
});
