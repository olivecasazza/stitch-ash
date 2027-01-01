#!/usr/bin/env tsx
// Draws the shop's product pictures and checks that the close-ups look stitched.
// `pnpm pictures` writes public/renders; `pnpm pictures --check` only looks.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { text } from "node:stream/consumers";
import { build } from "esbuild";
import { RENDERED } from "../app/data/pictures.ts";
import { NEUTRAL } from "../app/stitch/settings.ts";
import type { Job, Shot } from "./pictures/page.ts";

/** Least share of the stitching in a close-up that must show single threads. */
const LEAST = 0.4;
const save = !process.argv.includes("--check");

const jobs: Job[] = [];
for (const { model, renders } of Object.values(RENDERED)) {
  const preset = JSON.parse(await readFile(`studio/presets/${model}.json`, "utf8"));
  for (const { src, view } of renders) jobs.push({ name: src.match(/([\w-]+)\.webp$/)![1]!, model, settings: { ...NEUTRAL, ...preset, ...view }, close: !!view, save });
}

const { outputFiles } = await build({ entryPoints: ["scripts/pictures/page.ts"], bundle: true, write: false, format: "iife", globalName: "page" });
const html = `<!doctype html><body style="margin:0"><script>${outputFiles[0]!.text.replaceAll("</script", "<\\/script")}
page.run(${JSON.stringify(jobs.filter(j => save || j.close))}).catch(e => ({ error: String(e?.stack ?? e) })).then(r => fetch("/", { method: "POST", body: JSON.stringify(r) }))</script>`;

// the browser fetches the page from here and posts what it drew back
const answer = Promise.withResolvers<Shot[] | { error: string }>();
const server = createServer(async (req, res) => {
  if (req.method === "POST") answer.resolve(JSON.parse(await text(req)));
  res.setHeader("content-type", "text/html").end(req.method === "GET" && req.url === "/" ? html : "");
}).listen(0, "127.0.0.1");
await once(server, "listening");
const profile = await mkdtemp(join(tmpdir(), "pictures-"));
// drawn without a graphics card, so every machine draws the same picture
const browser = spawn(process.env.CHROMIUM ?? "chromium", ["--headless", "--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
  `--user-data-dir=${profile}`, "--window-size=1400,1400", `http://127.0.0.1:${(server.address() as AddressInfo).port}/`], { stdio: ["ignore", "ignore", "pipe"] });
let said = "";
browser.stderr.on("data", data => said += data);
browser.on("error", answer.reject);
browser.on("exit", code => answer.reject(new Error(`the browser stopped with ${code}\n${said}`)));
const late = setTimeout(() => answer.reject(new Error(`the browser took too long\n${said}`)), 240_000);
try {
  const shots = await answer.promise;
  if ("error" in shots) throw new Error(shots.error);
  for (const { name, shown, webp, thumb } of shots) {
    for (const [file, data] of [[`${name}.webp`, webp], [`thumb/${name}.webp`, thumb]] as const) if (data) await writeFile(`public/renders/${file}`, Buffer.from(data.split(",")[1]!, "base64"));
    for (const [screen, share] of Object.entries(shown)) {
      const fine = share >= LEAST;
      console.log(`  ${fine ? "ok " : "FIX"}  ${name} on a ${screen} screen: single threads show in ${Math.round(share * 100)}% of the stitching, at least ${LEAST * 100}%`);
      if (!fine) process.exitCode = 1;
    }
  }
} finally {
  clearTimeout(late);
  server.close();
  if (browser.exitCode === null && browser.kill()) await once(browser, "exit");
  await rm(profile, { recursive: true, force: true, maxRetries: 5 });
}
