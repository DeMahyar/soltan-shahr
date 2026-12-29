import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "سلطان شهر",
  description: "شبیه‌ساز زندگی و ثروت ایرانی؛ از خونهٔ کلنگی تا امپراتوری اقتصادی",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/a/icon-192.png", apple: "/a/icon-192.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#291e60",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <head>
        <link rel="preload" href="/a/launch.webp" as="image" fetchPriority="high" />
        <link rel="preload" href="/fonts/Vazirmatn.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
