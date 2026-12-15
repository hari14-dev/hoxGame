// Zero-dependency Node.js static + WebSocket room relay server for Mini Battle Arena.
// Run: node server.js   (default port 3000, or set PORT=8080)

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const INDEX_PATH = path.join(__dirname, 'index.html');
const PUBLIC_DIR = path.resolve(__dirname, 'public');
const MAX_SIM_ROOMS = Number(process.env.MAX_SIM_ROOMS || 25);
const MIME_TYPES = {
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
};
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

/** @type {Map<string, { peers: Map<string, any>, useSrvSim: boolean, srvPresence: Record<string, any>, sim: any }>} */
const rooms = new Map();
let nextPeerSeq = 1;

let compiledGameScript = null;
try {
  const html = fs.readFileSync(INDEX_PATH, 'utf8');
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  if (m) {
    const bridge = `
globalThis.__srv = {
  setup(roomApi) {
    NET.on = 1; NET.host = 1; NET.cl = 0; NET.srvSim = 0; NET.srvAll = 1;
    NET.room = roomApi;
    NET.gid = 0; NET.rid = 0; NET.sq = 0; NET.bn = 0; NET.evq = [];
  },
  start(cfg, testCfg) {
    clearTimeout(NET.nt);
    if (cfg && typeof cfg === 'object') NET.cfg = { ...NET.cfg, ...cfg };
    if (testCfg && testCfg.active && Array.isArray(testCfg.list) && testCfg.list.length) {
      TEST.active = true;
      TEST.manual = !!testCfg.manual;
      TEST.list = [...testCfg.list];
      NET.cfg.mode = 'test';
      NET.cfg.rounds = TEST.list.length;
    } else {
      TEST.active = false;
    }
    hostStart();
  },
  retry() {
    clearTimeout(NET.nt);
    if (S === 'end' && Array.isArray(NET.prevSer)) NET.ser = [...NET.prevSer];
    NET.round = Math.max(0, NET.round - 1);
    nextRound();
  },
  next() {
    clearTimeout(NET.nt);
    if (TEST.active && NET.round >= NET.list.length) {
      const done = NET.list.length;
      TEST.active = false; S = 'menu'; P = [];
      NET.room.presence({ ph: 'lobby', rs: null, sn: null, ro: null, testDone: done });
      return false;
    }
    nextRound();
    return true;
  },
  lobby() {
    clearTimeout(NET.nt);
    TEST.active = false; S = 'menu'; P = [];
    NET.room.presence({ ph: 'lobby', rs: null, sn: null, ro: null });
  },
  syncPeers() { onPeers(); },
  tick(dt) {
    if (S === 'count' || S === 'play' || S === 'end') {
      simStep(dt);
      return true;
    }
    return false;
  },
  snap() { return snap(); },
  state() { return S; },
  endTick(dt) {
    if (S === 'end') T += dt;
  }
};`;
    compiledGameScript = new vm.Script(m[1] + '\n;' + bridge, { filename: 'game-sim.js' });
  }
} catch (err) {
  console.error('Failed to compile game simulation script:', err);
}

