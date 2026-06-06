import express from "express";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

import { db } from "./src/db.js";
import authRoutes from "./src/routes/auth.js";
import serviceRoutes from "./src/routes/services.js";
import publicRoutes from "./src/routes/public.js";
import bookingRoutes from "./src/routes/bookings.js";
import waitlistRoutes from "./src/routes/waitlist.js";
import dashboardRoutes from "./src/routes/dashboard.js";
import * as pix from "./src/integrations/pix.js";
import * as wa from "./src/integrations/whatsapp.js";

// carrega .env se existir (parser mínimo, sem dependência)
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const PUB = path.join(__dirname, "public");

// API
app.use("/api/auth", authRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/waitlist", waitlistRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.get("/api/config", (req, res) =>
  res.json({ pixLive: pix.isLive(), whatsappLive: wa.isLive() })
);

// Páginas do app (servidas como arquivos estáticos)
app.get("/", (req, res) => res.sendFile(path.join(PUB, "index.html")));
app.get("/painel", (req, res) => res.sendFile(path.join(PUB, "painel.html")));
app.get("/servicos", (req, res) => res.sendFile(path.join(PUB, "servicos.html")));
app.get("/b/:slug", (req, res) => res.sendFile(path.join(PUB, "book.html")));

app.use(express.static(PUB));

app.use((req, res) => res.status(404).sendFile(path.join(PUB, "index.html")));

// Auto-seed: em um ambiente novo (ex.: primeiro deploy), cria os dados de
// demonstração sozinho para o login funcionar de imediato. Desative com AUTO_SEED=false.
if (process.env.AUTO_SEED !== "false" && db().users.length === 0) {
  await import("./src/seed.js");
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n  Confirmô rodando em http://localhost:${PORT}`);
  console.log(`  Pix: ${pix.isLive() ? "AO VIVO" : "modo demo"} · WhatsApp: ${wa.isLive() ? "AO VIVO" : "modo demo"}`);
  console.log(`  Dica: rode "npm run seed" para criar dados de demonstração.\n`);
});
