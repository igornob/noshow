import { Router } from "express";
import { db, save, id } from "../db.js";
import { requireAuth } from "../auth.js";
import * as wa from "../integrations/whatsapp.js";

const router = Router();
router.use(requireAuth);

const fmtWhen = (date, time) => {
  const [y, m, d] = date.split("-");
  return `${d}/${m} às ${time}`;
};

router.get("/", (req, res) => {
  const list = db().waitlist.filter((w) => w.userId === req.user.id && w.status !== "accepted");
  res.json({ waitlist: list });
});

// Cliente da lista aceita a oferta -> reenche o horário e recupera a receita.
// No demo, é acionado por um botão no painel; em produção, viria de um "SIM" no WhatsApp.
router.post("/:id/accept", async (req, res) => {
  const w = db().waitlist.find((x) => x.id === req.params.id && x.userId === req.user.id);
  if (!w || w.status !== "offered" || !w.offeredSlot)
    return res.status(400).json({ error: "Sem oferta ativa para esta pessoa." });

  const service = db().services.find((s) => s.id === w.offeredSlot.serviceId);
  const price = service ? service.price : 0;
  const depositAmount = service ? Math.round(price * (service.depositPct / 100) * 100) / 100 : 0;

  const booking = {
    id: id(),
    userId: req.user.id,
    serviceId: w.offeredSlot.serviceId,
    serviceName: service ? service.name : "Serviço",
    clientName: w.clientName,
    clientPhone: w.clientPhone,
    date: w.offeredSlot.date,
    time: w.offeredSlot.time,
    durationMin: service ? service.durationMin : 60,
    totalPrice: price,
    depositAmount,
    depositPaid: true,
    depositPaidAt: new Date().toISOString(),
    status: "confirmed",
    source: "waitlist",
    recoveredFromId: w.offeredSlot.fromBookingId,
    createdAt: new Date().toISOString(),
  };
  db().bookings.push(booking);
  db().recoveries.push({
    id: id(), userId: req.user.id, originalBookingId: w.offeredSlot.fromBookingId,
    newBookingId: booking.id, amount: price, createdAt: new Date().toISOString(),
  });

  w.status = "accepted";
  // libera as outras ofertas do mesmo horário
  db().waitlist.forEach((o) => {
    if (o.status === "offered" && o.offeredSlot &&
        o.offeredSlot.date === w.offeredSlot.date && o.offeredSlot.time === w.offeredSlot.time && o.id !== w.id) {
      o.status = "waiting"; delete o.offeredSlot;
    }
  });
  save();

  await wa.send({
    userId: req.user.id, bookingId: booking.id, to: booking.clientPhone, type: "recuperado",
    vars: { service: booking.serviceName, when: fmtWhen(booking.date, booking.time) },
  });

  res.json({ ok: true, recovered: price, booking });
});

export default router;
