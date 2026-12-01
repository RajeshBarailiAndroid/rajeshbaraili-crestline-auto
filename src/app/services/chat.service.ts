import { Injectable, NgZone, inject, signal } from '@angular/core';
import { SITE } from '../app.config';

export type Sender = 'bot' | 'user' | 'agent';
export interface ChatMessage { from: Sender; text: string; time: number; }

const STORE_KEY = 'crestline_chat_session';

/**
 * Chat logic.
 * - Demo mode (SITE.chatLive = false): replies are simulated.
 * - Live mode: messages go to server/index.js, which forwards them to your WhatsApp.
 *   Your WhatsApp replies come back over Server-Sent Events, only to this visitor's session.
 */
@Injectable({ providedIn: 'root' })
export class ChatService {
  private zone = inject(NgZone);
  private sessionId: string | null = null;
  private stream?: EventSource;

  messages = signal<ChatMessage[]>([
    { from: 'bot', text: `Hi, welcome to ${SITE.name}! How can we help you today?`, time: Date.now() },
  ]);
  leadSent = signal(false);
  name = signal('');

  constructor() {
    if (!SITE.chatLive) return;
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (saved?.sessionId) {
        this.sessionId = saved.sessionId;
        this.name.set(saved.name || '');
        this.leadSent.set(true);
        this.loadHistory();
        this.listen();
      }
    } catch { /* storage unavailable */ }
  }

  push(from: Sender, text: string) {
    this.messages.update((m) => [...m, { from, text, time: Date.now() }]);
  }

  async startLead(name: string, phone: string, topic: string) {
    this.name.set(name);
    this.leadSent.set(true);
    if (!SITE.chatLive) {
      setTimeout(() => this.push('agent', `Hi ${name || 'there'}, this is [AGENT NAME] from ${SITE.name}. How can I help you today?`), 2500);
      return;
    }
    const res = await fetch(`${SITE.apiBase}/chat/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, topic }),
    });
    const data = await res.json();
    this.sessionId = data.sessionId;
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ sessionId: this.sessionId, name })); } catch {}
    this.listen();
  }

  async send(text: string) {
    this.push('user', text);
    if (!SITE.chatLive || !this.sessionId) {
      if (!SITE.chatLive) setTimeout(() => this.push('agent', 'Thanks for your message! Let me check that for you.'), 2000);
      else this.push('bot', 'Please share your name and number first so our team can reply to you.');
      return;
    }
    await fetch(`${SITE.apiBase}/chat/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: this.sessionId, text }),
    });
  }

  private async loadHistory() {
    const res = await fetch(`${SITE.apiBase}/chat/history?sessionId=${encodeURIComponent(this.sessionId!)}`);
    if (!res.ok) return;
    const data = await res.json();
    if (Array.isArray(data.messages) && data.messages.length) this.messages.set(data.messages);
  }

  private listen() {
    this.stream?.close();
    this.stream = new EventSource(`${SITE.apiBase}/chat/stream?sessionId=${encodeURIComponent(this.sessionId!)}`);
    this.stream.onmessage = (e) => {
      const msg = JSON.parse(e.data) as ChatMessage;
      this.zone.run(() => this.messages.update((m) => [...m, msg]));
    };
  }
}
