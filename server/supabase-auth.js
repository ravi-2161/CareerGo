const crypto = require("crypto");
const {
  createSupabaseUserClient,
  getSupabaseAdminClient,
  isSupabaseConfigured,
  isSupabaseAdminConfigured
} = require("./supabase-client");

// Bounded short-lived in-memory cache of verified Supabase tokens (keyed by SHA-256 digest, never raw JWT)
const VERIFIED_TOKEN_CACHE_TTL_MS = 60 * 1000;
const VERIFIED_TOKEN_CACHE_MAX = 500;
const verifiedTokenCache = new Map();

function hashAccessToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function decodeJwtExpMs(token) {
  try {
    const parts = String(token || "").split(".");
    if (parts.length !== 3) return null;
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    return typeof payload?.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

function getCachedIdentity(tokenHash) {
  const entry = verifiedTokenCache.get(tokenHash);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    verifiedTokenCache.delete(tokenHash);
    return null;
  }
  return entry.identity;
}

function setCachedIdentity(tokenHash, identity, accessToken) {
  const now = Date.now();
  const jwtExpMs = decodeJwtExpMs(accessToken);
  const maxByJwt = jwtExpMs ? jwtExpMs - 15000 : now + VERIFIED_TOKEN_CACHE_TTL_MS;
  const expiresAt = Math.min(now + VERIFIED_TOKEN_CACHE_TTL_MS, maxByJwt);
  if (expiresAt <= now) return;
  if (verifiedTokenCache.size >= VERIFIED_TOKEN_CACHE_MAX) {
    const oldestKey = verifiedTokenCache.keys().next().value;
    if (oldestKey) verifiedTokenCache.delete(oldestKey);
  }
  verifiedTokenCache.set(tokenHash, { identity, expiresAt });
}

function invalidateVerifiedTokenCache(uid = null) {
  if (!uid) {
    verifiedTokenCache.clear();
    return;
  }
  for (const [key, entry] of verifiedTokenCache.entries()) {
    if (entry?.identity?.uid === uid || entry?.identity?.id === uid) {
      verifiedTokenCache.delete(key);
    }
  }
}

async function verifySupabaseAccessToken(accessToken) {
  if (!accessToken || typeof accessToken !== "string") {
    throw new Error("Missing Supabase access token.");
  }

  const tokenHash = hashAccessToken(accessToken);
  const cached = getCachedIdentity(tokenHash);
  if (cached) {
    return { ...cached, accessToken };
  }

  const userClient = createSupabaseUserClient(accessToken);
  const adminClient = getSupabaseAdminClient();
  if (!userClient && !adminClient) {
    throw new Error("Supabase Authentication is not configured on the server (set SUPABASE_URL and SUPABASE_ANON_KEY or SUPABASE_SERVICE_ROLE_KEY).");
  }

  let data = null;
  let error = null;
  if (userClient) {
    const res = await userClient.auth.getUser(accessToken);
    data = res.data;
    error = res.error;
  }
  if ((!data?.user?.id) && adminClient) {
    const res = await adminClient.auth.getUser(accessToken);
    if (res.data?.user?.id || !error) {
      data = res.data;
      error = res.error;
    }
  }
  if (error || !data?.user?.id) {
    throw new Error(error?.message || "Invalid or expired Supabase session token.");
  }

  const user = data.user;
  const meta = user.user_metadata || {};
  const displayName = String(
    meta.display_name || meta.full_name || meta.name || (user.email ? user.email.split("@")[0] : "CareerGo User")
  ).trim().slice(0, 120);

  const identity = {
    id: user.id,
    uid: user.id,
    email: user.email ? user.email.toLowerCase() : null,
    emailVerified: Boolean(user.email_confirmed_at || user.confirmed_at),
    name: displayName,
    picture: typeof meta.avatar_url === "string" ? meta.avatar_url : (typeof meta.picture === "string" ? meta.picture : null),
    provider: user.app_metadata?.provider || "email"
  };

  setCachedIdentity(tokenHash, identity, accessToken);
  return { ...identity, accessToken };
}

async function requireSupabaseAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const match = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (!match) {
    return res.status(401).json({ detail: "Sign in with a valid Supabase session token to access this endpoint." });
  }
  const token = match[1].trim();
  if (!token) {
    return res.status(401).json({ detail: "Missing bearer token." });
  }
  try {
    req.identity = await verifySupabaseAccessToken(token);
    req.accessToken = token;
    return next();
  } catch (error) {
    const status = !isSupabaseConfigured() && !isSupabaseAdminConfigured() ? 503 : 401;
    return res.status(status).json({ detail: error?.message || "Authentication failed." });
  }
}

module.exports = {
  verifySupabaseAccessToken,
  requireSupabaseAuth,
  invalidateVerifiedTokenCache
};
