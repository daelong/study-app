import { test, expect, type Page } from "@playwright/test";
import { demo } from "../../lib/demo";
import { emptyProfile } from "../../lib/schema";
import { mockSpeech } from "./speech";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
async function sample(page: Page) {
  await page.goto("/");
  await button(page, "샘플 단어 10개로 체험하기").click();
  await button(page, "오늘 학습 시작").click();
  await expect(page.locator(".word")).toHaveText(demo.words[0].word);
}
async function width(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(0);
}
async function checkWordColumns(page: Page) {
  const rows = page.locator(".word-pair");
  await expect(rows.first()).toBeVisible();
  const aligned = await rows.evaluateAll((pairs) =>
    pairs.every((pair) => {
      const word = pair.querySelector('[lang="en"]')!.getBoundingClientRect();
      const meaning = pair
        .querySelector(".word-meaning")!
        .getBoundingClientRect();
      const row = pair.getBoundingClientRect();
      return (
        word.right + 16 <= meaning.left &&
        meaning.left >= row.left + row.width / 2 &&
        word.top < meaning.bottom &&
        meaning.top < word.bottom
      );
    }),
  );
  expect(aligned).toBe(true);
}
async function checkMeaningOnRight(page: Page) {
  const answer = page.locator(".example .answer").first();
  await expect(answer).toBeVisible();
  await expect(answer).toHaveCSS("text-align", "right");
  const gap = await answer.evaluate((element) => {
    const example = element.parentElement!.getBoundingClientRect();
    return element.getBoundingClientRect().left - (example.left + example.width / 2);
  });
  expect(gap).toBeGreaterThanOrEqual(-1);
}
async function shot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await width(page);
  if (process.env.CAPTURE)
    await page.screenshot({
      path: "tmp/" + name + ".png",
      animations: "disabled",
      fullPage: true,
    });
}
test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
async function grade(page: Page, ...picks: number[]) {
  for (const [index, pick] of picks.entries())
    await page.locator(".question fieldset").nth(index).locator("label").nth(pick).tap();
  await button(page, "채점하고 해설 보기").click();
  await expect(page.locator(".reason:visible")).toHaveCount(picks.length);
}

async function jump(page: Page, number: number, range = String(number)) {
  await page.locator(".practice-progress summary").click();
  await page.getByLabel("문제 번호").fill(String(number));
  await button(page, "이동").click();
  await expect(page.locator("summary strong")).toHaveText("문제 " + range);
}

test("grammar saves each question, and correcting a review keeps the original grade", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/");
  await button(page, "샘플 단어 10개로 체험하기").click();
  await page.getByRole("link", { name: "문법", exact: true }).click();
  await page.locator(".concept summary").click();
  await expect(page.locator(".grammar-example mark")).toHaveText("changes");
  await expect(page.locator(".syntax small")).toHaveText(["수식어", "주어", "동사", "목적어"]);
  await expect(button(page, "채점하고 해설 보기")).toBeDisabled();
  const related = page.locator(".related-grammar");
  await expect(related).toHaveCount(0);
  await grade(page, 0);
  await expect(page.locator(".reason")).toContainText("스케치북");
  await expect(related).toContainText("주어와 동사 찾기");
  await width(page);
  await page.reload();
  await expect(page.locator("label.miss input")).toBeChecked();
  await button(page, "오답 노트 1").click();
  await expect(related).toHaveCount(0);
  await grade(page, 1);
  await expect(related).toContainText("주어와 동사 찾기");
  await expect(page.locator(".reason")).toContainText("맞았어요");
  await button(page, "문법으로 돌아가기").click();
  await expect(button(page, "오답 노트 0")).toBeVisible();
  await expect(page.locator("label.miss input")).toBeChecked();
  await expect(page.getByText("정답 0개")).toBeVisible();
  await button(page, "다시 풀기").click();
  await grade(page, 1);
  await expect(page.getByText("정답 1개")).toBeVisible();
  await button(page, "다음 문제").click();
  await expect(page.locator("summary strong")).toHaveText("문제 2");
  await expect(page.locator("input:checked")).toHaveCount(0);
  await jump(page, 6);
  await expect(related).toHaveCount(0);
  await grade(page, 0);
  await expect(related).toContainText("주어와 동사 사이의 수식어");
  await expect(related.getByRole("link")).toHaveAttribute("href", "/grammar/concepts?lesson=16");
  await shot(page, browserName + "-grammar-related");
  await related.getByRole("link").click();
  await expect(page.locator("main")).toContainText("주어와 동사 사이의 수식어");
});

