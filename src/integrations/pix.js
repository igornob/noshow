// Integração Pix. Em modo demo, gera um BR Code falso + QR.
// Para produção, plugue o Mercado Pago no ponto indicado (createCharge).
import QRCode from "qrcode";
import crypto from "node:crypto";

const LIVE = !!process.env.MERCADOPAGO_ACCESS_TOKEN;

// Monta um "copia e cola" no formato EMV (apenas ilustrativo no modo demo).
function fakeBrCode({ amount, pixKey, name }) {
  const val = amount.toFixed(2);
  const key = pixKey || "demo@confirmo.app";
  // Não é um BR Code 100% válido para banco — serve para o protótipo.
  return [
    "00020126",
    `0014BR.GOV.BCB.PIX01${String(key.length).padStart(2, "0")}${key}`,
    "52040000530398654",
    String(val.length).padStart(2, "0") + val,
    "5802BR",
    `59${String((name || "CONFIRMO").length).padStart(2, "0")}${(name || "CONFIRMO").toUpperCase().slice(0, 25)}`,
    "6009SAO PAULO",
    "6304" + crypto.randomBytes(2).toString("hex").toUpperCase(),
  ].join("");
}

/**
 * Cria uma cobrança Pix.
 * @returns {{ id, brcode, qrDataUrl, status, live }}
 */
export async function createCharge({ amount, description, pixKey, studioName }) {
  if (LIVE) {
    // TODO produção: chamar Mercado Pago
    // const res = await fetch("https://api.mercadopago.com/v1/payments", {
    //   method: "POST",
    //   headers: { Authorization: `Bearer ${process.env.MERCADOPAGO_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    //   body: JSON.stringify({ transaction_amount: amount, description, payment_method_id: "pix", payer: { email: ... } }),
    // });
    // const data = await res.json();
    // return { id: data.id, brcode: data.point_of_interaction.transaction_data.qr_code, qrDataUrl: ..., status: "pending", live: true };
  }
  const brcode = fakeBrCode({ amount, pixKey, name: studioName });
  const qrDataUrl = await QRCode.toDataURL(brcode, { margin: 1, width: 220 });
  return { id: "pix_" + crypto.randomUUID(), brcode, qrDataUrl, status: "pending", live: false };
}

// Em produção isso vem por webhook do Mercado Pago. No demo, confirmamos sob demanda.
export function isLive() {
  return LIVE;
}
