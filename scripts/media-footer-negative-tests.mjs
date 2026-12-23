// Real-export negative suite for the media/footer gate.
// Each case mutates a COPY of out/, proves the mutation landed, and requires
// the audit to fail with the expected message.
import { readFileSync, writeFileSync, existsSync, cpSync, rmSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
import { parse, parseFragment, serialize } from "parse5";
import { auditMediaFooterExport, defaultContractPath } from "./media-footer-audit.mjs";

const ROOT = process.cwd();
const OUT = join(ROOT, "out");
const CONTRACT = JSON.parse(readFileSync(defaultContractPath(), "utf8"));

if (!existsSync(join(OUT, "index.html"))) {
  console.error("out/index.html missing — run the build first");
  process.exit(1);
}

const pagePath = (dir, route) =>
  route === "/" ? join(dir, "index.html") : join(dir, `${route.slice(1)}.html`);

function editPage(dir, route, change) {
  const file = pagePath(dir, route);
  const before = readFileSync(file, "utf8");
  const doc = parse(before);
  change(doc);
  const after = serialize(doc);
  assert.notEqual(after, before, `${route}: mutation was a no-op`);
  writeFileSync(file, after);
}

function find(node, pred) {
  if (pred(node)) return node;
  for (const child of node.childNodes || []) {
    const hit = find(child, pred);
    if (hit) return hit;
  }
  return null;
}

function footerOf(doc) {
  return find(doc, (n) => n.nodeName === "footer");
}

function appendHtml(doc, parent, html) {
  for (const node of parseFragment(html).childNodes) {
    node.parentNode = parent;
    parent.childNodes.push(node);
  }
}

const cases = [
  {
    id: "footer-extra-destination",
    route: "/",
    mutate: (dir) =>
      editPage(dir, "/", (doc) =>
        appendHtml(
          doc,
          footerOf(doc),
          '<a href="https://discord.gg/example" target="_blank" rel="noopener noreferrer">Community</a>',
        ),
      ),
    expect: /unapproved destination/,
  },
  {
    id: "footer-mailto",
    route: "/",
    mutate: (dir) =>
      editPage(dir, "/", (doc) =>
        appendHtml(doc, footerOf(doc), '<a href="mailto:hi@example.com">Mail</a>'),
      ),
    expect: /fake contact mailbox/,
  },
  {
    id: "footer-hidden-form",
    route: "/",
    mutate: (dir) =>
      editPage(dir, "/", (doc) =>
        appendHtml(doc, footerOf(doc), '<form hidden action="/x"><input name="m"></form>'),
      ),
    expect: /unsupplied contact form/,
  },
  {
    id: "footer-affiliation",
    route: "/",
    mutate: (dir) =>
      editPage(dir, "/", (doc) => {
        const footer = footerOf(doc);
        const p = parseFragment("<p>not affiliated</p>").childNodes[0];
        p.parentNode = footer;
        footer.childNodes.push(p);
      }),
    expect: /affiliation disclaimer/,
  },
  {
    id: "footer-missing-contact",
    route: "/",
    mutate: (dir) =>
      editPage(dir, "/", (doc) => {
        const footer = footerOf(doc);
        const a = find(
          footer,
          (n) => n.nodeName === "a" && (n.attrs || []).some((x) => x.name === "href" && x.value === "/contact"),
        );
        assert.ok(a, "contact link not found");
        a.parentNode.childNodes = [];
      }),
    expect: /footer site has|missing Contact|Contact/,
  },
  {
    id: "duplicate-footer",
    route: "/",
    mutate: (dir) =>
      editPage(dir, "/", (doc) => {
        const body = find(doc, (n) => n.nodeName === "body");
        assert.ok(body && footerOf(doc), "body/footer missing");
        const extra = parseFragment("<footer><p>extra</p></footer>").childNodes[0];
        extra.parentNode = body;
        body.childNodes.push(extra);
      }),
    expect: /exactly one footer DOM instance/,
  },
  {
    id: "hero-alt-rewritten",
    route: "/",
    mutate: (dir) =>
      editPage(dir, "/", (doc) => {
        const img = find(doc, (n) => n.nodeName === "img" && (n.attrs || []).some((a) => a.name === "src" && a.value === "/media/listing-hero.png"));
        assert.ok(img, "hero image missing");
        for (const a of img.attrs) if (a.name === "alt") a.value = "Game screenshot";
      }),
    expect: /alt mismatch/,
  },
  {
    id: "hero-hidden",
    route: "/",
    mutate: (dir) =>
      editPage(dir, "/", (doc) => {
        const img = find(doc, (n) => n.nodeName === "img" && (n.attrs || []).some((a) => a.name === "src" && a.value === "/media/listing-hero.png"));
        assert.ok(img, "hero image missing");
        img.attrs.push({ name: "style", value: "opacity:0" });
      }),
    expect: /not in <main>|preload|hidden|opacity/,
  },
  {
    id: "hero-dimensions-wrong",
    route: "/",
    mutate: (dir) =>
      editPage(dir, "/", (doc) => {
        const img = find(doc, (n) => n.nodeName === "img" && (n.attrs || []).some((a) => a.name === "src" && a.value === "/media/listing-hero.png"));
        assert.ok(img, "hero image missing");
        for (const a of img.attrs) if (a.name === "width") a.value = "700";
      }),
    expect: /dimension|width/,
  },
];

const temp = mkdtempSync(join(tmpdir(), "bai-media-neg-"));
let failed = 0;
try {
  const baseline = auditMediaFooterExport(OUT, CONTRACT);
  if (baseline.errors.length) {
    console.error("FAIL baseline: pristine export fails the audit");
    console.error(baseline.errors.slice(0, 5).join("\n"));
    process.exit(1);
  }
  console.log("ok   baseline: pristine export passes the audit");

  for (const c of cases) {
    const work = join(temp, c.id);
    cpSync(OUT, work, { recursive: true });
    c.mutate(work);
    const { errors } = auditMediaFooterExport(work, CONTRACT);
    if (!errors.some((e) => c.expect.test(e))) {
      console.error(`FAIL ${c.id}: expected ${c.expect}; got ${JSON.stringify(errors.slice(0, 3))}`);
      failed += 1;
    } else {
      console.log(`ok   ${c.id}: audit rejected (${errors.find((e) => c.expect.test(e))})`);
    }
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
if (failed) {
  console.error("\nmedia-footer negative FAILED");
  process.exit(1);
}
console.log(`media-footer negative tests passed (${cases.length} cases)`);