test("reading underlines both expressions even when opening the second shared question", async ({ page, browserName }) => {
  await page.goto("/");
  await button(page, "샘플 단어 10개로 체험하기").click();
  await page.getByRole("link", { name: "독해", exact: true }).click();
  const targets = page.locator(".passage u");
  await expect(targets).toHaveCount(0);
  await jump(page, 9, "8~9");
  await expect(targets).toHaveText(["read the entry back", "appendix"]);
  await expect(targets.first()).toHaveCSS("text-decoration-line", "underline");
  await page.locator(".passage").evaluate((passage) => passage.scrollIntoView({ block: "center" }));
  await expect(targets.last()).toBeInViewport();
  await width(page);
  if (process.env.CAPTURE)
    await page.screenshot({ path: "tmp/" + browserName + "-reading-targets.png" });
  await grade(page, 0, 0);
  await expect(targets).toHaveCount(2);
  await jump(page, 10);
  await expect(targets).toHaveCount(0);
});

test("grammar concepts navigate independently and link to the matching practice without grading", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/");
  await button(page, "샘플 단어 10개로 체험하기").click();
  await page.getByRole("link", { name: "문법", exact: true }).click();
  await page.getByRole("link", { name: "개념 공부" }).click();
  await expect(page).toHaveURL(/\/grammar\/concepts(\?lesson=1)?$/);
  await expect(page.getByRole("heading", { level: 1, name: "문법 개념" })).toBeVisible();
  const article = page.getByRole("article");
  const title = article.getByRole("heading", { level: 2 });
  await expect(title).toHaveText("주어와 동사 찾기");
  await expect(article.locator(".grammar-example mark")).toHaveText("changes");
  await expect(article.locator(".example-note")).toContainText("of birds");
  await article.getByText("다른 문장으로 구문 분석 연습").click();
  await expect(article.locator(".syntax")).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(0);
  await width(page);
  if (process.env.CAPTURE) await page.setViewportSize({ width: 390, height: 1280 });
  await shot(page, "grammar-concepts-mobile");
  await page.getByRole("link", { name: "다음 개념" }).click();
  await expect(page).toHaveURL(/\?lesson=2$/);
  await page.reload();
  await expect(title).toHaveText("주어 뒤에 오는 목적어");
  await expect(article.locator(".syntax")).toBeHidden();
  const practice = page.getByRole("link", { name: "관련 문제 풀기" });
  await expect(practice).toHaveCount(0);
  await page.getByRole("link", { name: "이전 개념" }).click();
  await practice.click();
  await expect(page).toHaveURL(/\/grammar\?question=1$/);
  await expect(page.locator(".practice-progress")).toContainText("0 / 20문제 완료");
  await expect(button(page, "채점하고 해설 보기")).toBeDisabled();
});

test("grammar concepts search the full index on mobile and keep the selected lesson on desktop", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/");
  await button(page, "샘플 단어 10개로 체험하기").click();
  await page.getByRole("link", { name: "문법", exact: true }).click();
  await page.getByRole("link", { name: "개념 공부" }).click();
  const search = page.getByRole("searchbox", { name: "개념 검색" });
  await page.locator("summary").filter({ hasText: "개념 목차" }).click();
  await search.fill("혼합 가정법");
  await width(page);
  await page.getByRole("link", { name: /혼합 가정법/ }).click();
  const title = page.getByRole("article").getByRole("heading", { level: 2 });
  await expect(title).toHaveText("혼합 가정법");
  await expect(page).toHaveURL(/\?lesson=98$/);
  await expect(page.locator(".example-note")).toContainText("accepted");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.reload();
  await expect(search).toBeVisible();
  await expect(title).toHaveText("혼합 가정법");
  await shot(page, "grammar-concepts-desktop");
  await search.fill("151");
  await expect(page.getByText("검색 결과가 없어요.")).toBeVisible();
  await search.fill("150");
  await page.getByRole("link", { name: /문장 구조 종합/ }).click();
  await expect(title).toHaveText("실전 점검 · 문장 구조 종합");
  await expect(page.getByRole("link", { name: "다음 개념" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "이전 개념" })).toBeVisible();
  await width(page);
});

