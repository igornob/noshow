// Envio de WhatsApp. Em modo demo, registra a mensagem no banco e loga no console.
// Para produção, plugue a WhatsApp Cloud API no ponto indicado (send).
import { db, save, id } from "../db.js";

const LIVE = !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID);

const TEMPLATES = {
  confirmacao: ({ studio, service, when }) =>
    `✅ Agendamento confirmado em ${studio}!\n${service} — ${when}.\nSeu sinal foi recebido. Até lá! 💜`,
  lembrete_24h: ({ service, when }) =>
    `⏰ Lembrete: seu horário de ${service} é amanhã (${when}). Qualquer coisa, é só responder aqui.`,
  lembrete_2h: ({ service, when }) =>
    `⏰ Faltam ~2h para seu horário de ${service} (${when}). Te esperamos!`,
  espera_vaga: ({ service, when }) =>
    `Oi! Vagou um horário para ${service} em ${when}. Quer garantir? Responda SIM 💜`,
  recuperado: ({ service, when }) =>
    `🎉 Prontinho! Seu ${service} ficou confirmado para ${when}. Te esperamos!`,
};

/**
 * Envia (ou simula) uma mensagem de WhatsApp e registra no histórico.
 */
export async function send({ userId, bookingId = null, to, type, vars = {} }) {
  const body = (TEMPLATES[type] || (() => type))(vars);
  if (LIVE) {
    // TODO produção: WhatsApp Cloud API
    // await fetch(`https://graph.facebook.com/v20.0/${process.env.WHATSAPP_PHONE_ID}/messages`, {
    //   method: "POST",
    //   headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    //   body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body } }),
    // });
  } else {
    console.log(`[WhatsApp→${to}] ${body.replace(/\n/g, " ")}`);
  }
  const msg = { id: id(), userId, bookingId, to, channel: "whatsapp", type, body, live: LIVE, createdAt: new Date().toISOString() };
  db().messages.push(msg);
  save();
  return msg;
}

export function isLive() {
  return LIVE;
}
