import { test, expect, type Page, type Response } from "@playwright/test";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import type { Dataset } from "../../lib/schema";
import grade9 from "../../lib/grade9-order.json";
import { studyExamples } from "../../lib/expressions";
import { passageWords } from "../../lib/reading";
import lessons from "../../lib/server/reading/passages.json";
import { mockSpeech } from "./speech";

const course: Dataset = JSON.parse(readFileSync("lib/server/words.json", "utf8"));
test.use({
  viewport: { width: 360, height: 740 },
  isMobile: true,
  hasTouch: true,
});
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const nav = (page: Page, name: string) =>
  page.getByRole("link", { name, exact: true }).click();
const input = (page: Page) => page.locator('input[type="file"]');
function orderedWords() {
  const { words } = course;
  const marked = words
    .filter((w) => w.examRefs.length)
    .sort((a, b) => b.examRefs.length - a.examRefs.length);
  const rest = Object.values(grade9.groups).flat().map((id) => words[id - 1]);
  expect(rest.every((w) => !w.examRefs.length)).toBe(true);
  return [...marked, ...rest];
}
async function noOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(0);
}
async function start(page: Page) {
  await page.goto("/");
  const id = randomUUID();
  await page.route(
    "http://127.0.0.1:3169/auth/v1/authorize**",
    (r) => r.continue({ url: r.request().url() + "&test_user=" + id }),
    { times: 1 },
  );
  await button(page, "Google로 로그인").click();
  await expect(page.locator(".big")).toContainText("/ 20개");
}
test("every course word has a complete sentence with a translated expression", () => {
  const invalid = orderedWords().filter((word) =>
    studyExamples(word, grade9.bookKey).some((item) =>
      !/[.?!]$/.test(item.text) || /[#\[\]]/.test(item.text) ||
      !item.phrase.includes(" ") || !/[가-힣]/.test(item.meaning) ||
      !item.translation || !/[가-힣]/.test(item.translation),
    ),
  );
  expect(invalid.map((word) => word.id)).toEqual([]);
});

test("each opening passage uses at least three headwords from the reordered DAY", () => {
  const words = orderedWords().map((w, i) => ({ ...w, day: Math.floor(i / 20) + 1 }));
  const missing = lessons.filter(
    (item) => passageWords(words, item.day, item.passages[0].passage).length < 3,
  );
  expect(missing.map((item) => item.day)).toEqual([]);
});

for (const subject of ["문법", "독해"]) {
  test(`${subject} continues across 20 and 21 and restores the final answer`, async ({ page }) => {
    await start(page);
    const loads: Response[] = [];
    page.on("response", (response) => {
      if (response.url().endsWith("/api/practice")) loads.push(response);
    });
    await nav(page, subject);
    const number = page.locator(".practice-progress summary strong");
    const next = subject === "독해" ? "문제 21~22" : "문제 21";
    await expect(page.getByText("0 / 3,000문제 완료", { exact: true })).toBeVisible();
    await expect(page.locator(".reading select")).toHaveCount(0);
    expect(loads).toHaveLength(1);
    for (const target of [20, 3000]) {
      const before = loads.length;
      await number.click();
      await page.getByLabel("문제 번호").fill(String(target));
      await button(page, "이동").click();
      await expect(number).toHaveText("문제 " + target.toLocaleString("ko-KR"));
      const load = loads.at(-1)!;
      expect(load.request().postDataJSON()).toMatchObject({
        subject: subject === "독해" ? "reading" : "grammar", day: target / 20, sample: false,
      });
      const { questions } = await load.json();
      expect(questions).toHaveLength(20);
      const answer = questions[19].answer;
      const pick = target === 20 ? answer : (answer + 1) % 4;
      await page.locator("fieldset label").nth(pick).tap();
      await button(page, "채점하고 해설 보기").click();
      await expect(page.locator(".reason")).toBeVisible();
      expect(loads).toHaveLength(before + (target === 20 ? 0 : 1));
      await page.reload();
      await expect(page.locator("fieldset input").nth(pick)).toBeChecked();
      await expect(page.getByText("정답 1개")).toBeVisible();
      await noOverflow(page);
      if (target === 20) {
        await button(page, "다음 문제").click();
        await expect(number).toHaveText(next);
        expect(loads.at(-1)!.request().postDataJSON().day).toBe(2);
        await expect(page.getByText("정답 1개")).toBeVisible();
        await nav(page, subject === "문법" ? "독해" : "문법");
        await expect(page.getByRole("heading", { name: subject === "문법" ? "독해 연습" : "문법 연습" })).toBeVisible();
        await expect(number).toHaveText(subject === "문법" ? "문제 1~2" : "문제 1");
        await nav(page, subject);
        await expect(page.getByRole("heading", { name: subject + " 연습" })).toBeVisible();
        await expect(number).toHaveText(next);
      } else {
        await button(page, "남은 문제 이어 풀기").click();
        await button(page, "오답 노트 1").click();
        await expect(page.locator(".question")).toContainText("문제 3000 ·");
        await page.locator("fieldset label").nth(answer).tap();
        await button(page, "채점하고 해설 보기").click();
        await button(page, subject === "문법" ? "문법으로 돌아가기" : "독해로 돌아가기").click();
        await expect(button(page, "오답 노트 0")).toBeVisible();
        await expect(page.getByText("정답 1개")).toBeVisible();
      }
    }
    await expect(number).toHaveText(subject === "독해" ? "문제 1~2" : "문제 1");
    await expect(page.getByText("2 / 3,000문제 완료", { exact: true })).toBeVisible();
  });
}

test("authenticated server course, real cards, admin export, backup and recovery", async ({
  page,
  browserName,
}) => {
  const requests: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.hostname !== "127.0.0.1" || r.postData()?.includes("meaningsKo") ||
      (u.pathname === "/api/books" && r.method() !== "GET"))
      requests.push(r.method() + " " + u.pathname);
  });
  const [word, second] = orderedWords();
  await mockSpeech(page);
  const endpoint = "/api/books?key=" + grade9.bookKey;
  expect((await page.request.get(endpoint)).status()).toBe(401);
  expect((await page.request.get("/words.json")).status()).toBe(404);
  const response = page.waitForResponse((r) => r.url().endsWith(endpoint));
  await start(page);
  const book = await response;
  expect(book.status()).toBe(200);
  expect(isDeepStrictEqual((await book.json()).dataset, course)).toBe(true);
  await button(page, "오늘 학습 시작").tap();
  await expect(page.locator(".studybar")).toContainText("DAY 001");
  await expect(page.locator(".word")).toHaveText(word.word);
  await button(page, "영어 발음 듣기").tap();
  await expect(page.locator("body")).toHaveAttribute(
    "data-spoken",
    "en-US true 1",
  );
  await expect(page.locator("body")).toHaveAttribute(
    "data-spoken-text",
    word.word,
  );
  await expect(page.locator(".answer h2")).toHaveText(word.meaningsKo.join(" · "));
  await expect(page.locator(".answer h2 + p")).toContainText("안정적인 물 공급");
  await expect(page.locator(".example p[lang] + .translation")).toContainText("저수지");
  await expect(page.locator(".example mark")).toHaveText("a steady water supply");
  await button(page, "표현 듣기").tap();
  await expect(page.locator("body")).toHaveAttribute("data-spoken-text", "a steady water supply");
  await button(page, "즐겨찾기 추가").tap();
  await expect(button(page, "즐겨찾기 해제")).toBeVisible();
  await button(page, "다음 표현").tap();
  await expect(page.locator(".example mark")).toHaveText("supply families with blankets");
  await expect(page.locator(".answer h2")).toHaveText(word.meaningsKo.join(" · "));
  await expect(page.locator(".answer h2 + p")).toContainText("가족들에게 담요를 지급하다");
  await expect(page.locator(".translation")).toContainText("대피소");
  await button(page, "이전 표현").press("ArrowLeft");
  await expect(page.locator(".example mark")).toHaveText("a steady water supply");
  await expect(page.locator(".word")).toHaveText(word.word);
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  await page.getByText("자세히 보기").tap();
  await expect(page.locator(".more")).toContainText(word.exampleEn ?? word.usage!);
  await expect(page.locator(".more")).toContainText(word.examRefs.join(", "));
  await noOverflow(page);
  if (process.env.CAPTURE)
    await page.screenshot({
      path: "tmp/" + browserName + "detail.png",
      fullPage: true,
    });
  await button(page, "애매함").tap();
  await expect(page.locator(".word")).toHaveText(second.word);
  await expect(button(page, "암기함")).toBeEnabled();
  await nav(page, "홈");
  await expect(page.locator(".big")).toContainText("1 / 20개");
  await nav(page, "설정");
  await expect(button(page, "JSON 등록")).toHaveCount(0);
  await expect(input(page)).toHaveCount(1);
  const exported = page.waitForEvent("download");
  await button(page, "단어장 내보내기").click();
  const copy = await exported;
  expect(copy.suggestedFilename()).toBe("voca3000.json");
  expect(isDeepStrictEqual(JSON.parse(readFileSync(await copy.path(), "utf8")), course)).toBe(true);
  await nav(page, "홈");
  await expect(page.locator(".big")).toContainText("1 / 20개");
  await page.reload();
  await expect(page.locator(".big")).toContainText("1 / 20개");
  await button(page, "이어하기").tap();
  await expect(page.locator(".word")).toHaveText(second.word);
  await nav(page, "홈");
  await nav(page, "설정");
  await button(page, "30개").click();
  await expect(button(page, "30개")).toHaveAttribute("aria-pressed", "true");
  await button(page, "어둡게").click();
  await expect(page.locator(".shell")).toHaveAttribute("data-theme", "dark");
  const downloaded = page.waitForEvent("download");
  await button(page, "진도 백업").click();
  const file = await downloaded;
  expect(file.suggestedFilename()).toMatch(/\.backup\.json$/);
  const path = await file.path();
  page.once("dialog", (d) => d.dismiss());
  await button(page, "진도 초기화").click();
  await nav(page, "홈");
  await expect(page.locator(".big")).toContainText("1 / 30개");
  await nav(page, "설정");
  page.once("dialog", (d) => d.accept());
  await button(page, "진도 초기화").click();
  await expect(page.getByRole("status")).toContainText("초기화했어요");
  await nav(page, "홈");
  await expect(page.locator(".big")).toContainText("0 / 30개");
  await nav(page, "설정");
  page.once("dialog", (d) => d.accept());
  await input(page).setInputFiles(path);
  await expect(page.getByRole("status")).toContainText("복원했어요");
  await nav(page, "홈");
  await expect(page.locator(".big")).toContainText("1 / 30개");
  await nav(page, "복습");
  await page.getByRole("button", { name: /오늘 헷갈린/ }).click();
  await expect(page.locator(".word")).toHaveText(word.word);
  await expect(button(page, "즐겨찾기 해제")).toBeVisible();
  expect(errors).toEqual([]);
  expect(requests).toEqual([]);
});