test("reading grades a shared passage together and keeps both original results after review", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/");
  await button(page, "샘플 단어 10개로 체험하기").click();
  await page.getByRole("link", { name: "독해", exact: true }).click();
  const number = page.locator(".practice-progress summary strong");
  const questions = page.locator(".question fieldset");
  const submit = button(page, "채점하고 해설 보기");
  await expect(number).toHaveText("문제 1~2");
  await expect(page.locator(".passage")).toHaveCount(1);
  await expect(page.locator(".passage")).toContainText("sketchbook");
  await expect(questions).toHaveCount(2);
  for (const index of [0, 1])
    await expect(questions.nth(index).locator("input")).toHaveCount(4);
  await expect(submit).toBeDisabled();
  await questions.nth(1).locator("label").first().tap();
  await expect(submit).toBeDisabled();
  await expect(page.locator(".reason, .interpretation, label.correct, label.miss")).toHaveCount(0);
  await questions.first().locator("label").first().tap();
  await questions.first().locator("label").nth(1).tap();
  await expect(questions.locator("input:checked")).toHaveCount(2);
  await expect(submit).toBeEnabled();
  await expect(page.locator(".reason, .interpretation")).toHaveCount(0);
  await shot(page, "pair-reading-before");
  await submit.click();
  await expect(page.locator(".reason:visible")).toContainText(["맞았어요", "틀렸어요"]);
  await expect(page.locator(".practice-progress")).toContainText("2 / 20문제 완료");
  await shot(page, "pair-reading-after");
  await page.locator(".interpretation summary").click();
  await expect(page.locator(".interpretation p")).toContainText("지난봄");
  await width(page);
  await page.reload();
  await expect(questions.first().locator("label.correct input")).toBeChecked();
  await expect(questions.nth(1).locator("label.miss input")).toBeChecked();
  await button(page, "오답 노트 1").click();
  await expect(page.locator(".passage")).toContainText("sketchbook");
  await expect(page.locator(".reason, .interpretation, input:checked")).toHaveCount(0);
  await grade(page, 1, 2);
  await button(page, "독해로 돌아가기").click();
  await expect(button(page, "오답 노트 0")).toBeVisible();
  await expect(page.getByText("정답 1개")).toBeVisible();
  await expect(questions.nth(1).locator("label.miss input")).toBeChecked();
  await button(page, "다시 풀기").click();
  await expect(page.locator(".reason, .interpretation, input:checked")).toHaveCount(0);
  await expect(submit).toBeDisabled();
  await grade(page, 1, 2);
  await expect(page.getByText("정답 2개")).toBeVisible();
  await button(page, "다음 문제").click();
  await expect(number).toHaveText("문제 3");
  await expect(questions).toHaveCount(1);
  await jump(page, 7, "6~7");
  await expect(questions).toHaveCount(2);
  await button(page, "건너뛰기").click();
  await expect(number).toHaveText("문제 8~9");
  await button(page, "이전 문제").click();
  await expect(number).toHaveText("문제 6~7");
  await jump(page, 20);
  await grade(page, 1);
  await width(page);
  await button(page, "남은 문제 이어 풀기").click();
  await expect(page.locator("summary strong")).toHaveText("문제 3");
  await expect(page.getByText("문맥 어휘", { exact: true })).toBeVisible();
  await button(page, "건너뛰기").click();
  await expect(page.getByText("메신저 대화")).toBeVisible();
  await width(page);
});

