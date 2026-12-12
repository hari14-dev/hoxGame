# Mini Battle Arena (Self-Hosted)

A self-hosted version of **Mini Battle Arena** that lets friends join with just a link and a 4-letter room code — **no Claude account required**.

## Option 1: Free Static Hosting (No Server Required)

Upload **only `index.html`** to any static host:

- **Netlify Drop:** Go to https://app.netlify.com/drop and drag the `mini-battle-arena-selfhosted` folder (or just `index.html`) onto the page.
- **GitHub Pages:** Create a repo, upload `index.html`, and enable **Settings → Pages**.
- **Cloudflare Pages / Vercel:** Deploy the folder as a static site.

How it works in static mode:
- Automatically connects players via **WebRTC Peer-to-Peer (PeerJS)**.
- Click **Play with friends → Create room** and share the `#CODE` link.
- *Note:* Most home Wi-Fi and mobile connections work with P2P, though strict corporate firewalls or carrier symmetric NATs can occasionally block direct WebRTC connections.

---

## Option 2: Node.js Server (100% Reliable on Every Network)

If any friend's mobile network blocks P2P WebRTC, run the included zero-dependency Node.js server (`server.js`). `index.html` automatically detects `/bma-config.json` and switches to the **WebSocket Relay** on `/ws`.

### Run locally (with a public tunnel)
```bash
node server.js
```
Open `http://localhost:3000`. To share with friends outside your Wi-Fi, expose port `3000` with a tunnel such as Cloudflare Tunnel (`cloudflared tunnel --url http://localhost:3000`) or ngrok (`ngrok http 3000`).

### Deploy to a cloud host (Render / Railway / Fly.io)
- Start command: `node server.js`
- Environment variable: `PORT` (handled automatically)
- No `npm install` needed (`server.js` uses only built-in Node.js modules).
