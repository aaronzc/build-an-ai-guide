/**
 * Official-facts gate for Build an AI Guide.
 *
 * Payload truth: universe/place/group ids, 8 passes (7 for sale, Borealis PC
 * off sale), 7 community-reported codes with the listing printing none, zero
 * published badges.
 * Built pages: pass table, codes table, update timeline, home record strip.
 */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { parse } from "parse5";
import { readVisibleRegionTableRows } from "./media-footer-audit.mjs";

const json = (cwd, path) => JSON.parse(readFileSync(join(cwd, path), "utf8"));
const norm = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const fmt = (n) => new Intl.NumberFormat("en-US").format(n);
const attr = (n, name) =>
  (n?.attrs || []).find((a) => !a.prefix && !a.namespace && a.name === name)?.value;

function nodes(root, predicate) {
  const out = [];
  const walk = (n) => {
    if (predicate(n)) out.push(n);
    for (const c of n.childNodes || []) walk(c);
  };
  walk(root);
  return out;
}

function text(n) {
  if (attr(n, "hidden") !== undefined) return "";
  if (["script", "style", "noscript", "template", "#comment"].includes(n.nodeName)) return "";
  if (n.nodeName === "#text") return n.value || "";
  return (n.childNodes || []).map(text).join(" ");
}

function builtHtml(outDir, route) {
  const file = [join(outDir, `${route.slice(1)}.html`), join(outDir, route.slice(1), "index.html")].find(
    existsSync,
  );
  return file ? readFileSync(file, "utf8") : null;
}

function tableInRegion(html, regionId) {
  const doc = parse(html);
  const region = nodes(
    doc,
    (n) => n.nodeName === "section" && attr(n, "id") === regionId,
  )[0];
  if (!region) return null;
  return nodes(region, (n) => n.nodeName === "table")[0] || null;
}

function tableRows(table) {
  const rows = [];
  for (const tr of nodes(table, (n) => n.nodeName === "tr")) {
    let p = tr.parentNode;
    let thead = false;
    while (p) {
      if (p.nodeName === "thead") {
        thead = true;
        break;
      }
      if (p.nodeName === "table") break;
      p = p.parentNode;
    }
    if (thead) continue;
    const cells = nodes(tr, (n) => n.nodeName === "td" || n.nodeName === "th").map((n) =>
      norm(text(n)),
    );
    if (cells.length >= 2) rows.push(cells);
  }
  return rows;
}

export const PASS_NAMES = [
  "2x Compute",
  "2x Cash",
  "OP Pack",
  "Express Delivery",
  "VIP",
  "Starter Pack",
  "Third Contract Slot",
  "Borealis PC",
];

export const CODE_STRINGS = [
  "80KCCU",
  "DESERT",
  "SANDSTORM",
  "40KCCU",
  "20KCCU",
  "GARAGE",
  "OVERCLOCK",
];

export const CREATOR_NAME = "dog go brrrrr";
export const UNIVERSE_ID = "10776505075";
export const PLACE_ID = "125668991074299";
export const GROUP_ID = "462910444";