test("reading resumes a partially graded passage without revealing its first explanation", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await button(page, "샘플 단어 10개로 체험하기").click();
  await page.getByRole("link", { name: "설정", exact: true }).click();
  const profile = emptyProfile();
  profile.settings.practiceAnswers = { 1: { reading: [1, ...Array(19).fill(null)] } };
  profile.settings.practiceNext = { reading: 2 };
  page.once("dialog", (d) => d.accept());
  await page.locator("input[type=file]").last().setInputFiles({
    name: "partial.backup.json", mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({
      schemaVersion: 1, datasetId: demo.datasetId, sourceSha256: demo.sourceSha256,
      profile, events: [], exportedAt: new Date().toISOString(),
    })),
  });
  await expect(page.getByRole("status")).toContainText("복원했어요");
  await page.getByRole("link", { name: "독해", exact: true }).click();
  await expect(page.locator(".practice-progress summary strong")).toHaveText("문제 1~2");
  await expect(page.locator(".question input").nth(1)).toBeChecked();
  await expect(page.locator(".reason, .interpretation, label.correct")).toHaveCount(0);
  await expect(button(page, "채점하고 해설 보기")).toBeDisabled();
  await shot(page, "pair-reading-desktop");
  await page.locator(".question").last().locator("label").nth(2).click();
  await button(page, "채점하고 해설 보기").click();
  await expect(page.locator(".reason")).toHaveCount(2);
  await expect(page.getByText("정답 2개")).toBeVisible();
});

test("saved scores and resume positions are independent and clear on reset", async ({ page }) => {
  await page.goto("/");
  await button(page, "샘플 단어 10개로 체험하기").click();
  const nav = (name: string) => page.getByRole("link", { name, exact: true }).click();
  await nav("독해");
  await grade(page, 1, 0);
  await nav("문법");
  await expect(page.getByRole("heading", { name: "문법 연습" })).toBeVisible();
  await jump(page, 12);
  await grade(page, 2);
  await nav("독해");
  await expect(page.getByRole("heading", { name: "독해 연습" })).toBeVisible();
  await expect(page.locator("summary strong")).toHaveText("문제 3");
  await expect(page.getByText("정답 1개")).toBeVisible();
  await nav("문법");
  await expect(page.getByRole("heading", { name: "문법 연습" })).toBeVisible();
  await expect(page.locator("summary strong")).toHaveText("문제 13");
  await button(page, "이전 문제").click();
  await expect(page.locator("fieldset input").nth(2)).toBeChecked();
  await nav("설정");
  page.once("dialog", (d) => d.accept());
  await button(page, "진도 초기화").click();
  await expect(page.getByRole("status")).toContainText("진도를 초기화");
  await page.reload();
  for (const subject of ["문법", "독해"]) {
    await nav(subject);
    await expect(page.getByRole("heading", { name: subject + " 연습" })).toBeVisible();
    await expect(page.locator("summary strong")).toHaveText(subject === "독해" ? "문제 1~2" : "문제 1");
    await expect(page.getByText("정답 0개")).toBeVisible();
    await expect(button(page, "채점하고 해설 보기")).toBeDisabled();
    await expect(page.locator("input:checked")).toHaveCount(0);
    await expect(button(page, "오답 노트 0")).toBeVisible();
  }
});

