import { Router } from "express";
import { db } from "../db.js";
import { requireAuth } from "../auth.js";

const router = Router();
router.use(requireAuth);

const ym = (d) => (d || "").slice(0, 7);

router.get("/metrics", (req, res) => {
  const uid = req.user.id;
  const month = ym(new Date().toISOString());
  const today = new Date().toISOString().slice(0, 10);

  const bookings = db().bookings.filter((b) => b.userId === uid);
  const monthB = bookings.filter((b) => ym(b.date) === month);

  const recoveries = db().recoveries.filter((r) => r.userId === uid && ym(r.createdAt) === month);
  const payments = db().payments.filter((p) => {
    const b = db().bookings.find((x) => x.id === p.bookingId);
    return b && b.userId === uid && p.status === "paid" && ym(p.paidAt) === month;
  });

  const receitaRecuperada = recoveries.reduce((a, r) => a + r.amount, 0);
  const horariosReenchidos = recoveries.length;
  const sinaisRecebidos = payments.reduce((a, p) => a + p.amount, 0);
  const faltasEvitadas = monthB.filter((b) => b.depositPaid).length;

  const completed = monthB.filter((b) => b.status === "completed").length;
  const noShow = monthB.filter((b) => b.status === "no_show").length;
  const baseAtt = completed + noShow;
  const noShowRate = baseAtt ? Math.round((noShow / baseAtt) * 100) : 0;

  const todayB = bookings.filter((b) => b.date === today && ["confirmed", "completed"].includes(b.status));
  const receitaGarantidaHoje = todayB.reduce((a, b) => a + b.totalPrice, 0);

  const mrrCusto = 197; // mensalidade do plano Pro (para o card "já se pagou Nx")
  const pagouVezes = mrrCusto ? Math.floor((receitaRecuperada + sinaisRecebidos) / mrrCusto) : 0;

  res.json({
    month,
    receitaRecuperada,
    horariosReenchidos,
    sinaisRecebidos,
    faltasEvitadas,
    noShowRate,
    receitaGarantidaHoje,
    pagouVezes,
    totals: { agendamentos: monthB.length, confirmados: monthB.filter((b) => b.status === "confirmed").length },
  });
});

export default router;
