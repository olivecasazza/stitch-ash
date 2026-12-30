import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { artwork } from "../../app/stitch/artwork.ts";
import { fetchFont } from "../../app/stitch/letters.ts";
import { products } from "../../app/stitch/products/index.ts";
import { measure } from "../../app/stitch/sewable.ts";
import { controls, NEUTRAL, type NumberKey, type Settings } from "../../app/stitch/settings.ts";

const base: Settings = { ...NEUTRAL, art: "name", size: 12, high: 3, gap: -0.2, loose: 1, thread: 0.2, pitch: 5 };
const across = (S: Settings) => (artwork(S).userData.box as THREE.Box2).getSize(new THREE.Vector2());
const fits = (S: Settings, say: string) => {
  const { x, y } = across(S);
  assert.ok(Math.abs(x - S.size) < 0.02 && Math.abs(y - S.high) < 0.02, `${say}: ${x.toFixed(2)} x ${y.toFixed(2)}, not ${S.size} x ${S.high}`);
};

await fetchFont("trees");
for (const font of ["pen", "trees"] as const) for (const art of ["name", "stack"] as const) {
  test(`${font}, ${art}: no lettering slider changes the size that was set`, () => {
    for (const [key, group, , min, max] of controls) {
      if (group !== "Lettering") continue;
      for (const value of [min, max]) fits({ ...base, font, art, [key as NumberKey]: value }, `${key} ${value}`);
    }
  });
  test(`${font}, ${art}: width and height are each kept`, () => {
    for (const [size, high] of [[12, 1], [12, 6], [30, 3], [5, 5]] as const) fits({ ...base, font, art, size, high }, "size");
  });
}

test("trees go round in rings, at the size that was set", () => {
  const { box, letters } = artwork({ ...base, font: "trees", art: "circle", size: 20, phrases: 3, rings: 3, pitch: 8 }).userData as { box: THREE.Box2, letters: number[] };
  assert.equal(letters.length, 3);
  const { x, y } = box.getSize(new THREE.Vector2());
  assert.ok(Math.max(x, y) <= 20.01 && Math.min(x, y) > 18, `${x} x ${y}`);
});
test("lines can be checked on a product with a card of threads", () => {
  const S: Settings = { ...base, font: "trees", art: "stack", size: 30, high: 28 };
  assert.ok(measure(artwork(S, undefined, products.hoodie.making), products.hoodie.making).findings.length);
});
