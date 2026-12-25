import {
  identity,
  json,
  serverClient,
  validOrigin,
  config,
} from "@/lib/server/supabase";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

// The provider sees only the digest. Supabase checks the signed nonce claim
// against the original, which never needs to be readable by JavaScript.
async function googleLogin(req: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) return null;
  const secure = (process.env.APP_ORIGIN || req.url).startsWith("https:");
  const name = secure ? "__Host-voca-google" : "voca-google";
  const jar = await cookies();
  const nonce = jar.get(name)?.value;
  const options = {
    httpOnly: true,
    sameSite: "strict",
    secure,
    path: "/",
  } as const;
  return {
    prepare() {
      // Multiple open tabs can share one pending login until it succeeds.
      const raw = nonce || randomBytes(32).toString("base64url");
      jar.set(name, raw, { ...options, maxAge: 3600 });
      return {
        clientId,
        nonce: createHash("sha256").update(raw).digest("hex"),
      };
    },
    consume() {
      jar.set(name, "", { ...options, maxAge: 0 });
      return nonce;
    },
  };
}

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
    const google =
      db && !user && req.headers.get("x-voca-catalog") === "1"
        ? (await googleLogin(req))?.prepare()
        : undefined;
    return json({ enabled: !!db, user, google });
  } catch {
    return json({ error: "account_unavailable" }, 503);
  }
}

export async function POST(req: Request) {
  if (!validOrigin(req)) return json({ error: "origin" }, 403);
  try {
    const db = await serverClient(req);
    if (!db) return json({ error: "not_configured" }, 503);
    const { action, credential } = await req.json();
    if (action === "logout") {
      const { error } = await db.auth.signOut({ scope: "local" });
      return error ? json({ error: "logout" }, 502) : json({ ok: true });
    }
    if (action !== "google") return json({ error: "action" }, 400);
    if (credential !== undefined) {
      if (
        typeof credential !== "string" ||
        !credential ||
        credential.length > 16384
      )
        return json({ error: "invalid_credential" }, 400);
      const nonce = (await googleLogin(req))?.consume();
      if (!nonce) return json({ error: "login_expired" }, 401);
      const { data, error } = await db.auth.signInWithIdToken({
        provider: "google",
        token: credential,
        nonce,
      });
      return error || !data.session
        ? json({ error: "invalid_credential" }, 401)
        : json({ ok: true });
    }
    // Keep the PKCE flow for installations without a registered JS origin
    // and clients that were open before this deployment.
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
