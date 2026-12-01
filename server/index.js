/**
 * Crestline Auto – web chat <-> WhatsApp bridge (WhatsApp Cloud API).
 *
 * Flow:
 *  1. Visitor chats on the website -> POST /api/chat/start, /api/chat/message
 *  2. Server forwards each message to YOUR WhatsApp (AGENT_WHATSAPP) from your business number.
 *  3. You reply in WhatsApp by swiping/replying to that message (or start your reply with #<code>).
 *  4. Meta calls POST /webhook -> server finds the visitor -> pushes the reply to ONLY that
 *     visitor's browser over Server-Sent Events (/api/chat/stream).
 *
 * Env vars (see .env.example):
 *   WA_TOKEN, WA_PHONE_NUMBER_ID, AGENT_WHATSAPP, VERIFY_TOKEN, GRAPH_VERSION, PORT
 *
 * NOTE: sessions are kept in memory for simplicity. Use a database (e.g. Postgres, Redis)
 * in production so chats survive a restart.
 */
const express = require('express');
const crypto = require('crypto');
const path = require('path');

const {
  WA_TOKEN,
  WA_PHONE_NUMBER_ID,
  AGENT_WHATSAPP,
  VERIFY_TOKEN = 'change-me',
  GRAPH_VERSION = 'v21.0',
  PORT = 3000,
} = process.env;

const app = express();
app.use(express.json());

/** sessionId -> { code, name, phone, messages: [], clients: Set<res> } */
const sessions = new Map();
/** WhatsApp message id we sent -> sessionId (so a reply can be matched to a visitor) */
const waIdToSession = new Map();
/** short code -> sessionId (fallback: agent types "#AB12 your reply") */
const codeToSession = new Map();

function newCode() {
  let c;
  do { c = crypto.randomBytes(2).toString('hex').toUpperCase(); } while (codeToSession.has(c));
  return c;
}

async function sendToAgent(text, sessionId) {
  if (!WA_TOKEN || !WA_PHONE_NUMBER_ID || !AGENT_WHATSAPP) {
    console.warn('[wa] missing env vars, not sending:', text);
    return;
  }
  const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${WA_PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${WA_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: AGENT_WHATSAPP,
      type: 'text',
      text: { body: text },
    }),
  });
  const data = await res.json();
  if (!res.ok) { console.error('[wa] send failed', JSON.stringify(data)); return; }
  const id = data.messages?.[0]?.id;
  if (id) waIdToSession.set(id, sessionId);
}

function pushToVisitor(sessionId, msg) {
  const s = sessions.get(sessionId);
  if (!s) return;
  s.messages.push(msg);
  for (const res of s.clients) res.write(`data: ${JSON.stringify(msg)}\n\n`);
}

// ---------- Website API ----------
app.post('/api/chat/start', async (req, res) => {
  const name = String(req.body.name || '').slice(0, 80);
  const phone = String(req.body.phone || '').slice(0, 30);
  const topic = String(req.body.topic || '').slice(0, 60);
  if (!name || !phone) return res.status(400).json({ error: 'name and phone required' });

  const sessionId = crypto.randomUUID();
  const code = newCode();
  sessions.set(sessionId, { code, name, phone, messages: [], clients: new Set() });
  codeToSession.set(code, sessionId);

  await sendToAgent(
    `New website lead #${code}\nName: ${name}\nPhone: ${phone}${topic ? `\nInterested in: ${topic}` : ''}\n\nReply to this message to answer them on the website.`,
    sessionId,
  );
  res.json({ sessionId });
});

app.post('/api/chat/message', async (req, res) => {
  const s = sessions.get(req.body.sessionId);
  const text = String(req.body.text || '').slice(0, 2000);
  if (!s || !text) return res.status(400).json({ error: 'bad request' });
  s.messages.push({ from: 'user', text, time: Date.now() });
  await sendToAgent(`#${s.code} ${s.name}: ${text}`, req.body.sessionId);
  res.json({ ok: true });
});

app.get('/api/chat/history', (req, res) => {
  const s = sessions.get(req.query.sessionId);
  if (!s) return res.status(404).json({ messages: [] });
  res.json({ messages: s.messages });
});

app.get('/api/chat/stream', (req, res) => {
  const s = sessions.get(req.query.sessionId);
  if (!s) return res.status(404).end();
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  res.flushHeaders();
  s.clients.add(res);
  const ping = setInterval(() => res.write(': ping\n\n'), 25000);
  req.on('close', () => { clearInterval(ping); s.clients.delete(res); });
});

// ---------- WhatsApp webhook ----------
app.get('/webhook', (req, res) => {
  if (req.query['hub.mode'] === 'subscribe' && req.query['hub.verify_token'] === VERIFY_TOKEN) {
    return res.status(200).send(req.query['hub.challenge']);
  }
  res.sendStatus(403);
});

app.post('/webhook', (req, res) => {
  res.sendStatus(200); // acknowledge quickly
  const changes = req.body?.entry?.flatMap((e) => e.changes || []) || [];
  for (const ch of changes) {
    for (const m of ch.value?.messages || []) {
      if (m.type !== 'text' || m.from !== AGENT_WHATSAPP) continue;
      let text = m.text.body.trim();

      // 1) agent replied to a forwarded message
      let sessionId = m.context?.id && waIdToSession.get(m.context.id);
      // 2) or started the message with #CODE
      const match = text.match(/^#([0-9A-F]{4})\s+([\s\S]+)/i);
      if (!sessionId && match) {
        sessionId = codeToSession.get(match[1].toUpperCase());
        text = match[2];
      } else if (match && codeToSession.get(match[1].toUpperCase()) === sessionId) {
        text = match[2];
      }
      if (sessionId) pushToVisitor(sessionId, { from: 'agent', text, time: Date.now() });
      else console.warn('[wa] could not match reply to a visitor:', text);
    }
  }
});

// ---------- Serve the built Angular site (after `npm run build`) ----------
const dist = path.join(__dirname, '..', 'dist', 'crestline-auto', 'browser');
app.use(express.static(dist));
app.get(/^(?!\/api|\/webhook).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
