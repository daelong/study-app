import { emptyProfile, type Dataset } from "../../lib/schema";
import { test, expect, type Page } from "@playwright/test";
import { studyOrder } from "../../lib/engine";
import grade9 from "../../lib/grade9-order.json";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { grammarQuestions } from "../../app/grammar/bank";
import { readingQuestions } from "../../app/reading/bank";

const source = readFileSync("lib/server/words.json", "utf8");
const book: Dataset = JSON.parse(source);
const contentVersion = createHash("sha256").update(source).digest("hex");
const key = grade9.bookKey;
const firstDay = studyOrder(book.words, key).slice(0, 20);
const [first, second, third] = firstDay;

test.use({
  viewport: { width: 360, height: 740 },
  isMobile: true,
  hasTouch: true,
});
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const nav = (page: Page, name: string) =>
  page.getByRole("link", { name, exact: true }).click();
const login = async (p: Page, id: string, course = id) => {
  const endpoint = "http://127.0.0.1:3169/auth/v1/authorize**";
  await p.route(
    endpoint,
    (r) =>
      r.continue({
        url: r.request().url() + "&test_user=" + id + "&test_course=" + course,
      }),
    { times: 1 },
  );
  await button(p, "로그인").click();
  await expect(p.locator(".current-book")).toContainText("9급 공무원 영어");
};

test("learners and admins automatically share a read-only course with separate progress", async ({
  page,
  browser,
  browserName,
}) => {
  const owner = randomUUID(), member = randomUUID();
  const headers = { "X-Voca-Request": "1", Origin: "http://127.0.0.1:3168" };
  const other = await browser.newPage({ baseURL: "http://127.0.0.1:3168" });
  await other.goto("/");
  await login(other, member, owner);
  await expect(other.locator(".big")).toContainText("0 / 20개");
  await expect(other.locator("input[type=file]")).toHaveCount(0);
  await page.goto("/");
  await login(page, owner);
  await expect(page.locator("input[type=file]")).toHaveCount(0);
  await expect(page.locator(".big")).toContainText("0 / 20개");
  await button(other, "오늘 학습 시작").click();
  await button(other, "애매함").click();
  await expect(other.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "1",
  );
  await expect(other.locator(".shell")).toHaveAttribute(
    "data-pending-ratings",
    "0",
  );
  await nav(other, "홈");
  await nav(other, "설정");
  await expect(button(other, "JSON 등록")).toHaveCount(0);
  await expect(button(other, "단어장 내보내기")).toHaveCount(0);
  await expect(other.locator(".book-item")).toContainText(book.title);
  if (process.env.CAPTURE)
    await other.screenshot({ path: "tmp/" + browserName + "learner.png" });
  for (const [client, id] of [[page, owner], [other, member]] as const) {
    const response = await client.request.post("/api/books", {
      headers, data: { owner: id, key },
    });
    expect(response.status()).toBe(405);
  }
  const catalog = await (await other.request.get("/api/books")).json();
  expect(catalog.owner).toBe(member);
  expect(catalog.admin).toBe(false);
  expect(catalog.active).toBe(key);
  expect(catalog.contentVersion).toBe(contentVersion);
  expect("dataset" in catalog).toBe(false);
  expect(
    (await other.request.get("/api/books?key=" + "a".repeat(64))).status(),
  ).toBe(404);
  await page.reload();
  await expect(page.locator(".big")).toContainText("0 / 20개");
  await nav(page, "설정");
  await expect(button(page, "JSON 등록")).toHaveCount(0);
  await expect(button(page, "단어장 내보내기")).toBeVisible();
  await button(other, "단어장과 최신 기록 불러오기").click();
  await nav(other, "홈");
  await expect(other.locator(".big")).toContainText("1 / 20개");
  await other.close();
});
test("conflicting devices cannot overwrite the newer revision", async ({
  page,
  browser,
}) => {
  const owner = randomUUID();
  await page.goto("/");
  await login(page, owner);
  await nav(page, "설정");
  const other = await browser.newPage({ baseURL: "http://127.0.0.1:3168" });
  await other.goto("/");
  await login(other, owner);
  await button(other, "오늘 학습 시작").click();
  await button(other, "암기함").click();
  await expect(other.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "1",
  );
  await expect(other.locator(".shell")).toHaveAttribute(
    "data-pending-ratings",
    "0",
  );
  await button(page, "30개").click();
  await expect(page.getByRole("status")).toContainText("다른 기기");
  await nav(page, "홈");
  await expect(page.locator(".big")).toContainText("1 / 20개");
  await other.close();
});
test("only the authenticated course endpoint serves the source JSON and re-login retains progress", async ({
  page,
  browserName,
}) => {
  const owner = randomUUID();
  for (const path of ["/words.json", "/lib/server/words.json"])
    expect((await page.request.get(path)).status()).toBe(404);
  await page.goto("/");
  await login(page, owner);
  const response = await page.request.get("/api/books?key=" + key);
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toContain("no-store");
  const payload = await response.json();
  expect(payload.contentVersion).toBe(contentVersion);
  expect(isDeepStrictEqual(payload.dataset, book)).toBe(true);
  await button(page, "오늘 학습 시작").click();
  await button(page, "즐겨찾기 추가").click();
  await expect(button(page, "즐겨찾기 해제")).toBeVisible();
  await button(page, "암기함").click();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "1",
  );
  await expect(page.locator(".shell")).toHaveAttribute(
    "data-pending-ratings",
    "0",
  );
  await nav(page, "홈");
  await nav(page, "설정");
  await expect(page.locator(".book-item")).toHaveCount(1);
  await expect(page.locator(".book-item[aria-current=true]")).toContainText(book.title);
  const pendingExport = page.waitForEvent("download");
  await button(page, "단어장 내보내기").click();
  const exported = await pendingExport;
  expect(exported.suggestedFilename()).toBe("voca3000.json");
  expect(isDeepStrictEqual(JSON.parse(readFileSync(await exported.path(), "utf8")), book)).toBe(true);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(0);
  if (process.env.CAPTURE)
    await page.screenshot({ path: "tmp/" + browserName + "books.png" });
  await button(page, "로그아웃").click();
  await expect(button(page, "Google로 로그인")).toBeVisible();
  await login(page, owner);
  await expect(page.locator(".big")).toContainText("1 / 20개");
  await button(page, "이어하기").click();
  await button(page, "이전").click();
  await expect(button(page, "즐겨찾기 해제")).toBeVisible();
  await button(page, "애매함").click();
  await expect(page.locator(".word")).toHaveText(second.word);
  await page.reload();
  await button(page, "이전").click();
  await expect(button(page, "애매함")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");
});
test("reject unauthorized access and foreign origin, handle canceled OAuth", async ({
  page,
  request,
}) => {
  expect((await request.get("/api/study")).status()).toBe(401);
  expect((await request.get("/api/books")).status()).toBe(401);
  expect((await request.get("/api/books?key=" + key)).status()).toBe(401);
  expect(
    (
      await request.post("/api/account", {
        headers: { Origin: "https://example.test", "X-Voca-Request": "1" },
        data: { action: "google" },
      })
    ).status(),
  ).toBe(403);
  await page.goto(
    "/auth/callback?error=access_denied&next=https://example.test",
  );
  await expect(page.getByRole("status")).toContainText("Google 로그인");
  await expect(page).toHaveURL("http://127.0.0.1:3168/");
});