test("ten sample cards: show translations, swipe, navigate, resume and practise hard words", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() =>
    Object.defineProperty(window, "speechSynthesis", { value: undefined }),
  );
  await sample(page);
  const word = page.locator(".word");
  const face = page.locator(".face");
  await expect(page.locator(".example p[lang]")).toHaveText(demo.words[0].exampleEn!);
  await expect(page.locator(".example mark")).toHaveText("in my sketchbook");
  await expect(page.locator(".answer h2")).toHaveText("스케치북");
  await checkMeaningOnRight(page);
  await expect(page.locator(".answer h2 + p")).toContainText("내 스케치북에");
  await expect(page.locator(".answer p")).toHaveCSS("font-size", "14px");
  await expect(page.locator(".example p[lang] + .translation")).toHaveText(demo.words[0].translationKo!);
  await expect(page.locator(".controls button")).toHaveText([
    "이전",
    "애매함",
    "암기함",
  ]);
  await expect(button(page, "이전")).toBeDisabled();
  await expect(button(page, "뜻 보기")).toHaveCount(0);
  await expect(button(page, "다음")).toHaveCount(0);
  await expect(page.getByText(/개 평가 완료/)).toHaveCount(0);
  await button(page, "영어 발음 듣기").tap();
  await expect(page.getByRole("status")).toContainText("영어 발음");
  await button(page, "알림 닫기").click();
  await face.tap();
  await expect(page.locator(".translation")).toBeVisible();
  await page.locator(".flash").evaluate((card) => {
    for (const [type, x] of [
      ["touchstart", 285],
      ["touchend", 60],
    ] as const) {
      const e = new Event(type, { bubbles: true });
      Object.assign(e, {
        touches: [{ clientX: x, clientY: 150 }],
        changedTouches: [{ clientX: x, clientY: 150 }],
      });
      card.dispatchEvent(e);
    }
  });
  await expect(word).toHaveText(demo.words[1].word);
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "1",
  );
  await expect(page.locator(".translation")).toHaveText(demo.words[1].translationKo!);
  await button(page, "즐겨찾기 추가").tap();
  await expect(button(page, "즐겨찾기 해제")).toBeVisible();
  await page.reload();
  await expect(word).toHaveText(demo.words[1].word);
  await expect(button(page, "즐겨찾기 해제")).toBeVisible();
  await expect(page.locator(".translation")).toHaveText(demo.words[1].translationKo!);
  await button(page, "애매함").tap();
  await expect(word).toHaveText(demo.words[2].word);
  await button(page, "이전").click();
  await expect(word).toHaveText(demo.words[1].word);
  await expect(button(page, "애매함")).toHaveAttribute("aria-pressed", "true");
  await expect(button(page, "암기함")).toBeEnabled();
  await button(page, "이전").tap();
  await expect(word).toHaveText(demo.words[0].word);
  await expect(button(page, "이전")).toBeDisabled();
  await expect(button(page, "암기함")).toHaveAttribute("aria-pressed", "true");
  await button(page, "애매함").tap();
  await expect(word).toHaveText(demo.words[1].word);
  await button(page, "암기함").tap();
  await expect(word).toHaveText(demo.words[2].word);
  await page.reload();
  await expect(word).toHaveText(demo.words[2].word);
  await button(page, "이전").tap();
  await expect(button(page, "암기함")).toHaveAttribute("aria-pressed", "true");
  await button(page, "이전").tap();
  await expect(button(page, "애매함")).toHaveAttribute("aria-pressed", "true");
  await button(page, "애매함").tap();
  await button(page, "암기함").tap();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "2",
  );
  for (const i of [2, 3, 4, 5, 6, 7, 8, 9]) {
    await expect(word).toHaveText(demo.words[i].word);
    await expect(page.locator(".translation")).toHaveText(demo.words[i].translationKo!);
    await button(page, i === 3 ? "애매함" : "암기함").click();
  }
  await expect(page.getByText("신규 학습 완료")).toBeVisible();
  await expect(page.getByRole("link", { name: "문법 이어 풀기" })).toBeVisible();
  await expect(page.getByRole("link", { name: "독해 이어 풀기" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: /다음 .*개 학습하기/ }),
  ).toHaveCount(0);
  await expect(page.locator(".finish .good strong")).toHaveText("8");
  await button(page, "애매한 단어 2개 복습").click();
  await expect(word).toHaveText(demo.words[0].word);
  await page.reload();
  await expect(page.locator(".translation")).toHaveText(demo.words[0].translationKo!);
  await button(page, "암기함").tap();
  await expect(word).toHaveText(demo.words[3].word);
  await button(page, "애매함").tap();
  await expect(page.getByText("10 / 10")).toBeVisible();
  await expect(page.getByText("2회")).toBeVisible();
  await expect(button(page, "애매한 단어 1개 복습")).toBeEnabled();
  await page.getByText("홈으로 가기").click();
  await expect(page.getByText("모든 단어를 학습했어요!")).toBeVisible();
  expect(errors).toEqual([]);
});
test("local word and sentence playback respects speed, card actions and closing details", async ({
  page,
}) => {
  await mockSpeech(page);
  await sample(page);
  const body = page.locator("body");
  await button(page, "영어 발음 듣기").tap();
  await expect(body).toHaveAttribute("data-spoken-text", demo.words[0].word);
  await button(page, "예문 듣기").tap();
  await expect(body).toHaveAttribute(
    "data-spoken-text",
    demo.words[0].exampleEn!,
  );
  await expect(page.locator(".translation")).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "0",
  );
  await button(page, "예문 듣기 중지").tap();
  await expect(body).not.toHaveAttribute("data-spoken-text");
  await button(page, "예문 듣기").tap();
  await page.evaluate(() => window.dispatchEvent(new Event("finish-speech")));
  await expect(body).not.toHaveAttribute("data-spoken-text");
  await button(page, "예문 듣기").tap();
  await button(page, "암기함").tap();
  await expect(page.locator(".word")).toHaveText(demo.words[1].word);
  await expect(body).not.toHaveAttribute("data-spoken-text");
  await page.getByRole("link", { name: "홈", exact: true }).click();
  await page.getByRole("link", { name: "설정" }).click();
  await button(page, "0.8배").tap();
  await expect(button(page, "0.8배")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "단어장", exact: true }).click();
  await page.locator(".entry").first().tap();
  await checkMeaningOnRight(page);
  await button(page, "영어 발음 듣기").tap();
  await expect(body).toHaveAttribute("data-spoken", "en-US true 0.8");
  await button(page, "예문 듣기").tap();
  await expect(body).toHaveAttribute("data-spoken", "en-US true 0.8");
  await expect(body).toHaveAttribute(
    "data-spoken-text",
    demo.words[0].exampleEn!,
  );
  await button(page, "닫기").tap();
  await expect(body).not.toHaveAttribute("data-spoken-text");
});

