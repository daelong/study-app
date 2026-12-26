import { afterEach, expect, test, vi } from "vitest";
import { POST } from "../../app/api/examples/route";
import { examDocuments } from "../../lib/server/exam-corpus";
import { vectorSearch } from "../../lib/server/exam-vector";

const owner = "cdd055ce-2cef-4ecc-b2c0-e65becb0214d";
const rpc = vi.fn();
const cloud = vi.fn();
vi.mock("@/lib/word-notes", () => import("../../lib/word-notes"));
vi.mock("@/lib/server/ollama", () => import("../../lib/server/ollama"));
vi.mock("../../lib/server/exam-vector", () => ({ vectorSearch: vi.fn() }));
vi.mock("@/lib/server/supabase", () => ({
  identity: async () => ({ user: { id: owner }, db: { rpc, token: "db-only" } }),
  validOrigin: () => true,
  json: (data: unknown, status = 200) => Response.json(data, { status }),
}));

function send(patch = {}) {
  return POST(
    new Request("http://localhost/api/examples", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        owner,
        word: "abide by",
        meaningKo: "준수하다",
        ...patch,
      }),
    }),
  );
}
const example = {
  exampleEn: "All visitors must abide by the city park rules.",
  translationKo: "모든 방문객은 도시공원 규칙을 준수해야 한다.",
  meaningKo: "준수하다",
};
function setup() {
  vi.stubEnv("OLLAMA_API_KEY", "test-only");
  vi.stubEnv("OLLAMA_MODEL", "");
  vi.stubGlobal("fetch", cloud);
  vi.mocked(vectorSearch).mockResolvedValue([]);
  rpc.mockResolvedValue({ data: true, error: null });
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

function replyWith(value: unknown) {
  cloud.mockResolvedValueOnce(
    Response.json({
      message: { content: "```json\n" + JSON.stringify(value) + "\n```" },
    }),
  );
}

function modelInput(call: number) {
  const body = JSON.parse(cloud.mock.calls[call][1].body);
  return JSON.parse(body.messages[1].content);
}

test("unavailable vectors retain lexical notes and a fresh review without account data", async () => {
  setup();
  replyWith(example);
  replyWith(example);
  const response = await send();
  expect(await response.json()).toEqual({
    ...example,
    review: {
      changed: [],
      references: ["2026 지방직 D형 10번 · 이메일"],
      styleOnly: false,
    },
  });
  expect(rpc).toHaveBeenCalledTimes(1);
  expect(rpc).toHaveBeenCalledWith("reserve_voca_example");
  expect(cloud).toHaveBeenCalledTimes(2);
  const [url, init] = cloud.mock.calls[0];
  expect(url).toBe("https://ollama.com/api/chat");
  expect(init.headers.Authorization).toBe("Bearer test-only");
  const body = JSON.parse(init.body);
  expect(body.model).toBe("gemma4:31b");
  expect(body.messages.map((m: { role: string }) => m.role)).toEqual([
    "system",
    "user",
  ]);
  const prompt = body.messages[0].content;
  expect(prompt).toContain("Grade 9 civil service English");
  expect(prompt).toContain("requested Korean sense");
  expect(prompt).toContain("work email");
  expect(prompt).toContain("8-16 words");
  expect(prompt).toContain("negation");
  expect(JSON.parse(body.messages[1].content)).toEqual({
    word: "abide by",
    meaningKo: "준수하다",
    context: {
      styleOnly: false,
      notes: [
        {
          reference: "2026 지방직 D형 10번 · 이메일",
          clue: expect.stringContaining("도서관"),
        },
      ],
    },
  });
  const reviewInit = cloud.mock.calls[1][1];
  const second = JSON.parse(reviewInit.body);
  expect(reviewInit.signal).toBe(init.signal);
  expect(second.options.temperature).toBe(0);
  expect(second.messages[0].content).toContain("independent bilingual editor");
  expect(JSON.parse(second.messages[1].content)).toEqual({
    word: "abide by",
    meaningKo: "준수하다",
    draft: example,
  });
  for (const call of [init, reviewInit]) {
    expect(call.body).not.toContain(owner);
    expect(call.body).not.toContain("test-only");
    expect(call.redirect).toBe("error");
    expect(call.cache).toBe("no-store");
  }
});

test("one reservation covers semantic retrieval, reranking, generation and review", async () => {
  setup();
  const input = { word: "adhere to", meaningKo: "" };
  const final = { ...example, exampleEn: "All visitors must adhere to the city park rules." };
  const ids = examDocuments.map((doc) => doc.id);
  vi.mocked(vectorSearch).mockResolvedValueOnce([ids[0], ids[69], ...ids.slice(1, 8)]);
  replyWith({ id: 1 });
  replyWith(final);
  replyWith(final);
  const response = await send(input);
  const reference = "2026 지방직 D형 10번 · 이메일";
  expect(await response.json()).toMatchObject({
    ...final,
    review: { styleOnly: false, references: [reference] },
  });
  expect(vectorSearch).toHaveBeenCalledWith({ rpc, token: "db-only" }, "adhere to", ids, cloud.mock.calls[0][1].signal);
  expect(rpc.mock.calls).toEqual([["reserve_voca_example"]]);
  expect(cloud).toHaveBeenCalledTimes(3);
  const payloads = cloud.mock.calls.map((_, i) => modelInput(i));
  expect(payloads[0].candidates).toHaveLength(4);
  expect(payloads[0].candidates[1].clue).toContain("도서관");
  expect(payloads[1].context.notes).toEqual([{ reference, clue: expect.stringContaining("도서관") }]);
  expect(payloads[2]).toEqual({ ...input, draft: final });
  expect(JSON.stringify(payloads)).not.toContain(owner);
  expect(JSON.stringify(payloads)).not.toContain("test-only");
  expect(JSON.stringify(payloads)).not.toContain("db-only");
  expect(JSON.stringify(payloads)).not.toContain(ids[69]);
});

test("the Korean sense enters both search channels and only the selected clue reaches generation", async () => {
  setup();
  const input = { word: "address", meaningKo: "주소" };
  const final = {
    meaningKo: input.meaningKo,
    exampleEn: "Please provide your mailing address to receive the printed notice.",
    translationKo: "인쇄된 안내문을 받으려면 우편 주소를 알려 주세요.",
  };
  const ids = examDocuments.map((doc) => doc.id);
  vi.mocked(vectorSearch).mockResolvedValueOnce([ids[0], ids[26]]);
  replyWith({ id: 0 });
  replyWith(final);
  replyWith(final);
  expect((await (await send(input)).json()).review.references).toEqual(["2025 지방직 B형 7번 · 내용 일치"]);
  expect(vi.mocked(vectorSearch).mock.calls[0][1]).toBe("address 주소");
  expect(modelInput(0).candidates[0].clue).toContain("우편");
  expect(modelInput(0).candidates).toContainEqual(expect.objectContaining({ clue: expect.stringContaining("시의회") }));
  expect(modelInput(1).context.notes).toHaveLength(1);
  expect(modelInput(1).context.notes[0].clue).toContain("우편");
});

test("reranking can reject all neighbors and cannot supply a reference or an unlisted ID", async () => {
  setup();
  vi.mocked(vectorSearch).mockResolvedValue([examDocuments[0].id]);
  replyWith({ id: null });
  replyWith(example);
  replyWith(example);
  expect((await (await send()).json()).review.styleOnly).toBe(true);
  expect(modelInput(1).context.styleOnly).toBe(true);
  replyWith({ id: 99 });
  expect(await (await send()).json()).toEqual({ error: "invalid_example" });
  replyWith({ id: 0, reference: "invented" });
  expect((await send()).status).toBe(502);
  expect(cloud).toHaveBeenCalledTimes(5);
});

test.each([
  {
    word: "charge",
    hint: "요금을 부과하다",
    meaningKo: "요금을 부과하다",
    exampleEn:
      "The library will not charge a fee if you return the book today.",
    translationKo: "오늘 책을 반납하면 도서관은 요금을 부과하지 않습니다.",
  },
  {
    word: "charge",
    hint: "충전하다",
    meaningKo: "충전하다",
    exampleEn:
      "Please charge the scanner before the mobile clinic opens tomorrow.",
    translationKo: "내일 이동 진료소가 문을 열기 전에 스캐너를 충전해 주세요.",
  },
  {
    word: "take effect",
    hint: "",
    meaningKo: "시행되다",
    exampleEn: "The revised parking rules will take effect on Monday.",
    translationKo: "개정된 주차 규정은 월요일부터 시행됩니다.",
  },
])(
  "keeps the sense hint separate from instructions for $word ($hint)",
  async ({ word, hint, ...reply }) => {
    setup();
    replyWith(reply);
    replyWith(reply);
    const input = { word, meaningKo: hint };
    expect(await (await send(input)).json()).toMatchObject(reply);
    const { messages } = JSON.parse(cloud.mock.calls[0][1].body);
    expect(JSON.parse(messages[1].content)).toMatchObject(input);
    if (hint) expect(messages[0].content).not.toContain(hint);
  },
);

test("no paid calls with invalid requests, missing keys or unavailable quota", async () => {
  setup();
  expect((await send({ word: "" })).status).toBe(400);
  expect((await send({ model: "other" })).status).toBe(400);
  expect((await send({ owner: crypto.randomUUID() })).status).toBe(401);
  vi.stubEnv("OLLAMA_API_KEY", "");
  expect((await send()).status).toBe(503);
  expect(rpc).not.toHaveBeenCalled();
  vi.stubEnv("OLLAMA_API_KEY", "test-only");
  rpc.mockResolvedValueOnce({ data: false });
  expect((await send()).status).toBe(429);
  rpc.mockResolvedValueOnce({ error: {} });
  expect((await send()).status).toBe(503);
  expect(cloud).not.toHaveBeenCalled();
  expect(vectorSearch).not.toHaveBeenCalled();
});

test("rejects malformed drafts and never retries on failure", async () => {
  setup();
  for (const content of [
    "oops",
    JSON.stringify({ ...example, translationKo: "English only." }),
  ]) {
    cloud.mockResolvedValueOnce(Response.json({ message: { content } }));
    expect(await (await send()).json()).toEqual({ error: "invalid_example" });
  }
  cloud.mockResolvedValueOnce(
    new Response("private provider message", { status: 429 }),
  );
  expect(await (await send()).json()).toEqual({ error: "provider" });
  expect(cloud).toHaveBeenCalledTimes(3);
});

test("returns only the corrected meaning, English and Korean after a flawed draft", async () => {
  setup();
  replyWith({
    meaningKo: "포기하다",
    exampleEn: "The museum waives the fee for visitors under eighteen.",
    translationKo: "박물관은 18세 이하 방문객의 입장료를 면제한다.",
  });
  const corrected = {
    meaningKo: "면제하다",
    exampleEn: "The museum will waive the fee for visitors under eighteen.",
    translationKo: "박물관은 18세 미만 방문객의 입장료를 면제할 예정이다.",
  };
  replyWith(corrected);
  expect(await (await send({ word: "waive", meaningKo: "" })).json()).toEqual({
    ...corrected,
    review: {
      changed: ["meaningKo", "exampleEn", "translationKo"],
      references: ["2025 지방직 B형 12번 · 내용 불일치"],
      styleOnly: false,
    },
  });
  expect(cloud).toHaveBeenCalledTimes(2);
});

test("a failed review never leaks the draft or triggers more paid calls", async () => {
  setup();
  const badReviews = [
    {},
    { ...example, exampleEn: "They abide by rules." },
    {
      ...example,
      exampleEn:
        "Only authorized personnel may enter the building after midnight.",
    },
    { ...example, exampleEn: "We abide by rules and they abide by rules too." },
    {
      ...example,
      exampleEn:
        "All visitors must abide by the city park rules and obey all signs from the park service before entering.",
    },
    { ...example, translationKo: "English only" },
    {
      ...example,
      translationKo: "방문객은 next month까지 규칙을 따라야 한다.",
    },
    { ...example, explanation: "Unrequested feedback" },
    null,
  ];
  for (const bad of badReviews) {
    replyWith(example);
    if (bad) replyWith(bad);
    else
      cloud.mockResolvedValueOnce(
        new Response("private provider error", { status: 500 }),
      );
    const response = await send();
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: "review_failed" });
  }
  expect(rpc).toHaveBeenCalledTimes(badReviews.length);
  expect(cloud).toHaveBeenCalledTimes(badReviews.length * 2);
});

