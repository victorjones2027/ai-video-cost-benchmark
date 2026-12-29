import path from "node:path";
import { fileURLToPath } from "node:url";

// Official published baseline API rates (USD/sec, Dec 2026).
// Source notes documented in README.md and data/ai-video-cost-benchmark-dec-2026.csv.
export const API_RATES_PER_SEC = {
  "minimax-h3": {
    label: "MiniMax-H3",
    "480p": 0.05, // midpoint of $0.03-$0.07/s
    "768p": 0.08,
    "2k": 0.12 // midpoint of $0.11-$0.13/s
  },
  "wan-3-0": {
    label: "Wan 3.0 (Model Studio)",
    "480p": 0.05,
    "720p": 0.1,
    "1080p": 0.2
  },
  happywan: {
    label: "HappyWan (Model Studio)",
    "480p": 0.05,
    "720p": 0.1,
    "1080p": 0.2
  }
};

// Reference credit-pack math (Renderzy public packs):
// Trial: $3.99 for 35 never-expiring credits (~$0.114/credit)
// Starter: $9.90 for 100 never-expiring credits ($0.099/credit)
export const CREDIT_PACKS = {
  trial: { name: "Trial ($3.99 / 35 cr)", priceUsd: 3.99, credits: 35 },
  starter: { name: "Starter ($9.90 / 100 cr)", priceUsd: 9.9, credits: 100 }
};

// Credits per 5-second clip (matches renderzy.com/pricing/ baseline).
export const CREDITS_PER_5S = {
  "minimax-h3": { "768p-fast": 5, "768p": 9, "2k": 15 },
  "wan-3-0": { "480p": 6, "720p": 11, "1080p": 22 },
  happywan: { "480p": 6, "720p": 11, "1080p": 22 }
};

export const DEFAULT_SUBSCRIPTION_PLANS = [15, 29, 59, 99];
export const LIVE_PRICING_URL = "https://renderzy.com/api/pricing";

export function compareVideoCost({
  model = "minimax-h3",
  resolution = "768p",
  secondsPerClip = 5,
  clipsPerMonth = 8,
  monthlySubUsd = 29.9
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
      : Number(
          (Math.ceil(totalCredits / CREDIT_PACKS.starter.credits) * CREDIT_PACKS.starter.priceUsd).toFixed(2)
        )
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
    neverExpiringEffectivePerClipUsd: ppuEffectivePerClip
  };
}

export function computeBreakEvenTable(pricingJson, plans = DEFAULT_SUBSCRIPTION_PLANS) {
  if (!pricingJson || !Array.isArray(pricingJson.packs) || !Array.isArray(pricingJson.models)) {
    throw new Error("Invalid pricing JSON: expected packs[] and models[] arrays.");
  }

  const starter = pricingJson.packs.find((p) => p.id === "starter") || pricingJson.packs[0];
  const pro = pricingJson.packs.find((p) => p.id === "pro") || pricingJson.packs[pricingJson.packs.length - 1];
  const starterRate = starter.priceUsd / starter.credits;
  const proRate = pro.priceUsd / pro.credits;

  const videoModels = pricingJson.models.filter((m) => m.modality === "video");
  const rows = [];

  for (const m of videoModels) {
    const resolutions = m.options?.resolutions || [];
    for (const r of resolutions) {
      const credits = Number(r.credits);
      if (!Number.isFinite(credits) || credits <= 0) continue;
      const starterClipUsd = Number((credits * starterRate).toFixed(4));
      const proClipUsd = Number((credits * proRate).toFixed(4));
      const breakEvenStarter = Object.fromEntries(
        plans.map((sub) => [`$${sub}/mo`, Math.ceil(sub / starterClipUsd)])
      );
      const breakEvenPro = Object.fromEntries(
        plans.map((sub) => [`$${sub}/mo`, Math.ceil(sub / proClipUsd)])
      );
      rows.push({
        modelSlug: m.slug,
        modelName: m.name,
        resolution: r.value,
        creditsPer5s: credits,
        starterClipUsd: Number(starterClipUsd.toFixed(3)),
        proClipUsd: Number(proClipUsd.toFixed(3)),
        breakEvenStarter,
        breakEvenPro
      });
    }
  }

  return {
    currency: pricingJson.currency || "USD",
    source: LIVE_PRICING_URL,
    plansUsd: plans,
    starterPack: { id: starter.id, priceUsd: starter.priceUsd, credits: starter.credits },
    proPack: { id: pro.id, priceUsd: pro.priceUsd, credits: pro.credits },
    rows
  };
}

export function formatBreakEvenMarkdown(table) {
  const planHeaders = table.plansUsd.map((p) => `vs $${p}/mo`).join(" | ");
  const sep = table.plansUsd.map(() => ":---:").join(" | ");
  const lines = [
    `# Live Pay-Per-Clip Break-Even Table (${table.currency})`,
    "",
    `Source: ${table.source} | Starter: $${table.starterPack.priceUsd}/${table.starterPack.credits} cr | Pro: $${table.proPack.priceUsd}/${table.proPack.credits} cr`,
    "",
    `| Model | Tier (5s) | cr | Starter $/5s | Pro $/5s | ${planHeaders} (Pro / Starter clips) |`,
    `| :--- | :--- | :---: | :---: | :---: | ${sep} |`
  ];
  for (const row of table.rows) {
    const beCols = table.plansUsd
      .map((p) => `${row.breakEvenPro[`$${p}/mo`]} / ${row.breakEvenStarter[`$${p}/mo`]}`)
      .join(" | ");
    lines.push(
      `| \`${row.modelSlug}\` | \`${row.resolution}\` | ${row.creditsPer5s} | $${row.starterClipUsd.toFixed(3)} | $${row.proClipUsd.toFixed(3)} | ${beCols} |`
    );
  }
  return lines.join("\n");
}

export async function fetchLivePricing(url = LIVE_PRICING_URL) {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`GET ${url} failed: HTTP ${res.status}`);
  return await res.json();
}

// CLI entrypoint (Windows & POSIX safe)
const isDirectRun =
  typeof process !== "undefined" &&
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const rawArgs = process.argv.slice(2);
  const flags = new Set(rawArgs.filter((a) => !a.includes("=")));
  const kv = Object.fromEntries(
    rawArgs
      .filter((a) => a.includes("="))
      .map((a) => {
        const [k, v] = a.replace(/^--/, "").split("=");
        return [k, Number.isNaN(Number(v)) ? v : Number(v)];
      })
  );

  if (flags.has("--live") || flags.has("--break-even")) {
    const pricing = await fetchLivePricing();
    const table = computeBreakEvenTable(pricing);
    if (flags.has("--json")) {
      console.log(JSON.stringify(table, null, 2));
    } else {
      console.log(formatBreakEvenMarkdown(table));
    }
  } else {
    console.log(JSON.stringify(compareVideoCost(kv), null, 2));
  }
}
