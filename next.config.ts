import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  outputFileTracingIncludes: {
    "/api/account": ["./lib/server/words.json"],
    "/api/books": ["./lib/server/words.json"],
  },
};
export default config;
