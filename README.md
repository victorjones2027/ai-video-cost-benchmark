# AI Video Cost Benchmark (v1.1.0): MiniMax-H3 vs. Wan 3.0 vs. HappyWan

Zero-dependency Node.js 18+ estimator comparing **official per-second API rates**, **expiring monthly subscriptions (`$15/$29/$59/$99/mo`)**, and **never-expiring pay-per-use credit packs** -- including a live `--live --break-even` CLI mode pulling directly from `https://renderzy.com/api/pricing`.

Live pay-per-use studio (disclosure: built by the repo author): **[Renderzy](https://renderzy.com/)** | **[Pricing Table](https://renderzy.com/pricing/)** | **[API Docs](https://renderzy.com/docs/)**

---

## 1. Quick Start

```bash
# Run unit tests + live break-even integration check
node --test test.mjs

# Live break-even Markdown table (reads https://renderzy.com/api/pricing)
node calc.mjs --live --break-even

# Live break-even JSON output
node calc.mjs --live --break-even --json

# Offline single-scenario comparison
node calc.mjs --model=minimax-h3 --resolution=768p --secondsPerClip=5 --clipsPerMonth=8 --monthlySubUsd=29.9
node calc.mjs --model=wan-3-0 --resolution=720p --secondsPerClip=5 --clipsPerMonth=10
node calc.mjs --model=happywan --resolution=480p --secondsPerClip=5 --clipsPerMonth=5
```

---

## 2. Official Per-Second API Baseline (Dec 2026)

Raw benchmark dataset: [`data/ai-video-cost-benchmark-dec-2026.csv`](data/ai-video-cost-benchmark-dec-2026.csv)

![MiniMax H3 Break-Even Threshold (5s 768P-lite Clips/Month)](assets/chart-breakeven-2027.png)

![MiniMax H3 vs HappyWan vs Wan 3.0 (Pro & Starter Rates)](assets/chart-per-second-cost-2027.png)

| Model | 480P (USD/s) | 720P / 768P (USD/s) | 1080P / 2K (USD/s) | 5s Clip (720P/768P) |
| :--- | :---: | :---: | :---: | :---: |
| **[MiniMax-H3](https://renderzy.com/minimax-h3/)** | `~$0.03-$0.07/s` | `~$0.08/s` | `~$0.11-$0.13/s` (2K) | **`~$0.40`** |
| **[Wan 3.0](https://renderzy.com/wan-3-0/)** (Model Studio) | `$0.05/s` | `$0.10/s` | `$0.20/s` (1080P) | **`$0.50`** |
| **[HappyWan](https://renderzy.com/happywan/)** (Model Studio) | `$0.05/s` | `$0.10/s` | `$0.20/s` (1080P) | **`$0.50`** |

*(Additional reference images beyond free tiers, reference videos, or context IR add incremental usage depending on provider.)*

### Real-World Access & Hardware Friction
- **Local MiniMax-H3 on 12-16 GB VRAM (ComfyUI):** Switching sequentially between Qwen3-VL-32B (~15 GB) and H3 DiT (~20 GB+ pruned INT8; BF16 >100 GB) triggers handover OOM spikes. Inserting KJNodes `VRAM_Debug` (`empty_cache=True`, `gc_collect=True`) between `Basic Guider` and `Sampler` mitigates crashes, and lowering activation chunk rows (`4096 -> 2048/1024`) helps long clips -- but un-distilled 20-step `cfg=3.5` renders on RTX 5070 12 GB can still exceed **20 minutes** (~1,300 s) for a single 5s clip.
- **Third-party web portals & regional blocks:** Some top-ranking Wan 3.0 frontends (e.g. `wan3.video`) return **`HTTP 451`** to US IPs, while many wrappers require `$19.90-$129.90/mo` recurring subscriptions that wipe unused credits every billing reset.

---

## 3. Open Data & Tool Ecosystem

| Asset | Link |
| :--- | :--- |
| **Zenodo Permanent DOI (MIT Dataset)** | [10.5281/zenodo.25738026](https://zenodo.org/records/25738026) |
| **Kaggle Dataset** | [ai-video-and-image-api-cost-benchmark-dec-2026](https://www.kaggle.com/datasets/victorjones2027/ai-video-and-image-api-cost-benchmark-dec-2026) |
| **Hugging Face Dataset** | [ai-video-api-cost-benchmark-2026](https://huggingface.co/datasets/victorjones2027/ai-video-api-cost-benchmark-2026) |
| **GitBook API Docs** | [renderzy.gitbook.io/renderzy-docs](https://renderzy.gitbook.io/renderzy-docs) |
| **REST API Examples (`v1.2.0`, Python/Node/TS/n8n)** | [victorjones2027/renderzy-api-examples](https://github.com/victorjones2027/renderzy-api-examples) |
| **Zero-Dep MCP Server (`v1.0.0`)** | [victorjones2027/renderzy-mcp-server](https://github.com/victorjones2027/renderzy-mcp-server) |
| **Live Renderzy Pricing & REST API** | [renderzy.com/pricing/](https://renderzy.com/pricing/) \| [renderzy.com/docs/](https://renderzy.com/docs/) \| [`GET /api/pricing`](https://renderzy.com/api/pricing) |

---

## 4. Pay-Per-Use Reference (No Subscription Trap)

- **2 free image credits** on sign-up (Qwen Image 2.1/3.0, Seedream 5.5 transparent PNG, MiniMax-H3-Image)
- **`$3.99` one-time trial pack** = **35 never-expiring credits** (~7 MiniMax-H3 Fast 5s clips)
- **Starter `$9.90` / 100 never-expiring credits** (`$0.099/cr`), Pro `$49.90` / 580 cr (`$0.086/cr`), automatic refund on failed upstream jobs
- Affiliate program (**25% lifetime** via Creem): [renderzy.com/affiliates](https://renderzy.com/affiliates/)

---

## License

MIT
