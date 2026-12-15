import * as THREE from 'three';

export const S3 = 0.05; // 800x480 -> 40x24 world units
export const to3X = x => (x - 400) * S3;
export const to3Z = y => (y - 240) * S3;
export const to3S = px => px * S3;

function makePool(parent, createFn) {
  const items = [];
  let used = 0;
  return {
    begin() {
      used = 0;
    },
    next() {
      if (used >= items.length) {
        const obj = createFn();
        parent.add(obj);
        items.push(obj);
      }
      const obj = items[used++];
      obj.visible = true;
      obj.scale.set(1, 1, 1);
      return obj;
    },
    end() {
      for (let i = used; i < items.length; i++) items[i].visible = false;
    },
  };
}

function makeMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.5,
    metalness: opts.metalness ?? 0.08,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
}

function createStarMesh(color = 0xffd23f) {
  const grp = new THREE.Group();
  const mat = makeMat(color, { emissive: color, emissiveIntensity: 0.35, roughness: 0.3 });
  const a = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), mat);
  a.scale.set(1, 1.15, 0.55);
  a.castShadow = true;
  grp.add(a);
  return grp;
}

function createCrateMesh() {
  const grp = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 1.9, 1.9),
    makeMat(0xd97706, { roughness: 0.78 }),
  );
  body.castShadow = true;
  body.receiveShadow = true;
  grp.add(body);
  const trimMat = makeMat(0x78350f, { roughness: 0.85 });
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.24, 2.0), trimMat);
  trim.position.y = 0.78;
  grp.add(trim);
  const trim2 = trim.clone();
  trim2.position.y = -0.78;
  grp.add(trim2);
  return grp;
}

function createCrownMesh() {
  const grp = new THREE.Group();
  const gold = makeMat(0xffd23f, { emissive: 0xb8870b, emissiveIntensity: 0.35, metalness: 0.55, roughness: 0.25 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.45, 0.38, 12), gold);
  base.castShadow = true;
  grp.add(base);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 6), gold);
    spike.position.set(Math.cos(a) * 0.42, 0.32, Math.sin(a) * 0.42);
    grp.add(spike);
  }
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), makeMat(0xff3b5c, { emissive: 0xff3b5c, emissiveIntensity: 0.5 }));
  gem.position.y = 0.2;
  grp.add(gem);
  return grp;
}

function createBombMesh(fuseColor = 0xff5d73) {
  const grp = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 16, 12),
    makeMat(0x1f2937, { roughness: 0.35, metalness: 0.3 }),
  );
  body.castShadow = true;
  grp.add(body);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.22, 10), makeMat(0x6b7280, { metalness: 0.6 }));
  cap.position.y = 0.62;
  grp.add(cap);
  const spark = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 8),
    makeMat(fuseColor, { emissive: fuseColor, emissiveIntensity: 0.95 }),
  );
  spark.position.y = 0.85;
  spark.name = 'spark';
  grp.add(spark);
  return grp;
}

function createShurikenMesh() {
  const grp = new THREE.Group();
  const bladeMat = makeMat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.4, metalness: 0.7, roughness: 0.2 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.3), bladeMat);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 1.3), bladeMat);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 10), makeMat(0xffffff));
  b1.castShadow = b2.castShadow = true;
  grp.add(b1, b2, core);
  return grp;
}

function createChairMesh() {
  const grp = new THREE.Group();
  const seatMat = makeMat(0xc98a4b, { roughness: 0.7 });
  const frameMat = makeMat(0x7a4b21, { roughness: 0.75 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.25, 1.5), seatMat);
  seat.position.y = 0.65;
  seat.castShadow = true;
  seat.receiveShadow = true;
  grp.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.1, 0.22), seatMat);
  back.position.set(0, 1.25, -0.64);
  back.castShadow = true;
  grp.add(back);
  for (const [lx, lz] of [[-0.68, -0.58], [0.68, -0.58], [-0.68, 0.58], [0.68, 0.58]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.65, 8), frameMat);
    leg.position.set(lx, 0.325, lz);
    leg.castShadow = true;
    grp.add(leg);
  }
  grp.userData.seat = seat;
  grp.userData.back = back;
  return grp;
}

// Custom 3D base floor painters so 2D sprites aren't duplicated under 3D meshes
function paintGradient(g, a, b) {
  const r = g.createLinearGradient(0, 0, 0, 480);
  r.addColorStop(0, a);
  r.addColorStop(1, b);
  g.fillStyle = r;
  g.fillRect(0, 0, 800, 480);
}

