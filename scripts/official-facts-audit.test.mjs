// Unit proof for official-facts-audit: payload truth + visible row binding.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  auditCodesTable,
  auditOfficialFactsExport,
  auditPassTable,
  auditPayloads,
  auditTimelineTable,
} from "./official-facts-audit.mjs";

const cwd = process.cwd();
const passes = JSON.parse(readFileSync(join(cwd, "src/data/game-passes.json"), "utf8")).passes;
const codes = JSON.parse(readFileSync(join(cwd, "src/data/codes.json"), "utf8")).codes;

test("frozen payloads pass the official-facts audit", () => {
  assert.deepEqual(auditPayloads(cwd), []);
});

test("pass table binds names, prices and sale states to their rows", () => {
  const rows = passes
    .map((p) => {
      const price = p.isForSale
        ? `${new Intl.NumberFormat("en-US").format(p.price_robux)} R$`
        : "Not on sale";
      const desc = p.isForSale && !/^#+$/.test(p.displayDescription)
        ? p.displayDescription
        : "masked";
      return `<tr><th>${p.name}</th><td>${price}</td><td>${desc}</td><td>${
        p.isForSale ? "For sale" : "Not on sale"
      }</td></tr>`;
    })
    .join("");
  const html = `<section id="table"><table><tbody>${rows}</tbody></table></section>`;
  assert.deepEqual(auditPassTable(html, passes), []);
  const bad = html.replace(">299 R$<", ">888 R$<");
  assert.match(auditPassTable(bad, passes).join(";"), /price cell/);
});

test("codes table must show all seven rows as Community-reported", () => {
  const rows = codes
    .map(
      (c) =>
        `<tr><th>${c.string} Copy</th><td>${c.reward}</td><td>Community-reported 6 dated tables</td><td>date</td><td>date</td></tr>`,
    )
    .join("");
  const html = `<section id="codes-table"><table><tbody>${rows}</tbody></table></section>`;
  assert.deepEqual(auditCodesTable(html, codes), []);
  assert.match(auditCodesTable(html.replace("80KCCU Copy", "80KCCX Copy"), codes).join(";"), /missing code row 80KCCU/);
});

test("timeline must carry the December pass labels", () => {
  const labels = ["Third Contract Slot pass created", "Third Contract Slot pass record updated"];
  const rows = labels.map((l) => `<tr><th>date</th><td>${l}</td><td>what</td></tr>`).join("");
  const html = `<section id="timeline"><table><tbody>${rows}</tbody></table></section>`;
  assert.deepEqual(auditTimelineTable(html, labels), []);
  assert.match(auditTimelineTable(html.replace("Third Contract Slot pass created", "Other"), labels).join(";"), /missing record/);
});

test("built export passes when out/ exists", () => {
  if (!existsSync(join(cwd, "out/index.html"))) {
    console.log("ok - export auditor skipped (no out/ yet)");
    return;
  }
  assert.deepEqual(auditOfficialFactsExport(join(cwd, "out"), cwd).errors, []);
});
