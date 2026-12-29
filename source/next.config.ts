import type { NextConfig } from "next";

// STATIC_EXPORT=1 produces out/ for static preview and the APK: API routes (*.server.ts) are left out.
const isStatic = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  devIndicators: false,
  pageExtensions: isStatic ? ["tsx", "ts"] : ["server.ts", "tsx", "ts"],
  env: { NEXT_PUBLIC_STATIC: isStatic ? "1" : "0" },
  ...(isStatic ? { output: "export" as const } : {}),
};

export default nextConfig;