test("media playback is requested only during speech and optional on unsupported devices", async ({
  page,
}) => {
  await mockSpeech(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "audioSession", {
      configurable: true,
      value: { type: "ambient" },
    });
  });
  await sample(page);
  const body = page.locator("body");
  const mode = () =>
    page.evaluate(() => Reflect.get(navigator, "audioSession").type);
  await expect.poll(mode).toBe("ambient");
  await button(page, "영어 발음 듣기").tap();
  await expect(body).toHaveAttribute("data-speech-mode", "playback");
  await expect.poll(mode).toBe("playback");
  await page.evaluate(() => window.dispatchEvent(new Event("finish-speech")));
  await expect.poll(mode).toBe("ambient");
  await button(page, "예문 듣기").tap();
  await expect.poll(mode).toBe("playback");
  await button(page, "예문 듣기 중지").tap();
  await expect.poll(mode).toBe("ambient");
  await button(page, "예문 듣기").tap();
  await page.evaluate(() =>
    window.dispatchEvent(new Event("interrupt-speech")),
  );
  await expect.poll(mode).toBe("ambient");
  await button(page, "예문 듣기").tap();
  await button(page, "암기함").tap();
  await expect.poll(mode).toBe("ambient");

  await page.evaluate(() =>
    Object.freeze(Reflect.get(navigator, "audioSession")),
  );
  await button(page, "영어 발음 듣기").tap();
  await expect(body).toHaveAttribute("data-speech-mode", "ambient");
  await expect(body).toHaveAttribute("data-spoken-text", demo.words[1].word);
  await button(page, "영어 발음 듣기 중지").tap();
  await page.evaluate(() => {
    Object.defineProperty(navigator, "audioSession", { value: undefined });
  });
  await button(page, "영어 발음 듣기").tap();
  await expect(body).toHaveAttribute("data-speech-mode", "unsupported");
  await expect(body).toHaveAttribute("data-spoken-text", demo.words[1].word);
});

