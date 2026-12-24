// E2E smoke test for SafeSupp AI (run: node scripts/e2e-smoke.mjs <baseUrl>)
import { chromium } from "playwright-core";

const BASE = process.argv[2] || "http://localhost:3100";
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";

const results = [];
function ok(name, cond, extra = "") {
  results.push({ name, pass: !!cond, extra });
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  -> " + extra : ""}`);
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "zh-HK" });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console.error: " + m.text()); });

// 1) 首頁載入
await page.goto(BASE, { waitUntil: "networkidle" });
ok("首頁標題", (await page.title()).includes("SafeSupp AI"));
ok("免責聲明（頂部）", (await page.locator("aside[role=note]").count()) >= 1);
ok("免責文字", (await page.getByText("本工具僅供成分翻譯與紀錄參考").count()) >= 1);
ok("拍照 input capture", (await page.locator('input[type=file][capture="environment"]').count()) === 1);

// 2) 字體大小檢查（內文 >= 18px）
const fs = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
ok("body 字體 >= 18px", fs >= 18, `body=${fs}px`);

// 3) 示範 Vitamin D3
await page.locator('[data-testid="sample-vitamin-d3"]').click();
await page.waitForSelector('[data-testid="result-product-name"]');
ok("示範：產品名", (await page.locator('[data-testid="result-product-name"]').innerText()).includes("Vitamin D3"));
ok("示範：顯示模式 badge", (await page.getByText("示範模式 Mock").count()) >= 1);
ok("示範：摘要", (await page.locator('[data-testid="result-summary"]').innerText()).includes("維他命 D3"));
ok("示範：食法", (await page.locator('[data-testid="result-dosage"]').innerText()).includes("每日 1 粒"));

// 4) 加入清單
await page.locator('[data-testid="add-to-list"]').click();
await page.waitForSelector('[data-testid="list-item-vitamin-d3"]');
ok("加入清單：Vitamin D3", (await page.locator('[data-testid="list-item-vitamin-d3"]').count()) === 1);
ok("第一次加入：無重複警示", (await page.locator('[data-testid="overlap-alert"]').count()) === 0);

// 5) 示範 Multivitamin → 觸發 Vitamin D 重複（Calcium 只出現一次，正確唔報）
await page.locator('[data-testid="sample-multivitamin"]').click();
await page.waitForFunction(() => document.querySelector('[data-testid="result-product-name"]')?.textContent?.includes("Multivitamin"));
await page.locator('[data-testid="add-to-list"]').click();
await page.waitForSelector('[data-testid="overlap-alert"]');
const alertText = await page.locator('[data-testid="overlap-title"]').innerText();
ok("重複警示出現", alertText.includes("注意：偵測到重複成分"), alertText.slice(0, 80));

ok("重複成份包含 Vitamin D", /Vitamin D/i.test(await page.locator('[data-testid="overlap-alert"]').innerText()));

// 6) 陷阱：加 Omega-3 Fish Oil（含魚油 Omega-3、也是僅 EPA/DHA + Vitamin D3）
await page.locator('[data-testid="sample-omega3"]').click();
await page.waitForFunction(() => document.querySelector('[data-testid="result-product-name"]')?.textContent?.includes("Omega-3"));
await page.locator('[data-testid="add-to-list"]').click();
await page.waitForFunction(() => document.querySelectorAll('[data-testid^="list-item-"]').length === 3);
const alert2 = await page.locator('[data-testid="overlap-alert"]').innerText();
ok("第三件後仍有警示", alert2.includes("注意：偵測到重複成分"));
ok("三件保健品均列於警告", /Vitamin D3/.test(alert2) && /Multivitamin/.test(alert2) && /Omega-3/.test(alert2), alert2.slice(0, 120));

// 6b) 第 4 件 Calcium+D3 → 應該同時出現 Calcium 同 Vitamin D 兩個重複成分
await page.locator('[data-testid="sample-calcium-d3"]').click();
await page.waitForFunction(() => document.querySelector('[data-testid="result-product-name"]')?.textContent?.includes("Calcium"));
await page.locator('[data-testid="add-to-list"]').click();
await page.waitForFunction(() => document.querySelectorAll('[data-testid^="list-item-"]').length === 4);
const alert3 = await page.locator('[data-testid="overlap-alert"]').innerText();
ok("加入 Calcium+D3 後出現 Calcium 重複", /Calcium/i.test(alert3), alert3.split("\n").filter((l) => /Calcium|Vitamin D/.test(l)).slice(0, 4).join(" / "));
ok("同時仍顯示 Vitamin D 重複", /Vitamin D/.test(alert3));

// 7) localStorage 檢查 + 重載後仍在
const ls1 = await page.evaluate(() => JSON.parse(localStorage.getItem("safesupp-ai:my-list:v1") || "[]").length);
ok("localStorage 有 4 件", ls1 === 4, `count=${ls1}`);
await page.reload({ waitUntil: "networkidle" });
await page.waitForSelector('[data-testid="list-item-vitamin-d3"]');
ok("重載後清單仍在", (await page.locator('[data-testid^="list-item-"]').count()) === 4);
ok("重載後警示仍在", (await page.locator('[data-testid="overlap-alert"]').count()) === 1);

// 8) 語言切換 English
await page.getByRole("button", { name: "English" }).click();
await page.waitForFunction(() => document.body.innerText.includes("Duplicate ingredients detected"));
const enAlert = await page.locator('[data-testid="overlap-alert"]').innerText();
ok("English 警示", /Warning: Duplicate ingredients detected/.test(enAlert));
ok("English 免責", (await page.getByText("NOT medical advice").count()) >= 1);

// 9) 大字模式（語言已切去 English，按鈕文字係 "A⁺ Big text"）
await page.getByRole("button", { name: /Big text/ }).click();
await page.waitForFunction(() => document.getElementById("app-root")?.getAttribute("data-big") === "true");
const bigSize = await page.evaluate(() => parseFloat(getComputedStyle(document.getElementById("app-root")).fontSize));
ok("大字模式 > 20px", bigSize > 20, `#app-root font-size=${bigSize}px`);

// 10) 朗讀按鈕存在（實際語音 headless 可能無聲，只驗按鈕可撳）
await page.locator('[data-testid="sample-vitamin-d3"]').click();
await page.waitForFunction(() => document.querySelector('[data-testid="read-aloud"]'));
await page.locator('[data-testid="read-aloud"]').click();
await page.waitForTimeout(600);
const speakingOrNotice = await page.evaluate(() => {
  const b = document.querySelector('[data-testid="read-aloud"]');
  return { btn: b?.innerText || "", synth: typeof window.speechSynthesis !== "undefined" };
});
ok("朗讀按鈕可撳（有回饋）", speakingOrNotice.synth && /Stop|停/.test(speakingOrNotice.btn), speakingOrNotice.btn);

// 11) 截圖
await page.getByRole("button", { name: "中文" }).click();
await page.waitForTimeout(300);
await page.screenshot({ path: "e2e-desktop.png", fullPage: true });
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(300);
await page.screenshot({ path: "e2e-mobile.png", fullPage: true });

ok("無 JS runtime 錯誤", errors.length === 0, errors.slice(0, 3).join(" | "));

await browser.close();
const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