async function cacheEntries(
  p: Page,
  action: "check" | "corrupt" | "clear" = "check",
) {
  return p.evaluate(async (action) => {
    const db = await new Promise<IDBDatabase>((ok, fail) => {
      const req = indexedDB.open("voca-cloud-cache");
      req.onsuccess = () => ok(req.result);
      req.onerror = () => fail(req.error);
    });
    try {
      const tx = db.transaction("entries", "readwrite");
      const store = tx.objectStore("entries");
      const read = store.getAll();
      const keys = store.getAllKeys();
      keys.onsuccess = () => {
        if (action === "corrupt")
          for (const key of keys.result) store.put({ broken: true }, key);
        if (action === "clear") store.clear();
      };
      await new Promise<void>((ok, fail) => {
        tx.oncomplete = () => ok();
        tx.onabort = () => fail(tx.error);
      });
      return {
        count: read.result.length,
        sealed: read.result.every(
          (r) =>
            r.data instanceof ArrayBuffer &&
            r.iv instanceof Uint8Array &&
            Object.keys(r).length === 2,
        ),
      };
    } finally {
      db.close();
    }
  }, action);
}

test("encrypted private cache avoids repeated books and history, repairs damage and clears on logout", async ({
  page,
}) => {
  const owner = randomUUID();
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.method() !== "GET") return;
    const u = new URL(r.url());
    if (u.pathname.startsWith("/api/")) requests.push(u.pathname);
  });
  await page.goto("/");
  await login(page, owner);
  await button(page, "오늘 학습 시작").click();
  await button(page, "암기함").click();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "1",
  );
  await expect(page.locator(".shell")).toHaveAttribute(
    "data-pending-ratings",
    "0",
  );
  await nav(page, "홈");
  await expect(page.locator(".big")).toContainText("1 / 20개");
  expect(await cacheEntries(page)).toEqual({ count: 3, sealed: true });
  requests.length = 0;
  const account = page.waitForResponse((r) => r.url().endsWith("/api/account"));
  await page.reload();
  await expect(page.locator(".big")).toContainText("1 / 20개");
  expect(requests).toEqual(["/api/account"]);
  const meta = await (await account).body();
  expect(meta.length).toBeLessThan(1024);
  expect(/"words"|"events"|"dataset"/.test(meta.toString())).toBe(false);

  // Corrected text has a new version but the same study history.
  for (const url of ["**/api/account", "**/api/books?key=*"]) {
    await page.route(url, async (route) => {
      const response = await route.fetch();
      const json = await response.json();
      (json.catalog ?? json).contentVersion = "f".repeat(64);
      await route.fulfill({ response, json });
    }, { times: 1 });
  }
  requests.length = 0;
  await page.reload();
  await expect(page.locator(".big")).toContainText("1 / 20개");
  expect(requests).toEqual(["/api/account", "/api/books"]);

  await cacheEntries(page, "corrupt");
  requests.length = 0;
  await page.reload();
  await expect(page.locator(".big")).toContainText("1 / 20개");
  expect(requests).toEqual(["/api/account", "/api/books", "/api/study"]);
  expect(await cacheEntries(page)).toEqual({ count: 3, sealed: true });
  requests.length = 0;
  await page.reload();
  await expect(page.locator(".big")).toContainText("1 / 20개");
  expect(requests).toEqual(["/api/account"]);
  await nav(page, "설정");
  await button(page, "로그아웃").click();
  await expect(button(page, "Google로 로그인")).toBeVisible();
  expect((await cacheEntries(page)).count).toBe(0);
  await login(page, owner);
  await expect(page.locator(".big")).toContainText("1 / 20개");
  await page.addInitScript(() => {
    const open = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (name, ...args) {
      if (name === "voca-cloud-cache")
        throw new DOMException("blocked", "QuotaExceededError");
      return open.call(this, name, ...args);
    };
  });
  await page.reload();
  await expect(page.locator(".big")).toContainText("1 / 20개");
  await button(page, "이어하기").click();
  await button(page, "암기함").click();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "2",
  );
  await expect(page.locator(".shell")).toHaveAttribute(
    "data-pending-ratings",
    "0",
  );
});

test("practice commits one answer without a profile and rejects stale or invalid writes", async ({ page }) => {
  const owner = randomUUID();
  await page.goto("/");
  await login(page, owner);
  const headers = { "X-Voca-Request": "1", Origin: "http://127.0.0.1:3168" };
  const answer = grammarQuestions(150, false)[19].answer;
  const first = {
    kind: "practice", owner, key, revision: null, subject: "grammar",
    number: 3000, pick: (answer + 1) % 4, review: false,
  };
  const write = (changes: Record<string, unknown>) =>
    page.request.put("/api/study", { headers, data: { ...first, ...changes } });
  const load = async () =>
    (await (await page.request.get("/api/study?key=" + key)).json()).state;
  for (const invalid of [
    { profile: emptyProfile() }, { correct: true }, { subject: "words" },
    { number: 0 }, { number: 3001 }, { pick: 4 }, { review: "false" },
  ]) expect((await write(invalid)).status()).toBe(400);
  expect((await write({ owner: randomUUID() })).status()).toBe(401);

  const saved = await write({});
  expect(saved.status()).toBe(200);
  const result = await saved.json();
  expect(result).toEqual({ revision: expect.any(String), cursor: "0" });
  expect((await write({})).status()).toBe(409);
  const pick = readingQuestions(2, false)[0].answer;
  const second = await write({
    revision: result.revision, subject: "reading", number: 21, pick,
  });
  expect(second.status()).toBe(200);
  const state = await load();
  expect(state.revision).not.toBe(result.revision);
  expect(state.packed).toEqual([]);
  const { settings } = state.profile;
  expect(settings.practiceAnswers[150].grammar[19]).toBe(first.pick);
  expect(settings.practiceAnswers[2].reading[0]).toBe(pick);
  expect(settings.practiceNext).toEqual({ grammar: 1, reading: 22 });
  expect(settings.grammarReviewIds).toEqual([3000]);
  expect(settings.readingReviewIds).toEqual([]);
  const retry = { pick: answer, review: true };
  expect((await write({ ...retry, revision: result.revision })).status()).toBe(409);
  expect((await write({ ...retry, revision: state.revision })).status()).toBe(200);
  expect((await load()).profile.settings).toEqual({ ...settings, grammarReviewIds: [] });
});

