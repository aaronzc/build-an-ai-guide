/**
 * Offline cases for the code publication audit (Build an AI: all rows are
 * community-reported; the official listing prints no codes).
 */
import { readFileSync, writeFileSync, existsSync, cpSync, rmSync, mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
import { parse, serialize } from "parse5";
import { auditBuiltCodesPage, loadCodes } from "./code-publication-audit.mjs";

const ROOT = process.cwd();
const attr = (n, name) =>
  (n.attrs || []).find((a) => !a.prefix && !a.namespace && a.name === name)?.value;
const text = (n) =>
  n.nodeName === "#text"
    ? n.value
    : ["script", "style", "template"].includes(n.nodeName)
      ? ""
      : (n.childNodes || []).map(text).join("");
const norm = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
function nodes(n, fn) {
  return [...(fn(n) ? [n] : []), ...(n.childNodes || []).flatMap((c) => nodes(c, fn))];
}

function routeFile(root) {
  const file = [join(root, "out/codes.html"), join(root, "out/codes/index.html")].find(existsSync);
  assert.ok(file, "fresh /codes export required");
  return file;
}

function setStatusCell(dir, code, status) {
  const file = routeFile(dir);
  const doc = parse(readFileSync(file, "utf8"));
  const table = nodes(doc, (n) => n.nodeName === "table")[0];
  const headerRow = nodes(table, (n) => n.nodeName === "tr" && n.parentNode?.nodeName === "thead")[0];
  const headers = (headerRow.childNodes || [])
    .filter((n) => ["td", "th"].includes(n.nodeName))
    .map((c) => norm(text(c)).toLowerCase());
  const statusIdx = headers.findIndex((h) => /status/.test(h));
  assert.ok(statusIdx >= 0, "status column required");
  const target = nodes(
    doc,
    (n) => n.nodeName === "tr" && n.parentNode?.nodeName !== "thead",
  ).find((n) => {
    const c = nodes(n, (x) => x.nodeName === "code" && /\bcode-cell\b/.test(attr(x, "class") || ""))[0];
    return c && norm(text(c)) === code;
  });
  assert.ok(target, `${code} row required`);
  const cells = (target.childNodes || []).filter((n) => ["td", "th"].includes(n.nodeName));
  cells[statusIdx].childNodes = [{ nodeName: "#text", value: status, parentNode: cells[statusIdx] }];
  writeFileSync(file, serialize(doc));
}

const cases = [
  {
    id: "official-provenance-injected",
    mutate: (dir) => {
      const file = routeFile(dir);
      const html = readFileSync(file, "utf8");
      writeFileSync(file, html.replace("</main>", "<p>These codes are officially published by Roblox.</p></main>"));
    },
    pattern: /official provenance/i,
  },
  {
    id: "community-row-promoted-to-active",
    mutate: (dir) => setStatusCell(dir, "80KCCU", "Active"),
    pattern: /must read Reported/,
  },
  {
    id: "reward-edited",
    mutate: (dir) => {
      const file = routeFile(dir);
      const html = readFileSync(file, "utf8");
      const after = html.replace("Marble Statue of Your Own Avatar", "9,999 Cash");
      assert.notEqual(after, html, "reward text not found in the codes table");
      writeFileSync(file, after);
    },
    pattern: /reward "9,999 Cash" != payload|reward/,
  },
  {
    id: "row-removed",
    mutate: (dir) => {
      const file = routeFile(dir);
      const html = readFileSync(file, "utf8");
      const after = html.replace(
        /<tr><th scope="row"><code class="code-cell">80KCCU<\/code>[\s\S]*?<\/tr>/,
        "",
      );
      assert.notEqual(after, html, "row not found");
      writeFileSync(file, after);
    },
    pattern: /codes table has 6 rows, payload has 7|code-cell set/,
  },
  {
    id: "invented-code-row",
    mutate: (dir) => {
      const file = routeFile(dir);
      const html = readFileSync(file, "utf8");
      const row =
        '<tr><th scope="row"><code class="code-cell">FREESTUFF</code></th><td>reported: cash<p class="mt-1 text-sm">verify in-game</p></td><td><span class="status-pill">Community-reported</span></td><td>6 Dec 2026</td><td>6 December 2026</td></tr></tbody>';
      const after = html.replace("</tbody>", row);
      assert.notEqual(after, html, "tbody not found");
      writeFileSync(file, after);
    },
    pattern: /FREESTUFF.*absent from payload|code-cell set/,
  },
  {
    id: "reported-row-loses-caveat",
    mutate: (dir) => {
      const payloadFile = join(dir, "src/data/codes.json");
      const payload = JSON.parse(readFileSync(payloadFile, "utf8"));
      const row = payload.codes.find((r) => r.string === "80KCCU");
      assert.ok(row, "80KCCU payload row required");
      delete row.reward_note;
      writeFileSync(payloadFile, JSON.stringify(payload, null, 2));
    },
    pattern: /needs a verify-in-game line or reward note/,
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
}

let failed = 0;
const temp = mkdtempSync(join(tmpdir(), "bai-codes-neg-"));
for (const c of cases) {
  const root = join(temp, c.id);
  copy(root);
  try {
    c.mutate(root);
    const html = readFileSync(routeFile(root), "utf8");
    const { errors } = auditBuiltCodesPage(html, loadCodes(root));
    if (!errors.some((e) => c.pattern.test(e))) {
      console.error(`FAIL ${c.id}: expected ${c.pattern}; got ${JSON.stringify(errors.slice(0, 4))}`);
      failed += 1;
    } else {
      console.log(`ok   ${c.id}`);
    }
  } catch (e) {
    console.error(`FAIL ${c.id}: ${e.message}`);
    failed += 1;
  }
}
rmSync(temp, { recursive: true, force: true });
if (failed) process.exit(1);
console.log(`code publication negative tests passed (${cases.length} cases)`);
