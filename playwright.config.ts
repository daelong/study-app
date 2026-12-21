import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60000,
  expect: { timeout: 8000 },
  workers: 2,
  use: {
    baseURL: "http://127.0.0.1:3168",
    colorScheme: "light",
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
  webServer: [
    {
      command: "node tests/auth-stub.mjs",
      url: "http://127.0.0.1:3169",
      reuseExistingServer: false,
    },
    {
      env: {
        SUPABASE_URL: "http://127.0.0.1:3169",
        SUPABASE_PUBLISHABLE_KEY: "sb_publishable_e2e",
        APP_ORIGIN: "http://127.0.0.1:3168",
        OLLAMA_API_KEY: "",
      },
      command: "npm run start -- -H 127.0.0.1 -p 3168",
      url: "http://127.0.0.1:3168",
      reuseExistingServer: false,
    },
  ],
});