test("reading pair grades both choices in one revision and review keeps the original answers", async ({ page }) => {
  const owner = randomUUID();
  await page.goto("/");
  await login(page, owner);
  const headers = { "X-Voca-Request": "1", Origin: "http://127.0.0.1:3168" };
  const bank = readingQuestions(1, false);
  const pair = {
    kind: "practice", owner, key, revision: null, subject: "reading", number: 6,
    pick: bank[5].answer, secondPick: (bank[6].answer + 1) % 4, review: false,
  };
  const write = (patch: Record<string, unknown>) =>
    page.request.put("/api/study", { headers, data: { ...pair, ...patch } });
  const load = async () => (await (await page.request.get("/api/study?key=" + key)).json()).state;
  for (const patch of [
    { subject: "grammar" }, { number: 3 }, { number: 7 }, { secondPick: 4 }, { secondCorrect: true },
  ]) expect((await write(patch)).status()).toBe(400);
  const response = await write({});
  expect(response.status()).toBe(200);
  const result = await response.json();
  expect(result).toEqual({ revision: expect.any(String), cursor: "0" });
  expect((await write({})).status()).toBe(409);
  const { settings } = (await load()).profile;
  expect(settings.practiceAnswers[1].reading.slice(5, 7)).toEqual([pair.pick, pair.secondPick]);
  expect(settings.readingReviewIds).toEqual([305]);
  expect(settings.practiceNext).toEqual({ reading: 8 });
  const review = await write({ revision: result.revision, secondPick: bank[6].answer, review: true });
  expect(review.status()).toBe(200);
  expect((await load()).profile.settings).toEqual({ ...settings, readingReviewIds: [] });
});

test("remote deltas, profile only, paged replacement, restart in flight, reset", async ({
  page,
  browser,
}) => {
  const owner = randomUUID();
  await page.goto("/");
  await login(page, owner);
  await button(page, "오늘 학습 시작").click();
  await button(page, "암기함").click();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "1",
  );
  await expect(page.locator(".shell")).toHaveAttribute(
    "data-pending-ratings",
    "0",
  );
  await nav(page, "홈");
  const other = await browser.newPage({ baseURL: "http://127.0.0.1:3168" });
  await other.goto("/");
  await login(other, owner);
  await expect(other.locator(".big")).toContainText("1 / 20개");
  await button(other, "이어하기").click();
  await button(other, "암기함").click();
  await expect(other.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "2",
  );
  await expect(other.locator(".shell")).toHaveAttribute(
    "data-pending-ratings",
    "0",
  );
  const reloadChange = async () => {
    const received = page.waitForResponse((r) =>
      r.url().includes("/api/study?"),
    );
    await page.reload();
    const response = await received;
    expect(new URL(response.url()).searchParams.get("after")).not.toBe("0");
    return (await response.json()).state;
  };
  const delta = await reloadChange();
  expect(delta.replace).toBe(false);
  expect(delta.packed).toHaveLength(1);
  expect(delta.packed[0][1]).toBe(Number(second.id));
  await expect(page.locator(".big")).toContainText("2 / 20개");
  await nav(other, "홈");
  await nav(other, "설정");
  await button(other, "30개").click();
  await expect(button(other, "30개")).toHaveAttribute("aria-pressed", "true");
  const profileOnly = await reloadChange();
  expect(profileOnly.packed).toHaveLength(0);
  expect(profileOnly.cursor).toBe(delta.cursor);
  await expect(page.locator(".big")).toContainText("2 / 30개");
  const headers = { "X-Voca-Request": "1", Origin: "http://127.0.0.1:3168" };
  const replace = async (revision: string, count: number) => {
    const events = Array.from({ length: count }, (_, i) => {
      const wordId = String(i + 1).padStart(4, "0"),
        sessionId = "b".repeat(32);
      return {
        wordId,
        sessionId,
        id: sessionId + ":" + wordId,
        reviewedAt: "2026-10-02T03:00:00.000Z",
        studyDate: "2026-10-02",
        rating: "good",
      };
    });
    const response = await other.request.put("/api/study", {
      headers,
      data: {
        kind: "replace",
        owner,
        key,
        revision,
        events,
        profile: emptyProfile(),
      },
    });
    expect(response.status()).toBe(200);
    return (await response.json()).revision;
  };
  const restored = await replace(profileOnly.revision, 501);
  const last = page.waitForResponse((r) => r.url().includes("target="));
  const start = await reloadChange();
  expect(start.replace).toBe(true);
  expect(start.packed).toHaveLength(500);
  expect((await (await last).json()).state.packed).toHaveLength(1);
  await expect(page.locator(".big")).toContainText("0 / 20개");
  await expect(page.getByText("501", { exact: true }).first()).toBeVisible();
  expect((await cacheEntries(page)).count).toEqual(4);
  await page.reload();
  await expect(page.getByText("501", { exact: true }).first()).toBeVisible();
  const another = await replace(restored, 502);
  await page.route(
    "**/api/study?*target=*",
    async (r) => {
      await replace(another, 0);
      await r.continue();
    },
    { times: 1 },
  );
  const restarted = page.waitForResponse(
    async (r) =>
      r.url().includes("target=") && (await r.json()).state.restart === true,
  );
  await page.reload();
  await restarted;
  await expect(button(page, "오늘 학습 시작")).toBeVisible();
  await expect(page.getByText("501", { exact: true })).toHaveCount(0);
  await expect(page.locator(".big")).toContainText("0 / 20개");
  await other.close();
});

