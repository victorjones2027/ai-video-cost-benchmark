import test from "node:test";
import assert from "node:assert/strict";
import { compareVideoCost } from "./calc.mjs";

test("MiniMax-H3 768p 5s x 8 clips vs $29.90 subscription", () => {
  const r = compareVideoCost({
    model: "minimax-h3",
    resolution: "768p",
    secondsPerClip: 5,
    clipsPerMonth: 8,
    monthlySubUsd: 29.9,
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
    clipsPerMonth: 10,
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
    clipsPerMonth: 5,
  });
  assert.equal(r.totalCreditsNeeded, 30);
  assert.equal(r.neverExpiringPackTotalUsd, 3.99);
});

test("rejects unknown model or resolution", () => {
  assert.throws(() => compareVideoCost({ model: "unknown" }));
  assert.throws(() => compareVideoCost({ model: "minimax-h3", resolution: "720p" }));
});
