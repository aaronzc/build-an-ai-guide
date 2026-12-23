/** Fail-closed artifact cases: mutate a COPY of out/ and require the full smoke to reject it. */
import { readFileSync, writeFileSync, existsSync, cpSync, mkdirSync, rmSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";

const ROOT = process.cwd();

/** Replace every literal `from` in a built page; a no-op is a case defect. */
function edit(root, route, from, to) {
  const file = join(root, "out", `${route.slice(1)}.html`);
  const before = readFileSync(file, "utf8");
  assert.ok(before.includes(from), `${route}: "${from}" not found`);
  const after = before.replaceAll(from, to);
  assert.notEqual(after, before, `${route}: "${from}" edit was a no-op`);
  writeFileSync(file, after);
}

function patchJson(root, rel, fn) {
  const file = join(root, rel);
  const data = JSON.parse(readFileSync(file, "utf8"));
  fn(data);
  writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}

const cases = [
  {
    id: "pass-shows-invented-price",
    mutate: (r) => edit(r, "/game-passes", "299 R$", "888 R$"),
    error: /price cell/,
  },
  {
    id: "pass-description-rewritten",
    mutate: (r) => edit(r, "/game-passes", "Your models train twice as fast. Forever.", "Your models train triple as fast. Forever."),
    error: /effect text|Robux|description/,
  },
  {
    id: "code-string-shadowed",
    mutate: (r) => edit(r, "/codes", "80KCCU", "80KCCX"),
    error: /missing code row|code rows/,
  },
  {
    id: "timeline-label-edited",
    mutate: (r) => edit(r, "/updates", "Third Contract Slot pass created", "Third Contract Slot pass removed"),
    error: /timeline missing record/,
  },
  {
    id: "pass-count-shortened",
    mutate: (r) => patchJson(r, "src/data/game-passes.json", (d) => { d.passes = d.passes.slice(0, 2); }),
    error: /expected exactly 8 pass records/,
  },
  {
    id: "code-status-promoted",
    mutate: (r) => patchJson(r, "src/data/codes.json", (d) => { d.codes[0].status = "official"; }),
    error: /every code row must be labelled community/,
  },
  {
    id: "listing-claims-codes",
    mutate: (r) => patchJson(r, "src/data/codes.json", (d) => { d.official_listing.listing_description_contains_code_strings = true; }),
    error: /official listing prints no codes/,
  },
  {
    id: "borealis-marked-on-sale",
    mutate: (r) => patchJson(r, "src/data/game-passes.json", (d) => { const p = d.passes.find((x) => x.name === "Borealis PC"); p.isForSale = true; p.price_robux = 299; }),
    error: /Borealis PC must exist and be off sale|on-sale pass total/,
  },
  {
    id: "game-id-drift",
    mutate: (r) => patchJson(r, "src/data/games.json", (d) => { d.game.id = 1; }),
    error: /universe id 1 != 10776505075/,
  },
];

function copy(root) {
  mkdirSync(root, { recursive: true });
  for (const folder of ["src", "scripts", "public", "out", "docs"]) {
    cpSync(join(ROOT, folder), join(root, folder), { recursive: true });
  }
  for (const file of ["package.json", "package-lock.json", "next.config.ts"]) {
    if (existsSync(join(ROOT, file))) cpSync(join(ROOT, file), join(root, file));
  }
  for (const dep of ["parse5", "entities", "css-tree", "mdn-data", "source-map-js"]) {
    cpSync(join(ROOT, "node_modules", dep), join(root, "node_modules", dep), { recursive: true });
  }
}

const temp = mkdtempSync(join(tmpdir(), "official-facts-neg-"));
let failed = 0;
for (const c of cases) {
  const root = join(temp, c.id);
  copy(root);
  try {
    c.mutate(root);
  } catch (e) {
    console.error(`FAIL ${c.id}: case threw ${e.message}`);
    failed += 1;
    continue;
  }
  const r = spawnSync(process.execPath, [join(root, "scripts/static-smoke.mjs")], {
    cwd: root,
    env: process.env,
    encoding: "utf8",
    timeout: 180000,
  });
  const out = `${r.stdout}\n${r.stderr}`;
  if (r.status === 0 || !c.error.test(out)) {
    console.error(`FAIL ${c.id}: smoke did not fail as expected (exit ${r.status})`);
    console.error(out.slice(-600));
    failed += 1;
  } else {
    console.log(`ok   ${c.id}`);
  }
}
rmSync(temp, { recursive: true, force: true });
if (failed) process.exit(1);
console.log(`official-facts negative tests passed (${cases.length} cases)`);
