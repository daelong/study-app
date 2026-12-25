import { expect, test } from "@playwright/test";

const origin = "http://127.0.0.1:3167";
const sdk = "https://accounts.google.com/gsi/client**";
const headers = { Origin: origin, "X-Voca-Request": "1" };
const prepare = { headers: { "X-Voca-Catalog": "1" } };
test.use({
  baseURL: origin,
  viewport: { width: 360, height: 740 },
  isMobile: true,
  hasTouch: true,
});

// Only the third-party SDK and Supabase endpoints are simulated. Exercise
// the production server, browser cookies and the real Supabase SSR client.
const script = `
  let setup;
  window.google = {accounts: {id: {
    initialize(options) {
      if (setup || options.client_id !== "voca-test.apps.googleusercontent.com" ||
        options.ux_mode !== "popup" || !/^[a-f0-9]{64}$/.test(options.nonce))
        throw new Error("invalid Google initialization");
      setup = options;
    },
    renderButton(target, options) {
      const b = document.createElement("button");
      b.textContent = options.type === "icon" ? "G" : "Google로 로그인";
      b.style.width = (options.width || 40) + "px";
      b.onclick = () => setup.callback({credential:"mock." + setup.nonce});
      target.append(b);
    },
  }}};
`;

test("Google popup signs in on our own origin, including the header and sample settings", async ({
  page,
}) => {
  await page.route(sdk, (route) =>
    route.fulfill({ contentType: "application/javascript", body: script }),
  );
  const urls: string[] = [];
  page.on("request", (req) => urls.push(req.url()));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const home = await page.goto("/");
  expect(home?.headers()["cross-origin-opener-policy"]).toBe(
    "same-origin-allow-popups",
  );
  await expect(button("G")).toBeVisible();
  await expect(button("Google로 로그인")).toBeVisible();
  await page.setViewportSize({ width: 320, height: 640 });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBe(320);
  for (const entry of ["main", "header", "settings"]) {
    if (entry === "settings") {
      await button("샘플 단어 10개로 체험하기").click();
      await page.getByRole("link", { name: "설정" }).click();
    }
    const loggedIn = page.waitForResponse(
      (r) =>
        r.url() === origin + "/api/account" && r.request().method() === "POST",
    );
    await button(entry === "header" ? "G" : "Google로 로그인").tap();
    const response = await loggedIn;
    expect(response.status()).toBe(200);
    await expect(page.locator(".current-book")).toContainText("9급 공무원 영어");
    await expect(page).toHaveURL(origin + "/");
    await page.getByRole("link", { name: "설정", exact: true }).click();
    await button("로그아웃").click();
    await expect(button("G")).toBeVisible();
  }
  expect(
    urls.some((url) =>
      /authorize|auth\/callback|mock\.|supabase\.co|127.0.0.1:3169/.test(url),
    ),
  ).toBe(false);
});

test("the ID token is bound to the browser login and cannot be reused after sign-in", async ({
  request,
  page,
}) => {
  const prepared = await request.get("/api/account", prepare);
  const { google } = await prepared.json();
  expect(prepared.headers()["cache-control"]).toContain("no-store");
  expect(prepared.headers()["set-cookie"]).toMatch(/HttpOnly/i);
  expect(prepared.headers()["set-cookie"]).toMatch(/SameSite=strict/i);
  const data = { action: "google", credential: "mock." + google.nonce };
  await page.request.get(origin + "/api/account", prepare);
  const post = () => request.post("/api/account", { headers, data });
  expect(
    (
      await page.request.post(origin + "/api/account", { headers, data })
    ).status(),
  ).toBe(401);
  expect(
    (
      await request.post("/api/account", {
        headers: { ...headers, Origin: "https://example.test" },
        data,
      })
    ).status(),
  ).toBe(403);
  expect(await (await post()).json()).toEqual({ ok: true });
  expect((await post()).status()).toBe(401);
  const me = await (await request.get("/api/account", prepare)).json();
  expect(me.user.email).toBe("learner@example.test");
  expect(me.google).toBeUndefined();
});

test("blocked SDK offers an explicit retry without redirecting through Supabase", async ({
  page,
}) => {
  await page.route(sdk, (r) => r.fulfill({ status: 503, body: "" }));
  await page.goto("/");
  const retry = page.getByRole("button", {
    name: "Google 로그인 다시 불러오기",
  });
  await expect(retry).toBeVisible();
  await page.route(sdk, (route) =>
    route.fulfill({ contentType: "application/javascript", body: script }),
  );
  await retry.click();
  await expect(
    page.getByRole("button", { name: "Google로 로그인" }),
  ).toBeVisible();
});

test("the old redirect and the new Google button open the same Supabase account", async ({
  page,
}) => {
  const legacy = "http://127.0.0.1:3168";
  await page.goto(legacy + "/");
  await page.getByRole("button", { name: "Google로 로그인" }).click();
  const course = page.locator(".current-book");
  await expect(course).toContainText("9급 공무원 영어");
  const { user } = await (
    await page.request.get(legacy + "/api/account")
  ).json();
  await page.getByRole("link", { name: "설정", exact: true }).click();
  await page.getByRole("button", { name: "로그아웃" }).click();
  await expect(
    page.getByRole("button", { name: "Google로 로그인" }),
  ).toBeVisible();
  await page.route(sdk, (route) =>
    route.fulfill({ contentType: "application/javascript", body: script }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Google로 로그인" }).click();
  await expect(course).toContainText("9급 공무원 영어");
  const current = await (
    await page.request.get(origin + "/api/account")
  ).json();
  expect(current.user.id).toBe(user.id);
});
