// Official published baseline API rates (USD/sec, Dec 2026).
// Source notes documented in README.md.
export const API_RATES_PER_SEC = {
  "minimax-h3": {
    label: "MiniMax-H3",
    "480p": 0.05, // midpoint of $0.03-$0.07/s
    "768p": 0.08,
    "2k": 0.12, // midpoint of $0.11-$0.13/s
  },
  "wan-3-0": {
    label: "Wan 3.0 (Model Studio)",
    "480p": 0.05,
    "720p": 0.10,
    "1080p": 0.20,
  },
  happywan: {
    label: "HappyWan (Model Studio)",
    "480p": 0.05,
    "720p": 0.10,
    "1080p": 0.20,
  },
};

// Reference credit-pack math (Renderzy Dec 2026 public packs):
// Trial: $3.99 for 35 never-expiring credits (~$0.114/credit)
// Starter: $9.90 for 100 never-expiring credits ($0.099/credit)
export const CREDIT_PACKS = {
  trial: { name: "Trial ($3.99 / 35 cr)", priceUsd: 3.99, credits: 35 },
  starter: { name: "Starter ($9.90 / 100 cr)", priceUsd: 9.90, credits: 100 },
};

// Credits per 5-second clip (matches renderzy.com/pricing/ baseline).
export const CREDITS_PER_5S = {
  "minimax-h3": { "768p-fast": 5, "768p": 9, "2k": 15 },
  "wan-3-0": { "480p": 6, "720p": 11, "1080p": 22 },
  happywan: { "480p": 6, "720p": 11, "1080p": 22 },
};

export function compareVideoCost({
  model = "minimax-h3",
  resolution = "768p",
  secondsPerClip = 5,
  clipsPerMonth = 8,
  monthlySubUsd = 29.9,
} = {}) {
  const modelRates = API_RATES_PER_SEC[model];
  if (!modelRates) throw new Error(`Unknown model: ${model}`);
  const ratePerSec = modelRates[resolution];
  if (typeof ratePerSec !== "number") {
    throw new Error(`Unsupported resolution "${resolution}" for ${model}`);
  }
  if (secondsPerClip <= 0 || clipsPerMonth <= 0) {
    throw new Error("secondsPerClip and clipsPerMonth must be positive numbers");
  }

  const rawApiPerClip = Number((ratePerSec * secondsPerClip).toFixed(4));
  const rawApiTotal = Number((rawApiPerClip * clipsPerMonth).toFixed(2));
  const subEffectivePerClip = Number((monthlySubUsd / clipsPerMonth).toFixed(2));
  const subWasteUsd = Number(Math.max(0, monthlySubUsd - rawApiTotal).toFixed(2));

  const crTable = CREDITS_PER_5S[model] || {};
  const crPer5s = crTable[resolution] ?? null;
  const totalCredits = crPer5s ? Math.ceil((secondsPerClip / 5) * crPer5s) * clipsPerMonth : null;

  const packCost = totalCredits
    ? totalCredits <= CREDIT_PACKS.trial.credits
      ? CREDIT_PACKS.trial.priceUsd
      : Number((Math.ceil(totalCredits / CREDIT_PACKS.starter.credits) * CREDIT_PACKS.starter.priceUsd).toFixed(2))
    : null;

  const ppuEffectivePerClip =
    packCost !== null ? Number((packCost / clipsPerMonth).toFixed(2)) : null;

  return {
    model,
    resolution,
    secondsPerClip,
    clipsPerMonth,
    rawApiPerClipUsd: rawApiPerClip,
    rawApiTotalUsd: rawApiTotal,
    monthlySubUsd,
    subEffectivePerClipUsd: subEffectivePerClip,
    subUnusedVsApiUsd: subWasteUsd,
    totalCreditsNeeded: totalCredits,
    neverExpiringPackTotalUsd: packCost,
    neverExpiringEffectivePerClipUsd: ppuEffectivePerClip,
  };
}

// CLI entrypoint
if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}`) {
  const args = Object.fromEntries(
    process.argv.slice(2).map((a) => {
      const [k, v] = a.replace(/^--/, "").split("=");
      return [k, Number.isNaN(Number(v)) ? v : Number(v)];
    })
  );
  console.log(JSON.stringify(compareVideoCost(args), null, 2));
}
