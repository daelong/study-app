import {
  identity,
  json,
  serverClient,
  validOrigin,
  config,
} from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { db, user } = await identity(req);
    if (db && user && req.headers.get("x-voca-catalog") === "1") {
      const { data, error } = await db.rpc("voca_catalog", {
        p_key: null,
        p_dataset: null,
      });
      if (error || !data) return json({ error: "catalog" }, 502);
      return json({
        enabled: true,
        user,
        catalog: { ...data, owner: user.id },
      });
    }
    return json({ enabled: !!db, user });
  } catch {
    return json({ error: "account_unavailable" }, 503);
  }
}

export async function POST(req: Request) {
  if (!validOrigin(req)) return json({ error: "origin" }, 403);
  try {
    const db = await serverClient(req);
    if (!db) return json({ error: "not_configured" }, 503);
    const { action } = await req.json();
    if (action === "logout") {
      const { error } = await db.auth.signOut({ scope: "local" });
      return error ? json({ error: "logout" }, 502) : json({ ok: true });
    }
    if (action !== "google") return json({ error: "action" }, 400);
    const cfg = config()!;
    const settings = await fetch(cfg.url + "/auth/v1/settings", {
      headers: { apikey: cfg.key },
      cache: "no-store",
    });
    if (!settings.ok) return json({ error: "auth_unavailable" }, 502);
    if (!(await settings.json()).external?.google)
      return json({ error: "google_disabled" }, 503);
    const { data, error } = await db.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: req.headers.get("origin") + "/auth/callback",
        skipBrowserRedirect: true,
        queryParams: { prompt: "select_account" },
      },
    });
    return error || !data.url
      ? json({ error: "oauth" }, 502)
      : json({ url: data.url });
  } catch {
    return json({ error: "auth_unavailable" }, 502);
  }
}
