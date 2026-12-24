import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SafeSupp AI｜保健品英文標籤翻譯・防重複成分檢查・語音朗讀",
  description:
    "專為長者及照顧者而設：影相或上載保健品樽身標籤，AI 以特大字體、簡單中文及英文雙語講清楚係咩、點食、有咩要注意，自動檢查重複成分，並可一鍵語音朗讀。",
  applicationName: "SafeSupp AI",
  keywords: [
    "SafeSupp AI",
    "保健品",
    "標籤翻譯",
    "重複成分",
    "長者友善",
    "廣東話",
    "Text-to-Speech",
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#062443",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-Hant-HK">
      <body className="font-sans">{children}</body>
    </html>
  );
}
