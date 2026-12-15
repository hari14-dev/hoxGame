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
const MAX_ROOMS = Number(process.env.MAX_ROOMS || 200);
const MAX_CONNS_PER_IP = Number(process.env.MAX_CONNS_PER_IP || 16);
const MAX_CLIENT_FRAME_BYTES = 65536;
const MIME_TYPES = {
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
};
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

/** @type {Map<string, { peers: Map<string, any>, grace: Map<string, any>, isPublic: boolean, code: string, useSrvSim: boolean, srvPresence: Record<string, any>, sim: any }>} */
const rooms = new Map();
const ipConns = new Map();
let nextPeerSeq = 1;

function getClientIp(req) {
  const xf = req.headers['x-forwarded-for'];
  if (typeof xf === 'string' && xf.trim()) return xf.split(',')[0].trim().slice(0, 64);
  return String(req.socket?.remoteAddress || 'unknown').slice(0, 64);
}

function mkRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  for (let k = 0; k < 20; k++) {
    let c = '';
    for (let i = 0; i < 4; i++) c += chars[crypto.randomInt(chars.length)];
    if (!rooms.has('bma-' + c.toLowerCase())) return c;
  }
  return null;
}

function sanitizeName(v) {
  return String(v || '').replace(/[\x00-\x1f<>]/g, '').trim().slice(0, 12) || 'Player';
}

function sanitizeCfg(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const secsAllow = [30, 45, 60, 90, 120, 180];
  const s = Number(raw.secs) || 60;
  const secs = secsAllow.includes(s) ? s : 60;
  return {
    mode: String(raw.mode || 'mix').slice(0, 24),
    rounds: Math.max(1, Math.min(71, (raw.rounds | 0) || 3)),
    secs,
    seats: Math.max(2, Math.min(8, (raw.seats | 0) || 6)),
    bots: raw.bots ? 1 : 0,
    teams: raw.teams ? 1 : 0,
  };
}

