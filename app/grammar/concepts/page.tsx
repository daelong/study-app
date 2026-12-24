import lessons from "@/lib/server/grammar/lessons.json";
import Concepts from "./concepts";
import explanations from "./explanations.json";

const index = lessons.map(({ day, title, rule }) => ({ day, title, rule }));

export default async function Page({ searchParams }: PageProps<"/grammar/concepts">) {
  const { lesson } = await searchParams;
  const requested = Number(Array.isArray(lesson) ? lesson[0] : lesson);
  const current = lessons[requested - 1] ?? lessons[0];
  return <Concepts current={current} lessons={index} explanation={explanations[current.day - 1]} />;
}
