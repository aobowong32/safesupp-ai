/** 在瀏覽器用 canvas 畫一張像真的保健品標籤圖（用於「測試 AI 連線」同示範 AI 辨識） */
export function makeLabelImage(labelText: string, heading = "DIETARY SUPPLEMENT"): string {
  const w = 1000;
  const h = 680;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // 紙張底色
  ctx.fillStyle = "#fffdf7";
  ctx.fillRect(0, 0, w, h);

  // 外框
  ctx.strokeStyle = "#1f2937";
  ctx.lineWidth = 8;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  // 標題
  ctx.fillStyle = "#0b1b2e";
  ctx.textAlign = "center";
  ctx.font = "900 52px Arial, Helvetica, sans-serif";
  ctx.fillText(heading, w / 2, 130);

  // 分隔線
  ctx.fillStyle = "#0b1b2e";
  ctx.fillRect(70, 165, w - 140, 6);

  // 副標題
  ctx.font = "700 34px Arial, Helvetica, sans-serif";
  ctx.fillText("SUPPLEMENT FACTS", w / 2, 225);

  // 標籤內文（自動換行）
  ctx.textAlign = "left";
  ctx.font = "700 36px Arial, Helvetica, sans-serif";
  ctx.fillStyle = "#111827";
  const words = labelText.split(/\s+/);
  const maxWidth = w - 170;
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  let y = 310;
  for (const l of lines.slice(0, 6)) {
    ctx.fillText(l, 85, y);
    y += 58;
  }

  // 底部小字
  ctx.font = "600 26px Arial, Helvetica, sans-serif";
  ctx.fillStyle = "#4b5563";
  ctx.textAlign = "center";
  ctx.fillText("Keep out of reach of children · Store in a cool dry place", w / 2, h - 75);

  return canvas.toDataURL("image/jpeg", 0.9);
}
