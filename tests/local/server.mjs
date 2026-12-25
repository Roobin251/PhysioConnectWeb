import { Miniflare } from "miniflare";
import { isolatedCare } from "./care.mjs";
import { readFileSync, existsSync } from "node:fs";
import { resolve, sep, extname } from "node:path";
const service = await isolatedCare();
const before = process.argv.includes("--before");
const root = resolve(before ? ".local/before" : "dist");
const port = Number(process.env.PORT || 8788);
const headers = Object.fromEntries(
  readFileSync("public/_headers", "utf8")
    .split(/\r?\n/)
    .filter((x) => x.includes(": "))
    .map((x) => x.trim().split(": ")),
);
const types = {
  ".svg": "image/svg+xml",
  ".js": "text/javascript",
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".png": "image/png",
};
export const mf = new Miniflare({
  host: "127.0.0.1",
  port,
  compatibilityDate: "2025-11-20",
  modules: [
    {
      type: "ESModule",
      path: "local.mjs",
      contents: `import gateway from "./src/worker.js";
 export default {fetch(req,env){return /^\\/(api\\/|admin|health)/.test(new URL(req.url).pathname)?gateway.fetch(req,env):env.ASSETS.fetch(req)}}`,
    },
    { type: "ESModule", path: "src/worker.js" },
  ],
  serviceBindings: {
    CARE: async (req) => {
      const r = await service.fetch(
        new Request(req.url, {
          method: req.method,
          headers: Object.fromEntries(req.headers),
          body: req.method === "POST" ? await req.text() : undefined,
        }),
      );
      return new Response(await r.text(), {
        status: r.status,
        headers: { "Content-Type": "application/json" },
      });
    },
    ASSETS: async (req) => {
      const path = new URL(req.url).pathname;
      const f = resolve(root, "." + path + (path.endsWith("/") ? "index.html" : ""));
      const mime = types[extname(f)];
      if (!mime || !f.startsWith(root + sep) || !existsSync(f))
        return new Response(null, { status: 404 });
      return new Response(readFileSync(f), {
        headers: { ...headers, "Content-Type": mime },
      });
    },
  },
});
console.log("Synthetic data only", String(await mf.ready));
if (process.argv.includes("--vite")) {
  const vite = await (
    await import("vite")
  ).createServer({ configLoader: "native" });
  await vite.listen();
  vite.printUrls();
}
process.on("SIGINT", async () => {
  await mf.dispose();
  process.exit();
});
