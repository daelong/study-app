import { test, expect, type Page } from "@playwright/test";
import { demo } from "../../lib/demo";
import { randomBytes } from "node:crypto";
test.use({
  viewport: { width: 360, height: 740 },
  isMobile: true,
  hasTouch: true,
});
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
test("Google PKCE, account isolation, progress across browsers, conflict, logout", async ({
  page,
  browser,
}) => {
  const data = {
    ...demo,
    datasetId: "test",
    sourceSha256: randomBytes(32).toString("hex"),
    words: Array.from({ length: 3000 }, (_, i) => ({
      ...demo.words[0],
      day: Math.floor(i / 20) + 1,
      id: String(i + 1).padStart(4, "0"),
      sourcePage: 11,
      supplementalPage: i < 60 ? 418 : null,
      senses:
        i < 60
          ? [{ meaningKo: "테스트", exampleEn: "Test", translationKo: null }]
          : [],
    })),
  };
  const file = {
    name: "test.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  };
  const writes: string[] = [];
  async function open(p: Page) {
    p.on("request", (r) => {
      if (r.method() === "PUT") writes.push(r.postData() ?? "");
    });
    await p.goto("/");
    await p.locator("input[type=file]").setInputFiles(file);
    await expect(button(p, "오늘 학습 시작")).toBeVisible();
  }
  async function login(p: Page) {
    await button(p, "로그인").click();
    await expect(p.getByRole("link", { name: "내 계정" })).toBeVisible();
    await expect(p.locator(".big")).toBeVisible();
  }
  await open(page);
  await button(page, "오늘 학습 시작").click();
  await button(page, "뜻 보기").click();
  await button(page, "다시").click();
  await expect(page.getByText("1개 평가 완료")).toBeVisible();
  await page.getByRole("link", { name: "홈", exact: true }).click();
  await login(page);
  await expect(page.locator(".big")).toContainText("0 / 20개");
  expect(writes).toEqual([]);
  await page.getByRole("link", { name: "설정", exact: true }).click();
  await expect(page.getByText("learner@example.test")).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await button(page, "비로그인 기록 복사하기").click();
  await expect(page.getByRole("status")).toContainText("복사했어요");
  const other = await browser.newPage({ baseURL: "http://127.0.0.1:3168" });
  await open(other);
  await login(other);
  await expect(other.locator(".big")).toContainText("1 / 20개");
  await button(other, "이어하기").click();
  await button(other, "뜻 보기").click();
  await button(other, "암기함").click();
  await expect(other.getByText("2개 평가 완료")).toBeVisible();
  await button(page, "30개").click();
  await expect(page.getByRole("status")).toContainText("다른 기기");
  await page.getByRole("link", { name: "홈", exact: true }).click();
  await expect(page.locator(".big")).toContainText("2 / 20개");
  expect(writes.length).toBeGreaterThan(2);
  expect(writes.join("")).not.toMatch(
    /sketchbook|스케치북|exampleEn|meaningsKo|sourceSha256|datasetId/,
  );
  await page.getByRole("link", { name: "설정", exact: true }).click();
  await button(page, "로그아웃").click();
  await expect(page.locator(".big")).toContainText("1 / 20개");
  await expect(button(page, "로그인")).toBeVisible();
  await other.close();
});
test("reject unauthorized access and foreign origin, handle canceled OAuth", async ({
  page,
  request,
}) => {
  expect((await request.get("/api/study")).status()).toBe(401);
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
