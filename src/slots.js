import { db } from "./db.js";

const OPEN = 9 * 60;   // 09:00
const CLOSE = 18 * 60; // 18:00
const STEP = 30;       // grade de 30 min

const toMin = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
const toHHMM = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

// Retorna horários livres para um serviço numa data, respeitando duração e bookings ativos.
export function availableSlots(userId, service, dateStr) {
  const taken = db()
    .bookings.filter(
      (b) => b.userId === userId && b.date === dateStr && ["pending_deposit", "confirmed", "completed"].includes(b.status)
    )
    .map((b) => {
      const start = toMin(b.time);
      const svc = db().services.find((s) => s.id === b.serviceId);
      const dur = svc ? svc.durationMin : 60;
      return [start, start + dur];
    });

  const slots = [];
  for (let t = OPEN; t + service.durationMin <= CLOSE; t += STEP) {
    const end = t + service.durationMin;
    const overlap = taken.some(([s, e]) => t < e && end > s);
    if (!overlap) slots.push(toHHMM(t));
  }
  return slots;
}