/** Payload truth the spec depends on. A drift here is a spec contradiction. */
export function auditPayloads(cwd = process.cwd()) {
  const errors = [];
  const gamesRaw = json(cwd, "src/data/games.json");
  const gameData = gamesRaw.data?.[0]?.game || gamesRaw.game || {};
  const badges = json(cwd, "src/data/badges.json").badges || [];
  const passes = json(cwd, "src/data/game-passes.json").passes || [];
  const codes = json(cwd, "src/data/codes.json");
  const facts = json(cwd, "src/data/community-facts.json");

  if (String(gameData.id) !== UNIVERSE_ID) errors.push(`games.json universe id ${gameData.id} != ${UNIVERSE_ID}`);
  if (String(gameData.rootPlaceId) !== PLACE_ID)
    errors.push(`games.json place id ${gameData.rootPlaceId} != ${PLACE_ID}`);
  if (String(gameData.creator?.id) !== GROUP_ID)
    errors.push(`games.json group id ${gameData.creator?.id} != ${GROUP_ID}`);
  if (gameData.creator?.name !== CREATOR_NAME)
    errors.push(`games.json creator ${gameData.creator?.name} != ${CREATOR_NAME}`);
  if (gameData.name !== "Build an AI") errors.push(`games.json name ${gameData.name} != Build an AI`);

  if (badges.length !== 0) errors.push(`expected zero published badges, found ${badges.length}`);

  if (passes.length !== 8) errors.push(`expected exactly 8 pass records, found ${passes.length}`);
  if (JSON.stringify(passes.map((p) => p.name)) !== JSON.stringify(PASS_NAMES))
    errors.push(`pass names [${passes.map((p) => p.name).join(", ")}] != [${PASS_NAMES.join(", ")}]`);
  for (const p of passes) {
    if (typeof p.isForSale !== "boolean") errors.push(`pass ${p.name} isForSale must be boolean`);
    if (p.isForSale && typeof p.price_robux !== "number")
      errors.push(`for-sale pass ${p.name} is missing a numeric price_robux`);
    if (!p.isForSale && p.price_robux !== null)
      errors.push(`not-for-sale pass ${p.name} must carry a null price_robux`);
    if (!p.created || !p.updated) errors.push(`pass ${p.name} must carry created and updated stamps`);
  }
  const onSale = passes.filter((p) => p.isForSale);
  if (onSale.length !== 7) errors.push(`expected 7 passes on sale, found ${onSale.length}`);
  const total = onSale.reduce((sum, p) => sum + p.price_robux, 0);
  if (total !== 1743) errors.push(`on-sale pass total ${total} != 1743`);
  const borealis = passes.find((p) => p.name === "Borealis PC");
  if (!borealis || borealis.isForSale) errors.push("Borealis PC must exist and be off sale");
  if (passes.some((p) => p.name === "Starter Pack" && !/^#+$/.test(p.displayDescription)))
    errors.push("Starter Pack description must stay the masked string it was read as");

  const rows = codes.codes || [];
  if (rows.length !== 7) errors.push(`expected 7 community-reported codes, found ${rows.length}`);
  if (JSON.stringify(rows.map((r) => r.string)) !== JSON.stringify(CODE_STRINGS))
    errors.push(`code strings [${rows.map((r) => r.string).join(", ")}] != [${CODE_STRINGS.join(", ")}]`);
  if (rows.some((r) => String(r.status).toLowerCase() !== "community"))
    errors.push("every code row must be labelled community");
  if (codes.official_listing?.listing_description_contains_code_strings !== false)
    errors.push("codes.json must record that the official listing prints no codes");
  if ((codes.counts?.community ?? -1) !== rows.length)
    errors.push(`codes.json counts.community ${codes.counts?.community} != ${rows.length}`);

  if (!Array.isArray(facts.youtube_videos) || facts.youtube_videos.length < 4)
    errors.push("community-facts.json must carry the dated video ledger");
  if (!Array.isArray(facts.locations) || facts.locations.length !== 4)
    errors.push("community-facts.json must carry the four listed locations");
  if (!Array.isArray(facts.named_parts) || facts.named_parts.length < 8)
    errors.push("community-facts.json must carry the named parts ledger");
  if (facts.youtube_videos.some((v) => !v.url?.startsWith("https://www.youtube.com/watch?v=")))
    errors.push("every video row must carry a youtube watch URL");

  return errors;
}

/** Pass table on /game-passes: each row's price and description bound to its name. */
export function auditPassTable(html, passes, labels = {}) {
  const errors = [];
  const table = tableInRegion(html, "table");
  if (!table) return ["pass table section missing"];
  const rows = tableRows(table);
  if (rows.length !== passes.length) {
    errors.push(`pass rows ${rows.length} != payload ${passes.length}`);
  }
  for (const p of passes) {
    const row = rows.find((cells) => cells[0] === p.name);
    if (!row) {
      errors.push(`missing pass row ${p.name}`);
      continue;
    }
    const priceCell = row[1] || "";
    if (p.isForSale) {
      const want = fmt(p.price_robux);
      if (!priceCell.includes(want))
        errors.push(`${p.name}: price cell "${priceCell}" does not show ${want}`);
    } else if (!/not on sale/i.test(priceCell)) {
      errors.push(`${p.name}: price cell "${priceCell}" contradicts isForSale false`);
    }
    if (p.isForSale && !/^#+$/.test(p.displayDescription)) {
      const effect = row[2] || "";
      if (!effect.includes(norm(p.displayDescription).slice(0, 40)))
        errors.push(`${p.name}: effect text does not carry the official description`);
    }
    if (p.isForSale && !/For sale/i.test(row[3] || ""))
      errors.push(`${p.name}: sale cell "${row[3]}" contradicts isForSale true`);
    if (!p.isForSale && !/Not on sale/i.test(row[3] || ""))
      errors.push(`${p.name}: sale cell "${row[3]}" contradicts isForSale false`);
  }
  return errors;
}

/** Codes table: every community code rendered once, each with its own reward. */
export function auditCodesTable(html, codes) {
  const errors = [];
  const table = tableInRegion(html, "codes-table");
  if (!table) return ["codes table section missing"];
  const rows = tableRows(table);
  if (rows.length !== codes.length) errors.push(`code rows ${rows.length} != payload ${codes.length}`);
  for (const c of codes) {
    const row = rows.find((cells) => (cells[0] || "").includes(c.string));
    if (!row) {
      errors.push(`missing code row ${c.string}`);
      continue;
    }
    if (!(row[1] || "").includes(c.reward.split(" ")[0]))
      errors.push(`${c.string}: reward cell "${row[1]}" does not carry ${c.reward}`);
    if (!/Community-reported/i.test(row[2] || ""))
      errors.push(`${c.string}: status cell is not Community-reported`);
  }
  return errors;
}

/** Update timeline rows: each record stamp in the payload appears with its label. */
export function auditTimelineTable(html, expectedLabels) {
  const errors = [];
  const table = tableInRegion(html, "timeline");
  if (!table) return ["timeline table section missing"];
  const rows = tableRows(table);
  const joined = rows.map((r) => r.join(" ")).join("\n");
  for (const label of expectedLabels) {
    if (!joined.includes(label)) errors.push(`timeline missing record "${label}"`);
  }
  if (rows.length < expectedLabels.length)
    errors.push(`timeline rows ${rows.length} < required ${expectedLabels.length}`);
  return errors;
}

export function auditHomeRecords(html, game) {
  const errors = [];
  const section = builtHtmlFromString(html, "numbers");
  if (!section) return ["home record section missing"];
  const table = nodes(section, (n) => n.nodeName === "table")[0];
  if (!table) return ["home record table missing"];
  const rows = tableRows(table);
  const joined = rows.map((r) => r.join(" ")).join("\n");
  for (const value of [fmt(game.playing), fmt(game.visits), fmt(game.favoritedCount)]) {
    if (!joined.includes(value)) errors.push(`home record table missing ${value}`);
  }
  return errors;
}

function builtHtmlFromString(html, regionId) {
  const doc = parse(html);
  return nodes(doc, (n) => n.nodeName === "section" && attr(n, "id") === regionId)[0] || null;
}

export function auditOfficialFactsExport(outDir, cwd = process.cwd()) {
  const errors = auditPayloads(cwd);
  const passes = json(cwd, "src/data/game-passes.json").passes;
  const codes = json(cwd, "src/data/codes.json").codes;
  const game = json(cwd, "src/data/games.json").game;

  const passPage = builtHtml(outDir, "/game-passes");
  if (passPage) for (const e of auditPassTable(passPage, passes)) errors.push(`/game-passes: ${e}`);
  else errors.push("/game-passes: built page missing");

  const codesPage = builtHtml(outDir, "/codes");
  if (codesPage) for (const e of auditCodesTable(codesPage, codes)) errors.push(`/codes: ${e}`);
  else errors.push("/codes: built page missing");

  const updatesPage = builtHtml(outDir, "/updates");
  if (updatesPage) {
    const labels = [
      "Game record created",
      "Game record last updated",
      "Third Contract Slot pass created",
      "Third Contract Slot pass record updated",
      "Borealis PC pass created",
    ];
    for (const e of auditTimelineTable(updatesPage, labels)) errors.push(`/updates: ${e}`);
  } else errors.push("/updates: built page missing");

  const home = builtHtml(outDir, "/");
  if (home) for (const e of auditHomeRecords(home, game)) errors.push(`/: ${e}`);
  else errors.push("/: built page missing");

  return { errors };
}