export const FLOOR_BG_3D = {
  sumo(g) {
    paintGradient(g, '#7fd6ff', '#2b8cff');
  },
  seesaw(g, st) {
    paintGradient(g, '#ffe9c7', '#d9a35c');
    g.strokeStyle = '#8a5a2b';
    g.lineWidth = 8;
    g.strokeRect(130, 87, 540, 356);
    const tx = st.MS.tx || 0, ty = st.MS.ty || 0;
    g.strokeStyle = '#ff5d73';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(400, 265);
    g.lineTo(400 + tx * 90, 265 + ty * 60);
    g.stroke();
  },
  sweep(g) {
    paintGradient(g, '#2a1650', '#4a1d6e');
    g.strokeStyle = '#ffffff18';
    g.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      g.beginPath();
      g.arc(400, 255, i * 90, 0, Math.PI * 2);
      g.stroke();
    }
  },
  wall(g) {
    paintGradient(g, '#b9e4ff', '#8ec9f0');
    g.fillStyle = '#ff5d7355';
    for (let y = 60; y < 480; y += 30) g.fillRect(0, y, 16, 15);
  },
  pinata(g) {
    paintGradient(g, '#ffe9a8', '#ffc46b');
    g.fillStyle = '#ffffff38';
    for (let x = 0; x < 800; x += 64) for (let y = 0; y < 480; y += 64) {
      if (((x + y) / 64) % 2 === 0) g.fillRect(x, y, 64, 64);
    }
  },
  hoop(g) {
    paintGradient(g, '#f4c58a', '#d99a54');
    g.strokeStyle = '#ffffffcc';
    g.lineWidth = 4;
    g.strokeRect(20, 66, 760, 398);
    g.beginPath();
    g.moveTo(400, 66);
    g.lineTo(400, 464);
    g.stroke();
    g.beginPath();
    g.arc(400, 262, 52, 0, Math.PI * 2);
    g.stroke();
  },
  blast(g, st) {
    paintGradient(g, '#1f2937', '#111827');
    const ox = st.BC_OX, oy = st.BC_OY, sz = st.BC_S;
    for (let r = 0; r < st.BC_R; r++) {
      for (let c = 0; c < st.BC_C; c++) {
        g.fillStyle = (c + r) % 2 ? '#293548' : '#334155';
        g.fillRect(ox + c * sz, oy + r * sz, sz, sz);
      }
    }
  },
  crown(g) {
    paintGradient(g, '#2d1b69', '#4c1d95');
    g.strokeStyle = '#ffffff1c';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(400, 240, 120, 0, Math.PI * 2);
    g.stroke();
  },
  meteor(g) {
    paintGradient(g, '#291538', '#441f57');
  },
  cross(g) {
    paintGradient(g, '#7ed957', '#4caf50');
    g.fillStyle = '#3a3f4b';
    g.fillRect(0, 102, 800, 276);
    g.fillStyle = '#ffffff55';
    for (let k = 1; k < 5; k++) for (let x = 0; x < 800; x += 60) g.fillRect(x, 102 + k * 56 - 2, 30, 4);
  },
  potato(g) {
    paintGradient(g, '#fff1c9', '#ffb88a');
    g.fillStyle = '#ffffff44';
    for (let i = 0; i < 8; i++) g.fillRect(i * 100, 0, 50, 480);
  },
  pinball(g, st) {
    paintGradient(g, '#1b1450', '#3a1c71');
    g.strokeStyle = '#ffffff22';
    g.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      g.beginPath();
      g.arc(400, 240, 40 + i * 45, 0, Math.PI * 2);
      g.stroke();
    }
    const [zx, zy] = st.ZS[st.Z.i] || [400, 240];
    g.fillStyle = '#ffd23f44';
    g.beginPath();
    g.arc(zx, zy, 55, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#ffd23f';
    g.lineWidth = 4;
    g.stroke();
  },
  panic(g, st) {
    paintGradient(g, st.R.ice ? '#bfefff' : '#d9f0ff', '#a9d8ff');
  },
  floor(g) {
    paintGradient(g, '#1c1538', '#2b2350');
  },
  chairs(g) {
    paintGradient(g, '#ffe6f0', '#ffc2d9');
  },
  flashlight(g) {
    paintGradient(g, '#070b14', '#111827');
  },
  prop(g) {
    paintGradient(g, '#523a28', '#3e2b1d');
    g.fillStyle = '#ffffff0c';
    for (let x = 0; x < 800; x += 40) for (let y = 0; y < 480; y += 40) {
      if (((x + y) / 40) % 2 === 0) g.fillRect(x, y, 40, 40);
    }
  },
  pirate(g) {
    paintGradient(g, '#0369a1', '#0c4a6e');
  },
  shinobi(g) {
    paintGradient(g, '#1e293b', '#334155');
  },
  reaper(g) {
    paintGradient(g, '#09090b', '#18181b');
  },
  titan(g) {
    paintGradient(g, '#3d1a1a', '#1e1118');
  },
  chick(g, st) {
    paintGradient(g, '#9be37a', '#6cc65a');
    g.fillStyle = '#ffffff18';
    for (let i = 0; i < 8; i++) g.fillRect(i * 100, 0, 50, 480);
    const PENS = st.PENS || [];
    st.P.forEach((p, i) => {
      const pt = PENS[i];
      if (!pt) return;
      g.fillStyle = p.col + '66';
      g.fillRect(pt[0] - 40, pt[1] - 40, 80, 80);
      g.strokeStyle = p.col;
      g.lineWidth = 4;
      g.strokeRect(pt[0] - 40, pt[1] - 40, 80, 80);
    });
  },
  powerbrawl(g) {
    paintGradient(g, '#1e1b4b', '#312e81');
  },
  orbwar(g) {
    paintGradient(g, '#1f163b', '#341f66');
  },
  brawl(g) {
    paintGradient(g, '#2a1e47', '#1a1233');
    g.strokeStyle = '#ffffff18';
    g.lineWidth = 3;
    g.strokeRect(24, 56, 752, 402);
    g.beginPath();
    g.arc(400, 248, 88, 0, Math.PI * 2);
    g.stroke();
  },
  train(g, st) {
    paintGradient(g, '#334155', '#1e293b');
    (st.MS.ys || [125, 255, 385]).forEach((y, ln) => {
      g.fillStyle = '#0f172a';
      g.fillRect(0, y - 30, 800, 60);
      g.strokeStyle = '#94a3b8';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(0, y - 18); g.lineTo(800, y - 18);
      g.moveTo(0, y + 18); g.lineTo(800, y + 18);
      g.stroke();
      const w = (st.MS.tr || []).find(t => t.ln === ln && t.warn > 0);
      if (w) {
        g.fillStyle = '#ff3b4e55';
        g.fillRect(0, y - 30, 800, 60);
        g.fillStyle = '#ffd23f';
        g.font = 'bold 20px sans-serif';
        g.textAlign = 'center';
        g.fillText('⚠️ TRAIN ⚠️', 400, y + 7);
      }
    });
  },
  mole(g) {
    paintGradient(g, '#a8e68a', '#5fbf5a');
  },
  crumble(g) {
    paintGradient(g, '#090d16', '#1e1b4b');
  },
  cycles(g) {
    paintGradient(g, '#030712', '#111827');
    g.strokeStyle = '#38bdf822';
    g.lineWidth = 1;
    for (let x = 0; x < 800; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 480); g.stroke(); }
    for (let y = 0; y < 480; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(800, y); g.stroke(); }
  },
  heist(g) {
    paintGradient(g, '#0f172a', '#1e293b');
  },
  dig(g, st) {
    paintGradient(g, '#e9d3a4', '#d4b27a');
    const cs = ['', '#2e9d4f', '#6aa84f', '#c9a227', '#e69138', '#e06666', '#cc0000', '#a61c1c', '#85200c', '#660000'];
    for (let i = 0; i < 50; i++) {
      const x = (i % 10) * 80 + 40, y = 60 + Math.floor(i / 10) * 76 + 38, v = (st.MS.dg || [])[i];
      g.fillStyle = v < 0 || v === undefined ? '#b8935a' : v === 10 ? '#ffe27a' : '#7a5a34';
      g.fillRect(x - 38, y - 36, 76, 72);
      g.strokeStyle = '#0002';
      g.lineWidth = 2;
      g.strokeRect(x - 38, y - 36, 76, 72);
      if (v >= 1 && v < 10) {
        g.textAlign = 'center';
        g.font = 'bold 30px sans-serif';
        g.fillStyle = cs[v] || '#fff';
        g.fillText(v, x, y + 10);
      }
    }
  },
  pairs(g, st) {
    paintGradient(g, '#e6e0ff', '#c7b9ff');
    const PRS = ['🍎', '🍌', '🍇', '🍓', '🥝', '🍋'];
    for (let i = 0; i < 12; i++) {
      const x = 160 + (i % 4) * 160, y = 140 + Math.floor(i / 4) * 130;
      const s = (st.MS.st || [])[i] || 0, v = (st.MS.vis || [])[i];
      if (s > 0 && v >= 0) {
        g.fillStyle = s === 2 ? '#b8f0c8' : '#ffffff';
        g.beginPath(); g.roundRect(x - 66, y - 52, 132, 104, 14); g.fill();
        g.font = '44px sans-serif'; g.textAlign = 'center';
        g.fillText(PRS[v], x, y + 16);
      }
    }
  },
  race(g, st) {
    paintGradient(g, '#2e6f40', '#1f5130');
    g.fillStyle = '#3b4252';
    g.beginPath(); g.ellipse(400, 240, 375, 205, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.setLineDash([14, 14]);
    g.beginPath(); g.ellipse(400, 240, 270, 140, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#2e6f40';
    g.beginPath(); g.ellipse(400, 240, 152, 65, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff';
    for (let y = 42; y < 145; y += 16) for (let x = 0; x < 2; x++) if ((y / 16 + x) % 2 === 0) g.fillRect(392 + x * 10, y, 10, 16);
    (st.MS.oil || []).forEach(([ox, oy]) => { g.fillStyle = '#111827cc'; g.beginPath(); g.arc(ox, oy, 24, 0, Math.PI * 2); g.fill(); });
  },
  drift(g) {
    paintGradient(g, '#bae6fd', '#7dd3fc');
    g.strokeStyle = '#ffffff55'; g.lineWidth = 3;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(80 + i * 150, 60); g.lineTo(130 + i * 150, 420); g.stroke(); }
  },
  statue(g, st) {
    paintGradient(g, st.St.s === 2 ? '#3d1424' : st.St.s === 1 ? '#3b3214' : '#133329', '#1b1738');
    g.fillStyle = '#6ee7a033'; g.fillRect(0, 0, 90, 480);
    g.fillStyle = '#ffd23f33'; g.fillRect(710, 0, 90, 480);
  },
  shell(g) {
    paintGradient(g, '#ffe8c2', '#f5c07a');
    g.fillStyle = '#0002'; g.fillRect(40, 300, 720, 12);
  },
  hurdles(g, st) {
    paintGradient(g, '#1e293b', '#0f172a');
    g.strokeStyle = '#ffffff18'; g.lineWidth = 2;
    for (let x = 0; x < 800; x += 80) {
      const rx = ((x - st.T * 220) % 800 + 800) % 800;
      g.beginPath(); g.moveTo(rx, 50); g.lineTo(rx, 480); g.stroke();
    }
  },
  volcano(g) {
    paintGradient(g, '#ea580c', '#b91c1c');
    g.fillStyle = '#334155'; g.fillRect(0, 42, 220, 438); g.fillRect(580, 42, 220, 438);
    g.fillStyle = '#38bdf844'; g.fillRect(0, 42, 90, 438);
    g.fillStyle = '#6ee7a044'; g.fillRect(710, 42, 90, 438);
  },
  trampoline(g) {
    paintGradient(g, '#38bdf8', '#0284c7');
  },
  munch(g) {
    paintGradient(g, '#7be0c3', '#2fa58a');
    g.fillStyle = '#0002'; g.beginPath(); g.ellipse(400, 255, 300, 190, 0, 0, Math.PI * 2); g.fill();
  },
  dice(g) {
    paintGradient(g, '#2d6a4f', '#1b4332');
    g.fillStyle = '#ffffff24'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center';
    g.fillText('DICE DASH', 400, 275);
  },
  mathgate(g, st) {
    paintGradient(g, '#1e1b4b', '#312e81');
    const doors = [[200, 140], [600, 140], [400, 350]];
    doors.forEach(([x, y], k) => {
      g.fillStyle = st.MS.ph === 2 && k === st.MS.ok ? '#22c55e' : st.MS.ph === 2 ? '#ef4444' : '#38bdf8';
      g.beginPath(); g.roundRect(x - 48, y - 48, 96, 96, 16); g.fill();
      g.fillStyle = '#fff'; g.font = 'bold 28px sans-serif'; g.textAlign = 'center';
      g.fillText(String((st.MS.ans || [])[k] ?? '?'), x, y + 10);
    });
    g.fillStyle = '#ffd23f'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center';
    g.fillText(st.MS.q || '', 400, 252);
  },
  waiters(g, st) {
    paintGradient(g, '#ffe9c7', '#ffc98a');
    g.fillStyle = '#ffffff44';
    for (let x = 0; x < 800; x += 40) for (let y = 0; y < 480; y += 40) if ((x + y) / 40 % 2 === 0) g.fillRect(x, y, 40, 40);
    g.fillStyle = '#ff9f43cc'; g.fillRect(0, 0, 100, 480);
    g.fillStyle = '#6ee7a0cc'; g.fillRect(700, 0, 100, 480);
    g.fillStyle = '#2a1a00'; g.font = 'bold 16px sans-serif'; g.textAlign = 'center';
    g.fillText('KITCHEN', 50, 24); g.fillText('TABLES', 750, 24);
    if (st.EV && st.EV.name === 'slip') { g.fillStyle = '#7fd8ff55'; g.fillRect(100, 0, 600, 480); }
  },
  magnet(g) {
    paintGradient(g, '#0f2a3a', '#16465c');
    g.strokeStyle = '#ffffff18'; g.lineWidth = 1;
    for (let i = 0; i < 800; i += 40) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 480); g.stroke(); }
    for (let i = 0; i < 480; i += 40) { g.beginPath(); g.moveTo(0, i); g.lineTo(800, i); g.stroke(); }
  },
  clone(g) {
    paintGradient(g, '#e8d9ff', '#b9a0f5');
    g.fillStyle = '#ffffff38';
    for (let i = 0; i < 10; i++) g.fillRect(0, i * 50, 800, 25);
  },
  cart(g) {
    paintGradient(g, '#cfe8d0', '#9bd0a5');
    g.fillStyle = '#ff9f43'; g.fillRect(0, 0, 90, 480);
    g.fillStyle = '#6ee7a0'; g.fillRect(710, 0, 90, 480);
    g.fillStyle = '#2a1a00'; g.font = 'bold 15px sans-serif'; g.textAlign = 'center';
    g.fillText('LOAD', 45, 24); g.fillText('DELIVER', 755, 24);
  },
  paint(g) {
    paintGradient(g, '#241c3d', '#1c1532');
  },
  snowball(g) {
    paintGradient(g, '#e0f2fe', '#bae6fd');
  },
  ricochet(g) {
    paintGradient(g, '#090d1f', '#17153b');
  },
  cannon(g) {
    paintGradient(g, '#3b2f2f', '#291f1f');
    g.strokeStyle = '#ffffff22'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(400, 45); g.lineTo(400, 480); g.stroke();
  },
  ghost(g) {
    paintGradient(g, '#0f172a', '#1e1b4b');
  },
  phantom(g) {
    paintGradient(g, '#13111c', '#1f1b2e');
  },
  blade(g) {
    paintGradient(g, '#172554', '#1e3a8a');
  },
  queen(g) {
    paintGradient(g, '#3b0764', '#581c87');
  },
  reverse(g, st) {
    paintGradient(g, st.MS.rev ? '#4a044e' : '#0f766e', st.MS.rev ? '#701a75' : '#115e59');
    if (st.MS.rev) {
      g.fillStyle = '#ffffff1c'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center';
      g.fillText('⇄ REVERSED ⇅', 400, 455);
    }
  },
  gravity(g) {
    paintGradient(g, '#0f172a', '#1e293b');
    g.fillStyle = '#334155'; g.fillRect(0, 42, 800, 12); g.fillRect(0, 458, 800, 22);
  },
  tug(g, st) {
    paintGradient(g, '#1e293b', '#0f172a');
    st.P.forEach((p, i) => {
      const a = (i / Math.max(1, st.P.length)) * Math.PI * 2;
      const gx = 400 + Math.cos(a) * 340, gy = 248 + Math.sin(a) * 175;
      g.fillStyle = p.col + '33'; g.beginPath(); g.arc(gx, gy, 42, 0, Math.PI * 2); g.fill();
      g.strokeStyle = p.col; g.lineWidth = 4; g.stroke();
    });
  },
  simon(g) {
    paintGradient(g, '#111827', '#111827');
  },
  whirlpool(g, st) {
    paintGradient(g, '#0284c7', '#0369a1');
    for (let i = 4; i >= 1; i--) {
      g.strokeStyle = '#ffffff33'; g.lineWidth = 3;
      g.beginPath(); g.arc(400, 240, i * 48, st.T * 2 + i, st.T * 2 + i + 4.8); g.stroke();
    }
    g.fillStyle = '#0c4a6e'; g.beginPath(); g.arc(400, 240, 40, 0, Math.PI * 2); g.fill();
  },
  fishing(g) {
    paintGradient(g, '#86efac', '#4ade80');
    g.fillStyle = '#0ea5e9'; g.strokeStyle = '#fde68a'; g.lineWidth = 10;
    g.beginPath(); g.ellipse(400, 250, 200, 130, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  },
  goalball(g) {
    paintGradient(g, '#15803d', '#166534');
    g.strokeStyle = '#ffffff33'; g.lineWidth = 3;
    g.strokeRect(20, 48, 760, 416);
    g.beginPath(); g.arc(400, 240, 65, 0, Math.PI * 2); g.stroke();
  },
  zombie(g) {
    paintGradient(g, '#14532d', '#052e16');
  },
  shuffle(g) {
    paintGradient(g, '#311042', '#1e1b4b');
  },
  rps(g) {
    paintGradient(g, '#2b2350', '#3d2f6e');
    g.strokeStyle = '#ffffff18'; g.lineWidth = 2;
    for (let i = 1; i < 6; i++) { g.beginPath(); g.arc(400, 255, i * 80, 0, Math.PI * 2); g.stroke(); }
    g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffffff26';
    g.fillText('✊ › ✌️ › ✋ › ✊', 400, 262);
  },
  dots(g) {
    paintGradient(g, '#0e1230', '#1a1f4d');
  },
  flag(g, st) {
    paintGradient(g, '#cfe6ff', '#cfe6ff');
    g.fillStyle = '#3ec6ff30'; g.fillRect(0, 0, 400, 480);
    g.fillStyle = '#ff5d7330'; g.fillRect(400, 0, 400, 480);
    g.strokeStyle = '#fff'; g.lineWidth = 4; g.setLineDash([12, 10]);
    g.beginPath(); g.moveTo(400, 60); g.lineTo(400, 480); g.stroke(); g.setLineDash([]);
    (st.flB || [[90, 255], [710, 255]]).forEach((b, t) => {
      g.strokeStyle = t ? '#ff5d73' : '#3ec6ff'; g.lineWidth = 5;
      g.beginPath(); g.arc(b[0], b[1], 45, 0, Math.PI * 2); g.stroke();
    });
  },
  order(g, st) {
    paintGradient(g, '#fff1d6', '#ffd9a0');
    g.fillStyle = '#ffffff44';
    for (let x = 0; x < 800; x += 40) for (let y = 60; y < 480; y += 40) if ((x + y) / 40 % 2 === 0) g.fillRect(x, y, 40, 40);
    const odI = ['🍞', '🥩', '🥬'];
    if (st.MS.o) {
      g.fillStyle = '#000a'; g.beginPath(); g.roundRect(300, 66, 200, 34, 10); g.fill();
      g.font = '22px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff';
      g.fillText('ORDER: ' + odI[st.MS.o[0]] + ' + ' + odI[st.MS.o[1]], 400, 90);
      g.fillStyle = '#ffd23f'; g.fillRect(310, 97, 180 * Math.max(0, (st.MS.ot || 0) / 14), 3);
    }
  },
  belt(g, st) {
    paintGradient(g, '#4a4f5c', '#363a45');
    const ld = st.MS.ld || [1, -1, 1, -1];
    for (let k = 0; k < 4; k++) {
      const y0 = 70 + k * 95, d = ld[k];
      g.fillStyle = k % 2 ? '#586074' : '#4d5568'; g.fillRect(0, y0, 800, 95);
      g.fillStyle = '#ffd23f44';
      for (let x = -60; x < 860; x += 60) {
        const xx = x + ((st.T * 60 * d) % 60 + 60) % 60;
        g.beginPath(); g.moveTo(xx, y0 + 30); g.lineTo(xx + d * 18, y0 + 47); g.lineTo(xx, y0 + 64); g.lineTo(xx - d * 6, y0 + 47); g.fill();
      }
    }
    g.fillStyle = '#ff5d73';
    for (let y = 70; y < 450; y += 30) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(26, y + 15); g.lineTo(0, y + 30); g.fill();
      g.beginPath(); g.moveTo(800, y); g.lineTo(774, y + 15); g.lineTo(800, y + 30); g.fill();
    }
  },
  tether(g) {
    paintGradient(g, '#d8f3dc', '#95d5b2');
  },
  pong(g) {
    paintGradient(g, '#1a1a3e', '#2a1f5c');
    g.strokeStyle = '#ffffff26'; g.lineWidth = 3;
    g.beginPath(); g.arc(400, 262, 185, 0, Math.PI * 2); g.stroke();
  },
  pump(g) {
    paintGradient(g, '#ffe0f0', '#ffb8d9');
  },
};