test("mobile and desktop layout", async ({ page, browserName }) => {
  await page.goto("/");
  await expect(button(page, "Google로 로그인")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "9급 공무원 영어" }),
  ).toBeVisible();
  await expect(page.locator("input[type=file]")).toHaveCount(0);
  for (const [width, height] of [
    [360, 740],
    [390, 844],
    [430, 932],
    [1280, 820],
  ]) {
    await page.setViewportSize({ width, height });
    await shot(page, browserName + width);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await button(page, "샘플 단어 10개로 체험하기").click();
  await expect(button(page, "오늘 학습 시작")).toBeVisible();
  await shot(page, browserName + "home");
  await button(page, "오늘 학습 시작").click();
  await expect(page.locator(".word")).toBeVisible();
  await expect(page.locator(".translation")).toBeVisible();
  await expect(page.locator(".answer")).toBeVisible();
  await shot(page, browserName + "face");
  await page.getByRole("link", { name: "홈", exact: true }).click();
  await page.getByRole("link", { name: "설정" }).click();
  await button(page, "어둡게").click();
  await expect(page.locator(".shell")).toHaveAttribute("data-theme", "dark");
  await shot(page, browserName + "dark");
  await page.getByRole("link", { name: "단어장", exact: true }).click();
  await expect(page.locator(".listing")).toBeVisible();
  await expect(page.locator(".entry")).toHaveCount(10);
  await expect(page.getByRole("combobox")).toHaveCount(0);
  await expect(page.locator(".filters button")).toHaveText([
    "전체",
    "미학습",
    "학습 중",
    "애매함",
    "즐겨찾기",
  ]);
  for (const size of [320, 360, 390, 1280]) {
    await page.setViewportSize({ width: size, height: 844 });
    await width(page);
    await checkWordColumns(page);
    const tops = await page
      .locator(".filters button")
      .evaluateAll((buttons) =>
        buttons.map((el) => el.getBoundingClientRect().top),
      );
    expect(new Set(tops).size).toBe(1);
    if (process.env.CAPTURE && (size === 360 || size === 1280))
      await page.screenshot({
        path: "tmp/" + browserName + "words" + size + ".png",
        animations: "disabled",
      });
  }
  await button(page, "애매함").click();
  await expect(
    page.getByText("조건에 맞는 단어가 없어요.", { exact: false }),
  ).toBeVisible();
  await button(page, "조건 지우기").click();
  await expect(button(page, "전체")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".entry")).toHaveCount(10);
});

test("a failed write cannot advance a card or partially commit an event", async ({
  page,
}) => {
  await sample(page);
  await expect(button(page, "암기함")).toBeVisible();
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args: Parameters<typeof put>) {
      if (this.name === "profiles")
        throw new DOMException("Simulated", "QuotaExceededError");
      return put.apply(this, args);
    };
  });
  await button(page, "암기함").click();
  await expect(page.getByRole("status")).toContainText("저장하지 못했어요");
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "0",
  );
  await page.reload();
  await expect(button(page, "암기함")).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "0",
  );
  await button(page, "암기함").click();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "1",
  );
  await page.getByRole("link", { name: "홈", exact: true }).click();
  await expect(page.locator(".big")).toContainText("1 / 10개");
});
test("concurrent tabs cannot double rate the same card", async ({
  page,
  context,
}) => {
  await sample(page);
  await expect(button(page, "암기함")).toBeVisible();
  const other = await context.newPage();
  await other.goto("/study");
  await expect(button(other, "애매함")).toBeVisible();
  await button(page, "암기함").click();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "1",
  );
  await button(other, "애매함").click();
  await expect(other.getByRole("status")).toContainText("다른 탭");
  await expect(other.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "1",
  );
  await other.getByRole("link", { name: "홈", exact: true }).click();
  await expect(other.locator(".big")).toContainText("1 / 10개");
});

