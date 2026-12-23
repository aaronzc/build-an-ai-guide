// Real-export negative suite for the public-copy truth gate.
//
// Every case mutates a COPY of the real export, proves the case landed, runs
// the COMPLETE static-smoke process, and requires a non-zero exit with that
// case's named error. The original export stays byte-identical.
import {
  readFileSync,
  writeFileSync,
  existsSync,
  cpSync,
  rmSync,
  mkdirSync,
  mkdtempSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";

const ROOT = process.cwd();
const OUT = join(ROOT, "out");
if (!existsSync(join(OUT, "index.html"))) {
  console.error("out/index.html missing — run the build first");
  process.exit(1);
}

const routeFile = (dir, route) =>
  route === "/" ? join(dir, "out", "index.html") : join(dir, "out", `${route.slice(1)}.html`);

function insertBeforeMainEnd(dir, route, html) {
  const file = routeFile(dir, route);
  const before = readFileSync(file, "utf8");
  const after = before.replace("</main>", `${html}</main>`);
  if (after === before) throw new Error(`${route}: </main> not found`);
  writeFileSync(file, after);
  return after;
}

function replaceInPage(dir, route, from, to) {
  const file = routeFile(dir, route);
  const before = readFileSync(file, "utf8");
  if (!before.includes(from)) throw new Error(`${route}: "${from}" not found`);
  writeFileSync(file, before.replaceAll(from, to));
}

function addMeta(dir, route, name, content) {
  const file = routeFile(dir, route);
  const before = readFileSync(file, "utf8");
  const after = before.replace("</head>", `<meta name="${name}" content="${content}"></head>`);
  if (after === before) throw new Error(`${route}: </head> not found`);
  writeFileSync(file, after);
}

const cases = [
  {
    id: "meta-description-affiliation",
    mutate: (d) => addMeta(d, "/about", "og:site_name", "not affiliated with Roblox"),
    error: /public copy|banned string|affiliation/i,
  },
  {
    id: "split-element-invent",
    mutate: (d) =>
      insertBeforeMainEnd(d, "/about", "<p>we will not <span>invent</span> numbers</p>"),
    error: /research-process denial/i,
  },
  {
    id: "false-cheapest-pass",
    mutate: (d) => insertBeforeMainEnd(d, "/game-passes", "<p>VIP is the cheapest pass at 249 R$.</p>"),
    error: /cheapest/i,
  },
  {
    id: "false-pass-total",
    mutate: (d) =>
      insertBeforeMainEnd(d, "/game-passes", "<p>All on-sale passes together cost 9,999 R$.</p>"),
    error: /Robux amount|total/i,
  },
  {
    id: "false-code-count",
    mutate: (d) => insertBeforeMainEnd(d, "/codes", "<p>There are thirteen active codes.</p>"),
    error: /code count/i,
  },
  {
    id: "wrong-reward-bound-to-code-row",
    mutate: (d) => replaceInPage(d, "/codes", "Marble Statue of Your Own Avatar", "9,999 Cash"),
    error: /Cash amount|reward/i,
  },
  {
    id: "llms-code-count-lie",
    mutate: (d) => {
      const p = join(d, "out/llms.txt");
      writeFileSync(p, readFileSync(p, "utf8") + "\nThere are thirteen active codes.\n");
    },
    error: /code count/i,
  },
  {
    id: "external-host-link-injected",
    mutate: (d) =>
      insertBeforeMainEnd(
        d,
        "/about",
        '<p><a href="https://example.invalid/list">a list</a></p>',
      ),
    error: /external host .* is not allowed/i,
  },
  {
    id: "ad-unit-on-codes-page",
    mutate: (d) =>
      insertBeforeMainEnd(d, "/codes", '<div data-ad-slot="123"></div>'),
    error: /ad unit|auto-ads/i,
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

const temp = mkdtempSync(join(tmpdir(), "bai-copy-neg-"));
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
    console.error(out.slice(-500));
    failed += 1;
  } else {
    console.log(`ok   ${c.id}`);
  }
}
rmSync(temp, { recursive: true, force: true });
if (failed) process.exit(1);
console.log(`copy-truth negative tests passed (${cases.length} cases)`);
