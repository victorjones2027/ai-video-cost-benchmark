import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { compareVideoCost, computeBreakEvenTable } from "./calc.mjs";

const execFileAsync = promisify(execFile);

test("MiniMax-H3 768p 5s x 8 clips vs $29.90 subscription", () => {
  const r = compareVideoCost({
    model: "minimax-h3",
    resolution: "768p",
    secondsPerClip: 5,
    clipsPerMonth: 8,
    monthlySubUsd: 29.9
  });
  assert.equal(r.rawApiPerClipUsd, 0.4);
  assert.equal(r.rawApiTotalUsd, 3.2);
  assert.equal(r.subEffectivePerClipUsd, 3.74);
  assert.equal(r.totalCreditsNeeded, 72);
  assert.equal(r.neverExpiringPackTotalUsd, 9.9);
});

test("Wan 3.0 720p 5s x 10 clips baseline API cost", () => {
  const r = compareVideoCost({
    model: "wan-3-0",
    resolution: "720p",
    secondsPerClip: 5,
    clipsPerMonth: 10
  });
  assert.equal(r.rawApiPerClipUsd, 0.5);
  assert.equal(r.rawApiTotalUsd, 5.0);
  assert.equal(r.totalCreditsNeeded, 110);
});

test("HappyWan 480p 5s x 5 clips fits in $3.99 trial pack", () => {
  const r = compareVideoCost({
    model: "happywan",
    resolution: "480p",
    secondsPerClip: 5,
    clipsPerMonth: 5
  });
  assert.equal(r.totalCreditsNeeded, 30);
  assert.equal(r.neverExpiringPackTotalUsd, 3.99);
});

test("rejects unknown model or resolution", () => {
  assert.throws(() => compareVideoCost({ model: "unknown" }));
  assert.throws(() => compareVideoCost({ model: "minimax-h3", resolution: "720p" }));
});

test("computeBreakEvenTable calculates Math.ceil(sub / perClipUsd) accurately", () => {
  const fixture = {
    currency: "USD",
    packs: [
      { id: "starter", priceUsd: 9.9, credits: 100 },
      { id: "pro", priceUsd: 49.9, credits: 580 }
    ],
    models: [
      {
        slug: "minimax-h3",
        name: "MiniMax H3 Video",
        modality: "video",
        options: {
          resolutions: [{ value: "768P-lite", credits: 5 }]
        }
      }
    ]
  };
  const table = computeBreakEvenTable(fixture, [15, 29, 59, 99]);
  assert.equal(table.rows.length, 1);
  const row = table.rows[0];
  assert.equal(row.breakEvenStarter["$15/mo"], Math.ceil(15 / (5 * 0.099)));
  assert.equal(row.breakEvenPro["$29/mo"], Math.ceil(29 / (5 * (49.9 / 580))));
  assert.equal(row.breakEvenPro["$99/mo"], Math.ceil(99 / (5 * (49.9 / 580))));
});

test("CLI --live --break-even --json pulls real Renderzy pricing and 3 video models", async () => {
  const { stdout } = await execFileAsync(process.execPath, [
    "calc.mjs",
    "--live",
    "--break-even",
    "--json"
  ]);
  const data = JSON.parse(stdout);
  assert.equal(data.currency, "USD");
  const slugs = new Set(data.rows.map((r) => r.modelSlug));
  assert.ok(slugs.has("minimax-h3"));
  assert.ok(slugs.has("happywan"));
  assert.ok(slugs.has("wan-3-0"));
  assert.deepEqual(data.plansUsd, [15, 29, 59, 99]);
});

test("competitor-entry-thresholds-dec-2026.csv contains 10 verified providers including Renderzy and fal.ai", async () => {
  const fs = await import("node:fs/promises");
  const csv = await fs.readFile(new URL("./data/competitor-entry-thresholds-dec-2026.csv", import.meta.url), "utf8");
  const lines = csv.trim().split(/\r?\n/);
  assert.equal(lines.length, 11);
  assert.ok(lines.some((l) => l.startsWith("Renderzy,one_time_credits,3.99,")));
  assert.ok(lines.some((l) => l.startsWith("fal.ai,prepaid_api_per_sec,10.00,")));
  assert.ok(lines.some((l) => l.startsWith("kie.ai,prepaid_api_credits,5.00,")));
});
