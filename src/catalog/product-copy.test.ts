import assert from "node:assert/strict";
import test from "node:test";

import { PRODUCTS } from "../../app/data/products.ts";
import { QUESTIONS, RETURNS } from "../../app/data/faq.ts";
import { specAbout, specSections } from "../../app/utils/product-specs.ts";
import { loadCatalogDirectory } from "./load.ts";
import { loadReturnsPolicies } from "./returns.ts";
import { loadShippingPolicies } from "./shipping.ts";

/**
 * DESIGN.md "Product copy": one short paragraph saying what the piece is, then a spec sheet.
 * These checks fail CI on copy that drifts back into branding: the 2026-10-03 sku-001
 * description ran five paragraphs, one of them "The kind of construction detail that only
 * matters when everything else fails — these won't."
 */
const MAX_WORDS = 8;
const MAX_LINES_PER_SECTION = 4;
const MAX_SECTIONS = 7;
const LABELS: Record<string, true> = {
  Material: true,
  Fit: true,
  Construction: true,
  Embroidery: true,
  Size: true,
  Application: true,
  Care: true,
};
const MAX_ABOUT_WORDS = 24;
const BODY_STRUCTURE = /^<p>[^<]+<\/p>(<h3>[^<]+<\/h3><ul>(<li>[^<]+<\/li>)+<\/ul>)+$/;
const BANNED: [RegExp, string][] = [
  [/—/, "em-dash aside"],
  [/\b(you|your|yours|we|our|us)\b/i, "second person / we"],
  [/\b(premium|precise|intentional|substantial|high-quality|luxury|crafted|timeless|perfect)\b/i, "judgement adjective"],
  [/\bbuilt (for|to)\b|\bthe kind of\b|\bthe point\b|\bdesigned for\b/i, "selling, not stating"],
];

function lineProblems(line: string): string[] {
  const problems: string[] = [];
  const words = line.split(/\s+/).filter(Boolean).length;
  if (words > MAX_WORDS) problems.push(`${words} words (max ${MAX_WORDS})`);
  if (!line.endsWith(".")) problems.push("not a fragment ending in '.'");
  for (const [re, why] of BANNED) if (re.test(line)) problems.push(why);
  return problems;
}

function assertLines(where: string, lines: string[]) {
  const bad = lines
    .map(line => ({ line, problems: lineProblems(line) }))
    .filter(r => r.problems.length);
  assert.deepEqual(bad, [], `${where}: copy breaks DESIGN.md "Product copy"`);
}


const catalog = await loadCatalogDirectory("catalog/products");

for (const product of catalog) {
  test(`${product.handle}: catalog bodyHtml is labelled spec sections`, () => {
    const html = (product.bodyHtml ?? "").trim().replace(/\s+/g, "");
    assert.match(html, BODY_STRUCTURE, "bodyHtml must be <p>about</p>, then <h3>Label</h3><ul><li>line</li></ul> pairs and nothing else");

    const about = specAbout(product.bodyHtml);
    assert.ok(about.split(/\s+/).length <= MAX_ABOUT_WORDS, `about: over ${MAX_ABOUT_WORDS} words`);
    for (const [re, why] of BANNED) assert.doesNotMatch(about, re, `about: ${why}`);

    const sections = specSections(product.bodyHtml);
    assert.ok(sections.length <= MAX_SECTIONS, `${sections.length} sections (max ${MAX_SECTIONS})`);
    for (const section of sections) {
      assert.ok(LABELS[section.label], `unknown section label "${section.label}"`);
      assert.ok(
        section.lines.length <= MAX_LINES_PER_SECTION,
        `${section.label}: ${section.lines.length} lines (max ${MAX_LINES_PER_SECTION})`,
      );
      assertLines(`${product.handle} ${section.label}`, section.lines);
    }

    const lines = sections.flatMap(s => s.lines).map(l => l.toLowerCase());
    const repeated = lines.filter((l, i) => lines.indexOf(l) !== i);
    assert.deepEqual(repeated, [], "a fact appears once on the page");
  });
}

for (const product of PRODUCTS) {
  test(`${product.handle}: static details mirror the catalog sections`, () => {
    const live = catalog.find(p => p.handle === product.handle);
    assert.ok(live, `no catalog YAML for ${product.handle}`);
    assert.equal(product.about, specAbout(live.bodyHtml));
    assert.deepEqual(
      product.details,
      specSections(live.bodyHtml),
      "static details must mirror the catalog sections",
    );
    for (const section of product.details) {
      assertLines(`${product.handle} ${section.label}`, section.lines);
    }
  });
}

test("the returns policy is stated once, on the About page, as declared", async () => {
  // STI-681: three products once carried two opposite policies. Products now link to the one answer.
  const [policy, ...extra] = await loadReturnsPolicies("catalog/returns");
  assert.equal(extra.length, 0, "declare exactly one returns policy");
  assert.deepEqual([RETURNS], policy.lines);
  assert.ok(QUESTIONS.find(q => q.id === "returns")?.answer.includes(RETURNS));
  for (const product of catalog) assert.doesNotMatch(product.bodyHtml ?? "", /return|final sale/i, product.handle);
});

test("the shipping prices on the About page are the declared ones", async () => {
  const [policy] = await loadShippingPolicies("catalog/shipping");
  const us = policy!.rules.find(r => r.destination === "US")!;
  const standard = QUESTIONS.find(q => q.id === "shipping")?.figures?.[0]?.[1];
  assert.equal(standard, `$${Number(us.price)}, free from $${Number(us.rateRange!.minOrderSubtotal)}`);
});

test("the gate rejects the copy it was written against", () => {
  const old = "The kind of construction detail that only matters when everything else fails — these won't.";
  assert.ok(lineProblems(old).length >= 3);
  assert.deepEqual(lineProblems("Double-stitched seams."), []);
});