test("viewing translations does not write, consecutive grades stay enabled during a slow write and retry in order", async ({
  page,
}) => {
  const owner = randomUUID();
  await page.goto("/");
  await login(page, owner);
  await button(page, "오늘 학습 시작").click();
  const face = page.locator(".face");
  const word = page.locator(".word");
  const expectCard = (expected: string) =>
    expect.poll(async () => (await word.textContent()) === expected).toBe(true);
  await expectCard(first.word);

  const writes: string[] = [];
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/study", async (route) => {
    const request = route.request();
    if (request.method() !== "PUT") return route.continue();
    writes.push(request.postDataJSON().event?.rating ?? "profile");
    if (writes.length === 1) await gate;
    if (writes.length === 2) return route.fulfill({ status: 503, body: "{}" });
    return route.continue();
  });
  await expect(page.locator(".answer")).toBeVisible();
  await face.tap();
  await expect(page.locator(".translation")).toBeVisible();
  expect(writes).toEqual([]);
  try {
    await button(page, "애매함").tap();
    await expectCard(second.word);
    await expect(button(page, "암기함")).toBeEnabled();
    await expect(button(page, "애매함")).toBeEnabled();
    await expect(page.getByText("저장 중")).toHaveCount(0);
    await expect(page.locator(".answer")).toBeVisible();
    await button(page, "암기함").tap();
    await expectCard(third.word);
    await expect(page.locator(".shell")).toHaveAttribute(
      "data-pending-ratings",
      "2",
    );
    await expect(page.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "2",
    );
    await expect(button(page, "이전")).toBeEnabled();
    expect(writes).toEqual(["hard"]);
  } finally {
    release();
  }
  await expect.poll(() => writes.length).toBeGreaterThanOrEqual(2);
  await expectCard(third.word);
  await expect(page.locator(".shell")).toHaveAttribute(
    "data-pending-ratings",
    "0",
  );
  await nav(page, "홈");
  await button(page, "이어하기").click();
  await expectCard(third.word);
  await button(page, "이전").tap();
  await expectCard(second.word);
  await button(page, "이전").tap();
  await expectCard(first.word);
  await button(page, "애매함").tap();
  await button(page, "암기함").tap();
  await expectCard(third.word);
  expect(writes).toEqual(["hard", "good", "good"]);
  await nav(page, "홈");
  await expect(page.locator(".big")).toContainText("2 / 20개");
  await page.reload();
  await nav(page, "단어장");
  await button(page, "애매함").click();
  await expect(page.locator(".entry")).toHaveCount(1);
  await expect.poll(async () => (await page.locator(".entry b").textContent()) === first.word).toBe(true);
  await nav(page, "복습");
  await button(page, "애매한 단어 1개").click();
  await expectCard(first.word);
  await button(page, "암기함").tap();
  await expect(page.getByText("애매한 단어 완료")).toBeVisible();
  await page.getByText("홈으로 가기").click();
  await expect(page.locator(".big")).toContainText("2 / 20개");
  await page.reload();
  await nav(page, "복습");
  await expect(button(page, "애매한 단어 0개")).toBeDisabled();
});

async function beginQueueTest(page: Page) {
  await page.goto("/");
  const owner = randomUUID();
  await login(page, owner);
  await button(page, "오늘 학습 시작").click();
  await expect(page.locator(".studycount b")).toHaveText("1");
  return owner;
}

test("word writes send only session, bookmark and rating changes", async ({ page }) => {
  const writes: Record<string, unknown>[] = [];
  page.on("request", (request) => {
    if (request.method() === "PUT" && new URL(request.url()).pathname === "/api/study")
      writes.push(request.postDataJSON());
  });
  const owner = await beginQueueTest(page);
  await button(page, "즐겨찾기 추가").click();
  await expect(button(page, "즐겨찾기 해제")).toBeVisible();
  await button(page, "애매함").click();
  await expect(page.locator(".studycount b")).toHaveText("2");
  await expect(page.locator(".shell")).toHaveAttribute("data-pending-ratings", "0");
  await nav(page, "홈");
  await nav(page, "복습");
  await button(page, "애매한 단어 1개").click();
  await expect(page.locator(".studycount b")).toHaveText("1");
  await nav(page, "홈");
  await button(page, "이어하기").click();
  await expect(page.locator(".studycount b")).toHaveText("2");
  const [start, bookmark, rating, hard, resume] = writes;
  expect(writes.map((w) => w.kind)).toEqual(["start", "bookmark", "rating", "start", "resume"]);
  for (const w of writes) {
    expect(w).not.toHaveProperty("profile");
    expect(w).not.toHaveProperty("settings");
    expect(w).not.toHaveProperty("sessions");
    if (w.kind !== "start") expect(w).not.toHaveProperty("queue");
  }
  expect(start).toMatchObject({ owner, mode: "new", revision: null });
  expect(start.queue).toEqual(firstDay.map((word) => word.id));
  expect(bookmark).toMatchObject({ wordId: first.id, marked: true });
  expect(rating).toMatchObject({
    event: { wordId: first.id, sessionId: start.sessionId, rating: "hard" }, cursor: 1,
  });
  expect(hard).toMatchObject({ mode: "hard", queue: [first.id] });
  expect(resume).toMatchObject({ mode: "new", sessionId: start.sessionId });
  const headers = { "X-Voca-Request": "1", Origin: "http://127.0.0.1:3168" };
  for (const data of [
    { ...start, queue: [first.id, first.id] }, { ...bookmark, wordId: "3001" },
    { ...rating, discard: ["day"] }, { ...resume, profile: emptyProfile() },
  ]) expect((await page.request.put("/api/study", { headers, data })).status()).toBe(400);
  expect((await page.request.put("/api/study", { headers, data: start })).status()).toBe(409);
  const { state } = await (await page.request.get("/api/study?key=" + start.key)).json();
  expect(state.packed).toHaveLength(1);
  expect(state.profile).toMatchObject({
    active: "new", bookmarks: [first.id], settings: emptyProfile().settings,
    sessions: {
      new: { id: start.sessionId, cursor: 1, ratedIds: [first.id], queue: start.queue },
      hard: { id: hard.sessionId, ratedIds: [], queue: [first.id] },
    },
  });
});