test("blocks an editor that adds a stricter time limit when restoring the target phrase", async () => {
  setup();
  const input = { word: "be eligible for", meaningKo: "자격이 있다" };
  const draft = {
    ...input,
    exampleEn:
      "Only residents who have lived here for a year are eligible for the grant.",
    translationKo: "이곳에 1년 동안 거주한 주민만 보조금을 받을 자격이 있다.",
  };
  const corrected = {
    meaningKo: draft.meaningKo,
    exampleEn:
      "Only residents who have lived here for a year will be eligible for the grant.",
    translationKo: draft.translationKo,
  };
  const initial = { ...corrected, exampleEn: draft.exampleEn };
  replyWith(initial);
  replyWith({
    ...corrected,
    exampleEn: corrected.exampleEn.replace("for a year", "for over a year"),
  });
  expect(await (await send(input)).json()).toEqual({ error: "review_failed" });
  replyWith(initial);
  replyWith(corrected);
  expect(await (await send(input)).json()).toMatchObject({
    ...corrected,
    review: { changed: ["exampleEn"] },
  });
});

test("a translation sends just the selected text for one authenticated, quota-limited call", async () => {
  setup();
  const request = (text: string, user = owner) =>
    POST(
      new Request("http://localhost/api/examples", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "translate", owner: user, text }),
      }),
    );
  for (const bad of [" ", "가나다", "a".repeat(401)])
    expect((await request(bad)).status).toBe(400);
  expect((await request("tiny", crypto.randomUUID())).status).toBe(401);
  expect(rpc).not.toHaveBeenCalled();
  const result = { translationKo: "작은 등대" };
  replyWith(result);
  expect(await (await request("a tiny lighthouse")).json()).toEqual(result);
  expect(vectorSearch).not.toHaveBeenCalled();
  expect(rpc).toHaveBeenCalledTimes(1);
  expect(rpc).toHaveBeenCalledWith("reserve_voca_example");
  expect(cloud).toHaveBeenCalledTimes(1);
  const body = JSON.parse(cloud.mock.calls[0][1].body);
  expect(JSON.parse(body.messages[1].content)).toEqual({
    text: "a tiny lighthouse",
  });
  expect(JSON.stringify(body)).not.toContain(owner);
  rpc.mockResolvedValueOnce({ data: false });
  expect((await request("tiny")).status).toBe(429);
  expect(cloud).toHaveBeenCalledTimes(1);
  replyWith({ translationKo: "English only" });
  const invalid = await request("lighthouse");
  expect(invalid.status).toBe(502);
  expect(await invalid.json()).toEqual({ error: "invalid_example" });
  expect(cloud).toHaveBeenCalledTimes(2);
});

test("a missing gloss uses one quota slot and only the word and English context", async () => {
  setup();
  const word = "demonstration";
  const exampleEn = "The health center has opened its demonstration kitchen to neighborhood groups.";
  const request = (context = exampleEn) =>
    send({ action: "meaning", word, exampleEn: context, meaningKo: undefined });
  expect((await request("a".repeat(401))).status).toBe(400);
  expect(rpc).not.toHaveBeenCalled();
  replyWith({ meaningKo: "시범" });
  expect(await (await request()).json()).toEqual({ meaningKo: "시범" });
  expect(modelInput(0)).toEqual({ word, exampleEn });
  expect(rpc).toHaveBeenCalledTimes(1);
  expect(cloud).toHaveBeenCalledTimes(1);
  rpc.mockResolvedValueOnce({ data: false });
  expect((await request()).status).toBe(429);
  expect(cloud).toHaveBeenCalledTimes(1);
  replyWith({ meaningKo: "English only" });
  expect((await request("")).status).toBe(502);
});