test("all-day search, normalized Korean, pagination, separate DAY practice and word detail", async ({
  page,
  browserName,
}) => {
  const words = orderedWords();
  await mockSpeech(page);
  await start(page);
  await nav(page, "단어장");
  const group = page.getByRole("combobox", { name: "학습 분류" });
  await group.selectOption("최빈출 단어");
  await expect(page.locator(".entry").first()).toContainText("1203");
  await group.selectOption("빈출 숙어");
  await expect(page.locator(".entry").first()).toContainText("2742");
  await group.selectOption("");
  await expect(page.locator(".filters button")).toHaveText([
    "전체",
    "미학습",
    "학습 중",
    "애매함",
    "즐겨찾기",
  ]);
  await expect(page.getByText("단어 3,000개")).toBeVisible();
  await expect(page.locator(".entry")).toHaveCount(20);
  await expect(page.locator(".entry").first()).toContainText(words[0].id);
  await button(page, "다음").click();
  await expect(page.locator(".entry").first()).toContainText(words[20].id);
  const search = page.getByRole("searchbox");
  await search.fill("take a break");
  await page.locator(".entry").filter({ has: page.getByText("take", { exact: true }) }).click();
  await expect(page.locator("dialog mark")).toHaveText([
    "take a break", "take a bus", "take responsibility", "It takes time",
  ]);
  await expect(page.locator("dialog .answer h2")).toHaveText(
    words.find((w) => w.word === "take")!.meaningsKo.join(" · "),
  );
  await expect(page.locator("dialog .answer p")).toContainText([
    "휴식을 취하다", "버스를 타다", "책임을 지다", "시간이 걸린다",
  ]);
  await expect(page.locator("dialog .translation")).toHaveCount(4);
  await noOverflow(page);
  await button(page, "닫기").click();
  await search.fill(words[0].meaningsKo[0].normalize("NFD"));
  await expect(page.locator(".entry").first()).toContainText(words[0].word);
  const detailed = words.find((w) => w.word === "rate")!;
  await search.fill(detailed.id);
  await page.locator(".entry").click();
  await page.getByText("자세히 보기").tap();
  await expect(page.locator(".more")).toContainText(
    detailed.senses[0].exampleEn,
  );
  for (const [i, sense] of detailed.senses.entries()) {
    await button(page, `추가 예문 ${i + 1} 듣기`).tap();
    await expect(page.locator("body")).toHaveAttribute(
      "data-spoken-text",
      sense.exampleEn,
    );
  }
  await page.getByText("자세히 보기").tap();
  await expect(page.locator("body")).not.toHaveAttribute("data-spoken-text");
  await button(page, "닫기").click();
  const phrase = words.find((w) => w.id === "3000")!;
  await search.fill(phrase.word.toUpperCase());
  await expect(page.locator(".entry")).toContainText(phrase.word);
  await search.fill("3000");
  await page.locator(".entry").click();
  await expect(page.locator("dialog mark")).toHaveText(phrase.usage!);
  await page.getByText("자세히 보기").tap();
  await expect(page.getByRole("dialog")).toContainText(phrase.usage!);
  await button(page, "용례 듣기").tap();
  await expect(page.locator("body")).toHaveAttribute(
    "data-spoken-text",
    phrase.usage!,
  );
  await page.getByRole("dialog").getByRole("button", { name: "닫기" }).click();
  await expect(page.locator("body")).not.toHaveAttribute("data-spoken-text");
  await button(page, "즐겨찾기 추가").click();
  await button(page, "즐겨찾기").click();
  await search.fill("");
  await expect(page.locator(".entry")).toHaveCount(1);
  await button(page, "미학습").click();
  await expect(page.locator(".entry")).toHaveCount(20);
  await expect(page.getByText("단어 3,000개")).toBeVisible();
  await nav(page, "복습");
  await button(page, "DAY별 학습하기").tap();
  await expect(page.getByRole("dialog").locator(".day")).toHaveCount(150);
  await button(page, "DAY 001 학습하기").click();
  await expect(page.locator(".word")).toHaveText(words[0].word);
  await nav(page, "홈");
  await nav(page, "복습");
  await button(page, "DAY별 학습하기").tap();
  await button(page, "DAY 150 학습하기").click();
  await expect(page.locator(".word")).toHaveText(words[2980].word);
  for (let i = 1; i <= 14; i++) {
    await expect(button(page, "암기함")).toBeEnabled();
    await page.locator(".face").press("ArrowRight");
    await expect(page.locator(".word")).toHaveText(words[2980 + i].word);
  }
  await expect(page.locator(".example")).toContainText(
    words[2994].exampleEn ?? words[2994].usage!,
  );
  await noOverflow(page);
  if (process.env.CAPTURE)
    await page.screenshot({
      path: "tmp/" + browserName + "phrase.png",
      fullPage: true,
    });
  await nav(page, "홈");
  await nav(page, "설정");
  await page.getByLabel("학습 시작 순서").selectOption("2");
  await nav(page, "홈");
  await button(page, "오늘 학습 시작").click();
  await expect(page.locator(".studybar")).toContainText("DAY 002");
  await expect(page.locator(".word")).toHaveText(words[20].word);
  await noOverflow(page);
  await nav(page, "홈");
  await nav(page, "단어장");
  await expect(button(page, "전체")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("단어 3,000개")).toBeVisible();
  await button(page, "학습 중").tap();
  await expect(page.locator(".entry")).toHaveCount(14);
  await button(page, "전체").tap();
  const longest = words.reduce((a, b) =>
    a.word.length > b.word.length ? a : b,
  );
  const longestExample = words.reduce((a, b) =>
    (a.exampleEn?.length ?? 0) > (b.exampleEn?.length ?? 0) ? a : b,
  );
  for (const w of [longest, longestExample]) {
    await search.fill(w.id);
    await page.locator(".entry").first().click();
    await expect(page.locator("dialog mark").first()).toBeVisible();
    await page.getByText("자세히 보기").tap();
    await expect(page.getByRole("dialog")).toContainText(
      w.exampleEn ?? w.usage!,
    );
    await noOverflow(page);
    expect(
      await page
        .getByRole("dialog")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "닫기" })
      .click();
  }
});

