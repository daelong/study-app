import { test, expect, type Locator, type Page } from "@playwright/test";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

async function start(page: Page, screen?: string) {
  await page.goto("/");
  await button(page, "샘플 단어 10개로 체험하기").click();
  if (screen)
    await page.getByRole("link", { name: screen, exact: true }).click();
  else await button(page, "오늘 학습 시작").click();
}

async function hold(page: Page, target: Locator) {
  await target.scrollIntoViewIfNeeded();
  const box = (await target.boundingBox())!;
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  const menu = page.getByRole("dialog", { name: "영어 선택" });
  if (page.context().browser()?.browserType().name() === "chromium") {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    await expect(menu).toBeVisible();
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await cdp.detach();
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await expect(menu).toBeVisible();
    await page.mouse.up();
  }
  await expect(menu).toBeVisible();
}

test.describe("touch selection", () => {
  test.use({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
    isMobile: true,
  });

  test("registers the pressed word with its sentence without rating or duplicating", async ({
    page,
    browserName,
  }) => {
    await start(page);
    let requests = 0;
    await page.route("**/api/examples", (route) => {
      requests++;
      return route.abort();
    });
    const word = page
      .locator(".example")
      .getByText("lighthouse", { exact: true });
    await hold(page, word);
    await expect(page.locator(".pick-preview")).toHaveText("lighthouse");
    await button(page, "모르는 단어로 등록").tap();
    const editor = page.getByRole("dialog", { name: "모르는 단어 등록" });
    await expect(editor.getByLabel("영어 단어 또는 표현")).toHaveValue(
      "lighthouse",
    );
    await expect(editor.getByLabel("영어 예문 선택")).toHaveValue(
      "I drew a tiny lighthouse in my sketchbook.",
    );
    await editor.getByLabel("뜻 선택").fill("등대");
    await page.keyboard.press("ArrowRight");
    await button(page, "저장").tap();
    await expect(page.locator(".word")).toHaveText("sketchbook");
    await expect(page.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "0",
    );
    await hold(page, word);
    await button(page, "선택한 부분 해석").tap();
    await expect(page.locator(".pick-result")).toContainText("등대");
    await expect(button(page, "등록한 단어 수정")).toBeVisible();
    await button(page, "닫기").tap();
    await hold(
      page,
      page.locator(".example mark").getByText("my", { exact: true }),
    );
    await button(page, "구간 선택").tap();
    const words = page.locator(".pick-words");
    await words.getByText("sketchbook", { exact: true }).tap();
    await words.getByText("in", { exact: true }).tap();
    await expect(page.locator(".pick-preview")).toHaveText("in my sketchbook");
    await button(page, "선택한 부분 해석").tap();
    await expect(page.locator(".pick-result")).toContainText("내 스케치북에");
    if (process.env.CAPTURE)
      await page.screenshot({ path: "tmp/" + browserName + "-selection.png" });
    await button(page, "문장 전체").tap();
    await button(page, "선택한 부분 해석").tap();
    await expect(page.locator(".pick-result")).toContainText(
      "나는 스케치북에 작은 등대를 그렸다.",
    );
    expect(requests).toBe(0);
    await button(page, "닫기").tap();
    await page.getByRole("link", { name: "홈", exact: true }).click();
    await page.getByRole("link", { name: "단어장", exact: true }).click();
    await button(page, "모르는 단어 1").click();
    await expect(page.locator(".note-card")).toContainText("등대");
  });

  test("holding a word inside a context underline picks the right offset", async ({ page }) => {
    await start(page, "독해");
    await page.locator(".practice-progress summary").click();
    await page.getByLabel("문제 번호").fill("3");
    await button(page, "이동").click();
    const target = page.locator(".passage u");
    await expect(target).toHaveText("secure your reservation");
    await hold(page, target.getByText("reservation", { exact: true }));
    await expect(page.locator(".pick-preview")).toHaveText("reservation");
    await button(page, "모르는 단어로 등록").tap();
    await expect(page.getByLabel("영어 단어 또는 표현")).toHaveValue("reservation");
  });

  test("translates just the pressed reading sentence and keeps the quiz unchanged", async ({
    page,
    browserName,
  }) => {
    await start(page, "독해");
    await hold(
      page,
      page.locator(".passage").getByText("quality", { exact: true }),
    );
    await button(page, "문장 전체").tap();
    await expect(page.locator(".pick-preview")).toHaveText(
      "The problem was not the quality of the drawings.",
    );
    await button(page, "선택한 부분 해석").tap();
    await expect(page.locator(".pick-result")).toContainText(
      "그림의 완성도가 문제는 아니었다.",
    );
    if (process.env.CAPTURE)
      await page.screenshot({ path: "tmp/" + browserName + "-sentence.png" });
    await button(page, "닫기").tap();
    const choice = page.locator("fieldset").first().locator("label").first();
    await hold(page, choice.getByText("birds", { exact: true }));
    await expect(page.locator("input:checked")).toHaveCount(0);
    await button(page, "닫기").tap();
    await choice.tap();
    await expect(page.locator("input:checked")).toHaveCount(1);
  });

  test("a known phrase in reading uses the course gloss without sending a request", async ({
    page,
  }) => {
    await start(page, "독해");
    await hold(
      page,
      page.locator(".passage").getByText("daybreak", { exact: true }),
    );
    await button(page, "구간 선택").tap();
    await page.locator(".pick-words").getByText("at", { exact: true }).tap();
    await page
      .locator(".pick-words")
      .getByText("daybreak", { exact: true })
      .tap();
    await button(page, "선택한 부분 해석").tap();
    await expect(page.locator(".pick-result")).toContainText("동이 틀 무렵에");
  });

  test("the grammar example keeps its emphasis and supports sentence translation", async ({
    page,
  }) => {
    await start(page, "문법");
    await page.locator(".concept summary").click();
    await hold(
      page,
      page.locator(".grammar-example mark [data-offset]").first(),
    );
    await button(page, "문장 전체").tap();
    await button(page, "선택한 부분 해석").tap();
    await expect(page.locator(".pick-result")).toContainText(
      "새의 수는 계절에 따라 달라진다.",
    );
  });

  test("holds a headword, preserves regular taps and returns to the word detail", async ({
    page,
  }) => {
    await start(page, "단어장");
    const entry = page.locator(".entry").first();
    const word = entry.locator("[data-offset]").first();
    await hold(page, word);
    await expect(page.getByRole("dialog")).toHaveCount(1);
    await button(page, "닫기").tap();
    await word.tap();
    const detail = page.getByRole("dialog");
    await expect(detail.locator(".example")).toBeVisible();
    await hold(page, detail.locator(".example mark [data-offset]").first());
    await button(page, "표현").tap();
    await button(page, "모르는 단어로 등록").tap();
    await expect(page.locator(".note-editor input").first()).toHaveValue(
      "in my sketchbook",
    );
    await page.keyboard.press("Escape");
    await expect(page.locator(".modal[open]")).toHaveCount(1);
    await expect(detail.locator(".example")).toBeVisible();
  });
});

test("desktop dragging across an emphasis boundary opens only the chosen range", async ({
  page,
}) => {
  await start(page);
  const before = page
    .locator(".example")
    .getByText("lighthouse", { exact: true });
  const after = page.locator(".example mark").getByText("my", { exact: true });
  const a = (await before.boundingBox())!,
    b = (await after.boundingBox())!;
  await page.mouse.move(a.x + 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width - 2, b.y + b.height / 2, { steps: 16 });
  await page.mouse.up();
  await expect(page.locator(".pick-preview")).toHaveText("lighthouse in my");
});
