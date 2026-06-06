import { Router } from "express";
import { db, save } from "../db.js";
import { requireAuth } from "../auth.js";
import * as wa from "../integrations/whatsapp.js";

const router = Router();
router.use(requireAuth);

const fmtWhen = (date, time) => {
  const [y, m, d] = date.split("-");
  return `${d}/${m} às ${time}`;
};

// Lista de agendamentos (opcionalmente por data)
router.get("/", (req, res) => {
  let list = db().bookings.filter((b) => b.userId === req.user.id);
  if (req.query.date) list = list.filter((b) => b.date === req.query.date);
  list.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  res.json({ bookings: list });
});

router.post("/:id/complete", (req, res) => {
  const b = db().bookings.find((x) => x.id === req.params.id && x.userId === req.user.id);
  if (!b) return res.status(404).json({ error: "Não encontrado." });
  b.status = "completed";
  save();
  res.json({ booking: b });
});

router.post("/:id/noshow", (req, res) => {
  const b = db().bookings.find((x) => x.id === req.params.id && x.userId === req.user.id);
  if (!b) return res.status(404).json({ error: "Não encontrado." });
  b.status = "no_show";
  save();
  res.json({ booking: b });
});

// Cancelar -> aciona a recuperação: oferece o horário vago à lista de espera
router.post("/:id/cancel", async (req, res) => {
  const b = db().bookings.find((x) => x.id === req.params.id && x.userId === req.user.id);
  if (!b) return res.status(404).json({ error: "Não encontrado." });
  b.status = "canceled";

  const candidates = db().waitlist.filter(
    (w) => w.userId === req.user.id && w.status === "waiting" &&
      (!w.serviceId || w.serviceId === b.serviceId)
  ).slice(0, 5);

  for (const w of candidates) {
    w.status = "offered";
    w.offeredSlot = { date: b.date, time: b.time, serviceId: b.serviceId, fromBookingId: b.id };
    await wa.send({
      userId: req.user.id, to: w.clientPhone, type: "espera_vaga",
      vars: { service: b.serviceName, when: fmtWhen(b.date, b.time) },
    });
  }
  save();
  res.json({ booking: b, offered: candidates.length });
});

export default router;
