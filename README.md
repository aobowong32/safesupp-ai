# SafeSupp AI 🧭

專為長者及照顧者設計的「保健品英文標籤翻譯、防重複成分檢查與語音朗讀助手」。
影／上載保健品樽身標籤，AI 會以特大字體、高對比度介面，用簡單易懂的中文（繁體中文／廣東話口語風格）及英文雙語切換列出重點，並自動檢查「我的保健品清單」中是否有重複成分（例如兩樽都含有 Vitamin D 或魚油），最後支援一鍵語音朗讀。

本專案用 **Next.js 16 (App Router) + Tailwind CSS 4 + TypeScript** 建立，參加 **GenHacks、AI for Humanity 及 ForgeHacks December 2026** 三場 Devpost 線上 Hackathon。

---

## 功能概覽

| 功能 | 說明 |
|------|------|
| 📷 影相 / 上載標籤 | 手機相機（`capture="environment"`）或相簿上載，電腦支援拖放 |
| 🧪 Try Sample Demo | 內置 4 款常見英文保健品範例，方便評審手邊冇實物時一鍵試玩 |
| 🤖 AI 標籤分析 API | `/api/analyze` 支援 **Gemini** 或 **OpenRouter** 進行真實圖片辨識 |
| 🛡️ Mock fallback | 無 API Key 或 AI 服務故障時，自動平滑切換至像真的 Mock Simulation，Demo 永不當機 |
| 📋 我的保健品清單 | 用瀏覽器 `localStorage` 儲存，毋須登入或後端資料庫 |
| ⚠️ 防重複成分警示 | 自動比對清單內所有保健品的成分，紅色/橙色警告橫額提示潛在重複攝取 |
| 🔊 一鍵語音朗讀 | 使用瀏覽器內建 `window.speechSynthesis`，廣東話（zh-HK）或英文朗讀重點 |
| 🅰️ 長者友善 UI | 高對比深海藍／純白、琥珀黃／翠綠按鈕、內文 ≥ 18–20px、按鈕面積夠大、Responsive |
| ⚠️ 醫療免責聲明 | 頁面頂部與底部均清楚標示：本工具僅供成分翻譯與紀錄參考，非醫療建議 |

---

## 目錄結構

```
.
├── app/
│   ├── api/analyze/route.ts   # AI 分析 API（Gemini / OpenRouter / Mock fallback）
│   ├── globals.css            # Tailwind 入口 + 高對比主題
│   ├── layout.tsx             # 根佈局
│   ├── page.tsx               # 單頁應用主頁面
│   └── icon.svg               # 網站 favicon
├── components/
│   ├── Disclaimer.tsx         # 醫療免責聲明
│   ├── Header.tsx             # 頂部導覽（語言切換、大字模式）
│   ├── UploadZone.tsx         # 影相 / 上載 / 試用範例
│   ├── ResultCard.tsx         # AI 分析結果卡（含朗讀、加入清單）
│   ├── OverlapAlert.tsx       # 重複成分紅色警示橫額
│   └── MyList.tsx             # 我的保健品清單
├── lib/
│   ├── types.ts               # TypeScript 型別
│   ├── overlap.ts             # 成分正規化與重複檢查
│   ├── samples.ts             # 4 款內置範例保健品
│   ├── useMyList.ts           # localStorage 清單 hook
│   └── useReadAloud.ts        # TTS 朗讀 hook
├── scripts/e2e-smoke.mjs      # 瀏覽器 E2E 煙霧測試（可選）
├── package.json
├── next.config.ts
├── postcss.config.mjs
├── tsconfig.json
├── .env.example
└── README.md（本檔）
```

---

## 本地啟動

### 1. 安裝相依套件

```bash
npm install
```

### 2. 啟用真實 AI 辨識（三選一）

**方法 A：網頁介面即時設定（最簡單，唔使改檔案）**

1. 打開 `http://localhost:3000`
2. 撳 **「設定 API Key」**
3. 選 **OpenRouter**（推薦）、**Azure OpenAI**（可用 Azure 額度）或 Google Gemini
4. 貼上 API Key／Endpoint／Deployment → 撳 **「儲存並測試連線」**
5. 見到 ✅「已連線」即代表真實圖片辨識已啟用

> Key 只儲存在你部機嘅瀏覽器 `localStorage`，唔會寫入程式碼或 GitHub。正式上線建議用環境變數（方法 B）。

**方法 B：環境變數（正式部署用）**

複製 `.env.example` 為 `.env.local`，填入至少一個供應商設定：

```bash
cp .env.example .env.local
```

編輯 `.env.local`：

```bash
# 三選一即可，全部不填＝使用 Mock Simulation 示範模式

# 選項 A：OpenRouter（香港可用，最簡單）
OPENROUTER_API_KEY=你的 OpenRouter API Key
OPENROUTER_MODEL=google/gemini-2.5-flash

# 選項 B：Azure OpenAI（可用 Azure 送的額度）
AZURE_OPENAI_API_KEY=你的 Azure OpenAI Key
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com
AZURE_OPENAI_DEPLOYMENT=gpt-4o-mini
AZURE_OPENAI_API_VERSION=2024-10-21

# 選項 C：Google Gemini（香港 IP 不一定支援）
GEMINI_API_KEY=你的 Gemini API Key
GEMINI_MODEL=gemini-2.5-flash
```

