import { AfterViewChecked, Component, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChatService } from '../services/chat.service';
import { SITE } from '../app.config';

const ANSWERS: Record<string, string> = {
  'Shop cars': 'Great! We have new, used and certified cars. Tell us the model or budget you have in mind, or leave your details and an advisor will send you matching cars.',
  'Financing': 'Yes, we offer financing on new and used cars, with options for different credit histories. Leave your name and number and our finance team will share your rate and monthly payment.',
  'Trade-in value': 'We can make you an offer on your current car. Leave your details and we will ask for the make, model and mileage.',
  'Book service': 'Happy to help with service. Leave your details and a preferred time, and we will confirm your booking.',
};

@Component({
  selector: 'app-chat-widget',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="chat-root">
      @if (open()) {
        <section class="chat-panel" role="dialog" aria-label="Chat with {{ site.name }}">
          <header class="chat-head">
            <div class="chat-avatar">CA</div>
            <div class="chat-title"><strong>{{ site.name }}</strong><span>Chat with our sales &amp; finance team</span></div>
            <button type="button" class="icon-btn" aria-label="Close chat" (click)="open.set(false)">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15"/></svg>
            </button>
          </header>

          <div class="chat-body" #scroller aria-live="polite">
            @for (m of chat.messages(); track $index) {
              <div [class]="'msg msg-' + m.from">
                @if (m.from === 'agent') { <span class="msg-meta">Replied via WhatsApp</span> }
                <div class="bubble">{{ m.text }}</div>
              </div>
            }

            @if (showQuick()) {
              <div class="quick">
                @for (q of quick; track q) { <button type="button" (click)="pick(q)">{{ q }}</button> }
              </div>
            }

            @if (showForm()) {
              <form class="lead-form" (ngSubmit)="submitLead()">
                <label>Your name <input name="name" [(ngModel)]="leadName" required autocomplete="name"></label>
                <label>Phone / WhatsApp number <input name="phone" type="tel" [(ngModel)]="leadPhone" required autocomplete="tel"></label>
                <button type="submit" class="btn btn-primary btn-block" [disabled]="!leadName.trim() || !leadPhone.trim()">Send my details</button>
              </form>
            }

            @if (chat.leadSent() && site.whatsappNumber) {
              <a class="wa-btn" [href]="'https://wa.me/' + site.whatsappNumber" target="_blank" rel="noopener">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.3z"/></svg>
                Continue on WhatsApp
              </a>
            }
          </div>

          <form class="chat-input" (ngSubmit)="send()">
            <label for="chat-text" class="sr-only">Type a message</label>
            <input id="chat-text" name="draft" placeholder="Type a message…" [(ngModel)]="draft" autocomplete="off">
            <button type="submit" class="send-btn" aria-label="Send message">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg>
            </button>
          </form>
        </section>
      }

      <button type="button" class="chat-launcher" [attr.aria-label]="open() ? 'Close chat' : 'Open chat'" (click)="open.set(!open())">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/></svg>
      </button>
    </div>
  `,
})
export class ChatWidgetComponent implements AfterViewChecked {
  chat = inject(ChatService);
  site = SITE;
  quick = Object.keys(ANSWERS);

  open = signal(false);
  showQuick = signal(!this.chat.leadSent());
  showForm = signal(false);
  topic = '';
  draft = '';
  leadName = '';
  leadPhone = '';

  @ViewChild('scroller') scroller?: ElementRef<HTMLDivElement>;
  private lastCount = 0;

  ngAfterViewChecked() {
    const n = this.chat.messages().length;
    if (this.scroller && n !== this.lastCount) {
      this.lastCount = n;
      const el = this.scroller.nativeElement;
      el.scrollTop = el.scrollHeight;
    }
  }

  pick(q: string) {
    this.topic = q;
    this.showQuick.set(false);
    this.chat.push('user', q);
    this.chat.push('bot', ANSWERS[q]);
    if (!this.chat.leadSent()) this.showForm.set(true);
  }

  async submitLead() {
    const name = this.leadName.trim();
    const phone = this.leadPhone.trim();
    if (!name || !phone) return;
    this.showForm.set(false);
    this.chat.push('bot', `Thanks, ${name}! Your details were sent to our team. They will reply right here in this chat${this.site.whatsappNumber ? ', or you can continue on WhatsApp' : ''}.`);
    await this.chat.startLead(name, phone, this.topic);
  }

  async send() {
    const text = this.draft.trim();
    if (!text) return;
    this.draft = '';
    this.showQuick.set(false);
    await this.chat.send(text);
    if (!this.chat.leadSent() && !this.showForm()) this.showForm.set(true);
  }
}