test("settings, personal words and reset send only the changed fields", async ({ page }) => {
  const owner = await beginQueueTest(page);
  await button(page, "즐겨찾기 추가").click();
  await expect(button(page, "즐겨찾기 해제")).toBeVisible();
  await button(page, "애매함").click();
  await expect(page.locator(".studycount b")).toHaveText("2");
  await expect(page.locator(".shell")).toHaveAttribute("data-pending-ratings", "0");
  await nav(page, "홈");
  await nav(page, "설정");
  const writes: Record<string, unknown>[] = [];
  page.on("request", (request) => {
    if (request.method() === "PUT" && new URL(request.url()).pathname === "/api/study")
      writes.push(request.postDataJSON());
  });
  const read = async () => {
    const response = await page.request.get("/api/study?key=" + writes[0].key);
    return (await response.json()).state;
  };
  await button(page, "1.2배").click();
  await expect(button(page, "1.2배")).toHaveAttribute("aria-pressed", "true");
  expect((await read()).profile.active).toBe("new");
  await button(page, "30개").click();
  await expect(button(page, "30개")).toHaveAttribute("aria-pressed", "true");
  const changed = await read();
  expect(changed.profile.active).toBeNull();
  expect(changed.profile.sessions).not.toHaveProperty("new");

  const note = { word: "assiduous", meaningKo: "근면한", exampleEn: "She is assiduous.", translationKo: "" };
  await nav(page, "단어장");
  await page.getByRole("searchbox").fill(note.word);
  await button(page, "모르는 단어로 등록").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("뜻 선택").fill(note.meaningKo);
  await dialog.getByLabel("영어 예문 선택").fill(note.exampleEn);
  await button(page, "저장").click();
  await button(page, "assiduous 수정").click();
  await button(page, "저장").click();
  await expect(dialog).toBeHidden();
  await button(page, "암기함").click();
  await expect(button(page, "암기함")).toHaveAttribute("aria-pressed", "true");
  await button(page, "assiduous 수정").click();
  await dialog.getByLabel("뜻 선택").fill("성실한");
  await button(page, "저장").click();
  await expect(page.locator(".note-card")).toContainText("성실한");
  const before = await read();
  expect(before.profile.bookmarks).toEqual([first.id]);
  expect(before.packed).toHaveLength(1);

  await nav(page, "설정");
  page.once("dialog", (d) => d.accept());
  await button(page, "진도 초기화").click();
  await expect(page.locator(".toast")).toContainText("진도를 초기화했어요");
  const reset = await read();
  expect(reset.cursor).toBe("0");
  expect(reset.packed).toEqual([]);
  expect(reset.profile.bookmarks).toEqual([]);
  expect(reset.profile.settings).toMatchObject({
    goal: 30, speed: 1.2, wordNotes: [{ ...note, meaningKo: "성실한", rating: "good" }],
  });
  await nav(page, "단어장");
  await button(page, "모르는 단어 1").click();
  await button(page, "assiduous 수정").click();
  page.once("dialog", (d) => d.accept());
  await button(page, "단어 삭제").click();
  await expect(button(page, "모르는 단어 0")).toBeVisible();
  expect((await read()).profile.settings.wordNotes).toEqual([]);

  const base = { owner, key: writes[0].key, revision: expect.any(String) };
  expect(writes).toEqual([
    { ...base, kind: "settings", changes: { speed: 1.2 } },
    { ...base, kind: "settings", changes: { goal: 30 } },
    { ...base, kind: "note", original: null, changes: note },
    { ...base, kind: "note", original: note.word, changes: { rating: "good" } },
    { ...base, kind: "note", original: note.word, changes: { meaningKo: "성실한" } },
    { ...base, kind: "reset" },
    { ...base, kind: "note", original: note.word, changes: null },
  ]);
  const headers = { "X-Voca-Request": "1", Origin: "http://127.0.0.1:3168" };
  for (const data of [
    { ...writes[0], changes: { practiceAnswers: {} } },
    { ...writes[2], changes: { word: note.word } },
    { ...writes[3], changes: { rating: "again" } },
    { ...writes[5], profile: emptyProfile() },
  ]) expect((await page.request.put("/api/study", { headers, data })).status()).toBe(400);
  expect((await page.request.put("/api/study", { headers, data: writes[5] })).status()).toBe(409);
});

async function journalInfo(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("voca-study-outbox");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const rows = await new Promise<
        { sealed: { iv: Uint8Array; data: ArrayBuffer } }[]
      >((resolve, reject) => {
        const req = db.transaction("ratings").objectStore("ratings").getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      return {
        count: rows.length,
        sealed: rows.every(
          (row) =>
            row.sealed.iv instanceof Uint8Array &&
            row.sealed.data instanceof ArrayBuffer &&
            !JSON.stringify(row).includes("rating"),
        ),
      };
    } finally {
      db.close();
    }
  });
}

test("all 20 grades, including the last, survive a failed network, reload and cache eviction", async ({
  page,
}) => {
  await beginQueueTest(page);
  let online = false;
  const sent: string[] = [];
  await page.route("**/api/study", async (r) => {
    if (!online) return r.fulfill({ status: 503, body: "{}" });
    const { event } = r.request().postDataJSON();
    sent.push(event.wordId + event.rating);
    await r.continue();
  });
  const expected: string[] = [];
  for (let i = 1; i <= 20; i++) {
    await expect(page.locator(".studycount b")).toHaveText(String(i));
    await button(page, i % 2 ? "애매함" : "암기함").tap();
    expected.push(firstDay[i - 1].id + (i % 2 ? "hard" : "good"));
  }
  await expect(page.getByText("신규 학습 완료")).toBeVisible();
  await expect(page.locator(".finish .hard strong")).toHaveText("10");
  await expect(page.locator(".finish .good strong")).toHaveText("10");
  expect(await journalInfo(page)).toEqual({ count: 20, sealed: true });
  await cacheEntries(page, "clear");
  await page.reload();
  await expect(page.locator(".finish .good strong")).toHaveText("10");
  await expect(page.locator(".shell")).toHaveAttribute(
    "data-pending-ratings",
    "20",
  );
  await expect(page.getByText(/동기화 재시도/)).toBeVisible();
  online = true;
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(page.locator(".shell")).toHaveAttribute(
    "data-pending-ratings",
    "0",
    { timeout: 15000 },
  );
  expect(sent).toEqual(expected);
  expect((await journalInfo(page)).count).toBe(0);
  await cacheEntries(page, "clear");
  await page.goto("/");
  await expect(page.locator(".big")).toContainText("20 / 20개");
  await nav(page, "복습");
  await expect(button(page, "애매한 단어 10개")).toBeEnabled();
});

