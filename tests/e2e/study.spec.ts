import { test, expect, type Page } from "@playwright/test";
import { demo } from "../../lib/demo";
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
test("ten sample cards: hide, swipe, navigate, resume, deduplicate and practise hard words", async ({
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
  await expect(page.locator(".answer")).toHaveCount(0);
  await expect(
    page.getByText(demo.words[0].meaningsKo[0], { exact: true }),
  ).toHaveCount(0);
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
  await expect(face).toHaveAttribute("aria-expanded", "false");
  await button(page, "알림 닫기").click();
  await page.locator(".prompt").tap();
  await expect(page.locator(".answer h2")).toHaveText("내 스케치북에");
  await expect(page.locator(".translation")).toHaveText(demo.words[0].translationKo!);
  await face.tap();
  await expect(face).toHaveAttribute("aria-expanded", "false");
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
  await face.press("Space");
  await expect(face).toHaveAttribute("aria-expanded", "true");
  await button(page, "즐겨찾기 추가").tap();
  await expect(button(page, "즐겨찾기 해제")).toBeVisible();
  await page.reload();
  await expect(word).toHaveText(demo.words[1].word);
  await expect(button(page, "즐겨찾기 해제")).toBeVisible();
  await expect(face).toHaveAttribute("aria-expanded", "true");
  await button(page, "애매함").tap();
  await expect(word).toHaveText(demo.words[2].word);
  await button(page, "이전").click();
  await expect(word).toHaveText(demo.words[1].word);
  await expect(button(page, "애매함")).toHaveAttribute("aria-pressed", "true");
  await expect(button(page, "암기함")).toBeDisabled();
  await button(page, "이전").tap();
  await expect(word).toHaveText(demo.words[0].word);
  await expect(button(page, "이전")).toBeDisabled();
  await expect(button(page, "암기함")).toHaveAttribute("aria-pressed", "true");
  await button(page, "암기함").tap();
  await button(page, "애매함").tap();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "2",
  );
  for (const i of [2, 3, 4, 5, 6, 7, 8, 9]) {
    await expect(word).toHaveText(demo.words[i].word);
    await expect(face).toHaveAttribute("aria-expanded", "false");
    await page.locator(".face").click();
    await button(page, i === 3 ? "애매함" : "암기함").click();
  }
  await expect(page.getByText("신규 학습 완료")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /다음 .*개 학습하기/ }),
  ).toHaveCount(0);
  await expect(page.locator(".finish .good strong")).toHaveText("8");
  await button(page, "애매한 단어 2개 복습").click();
  await expect(word).toHaveText(demo.words[1].word);
  await page.reload();
  await page.locator(".face").tap();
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
  const face = page.locator(".face");
  await button(page, "영어 발음 듣기").tap();
  await expect(body).toHaveAttribute("data-spoken-text", demo.words[0].word);
  await expect(face).toHaveAttribute("aria-expanded", "false");
  await face.tap();
  await button(page, "예문 듣기").tap();
  await expect(body).toHaveAttribute(
    "data-spoken-text",
    demo.words[0].exampleEn!,
  );
  await expect(face).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "0",
  );
  await button(page, "예문 듣기 중지").tap();
  await expect(body).not.toHaveAttribute("data-spoken-text");
  await button(page, "예문 듣기").tap();
  await page.evaluate(() => window.dispatchEvent(new Event("finish-speech")));
  await button(page, "예문 듣기").tap();
  await face.tap();
  await expect(body).not.toHaveAttribute("data-spoken-text");
  await face.tap();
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
  await page.locator(".face").tap();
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
  await shot(page, browserName + "face");
  await page.locator(".face").click();
  await expect(page.locator(".answer")).toBeVisible();
  await shot(page, browserName + "open");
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
  await page.locator(".face").click();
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
  await page.locator(".face").click();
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
