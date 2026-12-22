import { afterEach, expect, test, vi } from "vitest";
import { GET, POST } from "../../app/api/exam/route";
import { POST as download } from "../../app/api/exam/export/route";
import { examKinds, examSet } from "../../lib/ai-practice";
import { examPassages, matchingPassages } from "../../lib/server/exam-chunks";
import { reviewedSet } from "../../lib/server/exam-library";
import { vectorSearch } from "../../lib/server/exam-vector";
import { notes } from "../../lib/server/grade9-notes";

const owner = "cdd055ce-2cef-4ecc-b2c0-e65becb0214d";
const rpc = vi.fn();
const cloud = vi.fn();
let admin = false;
let signedIn = true;
vi.mock("@/lib/ai-practice", () => import("../../lib/ai-practice"));
vi.mock("@/lib/server/exam-library", () => import("../../lib/server/exam-library"));
vi.mock("@/lib/server/generate-exam", () => import("../../lib/server/generate-exam"));
vi.mock("../../lib/server/exam-vector", () => ({ vectorSearch: vi.fn() }));
vi.mock("@/lib/server/supabase", () => ({
  identity: async () => ({ user: signedIn ? { id: owner } : null, db: { rpc, token: "db-only" } }),
  validOrigin: (req: Request) => req.headers.get("origin") === "http://localhost",
  privateHeaders: { "Cache-Control": "private, no-store" },
  json: (data: unknown, status = 200) => Response.json(data, { status }),
}));

