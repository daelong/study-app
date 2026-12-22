import { keySchema } from "@/lib/cloud-schema";
import { courseCatalog } from "@/lib/server/course";
import { identity, json } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { db, user } = await identity(req);
    if (!db || !user) return json({ error: "sign_in_required" }, 401);
    const key = new URL(req.url).searchParams.get("key");
    if (key !== null && !keySchema.safeParse(key).success)
      return json({ error: "invalid_key" }, 400);
    const { catalog, dataset } = await courseCatalog(db, user.id);
    if (key === null) return json(catalog);
    if (key !== catalog.active) return json({ error: "missing_book" }, 404);
    const { owner, secret, contentVersion } = catalog;
    return json({ owner, secret, contentVersion, dataset });
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}