test("a lost acknowledgement cannot duplicate grades or drop the following grade", async ({
  page,
}) => {
  await beginQueueTest(page);
  const ids: string[] = [];
  await page.route("**/api/study", async (route) => {
    const event = route.request().postDataJSON().event;
    ids.push(event.wordId);
    if (ids.length === 1) {
      const saved = await route.fetch();
      expect(saved.status()).toBe(200);
      return route.fulfill({ status: 503, body: "{}" });
    }
    await route.continue();
  });
  await button(page, "암기함").tap();
  await expect(page.locator(".studycount b")).toHaveText("2");
  await button(page, "애매함").tap();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "2",
  );
  await expect(page.locator(".shell")).toHaveAttribute(
    "data-pending-ratings",
    "0",
  );
  expect(ids).toEqual([first.id, first.id, second.id]);
  await cacheEntries(page, "clear");
  await page.goto("/");
  await expect(page.locator(".big")).toContainText("2 / 20개");
  await button(page, "전체 보기").click();
  await expect(page.getByRole("dialog")).toContainText("신규 2개 · 복습 0회");
});

test("journal transaction failure never advances an unsaved grade", async ({
  page,
}) => {
  await beginQueueTest(page);
  await page.evaluate(() => {
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (...args: Parameters<typeof add>) {
      if (this.name === "ratings")
        throw new DOMException("Full", "QuotaExceededError");
      return add.apply(this, args);
    };
  });
  await button(page, "암기함").tap();
  await expect(page.locator(".toast")).toContainText(
    "기기에 기록을 저장하지 못했어요",
  );
  await expect(page.locator(".studycount b")).toHaveText("1");
  await page.reload();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "0",
  );
  expect((await journalInfo(page)).count).toBe(0);
});

test("a remote change while offline preserves the other device's settings and local grades", async ({
  page,
  browser,
}) => {
  const owner = await beginQueueTest(page);
  let allow = false;
  await page.route("**/api/study", (r) =>
    allow ? r.continue() : r.fulfill({ status: 503, body: "{}" }),
  );
  await button(page, "애매함").tap();
  await expect(page.locator(".studycount b")).toHaveText("2");
  await button(page, "암기함").tap();
  await expect(page.locator(".studycount b")).toHaveText("3");
  const other = await browser.newPage({ baseURL: "http://127.0.0.1:3168" });
  await other.goto("/");
  await login(other, owner);
  await nav(other, "설정");
  await button(other, "30개").click();
  await expect(button(other, "30개")).toHaveAttribute("aria-pressed", "true");
  allow = true;
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(page.locator(".shell")).toHaveAttribute(
    "data-pending-ratings",
    "0",
  );
  await other.goto("/");
  await expect(other.locator(".big")).toContainText("2 / 30개");
  await nav(other, "복습");
  await expect(button(other, "애매한 단어 1개")).toBeEnabled();
  await other.close();
});

test("sign-out keeps unsent grades encrypted and separate from the next learner", async ({
  page,
}) => {
  const owner = await beginQueueTest(page);
  let online = false;
  const sent: string[] = [];
  await page.route("**/api/study", (r) => {
    if (!online) return r.fulfill({ status: 503, body: "{}" });
    sent.push(r.request().postDataJSON().owner);
    return r.continue();
  });
  await button(page, "애매함").tap();
  await expect(page.locator(".studycount b")).toHaveText("2");
  await nav(page, "홈");
  await nav(page, "설정");
  await button(page, "로그아웃").click();
  await expect(button(page, "Google로 로그인")).toBeVisible();
  expect(await journalInfo(page)).toEqual({ count: 1, sealed: true });
  online = true;
  await login(page, randomUUID(), owner);
  await expect(page.locator(".big")).toContainText("0 / 20개");
  await expect(page.locator(".shell")).toHaveAttribute(
    "data-pending-ratings",
    "0",
  );
  expect(sent).toEqual([]);
  await nav(page, "설정");
  await button(page, "로그아웃").click();
  await expect(button(page, "Google로 로그인")).toBeVisible();
  await login(page, owner);
  await expect(page.locator(".big")).toContainText("1 / 20개");
  await expect(page.locator(".shell")).toHaveAttribute(
    "data-pending-ratings",
    "0",
  );
  expect(sent).toEqual([owner]);
  expect((await journalInfo(page)).count).toBe(0);
});

test("AI examples require sign-in and an explicit request, then sync privately", async ({
  page,
  browser,
  browserName,
}) => {
  const owner = randomUUID();
  const headers = { "X-Voca-Request": "1", Origin: "http://127.0.0.1:3168" };
  const data = { owner, word: "assiduous", meaningKo: "근면한" };
  await page.goto("/");
  expect(
    (await page.request.post("/api/examples", { headers, data })).status(),
  ).toBe(401);
  await login(page, owner);
  await nav(page, "단어장");
  await page.getByRole("searchbox").fill("assiduous");
  await button(page, "모르는 단어로 등록").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("뜻 선택").fill("근면한");
  await button(page, "AI 예문 생성").click();
  await expect(dialog.getByRole("alert")).toContainText("API 키");
  let calls = 0;
  await page.route("**/api/examples", (r) => {
    calls++;
    expect(r.request().postDataJSON()).toEqual(data);
    return r.fulfill({
      json: {
        exampleEn: "An assiduous clerk checked each form before the deadline.",
        translationKo: "근면한 직원이 마감 전에 각 서류를 확인했다.",
        meaningKo: "성실한",
        review: {
          changed: ["meaningKo", "translationKo"],
          references: ["2025 지방직 B형 2번 · 어휘"],
          styleOnly: true,
        },
      },
    });
  });
  await button(page, "AI 예문 생성").click();
  await expect(dialog.getByLabel("영어 예문 선택")).toHaveValue(
    /assiduous clerk/,
  );
  await expect(dialog.getByLabel("뜻 선택")).toHaveValue("성실한");
  await expect(dialog.getByText(/AI 검수로 뜻·해석 수정 완료/)).toBeVisible();
  await expect(
    dialog.getByText(/유형만 참고 · 2025 지방직 B형 2번/),
  ).toBeVisible();
  await dialog.getByLabel("뜻 선택").fill("부지런한");
  await expect(dialog.getByText(/AI 검수로/)).toHaveCount(0);
  await dialog.getByLabel("뜻 선택").fill("성실한");
  if (process.env.CAPTURE)
    await page.screenshot({ path: "tmp/" + browserName + "-ai-note.png" });
  await button(page, "저장").click();
  await expect(page.locator(".note-card")).toContainText("각 서류를 확인했다");
  await expect(page.locator(".note-card")).toContainText("성실한");
  await page.reload();
  await button(page, "모르는 단어 1").click();
  await expect(page.locator(".note-card")).toContainText("assiduous");
  expect(calls).toBe(1);
  const other = await browser.newPage({ baseURL: "http://127.0.0.1:3168" });
  await other.goto("/");
  await login(other, owner);
  await nav(other, "단어장");
  await button(other, "모르는 단어 1").click();
  await expect(other.locator(".note-card")).toContainText("근면한 직원");
  await other.close();
  const member = await browser.newPage({ baseURL: "http://127.0.0.1:3168" });
  await member.goto("/");
  await login(member, randomUUID(), owner);
  await nav(member, "단어장");
  await button(member, "모르는 단어 0").click();
  await expect(member.locator(".note-card")).toHaveCount(0);
  await member.close();
});

