// Popula o banco com dados de demonstração.
// Uso: npm run seed   (login: demo@confirmo.app / senha: demo1234)
import { db, save, id } from "./db.js";
import { hashPassword, slugify } from "./auth.js";

const d = db();
// zera tudo
d.users = []; d.services = []; d.bookings = []; d.waitlist = [];
d.messages = []; d.payments = []; d.recoveries = [];

const now = new Date();
const iso = (date) => date.toISOString();
const todayStr = now.toISOString().slice(0, 10);
const monthAgoMid = new Date(now.getFullYear(), now.getMonth(), 5).toISOString();

const { salt, hash } = hashPassword("demo1234");
const user = {
  id: id(), name: "Bella Martins", studioName: "Studio Bella Cílios",
  slug: slugify("Studio Bella Cílios"), email: "demo@confirmo.app", phone: "(11) 99999-0000",
  pixKey: "demo@confirmo.app", depositDefault: 25, salt, passwordHash: hash, createdAt: iso(now),
};
d.users.push(user);

const mkService = (name, durationMin, price) => {
  const s = { id: id(), userId: user.id, name, durationMin, price, depositPct: 25, active: true, createdAt: iso(now) };
  d.services.push(s); return s;
};
const volume = mkService("Volume Russo", 150, 280);
const brasileiro = mkService("Volume Brasileiro", 120, 200);
const manut = mkService("Manutenção", 90, 130);

function mkBooking(service, clientName, clientPhone, date, time, status, opts = {}) {
  const depositAmount = Math.round(service.price * 0.25 * 100) / 100;
  const b = {
    id: id(), userId: user.id, serviceId: service.id, serviceName: service.name,
    clientName, clientPhone, date, time, durationMin: service.durationMin,
    totalPrice: service.price, depositAmount,
    depositPaid: status === "confirmed" || status === "completed",
    depositPaidAt: ["confirmed", "completed"].includes(status) ? iso(now) : null,
    status, source: opts.source || "online", recoveredFromId: opts.recoveredFromId || null,
    createdAt: opts.createdAt || iso(now),
  };
  d.bookings.push(b);
  if (b.depositPaid) {
    d.payments.push({ id: "pix_" + id(), bookingId: b.id, amount: depositAmount, brcode: "DEMO",
      status: "paid", createdAt: b.createdAt, paidAt: opts.paidAt || iso(now) });
  }
  return b;
}

// Agenda de hoje
mkBooking(brasileiro, "Ana Souza", "(11) 98888-1111", todayStr, "09:00", "confirmed");
mkBooking(manut, "Bia Lima", "(11) 98888-2222", todayStr, "11:30", "confirmed");
mkBooking(volume, "Carla Dias", "(11) 98888-3333", todayStr, "14:00", "confirmed");

// Histórico do mês (para métricas)
mkBooking(volume, "Duda R.", "(11) 97777-1111", todayStr.slice(0, 8) + "03", "10:00", "completed", { paidAt: monthAgoMid, createdAt: monthAgoMid });
mkBooking(brasileiro, "Fernanda", "(11) 97777-2222", todayStr.slice(0, 8) + "04", "15:00", "completed", { paidAt: monthAgoMid, createdAt: monthAgoMid });
mkBooking(manut, "Gabi", "(11) 97777-3333", todayStr.slice(0, 8) + "06", "16:00", "no_show", { createdAt: monthAgoMid });

// Uma recuperação já realizada neste mês
const original = mkBooking(volume, "Helena", "(11) 97777-4444", todayStr.slice(0, 8) + "07", "13:00", "canceled", { createdAt: monthAgoMid });
const recovered = mkBooking(volume, "Iara M.", "(11) 96666-1111", todayStr.slice(0, 8) + "07", "13:00", "completed", { source: "waitlist", recoveredFromId: original.id, paidAt: monthAgoMid, createdAt: monthAgoMid });
d.recoveries.push({ id: id(), userId: user.id, originalBookingId: original.id, newBookingId: recovered.id, amount: volume.price, createdAt: monthAgoMid });

// Lista de espera ativa
d.waitlist.push({ id: id(), userId: user.id, serviceId: volume.id, clientName: "Dani Alves",
  clientPhone: "(11) 95555-1111", preferredDate: todayStr, status: "waiting", createdAt: iso(now) });
d.waitlist.push({ id: id(), userId: user.id, serviceId: null, clientName: "Lú Costa",
  clientPhone: "(11) 95555-2222", preferredDate: null, status: "waiting", createdAt: iso(now) });

save();
console.log("Seed criado. Login: demo@confirmo.app / senha: demo1234");
console.log(`Link público de agendamento: /b/${user.slug}`);
