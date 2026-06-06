// Helpers compartilhados pelo front-end.
async function api(path, opts = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch {}
  if (!res.ok) throw new Error(data.error || "Erro inesperado");
  return data;
}

const money = (v) =>
  (v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function el(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstChild;
}

function fmtDateBR(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}`;
}

// Garante autenticação em páginas do painel; redireciona se não logado.
async function requireUser() {
  try {
    const { user } = await api("/api/auth/me");
    if (!user) { location.href = "/"; return null; }
    return user;
  } catch {
    location.href = "/";
    return null;
  }
}

const statusChip = {
  pending_deposit: '<span class="chip amber">Aguardando sinal</span>',
  confirmed: '<span class="chip green">Sinal pago</span>',
  completed: '<span class="chip purple">Concluído</span>',
  canceled: '<span class="chip gray">Cancelado</span>',
  no_show: '<span class="chip red">Faltou</span>',
};
