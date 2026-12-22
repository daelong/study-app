import { examRequest } from "@/lib/ai-practice";
import { reviewed } from "@/lib/server/exam-library";
import { generateExam } from "@/lib/server/generate-exam";
import { identity, json, validOrigin } from "@/lib/server/supabase";

export const maxDuration = 90;

export async function GET(req: Request) {
  try {
    const { db, user } = await identity(req);
    if (!db || !user) return json({ error: "sign_in_required" }, 401);
    const subject = new URL(req.url).searchParams.get("subject");
    if (subject !== "grammar" && subject !== "reading")
      return json({ error: "invalid_request" }, 400);
    const role = await db.rpc("voca_catalog");
    if (role.error || !role.data) return json({ error: "unavailable" }, 503);
    return json({ sets: reviewed.filter((set) => set.subject === subject) });
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}

export async function POST(req: Request) {
  if (!validOrigin(req)) return json({ error: "origin" }, 403);
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return json({ error: "format" }, 415);
  if (Number(req.headers.get("content-length")) > 4096)
    return json({ error: "too_large" }, 413);
  try {
    const { db, user } = await identity(req);
    if (!db || !user) return json({ error: "sign_in_required" }, 401);
    const body = examRequest.safeParse(await req.json().catch(() => null));
    if (!body.success) return json({ error: "invalid_request" }, 400);
    const { owner, admin, subject, kind, topic } = body.data;
    if (owner !== user.id) return json({ error: "account_changed" }, 401);
    if (admin) {
      const role = await db.rpc("voca_catalog");
      if (role.error) return json({ error: "unavailable" }, 503);
      if (role.data?.admin !== true) return json({ error: "admin_required" }, 403);
    }
    const key = process.env.OLLAMA_API_KEY?.trim();
    if (!key) return json({ error: "not_configured" }, 503);
    const quota = await db.rpc("reserve_voca_example");
    if (quota.error || typeof quota.data !== "boolean")
      return json({ error: "quota_unavailable" }, 503);
    if (!quota.data) return json({ error: "daily_limit" }, 429);

    const result = await generateExam({ subject, kind, topic }, {
      db, key, signal: AbortSignal.any([req.signal, AbortSignal.timeout(80_000)]),
    });
    if (result.data) return json(result.data);
    return json({ error: result.error === "provider" ? "provider" : "review_failed" }, 502);
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}
