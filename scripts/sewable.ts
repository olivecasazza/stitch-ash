#!/usr/bin/env tsx
// Checks that every design is still ours and can really be stitched, in every size, before anyone is asked to make it.
// `pnpm sewable` checks the saved presets; `pnpm sewable hoodie size=32` tries a change without saving it.
import { readFile } from "node:fs/promises";
import { artwork } from "../app/stitch/artwork.ts";
import { products, type Model } from "../app/stitch/products/index.ts";
import { fetchFont } from "../app/stitch/letters.ts";
import { look } from "../app/stitch/look.ts";
import { measure } from "../app/stitch/sewable.ts";
import { controls, NEUTRAL } from "../app/stitch/settings.ts";

const [only, ...changes] = process.argv.slice(2);
if (only && !(only in products)) throw new Error(`no product called "${only}": ${Object.keys(products).join(", ")}`);
const tries = Object.fromEntries(changes.map(change => {
  const [key, value] = change.split("=");
  if (!controls.some(([name]) => name === key) || !value || Number.isNaN(Number(value))) throw new Error(`expected something like size=32, got "${change}"`);
  return [key, Number(value)];
}));

for (const id of (only ? [only] : Object.keys(products)) as Model[]) {
  const { title, making } = products[id], preset = JSON.parse(await readFile(`studio/presets/${id}.json`, "utf8"));
  const settings = { ...NEUTRAL, ...preset, ...tries };
  await fetchFont(settings.font);
  const art = artwork(settings, undefined, making);
  const { sizes, findings } = measure(art, making), shape = look(art, settings);
  console.log(`\n${title}, on ${making.cloth}. ${making.thread}`);
  for (const { verdict, say } of [...shape, ...findings]) console.log(`  ${verdict === "fix" ? "FIX" : verdict.padEnd(3)}  ${say}`);
  for (const s of sizes) console.log(`  ${s.name.padEnd(9)} ${s.width.toFixed(1)} x ${s.height.toFixed(1)} cm, letters ${s.letter.toFixed(1)} mm, about ${s.stitches.toLocaleString("en")} stitches`);
  if ([...shape, ...findings].some(f => f.verdict === "fix")) process.exitCode = 1;
}
if (process.exitCode) console.log("\nNot ready for a supplier. See docs/operations/quality.md.");