export const CUSTOM_3D_MODES = new Set(Object.keys(FLOOR_BG_3D));

export function createModes3D(scene, boardGroup) {
  const modeRoot = new THREE.Group();
  boardGroup.add(modeRoot);

  // Separate world-space water plane below board for sumo & seesaw
  const waterGeo = new THREE.PlaneGeometry(110, 80, 20, 14);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = makeMat(0x1f87ff, { roughness: 0.25, metalness: 0.15, transparent: true, opacity: 0.92 });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = -0.8;
  waterMesh.receiveShadow = true;
  waterMesh.visible = false;
  scene.add(waterMesh);
  const waterBasePos = waterGeo.attributes.position.array.slice();

  // Sumo platform
  const sumoGrp = new THREE.Group();
  const sumoDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 0.9, 40),
    makeMat(0xffe9c7, { roughness: 0.7 }),
  );
  sumoDeck.position.y = -0.45;
  sumoDeck.receiveShadow = true;
  sumoDeck.castShadow = true;
  const sumoRim = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.055, 10, 44),
    makeMat(0xff5d73, { emissive: 0xff5d73, emissiveIntensity: 0.25 }),
  );
  sumoRim.rotation.x = Math.PI / 2;
  sumoRim.position.y = 0.03;
  sumoGrp.add(sumoDeck, sumoRim);
  sumoGrp.visible = false;
  modeRoot.add(sumoGrp);

  // Flashlight 3D SpotLight + beam cone
  const flashSpot = new THREE.SpotLight(0xffe680, 18, 22, 0.56, 0.45, 1.2);
  flashSpot.castShadow = false;
  const flashTarget = new THREE.Object3D();
  modeRoot.add(flashSpot, flashTarget);
  flashSpot.target = flashTarget;
  const flashCone = new THREE.Mesh(
    new THREE.ConeGeometry(4.8, 9.5, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide }),
  );
  flashCone.rotation.x = -Math.PI / 2;
  flashCone.position.z = 4.75;
  const flashBeam = new THREE.Group();
  flashBeam.add(flashCone);
  flashBeam.visible = false;
  modeRoot.add(flashBeam);

  // Mode-specific object pools
  const pools = {
    coins: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.14, 14), makeMat(0xffd23f, { emissive: 0xb8870b, emissiveIntensity: 0.3, metalness: 0.5 }));
      m.rotation.z = Math.PI / 2;
      m.castShadow = true;
      return m;
    }),
    stars: makePool(modeRoot, () => createStarMesh(0xffd23f)),
    rings: makePool(modeRoot, () => {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.8, 1.0, 28),
        new THREE.MeshBasicMaterial({ color: 0xff5d73, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
      );
      m.rotation.x = -Math.PI / 2;
      return m;
    }),
    meteors: makePool(modeRoot, () => {
      const grp = new THREE.Group();
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1, 0),
        makeMat(0x9a3412, { emissive: 0xea580c, emissiveIntensity: 0.45, roughness: 0.8 }),
      );
      rock.castShadow = true;
      grp.add(rock);
      return grp;
    }),
    crates: makePool(modeRoot, createCrateMesh),
    pillars: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.3, 2.1), makeMat(0x64748b, { roughness: 0.75 }));
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    }),
    bombs: makePool(modeRoot, () => createBombMesh(0xff5d73)),
    fires: makePool(modeRoot, () => {
      const grp = new THREE.Group();
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 2.4, 1.9),
        makeMat(0xf97316, { emissive: 0xfacc15, emissiveIntensity: 0.9, transparent: true, opacity: 0.85 }),
      );
      m.position.y = 1.2;
      grp.add(m);
      return grp;
    }),
    gems: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), makeMat(0x34d399, { emissive: 0x10b981, emissiveIntensity: 0.45, roughness: 0.2 }));
      m.castShadow = true;
      return m;
    }),
    cars: makePool(modeRoot, () => {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1, 0.8, 1.8), makeMat(0xe63946, { roughness: 0.35 }));
      body.position.y = 0.45;
      body.castShadow = true;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 1.35), makeMat(0xffffff, { roughness: 0.25 }));
      cab.position.y = 1.05;
      grp.add(body, cab);
      grp.userData.body = body;
      return grp;
    }),
    walls: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.8, 4.2, 1), makeMat(0xb5651d, { roughness: 0.8 }));
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    }),
    sweepArms: makePool(modeRoot, () => {
      const grp = new THREE.Group();
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 24, 12), makeMat(0xff5d73, { emissive: 0xb91c1c, emissiveIntensity: 0.25 }));
      bar.rotation.z = Math.PI / 2;
      bar.position.x = 13.8;
      bar.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 3, 12), makeMat(0xffd23f));
      stripe.rotation.z = Math.PI / 2;
      stripe.position.x = 7.5;
      grp.add(bar, stripe);
      return grp;
    }),
    bumpers: makePool(modeRoot, () => {
      const grp = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.55, 0.8, 22), makeMat(0xff5d73, { emissive: 0x9f1239, emissiveIntensity: 0.25 }));
      base.position.y = 0.4;
      base.castShadow = true;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.9, 18), makeMat(0xffffff));
      cap.position.y = 0.46;
      grp.add(base, cap);
      return grp;
    }),
    buttons: makePool(modeRoot, () => {
      const grp = new THREE.Group();
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.05, 0.25, 24), makeMat(0xffffff));
      rim.position.y = 0.125;
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.75, 0.4, 24), makeMat(0xff3b4e));
      pad.position.y = 0.28;
      pad.castShadow = true;
      rim.receiveShadow = true;
      grp.add(rim, pad);
      grp.userData.pad = pad;
      return grp;
    }),
    tiles: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.6, 7.2), makeMat(0x6ee7a0, { roughness: 0.55 }));
      m.receiveShadow = true;
      m.castShadow = true;
      return m;
    }),
    chairs: makePool(modeRoot, createChairMesh),
    cylPillars: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.6, 18), makeMat(0xf97316, { roughness: 0.6 }));
      m.position.y = 1.3;
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    }),
    portals: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.2, 10, 24), makeMat(0x3ec6ff, { emissive: 0x0ea5e9, emissiveIntensity: 0.7 }));
      m.rotation.x = Math.PI / 2;
      return m;
    }),
    chicks: makePool(modeRoot, () => {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), makeMat(0xffffff));
      body.position.y = 0.45;
      body.castShadow = true;
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 6), makeMat(0xff9f43));
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.5, 0.45);
      const comb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.25), makeMat(0xff3b5c));
      comb.position.set(0, 0.88, 0.05);
      grp.add(body, beak, comb);
      return grp;
    }),
    shurikens: makePool(modeRoot, createShurikenMesh),
    slashes: makePool(modeRoot, () => {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(1.1, 0.16, 8, 18, Math.PI * 0.9),
        makeMat(0xef4444, { emissive: 0xff2222, emissiveIntensity: 0.85 }),
      );
      m.rotation.x = Math.PI / 2;
      return m;
    }),
    boulders: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), makeMat(0x78350f, { roughness: 0.85 }));
      m.castShadow = true;
      return m;
    }),
    orbs: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), makeMat(0xa855f7, { emissive: 0x7e22ce, emissiveIntensity: 0.55, roughness: 0.2 }));
      m.castShadow = true;
      return m;
    }),
    bossClones: makePool(modeRoot, () => {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.85, 0.8, 6, 14), makeMat(0xf97316));
      body.position.y = 1.25;
      body.castShadow = true;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.28, 16), makeMat(0x1e3a8a));
      band.position.y = 1.75;
      const hair = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.85, 6), makeMat(0xfacc15));
      hair.position.y = 2.25;
      grp.add(body, band, hair);
      return grp;
    }),
    pwCrates: makePool(modeRoot, () => {
      const grp = new THREE.Group();
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 1.35, 1.35),
        makeMat(0x2563eb, { emissive: 0x3ec6ff, emissiveIntensity: 0.4, roughness: 0.25 }),
      );
      box.castShadow = true;
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(1.44, 0.26, 1.44),
        makeMat(0xffd23f, { emissive: 0xb8870b, emissiveIntensity: 0.35 }),
      );
      grp.add(box, trim);
      grp.userData.box = box;
      return grp;
    }),
    pwShots: makePool(modeRoot, () => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 12, 10),
        makeMat(0xf97316, { emissive: 0xfde047, emissiveIntensity: 0.9 }),
      );
      m.castShadow = true;
      return m;
    }),
    pwRings: makePool(modeRoot, () => {
      const rg = new THREE.Mesh(
        new THREE.RingGeometry(0.75, 1.0, 32),
        new THREE.MeshBasicMaterial({ color: 0x3ec6ff, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
      );
      rg.rotation.x = -Math.PI / 2;
      return rg;
    }),
    trains: makePool(modeRoot, () => {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.8, 2.2), makeMat(0xef4444, { roughness: 0.35 }));
      body.position.y = 0.95;
      body.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.45, 2.26), makeMat(0xffd23f));
      stripe.position.y = 1.15;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.85, 2.0), makeMat(0x1e293b));
      cab.position.set(1.8, 2.1, 0);
      grp.add(body, stripe, cab);
      return grp;
    }),
    moles: makePool(modeRoot, () => {
      const grp = new THREE.Group();
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.2, 8, 20), makeMat(0x5a3d22, { roughness: 0.9 }));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.08;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.78, 12, 10), makeMat(0xb45309));
      head.position.y = 0.65;
      head.castShadow = true;
      grp.add(rim, head);
      grp.userData.head = head;
      return grp;
    }),
    crumbleTiles: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.45, 2.0), makeMat(0x38bdf8, { roughness: 0.4 }));
      m.receiveShadow = true;
      m.castShadow = true;
      return m;
    }),
    neonTrails: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.2, 0.65), makeMat(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.6 }));
      m.position.y = 0.6;
      return m;
    }),
    safes: makePool(modeRoot, () => {
      const grp = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 1.8), makeMat(0x475569, { metalness: 0.6, roughness: 0.3 }));
      box.position.y = 0.9;
      box.castShadow = true;
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.15, 12), makeMat(0xffd23f, { metalness: 0.8 }));
      dial.rotation.x = Math.PI / 2;
      dial.position.set(0, 0.95, 0.94);
      grp.add(box, dial);
      return grp;
    }),
    sandMounds: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.36, 3.2), makeMat(0xc99c63, { roughness: 0.85 }));
      m.receiveShadow = true;
      return m;
    }),
    cardTiles: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.28, 4.8), makeMat(0x5b4bc4, { roughness: 0.4 }));
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    }),
    cups: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.55, 2.8, 20), makeMat(0xe76f51, { roughness: 0.35 }));
      m.castShadow = true;
      return m;
    }),
    lasers: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1, 10), makeMat(0xff3b4e, { emissive: 0xff2244, emissiveIntensity: 0.9 }));
      m.rotation.x = Math.PI / 2;
      return m;
    }),
    bridges: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.5, 2.4), makeMat(0x92400e, { roughness: 0.75 }));
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    }),
    tramps: makePool(modeRoot, () => {
      const grp = new THREE.Group();
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.22, 8, 24), makeMat(0xffffff));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.25;
      const mat = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.22, 22), makeMat(0xff5d73, { emissive: 0xb91c1c, emissiveIntensity: 0.2 }));
      mat.position.y = 0.22;
      grp.add(rim, mat);
      return grp;
    }),
    balloons: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), makeMat(0xff5d73, { roughness: 0.25 }));
      m.castShadow = true;
      return m;
    }),
    hippos: makePool(modeRoot, () => {
      const grp = new THREE.Group();
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 1), makeMat(0x3ec6ff));
      const head = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 10), makeMat(0x3ec6ff));
      head.castShadow = true;
      grp.add(neck, head);
      grp.userData.neck = neck;
      grp.userData.head = head;
      return grp;
    }),
    boardPads: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.24, 18), makeMat(0xd8f3dc));
      m.receiveShadow = true;
      return m;
    }),
    doorFrames: makePool(modeRoot, () => {
      const grp = new THREE.Group();
      const arch = new THREE.Mesh(new THREE.BoxGeometry(5.0, 2.2, 0.45), makeMat(0x38bdf8, { transparent: true, opacity: 0.55, emissive: 0x0284c7, emissiveIntensity: 0.3 }));
      arch.position.y = 1.1;
      grp.add(arch);
      grp.userData.arch = arch;
      return grp;
    }),
    boxObs: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1.8, 1), makeMat(0x64748b, { roughness: 0.65 }));
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    }),
    barrels: makePool(modeRoot, () => {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 1.85, 16), makeMat(0xb91c1c, { roughness: 0.5 }));
      body.position.y = 0.92;
      body.castShadow = true;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.2, 16), makeMat(0xfbbf24, { metalness: 0.5 }));
      band.position.y = 1.3;
      grp.add(body, band);
      return grp;
    }),
    unitCubes: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.85), makeMat(0xcfd8dc, { metalness: 0.55, roughness: 0.3 }));
      m.castShadow = true;
      return m;
    }),
    ghostClones: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 0.7, 6, 10), makeMat(0xffffff, { transparent: true, opacity: 0.68 }));
      m.position.y = 0.9;
      return m;
    }),
    tetherBars: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1, 8), makeMat(0x7a4b21, { roughness: 0.75 }));
      m.rotation.z = Math.PI / 2;
      return m;
    }),
    flagMeshes: makePool(modeRoot, () => {
      const grp = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 8), makeMat(0xe2e8f0));
      pole.position.y = 1.2;
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.08), makeMat(0x3ec6ff));
      cloth.position.set(0.55, 2.0, 0);
      grp.add(pole, cloth);
      grp.userData.cloth = cloth;
      return grp;
    }),
    traps: makePool(modeRoot, () => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.18, 16), makeMat(0xf97316, { emissive: 0xea580c, emissiveIntensity: 0.45 }));
      return m;
    }),
  };

  // Hero meshes for newly-upgraded modes (queen, tug orb, goalball soccer ball)
  const queenGrp = new THREE.Group();
  const qDress = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.9, 14), makeMat(0xf472b6));
  qDress.position.y = 0.95;
  qDress.castShadow = true;
  const qHead = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), makeMat(0xfde68a));
  qHead.position.y = 2.05;
  const qCrown = createCrownMesh();
  qCrown.position.y = 2.6;
  queenGrp.add(qDress, qHead, qCrown);
  queenGrp.visible = false;
  modeRoot.add(queenGrp);

  const heroSphere = new THREE.Mesh(new THREE.SphereGeometry(1.05, 16, 12), makeMat(0xffd23f, { emissive: 0xb8870b, emissiveIntensity: 0.35 }));
  heroSphere.castShadow = true;
  heroSphere.visible = false;
  modeRoot.add(heroSphere);

  const tugBar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 5.2), makeMat(0xe0457b, { roughness: 0.35 }));
  tugBar.castShadow = true;
  tugBar.visible = false;
  modeRoot.add(tugBar);

  // Unique mode hero meshes (pinata, hoops + basketball, sweep hub, crown, pirate boss, reaper boss, titan boss)
  const heroCrown = createCrownMesh();
  heroCrown.scale.setScalar(1.35);
  heroCrown.visible = false;
  modeRoot.add(heroCrown);

  const sweepHub = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 1.3, 24), makeMat(0xffd23f, { roughness: 0.35 }));
  sweepHub.position.set(0, 0.65, 0.75);
  sweepHub.castShadow = true;
  sweepHub.visible = false;
  modeRoot.add(sweepHub);

  // Pinata + rope
  const pinataGrp = new THREE.Group();
  const pinataRope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6.5, 6), makeMat(0x7a4b21));
  pinataRope.position.y = 4.2;
  const pinataBody = new THREE.Mesh(new THREE.SphereGeometry(1.35, 16, 12), makeMat(0xff5d73, { roughness: 0.45 }));
  pinataBody.position.y = 1.65;
  pinataBody.castShadow = true;
  const pinataBelt = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.38, 0.45, 16), makeMat(0xffd23f));
  pinataBelt.position.y = 1.65;
  pinataGrp.add(pinataRope, pinataBody, pinataBelt);
  pinataGrp.visible = false;
  modeRoot.add(pinataGrp);

  // Hoops + Basketball
  const hoopsGrp = new THREE.Group();
  for (const [hx, dir] of [[52, 1], [748, -1]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 4.5, 10), makeMat(0x64748b));
    post.position.set(to3X(hx) - dir * 1.1, 2.25, to3Z(262));
    post.castShadow = true;
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.2, 3.2), makeMat(0xffffff));
    board.position.set(to3X(hx) - dir * 0.9, 3.5, to3Z(262));
    board.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.12, 8, 22), makeMat(0xff6a1a, { emissive: 0xc2410c, emissiveIntensity: 0.25 }));
    rim.rotation.x = Math.PI / 2;
    rim.position.set(to3X(hx), 2.8, to3Z(262));
    hoopsGrp.add(post, board, rim);
  }
  const bball = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 12), makeMat(0xff6a1a, { roughness: 0.45 }));
  bball.castShadow = true;
  hoopsGrp.add(bball);
  hoopsGrp.visible = false;
  modeRoot.add(hoopsGrp);

  // Pirate Boss (Luffy style)
  const pirateGrp = new THREE.Group();
  const pirBody = new THREE.Mesh(new THREE.CapsuleGeometry(1.1, 1.0, 8, 16), makeMat(0xdc2626));
  pirBody.position.y = 1.45;
  pirBody.castShadow = true;
  const pirHead = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), makeMat(0xfdba74));
  pirHead.position.y = 2.65;
  pirHead.castShadow = true;
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.7, 0.14, 24), makeMat(0xfacc15));
  hatBrim.position.y = 3.25;
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.25, 20), makeMat(0xef4444));
  hatBand.position.y = 3.4;
  const hatDome = new THREE.Mesh(new THREE.SphereGeometry(0.96, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), makeMat(0xfacc15));
  hatDome.position.y = 3.45;
  pirateGrp.add(pirBody, pirHead, hatBrim, hatBand, hatDome);
  const pirArms = makePool(pirateGrp, () => {
    const grp = new THREE.Group();
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1, 10), makeMat(0xfdba74));
    arm.rotation.z = Math.PI / 2;
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 10), makeMat(0xfb923c, { roughness: 0.4 }));
    fist.castShadow = true;
    grp.add(arm, fist);
    grp.userData.arm = arm;
    grp.userData.fist = fist;
    return grp;
  });
  pirateGrp.visible = false;
  modeRoot.add(pirateGrp);

  // Reaper Boss (Bleach style)
  const reaperGrp = new THREE.Group();
  const rpCloak = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.2, 16), makeMat(0x09090b, { roughness: 0.7 }));
  rpCloak.position.y = 1.6;
  rpCloak.castShadow = true;
  const rpMask = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 12), makeMat(0xf8fafc, { roughness: 0.3 }));
  rpMask.position.set(0, 2.7, 0.15);
  const rpEye = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), makeMat(0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.95 }));
  rpEye.position.set(0.32, 2.75, 0.92);
  const rpAura = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.12, 8, 28), makeMat(0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.7 }));
  rpAura.rotation.x = Math.PI / 2;
  rpAura.position.y = 0.2;
  reaperGrp.add(rpCloak, rpMask, rpEye, rpAura);
  reaperGrp.visible = false;
  modeRoot.add(reaperGrp);

  // Colossal Titan Boss (AoT style)
  const titanGrp = new THREE.Group();
  const tiBody = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.2, 3.4, 20), makeMat(0x991b1b, { roughness: 0.65 }));
  tiBody.position.y = 1.7;
  tiBody.castShadow = true;
  const tiHead = new THREE.Mesh(new THREE.SphereGeometry(1.35, 16, 12), makeMat(0xb91c1c, { roughness: 0.6 }));
  tiHead.position.y = 3.85;
  tiHead.castShadow = true;
  const tiNape = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), makeMat(0xffd23f, { emissive: 0xfacc15, emissiveIntensity: 0.9 }));
  tiNape.position.set(0, 3.1, -1.65);
  const tiTeeth = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.38, 0.3), makeMat(0xffffff));
  tiTeeth.position.set(0, 3.3, 1.2);
  const tiSteam = new THREE.Mesh(
    new THREE.RingGeometry(6.8, 7.5, 36),
    new THREE.MeshBasicMaterial({ color: 0xff5d73, side: THREE.DoubleSide, transparent: true, opacity: 0.65 }),
  );
  tiSteam.rotation.x = -Math.PI / 2;
  tiSteam.position.y = 0.15;
  titanGrp.add(tiBody, tiHead, tiNape, tiTeeth, tiSteam);
  titanGrp.visible = false;
  modeRoot.add(titanGrp);

  // Statue Dash 3D Statue
  const statueGrp = new THREE.Group();
  const stBody = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 3.2, 16), makeMat(0x64748b, { roughness: 0.6 }));
  stBody.position.y = 1.6;
  stBody.castShadow = true;
  const stHead = new THREE.Group();
  const stSkull = new THREE.Mesh(new THREE.SphereGeometry(1.05, 16, 12), makeMat(0xe2e8f0));
  const stEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), makeMat(0xff3b4e, { emissive: 0xff3b4e, emissiveIntensity: 0.9 }));
  stEyeL.position.set(-0.38, 0.12, 0.94);
  const stEyeR = stEyeL.clone();
  stEyeR.position.x = 0.38;
  stHead.add(stSkull, stEyeL, stEyeR);
  stHead.position.y = 3.85;
  statueGrp.add(stBody, stHead);
  statueGrp.position.set(0, 0, to3Z(65));
  statueGrp.visible = false;
  modeRoot.add(statueGrp);

  // Shell Game ball & Dice Dash 3D cube
  const shellBall = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12), makeMat(0xe63946, { emissive: 0x991b1b, emissiveIntensity: 0.35 }));
  shellBall.castShadow = true;
  shellBall.visible = false;
  modeRoot.add(shellBall);

  const diceCube = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 2.2), makeMat(0xffffff, { emissive: 0xffd23f, emissiveIntensity: 0.15 }));
  diceCube.position.set(0, 3.2, to3Z(262));
  diceCube.castShadow = true;
  diceCube.visible = false;
  modeRoot.add(diceCube);

  function beginAll() {
    for (const p of Object.values(pools)) p.begin();
    sumoGrp.visible = false;
    waterMesh.visible = false;
    waterMat.color.setHex(0x1f87ff);
    waterMat.emissive.setHex(0x000000);
    flashBeam.visible = false;
    flashSpot.intensity = 0;
    heroCrown.visible = false;
    sweepHub.visible = false;
    pinataGrp.visible = false;
    hoopsGrp.visible = false;
    pirateGrp.visible = false;
    reaperGrp.visible = false;
    titanGrp.visible = false;
    statueGrp.visible = false;
    shellBall.visible = false;
    diceCube.visible = false;
    queenGrp.visible = false;
    heroSphere.visible = false;
    tugBar.visible = false;
  }

  function endAll() {
    for (const p of Object.values(pools)) p.end();
  }

  return {
    update(st, opts) {
      beginAll();
      opts.hideFloor = false;
      opts.hideRail = false;
      opts.night = false;
      boardGroup.rotation.set(0, 0, 0);

      const m = st.mode;
      const T = st.T;

      if (m === 'sumo') {
        opts.hideFloor = true;
        opts.hideRail = true;
        waterMesh.visible = true;
        sumoGrp.visible = true;
        const r3 = Math.max(1, to3S(st.Sm.R || 210));
        sumoDeck.scale.set(r3, 1, r3);
        sumoRim.scale.set(r3 - 0.15, r3 - 0.15, 1);
        sumoGrp.position.set(0, 0, to3Z(255));
        const pos = waterGeo.attributes.position.array;
        for (let i = 0; i < pos.length; i += 3) {
          pos[i + 1] = Math.sin(T * 2.2 + waterBasePos[i] * 0.28 + waterBasePos[i + 2] * 0.22) * 0.18;
        }
        waterGeo.attributes.position.needsUpdate = true;
      }

      if (m === 'seesaw') {
        opts.hideRail = true;
        waterMesh.visible = true;
        const tx = st.MS.tx || 0, ty = st.MS.ty || 0;
        boardGroup.rotation.z = -tx * 0.14;
        boardGroup.rotation.x = ty * 0.12;
        const pos = waterGeo.attributes.position.array;
        for (let i = 0; i < pos.length; i += 3) {
          pos[i + 1] = Math.sin(T * 2.0 + waterBasePos[i] * 0.25) * 0.15 - 0.6;
        }
        waterGeo.attributes.position.needsUpdate = true;
        (st.MS.c || []).forEach((c, idx) => {
          const mesh = pools.coins.next();
          mesh.position.set(to3X(c.x), 0.55 + Math.sin(T * 4 + idx) * 0.12, to3Z(c.y));
          mesh.rotation.y = T * 3 + idx;
          mesh.scale.setScalar(c.v > 2 ? 1.25 : 0.9);
          mesh.material.color.setHex(c.v > 2 ? 0xffd23f : 0xf8fafc);
        });
      }

      if (m === 'sweep') {
        sweepHub.visible = true;
        const n = st.Sw.n || 2;
        for (let k = 0; k < n; k++) {
          const a = (st.Sw.A || 0) + (k * Math.PI * 2) / n;
          const arm = pools.sweepArms.next();
          arm.position.set(0, 0.72, to3Z(255));
          arm.rotation.y = -a;
        }
      }

      if (m === 'wall') {
        const w = st.MS.w;
        if (w) {
          const topH = Math.max(0, w.gy - 60);
          const botY = w.gy + w.gh;
          const botH = Math.max(0, 480 - botY);
          if (topH > 2) {
            const m1 = pools.walls.next();
            m1.scale.set(1, 1, to3S(topH));
            m1.position.set(to3X(w.x + 18), 2.1, to3Z(60 + topH / 2));
          }
          if (botH > 2) {
            const m2 = pools.walls.next();
            m2.scale.set(1, 1, to3S(botH));
            m2.position.set(to3X(w.x + 18), 2.1, to3Z(botY + botH / 2));
          }
        }
      }

      if (m === 'pinata') {
        if (!(st.MS.rs > 0)) {
          pinataGrp.visible = true;
          const px = 400 + Math.sin(T * 1.2) * 150;
          const py = 190 + Math.cos(T * 0.8) * 30;
          pinataGrp.position.set(to3X(px), 0, to3Z(py));
          pinataGrp.rotation.z = Math.sin(T * 2.4) * 0.14;
        }
        (st.MS.cd || []).forEach((c, idx) => {
          const g = pools.gems.next();
          g.position.set(to3X(c.x), 0.5 + Math.sin(T * 5 + idx) * 0.12, to3Z(c.y));
          g.rotation.y = T * 3 + idx;
          g.scale.setScalar(c.g ? 0.95 : 0.65);
          g.material.color.setHex(c.g ? 0xffd23f : 0xff5d73);
        });
      }

      if (m === 'hoop') {
        hoopsGrp.visible = true;
        const b = st.MS.b;
        if (b && (b.o < 0 || st.MS.fl)) {
          bball.visible = true;
          let arc = 0.55;
          if (st.MS.fl && typeof st.MS.fl.t === 'number') {
            const u = Math.min(1, st.MS.fl.t / (st.MS.fl.d || 0.55));
            arc = 1.1 + Math.sin(u * Math.PI) * 3.8;
          } else if (st.MS.fl) {
            arc = 2.8;
          }
          bball.position.set(to3X(b.x), arc, to3Z(b.y));
          bball.rotation.x = T * 6;
        } else {
          bball.visible = false;
        }
      }

      if (m === 'blast') {
        const Bl = st.Bl;
        for (let r = 0; r < st.BC_R; r++) {
          for (let c = 0; c < st.BC_C; c++) {
            const v = Bl.g[r * st.BC_C + c];
            if (v === 1) {
              const p = pools.pillars.next();
              p.position.set(to3X(st.BC_OX + (c + 0.5) * st.BC_S), 1.15, to3Z(st.BC_OY + (r + 0.5) * st.BC_S));
            } else if (v === 2) {
              const cr = pools.crates.next();
              cr.position.set(to3X(st.BC_OX + (c + 0.5) * st.BC_S), 0.95, to3Z(st.BC_OY + (r + 0.5) * st.BC_S));
            }
          }
        }
        (Bl.b || []).forEach(b => {
          const bm = pools.bombs.next();
          bm.position.set(to3X(st.BC_OX + (b.c + 0.5) * st.BC_S), 0.65, to3Z(st.BC_OY + (b.r + 0.5) * st.BC_S));
          const pulse = 1 + Math.sin(T * (b.t < 0.5 ? 24 : 8)) * 0.14;
          bm.scale.setScalar(pulse);
        });
        (Bl.ex || []).forEach(e => {
          (e.cells || []).forEach(([ec, er]) => {
            const fm = pools.fires.next();
            fm.position.set(to3X(st.BC_OX + (ec + 0.5) * st.BC_S), 0, to3Z(st.BC_OY + (er + 0.5) * st.BC_S));
          });
        });
        (Bl.gm || []).forEach((gm, idx) => {
          const g = pools.gems.next();
          g.position.set(to3X(gm.x), 0.7 + Math.sin(T * 4 + idx) * 0.15, to3Z(gm.y));
          g.rotation.y = T * 3 + idx;
          g.scale.setScalar(1);
          g.material.color.setHex(0x6ee7a0);
        });
      }

      if (m === 'crown') {
        (st.PORTALS || []).forEach(([px, py], k) => {
          const pm = pools.portals.next();
          pm.position.set(to3X(px), 0.25, to3Z(py));
          pm.rotation.z = T * 3 + k;
        });
        if (st.Cr.h < 0) {
          heroCrown.visible = true;
          heroCrown.position.set(to3X(st.Cr.x ?? 400), 1.1 + Math.sin(T * 4) * 0.25, to3Z(st.Cr.y ?? 240));
          heroCrown.rotation.y = T * 2.5;
        }
      }

      if (m === 'meteor') {
        (st.Mt.d || []).forEach(d => {
          const frac = Math.max(0, Math.min(1, d.t / (d.maxT || 1)));
          const ring = pools.rings.next();
          ring.position.set(to3X(d.x), 0.06, to3Z(d.y));
          ring.scale.setScalar(to3S(d.r || 42));
          ring.material.color.setHex(d.k ? 0xffd23f : 0xff4560);

          const rock = pools.meteors.next();
          rock.position.set(to3X(d.x), 0.8 + frac * 15, to3Z(d.y));
          rock.scale.setScalar(d.k ? 0.5 : to3S(d.r || 42) * 0.45);
          rock.rotation.x = T * 4;
          rock.rotation.z = T * 3;
          rock.children[0].material.color.setHex(d.k ? 0xffd23f : 0x9a3412);
        });
        (st.Mt.st || []).forEach((s, idx) => {
          const sm = pools.stars.next();
          sm.position.set(to3X(s.x), 0.75 + Math.sin(T * 5 + idx) * 0.16, to3Z(s.y));
          sm.rotation.y = T * 3;
        });
      }

      if (m === 'cross') {
        const age = st.MS.ts ? (performance.now() - st.MS.ts) / 1000 : 0;
        (st.MS.cars || []).forEach(c => {
          (c.xs || []).forEach(x0 => {
            const x = x0 + (st.MS.ts ? c.v * age : 0);
            const car = pools.cars.next();
            car.position.set(to3X(x), 0, to3Z(c.y));
            car.scale.set(to3S(36), 1, to3S(c.len) * 0.56);
            car.rotation.y = c.v > 0 ? Math.PI / 2 : -Math.PI / 2;
            car.userData.body.material.color.setHex(c.v > 0 ? 0xe63946 : 0x3a86ff);
          });
        });
      }

      if (m === 'potato') {
        (st.PIL || []).forEach(([px, py]) => {
          const pil = pools.cylPillars.next();
          pil.position.set(to3X(px), 1.3, to3Z(py));
        });
      }

      if (m === 'pinball') {
        (st.BUMP || []).forEach(([bx, by], idx) => {
          const bm = pools.bumpers.next();
          bm.position.set(to3X(bx), 0, to3Z(by));
          bm.scale.setScalar(1 + Math.sin(T * 6 + idx) * 0.05);
        });
      }

      if (m === 'panic') {
        (st.BP || []).forEach(([bx, by], k) => {
          const btn = pools.buttons.next();
          const hot = st.R.live && k === st.R.tg;
          btn.position.set(to3X(bx), hot ? 0.1 : 0, to3Z(by));
          btn.userData.pad.material.color.setStyle(st.BC[k] || '#ff3b4e');
          btn.userData.pad.material.emissive.setStyle(hot ? st.BC[k] : '#000000');
          btn.userData.pad.material.emissiveIntensity = hot ? 0.5 : 0;
        });
      }

      if (m === 'floor') {
        const f = st.Fm;
        for (let i = 0; i < 12; i++) {
          if (f.hole && f.hole.includes(i)) continue;
          const tile = pools.tiles.next();
          const cx = (i % 4) * 200 + 100;
          const cy = Math.floor(i / 4) * 160 + 80;
          const isTall = f.tall === i;
          tile.position.set(to3X(cx), isTall ? 0.45 : 0.05, to3Z(cy));
          tile.scale.y = isTall ? 2.1 : 1;
          const colIdx = f.col && f.col[i] != null ? f.col[i] : i % 4;
          tile.material.color.setStyle(st.FC[colIdx] || '#6ee7a0');
        }
      }

      if (m === 'chairs') {
        (st.MS.ch || []).forEach(c => {
          const ch = pools.chairs.next();
          ch.position.set(to3X(c.x), 0, to3Z(c.y));
          ch.rotation.y = Math.atan2(400 - c.x, 255 - c.y);
          const occ = c.o >= 0 && st.P[c.o];
          ch.userData.seat.material.color.setStyle(occ ? st.P[c.o].col : '#c98a4b');
          ch.userData.back.material.color.setStyle(occ ? st.P[c.o].col : '#c98a4b');
        });
      }

      if (m === 'flashlight') {
        opts.night = true;
        const sk = st.P.find(p => p.role === 1) || st.P[0];
        if (sk) {
          const sx = to3X(sk.x), sz = to3Z(sk.y);
          const ang = Math.atan2(sk.fy || 0, sk.fx || 1);
          flashSpot.position.set(sx, 2.2, sz);
          flashTarget.position.set(sx + Math.cos(ang) * 10, 0, sz + Math.sin(ang) * 10);
          flashSpot.intensity = 42;
          flashBeam.visible = true;
          flashBeam.position.set(sx, 0.8, sz);
          flashBeam.rotation.y = Math.atan2(Math.cos(ang), Math.sin(ang));
        }
      }

      if (m === 'waiters' && st.EV && st.EV.name === 'dark') {
        opts.night = true;
        const p0 = st.P.find(p => p.me) || st.P[0];
        if (p0) {
          flashSpot.position.set(to3X(p0.x), 8, to3Z(p0.y));
          flashTarget.position.set(to3X(p0.x), 0, to3Z(p0.y));
          flashSpot.intensity = 28;
        }
      }

      if (m === 'prop') {
        (st.MS.dec || []).forEach(([cx, cy, pt]) => {
          const kind = (pt || 0) % 5;
          if (kind === 1) {
            const br = pools.barrels.next();
            br.position.set(to3X(cx), 0, to3Z(cy));
          } else if (kind === 2) {
            const ch = pools.chairs.next();
            ch.position.set(to3X(cx), 0, to3Z(cy));
          } else if (kind === 3) {
            const sf = pools.safes.next();
            sf.position.set(to3X(cx), 0, to3Z(cy));
          } else if (kind === 4) {
            const pl = pools.cylPillars.next();
            pl.position.set(to3X(cx), 1.0, to3Z(cy));
            pl.scale.set(0.78, 0.85, 0.78);
          } else {
            const cr = pools.crates.next();
            cr.position.set(to3X(cx), 0.95, to3Z(cy));
          }
        });
      }

      if (m === 'pirate') {
        pirateGrp.visible = true;
        const bx = st.MS.bx || 400, by = st.MS.by || 240;
        pirateGrp.position.set(to3X(bx), 0, to3Z(by));
        pirArms.begin();
        (st.MS.arms || []).forEach(ar => {
          const g = pirArms.next();
          const len3 = to3S(ar.len);
          g.rotation.y = -ar.ang;
          g.userData.arm.scale.set(1, len3, 1);
          g.userData.arm.position.set(len3 / 2, 1.4, 0);
          g.userData.fist.position.set(len3, 1.4, 0);
        });
        pirArms.end();
      }

      if (m === 'shinobi') {
        (st.MS.cl || []).forEach((c, idx) => {
          const cl = pools.bossClones.next();
          cl.position.set(to3X(c.x), Math.sin(T * 4 + idx) * 0.12, to3Z(c.y));
        });
        (st.MS.sh || []).forEach(s => {
          const sh = pools.shurikens.next();
          sh.position.set(to3X(s.x), 0.9, to3Z(s.y));
          sh.rotation.y = T * 14;
        });
      }

      if (m === 'reaper') {
        reaperGrp.visible = true;
        const bx = st.MS.bx || 400, by = st.MS.by || 240;
        reaperGrp.position.set(to3X(bx), Math.sin(T * 3) * 0.28, to3Z(by));
        reaperGrp.rotation.y = st.MS.ang || T;
        (st.MS.sl || []).forEach(s => {
          const sl = pools.slashes.next();
          sl.position.set(to3X(s.x), 1.0, to3Z(s.y));
          sl.rotation.z = -(s.a || 0) + Math.PI * 0.45;
        });
      }

      if (m === 'titan') {
        titanGrp.visible = true;
        const bx = st.MS.bx || 400, by = st.MS.by || 240;
        titanGrp.position.set(to3X(bx), 0, to3Z(by));
        titanGrp.rotation.y = Math.atan2(Math.cos(st.MS.fa || 0), Math.sin(st.MS.fa || 0));
        tiSteam.visible = (st.MS.st || 0) > 0;
        (st.MS.rk || []).forEach(r => {
          const rk = pools.boulders.next();
          rk.position.set(to3X(r.x), 0.7, to3Z(r.y));
          rk.rotation.x = T * 5;
          rk.rotation.z = T * 4;
        });
      }

      if (m === 'chick') {
        (st.Ck.c || []).forEach((c, idx) => {
          const ch = pools.chicks.next();
          ch.position.set(to3X(c.x), Math.abs(Math.sin(T * 8 + idx)) * 0.25, to3Z(c.y));
          ch.rotation.y = Math.sin(T * 2 + idx) * 0.8;
        });
      }

      if (m === 'powerbrawl') {
        const cols = [0xffffff, 0xf97316, 0x38bdf8, 0xfacc15];
        (st.MS.orbs || []).forEach((o, idx) => {
          const ob = pools.orbs.next();
          ob.position.set(to3X(o.x), 0.85 + Math.sin(T * 4 + idx) * 0.2, to3Z(o.y));
          const c = cols[o.k] || 0xffffff;
          ob.material.color.setHex(c);
          ob.material.emissive.setHex(c);
        });
        (st.MS.shots || []).forEach(s => {
          const ob = pools.orbs.next();
          ob.position.set(to3X(s.x), 0.9, to3Z(s.y));
          ob.scale.setScalar(0.75);
          ob.material.color.setHex(0xf97316);
          ob.material.emissive.setHex(0xf97316);
        });
      }

      if (m === 'orbwar') {
        (st.MS.orbs || []).forEach((o, idx) => {
          const ob = pools.orbs.next();
          ob.position.set(to3X(o.x), 0.7 + Math.sin(T * 3 + idx) * 0.15, to3Z(o.y));
          ob.scale.setScalar(0.8);
          ob.material.color.setHex(0xc084fc);
          ob.material.emissive.setHex(0x9333ea);
        });
      }

      if (m === 'brawl') {
        (st.BRAWL_OBS || []).forEach(([ox, oy]) => {
          const pil = pools.cylPillars.next();
          pil.position.set(to3X(ox), 1.3, to3Z(oy));
        });
      }

      if (m === 'train') {
        (st.MS.gm || []).forEach((g, idx) => {
          const cn = pools.coins.next();
          cn.position.set(to3X(g.x), 0.7 + Math.sin(T * 4 + idx) * 0.15, to3Z(g.y));
          cn.rotation.y = T * 3 + idx;
          cn.scale.setScalar(1.2);
          cn.material.color.setHex(0xffd23f);
        });
        (st.MS.tr || []).forEach(t => {
          if (t.warn <= 0) {
            const tr = pools.trains.next();
            const ty = (st.MS.ys || [125, 255, 385])[t.ln];
            tr.position.set(to3X(t.x), 0, to3Z(ty));
            tr.rotation.y = t.dir < 0 ? Math.PI : 0;
          }
        });
      }

      if (m === 'mole') {
        for (let i = 0; i < 12; i++) {
          const x = 130 + (i % 4) * 180, y = 150 + Math.floor(i / 4) * 130;
          const v = (st.MS.h || [])[i] || 0;
          const ml = pools.moles.next();
          ml.position.set(to3X(x), 0, to3Z(y));
          ml.userData.head.visible = v > 0;
          if (v > 0) {
            ml.userData.head.position.y = 0.65 + Math.abs(Math.sin(T * 10 + i)) * 0.2;
            ml.userData.head.material.color.setHex(v === 3 ? 0x111827 : v === 2 ? 0xffd23f : 0xb45309);
            ml.userData.head.material.emissive.setHex(v === 2 ? 0xb8870b : 0x000000);
          }
        }
      }

      if (m === 'crumble' && st.MS.g) {
        for (let r = 0; r < st.BC_R; r++) {
          for (let c = 0; c < st.BC_C; c++) {
            const v = st.MS.g[r * st.BC_C + c];
            if (!v) continue;
            const tl = pools.crumbleTiles.next();
            const jx = v === 2 ? Math.sin(T * 36 + c + r) * 0.08 : 0;
            tl.position.set(to3X(st.BC_OX + (c + 0.5) * st.BC_S) + jx, v === 2 ? -0.15 : 0, to3Z(st.BC_OY + (r + 0.5) * st.BC_S));
            tl.material.color.setHex(v === 2 ? 0xf97316 : 0x38bdf8);
          }
        }
      }

      if (m === 'cycles') {
        (st.MS.tr || []).forEach(t => {
          const nt = pools.neonTrails.next();
          nt.position.set(to3X(t.x), 0.6, to3Z(t.y));
          const col = st.P[t.o] ? st.P[t.o].col : '#38bdf8';
          nt.material.color.setStyle(col);
          nt.material.emissive.setStyle(col);
        });
      }

      if (m === 'heist') {
        (st.MS.sf || []).forEach(([sx, sy]) => {
          const sf = pools.safes.next();
          sf.position.set(to3X(sx), 0, to3Z(sy));
        });
        const a = st.MS.ang || 0;
        const spots = [
          [400 + Math.cos(a) * 190, 240 + Math.sin(a) * 120],
          [400 - Math.cos(a) * 190, 240 - Math.sin(a) * 120],
        ];
        spots.forEach(([lx, ly]) => {
          const rg = pools.rings.next();
          rg.position.set(to3X(lx), 0.08, to3Z(ly));
          rg.scale.setScalar(to3S(70));
          rg.material.color.setHex(0xfde047);
        });
      }

      if (m === 'dig') {
        for (let i = 0; i < 50; i++) {
          const x = (i % 10) * 80 + 40, y = 60 + Math.floor(i / 10) * 76 + 38;
          const v = (st.MS.dg || [])[i];
          if (v === undefined || v < 0) {
            const sd = pools.sandMounds.next();
            sd.position.set(to3X(x), 0.18, to3Z(y));
          } else if (v === 10) {
            const st2 = pools.stars.next();
            st2.position.set(to3X(x), 0.75 + Math.sin(T * 4 + i) * 0.15, to3Z(y));
            st2.rotation.y = T * 3 + i;
          }
        }
      }

      if (m === 'pairs') {
        for (let i = 0; i < 12; i++) {
          const x = 160 + (i % 4) * 160, y = 140 + Math.floor(i / 4) * 130;
          const s = (st.MS.st || [])[i] || 0;
          if (s === 0) {
            const ct = pools.cardTiles.next();
            ct.position.set(to3X(x), 0.18, to3Z(y));
            ct.material.color.setHex(0x5b4bc4);
          }
        }
      }

      if (m === 'race') {
        const pil = pools.cylPillars.next();
        pil.position.set(0, 0.5, 0);
        pil.scale.set(2.2, 0.4, 1.1);
      }

      if (m === 'drift') {
        const ptl = pools.portals.next();
        ptl.position.set(to3X(st.MS.gx || 640), 0.3, to3Z(st.MS.gy || 240));
        ptl.rotation.z = T * 3;
      }

      if (m === 'statue') {
        statueGrp.visible = true;
        const targetRot = st.St.s === 0 ? Math.PI : 0;
        stHead.rotation.y += (targetRot - stHead.rotation.y) * 0.25;
        const ec = st.St.s === 2 ? 0xff3b4e : st.St.s === 1 ? 0xffd23f : 0x6ee7a0;
        stEyeL.material.color.setHex(ec);
        stEyeL.material.emissive.setHex(ec);
        stEyeR.material.color.setHex(ec);
        stEyeR.material.emissive.setHex(ec);
      }

      if (m === 'shell') {
        const cupCols = [0xe76f51, 0x2a9d8f, 0xe9c46a, 0x8e7dbe];
        (st.MS.cup || []).forEach((c, k) => {
          const cp = pools.cups.next();
          const lift = st.MS.bc === k ? 1.7 : 0;
          cp.position.set(to3X(c.x), 1.4 + lift, to3Z(262));
          cp.material.color.setHex(cupCols[k % 4]);
          if (st.MS.bc === k) {
            shellBall.visible = true;
            shellBall.position.set(to3X(c.x), 0.62, to3Z(262));
          }
        });
      }

      if (m === 'hurdles') {
        (st.MS.h || []).forEach(h => {
          if (h.gap < 0) {
            const ls = pools.lasers.next();
            ls.scale.set(1, to3S(405), 1);
            ls.position.set(to3X(h.x), 0.95, to3Z(258));
          } else {
            const topLen = Math.max(0, h.gap - 46 - 55);
            const botStart = h.gap + 46;
            const botLen = Math.max(0, 460 - botStart);
            if (topLen > 4) {
              const l1 = pools.lasers.next();
              l1.scale.set(1, to3S(topLen), 1);
              l1.position.set(to3X(h.x), 0.95, to3Z(55 + topLen / 2));
            }
            if (botLen > 4) {
              const l2 = pools.lasers.next();
              l2.scale.set(1, to3S(botLen), 1);
              l2.position.set(to3X(h.x), 0.95, to3Z(botStart + botLen / 2));
            }
          }
        });
        (st.MS.g || []).forEach((g, idx) => {
          const gm = pools.gems.next();
          gm.position.set(to3X(g.x), 0.8 + Math.sin(T * 5 + idx) * 0.15, to3Z(g.y));
          gm.rotation.y = T * 3;
          gm.material.color.setHex(0xffd23f);
        });
      }

      if (m === 'volcano') {
        opts.hideFloor = true;
        opts.hideRail = true;
        waterMesh.visible = true;
        waterMat.color.setHex(0xea580c);
        waterMat.emissive.setHex(0x9a3412);
        const pos = waterGeo.attributes.position.array;
        for (let i = 0; i < pos.length; i += 3) {
          pos[i + 1] = Math.sin(T * 3.0 + waterBasePos[i] * 0.35) * 0.18 - 0.55;
        }
        waterGeo.attributes.position.needsUpdate = true;
        for (const sx of [110, 690]) {
          const bank = pools.bridges.next();
          bank.scale.set(1.46, 2.2, 9.2);
          bank.position.set(to3X(sx), -0.45, to3Z(255));
          bank.material.color.setHex(0x475569);
        }
        (st.MS.ys || [130, 255, 380]).forEach((y, k) => {
          const br = pools.bridges.next();
          const bx = (st.MS.bx || [400, 400, 400])[k];
          br.position.set(to3X(bx), 0.25, to3Z(y));
          br.material.color.setHex(0x92400e);
        });
      }

      if (m === 'trampoline') {
        (st.MS.pads || [[200, 150], [600, 150], [200, 350], [600, 350], [400, 250]]).forEach(([x, y]) => {
          const tr = pools.tramps.next();
          tr.position.set(to3X(x), 0, to3Z(y));
        });
        (st.MS.bl || []).forEach((l, idx) => {
          const bl = pools.balloons.next();
          bl.position.set(to3X(l.x), 1.9 + Math.sin(T * 4 + idx) * 0.25, to3Z(l.y));
          bl.material.color.setHex(l.k ? 0x111827 : [0xff5d73, 0x3ec6ff, 0xffd23f, 0x6ee7a0][idx % 4]);
        });
      }

      if (m === 'munch') {
        const n = Math.max(1, st.P.length);
        st.P.forEach((p, i) => {
          const a = (i / n) * Math.PI * 2 - 1.5708;
          const x = 400 + Math.cos(a) * 290, y = 255 + Math.sin(a) * 175;
          const lg = p.lg || 0;
          const lenPx = lg > 0 ? 200 * Math.sin(Math.PI * (1 - lg / 0.6)) : 0;
          const len3 = to3S(24 + lenPx);
          const ax = p.ax ?? Math.cos(a + 3.1416), ay = p.ay ?? Math.sin(a + 3.1416);
          const hp = pools.hippos.next();
          hp.position.set(to3X(x), 0.85, to3Z(y));
          hp.rotation.y = Math.atan2(ax, ay);
          hp.userData.neck.scale.set(1, 1, Math.max(0.5, len3));
          hp.userData.neck.position.z = len3 / 2;
          hp.userData.head.position.z = len3 + 0.45;
          hp.userData.neck.material.color.setStyle(p.col);
          hp.userData.head.material.color.setStyle(p.col);
        });
        (st.MS.m || []).forEach(mb => {
          const cn = pools.coins.next();
          cn.position.set(to3X(mb.x), 0.45, to3Z(mb.y));
          cn.rotation.set(0, 0, 0);
          cn.scale.setScalar(mb.g ? 1.15 : 0.85);
          cn.material.color.setHex(mb.g ? 0xffd23f : 0xffffff);
        });
      }

      if (m === 'dice') {
        const padCols = [0xd8f3dc, 0xffd23f, 0xff7a7a, 0x6ee7ff, 0xffffff];
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2 - 1.5708;
          const x = 400 + Math.cos(a) * 300, y = 262 + Math.sin(a) * 165;
          const pd = pools.boardPads.next();
          pd.position.set(to3X(x), 0.12, to3Z(y));
          const t = i === 0 ? 4 : (i % 6 === 3 ? 1 : (i % 8 === 5 ? 2 : (i % 11 === 7 ? 3 : 0)));
          pd.material.color.setHex(padCols[t]);
        }
        const spinning = st.P.some(p => p.air > 0);
        diceCube.visible = true;
        diceCube.position.y = 3.0 + Math.sin(T * 4) * 0.25;
        if (spinning) {
          diceCube.rotation.x += 0.22;
          diceCube.rotation.y += 0.31;
        } else {
          diceCube.rotation.set(0.3, T * 0.6, 0.2);
        }
      }

      if (m === 'mathgate') {
        const doors = [[200, 140], [600, 140], [400, 350]];
        doors.forEach(([x, y], k) => {
          const dr = pools.doorFrames.next();
          dr.position.set(to3X(x), 0, to3Z(y));
          const col = st.MS.ph === 2 && k === st.MS.ok ? 0x22c55e : st.MS.ph === 2 ? 0xef4444 : 0x38bdf8;
          dr.userData.arch.material.color.setHex(col);
          dr.userData.arch.material.emissive.setHex(col);
        });
      }

      if (m === 'waiters') {
        [300, 450, 600].forEach((bx, k) => {
          const by = 240 + Math.sin(T * 1.5 + k * 2) * 140;
          const wl = pools.boxObs.next();
          wl.position.set(to3X(bx + 11), 1.15, to3Z(by));
          wl.scale.set(to3S(22), 1.25, to3S(120));
          wl.material.color.setHex(0xe0457b);
        });
      }

      if (m === 'magnet') {
        (st.Mg.it || []).forEach((it, idx) => {
          const cb = pools.unitCubes.next();
          cb.position.set(to3X(it.x), 0.5 + Math.sin(T * 4 + idx) * 0.1, to3Z(it.y));
          cb.rotation.y = T * 2 + idx;
          cb.scale.setScalar(it.v > 1 ? 1.25 : 0.85);
          cb.material.color.setHex(it.v > 1 ? 0xffd23f : 0xcfd8dc);
        });
        if (st.Mg.z) {
          const rg = pools.rings.next();
          rg.position.set(to3X(st.Mg.z.x), 0.18, to3Z(st.Mg.z.y));
          rg.scale.setScalar(to3S(165) * (0.9 + Math.sin(T * 8) * 0.06));
          rg.material.color.setHex(st.Mg.z.k > 0 ? 0x3ec6ff : 0xff5d73);
        }
      }

      if (m === 'clone') {
        st.P.forEach(p => {
          for (let k = 0; k < 3; k++) {
            if (p.dead && p.dead[k] > 0) continue;
            const [cx, cy] = st.cpos(p, k);
            const cl = pools.ghostClones.next();
            cl.position.set(to3X(cx), 0.9, to3Z(cy));
            cl.material.color.setStyle(p.col);
          }
        });
      }

      if (m === 'cart') {
        (st.RW || []).forEach(([rx, ry, rw, rh]) => {
          const b = pools.boxObs.next();
          b.position.set(to3X(rx + rw / 2), 1.0, to3Z(ry + rh / 2));
          b.scale.set(to3S(rw), 1.15, to3S(rh));
          b.material.color.setHex(0x5b6b8c);
        });
        tugBar.visible = true;
        tugBar.position.set(to3X(410), 0.7, to3Z(140));
        tugBar.rotation.y = -T * 1.7 + Math.PI / 2;
      }

      if (m === 'paint' && st.Pt && st.Pt.g) {
        for (let c = 0; c < 240; c++) {
          const o = st.Pt.g[c];
          if (o < 0 || !st.P[o]) continue;
          const pd = pools.boardPads.next();
          pd.position.set(to3X((c % 20) * 40 + 20), 0.08, to3Z(Math.floor(c / 20) * 40 + 20));
          pd.scale.set(0.95, 0.5, 0.95);
          pd.material.color.setStyle(st.P[o].col);
        }
      }

      if (m === 'snowball' || m === 'ricochet') {
        (st.MS.obs || []).forEach(([ox, oy, ow, oh]) => {
          const b = pools.boxObs.next();
          b.position.set(to3X(ox + ow / 2), 1.05, to3Z(oy + oh / 2));
          b.scale.set(to3S(ow), 1.2, to3S(oh));
          b.material.color.setHex(m === 'snowball' ? 0x93c5fd : 0x334155);
        });
        if (m === 'snowball' && st.MS.cr) {
          const sr = pools.stars.next();
          sr.position.set(to3X(st.MS.cr.x), 1.0 + Math.sin(T * 5) * 0.2, to3Z(st.MS.cr.y));
          sr.rotation.y = T * 3;
        }
        (st.MS.b || []).forEach(b => {
          const sh = pools.pwShots.next();
          sh.position.set(to3X(b.x), 0.85, to3Z(b.y));
          sh.scale.setScalar(m === 'snowball' ? 0.95 : 0.75);
        });
      }

      if (m === 'cannon') {
        (st.MS.balls || []).forEach(b => {
          const bm = pools.bombs.next();
          bm.position.set(to3X(b.x), b.fly ? 1.15 : 0.65, to3Z(b.y));
          bm.scale.setScalar(0.9);
          const sp = bm.getObjectByName('spark');
          if (sp) sp.visible = !!b.fly;
        });
      }

      if (m === 'ghost') {
        (st.MS.rip || []).forEach(r => {
          const rg = pools.rings.next();
          rg.position.set(to3X(r.x), 0.14, to3Z(r.y));
          const sc = r.k ? to3S(r.r) * (1 - r.t / 0.5 + 0.2) : to3S(r.r) * (1.3 - r.t);
          rg.scale.setScalar(Math.max(0.25, sc));
          rg.material.color.setHex(r.k ? 0x38bdf8 : 0xffffff);
        });
      }

      if (m === 'phantom') {
        if ((st.MS.fl || 0) > 0) {
          (st.MS.w || []).forEach(([wx, wy, ww, wh]) => {
            const b = pools.boxObs.next();
            b.position.set(to3X(wx + ww / 2), 1.1, to3Z(wy + wh / 2));
            b.scale.set(to3S(ww), 1.25, to3S(wh));
            b.material.color.setHex(0xa78bfa);
          });
        }
        const sr = pools.stars.next();
        sr.position.set(to3X(st.MS.gx || 720), 1.05 + Math.sin(T * 5) * 0.2, to3Z(st.MS.gy || 240));
        sr.rotation.y = T * 3;
      }

      if (m === 'blade') {
        (st.MS.pick || []).forEach((k, idx) => {
          const sr = pools.shurikens.next();
          sr.position.set(to3X(k.x), 0.65 + Math.sin(T * 4 + idx) * 0.15, to3Z(k.y));
          sr.rotation.y = T * 4;
        });
        (st.MS.fly || []).forEach(f => {
          const sr = pools.shurikens.next();
          sr.position.set(to3X(f.x), 0.9, to3Z(f.y));
          sr.rotation.y = T * 18;
        });
      }

      if (m === 'queen') {
        queenGrp.visible = true;
        queenGrp.position.set(to3X(st.MS.qx || 400), 0, to3Z(st.MS.qy || 240));
        (st.MS.pests || []).forEach(e => {
          const br = pools.boulders.next();
          br.position.set(to3X(e.x), 0.75, to3Z(e.y));
          br.scale.setScalar(0.95);
        });
      }

      if (m === 'reverse') {
        (st.MS.st || []).forEach((s, idx) => {
          const sr = pools.stars.next();
          sr.position.set(to3X(s.x), 0.9 + Math.sin(T * 4 + idx) * 0.18, to3Z(s.y));
          sr.rotation.y = T * 3;
        });
        (st.MS.saws || []).forEach(s => {
          const sw = pools.shurikens.next();
          sw.position.set(to3X(s[0]), 0.55, to3Z(s[1]));
          sw.rotation.y = T * 12;
          sw.scale.setScalar(1.35);
        });
      }

      if (m === 'gravity') {
        (st.MS.sp || []).forEach(s => {
          const b = pools.boxObs.next();
          b.position.set(to3X(s.x), s.top ? 2.1 : 0.7, to3Z(s.top ? 74 : 438));
          b.scale.set(1.2, 0.85, 1.4);
          b.material.color.setHex(0xff3b4e);
        });
        (st.MS.cn || []).forEach(c => {
          const cn = pools.coins.next();
          cn.position.set(to3X(c.x), 0.95, to3Z(c.y));
          cn.rotation.y = T * 4;
          cn.material.color.setHex(0xffd23f);
        });
      }

      if (m === 'tug') {
        heroSphere.visible = true;
        heroSphere.position.set(to3X(st.MS.ox || 400), 1.05, to3Z(st.MS.oy || 240));
        heroSphere.material.color.setHex(st.MS.gold ? 0xffd23f : 0xfde047);
        heroSphere.scale.setScalar(st.MS.gold ? 1.25 : 1.0);
        st.P.forEach(p => {
          if (!p.mg) return;
          const x1 = to3X(p.x), z1 = to3Z(p.y), x2 = to3X(st.MS.ox || 400), z2 = to3Z(st.MS.oy || 240);
          const dist = Math.hypot(x2 - x1, z2 - z1);
          if (dist < 0.2 || dist > 14) return;
          const tb = pools.tetherBars.next();
          tb.position.set((x1 + x2) / 2, 0.75, (z1 + z2) / 2);
          tb.scale.set(1, dist, 1);
          tb.rotation.set(0, -Math.atan2(z2 - z1, x2 - x1), Math.PI / 2);
          tb.material.color.setStyle(p.col);
        });
      }

      if (m === 'simon') {
        const cols = [0xff5d73, 0x3ec6ff, 0xffd23f, 0x6ee7a0];
        const seq = st.MS.seq || [0, 1, 2], tot = seq.length * 0.8;
        const active = st.MS.ph === 1 ? seq[Math.min(seq.length - 1, Math.max(0, Math.floor((tot - (st.MS.t || 0)) / 0.8)))] : -1;
        for (let q = 0; q < 4; q++) {
          const pd = pools.boxObs.next();
          const x = q % 2 ? 594 : 206, y = q >= 2 ? 338 : 142;
          pd.position.set(to3X(x), q === active ? 0.35 : 0.12, to3Z(y));
          pd.scale.set(to3S(360), q === active ? 0.35 : 0.12, to3S(172));
          pd.material.color.setHex(q === active ? 0xffffff : cols[q]);
        }
      }

      if (m === 'whirlpool') {
        (st.MS.bu || []).forEach((u, idx) => {
          const rg = pools.rings.next();
          rg.position.set(to3X(u.x), 0.35 + Math.sin(T * 4 + idx) * 0.1, to3Z(u.y));
          rg.scale.setScalar(0.95);
          rg.material.color.setHex(0xffd23f);
        });
      }

      if (m === 'fishing') {
        (st.MS.fish || []).forEach((f, idx) => {
          const cn = pools.coins.next();
          cn.position.set(to3X(f.x), 0.35 + Math.sin(T * 5 + idx) * 0.08, to3Z(f.y));
          cn.scale.setScalar(f.k === 2 ? 1.4 : f.k === 3 ? 0.85 : 1.0);
          cn.material.color.setHex(f.k === 2 ? 0xff5d73 : f.k === 3 ? 0x78350f : 0x38bdf8);
        });
      }

      if (m === 'goalball') {
        const ga = st.MS.ga || 0;
        const gx = 400 + Math.cos(ga) * 270, gy = 240 + Math.sin(ga) * 145;
        const rg = pools.rings.next();
        rg.position.set(to3X(gx), 0.25, to3Z(gy));
        rg.scale.setScalar(to3S(44));
        rg.material.color.setHex(0xffd23f);
        heroSphere.visible = true;
        heroSphere.position.set(to3X(st.MS.bx || 400), 0.85, to3Z(st.MS.by || 240));
        heroSphere.material.color.setHex(0xffffff);
        heroSphere.scale.setScalar(0.85);
      }

      if (m === 'zombie') {
        st.P.forEach(p => {
          if (p.role === 1 && p.resp <= 0) {
            const rg = pools.rings.next();
            rg.position.set(to3X(p.x), 0.18, to3Z(p.y));
            rg.scale.setScalar(1.35);
            rg.material.color.setHex(0x84cc16);
          }
        });
      }

      if (m === 'shuffle') {
        (st.MS.cn || []).forEach((c, idx) => {
          const cn = pools.coins.next();
          cn.position.set(to3X(c.x), 0.7 + Math.sin(T * 4 + idx) * 0.14, to3Z(c.y));
          cn.rotation.y = T * 3 + idx;
          cn.material.color.setHex(0xffd23f);
        });
      }

      if (m === 'rps') {
        const cols = [0xff5d73, 0x3ec6ff, 0xffd23f];
        st.P.forEach(p => {
          const rg = pools.rings.next();
          rg.position.set(to3X(p.x), 0.15, to3Z(p.y));
          rg.scale.setScalar(1.2);
          rg.material.color.setHex(cols[(p.role || 0) % 3]);
        });
      }

      if (m === 'dots') {
        (st.MS.d || []).forEach(q => {
          const cn = pools.coins.next();
          cn.position.set(to3X(q[0]), 0.45, to3Z(q[1]));
          cn.scale.setScalar(0.6);
          cn.material.color.setHex(0xffe9a8);
        });
        (st.MS.pl || []).forEach((q, idx) => {
          const cn = pools.coins.next();
          cn.position.set(to3X(q[0]), 0.7 + Math.sin(T * 6 + idx) * 0.12, to3Z(q[1]));
          cn.scale.setScalar(1.15);
          cn.material.color.setHex(0xffd23f);
        });
        (st.MS.g || []).forEach(gh => {
          if (gh.dead > 0) return;
          const cl = pools.ghostClones.next();
          cl.position.set(to3X(gh.x), 0.9, to3Z(gh.y));
          cl.material.color.setStyle((st.MS.fr || 0) > 0 ? '#3b6cff' : (gh.c || '#ff5d73'));
        });
      }

      if (m === 'flag') {
        (st.MS.f || []).forEach((f, t) => {
          if (f.c >= 0) return;
          const fl = pools.flagMeshes.next();
          fl.position.set(to3X(f.x), 0, to3Z(f.y));
          fl.userData.cloth.material.color.setHex(t ? 0xff5d73 : 0x3ec6ff);
        });
      }

      if (m === 'order') {
        (st.odS || [[90, 130], [90, 390], [400, 80]]).forEach((s, k) => {
          const pd = pools.boardPads.next();
          pd.position.set(to3X(s[0]), 0.25, to3Z(s[1]));
          pd.scale.set(1.5, 1.5, 1.5);
          pd.material.color.setHex((st.MS.o || []).includes(k) ? 0xffd23f : 0xe0c9a0);
        });
        const w = st.odW || [710, 255];
        const wb = pools.boxObs.next();
        wb.position.set(to3X(w[0]), 0.65, to3Z(w[1]));
        wb.scale.set(to3S(80), 0.7, to3S(100));
        wb.material.color.setHex(0x6ee7a0);
      }

      if (m === 'belt') {
        for (let k = 0; k < 4; k++) {
          const d = (st.MS.ld || [1, -1, 1, -1])[k];
          const pl = pools.cylPillars.next();
          pl.position.set(0, 0.8, to3Z(70 + k * 95 + 47));
          pl.scale.set(0.45, 0.7, 0.45);
          pl.material.color.setHex(d > 0 ? 0x6ee7a0 : 0xff5d73);
        }
        (st.MS.c || []).forEach(c => {
          if (c.g === 2) {
            const bm = pools.bombs.next();
            bm.position.set(to3X(c.x), 0.65, to3Z(c.y));
          } else {
            const cn = pools.coins.next();
            cn.position.set(to3X(c.x), 0.65, to3Z(c.y));
            cn.rotation.y = T * 3;
            cn.material.color.setHex(c.g ? 0xffd23f : 0xe8e8e8);
          }
        });
      }

      if (m === 'tether') {
        for (let i = 0; i + 1 < st.P.length; i += 2) {
          const a = st.P[i], b = st.P[i + 1];
          const x1 = to3X(a.x), z1 = to3Z(a.y), x2 = to3X(b.x), z2 = to3Z(b.y);
          const dist = Math.hypot(x2 - x1, z2 - z1);
          if (dist < 0.2) continue;
          const tb = pools.tetherBars.next();
          tb.position.set((x1 + x2) / 2, 0.55, (z1 + z2) / 2);
          tb.scale.set(1, dist, 1);
          tb.rotation.set(0, -Math.atan2(z2 - z1, x2 - x1), Math.PI / 2);
        }
        (st.MS.sw || []).forEach(s => {
          const sw = pools.shurikens.next();
          sw.position.set(to3X(s.x), 0.55, to3Z(s.y));
          sw.rotation.y = T * 10;
          sw.scale.setScalar(1.4);
        });
        (st.MS.c || []).forEach(c => {
          const cn = pools.coins.next();
          cn.position.set(to3X(c.x), 0.65, to3Z(c.y));
          cn.material.color.setHex(c.g ? 0xffd23f : 0xffffff);
        });
      }

      if (m === 'pong') {
        (st.MS.bl || []).forEach(q => {
          const bm = pools.coins.next();
          bm.position.set(to3X(q.x), 0.6, to3Z(q.y));
          bm.scale.setScalar(1.0);
          bm.material.color.setHex(0xffffff);
        });
      }

      if (m === 'pump') {
        const n = Math.max(2, st.P.length);
        st.P.forEach((p, i) => {
          const a = (i / n) * Math.PI * 2 - 1.5708;
          const sx = 400 + Math.cos(a) * 290, sy = 262 + Math.sin(a) * 165;
          const bx = sx + (400 - sx) * 0.22, by = sy + (262 - sy) * 0.22 - 20;
          const sz = (st.MS.sz || [])[i] || 0;
          const bl = pools.balloons.next();
          bl.position.set(to3X(bx), 0.9 + sz * 1.4, to3Z(by));
          bl.scale.setScalar(0.5 + sz * 2.2);
          bl.material.color.setStyle(p.col);
        });
      }

      if (st.PW) {
        const pwCols = {
          speed: 0xffd23f, shield: 0x3ec6ff, heal: 0x6ee7a0, hammer: 0xff5d73,
          fire: 0xf97316, freeze: 0x7dd3fc, giant: 0xfb923c, ghost: 0xc084fc,
          dizzy: 0xc084fc, trap: 0xf97316, swap: 0x38bdf8, repulse: 0xff5d73,
        };
        (st.pwPads || []).forEach(([px, py]) => {
          const pad = pools.rings.next();
          pad.position.set(to3X(px), 0.06, to3Z(py));
          pad.scale.setScalar(to3S(22));
          pad.material.color.setHex(0x38bdf8);
        });
        (st.PW.traps || []).forEach(tr => {
          const tp = pools.traps.next();
          tp.position.set(to3X(tr.x), 0.14, to3Z(tr.y));
        });
        (st.PW.crates || []).forEach((c, idx) => {
          const cr = pools.pwCrates.next();
          cr.position.set(to3X(c.x), 0.95 + Math.sin(T * 3.8 + idx) * 0.18, to3Z(c.y));
          cr.rotation.y = T * 1.9 + idx;
          const col = pwCols[c.k] || 0x3ec6ff;
          cr.userData.box.material.color.setHex(col);
          cr.userData.box.material.emissive.setHex(col);
        });
        (st.PW.shots || []).forEach(s => {
          const sh = pools.pwShots.next();
          sh.position.set(to3X(s.x), 0.9, to3Z(s.y));
          sh.scale.setScalar(0.9 + Math.sin(T * 18) * 0.15);
        });
        (st.PW.rings || []).forEach(r => {
          const rg = pools.pwRings.next();
          rg.position.set(to3X(r.x), 0.14, to3Z(r.y));
          const prog = 1 - Math.max(0, r.t / 0.45);
          rg.scale.setScalar(Math.max(0.2, to3S(r.r) * prog));
          rg.material.opacity = Math.max(0, (r.t / 0.45) * 0.85);
        });
      }

      endAll();
    },
  };
}
