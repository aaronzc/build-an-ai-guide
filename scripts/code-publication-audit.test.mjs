// Unit proof for the codes gate: payload truth, page binding, tier labels.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import { test } from "node:test";
import { auditBuiltCodesPage, auditCodesPayload, loadCodes } from "./code-publication-audit.mjs";

const cwd = process.cwd();
const payload = loadCodes(cwd);

test("codes payload passes: seven community rows, no listing codes", () => {
  const { errors } = auditCodesPayload(payload);
  assert.deepEqual(errors, []);
});

test("a community row labelled official is rejected", () => {
  const bad = JSON.parse(JSON.stringify(payload));
  bad.codes[0].status = "official";
  const { errors } = auditCodesPayload(bad);
  assert.match(errors.join(";"), /official row but the listing record prints no code strings/);
});

test("a missing reward note on a community row is rejected", () => {
  const bad = JSON.parse(JSON.stringify(payload));
  delete bad.codes[0].reward_note;
  const { errors } = auditCodesPayload(bad);
  assert.match(errors.join(";"), /needs a verify-in-game line or reward note/);
});

test("built /codes page passes when out/ exists", () => {
  try {
    const html = readFileSync(join(cwd, "out", "codes.html"), "utf8");
    const { errors } = auditBuiltCodesPage(html, payload);
    assert.deepEqual(errors, []);
  } catch (err) {
    if (err.code === "ENOENT") {
      console.log("ok - built page check skipped (no out/ yet)");
      return;
    }
    throw err;
  }
});