test("rollover and due review are based on Seoul midnight", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-17T14:58:00Z") });
  await start(page);
  await button(page, "오늘 학습 시작").click();
  await button(page, "애매함").click();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "1",
  );
  await nav(page, "홈");
  await page.clock.fastForward(180000);
  await expect(page.locator(".big")).toContainText("0 / 20개");
  await expect(page.getByText("복습 대기", { exact: false })).toContainText(
    "1개",
  );
  await nav(page, "복습");
  await expect(button(page, "애매한 단어 1개")).toBeEnabled();
  await button(page, "복습 시작").click();
  await button(page, "암기함").click();
  await expect(page.getByText("복습 완료", { exact: true })).toBeVisible();
  await expect(page.getByText("1회", { exact: true })).toBeVisible();
  await page.getByText("홈으로 가기").click();
  await nav(page, "복습");
  await expect(button(page, "애매한 단어 0개")).toBeDisabled();
});

test("extra sets require a tap, resume after reload and keep tomorrow's goal", async ({
  page,
  browserName,
}) => {
  const words = orderedWords();
  await page.clock.install({ time: new Date("2026-12-17T14:55:00Z") });
  await start(page);
  const starts: string[] = [];
  page.on("request", (req) => {
    if (req.method() !== "PUT" || !req.url().endsWith("/api/study")) return;
    const body = req.postDataJSON();
    if (body.kind === "start" && body.mode === "new")
      starts.push(body.sessionId);
  });
  const grade = async (i: number) => {
    await expect(page.locator(".word")).toHaveText(words[i].word);
    await button(page, i === 0 ? "애매함" : "암기함").tap();
  };
  const next = button(page, "다음 20개 학습하기");
  await button(page, "오늘 학습 시작").tap();
  for (let i = 0; i < 20; i++) await grade(i);
  await expect(page.getByText("신규 학습 완료")).toBeVisible();
  await expect(next).toBeEnabled();
  await expect(page.locator(".shell")).toHaveAttribute(
    "data-pending-ratings",
    "0",
  );
  await page.reload();
  await expect(next).toBeVisible();
  await expect(button(page, "애매한 단어 1개 복습")).toBeVisible();
  await expect(page.locator(".word")).toHaveCount(0);
  expect(starts).toHaveLength(1);
  await noOverflow(page);
  if (process.env.CAPTURE)
    await page.screenshot({
      path: "tmp/" + browserName + "goal.png",
      fullPage: true,
    });
  await next.tap();
  await expect(page.locator(".studycount")).toContainText("추가 학습");
  await expect(page.locator(".studybar")).toContainText("DAY 002");
  await grade(20);
  await expect(page.locator(".word")).toHaveText(words[21].word);
  await nav(page, "홈");
  await expect(page.locator(".extra-count")).toHaveText("추가 1개");
  await page.reload();
  await expect(page.locator(".big")).toContainText("20 / 20개");
  await expect(page.locator(".ring")).toHaveText("100%");
  await expect(button(page, "추가 학습 이어하기")).toBeEnabled();
  await noOverflow(page);
  if (process.env.CAPTURE)
    await page.screenshot({
      path: "tmp/" + browserName + "extra.png",
      fullPage: true,
    });
  await button(page, "추가 학습 이어하기").tap();
  await expect(page.locator(".studycount b")).toHaveText("2");
  for (let i = 21; i < 40; i++) await grade(i);
  await expect(page.getByText("추가 학습 완료")).toBeVisible();
  await expect(next).toBeVisible();
  await page.getByText("홈으로 가기").tap();
  await expect(page.locator(".extra-count")).toHaveText("추가 20개");
  await expect(page.locator(".course")).toContainText("DAY 003");
  expect(starts).toHaveLength(2);
  await next.tap();
  await expect(page.locator(".word")).toHaveText(words[40].word);
  expect(new Set(starts).size).toBe(3);
  await grade(40);
  await expect(page.locator(".word")).toHaveText(words[41].word);
  await expect(page.locator(".shell")).toHaveAttribute(
    "data-pending-ratings",
    "0",
  );
  await nav(page, "홈");
  await expect(page.locator(".extra-count")).toHaveText("추가 21개");
  await page.clock.fastForward(360000);
  await expect(page.locator(".big")).toContainText("0 / 20개");
  await expect(page.locator(".extra-count")).toHaveCount(0);
  await button(page, "오늘 학습 시작").tap();
  await expect(page.locator(".word")).toHaveText(words[41].word);
  await expect(page.locator(".studycount")).toContainText("1 / 20");
});
