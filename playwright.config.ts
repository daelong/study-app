import { defineConfig } from "@playwright/test";

function app(port: number, googleClientId = "") {
  const origin = `http://127.0.0.1:${port}`;
  return {
    env: {
      SUPABASE_URL: "http://127.0.0.1:3169",
      SUPABASE_PUBLISHABLE_KEY: "sb_publishable_e2e",
      APP_ORIGIN: origin,
      GOOGLE_CLIENT_ID: googleClientId,
      OLLAMA_API_KEY: "",
    },
    command: `npm run start -- -H 127.0.0.1 -p ${port}`,
    url: origin,
    reuseExistingServer: false,
  };
}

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
    app(3168),
    app(3167, "voca-test.apps.googleusercontent.com"),
  ],
});
