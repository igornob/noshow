import { Router } from "express";
import { db, save, id } from "../db.js";
import { requireAuth } from "../auth.js";

const router = Router();
router.use(requireAuth);

router.get("/", (req, res) => {
  const list = db().services.filter((s) => s.userId === req.user.id);
  res.json({ services: list });
});

router.post("/", (req, res) => {
  const { name, durationMin, price, depositPct } = req.body || {};
  if (!name || !price) return res.status(400).json({ error: "Informe nome e preço." });
  const service = {
    id: id(),
    userId: req.user.id,
    name,
    durationMin: Number(durationMin) || 60,
    price: Number(price),
    depositPct: depositPct == null ? req.user.depositDefault || 25 : Number(depositPct),
    active: true,
    createdAt: new Date().toISOString(),
  };
  db().services.push(service);
  save();
  res.json({ service });
});

router.put("/:id", (req, res) => {
  const s = db().services.find((x) => x.id === req.params.id && x.userId === req.user.id);
  if (!s) return res.status(404).json({ error: "Serviço não encontrado." });
  const { name, durationMin, price, depositPct, active } = req.body || {};
  if (name != null) s.name = name;
  if (durationMin != null) s.durationMin = Number(durationMin);
  if (price != null) s.price = Number(price);
  if (depositPct != null) s.depositPct = Number(depositPct);
  if (active != null) s.active = !!active;
  save();
  res.json({ service: s });
});

router.delete("/:id", (req, res) => {
  const d = db();
  const idx = d.services.findIndex((x) => x.id === req.params.id && x.userId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: "Serviço não encontrado." });
  d.services.splice(idx, 1);
  save();
  res.json({ ok: true });
});

export default router;
