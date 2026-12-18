// Test-only HTTP double for the external OAuth redirect, Auth and PostgREST.
// Uses the real SSR SDK, Next handlers, cookies and PKCE challenge.
import { createServer } from "node:http";
import { randomUUID, createHash } from "node:crypto";

const account = {
  id: randomUUID(),
  email: "learner@example.test",
  app_metadata: { provider: "google" },
  user_metadata: {},
  aud: "authenticated",
  created_at: new Date().toISOString(),
};
const challenges = new Map(),
  records = new Map(),
  tokens = new Set();
createServer(async (req, res) => {
  const { pathname, searchParams: q } = new URL(
    req.url,
    "http://127.0.0.1:3169",
  );
  const send = (data, code = 200) => {
    res.writeHead(code, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  };
  if (pathname === "/") return send({});
  if (pathname === "/auth/v1/settings")
    return send({ external: { google: true } });
  if (pathname === "/auth/v1/authorize") {
    const code = randomUUID(),
      redirect = q.get("redirect_to");
    if (
      q.get("provider") !== "google" ||
      redirect !== "http://127.0.0.1:3168/auth/callback"
    )
      return send({}, 400);
    challenges.set(code, q.get("code_challenge"));
    res.writeHead(302, { location: redirect + "?code=" + code });
    res.end();
    return;
  }
  let raw = "";
  for await (const chunk of req) raw += chunk;
  const body = raw ? JSON.parse(raw) : {};
  if (pathname === "/auth/v1/token") {
    const challenge = challenges.get(body.auth_code);
    challenges.delete(body.auth_code);
    if (
      !challenge ||
      challenge !==
        createHash("sha256").update(body.code_verifier).digest("base64url")
    )
      return send({ error: "bad_code" }, 400);
    const token = randomUUID();
    tokens.add(token);
    return send({
      access_token: token,
      token_type: "bearer",
      expires_in: 3600,
      refresh_token: randomUUID(),
      user: account,
    });
  }
  const token = req.headers.authorization?.slice(7);
  if (!tokens.has(token)) return send({ error: "unauthorized" }, 401);
  if (pathname === "/auth/v1/user") return send(account);
  if (pathname === "/auth/v1/logout") {
    tokens.delete(token);
    return send({});
  }
  const key = body.p_key;
  const existing = records.get(key);
  if (pathname === "/rest/v1/rpc/read_voca_study")
    return send(
      existing?.revision === body.p_since
        ? { unchanged: true }
        : (existing ?? null),
    );
  if (pathname === "/rest/v1/rpc/save_voca_study") {
    if ((existing?.revision ?? null) !== body.p_expected)
      return send({ code: "PT409" }, 409);
    const revision = randomUUID();
    records.set(key, {
      revision,
      profile: body.p_profile,
      events: body.p_replace
        ? body.p_events
        : [...(existing?.events ?? []), ...body.p_events],
    });
    return send(revision);
  }
  send({ error: "unexpected request" }, 404);
}).listen(3169, "127.0.0.1");
