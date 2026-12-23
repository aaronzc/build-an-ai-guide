// Artifact regression for the navigation gate.
//
// Every branch below mutates a COPY of the real export into a violating state,
// runs the ENTIRE smoke, and requires a non-zero exit with the expected
// message, then restores the file byte-for-byte.
//
// Run after a build:  npm run test:nav:negative
import { readFileSync, writeFileSync, existsSync, copyFileSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { auditNavigation } from "./nav-audit.mjs";

const OUT = join(process.cwd(), "out");
const TARGET = join(OUT, "index.html");
const BACKUP = join(process.cwd(), ".nav-negative-backup.html");

const EXPECTED_PRIMARY = [
  "/",
  "/codes",
  "/how-to-play",
  "/game-passes",
  "/pc-parts",
  "/ai-training",
  "/data-center",
  "/updates",
];
const EXPECTED_MORE = [];
const EXPECTED_WEDGE = [
  "/codes",
  "/how-to-play",
  "/game-passes",
  "/pc-parts",
  "/ai-training",
  "/data-center",
  "/updates",
];

if (!existsSync(TARGET)) {
  console.error("out/index.html missing — run the build first");
  process.exit(1);
}

const sha = (buf) => createHash("sha256").update(buf).digest("hex");
const original = readFileSync(TARGET);
const originalHash = sha(original);
const originalHtml = original.toString("utf8");

function navRegion(html, label = "Primary navigation") {
  const m = html.match(
    new RegExp(`<nav\\b[^>]*aria-label=["']${label}["'][^>]*>([\\s\\S]*?)<\\/nav>`, "i"),
  );
  if (!m) throw new Error("primary nav region not found in the built HTML");
  return m;
}

function readLinks(html, opts = {
  expectedPrimaryHrefs: EXPECTED_PRIMARY,
  expectedMoreHrefs: EXPECTED_MORE,
  wedgeHrefs: EXPECTED_WEDGE,
  primaryLabel: "Primary navigation",
  homeLabel: "Home",
  homeHref: "/",
}) {
  return auditNavigation(html, opts).primaryLinks;
}
const readPrimary = (html, opts) => readLinks(html, opts).map((l) => l.href);

function runSmoke() {
  const r = spawnSync(process.execPath, ["scripts/static-smoke.mjs"], {
    encoding: "utf8",
    env: process.env,
  });
  if (!Number.isInteger(r.status) || r.error) {
    throw new Error(`smoke status unreadable: ${r.error?.message || r.signal || "null status"}`);
  }
  return { code: r.status, out: `${r.stdout || ""}\n${r.stderr || ""}` };
}

function restore() {
  writeFileSync(TARGET, original);
  if (sha(readFileSync(TARGET)) !== originalHash) {
    console.error("FAIL restoration: bytes differ from the original export");
    process.exit(1);
  }
}

function anchor(inner, href) {
  const m = inner.match(new RegExp(`<a\\b[^>]*href=["']${href}["'][\\s\\S]*?<\\/a>`, "i"));
  if (!m) throw new Error(`anchor ${href} missing from primary nav`);
  return m[0];
}

function swap(inner, a, b) {
  const first = anchor(inner, a);
  const second = anchor(inner, b);
  return inner.replace(first, "SWAP_A").replace(second, first).replace("SWAP_A", second);
}

function mutatePrimary(html, transform) {
  const m = navRegion(html);
  const before = m[1];
  const after = transform(before);
  if (after === before) throw new Error("case was a no-op: nav inner HTML unchanged");
  return html.replace(before, after);
}

const cases = [
  {
    id: "home-missing",
    description: "the primary nav carries no Home entry",
    mutate: (html) => mutatePrimary(html, (inner) => anchor(inner, "/").replace(anchor(inner, "/"), "")),
    expectError: /no Home/i,
  },
  {
    id: "home-duplicated",
    description: "two Home entries",
    mutate: (html) => mutatePrimary(html, (inner) => anchor(inner, "/") + inner),
    expectError: /duplicate Home/i,
  },
  {
    id: "home-offsite",
    description: "Home points at a protocol-relative off-site URL",
    mutate: (html) =>
      mutatePrimary(html, (inner) =>
        inner.replace(/(<a\b[^>]*href=)(["'])\/(["'])/i, "$1$2//example.invalid/w$3"),
      ),
    expectError: /Home href|on-site/i,
  },
  {
    id: "home-not-first",
    description: "an ordinary link sits before Home",
    mutate: (html) => mutatePrimary(html, (inner) => swap(inner, "/", "/codes")),
    expectError: /Home not FIRST/i,
  },
  {
    id: "wedge-missing",
    description: "the last wedge link /updates is absent from primary",
    mutate: (html) => mutatePrimary(html, (inner) => inner.replace(anchor(inner, "/updates"), "")),
    expectError: /wedge|wrong primary/i,
  },
  {
    id: "wedge-inversion",
    description: "two wedge URLs are in the wrong order",
    mutate: (html) => mutatePrimary(html, (inner) => swap(inner, "/codes", "/how-to-play")),
    expectError: /wedge/i,
  },
  {
    id: "header-svg-xlink-home",
    description: "Home href shadowed by an SVG xlink:href decoy",
    mutate: (html) =>
      mutatePrimary(html, (inner) => {
        const home = anchor(inner, "/");
        const decoy =
          '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">' +
          '<a xlink:href="/" href="/wrong">Home</a>' +
          "</svg>";
        return inner.replace(home, decoy);
      }),
    expectError: /Home href|must point/i,
  },
];

let failed = false;
copyFileSync(TARGET, BACKUP);

try {
  for (const c of cases) {
    let mutated;
    try {
      mutated = c.mutate(originalHtml);
    } catch (err) {
      console.error(`FAIL ${c.id}: case threw: ${err.message}`);
      failed = true;
      continue;
    }
    writeFileSync(TARGET, mutated);
    const got = readPrimary(mutated);
    console.log(`note ${c.id}: primary after mutate ${JSON.stringify(got)}`);
    const { code, out } = runSmoke();
    if (code === 0) {
      console.error(`FAIL ${c.id}: smoke passed on a violating nav`);
      failed = true;
    } else if (!c.expectError.test(out)) {
      console.error(`FAIL ${c.id}: smoke failed without expected pattern ${c.expectError}`);
      console.error(out.slice(-800));
      failed = true;
    } else {
      console.log(`ok   ${c.id}: smoke rejected (${c.description})`);
    }
    restore();
  }
} finally {
  restore();
  try {
    unlinkSync(BACKUP);
  } catch {
    /* ignore */
  }
}

if (failed) {
  console.error("\nnav negative FAILED");
  process.exit(1);
}
console.log("\nnav negative passed");
