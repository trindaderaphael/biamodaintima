const crypto = require("crypto");

const COOKIE_NAME = "bia_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 dias

function getSecret() {
  const base = process.env.AUTH_SECRET || process.env.ADMIN_PASSWORD || "";
  if (!base) return "";
  return crypto.createHash("sha256").update(`bia-moda-intima::${base}`).digest("hex");
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyPassword(inputPassword) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    throw new Error("Variável de ambiente ADMIN_PASSWORD não configurada.");
  }
  return safeEqual(inputPassword, expected);
}

function signToken(payloadObj) {
  const secret = getSecret();
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return false;
  const secret = getSecret();
  if (!secret) return false;

  const [payload, sig] = token.split(".");
  const expectedSig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  if (!safeEqual(sig, expectedSig)) return false;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data || typeof data.exp !== "number") return false;
    return Date.now() < data.exp;
  } catch (_) {
    return false;
  }
}

function parseCookies(req) {
  const header = req.headers.cookie || "";
  const out = {};
  header.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx === -1) return;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  });
  return out;
}

function isAuthenticated(req) {
  const cookies = parseCookies(req);
  if (verifyToken(cookies[COOKIE_NAME])) return true;

  const authHeader = req.headers.authorization || "";
  if (authHeader.startsWith("Bearer ")) {
    return verifyToken(authHeader.slice(7).trim());
  }
  return false;
}

function buildSessionCookie(isProd) {
  const token = signToken({
    role: "admin",
    exp: Date.now() + SESSION_TTL_SECONDS * 1000
  });
  const attrs = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_TTL_SECONDS}`
  ];
  if (isProd) attrs.push("Secure");
  return attrs.join("; ");
}

function buildClearCookie(isProd) {
  const attrs = [
    `${COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0"
  ];
  if (isProd) attrs.push("Secure");
  return attrs.join("; ");
}

function isProductionRequest(req) {
  const proto = req.headers["x-forwarded-proto"] || "";
  return proto.includes("https") || process.env.VERCEL === "1";
}

function requireAuth(req, res) {
  if (!isAuthenticated(req)) {
    res.status(401).json({ error: "Não autorizado. Faça login no painel." });
    return false;
  }
  return true;
}

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch (_) {
      return {};
    }
  }
  return req.body;
}

module.exports = {
  verifyPassword,
  isAuthenticated,
  buildSessionCookie,
  buildClearCookie,
  isProductionRequest,
  requireAuth,
  parseBody
};
