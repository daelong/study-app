import { z } from "zod";
import { identity, json, validOrigin } from "@/lib/server/supabase";
import { keySchema, writeSchema } from "@/lib/cloud-schema";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { db, user } = await identity(req);
    if (!db || !user) return json({ error: "sign_in_required" }, 401);
    const params = new URL(req.url).searchParams;
    const key = keySchema.safeParse(params.get("key"));
    const since = z.uuid().nullable().safeParse(params.get("since"));
    if (!key.success || !since.success)
      return json({ error: "invalid_query" }, 400);
    const { data, error } = await db.rpc("read_voca_study", {
      p_key: key.data,
      p_since: since.data,
    });
    return error
      ? json({ error: "read" }, 502)
      : json({ owner: user.id, state: data });
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}

export async function PUT(req: Request) {
  if (!validOrigin(req)) return json({ error: "origin" }, 403);
  try {
    const { db, user } = await identity(req);
    if (!db || !user) return json({ error: "sign_in_required" }, 401);
    if (!req.headers.get("content-type")?.startsWith("application/json"))
      return json({ error: "format" }, 415);
    if (Number(req.headers.get("content-length")) > 4_000_000)
      return json({ error: "too_large" }, 413);
    const result = writeSchema.safeParse(await req.json().catch(() => null));
    if (!result.success) return json({ error: "invalid_record" }, 400);
    const write = result.data;
    // The supplied account ID is a stale-tab guard. SQL obtains the owner only via auth.uid().
    if (write.owner !== user.id) return json({ error: "account_changed" }, 401);
    const { data, error } = await db.rpc("save_voca_study", {
      p_key: write.key,
      p_expected: write.revision,
      p_profile: write.profile,
      p_events:
        write.kind === "replace"
          ? write.events
          : write.event
            ? [write.event]
            : [],
      p_replace: write.kind === "replace",
    });
    if (error?.code === "PT409" || error?.code === "23505")
      return json({ error: "conflict" }, 409);
    if (error || !data) return json({ error: "write" }, 502);
    return json({ revision: data });
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}
