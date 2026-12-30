#!/usr/bin/env tsx
// Writes a design as the flat, real-size drawing a supplier asks for: `pnpm artwork hoodie hoodie.svg`.
// Every pen stroke is a shape of its own, in sewing order, with cloth showing round it wherever it crosses another.
// Without that, strokes in one thread run together and nobody can tell the letters apart.
import { readFile, writeFile } from "node:fs/promises";
import { artwork } from "../app/stitch/artwork.ts";
import { fetchFont } from "../app/stitch/letters.ts";
import { products, type Model } from "../app/stitch/products/index.ts";
import { LIMITS, stitching } from "../app/stitch/sewable.ts";
import { NEUTRAL } from "../app/stitch/settings.ts";

const [id, file] = process.argv.slice(2);
if (!id || !(id in products) || !file) throw new Error(`expected a product and a file, like "hoodie hoodie.svg". Products: ${Object.keys(products).join(", ")}`);
const { making } = products[id as Model];
/** Cloth left showing round a stroke, in mm: what stitches will not close over. Where the design is also printed, a fine line does it. */
const gap = making.small === "print" ? 0.2 : LIMITS[making.cloth].gap;
const settings = { ...NEUTRAL, ...JSON.parse(await readFile(`studio/presets/${id}.json`, "utf8")) };
await fetchFont(settings.font);
const art = artwork(settings, undefined, making), turn = art.rotation.z, cos = Math.cos(turn) * 10, sin = Math.sin(turn) * 10;

let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
const paths: string[] = [];
for (const { at, kin } of stitching(art)) {
  // points come in pairs, one on each edge of a pen stroke: go up one side and back down the other
  for (let from = 0, i = 2, n = at.length / 2; i <= n; i += 2) {
    if (i < n && kin[2 * i + 1] === kin[2 * from + 1]) continue;
    const one: string[] = [], other: string[] = [];
    for (let p = from; p < i; p++) {
      const x = at[2 * p]! * cos - at[2 * p + 1]! * sin, y = -(at[2 * p]! * sin + at[2 * p + 1]! * cos);
      left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
      (p % 2 ? other : one).push(`${x.toFixed(2)} ${y.toFixed(2)}`);
    }
    paths.push(`<path d="M${one.join("L")}L${other.reverse().join("L")}Z"/>`);
    from = i;
  }
}
const w = right - left, h = bottom - top;
await writeFile(file, `<svg xmlns="http://www.w3.org/2000/svg" width="${w.toFixed(2)}mm" height="${h.toFixed(2)}mm" viewBox="${left.toFixed(2)} ${top.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}"><g fill="#36383c" stroke="#000" stroke-width="${2 * gap}" stroke-linejoin="round" paint-order="stroke">${paths.join("")}</g></svg>\n`);
console.log(`${file}: ${(w / 10).toFixed(1)} x ${(h / 10).toFixed(1)} cm, ${paths.length} strokes, ${gap} mm of cloth between them`);