test("personal words stay outside DAY, support suggestions, editing and deletion", async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/");
  await button(page, "샘플 단어 10개로 체험하기").click();
  await page.getByRole("link", { name: "단어장", exact: true }).click();
  await page.locator(".entry").first().click();
  await button(page, "모르는 단어에 추가").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("영어 단어 또는 표현")).toHaveValue(
    "sketchbook",
  );
  await expect(dialog.getByLabel("뜻 선택")).toHaveValue("스케치북");
  await expect(dialog.getByLabel("영어 예문 선택")).toHaveValue(
    demo.words[0].exampleEn!,
  );
  await expect(dialog.getByLabel("한국어 해석 선택")).toHaveValue(
    demo.words[0].translationKo!,
  );
  await expect(
    dialog.getByRole("button", { name: "AI 예문 생성" }),
  ).toHaveCount(0);
  await expect(button(page, "저장")).toBeInViewport({ ratio: 0.99 });
  await shot(page, browserName + "-note-form");
  await button(page, "저장").click();
  await expect(page.locator(".note-card mark")).toHaveText("sketchbook");
  await button(page, "단어 등록").click();
  await dialog.getByLabel("영어 단어 또는 표현").fill(" SKETCHBOOK ");
  await expect(dialog.getByRole("alert")).toContainText("이미 등록");
  await expect(button(page, "저장")).toBeDisabled();
  await dialog.getByLabel("영어 단어 또는 표현").fill("serendipity");
  await page.touchscreen.tap(4, 370);
  await expect(dialog.getByLabel("영어 단어 또는 표현")).toHaveValue(
    "serendipity",
  );
  await expect(dialog.getByLabel("영어 예문 선택")).toHaveValue("");
  await button(page, "저장").click();
  await button(page, "serendipity 수정").click();
  await dialog.getByLabel("뜻 선택").fill("뜻밖의 행운");
  await page.mouse.click(4, 370);
  await expect(dialog.getByLabel("뜻 선택")).toHaveValue("뜻밖의 행운");
  await dialog.getByLabel("영어 예문 선택").fill("We met by pure serendipity.");
  await dialog
    .getByLabel("한국어 해석 선택")
    .fill("우리가 만난 건 순전히 뜻밖의 행운이었다.");
  await button(page, "저장").click();
  await expect(dialog).toHaveCount(0);
  const sketch = page.getByRole("group", { name: "sketchbook 암기 상태" });
  const hard = sketch.getByRole("button", { name: "애매함" });
  const good = sketch.getByRole("button", { name: "암기함" });
  await hard.click();
  await expect(hard).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".note-card h2")).toHaveText(["serendipity", "sketchbook"]);
  const filters = page.getByRole("group", { name: "모르는 단어 필터" });
  await filters.getByRole("button", { name: /애매함/ }).click();
  await expect(page.locator(".note-card")).toHaveCount(1);
  await good.click();
  await expect(page.locator(".note-card")).toHaveCount(0);
  await filters.getByRole("button", { name: /암기함/ }).click();
  await expect(good).toHaveAttribute("aria-pressed", "true");
  await good.click();
  await expect(page.locator(".note-card")).toHaveCount(0);
  await filters.getByRole("button", { name: /전체/ }).click();
  await expect(good).toHaveAttribute("aria-pressed", "false");
  await hard.click();
  await expect(hard).toHaveAttribute("aria-pressed", "true");
  await shot(page, browserName + "-notes");
  await checkWordColumns(page);
  await button(page, "단어 등록").click();
  await button(page, "닫기").click();
  await expect(dialog).toHaveCount(0);
  await button(page, "DAY 단어").click();
  await expect(page.locator(".entry")).toHaveCount(10);
  await page.getByRole("searchbox").fill("serendipity");
  await expect(page.locator(".entry")).toHaveCount(0);
  await page.getByRole("link", { name: "홈", exact: true }).click();
  await expect(page.locator(".big")).toContainText("0 / 10개");
  await page.getByRole("link", { name: "설정", exact: true }).click();
  page.once("dialog", (d) => d.accept());
  await button(page, "진도 초기화").click();
  await expect(page.getByRole("status")).toContainText("진도를 초기화");
  await page.reload();
  await page.getByRole("link", { name: "단어장", exact: true }).click();
  await button(page, "모르는 단어 2").click();
  await expect(hard).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("searchbox").fill("뜻밖");
  await expect(page.locator(".note-card")).toHaveCount(1);
  await expect(page.locator(".note-card mark")).toHaveText("serendipity");
  await button(page, "serendipity 수정").click();
  page.once("dialog", (d) => d.accept());
  await button(page, "단어 삭제").click();
  await expect(button(page, "모르는 단어 1")).toBeVisible();
  await expect(page.locator(".note-card")).toContainText("sketchbook");
  await button(page, "단어 등록").click();
  await dialog
    .getByLabel("영어 단어 또는 표현")
    .fill("intergovernmental cooperation");
  await dialog
    .getByLabel("뜻 선택")
    .fill("정부 간 협력, 지방자치단체 사이의 협력");
  await button(page, "저장").click();
  await expect(page.locator(".note-card")).toHaveCount(2);
  const longNote = page.locator(".note-card").first();
  const word = await longNote.getByRole("heading").boundingBox();
  const meaning = await longNote.locator(".word-meaning").boundingBox();
  expect(meaning!.x).toBeGreaterThan(page.viewportSize()!.width / 2);
  expect(meaning!.y).toBeGreaterThan(word!.y + word!.height);
  await shot(page, browserName + "-long-notes");
});
