import { afterEach, expect, test, vi } from "vitest";
import { POST } from "../../app/api/examples/route";

const owner = "cdd055ce-2cef-4ecc-b2c0-e65becb0214d";
const rpc = vi.fn();
const cloud = vi.fn();
vi.mock("@/lib/word-notes", () => import("../../lib/word-notes"));
vi.mock("@/lib/server/supabase", () => ({
  identity: async () => ({ user: { id: owner }, db: { rpc } }),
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
  rpc.mockResolvedValue({ data: true, error: null });
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

test("only sends the word and optional gloss to Ollama Cloud after reserving a call", async () => {
  setup();
  cloud.mockResolvedValue(
    Response.json({
      message: { content: "```json\n" + JSON.stringify(example) + "\n```" },
    }),
  );
  const response = await send();
  expect(await response.json()).toEqual(example);
  expect(rpc).toHaveBeenCalledWith("reserve_voca_example");
  expect(cloud).toHaveBeenCalledTimes(1);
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
  });
  expect(init.body).not.toContain(owner);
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
    cloud.mockResolvedValueOnce(
      Response.json({ message: { content: JSON.stringify(reply) } }),
    );
    const input = { word, meaningKo: hint };
    expect(await (await send(input)).json()).toEqual(reply);
    const { messages } = JSON.parse(cloud.mock.calls[0][1].body);
    expect(JSON.parse(messages[1].content)).toEqual(input);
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
});

test("rejects incomplete or unrelated model output and never retries on failure", async () => {
  setup();
  for (const content of [
    "oops",
    JSON.stringify({ ...example, exampleEn: "I like reading." }),
    JSON.stringify({ ...example, translationKo: "English only." }),
  ]) {
    cloud.mockResolvedValueOnce(Response.json({ message: { content } }));
    expect(await (await send()).json()).toEqual({ error: "invalid_example" });
  }
  cloud.mockResolvedValueOnce(
    new Response("private provider message", { status: 429 }),
  );
  expect(await (await send()).json()).toEqual({ error: "provider" });
  expect(cloud).toHaveBeenCalledTimes(4);
});
