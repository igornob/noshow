# Confirmô

**Acabe com o no-show.** Sistema para profissionais de beleza de alto ticket (cílios, unhas, micropigmentação, tattoo) que cobra **sinal via Pix**, confirma e lembra pelo **WhatsApp**, e **reenche horários vagos** automaticamente pela lista de espera.

> MVP funcional. Roda 100% localmente em **modo demo** (Pix e WhatsApp simulados), sem precisar de nenhuma chave de API. As integrações reais (Mercado Pago + WhatsApp Cloud API) são plug-and-play.

---

## ⚡ Começar em 30 segundos

Requisito: **Node.js 20+**.

```bash
npm install      # instala dependências
npm run seed     # cria dados de demonstração
npm start        # sobe em http://localhost:3000
```

Abra **http://localhost:3000** e entre com:

- **E-mail:** `demo@confirmo.app`
- **Senha:** `demo1234`

A página pública de agendamento (a que o cliente final usa) fica em **http://localhost:3000/b/studio-bella-cilios**.

---

## 🎬 Roteiro de demonstração (siga nessa ordem)

1. **Painel** (`/painel`) — veja as métricas: receita recuperada, faltas evitadas, horários reenchidos, taxa de no-show.
2. **Página pública** (`/b/studio-bella-cilios`) — agende como se fosse cliente: escolha serviço → dia/horário → pague o sinal (clique em *Simular pagamento*) → veja a confirmação. O WhatsApp de confirmação é "enviado" (aparece no console do servidor).
3. **Volte ao painel** — o agendamento novo aparece na agenda e as métricas sobem.
4. **Recuperação de no-show:** na agenda, clique **Cancelar** em um horário. O Confirmô oferece a vaga à lista de espera (WhatsApp). No painel de **Lista de espera**, clique **"Aceitou (SIM)"** — o horário é reenchido, a receita recuperada sobe e o cliente é confirmado.
5. **Serviços** (`/servicos`) — crie/edite serviços e ajuste o **% do sinal** (padrão 25%). Copie seu link de agendamento.

---

## 🧩 Funcionalidades

- Cadastro/login de profissional (sessão por cookie assinado, senha com scrypt).
- CRUD de serviços com duração, preço e **% de sinal** configurável.
- Página pública de agendamento por estúdio (`/b/:slug`), mobile-first.
- Fluxo de **sinal via Pix**: gera cobrança + QR Code + copia-e-cola; confirma e trava o horário.
- **WhatsApp** automático: confirmação, lembretes e mensagens de recuperação (templates prontos).
- **Lista de espera** + **recuperação de no-show**: cancelou → oferece a vaga → aceite reenche o horário.
- **Painel** com métricas do mês e agenda do dia.

---

## 🏗️ Arquitetura

```
noshow/
├── server.js                 # Express: monta API + serve as páginas
├── package.json
├── .env.example              # variáveis (opcionais) para ativar integrações reais
├── src/
│   ├── db.js                 # persistência em JSON (data/db.json) — troque por Postgres em prod
│   ├── auth.js               # hash de senha + sessão por cookie + slug
│   ├── slots.js              # geração de horários livres
│   ├── seed.js               # dados de demonstração
│   ├── integrations/
│   │   ├── pix.js            # Pix (demo) — ponto de plugin do Mercado Pago
│   │   └── whatsapp.js       # WhatsApp (demo) — ponto de plugin da Cloud API
│   └── routes/
│       ├── auth.js  services.js  public.js  bookings.js  waitlist.js  dashboard.js
└── public/                   # front-end (HTML + CSS + JS puro)
    ├── index.html (landing/login)  painel.html  servicos.html  book.html
    ├── app.js  css/styles.css
```

**Stack:** Node + Express + JSON file store. Sem dependências nativas, sem banco para instalar — o foco do MVP é validar rápido. A forma das coleções (`users`, `services`, `bookings`, `waitlist`, `payments`, `recoveries`, `messages`) já está desenhada para migrar para Postgres/Prisma sem retrabalho.

---

## 🔌 Ativar Pix e WhatsApp de verdade

Copie `.env.example` para `.env` e preencha:

```
MERCADOPAGO_ACCESS_TOKEN=...     # ativa Pix real (src/integrations/pix.js)
WHATSAPP_TOKEN=...               # ativa WhatsApp Cloud API
WHATSAPP_PHONE_ID=...            # (src/integrations/whatsapp.js)
SESSION_SECRET=um-segredo-forte
```

Cada arquivo de integração tem o trecho de produção comentado, pronto para descomentar e ligar. Sem essas chaves, o app continua rodando em modo demo.

---

## 🗺️ Roadmap sugerido (pós-MVP)

- Webhook real do Pix (confirmação automática, sem o botão "Já paguei").
- Resposta "SIM" no WhatsApp aciona a recuperação sem clique no painel.
- Lembretes agendados (cron) 24h e 2h antes.
- Multi-profissional (planos Studio) e relatório mensal automático.
- Migração para Postgres + deploy (Railway/Render/Fly).

---

## 📄 Licença

Projeto privado de Igor. Uso interno.
