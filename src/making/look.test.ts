import assert from "node:assert/strict";
import { test } from "node:test";
import { artwork } from "../../app/stitch/artwork.ts";
import { look } from "../../app/stitch/look.ts";
import { NEUTRAL, type Settings } from "../../app/stitch/settings.ts";

// Settings as Olive saved, picked or sent back, 2026-12-25 to 2027-01-01. If a rule changes, it still has to tell these apart.
const ring = { ...NEUTRAL, art: "circle" as const, bend: 1, size: 50, slant: 0.09, loose: 1.34, flourish: 1, phrases: 7, rings: 4, pitch: 3.8, shrink: 0.83, turn: 25, weight: 1.39, tall: 1.6 };
const landing = { ...ring, width: 0.82, gap: -0.66, space: 0, loose: 1, flourish: 0.8, rings: 10, pitch: 3.25, turn: 10, seed: 11 };
const hoodie = { ...ring, width: 1.1, gap: -0.5, space: 0.74, weight: 1.4, slant: 0.1, loose: 2 };
const open = { ...landing, tall: 1.6, gap: -0.4, space: 0.3, weight: 1.25, rings: 5, pitch: 4.8, seed: 443 };
const crooked = { ...ring, width: 0.7, gap: -0.91, space: 1.15, weight: 1.44, tall: 1.56, rings: 6, pitch: 3.9, shrink: 0.92, turn: 0, seed: 139 };
const wrong = (S: Settings, placed = true) => look(artwork(S), S, placed).filter(f => f.verdict === "fix").map(f => f.say);

test("the rings she kept pass", () => {
  assert.deepEqual(wrong(landing, false), []);
  assert.deepEqual(wrong({ ...hoodie, seed: 84 }), []);
  assert.deepEqual(wrong(open), []);
});
test("the hoodie she called off centre fails for that alone", () => {
  assert.match(wrong({ ...hoodie, seed: 193 }).join(), /^Reaches 4\.\d% further one way, at most 2\.5%$/);
});
test("the patch she called awkwardly spaced fails for being uneven", () => {
  assert.match(wrong(crooked).join(), /uneven around the ring/);
});
test("a ring loosened to make it easier to sew is not ours", () => {
  const said = wrong({ ...ring, phrases: 4, rings: 3, pitch: 5.7, gap: 0.15, tall: 1, seed: 15 }).join();
  for (const rule of ["names on the outer ring", "rings is 3", "ring spacing", "letter spacing", "tall stems"]) assert.ok(said.includes(rule), rule);
});
test("size, place and angle are free", () => {
  assert.deepEqual(wrong({ ...hoodie, seed: 84, size: 9, artx: 3, arty: -2, arta: 40 }), []);
});
test("a single line of lettering has no ring to judge", () => {
  assert.deepEqual(look(artwork({ ...NEUTRAL, art: "name" }), { ...NEUTRAL, art: "name" }), []);
});
