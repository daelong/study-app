import { z } from "zod";
import { identity, json, validOrigin } from "@/lib/server/supabase";
import {
  cursorSchema,
  keySchema,
  packEvent,
  writeSchema,
} from "@/lib/cloud-schema";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { db, user } = await identity(req);
    if (!db || !user) return json({ error: "sign_in_required" }, 401);
    const params = new URL(req.url).searchParams;
    const key = keySchema.safeParse(params.get("key"));
    const since = z.uuid().nullable().safeParse(params.get("since"));
    const after = cursorSchema.nullable().safeParse(params.get("after"));
    const target = z.uuid().nullable().safeParse(params.get("target"));
    if (
      !key.success ||
      !since.success ||
      !after.success ||
      !target.success ||
      (target.data && (!after.data || after.data === "0" || since.data))
    )
      return json({ error: "invalid_query" }, 400);
    const { data, error } = await db.rpc("voca_changes", {
      p_key: key.data,
      p_since: since.data,
      p_after: after.data ?? "0",
      p_target: target.data,
    });
    if (error?.code === "PT409") return json({ error: "course_changed" }, 409);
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
    const { data, error } = await db.rpc("commit_voca_study", {
      p_key: write.key,
      p_expected: write.revision,
      p_profile: write.profile,
      p_events:
        write.kind === "replace"
          ? write.events.map(packEvent)
          : write.event
            ? [packEvent(write.event)]
            : [],
      p_replace: write.kind === "replace",
    });
    if (error?.code === "PT409" || error?.code === "23505")
      return json({ error: "conflict" }, 409);
    if (error || !data) return json({ error: "write" }, 502);
    return json({ revision: data.revision, cursor: data.cursor });
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}
