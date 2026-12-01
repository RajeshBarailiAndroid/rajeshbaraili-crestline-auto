# Crestline Auto – Car Dealership Website (Angular)

A responsive car dealership website: header with a mobile menu, car search, body-style shortcuts, featured vehicles, trade-in, financing, service and a store finder. It also has a live chat widget that can connect to WhatsApp.

## Run the website

```bash
npm install
npm start            # http://localhost:4200
```

The chat starts in **demo mode**, so replies are simulated.

## Customize

- `src/app/app.config.ts`: business name, phone, WhatsApp number, live chat on/off
- `src/app/components/home.component.ts`: vehicles, makes and page text
- `src/styles.css`: colors (the `:root` variables at the top) and layout
- Replace the `[PRICE]`, `[VEHICLE PHOTO]`, `[MAP]` and similar placeholders with your real content.

## Connect the chat to WhatsApp

1. Create a WhatsApp Business app in Meta for Developers and get a **permanent token** and your **Phone Number ID**.
2. Copy `.env.example` to `.env` and fill it in. Your own number goes in `AGENT_WHATSAPP`.
3. Start the server: `node --env-file=.env server/index.js` (Node 20+).
4. In Meta, set the webhook URL to `https://YOUR-DOMAIN/webhook`, use the same `VERIFY_TOKEN`, and subscribe to **messages**.
   For local testing, expose port 3000 with a tunnel (e.g. ngrok).
5. In `app.config.ts`, set `chatLive: true` and `whatsappNumber`.
6. Run `npm start` (it sends `/api` to the server on port 3000).

**How replies work:** each website lead reaches your WhatsApp as "New website lead #AB12 …".
Use **Reply** on that message in WhatsApp, or start your message with `#AB12`. Your answer then appears in that visitor's chat on the website, and only theirs. The visitor's session is remembered in their browser, so reloading the page keeps the conversation.

**WhatsApp rules:** your business number can send free-form messages to your own WhatsApp only within 24 hours of the last message you sent to it. Send any message (e.g. "hi") from your WhatsApp to the business number each day, or use an approved template.

## Production

```bash
npm run build
node --env-file=.env server/index.js    # serves the site and the chat API on one port
```

The server keeps chats in memory. Add a database if chats must survive a restart.
