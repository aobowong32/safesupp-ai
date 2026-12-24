# SafeSupp AI 🧭

**Label photo in → large, plain-language key points + deterministic duplicate-ingredient alerts + Cantonese/English read-aloud for seniors and caregivers.**

Live app: **https://safesupp-ai.vercel.app** (no login required; built-in **Try a sample** buttons for instant testing)

Built during **GenHacks 2026** (hackathon window: Nov 1 – Dec 26, 2026; SafeSupp AI development started Dec 23, 2026) for the **Healthcare & Environmental** track.

![SafeSupp AI large-print result](safesupp-screenshot-1.png)
![SafeSupp AI duplicate-ingredient warning](safesupp-screenshot-2.png)

---

## The specific problem (why this matters)

Many older adults take multiple supplement bottles, while English labels use tiny print and chemical ingredient names (e.g., *cholecalciferol* = Vitamin D3).

- According to **CDC/NCHS Data Brief No. 399 (Feb 2021)**, **74.3% of adults aged 60+** reported using a dietary supplement in the past 30 days (80.2% among women aged 60+).  
  Source: https://www.cdc.gov/nchs/products/databriefs/db399.htm
- According to the **NIH Office of Dietary Supplements (Vitamin D Fact Sheet for Consumers)**, excessive vitamin D levels are **almost always caused by excessive dietary supplement intake** and can lead to nausea, confusion, kidney stones, and kidney failure. The adult Tolerable Upper Intake Level is **100 mcg (4,000 IU) per day from all sources**. NIH also notes vitamin D can interact with medicines such as thiazide diuretics and statins.  
  Source: https://ods.od.nih.gov/factsheets/VitaminD-Consumer/

SafeSupp AI reduces that risk at the exact moment of confusion: when a senior holds two bottles and wonders *"Can I take both?"*

---

## What it does

1. **Take/upload a label photo** (mobile camera via `capture="environment"`, drag-and-drop on desktop, or one-click **Try a sample**).
2. **Azure OpenAI (`gpt-4o`) Vision** reads the label image under label-only instructions and returns **strict JSON** with five normalized fields:
   `product_name`, `plain_summary`, `dosage`, `key_ingredients`, `precautions`.
3. **Large, high-contrast key points** (≥18–20px body text, deep navy / white palette, extra large-text mode toggle) show what it is, how to take it, ingredients, and precautions — in English or Traditional Chinese.
4. **One-tap local save** to **My List** (`localStorage` only — no account, no cloud database).
5. **Deterministic cross-check (no extra LLM call):** `normalizeIngredient()` and `findOverlaps()` in `lib/overlap.ts` canonicalize aliases and strip doses/parentheticals — e.g. *Vitamin D3 / cholecalciferol / ergocalciferol → `vitamin d`*, *Calcium Carbonate → `calcium`*, *Fish Oil → `omega-3`*. When the same canonical key appears in **2+ different bottles**, a **red Overlap Warning** names the shared ingredient and both products.
6. **Accessibility & follow-up:** one-click **Read Aloud** (Cantonese `zh-HK` or English via browser Web Speech API) and **Ask AI** for label/list context questions.
7. **Safety boundaries:** visible medical disclaimers at top and bottom — *for reference only, NOT medical advice; consult a doctor or pharmacist*. Mock fallback keeps the demo working even if network/AI requests fail.

> Judges can download sample label photos from [`demo-assets/`](demo-assets/) and upload them directly to test real AI recognition.

---

## Data pipeline (not just a picture sent to a chatbot)

```
Label photo (camera / upload / sample)
        │
        ▼
Azure OpenAI gpt-4o Vision  ──►  Validated 5-field JSON  (app/api/analyze/route.ts, lib/types.ts)
        │                                      │
        │ (Ask AI follow-ups only)              ▼
        ▼                              lib/overlap.ts
Ask AI endpoint               normalizeIngredient() → canonical key
(app/api/ask/route.ts)        findOverlaps() → keys present in ≥2 distinct product IDs
                                               │
                                               ▼
                                    Red Overlap Alert UI + Web Speech TTS
```

**Why hybrid AI + deterministic rules?** LLMs are good at messy real-world label OCR and plain-language translation, but probabilistic at set intersection. Once `key_ingredients` are extracted into structured JSON, duplicate detection is **deterministic TypeScript logic** — reproducible, instant, free of extra token cost, and explainable by product name.

---

## Tech stack & AI-tool disclosure

- **Framework & UI:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- **AI in the product:** Azure OpenAI `gpt-4o` (Vision label extraction + Ask AI), browser Web Speech API (`window.speechSynthesis`)
- **Deployment:** Vercel
- **AI coding assistance used:** This project was built by a student developer with AI coding assistance (WorkBuddy AI) for scaffolding, code generation, debugging, UI iteration, and E2E recording scripts. All architecture decisions, prompts, rule logic, testing, and final integration were reviewed and directed by the author. Project started during the GenHacks 2026 submission window (first git commit: Dec 24, 2026 HKT).

---

## Run locally

```bash
npm install
npm run dev
```

Create `.env.local` (never commit real keys):

```bash
# Server-side Azure OpenAI (recommended for deployment)
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com
AZURE_OPENAI_API_KEY=your-key
AZURE_OPENAI_DEPLOYMENT=gpt-4o
AZURE_OPENAI_API_VERSION=2024-10-21
```

Or use the in-app **API Key settings** to connect OpenRouter / Azure OpenAI / Gemini from the browser (`localStorage` only). Without keys, Sample mode runs with a clearly labelled mock fallback.
