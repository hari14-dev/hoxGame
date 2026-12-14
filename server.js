// Zero-dependency Node.js static + WebSocket room relay server for Mini Battle Arena.
// Run: node server.js   (default port 3000, or set PORT=8080)

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const INDEX_PATH = path.join(__dirname, 'index.html');
const PUBLIC_DIR = path.resolve(__dirname, 'public');
const MIME_TYPES = {
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
};
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

/** @type {Map<string, Map<string, { id: string, isHost: boolean, presence: Record<string, any>, send: (obj: any) => void, close: () => void }>>} */
const rooms = new Map();
let nextPeerSeq = 1;

function mergePresence(target, patch) {
  for (const k of Object.keys(patch)) {
    if (patch[k] === null) delete target[k];
    else target[k] = patch[k];
  }
}

function encodeFrame(opcode, payloadBuf) {
  const len = payloadBuf.length;
  const hLen = len < 126 ? 2 : len < 65536 ? 4 : 10;
  const out = Buffer.allocUnsafe(hLen + len);
  out[0] = 0x80 | opcode;
  if (len < 126) {
    out[1] = len;
  } else if (len < 65536) {
    out[1] = 126;
    out.writeUInt16BE(len, 2);
  } else {
    out[1] = 127;
    out.writeBigUInt64BE(BigInt(len), 2);
  }
  payloadBuf.copy(out, hLen);
  return out;
}

function encodeTextFrame(obj) {
  return encodeFrame(0x1, Buffer.from(JSON.stringify(obj), 'utf8'));
}

const staticCache = new Map();
function serveCachedFile(filePath, contentType, req, res) {
  let cached = staticCache.get(filePath);
  if (!cached) {
    try {
      const stat = fs.statSync(filePath);
      const data = fs.readFileSync(filePath);
      const etag = `"${stat.size}-${Math.floor(stat.mtimeMs).toString(36)}"`;
      cached = { data, etag, contentType };
      staticCache.set(filePath, cached);
    } catch {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
  }
  if (req.headers['if-none-match'] === cached.etag) {
    res.writeHead(304, { ETag: cached.etag, 'Cache-Control': 'no-cache' });
    res.end();
    return;
  }
  res.writeHead(200, {
    'Content-Type': cached.contentType,
    'Content-Length': cached.data.length,
    ETag: cached.etag,
    'Cache-Control': 'no-cache',
  });
  res.end(cached.data);
}

function attachWs(socket, onMessage, onClose) {
  let buf = Buffer.alloc(0);
  let closed = false;
  let alive = true;
  let fragChunks = null;

  function sendRawBuf(frameBuf) {
    if (closed || socket.destroyed) return;
    try {
      socket.write(frameBuf);
    } catch {
      close();
    }
  }

  function sendRaw(opcode, payload) {
    const data = typeof payload === 'string' ? Buffer.from(payload, 'utf8') : payload;
    sendRawBuf(encodeFrame(opcode, data));
  }

  function close() {
    if (closed) return;
    closed = true;
    try {
      sendRaw(0x8, Buffer.alloc(0));
      socket.end();
    } catch {}
    onClose();
  }

  socket.on('data', chunk => {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 2) {
      const b0 = buf[0];
      const b1 = buf[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let offset = 2;
      let len = b1 & 0x7f;

      if (len === 126) {
        if (buf.length < 4) return;
        len = buf.readUInt16BE(2);
        offset = 4;
      } else if (len === 127) {
        if (buf.length < 10) return;
        const bigLen = buf.readBigUInt64BE(2);
        if (bigLen > 1048576n) {
          close();
          return;
        }
        len = Number(bigLen);
        offset = 10;
      }

      if (len > 1048576) {
        close();
        return;
      }

      const maskLen = masked ? 4 : 0;
      if (buf.length < offset + maskLen + len) return;

      const maskKey = masked ? buf.subarray(offset, offset + 4) : null;
      offset += maskLen;
      const payload = Buffer.from(buf.subarray(offset, offset + len));
      buf = buf.subarray(offset + len);

      if (masked && maskKey) {
        for (let i = 0; i < payload.length; i++) {
          payload[i] ^= maskKey[i & 3];
        }
      }

      if (opcode === 0x8) {
        close();
        return;
      }
      if (opcode === 0x9) {
        alive = true;
        sendRaw(0xA, payload);
        continue;
      }
      if (opcode === 0xA) {
        alive = true;
        continue;
      }

      if (opcode === 0x1 || opcode === 0x0) {
        alive = true;
        if (!fin) {
          fragChunks = fragChunks ? Buffer.concat([fragChunks, payload]) : payload;
          continue;
        }
        const full = fragChunks ? Buffer.concat([fragChunks, payload]) : payload;
        fragChunks = null;
        onMessage(full.toString('utf8'));
      }
    }
  });

  socket.on('close', close);
  socket.on('error', close);

  return {
    send(obj) {
      sendRawBuf(encodeTextFrame(obj));
    },
    sendFrame: sendRawBuf,
    ping() {
      if (closed) return;
      if (!alive) {
        close();
        return;
      }
      alive = false;
      sendRaw(0x9, Buffer.alloc(0));
    },
    backlog() {
      return socket.writableLength;
    },
    close,
  };
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('ok');
    return;
  }
  if (urlPath === '/bma-config.json') {
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end('{"ws":true}');
    return;
  }
  if (urlPath === '/' || urlPath === '/index.html') {
    serveCachedFile(INDEX_PATH, 'text/html; charset=utf-8', req, res);
    return;
  }
  if (urlPath.startsWith('/public/')) {
    const rel = path.normalize(urlPath.slice('/public/'.length)).replace(/^([/\\])+/, '');
    const filePath = path.resolve(PUBLIC_DIR, rel);
    if (filePath.startsWith(PUBLIC_DIR + path.sep)) {
      const ext = path.extname(filePath).toLowerCase();
      serveCachedFile(filePath, MIME_TYPES[ext] || 'application/octet-stream', req, res);
      return;
    }
  }
  res.writeHead(404);
  res.end('Not found');
});