const approvedSets: { subject: string }[] = JSON.parse(
  readFileSync("lib/server/reviewed-questions.json", "utf8"),
);
const aiGrammar = {
  subject: "grammar", kind: "어법 빈칸",
  passage: "Yesterday, each of the bicycles at our rental station _____ inspected by a mechanic before the first customers arrived.",
  translation: "어제 첫 고객들이 도착하기 전에 대여소 자전거 한 대 한 대를 정비사가 점검했다.",
  questions: [{
    prompt: "빈칸에 들어갈 말로 가장 적절한 것은?",
    choices: ["are", "was", "were", "have"], answer: 1,
    explanation: "주어 each가 단수이고 과거에 점검을 받았으므로 was가 맞다.",
  }],
  references: ["2025 국가직 나형 3번 · 어법 빈칸"],
};
const aiReading = {
  subject: "reading", kind: "공통 지문 2문제",
  passage: "This spring, the county library will lend book repair kits to local residents. "
    + "Each kit contains a brush, glue, and a guide to fixing loose pages.\n"
    + "Anyone with a library card may reserve one kit at a time. Please bring your card when you pick it up. "
    + "You may keep the kit for seven days. If no one else has requested it, you may extend your loan by three days. "
    + "Please return the kit to the front desk during opening hours. Never leave it in the outdoor book drop because extreme temperatures can damage the glue.",
  translation: "이번 봄 도서관은 주민들에게 붓과 풀, 책 보수 안내서가 든 도구를 빌려줍니다. "
    + "회원증이 있으면 한 번에 한 세트를 예약할 수 있으며 수령 시 회원증을 지참하세요. "
    + "대여 기간은 7일이고 다른 예약자가 없으면 3일 연장할 수 있습니다. "
    + "운영 시간에 안내 데스크로 반납하세요. 극한 기온에 풀이 상할 수 있으므로 실외 반납함에 넣지 마세요.",
  questions: [
    {
      prompt: "위 글의 제목으로 가장 적절한 것은?",
      choices: ["Borrow a Book Repair Kit", "Join a Reading Club", "Donate Old Books", "Apply for a Library Card"],
      answer: 0, explanation: "도구의 구성부터 대여와 반납 절차까지 소개하는 안내문이다.",
    },
    {
      prompt: "위 글의 내용과 일치하지 않는 것은?",
      choices: ["회원증이 필요하다.", "기본 대여 기간은 7일이다.", "실외 반납함에 반납한다.", "조건에 따라 연장할 수 있다."],
      answer: 2, explanation: "온도에 따라 풀이 상할 수 있어 실외 반납함을 이용할 수 없다.",
    },
  ],
  references: ["2025 국가직 나형 6번 · 제목", "2025 국가직 나형 7번 · 내용 불일치"],
};

test("AI practice keeps paired answers separate from course progress and blocks member export", async ({
  page, browserName,
}) => {
  const owner = randomUUID();
  const headers = { "X-Voca-Request": "1", Origin: "http://127.0.0.1:3168" };
  const data = { owner, subject: "reading", kind: aiReading.kind, topic: "도서관 대여", admin: false };
  const collection = "/api/exam?subject=reading";
  await page.goto("/");
  expect((await page.request.get(collection)).status()).toBe(401);
  await login(page, owner, randomUUID());
  expect((await page.request.post("/api/exam", { headers, data: { ...data, admin: true } })).status()).toBe(403);
  expect((await page.request.post("/api/exam/export", { headers, data: { owner, sets: [aiReading] } })).status()).toBe(403);

  const writes: string[] = [];
  page.on("request", (req) => {
    if (req.method() === "PUT" && req.url().endsWith("/api/study")) writes.push(req.url());
  });
  await page.goto("/reading?question=6");
  const number = page.locator(".practice-progress summary strong");
  await expect(number).toHaveText("문제 6~7");
  await nav(page, "AI 추가 문제");
  await expect(button(page, "관리자 검수")).toHaveCount(0);
  const loaded = page.waitForResponse((r) => r.url().endsWith(collection));
  await button(page, "검수 문제").click();
  const published = approvedSets.filter((item) => item.subject === "reading");
  expect(await (await loaded).json()).toEqual({ sets: published });
  if (!published.length) await expect(page.getByText("아직 공개된 독해 검수 문제가 없어요.")).toBeVisible();
  await button(page, "직접 생성").click();
  await page.getByLabel("집중할 주제 (선택)").fill(data.topic);
  await button(page, "문제 생성").click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("AI 생성 설정이 필요해요");

  await page.route("**/api/exam", (route) => {
    expect(route.request().postDataJSON()).toEqual(data);
    return route.fulfill({ json: aiReading });
  });
  await button(page, "문제 생성").click();
  await expect(page.locator(".passage")).toHaveCount(1);
  const questions = page.locator(".question");
  const grade = button(page, "채점하고 해설 보기");
  await expect(questions).toHaveCount(2);
  await questions.first().locator("label").first().tap();
  await expect(grade).toBeDisabled();
  await questions.last().locator("label").first().tap();
  await expect(grade).toBeEnabled();
  await expect(page.locator(".reason, label.correct")).toHaveCount(0);
  await expect(page.getByText(aiReading.translation)).toHaveCount(0);
  await expect(page.getByText(/참고한 기출 문항/)).toHaveCount(0);
  await grade.click();
  await expect(page.locator(".reason")).toContainText(["맞았어요", "틀렸어요"]);
  await expect(page.getByText(aiReading.translation)).toBeVisible();
  await expect(page.getByText(/참고한 기출 문항/)).toContainText(aiReading.references[1]);
  if (process.env.CAPTURE)
    await page.screenshot({ path: "tmp/ai-pair-" + browserName + ".png", fullPage: true });
  await nav(page, "독해 연습");
  await expect(number).toHaveText("문제 6~7");
  await expect(page.locator(".practice-progress")).toContainText("0 / 3,000문제 완료");
  expect(writes).toEqual([]);
  expect((await (await page.request.get("/api/study?key=" + key)).json()).state).toBeNull();
});

