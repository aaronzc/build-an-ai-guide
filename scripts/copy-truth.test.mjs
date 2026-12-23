// Unit tests for the payload-derived public-copy truth rules.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  BAN_FAMILIES,
  buildPayloadTruth,
  copyTruthFailures,
  domText,
} from "./copy-truth.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const passes = JSON.parse(
  readFileSync(join(ROOT, "src/data/game-passes.json"), "utf8"),
);
const codes = JSON.parse(readFileSync(join(ROOT, "src/data/codes.json"), "utf8"));
const truth = buildPayloadTruth(codes, passes);

test("payload truth: eight pass records, seven on sale, 1,743 R$ total", () => {
  assert.equal(truth.passCount, passes.passes.length);
  assert.equal(truth.passCount, 8);
  const purchasable = passes.passes.filter(
    (p) => p.isForSale && typeof p.price_robux === "number",
  );
  assert.equal(purchasable.length, 7);
  assert.equal(truth.cheapestPass, "Express Delivery");
  assert.equal(truth.cheapestPrice, 99);
  const expected = purchasable.map((p) => p.price_robux);
  const total = expected.reduce((a, b) => a + b, 0);
  assert.equal(total, 1743);
  assert.ok(truth.robuxAmounts.has(498), "2x Cash + 2x Compute = 498 R$");
  assert.ok(truth.robuxAmounts.has(total));
  assert.ok(truth.passNames.includes("Third Contract Slot"));
  assert.ok(truth.passNames.includes("Borealis PC"));
});

test("all seven codes are community rows and count as working", () => {
  assert.equal(truth.codeRows.length, 7);
  assert.equal(truth.activeCodes.length, 7);
});

test("dom text does not insert a separator between inline elements", () => {
  const html = `<main><p>we will not <span>invent</span> numbers</p></main>`;
  assert.equal(domText(html), "we will not invent numbers");
});

test("research-process denial family catches invent phrasing", () => {
  const html = `<main><p>we will not invent numbers for this guide</p></main>`;
  const failures = copyTruthFailures(html, truth, "/");
  assert.ok(failures.some((f) => /research-process denial/i.test(f)));
});

test("code count claim must match payload rows", () => {
  const html = `<main><p>There are five active codes listed below.</p></main>`;
  const failures = copyTruthFailures(html, truth, "/");
  assert.ok(
    failures.some((f) => /code count/i.test(f)),
    failures.join("; "),
  );
});

test("the 2x Cash + 2x Compute sum is allowed, an invented amount is not", () => {
  assert.deepEqual(
    copyTruthFailures("<main><p>The pair costs 498 R$ together.</p></main>", truth, "/"),
    [],
  );
  assert.ok(
    copyTruthFailures("<main><p>The pair costs 496 R$ together.</p></main>", truth, "/").some(
      (f) => /Robux amount/i.test(f),
    ),
  );
});

test("ban families are non-empty", () => {
  assert.ok(BAN_FAMILIES.length > 0);
});
