import { bookKey, bookLimit, bookRequest } from "@/lib/books";
import { keySchema } from "@/lib/cloud-schema";
import { identity, json, validOrigin } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { db, user } = await identity(req);
    if (!db || !user) return json({ error: "sign_in_required" }, 401);
    const params = new URL(req.url).searchParams;
    if (params.has("key")) {
      const key = keySchema.safeParse(params.get("key"));
      if (!key.success) return json({ error: "invalid_key" }, 400);
      const { data, error } = await db.rpc("voca_course_book", {
        p_key: key.data,
      });
      if (error?.code === "PT404") return json({ error: "missing_book" }, 404);
      if (error || !data) return json({ error: "read" }, 502);
      return json({
        owner: user.id,
        dataset: data.dataset,
        secret: data.secret,
      });
    }
    const { data, error } = await db.rpc("voca_catalog", {
      p_key: null,
      p_dataset: null,
    });
    if (error || !data) return json({ error: "catalog" }, 502);
    return json({ ...data, owner: user.id });
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}

// Limit the body even when a transfer uses chunked encoding.
async function readBody(req: Request) {
  if (Number(req.headers.get("content-length")) > bookLimit) return undefined;
  const reader = req.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > bookLimit) {
      await reader.cancel();
      return undefined;
    }
    text += decoder.decode(value, { stream: true });
  }
  try {
    return JSON.parse(text + decoder.decode());
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  if (!validOrigin(req)) return json({ error: "origin" }, 403);
  try {
    const { db, user } = await identity(req);
    if (!db || !user) return json({ error: "sign_in_required" }, 401);
    // Check the server-owned allowlist before buffering an upload. The write
    // transaction also enforces membership for direct PostgREST requests.
    const role = await db.rpc("voca_catalog", { p_key: null, p_dataset: null });
    if (role.error || !role.data) return json({ error: "catalog" }, 502);
    if (role.data.admin !== true) return json({ error: "admin_required" }, 403);
    if (!req.headers.get("content-type")?.startsWith("application/json"))
      return json({ error: "format" }, 415);
    const body = await readBody(req);
    if (body === undefined) return json({ error: "too_large" }, 413);
    const parsed = bookRequest.safeParse(body);
    if (!parsed.success) return json({ error: "invalid_book" }, 400);
    const input = parsed.data;
    if (input.owner !== user.id) return json({ error: "account_changed" }, 401);
    const { data, error } = await db.rpc("voca_catalog", {
      p_key: await bookKey(input.dataset),
      p_dataset: input.dataset,
    });
    if (error?.code === "42501") return json({ error: "admin_required" }, 403);
    if (error?.code === "PT409") return json({ error: "book_conflict" }, 409);
    if (error?.code === "PT404") return json({ error: "missing_book" }, 404);
    if (error || !data) return json({ error: "write" }, 502);
    return json({ ...data, owner: user.id });
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}