server.on('upgrade', (req, socket) => {
  const urlPath = (req.url || '/').split('?')[0];
  const key = req.headers['sec-websocket-key'];
  if (urlPath !== '/ws' || !key) {
    socket.destroy();
    return;
  }
  const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
  socket.setNoDelay(true);
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
      'Upgrade: websocket\r\n' +
      'Connection: Upgrade\r\n' +
      `Sec-WebSocket-Accept: ${accept}\r\n\r\n`,
  );

  let currentRoom = null;
  let peerEntry = null;

  const conn = attachWs(
    socket,
    raw => {
      let msg;
      try {
        msg = JSON.parse(raw);
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object') return;
      if (msg.t === 'ping') {
        conn.send({ t: 'pong' });
        return;
      }

      if (msg.t === 'join' && !peerEntry) {
        const roomName = String(msg.room || '').slice(0, 48);
        const isHost = !!msg.host;
        if (!roomName) {
          conn.send({ t: 'err', code: 'bad_request' });
          conn.close();
          return;
        }
        let room = rooms.get(roomName);
        if (isHost) {
          if (room && [...room.values()].some(p => p.isHost)) {
            conn.send({ t: 'err', code: 'unavailable-id' });
            conn.close();
            return;
          }
          if (!room) {
            room = new Map();
            rooms.set(roomName, room);
          }
        } else {
          if (!room || ![...room.values()].some(p => p.isHost)) {
            conn.send({ t: 'err', code: 'peer-unavailable' });
            conn.close();
            return;
          }
          if (room.size >= 16) {
            conn.send({ t: 'err', code: 'room_full' });
            conn.close();
            return;
          }
        }

        const id = 'p' + nextPeerSeq++;
        currentRoom = roomName;
        peerEntry = {
          id,
          isHost,
          presence: {},
          send: conn.send,
          sendFrame: conn.sendFrame,
          ping: conn.ping,
          backlog: conn.backlog,
          close: conn.close,
        };
        room.set(id, peerEntry);

        const list = [...room.values()].map(p => ({ peer: p.id, presence: p.presence }));
        conn.send({ t: 'init', selfId: id, peers: list });
        const joinFrame = encodeTextFrame({ t: 'join', peer: id, presence: {} });
        for (const p of room.values()) {
          if (p.id !== id) p.sendFrame(joinFrame);
        }
        return;
      }

      if (msg.t === 'pr' && peerEntry && msg.patch && typeof msg.patch === 'object') {
        mergePresence(peerEntry.presence, msg.patch);
        const room = rooms.get(currentRoom);
        if (!room) return;
        const keys = Object.keys(msg.patch);
        const snapOnly = keys.length === 1 && keys[0] === 'sn';
        const inputOnly =
          !peerEntry.isHost &&
          keys.every(k => k === 'in' || k === 'a' || k === 'pc' || k === 'k' || k === 'pc2');
        const frameBuf = encodeTextFrame({ t: 'pr', peer: peerEntry.id, patch: msg.patch });
        for (const p of room.values()) {
          if (p.id === peerEntry.id) continue;
          if (inputOnly && !p.isHost) continue;
          // drop stale snapshots for a client whose connection is backed up, so it catches up instead of lagging further
          if (snapOnly && p.backlog() > 65536) continue;
          p.sendFrame(frameBuf);
        }
      }
    },
    () => {
      if (!peerEntry || !currentRoom) return;
      const room = rooms.get(currentRoom);
      if (!room) return;
      room.delete(peerEntry.id);
      if (room.size === 0) {
        rooms.delete(currentRoom);
      } else {
        const leftFrame = encodeTextFrame({ t: 'left', peer: peerEntry.id });
        for (const p of room.values()) p.sendFrame(leftFrame);
      }
      peerEntry = null;
      currentRoom = null;
    },
  );
});

const hbTimer = setInterval(() => {
  for (const room of rooms.values()) {
    for (const p of room.values()) p.ping();
  }
}, 25000);
hbTimer.unref?.();

server.listen(PORT, () => {
  console.log(`Mini Battle Arena server running at http://localhost:${PORT}`);
});