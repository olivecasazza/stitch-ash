import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { artwork } from "../../app/stitch/artwork.ts";
import { controls, NEUTRAL, type NumberKey, type Settings } from "../../app/stitch/settings.ts";

const base: Settings = { ...NEUTRAL, art: "name", size: 12, high: 3, gap: -0.2, loose: 1, thread: 0.2, pitch: 5 };
const across = (S: Settings) => (artwork(S).userData.box as THREE.Box2).getSize(new THREE.Vector2());
const fits = (S: Settings, say: string) => {
  const { x, y } = across(S);
  assert.ok(Math.abs(x - S.size) < 0.02 && Math.abs(y - S.high) < 0.02, `${say}: ${x.toFixed(2)} x ${y.toFixed(2)}, not ${S.size} x ${S.high}`);
};

for (const art of ["name", "stack"] as const) {
  test(`${art}: no lettering slider changes the size that was set`, () => {
    for (const [key, group, , min, max] of controls) {
      if (group !== "Lettering") continue;
      for (const value of [min, max]) fits({ ...base, art, [key as NumberKey]: value }, `${key} ${value}`);
    }
  });
  test(`${art}: width and height are each kept`, () => {
    for (const [size, high] of [[12, 1], [12, 6], [30, 3], [5, 5]] as const) fits({ ...base, art, size, high }, "size");
  });
}