function setup() {
  vi.stubEnv("OLLAMA_API_KEY", "test-only");
  vi.stubGlobal("fetch", cloud);
  vi.mocked(vectorSearch).mockResolvedValue([]);
  rpc.mockImplementation(async (name) => {
    if (name === "voca_catalog") return { data: { admin } };
    if (name === "reserve_voca_example") return { data: true };
    throw new Error("Unexpected RPC");
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetAllMocks();
  admin = false;
  signedIn = true;
});

function reply(value: unknown) {
  cloud.mockResolvedValueOnce(Response.json({ message: { content: JSON.stringify(value) } }));
}

function request(body: unknown, origin = "http://localhost") {
  return new Request("http://localhost/api/exam", {
    method: "POST", headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function modelInput(call: number) {
  const body = JSON.parse(cloud.mock.calls[call][1].body);
  return JSON.parse(body.messages[1].content);
}

const grammar = { owner, subject: "grammar", kind: "어법 빈칸" };
const draft = {
  passage: "By the time the new archive opens next spring, the library _____ every local newspaper published before the war.",
  translation: "내년 봄 새 기록관이 문을 열 때쯤 도서관은 전쟁 전에 발행된 지역 신문을 모두 디지털화했을 것이다.",
  questions: [{
    prompt: "빈칸에 들어갈 말로 가장 적절한 것은?",
    choices: ["had digitized", "will have digitized", "was digitizing", "digitize"],
    answer: 1, explanation: "미래의 특정 시점까지 끝날 일이므로 미래완료를 사용한다.",
  }],
};
const example = {
  ...draft, subject: "grammar", kind: grammar.kind, references: ["2025 국가직 나형 3번 · 어법 빈칸"],
};

test("each paper links 20 distinct children to 18 parents and all offered formats have sources", () => {
  expect(examPassages).toHaveLength(72);
  for (const paper of Object.keys(notes)) {
    const parents = examPassages.filter((p) => p.paper === paper);
    expect(parents).toHaveLength(18);
    expect(parents.flatMap((p) => p.questions).map((q) => q.reference.split(" · ")[0]))
      .toEqual(Array.from({ length: 20 }, (_, i) => paper + "형 " + (i + 1) + "번"));
    expect(parents.filter((p) => p.questions.length === 2)
      .map((p) => p.questions.map((q) => q.reference.match(/(\d+)번/)![1])))
      .toEqual([["6", "7"], ["8", "9"]]);
  }
  for (const kind of [...examKinds.grammar, ...examKinds.reading])
    expect(matchingPassages(kind).length).toBeGreaterThan(0);
  expect(matchingPassages("어법 오류")).toHaveLength(8);
  expect(matchingPassages("공통 지문 2문제")).toHaveLength(8);
});

test("semantic selection expands the chosen child to its parent, then checks both answers without the key", async () => {
  setup();
  const topic = "주차 위반 사칭 경고 캠페인";
  const parents = matchingPassages("공통 지문 2문제");
  const source = parents[0];
  const allowed = parents.flatMap((p) => p.questions.map((q) => q.id));
  vi.mocked(vectorSearch).mockResolvedValueOnce([
    matchingPassages("어법 빈칸")[0].questions[0].id,
    ...parents[2].questions.map((q) => q.id),
    source.questions[1].id,
    ...allowed.slice(6),
  ]);
  const pair = {
    passage: "Join our neighborhood book exchange this spring. Residents can bring up to five gently used books to the community center and take home the same number of books for free. To reserve a place, send your name to the office by May 8. No registration is required for visitors who only want to browse the books on display.",
    translation: "이번 봄 동네 도서 교환 행사에 참여하세요. 주민은 헌책 다섯 권까지 가져와 같은 수만큼 무료로 가져갈 수 있습니다. 자리를 예약하려면 5월 8일까지 이름을 보내세요. 구경만 하면 등록하지 않아도 됩니다.",
    questions: [
      { prompt: "글의 제목으로 가장 적절한 것은?", choices: ["Exchange Books Locally", "A Tour", "A Concert", "Book Sale"], answer: 0, explanation: "동네 도서 교환 행사 참여를 권하는 안내이다." },
      { prompt: "내용과 일치하지 않는 것은?", choices: ["교환은 무료다.", "신청 기한은 5월 8일이다.", "관람객도 신청해야 한다.", "최대 다섯 권을 교환한다."], answer: 2, explanation: "구경만 하는 방문객은 등록이 필요하지 않다." },
    ],
  };
  reply({ id: 1 });
  reply(pair);
  reply({ valid: true, answers: [0, 2] });
  const res = await POST(request({ owner, subject: "reading", kind: "공통 지문 2문제", topic }));
  expect(res.status).toBe(200);
  const result = examSet.parse(await res.json());
  expect(result.references).toEqual(source.questions.map((q) => q.reference));
  expect(vectorSearch).toHaveBeenCalledWith({ rpc, token: "db-only" }, topic, allowed, cloud.mock.calls[0][1].signal);
  const candidates = modelInput(0).candidates;
  expect(candidates).toHaveLength(4);
  expect(new Set(candidates.map((p: { summary: string }) => p.summary)).size).toBe(4);
  expect(candidates[0].summary).toBe(parents[2].summary);
  expect(candidates[1].summary).toBe(source.summary);
  expect(candidates[1].questions).toHaveLength(2);
  expect(candidates[1].questions[0]).not.toHaveProperty("reference");
  expect(modelInput(1)).toMatchObject({ topic, summary: source.summary, structure: source.structure });
  expect(modelInput(1).skills).toHaveLength(2);
  expect(modelInput(2).questions[1]).not.toHaveProperty("answer");
  expect(modelInput(2).questions[1]).not.toHaveProperty("explanation");
  const payloads = JSON.stringify(cloud.mock.calls.map((_, i) => modelInput(i)));
  expect(payloads).not.toContain(owner);
  expect(payloads).not.toContain("test-only");
  expect(payloads).not.toContain("db-only");
  expect(rpc.mock.calls).toEqual([["reserve_voca_example"]]);
});

test.each(["renewable electricity", "재생 에너지"])(
  "without vectors the topic %s uses Korean analysis and English tags within the selected kind",
  async (topic) => {
    setup();
    reply({ id: 0 });
    reply(draft);
    reply({ valid: true, answers: [1] });
    const response = await POST(request({ ...grammar, topic }));
    expect(response.status).toBe(200);
    const parents = matchingPassages("어법 빈칸");
    expect(vi.mocked(vectorSearch).mock.calls[0][2]).toEqual(parents.map((p) => p.questions[0].id));
    expect(modelInput(0).candidates[0].summary).toBe(parents[2].summary);
    expect((await response.json()).references).toEqual([parents[2].questions[0].reference]);
  },
);

test("no topic skips ranking and generated grammar has a valid reference", async () => {
  setup();
  reply(draft);
  reply({ valid: true, answers: [1] });
  const response = await POST(request(grammar));
  expect(response.status).toBe(200);
  expect(reviewedSet.parse(await response.json()).questions[0].answer).toBe(1);
  expect(vectorSearch).not.toHaveBeenCalled();
  expect(cloud).toHaveBeenCalledTimes(2);
});

test("rejects an invented index, wrong number of questions, duplicate choices or a disputed key", async () => {
  setup();
  reply({ id: 999 });
  expect((await POST(request({ ...grammar, topic: "미래 시제" }))).status).toBe(502);
  reply(draft);
  expect((await POST(request({ owner, subject: "reading", kind: "공통 지문 2문제" }))).status).toBe(502);
  reply({ ...draft, questions: [{ ...draft.questions[0], choices: ["A", "a", "B", "C"] }] });
  expect((await POST(request(grammar))).status).toBe(502);
  reply(draft);
  reply({ valid: true, answers: [0] });
  expect(await (await POST(request(grammar))).json()).toEqual({ error: "review_failed" });
  expect(cloud).toHaveBeenCalledTimes(5);
});

test("authentication, matching owner, origin, format, role, key and quota precede inference", async () => {
  setup();
  signedIn = false;
  expect((await POST(request(grammar))).status).toBe(401);
  expect((await GET(new Request("http://localhost/api/exam?subject=reading"))).status).toBe(401);
  signedIn = true;
  expect((await POST(request(grammar, "https://other.example"))).status).toBe(403);
  expect((await POST(request({ ...grammar, owner: crypto.randomUUID() }))).status).toBe(401);
  expect((await POST(request({ ...grammar, kind: "주제" }))).status).toBe(400);
  expect((await POST(request({ ...grammar, admin: true }))).status).toBe(403);
  expect(rpc.mock.calls).toEqual([["voca_catalog"]]);
  rpc.mockResolvedValueOnce({ data: false });
  expect((await POST(request(grammar))).status).toBe(429);
  vi.stubEnv("OLLAMA_API_KEY", "");
  expect((await POST(request(grammar))).status).toBe(503);
  expect(cloud).not.toHaveBeenCalled();
  expect(vectorSearch).not.toHaveBeenCalled();
});

test("admin export validates real references, deduplicates and never writes a profile", async () => {
  setup();
  const body = { owner, sets: [example, example] };
  expect((await download(request(body))).status).toBe(403);
  admin = true;
  const response = await download(request(body));
  expect(response.status).toBe(200);
  expect((await response.json()).filter((x: typeof example) => x.passage === example.passage)).toEqual([example]);
  expect((await download(request({ owner, sets: [{ ...example, references: ["없는 문항"] }] }))).status).toBe(400);
  expect(rpc.mock.calls.every(([name]) => name === "voca_catalog")).toBe(true);
  expect(cloud).not.toHaveBeenCalled();
});

test("grammar error markers have to correspond to their choices in order", () => {
  const item = {
    ...example, kind: "어법 오류", references: ["2025 국가직 나형 12번 · 어법 오류"],
    passage: "Each of the students who ①[participated] in the neighborhood survey ②[were] given a chance ③[to present] their results ④[at] the annual meeting.",
    questions: [{ ...draft.questions[0], choices: ["participated", "were", "to present", "at"] }],
  };
  expect(reviewedSet.safeParse(item).success).toBe(true);
  expect(reviewedSet.safeParse({ ...item, passage: item.passage.replace("③", "②") }).success).toBe(false);
  expect(reviewedSet.safeParse({ ...item, passage: item.passage.replace("[at]", "[of]") }).success).toBe(false);
});

test("reject mixed parent sources and missing vocabulary targets in a shared passage", () => {
  const source = matchingPassages("공통 지문 2문제")[1];
  const item = {
    subject: "reading", kind: "공통 지문 2문제",
    references: source.questions.map((q) => q.reference),
    passage: "The council wants to [assess] how well its new bus routes meet the needs of commuters in the western district. " +
      "If you have used a new route in the past two weeks, please tell us about your experience. " +
      "Your comments will help us identify the busiest stops and improve the schedule before students return to school next month.",
    translation: "시의회는 새 버스 노선이 통근자의 필요를 얼마나 충족하는지 평가하려 합니다.",
    questions: [
      { ...draft.questions[0], prompt: "표시한 단어의 뜻은?" },
      { ...draft.questions[0], prompt: "글의 목적으로 적절한 것은?" },
    ],
  };
  expect(reviewedSet.safeParse(item).success).toBe(true);
  expect(reviewedSet.safeParse({ ...item, passage: item.passage.replace("[assess]", "assess") }).success).toBe(false);
  expect(reviewedSet.safeParse({
    ...item, references: [item.references[0], "2025 국가직 나형 7번 · 내용 불일치"],
  }).success).toBe(false);
});
