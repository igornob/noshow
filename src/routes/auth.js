import { Router } from "express";
import { db, save, id } from "../db.js";
import {
  hashPassword, verifyPassword, setSession, clearSession, currentUser, slugify,
} from "../auth.js";

const router = Router();

function publicUser(u) {
  if (!u) return null;
  const { passwordHash, salt, ...rest } = u;
  return rest;
}

router.post("/register", (req, res) => {
  const { name, studioName, email, phone, password, depositDefault } = req.body || {};
  if (!name || !email || !password || !studioName)
    return res.status(400).json({ error: "Preencha nome, estúdio, e-mail e senha." });
  const exists = db().users.find((u) => u.email.toLowerCase() === String(email).toLowerCase());
  if (exists) return res.status(409).json({ error: "Já existe uma conta com esse e-mail." });

  const { salt, hash } = hashPassword(password);
  const user = {
    id: id(),
    name,
    studioName,
    slug: slugify(studioName),
    email,
    phone: phone || "",
    pixKey: email,
    depositDefault: Number(depositDefault) || 25,
    salt,
    passwordHash: hash,
    createdAt: new Date().toISOString(),
  };
  db().users.push(user);
  save();
  setSession(res, user.id);
  res.json({ user: publicUser(user) });
});

router.post("/login", (req, res) => {
  const { email, password } = req.body || {};
  const user = db().users.find((u) => u.email.toLowerCase() === String(email || "").toLowerCase());
  if (!user || !verifyPassword(password || "", user.salt, user.passwordHash))
    return res.status(401).json({ error: "E-mail ou senha inválidos." });
  setSession(res, user.id);
  res.json({ user: publicUser(user) });
});

router.post("/logout", (req, res) => {
  clearSession(res);
  res.json({ ok: true });
});

router.get("/me", (req, res) => {
  res.json({ user: publicUser(currentUser(req)) });
});

export default router;