test("AI practice lets admins review both subjects and export only approved sets", async ({
  page, browserName,
}) => {
  const owner = randomUUID();
  await page.goto("/");
  await login(page, owner);
  await nav(page, "문법");
  await nav(page, "AI 추가 문제");
  await button(page, "관리자 검수").click();
  const generate = button(page, "검수용 문제 생성");
  const approve = button(page, "승인 목록에 추가");
  const exportFile = button(page, "승인 문제 JSON 받기");
  const rejected = { ...aiGrammar, passage: aiGrammar.passage.replace("Yesterday", "Last Friday") };
  const drafts = [rejected, aiGrammar, aiReading];
  await page.route("**/api/exam", (route) => {
    const item = drafts.shift()!;
    expect(route.request().postDataJSON()).toEqual({
      owner, subject: item.subject, kind: item.kind, topic: "", admin: true,
    });
    return route.fulfill({ json: item });
  });
  await generate.click();
  await expect(page.locator(".passage")).toHaveText(rejected.passage);
  await expect(exportFile).toHaveCount(0);
  await button(page, "제외하고 다시 만들기").click();
  await expect(page.locator(".passage")).toHaveText(aiGrammar.passage);
  await expect(page.locator(".reason")).toContainText(aiGrammar.translation);
  await expect(page.locator(".reason")).toContainText("관련 문법과 정답 해설");
  await expect(page.locator(".reason")).toContainText(aiGrammar.questions[0].explanation);
  await expect(page.getByText(/참고한 기출 문항/)).toContainText(aiGrammar.references[0]);
  await approve.click();
  await button(page, "새 문제 만들기").click();
  await page.getByLabel("출제 과목").selectOption("reading");
  await generate.click();
  await expect(page.locator(".reason")).toHaveCount(2);
  await approve.click();
  await expect(page.getByText("승인 목록 2 / 20")).toBeVisible();
  if (process.env.CAPTURE)
    await page.screenshot({ path: "tmp/ai-review-" + browserName + ".png", fullPage: true });
  const download = page.waitForEvent("download");
  await exportFile.click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("reviewed-questions.json");
  expect(JSON.parse(readFileSync(await file.path(), "utf8"))).toEqual([...approvedSets, aiGrammar, aiReading]);
  expect(drafts).toHaveLength(0);
});

test("AI translation only sends the selected phrase on request and seeds a private note", async ({
  page,
}) => {
  const owner = randomUUID();
  await page.goto("/");
  await login(page, owner);
  await nav(page, "단어장");
  await button(page, "단어 등록").click();
  const editor = page.getByRole("dialog");
  await editor.getByLabel("영어 단어 또는 표현").fill("sketchbook");
  await editor.getByLabel("영어 예문 선택").fill("I drew a tiny lighthouse in my sketchbook.");
  await button(page, "저장").click();
  let calls = 0;
  await page.route("**/api/examples", (route) => {
    calls++;
    expect(route.request().postDataJSON()).toEqual({
      owner,
      action: "translate",
      text: "tiny lighthouse",
    });
    return route.fulfill({ json: { translationKo: "작은 등대" } });
  });
  const example = page.locator(".example .selectable").first();
  await example.press("Enter");
  await button(page, "구간 선택").click();
  const range = page.locator(".pick-words");
  await range.getByText("tiny", { exact: true }).click();
  await range.getByText("lighthouse", { exact: true }).click();
  expect(calls).toBe(0);
  await button(page, "선택한 부분 AI 해석").click();
  await expect(page.locator(".pick-result")).toContainText("작은 등대");
  await button(page, "모르는 단어로 등록").click();
  await expect(editor.getByLabel("뜻 선택")).toHaveValue("작은 등대");
  await expect(editor.getByLabel("영어 단어 또는 표현")).toHaveValue(
    "tiny lighthouse",
  );
  await button(page, "저장").click();
  await expect(editor).toHaveCount(0);
  expect(calls).toBe(1);
});

test("automatic meanings preserve the original example and allow manual corrections", async ({ page }) => {
  const owner = randomUUID();
  const word = "demonstration";
  const exampleEn = "The health center has opened its demonstration kitchen to neighborhood groups.";
  const translationKo = "보건소가 조리 시범실을 동네 모임에 개방했습니다.";
  const calls: unknown[] = [];
  await page.route("**/api/examples", (route) => {
    calls.push(route.request().postDataJSON());
    return route.fulfill({ json: { meaningKo: "시범" } });
  });
  await page.goto("/");
  await login(page, owner);
  await nav(page, "단어장");
  await page.getByRole("searchbox").fill(word);
  await button(page, "모르는 단어로 등록").click();
  const dialog = page.getByRole("dialog");
  const gloss = dialog.getByLabel("뜻 선택");
  const english = dialog.getByLabel("영어 예문 선택");
  const korean = dialog.getByLabel("한국어 해석 선택");
  await english.fill(exampleEn);
  await korean.fill(translationKo);
  expect(calls).toHaveLength(0);
  await dialog.getByLabel("AI 뜻 자동 채우기").check();
  await expect(gloss).toHaveValue("시범");
  expect(calls).toEqual([{ owner, word, action: "meaning", exampleEn }]);
  await expect(english).toHaveValue(exampleEn);
  await expect(korean).toHaveValue(translationKo);
  await gloss.fill("시범, 시연");
  await button(page, "저장").click();
  await expect(page.locator(".note-card")).toContainText("시범, 시연");
  expect(calls).toHaveLength(1);

  await button(page, "단어 등록").click();
  await expect(dialog.getByLabel("AI 뜻 자동 채우기")).toBeChecked();
  await dialog.getByLabel("영어 단어 또는 표현").fill("demonstrations");
  await button(page, "저장").click();
  await expect(gloss).toHaveValue("시범");
  expect(calls).toHaveLength(2);
});