function createRoomSim(roomData, broadcastSimPatch) {
  if (!compiledGameScript) return null;
  const els = new Map();
  const mkEl = id => ({
    id, style: {}, dataset: {}, children: [], value: '60', textContent: '', innerHTML: '',
    classList: { add() {}, remove() {}, toggle() {} },
    querySelector: () => null, querySelectorAll: () => [], appendChild() {},
    getContext: () => new Proxy({}, { get: () => () => {} }),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
  });
  const timers = new Set();
  const realSetTimeout = (fn, ms, ...a) => {
    const t = setTimeout(() => { timers.delete(t); fn(...a); }, ms);
    timers.add(t);
    return t;
  };
  const realClearTimeout = t => { timers.delete(t); clearTimeout(t); };
  let simNow = 1000;
  const ctx = {
    console, Math, Date, JSON, Set, Map, Array, Object, Number, String, Boolean, Promise, RegExp, Error,
    performance: { now: () => simNow },
    innerWidth: 1280, innerHeight: 720,
    location: { href: 'http://localhost/', host: 'localhost', protocol: 'http:', hostname: 'localhost', hash: '', search: '' },
    document: {
      getElementById: id => els.get(id) || els.set(id, mkEl(id)).get(id),
      querySelector: () => null, querySelectorAll: () => [],
      createElement: mkEl, head: { appendChild() {} }, documentElement: {},
    },
    localStorage: { getItem: () => null, setItem() {} },
    requestAnimationFrame: () => 1,
    setTimeout: realSetTimeout, clearTimeout: realClearTimeout,
    setInterval: () => 1, clearInterval() {}, queueMicrotask() {},
    addEventListener() {}, fetch: async () => ({ ok: false, status: 404 }),
  };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  compiledGameScript.runInContext(ctx);

  const roomApi = {
    peers: () => [...roomData.peers.values()].map(p => ({
      peer: p.id, isMe: false, sameTab: false, presence: p.presence,
    })),
    onPeers: () => () => {},
    presence: patch => {
      broadcastSimPatch(patch);
      return Promise.resolve();
    },
    leave: () => Promise.resolve(),
  };
  ctx.__srv.setup(roomApi);

  let loop = null;
  let lastHr = 0;
  let acc = 0;
  let snapAcc = 0;

  function stopLoop() {
    if (loop) { clearInterval(loop); loop = null; }
  }

  function ensureLoop() {
    if (loop) return;
    lastHr = process.hrtime.bigint();
    acc = 0;
    snapAcc = 0;
    loop = setInterval(() => {
      const nowHr = process.hrtime.bigint();
      const raw = Math.min(0.08, Number(nowHr - lastHr) / 1e9);
      lastHr = nowHr;
      simNow += raw * 1000;
      acc += raw;
      let steps = 0;
      while (acc >= 1 / 60 && steps < 4) {
        ctx.__srv.tick(1 / 60);
        acc -= 1 / 60;
        steps++;
      }
      if (steps >= 4) acc = 0;
      const st = ctx.__srv.state();
      if (st !== 'count' && st !== 'play' && st !== 'end') { stopLoop(); return; }
      snapAcc += raw;
      const snapRate = st === 'end' ? 0.12 : 0.030;
      if (snapAcc >= snapRate) {
        snapAcc = Math.min(snapRate, snapAcc - snapRate);
        broadcastSimPatch({ sn: ctx.__srv.snap() });
      }
    }, 16);
    loop.unref?.();
  }

  return {
    isActive: () => !!loop,
    start(cfg, testCfg) {
      ctx.__srv.start(cfg, testCfg);
      ensureLoop();
    },
    retry() {
      ctx.__srv.retry();
      ensureLoop();
    },
    next() {
      const keepGoing = ctx.__srv.next();
      if (keepGoing) ensureLoop(); else stopLoop();
    },
    lobby() {
      stopLoop();
      ctx.__srv.lobby();
    },
    syncPeers() {
      ctx.__srv.syncPeers();
    },
    destroy() {
      stopLoop();
      for (const t of timers) clearTimeout(t);
      timers.clear();
    },
  };
}

