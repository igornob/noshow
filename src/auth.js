// Autenticação simples por cookie assinado (HMAC). Sem dependências externas.
import crypto from "node:crypto";
import { db, save, id } from "./db.js";

const SECRET = process.env.SESSION_SECRET || "confirmo-dev-secret-troque-em-prod";
const COOKIE = "ns_session";

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}

export function verifyPassword(password, salt, hash) {
  const test = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(test), Buffer.from(hash));
}

function sign(value) {
  const sig = crypto.createHmac("sha256", SECRET).update(value).digest("hex");
  return `${value}.${sig}`;
}

function unsign(signed) {
  if (!signed || !signed.includes(".")) return null;
  const idx = signed.lastIndexOf(".");
  const value = signed.slice(0, idx);
  const sig = signed.slice(idx + 1);
  const expected = crypto.createHmac("sha256", SECRET).update(value).digest("hex");
  try {
    if (crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return value;
  } catch {
    return null;
  }
  return null;
}

export function parseCookies(req) {
  const header = req.headers.cookie || "";
  const out = {};
  header.split(";").forEach((p) => {
    const i = p.indexOf("=");
    if (i > -1) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

export function setSession(res, userId) {
  const token = sign(userId);
  res.setHeader(
    "Set-Cookie",
    `${COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`
  );
}

export function clearSession(res) {
  res.setHeader("Set-Cookie", `${COOKIE}=; HttpOnly; Path=/; Max-Age=0`);
}

export function currentUser(req) {
  const cookies = parseCookies(req);
  const userId = unsign(cookies[COOKIE]);
  if (!userId) return null;
  return db().users.find((u) => u.id === userId) || null;
}

export function requireAuth(req, res, next) {
  const user = currentUser(req);
  if (!user) return res.status(401).json({ error: "Não autenticado" });
  req.user = user;
  next();
}

// slug único a partir do nome do estúdio
export function slugify(name) {
  let base = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "studio";
  let slug = base;
  let n = 1;
  const users = db().users;
  while (users.some((u) => u.slug === slug)) slug = `${base}-${++n}`;
  return slug;
}
