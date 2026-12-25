import { readdirSync } from "node:fs";
import type { NextConfig } from "next";

// ONNX ships multiple platforms. Trace just the build host's CPU runtime.
const binaries = "./node_modules/onnxruntime-node/bin/napi-v6";
const host = `${binaries}/${process.platform}/${process.arch}/`;
const embeddingFiles = ["./models/exam/*", host + "*"];
const unusedBinaries = readdirSync(binaries, { recursive: true, encoding: "utf8" })
  .map((file) => binaries + "/" + file.replaceAll("\\", "/"))
  .filter((path) => /\.(dll|node|dylib|so(\.\d+)*)$/.test(path) &&
    (!path.startsWith(host) || path.includes("libonnxruntime_providers_")));
const config: NextConfig = {
  devIndicators: false,
  async headers() {
    return [
      {
        source: "/:path((?!api/|auth/|_next/).*)",
        headers: [
          // Keep the Google account chooser connected to the opener on Safari.
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin-allow-popups",
          },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
  serverExternalPackages: ["onnxruntime-node"],
  outputFileTracingIncludes: {
    // Next matches substrings. Exclude /api/exam/export.
    "/api/{exam,examples}!(/*)": embeddingFiles,
    "/api/account": ["./lib/server/words.json"],
    "/api/books": ["./lib/server/words.json"],
  },
  outputFileTracingExcludes: {
    "/api/*": unusedBinaries,
  },
};
export default config;