function sanitizePatch(raw, isHost) {
  if (!raw || typeof raw !== 'object') return null;
  const out = {};
  let has = false;
  const clamp1 = n => Math.max(-1, Math.min(1, Number.isFinite(+n) ? +n : 0));
  if (Array.isArray(raw.in)) { out.in = [Math.round(clamp1(raw.in[0]) * 10) / 10, Math.round(clamp1(raw.in[1]) * 10) / 10]; has = true; }
  if ('a' in raw) { out.a = raw.a ? 1 : 0; has = true; }
  if ('k' in raw) { out.k = raw.k ? 1 : 0; has = true; }
  if ('pc' in raw) { out.pc = Math.max(0, raw.pc | 0); has = true; }
  if ('pc2' in raw) { out.pc2 = Math.max(0, raw.pc2 | 0); has = true; }
  if ('sq' in raw) { out.sq = Math.max(0, raw.sq | 0); has = true; }
  if ('em' in raw) { out.em = Math.max(0, Math.min(3, raw.em | 0)); has = true; }
  if ('ec' in raw) { out.ec = Math.max(0, raw.ec | 0); has = true; }
  if ('nm' in raw) { out.nm = sanitizeName(raw.nm); has = true; }
  if ('col' in raw) { out.col = Math.max(0, Math.min(7, raw.col | 0)); has = true; }
  if ('hat' in raw) { out.hat = Math.max(0, Math.min(7, raw.hat | 0)); has = true; }
  if (isHost) {
    if ('host' in raw) { out.host = raw.host ? 1 : null; has = true; }
    if ('cfg' in raw) { out.cfg = sanitizeCfg(raw.cfg); has = true; }
    if ('ph' in raw && (raw.ph === 'lobby' || raw.ph === 'play' || raw.ph === 'res')) { out.ph = raw.ph; has = true; }
    for (const k of ['gid', 'm', 'ro', 'rs', 'sn', 'rnd']) {
      if (k in raw) { out[k] = raw[k]; has = true; }
    }
  }
  return has ? out : null;
}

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
    if (cfg && typeof cfg === 'object') {
      const m = String(cfg.mode || 'mix');
      NET.cfg = { ...NET.cfg, ...cfg, mode: (TITLE[m] || m.startsWith('mix') || m === 'test') ? m : 'mix' };
    }
    if (testCfg && testCfg.active && Array.isArray(testCfg.list) && testCfg.list.length) {
      const cleanList = testCfg.list.filter(k => TITLE[k]).slice(0, 100);
      if (cleanList.length) {
        TEST.active = true;
        TEST.manual = !!testCfg.manual;
        TEST.list = cleanList;
        NET.cfg.mode = 'test';
        NET.cfg.rounds = TEST.list.length;
      } else {
        TEST.active = false;
      }
    } else {
      TEST.active = false;
    }
    hostStart();
  },
  rejoinPeer(peerId, presence) {
    const p = P.find(x => x._leftNet === peerId || x.net === peerId);
    if (!p) return false;
    p.net = peerId; p._leftNet = undefined; p.h = true;
    if (presence && presence.nm) p.n = String(presence.nm).slice(0, 12);
    return true;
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
    rejoinPeer(peerId, presence) {
      return ctx.__srv.rejoinPeer(peerId, presence);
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
    res.writeHead(304, { ETag: cached.etag, 'Cache-Control': 'no-cache', 'Access-Control-Allow-Origin': '*' });
    res.end();
    return;
  }
  res.writeHead(200, {
    'Content-Type': cached.contentType,
    'Content-Length': cached.data.length,
    ETag: cached.etag,
    'Cache-Control': 'no-cache',
    'Access-Control-Allow-Origin': '*',
    'X-Content-Type-Options': 'nosniff',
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
        if (bigLen > BigInt(MAX_CLIENT_FRAME_BYTES)) {
          close();
          return;
        }
        len = Number(bigLen);
        offset = 10;
      }

      if (len > MAX_CLIENT_FRAME_BYTES) {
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
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    res.end('ok');
    return;
  }
  if (urlPath === '/bma-config.json') {
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
    });
    res.end('{"ws":true,"srvSim":true}');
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
  const clientIp = getClientIp(req);
  const ipCount = ipConns.get(clientIp) || 0;
  if (ipCount >= MAX_CONNS_PER_IP) {
    socket.write('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n');
    socket.destroy();
    return;
  }
  ipConns.set(clientIp, ipCount + 1);
  let ipReleased = false;
  const releaseIp = () => {
    if (ipReleased) return;
    ipReleased = true;
    const c = (ipConns.get(clientIp) || 1) - 1;
    if (c <= 0) ipConns.delete(clientIp);
    else ipConns.set(clientIp, c);
  };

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
  let msgTokens = 100;
  let lastTokenAt = Date.now();

  const conn = attachWs(
    socket,
    raw => {
      const nowMs = Date.now();
      msgTokens = Math.min(100, msgTokens + ((nowMs - lastTokenAt) / 1000) * 75);
      lastTokenAt = nowMs;
      if (msgTokens < 1) { conn.close(); return; }
      msgTokens--;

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
        const quick = !!msg.quick;
        let roomName = String(msg.room || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
        let isHost = !!msg.host;
        const reqResume = typeof msg.resumeToken === 'string' ? msg.resumeToken.slice(0, 48) : '';
        let room = null;
        let roomCode = roomName.startsWith('bma-') ? roomName.slice(4).toUpperCase() : '';

        if (quick) {
          let best = null;
          for (const [rName, rObj] of rooms) {
            if (!rObj.isPublic) continue;
            if (![...rObj.peers.values()].some(p => p.isHost)) continue;
            const inLobby = !rObj.sim || !rObj.sim.isActive() || rObj.srvPresence?.ph === 'lobby';
            const seats = rObj.srvPresence?.cfg?.seats || rObj.peers.values().next().value?.presence?.cfg?.seats || 6;
            if (rObj.peers.size < Math.min(8, seats) && (inLobby || rObj.peers.size < 4)) {
              if (!best || (inLobby && !best.inLobby) || rObj.peers.size > best.size) {
                best = { rName, rObj, inLobby, size: rObj.peers.size };
              }
            }
          }
          if (best) {
            roomName = best.rName;
            room = best.rObj;
            roomCode = room.code || roomName.slice(4).toUpperCase();
            isHost = false;
          } else {
            if (rooms.size >= MAX_ROOMS) {
              conn.send({ t: 'err', code: 'server_busy' });
              conn.close();
              return;
            }
            const code = mkRoomCode();
            if (!code) { conn.send({ t: 'err', code: 'server_busy' }); conn.close(); return; }
            roomName = 'bma-' + code.toLowerCase();
            roomCode = code;
            isHost = true;
            room = {
              peers: new Map(),
              grace: new Map(),
              isPublic: true,
              code,
              useSrvSim: !!compiledGameScript && countActiveSimRooms() < MAX_SIM_ROOMS,
              srvPresence: {},
              sim: null,
            };
            rooms.set(roomName, room);
          }
        } else {
          if (!roomName) {
            conn.send({ t: 'err', code: 'bad_request' });
            conn.close();
            return;
          }
          room = rooms.get(roomName);
          if (isHost) {
            if (room && [...room.peers.values()].some(p => p.isHost)) {
              conn.send({ t: 'err', code: 'unavailable-id' });
              conn.close();
              return;
            }
            if (!room) {
              if (rooms.size >= MAX_ROOMS) {
                conn.send({ t: 'err', code: 'server_busy' });
                conn.close();
                return;
              }
              room = {
                peers: new Map(),
                grace: new Map(),
                isPublic: false,
                code: roomCode || roomName.slice(0, 6).toUpperCase(),
                useSrvSim: !!compiledGameScript && countActiveSimRooms() < MAX_SIM_ROOMS,
                srvPresence: {},
                sim: null,
              };
              rooms.set(roomName, room);
            }
          } else {
            const hasGrace = !!(reqResume && room && room.grace.has(reqResume));
            if (!room || (!hasGrace && ![...room.peers.values()].some(p => p.isHost))) {
              conn.send({ t: 'err', code: 'peer-unavailable' });
              conn.close();
              return;
            }
            if (!hasGrace && room.peers.size >= 16) {
              conn.send({ t: 'err', code: 'room_full' });
              conn.close();
              return;
            }
          }
        }

        let id = 'p' + nextPeerSeq++;
        let initPresence = {};
        let resumeTok = crypto.randomBytes(12).toString('hex');
        const graceRec = reqResume && room.grace.get(reqResume);
        if (graceRec && graceRec.expires > Date.now() && !room.peers.has(graceRec.id)) {
          clearTimeout(graceRec.timer);
          room.grace.delete(reqResume);
          id = graceRec.id;
          initPresence = graceRec.presence || {};
          if (graceRec.isHost && ![...room.peers.values()].some(p => p.isHost)) isHost = true;
          if (isHost) initPresence.host = 1;
          else delete initPresence.host;
          if (room.sim) room.sim.rejoinPeer(id, initPresence);
        }

        currentRoom = roomName;
        peerEntry = {
          id,
          isHost,
          resumeToken: resumeTok,
          presence: initPresence,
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
          roomCode: roomCode || room.code || '',
          resumeToken: resumeTok,
          isPublic: !!room.isPublic,
          srvSim: room.useSrvSim,
          srvPresence: Object.keys(room.srvPresence).length ? room.srvPresence : null,
          peers: list,
        });
        const joinFrame = encodeTextFrame({ t: 'join', peer: id, presence: initPresence });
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
        const cleanCfg = sanitizeCfg(msg.cfg);
        if (msg.cmd === 'start') room.sim.start(cleanCfg, msg.test);
        else if (msg.cmd === 'retry') room.sim.retry();
        else if (msg.cmd === 'next') room.sim.next();
        else if (msg.cmd === 'lobby') room.sim.lobby();
        return;
      }

      if (msg.t === 'pr' && peerEntry && msg.patch && typeof msg.patch === 'object') {
        const cleanPatch = sanitizePatch(msg.patch, peerEntry.isHost || !rooms.get(currentRoom)?.useSrvSim);
        if (!cleanPatch) return;
        mergePresence(peerEntry.presence, cleanPatch);
        const room = rooms.get(currentRoom);
        if (!room) return;
        const keys = Object.keys(cleanPatch);
        const snapOnly = keys.length === 1 && keys[0] === 'sn';
        const inputOnly = keys.every(
          k => k === 'in' || k === 'a' || k === 'pc' || k === 'k' || k === 'pc2' || k === 'sq',
        );
        if (room.useSrvSim) {
          if (room.sim && (inputOnly || 'em' in cleanPatch || 'ec' in cleanPatch)) {
            room.sim.syncPeers();
          }
          if (inputOnly) return;
        }
        const frameBuf = encodeTextFrame({ t: 'pr', peer: peerEntry.id, patch: cleanPatch });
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
      releaseIp();
      if (!peerEntry || !currentRoom) return;
      const room = rooms.get(currentRoom);
      if (!room) return;
      room.peers.delete(peerEntry.id);
      if (room.peers.size === 0 && (!room.sim || !room.sim.isActive())) {
        if (room.sim) { room.sim.destroy(); room.sim = null; }
        rooms.delete(currentRoom);
      } else {
        if (room.useSrvSim && room.sim && room.sim.isActive()) {
          const tok = peerEntry.resumeToken;
          const rName = currentRoom;
          const timer = setTimeout(() => {
            const rm = rooms.get(rName);
            if (!rm) return;
            rm.grace.delete(tok);
            if (rm.peers.size === 0 && rm.grace.size === 0) {
              if (rm.sim) { rm.sim.destroy(); rm.sim = null; }
              rooms.delete(rName);
            }
          }, 15000);
          timer.unref?.();
          room.grace.set(tok, {
            id: peerEntry.id,
            isHost: peerEntry.isHost,
            presence: { ...peerEntry.presence },
            expires: Date.now() + 15000,
            timer,
          });
        }
        let hostFrame = null;
        if (peerEntry.isHost && room.peers.size > 0) {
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