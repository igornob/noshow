// Rotas públicas: a página de agendamento que o cliente final usa (sem login).
import { Router } from "express";
import { db, save, id } from "../db.js";
import { availableSlots } from "../slots.js";
import { createCharge } from "../integrations/pix.js";
import * as wa from "../integrations/whatsapp.js";

const router = Router();

const fmtWhen = (date, time) => {
  const [y, m, d] = date.split("-");
  return `${d}/${m} às ${time}`;
};

// Dados públicos do estúdio + serviços ativos
router.get("/:slug", (req, res) => {
  const user = db().users.find((u) => u.slug === req.params.slug);
  if (!user) return res.status(404).json({ error: "Estúdio não encontrado." });
  const services = db().services.filter((s) => s.userId === user.id && s.active);
  res.json({
    studio: { slug: user.slug, name: user.studioName, professional: user.name },
    services: services.map((s) => ({
      id: s.id, name: s.name, durationMin: s.durationMin, price: s.price, depositPct: s.depositPct,
    })),
  });
});

// Horários livres
router.get("/:slug/slots", (req, res) => {
  const user = db().users.find((u) => u.slug === req.params.slug);
  if (!user) return res.status(404).json({ error: "Estúdio não encontrado." });
  const service = db().services.find((s) => s.id === req.query.serviceId && s.userId === user.id);
  if (!service) return res.status(404).json({ error: "Serviço não encontrado." });
  const date = req.query.date;
  if (!date) return res.status(400).json({ error: "Informe a data." });
  res.json({ slots: availableSlots(user.id, service, date) });
});

// Cria agendamento (pendente de sinal) + cobrança Pix
router.post("/:slug/book", async (req, res) => {
  const user = db().users.find((u) => u.slug === req.params.slug);
  if (!user) return res.status(404).json({ error: "Estúdio não encontrado." });
  const { serviceId, date, time, clientName, clientPhone } = req.body || {};
  const service = db().services.find((s) => s.id === serviceId && s.userId === user.id);
  if (!service) return res.status(404).json({ error: "Serviço não encontrado." });
  if (!date || !time || !clientName || !clientPhone)
    return res.status(400).json({ error: "Preencha nome, WhatsApp, data e horário." });

  const free = availableSlots(user.id, service, date).includes(time);
  if (!free) return res.status(409).json({ error: "Esse horário acabou de ser reservado. Escolha outro." });

  const depositAmount = Math.round(service.price * (service.depositPct / 100) * 100) / 100;
  const booking = {
    id: id(),
    userId: user.id,
    serviceId,
    serviceName: service.name,
    clientName,
    clientPhone,
    date,
    time,
    durationMin: service.durationMin,
    totalPrice: service.price,
    depositAmount,
    depositPaid: false,
    status: "pending_deposit",
    source: "online",
    recoveredFromId: null,
    createdAt: new Date().toISOString(),
  };
  db().bookings.push(booking);

  const charge = await createCharge({
    amount: depositAmount,
    description: `Sinal ${service.name} - ${user.studioName}`,
    pixKey: user.pixKey,
    studioName: user.studioName,
  });
  db().payments.push({
    id: charge.id, bookingId: booking.id, amount: depositAmount,
    brcode: charge.brcode, status: "pending", createdAt: new Date().toISOString(), paidAt: null,
  });
  save();

  res.json({
    bookingId: booking.id,
    deposit: depositAmount,
    total: service.price,
    pix: { id: charge.id, brcode: charge.brcode, qrDataUrl: charge.qrDataUrl, live: charge.live },
  });
});

// Confirma pagamento do sinal (no demo, acionado pelo botão "Já paguei";
// em produção, isso vem por webhook do provedor Pix).
router.post("/booking/:id/confirm-payment", async (req, res) => {
  const booking = db().bookings.find((b) => b.id === req.params.id);
  if (!booking) return res.status(404).json({ error: "Agendamento não encontrado." });
  const user = db().users.find((u) => u.id === booking.userId);
  const payment = db().payments.find((p) => p.bookingId === booking.id && p.status === "pending");

  if (payment) { payment.status = "paid"; payment.paidAt = new Date().toISOString(); }
  booking.depositPaid = true;
  booking.depositPaidAt = new Date().toISOString();
  booking.status = "confirmed";
  save();

  await wa.send({
    userId: user.id, bookingId: booking.id, to: booking.clientPhone, type: "confirmacao",
    vars: { studio: user.studioName, service: booking.serviceName, when: fmtWhen(booking.date, booking.time) },
  });

  res.json({
    ok: true,
    booking: {
      id: booking.id, service: booking.serviceName, date: booking.date, time: booking.time,
      deposit: booking.depositAmount, total: booking.totalPrice, studio: user.studioName,
    },
  });
});

// Entrar na lista de espera (quando não há horário, ou por opção)
router.post("/:slug/waitlist", (req, res) => {
  const user = db().users.find((u) => u.slug === req.params.slug);
  if (!user) return res.status(404).json({ error: "Estúdio não encontrado." });
  const { serviceId, clientName, clientPhone, preferredDate } = req.body || {};
  if (!clientName || !clientPhone) return res.status(400).json({ error: "Informe nome e WhatsApp." });
  const entry = {
    id: id(), userId: user.id, serviceId: serviceId || null,
    clientName, clientPhone, preferredDate: preferredDate || null,
    status: "waiting", createdAt: new Date().toISOString(),
  };
  db().waitlist.push(entry);
  save();
  res.json({ ok: true });
});

export default router;
