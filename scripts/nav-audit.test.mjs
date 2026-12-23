// Unit proof for the navigation gate: Home first, then the wedge block.
import assert from "node:assert/strict";
import { test } from "node:test";
import { auditNavigation } from "./nav-audit.mjs";

const PRIMARY = [
  "/",
  "/codes",
  "/how-to-play",
  "/game-passes",
  "/pc-parts",
  "/ai-training",
  "/data-center",
  "/updates",
];
const WEDGE = [
  "/codes",
  "/how-to-play",
  "/game-passes",
  "/pc-parts",
  "/ai-training",
  "/data-center",
  "/updates",
];

function nav(hrefs) {
  const links = hrefs
    .map((h, i) => `<a href="${h}" class="nav-link">${h === "/" ? "Home" : `Link ${i}`}</a>`)
    .join("");
  return `<header><nav aria-label="Primary navigation">${links}</nav></header>`;
}

const opts = {
  expectedPrimaryHrefs: PRIMARY,
  expectedMoreHrefs: [],
  wedgeHrefs: WEDGE,
  primaryLabel: "Primary navigation",
  homeLabel: "Home",
  homeHref: "/",
};

test("a correct eight-link primary passes", () => {
  const result = auditNavigation(nav(PRIMARY), opts);
  assert.deepEqual(result.errors, []);
});

test("a missing Home entry fails", () => {
  const result = auditNavigation(nav(PRIMARY.slice(1)), opts);
  assert.match(result.errors.join(";"), /no Home/i);
});

test("a duplicated Home entry fails", () => {
  const result = auditNavigation(nav(["/", ...PRIMARY]), opts);
  assert.match(result.errors.join(";"), /duplicate Home/i);
});

test("Home not first fails", () => {
  const result = auditNavigation(nav(["/codes", "/", ...PRIMARY.slice(1)]), opts);
  assert.match(result.errors.join(";"), /Home not FIRST/i);
});

test("wedge inversion fails", () => {
  const inverted = [...PRIMARY];
  [inverted[1], inverted[2]] = [inverted[2], inverted[1]];
  const result = auditNavigation(nav(inverted), opts);
  assert.match(result.errors.join(";"), /wedge order broken/i);
});

test("a missing wedge link fails", () => {
  const result = auditNavigation(nav(PRIMARY.slice(0, -1)), opts);
  assert.match(result.errors.join(";"), /wedge order broken|wrong primary/i);
});

test("a hidden anchor cannot satisfy the order", () => {
  const hidden = nav(PRIMARY).replace('<a href="/codes" class="nav-link">', '<a href="/codes" hidden class="nav-link">');
  const result = auditNavigation(hidden, opts);
  assert.notDeepEqual(result.errors, []);
});