function countActiveSimRooms() {
  let c = 0;
  for (const r of rooms.values()) if (r.useSrvSim && r.sim && r.sim.isActive()) c++;
  return c;
}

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
  if (urlPath === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }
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
          if (room && [...room.peers.values()].some(p => p.isHost)) {
            conn.send({ t: 'err', code: 'unavailable-id' });
            conn.close();
            return;
          }
          if (!room) {
            room = {
              peers: new Map(),
              useSrvSim: !!compiledGameScript && countActiveSimRooms() < MAX_SIM_ROOMS,
              srvPresence: {},
              sim: null,
            };
            rooms.set(roomName, room);
          }
        } else {
          if (!room || ![...room.peers.values()].some(p => p.isHost)) {
            conn.send({ t: 'err', code: 'peer-unavailable' });
            conn.close();
            return;
          }
          if (room.peers.size >= 16) {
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
        room.peers.set(id, peerEntry);

        const list = [...room.peers.values()].map(p => ({ peer: p.id, presence: p.presence }));
        conn.send({
          t: 'init',
          selfId: id,
          srvSim: room.useSrvSim,
          srvPresence: Object.keys(room.srvPresence).length ? room.srvPresence : null,
          peers: list,
        });
        const joinFrame = encodeTextFrame({ t: 'join', peer: id, presence: {} });
        for (const p of room.peers.values()) {
          if (p.id !== id) p.sendFrame(joinFrame);
        }
        return;
      }

      if (msg.t === 'cmd' && peerEntry && peerEntry.isHost) {
        const room = rooms.get(currentRoom);
        if (!room || !room.useSrvSim) return;
        if (!room.sim) {
          room.sim = createRoomSim(room, patch => {
            mergePresence(room.srvPresence, patch);
            const keys = Object.keys(patch);
            const snOnly = keys.length === 1 && keys[0] === 'sn';
            const frameBuf = encodeTextFrame({ t: 'pr', peer: '__srv__', patch });
            for (const p of room.peers.values()) {
              if (snOnly && p.backlog() > 16384) continue;
              p.sendFrame(frameBuf);
            }
          });
        }
        if (!room.sim) return;
        if (msg.cmd === 'start') room.sim.start(msg.cfg, msg.test);
        else if (msg.cmd === 'retry') room.sim.retry();
        else if (msg.cmd === 'next') room.sim.next();
        else if (msg.cmd === 'lobby') room.sim.lobby();
        return;
      }

      if (msg.t === 'pr' && peerEntry && msg.patch && typeof msg.patch === 'object') {
        mergePresence(peerEntry.presence, msg.patch);
        const room = rooms.get(currentRoom);
        if (!room) return;
        const keys = Object.keys(msg.patch);
        const snapOnly = keys.length === 1 && keys[0] === 'sn';
        const inputOnly = keys.every(
          k => k === 'in' || k === 'a' || k === 'pc' || k === 'k' || k === 'pc2' || k === 'sq',
        );
        if (room.useSrvSim) {
          if (room.sim && (inputOnly || 'em' in msg.patch || 'ec' in msg.patch)) {
            room.sim.syncPeers();
          }
          if (inputOnly) return;
        }
        const frameBuf = encodeTextFrame({ t: 'pr', peer: peerEntry.id, patch: msg.patch });
        for (const p of room.peers.values()) {
          if (p.id === peerEntry.id) continue;
          if (!room.useSrvSim && inputOnly && !peerEntry.isHost && !p.isHost) continue;
          // drop stale snapshots for a client whose connection is backed up, so it catches up instead of lagging further
          if (snapOnly && p.backlog() > 16384) continue;
          p.sendFrame(frameBuf);
        }
      }
    },
    () => {
      if (!peerEntry || !currentRoom) return;
      const room = rooms.get(currentRoom);
      if (!room) return;
      room.peers.delete(peerEntry.id);
      if (room.peers.size === 0) {
        if (room.sim) { room.sim.destroy(); room.sim = null; }
        rooms.delete(currentRoom);
      } else {
        let hostFrame = null;
        if (peerEntry.isHost) {
          const nextHost = room.peers.values().next().value;
          if (nextHost) {
            nextHost.isHost = true;
            nextHost.presence.host = 1;
            const cfg = peerEntry.presence.cfg || room.srvPresence?.cfg || nextHost.presence.cfg || null;
            if (cfg) nextHost.presence.cfg = cfg;
            hostFrame = encodeTextFrame({ t: 'host', peer: nextHost.id, cfg });
          }
          if (!room.useSrvSim && room.sim) { room.sim.destroy(); room.sim = null; }
        }
        if (room.sim) room.sim.syncPeers();
        const leftFrame = encodeTextFrame({ t: 'left', peer: peerEntry.id });
        for (const p of room.peers.values()) {
          if (hostFrame) p.sendFrame(hostFrame);
          p.sendFrame(leftFrame);
        }
      }
      peerEntry = null;
      currentRoom = null;
    },
  );
});

const hbTimer = setInterval(() => {
  for (const room of rooms.values()) {
    for (const p of room.peers.values()) p.ping();
  }
}, 25000);
hbTimer.unref?.();

server.listen(PORT, () => {
  console.log(`Mini Battle Arena server running at http://localhost:${PORT}`);
});