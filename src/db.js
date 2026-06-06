// Persistência simples em arquivo JSON. Zero dependências nativas.
// Para produção, troque por Postgres/Prisma — a forma das coleções já está pronta.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

const EMPTY = {
  users: [],
  services: [],
  bookings: [],
  waitlist: [],
  messages: [],
  payments: [],
  recoveries: [],
};

function ensure() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify(EMPTY, null, 2));
}

let cache = null;

export function db() {
  if (cache) return cache;
  ensure();
  try {
    cache = { ...EMPTY, ...JSON.parse(fs.readFileSync(DB_FILE, "utf8")) };
  } catch {
    cache = structuredClone(EMPTY);
  }
  return cache;
}

export function save() {
  ensure();
  fs.writeFileSync(DB_FILE, JSON.stringify(cache, null, 2));
}

export function id() {
  return crypto.randomUUID();
}

// Recarrega do disco (usado por scripts como o seed).
export function reload() {
  cache = null;
  return db();
}