> 安全提示：不要將 `.env.local` 上載到 GitHub。專案 `.gitignore` 已排除所有 `.env*` 檔案。

### 3. 啟動開發伺服器

```bash
npm run dev
```

開啟瀏覽器：

```
http://localhost:3000
```

---

## 生產建置與測試

```bash
# 建立生產版本
npm run build

# 啟動生產伺服器
npm run start
```

### 瀏覽器 E2E 測試（可選）

需先安裝 `playwright-core` 並確保系統有 Google Chrome：

```bash
npm install -D playwright-core
node scripts/e2e-smoke.mjs http://localhost:3000
```

預設測試流程：首頁載入 → 範例分析 → 加入清單 → 重複成分警示 → 語言切換 → 大字模式 → 朗讀按鈕 → localStorage 持久化。

---

## 部署到 Vercel

### 方法一：Vercel CLI（推薦）

```bash
# 1. 安裝 Vercel CLI
npm install -g vercel

# 2. 登入
vercel login

# 3. 在專案根目錄執行
vercel --prod
```

部署時 Vercel 會自動偵測 Next.js。建立後，到 Vercel Dashboard → Project Settings → Environment Variables，新增：

| 變數名 | 值 |
|--------|-----|
| `OPENROUTER_API_KEY` | 你的 OpenRouter API Key |
| `OPENROUTER_MODEL` | `google/gemini-2.5-flash`（可選） |

或（如果用 Azure OpenAI）：

| 變數名 | 值 |
|--------|-----|
| `AZURE_OPENAI_API_KEY` | 你的 Azure OpenAI Key |
| `AZURE_OPENAI_ENDPOINT` | `https://your-resource.openai.azure.com` |
| `AZURE_OPENAI_DEPLOYMENT` | 你的 deployment 名稱（例如 `gpt-4o-mini`） |
| `AZURE_OPENAI_API_VERSION` | `2024-10-21`（可選） |

或（如果用 Gemini）：

| 變數名 | 值 |
|--------|-----|
| `GEMINI_API_KEY` | 你的 Gemini API Key |
| `GEMINI_MODEL` | `gemini-2.5-flash`（可選） |

> 注意：香港 IP 使用 Google AI Studio / Gemini API 可能會被限制；建議優先用 OpenRouter 或 Azure OpenAI。

### 方法二：GitHub 連結 Vercel

1. 將專案 push 到 GitHub：`git push -u origin main`
2. 到 [vercel.com](https://vercel.com/new) → Import Git Repository
3. 選擇本專案 → Deploy
4. 部署後到 Dashboard 設定 Environment Variables（同上）
5. 每次 push 到 `main` 會自動重新部署

---

## 核心 API 格式

`POST /api/analyze`

Request body：

```json
{
  "imageDataUrl": "data:image/jpeg;base64,/9j/4AAQ...",
  "lang": "zh"
}
```

或試用範例：

```json
{
  "sampleId": "vitamin-d3",
  "lang": "en"
}
```

Response：

```json
{
  "ok": true,
  "source": "mock",
  "model": "mock-simulation",
  "data": {
    "product_name": "Vitamin D3 1000 IU 軟膠囊",
    "plain_summary": "呢樽係維他命 D3，主要幫身體吸收鈣質...",
    "dosage": "每日 1 粒軟膠囊，隨餐（飯後）食...",
    "key_ingredients": ["Vitamin D3", "Cholecalciferol", "MCT Oil"],
    "precautions": [
      "唔好同其他含維他命 D 嘅補充品一齊大量食...",
      "如果有腎病、高血鈣或正在服食抗凝血藥..."
    ]
  }
}
```

---

## 長者友善設計重點

- **高對比**：深海藍（#062443）+ 純白背景 + 琥珀黃（#ffc21a）按鈕 + 翠綠（#0f9d6b）強調按鈕。
- **特大字體**：`html { font-size: 18px; }`，內文從 20px 起跳，標題達 2.2rem，並可開啟「A+ 大字模式」。
- **大按鈕**：所有主要按鈕最小高度 72px，觸控目標充足。
- **清楚聚焦**：鍵盤焦點有 4px 琥珀黃外框，導航無阻。
- **語音輔助**：結果卡支援一鍵朗讀，語速放慢（rate 0.86），廣東話優先。
- **減少動畫**：尊重 `prefers-reduced-motion` 設定。

---

## 注意事項

- 本工具只翻譯同整理保健品標籤資訊，**不能取代醫生或藥劑師建議**。
- 重複成分警示基於成分名稱正規化，可能會遺漏少見別名；請務必帶清單向專業醫護人員確認。
- API Key 屬於敏感資料，請只放在環境變數或 Vercel Dashboard，切勿寫入前端程式碼。

---

## 授權

MIT License — 可自由修改、演示與學習使用。
