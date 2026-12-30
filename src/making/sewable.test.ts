import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { artwork } from "../../app/stitch/artwork.ts";
import type { Letter } from "../../app/stitch/letters.ts";
import { type Cloth } from "../../app/stitch/products/index.ts";
import { measure } from "../../app/stitch/sewable.ts";
import { NEUTRAL } from "../../app/stitch/settings.ts";
import { flat, sew, threads } from "../../app/stitch/thread.ts";

/** Upright bars 2 cm long, each `wide` mm across with `apart` mm between them. */
function bars(count: number, wide: number, apart: number, letter = 10) {
  const heavy = Array.from({ length: count }, (_, i) => Float32Array.from([0, 1, 2].flatMap(y => [i * (wide + apart) / 10, y, wide / 20, 0])));
  const letters: Letter[] = [{ x: 0, lift: 0, heavy, hair: [] }];
  const sewn = sew(letters, flat, 0.04, { u: () => Math.random(), n: () => 0 }), art = new THREE.Group();
  art.add(...threads(sewn, 0.04));
  art.userData = { box: sewn.box, letters: [letter / 10] };
  return art;
}
const on = (cloth: Cloth, sizes: Record<string, number> = { one: 1 }, half = 50) =>
  ({ cloth, thread: "", sizes, clear: 1, small: "print" as const, room: (x: number, y: number) => half - Math.max(Math.abs(x), Math.abs(y)) });
const verdicts = (art: THREE.Group, making: ReturnType<typeof on>) => measure(art, making).findings.map(f => f.verdict).join(" ");

test("bars and gaps wide enough for the cloth pass", () => {
  assert.equal(verdicts(bars(4, 1.4, 1.2), on("fleece")), "ok ok ok ok ok ok");
});
test("a line thinner than the thread can hold is caught", () => {
  assert.equal(verdicts(bars(4, 0.8, 2), on("twill")), "ok fix ok ok ok ok ask");
});
test("a gap that will close is caught", () => {
  assert.equal(verdicts(bars(4, 2, 0.5), on("twill")), "ok ok fix ok ok ok ask");
});
test("detail too fine even for a loom is not sent to one", () => {
  assert.equal(verdicts(bars(4, 0.3, 2), on("twill")), "ok fix ok ok ok ok");
});
test("letters too small for fleece are caught, though twill would hold them", () => {
  assert.equal(verdicts(bars(4, 2, 2, 5), on("fleece")), "fix ok ok ok ok ok");
  assert.equal(verdicts(bars(4, 2, 2, 5), on("twill")), "ok ok ok ok ok ok");
});
test("three layers of thread in one place are a job for whoever makes the stitch file, two are fine", () => {
  assert.equal(verdicts(bars(3, 3, -3), on("twill")), "ok ok ok ask ok ok");
  assert.equal(verdicts(bars(2, 3, -3), on("twill")), "ok ok ok ok ok ok");
});
test("letters that run together in one thread are caught, and a second thread keeps them apart", () => {
  const S = { ...NEUTRAL, art: "circle" as const, rings: 2, size: 34 }, two = { Light: 0.4, Dark: 0.02 };
  const said = (over: Partial<typeof S>, card: Record<string, number> = { Dark: 0.02 }) =>
    measure(artwork({ ...S, ...over }, undefined, { ...on("fleece"), shades: { card, most: 5 } }), on("fleece")).findings.find(f => f.say.includes("same thread"))!.verdict;
  assert.equal(said({}), "ok");
  const crossing = { pitch: 1 }; // the second ring is written across the first
  assert.equal(said(crossing), "ask");
  assert.equal(said({ ...crossing, shade: 0.4, dim: 0.05 }, two), "ok");
});
test("detail is judged on the smallest size", () => {
  assert.equal(verdicts(bars(4, 1.4, 1.4), on("fleece", { S: 0.8, L: 1 })), "ok fix ok ok ok ok ask");
});
test("running off the product is caught", () => {
  assert.equal(verdicts(bars(4, 2, 2), on("twill", { one: 1 }, 2.5)), "ok ok ok ok fix ok");
});
test("a design bigger than the maker takes is caught", () => {
  const said = (across: number) => measure(bars(4, 4, 1), { ...on("twill"), largest: [across, 100] }).findings.find(f => f.say.includes("the maker takes"))!.verdict;
  assert.equal(said(0.5), "fix");
  assert.equal(said(100), "ok");
});
test("a design bigger than a machine's field, or sizes too far apart for one file, are questions for the supplier", () => {
  const { findings } = measure(bars(20, 20, 5), on("fleece", { S: 0.8, L: 1 }, 100));
  assert.deepEqual(findings.filter(f => f.verdict !== "ok").map(f => f.verdict), ["ask"]);
  assert.match(findings.at(-1)!.say, /2 stitch files/);
});
test("each ring is sewn in the nearest thread there is, and too many are caught", () => {
  const making = (most: number) => ({ ...on("fleece"), shades: { card: { Light: 0.4, Mid: 0.1, Dark: 0.02 }, most } });
  const S = { ...NEUTRAL, art: "circle" as const, rings: 3, shade: 0.35, dim: 0.25 }, art = artwork(S, undefined, making(2));
  assert.deepEqual(art.userData.spools, ["Light", "Mid", "Dark"]);
  const said = (most: number) => measure(art, making(most)).findings.find(f => f.say.startsWith("Thread"))!.verdict;
  assert.equal(said(3), "ok");
  assert.equal(said(2), "fix");
});
