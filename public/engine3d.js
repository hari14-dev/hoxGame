import * as THREE from 'three';
import { createModes3D, FLOOR_BG_3D, CUSTOM_3D_MODES, to3X, to3Z } from './modes3d.js';

function makeStdMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.42,
    metalness: opts.metalness ?? 0.08,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
  });
}

function createPlayerRig() {
  const root = new THREE.Group();
  const bodyWrap = new THREE.Group();
  root.add(bodyWrap);

  const bodyMat = makeStdMat('#3ec6ff', { transparent: true, opacity: 1 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.56, 0.52, 8, 16), bodyMat);
  torso.position.y = 0.92;
  torso.castShadow = true;
  bodyWrap.add(torso);

  // Feet
  const footMat = makeStdMat('#1e293b', { roughness: 0.7, transparent: true });
  const footL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), footMat);
  footL.scale.set(1, 0.7, 1.35);
  footL.position.set(-0.26, 0.16, 0.08);
  footL.castShadow = true;
  const footR = footL.clone();
  footR.position.set(0.26, 0.16, 0.08);
  bodyWrap.add(footL, footR);

  // Hands
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), bodyMat);
  handL.position.set(-0.68, 0.86, 0.05);
  handL.castShadow = true;
  const handR = handL.clone();
  handR.position.set(0.68, 0.86, 0.05);
  bodyWrap.add(handL, handR);

  // Eyes (+Z is forward)
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), whiteMat);
  eyeL.position.set(-0.22, 1.08, 0.49);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.22;
  const pupL = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), pupilMat);
  pupL.position.set(-0.22, 1.08, 0.62);
  const pupR = pupL.clone();
  pupR.position.x = 0.22;
  const ouchMouth = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.04, 8, 14), pupilMat);
  ouchMouth.position.set(0, 0.76, 0.56);
  ouchMouth.visible = false;
  bodyWrap.add(eyeL, eyeR, pupL, pupR, ouchMouth);

  // Local player overhead marker + floor ring
  const meArrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.52, 4),
    makeStdMat(0xffd23f, { emissive: 0xb8870b, emissiveIntensity: 0.45 }),
  );
  meArrow.rotation.x = Math.PI;
  meArrow.position.y = 2.55;
  meArrow.visible = false;
  bodyWrap.add(meArrow);

  // Multi-prop disguise for prop mode (0: crate, 1: barrel, 2: chair/stool, 3: safe, 4: stone pillar)
  const crate = new THREE.Group();
  const propBox = new THREE.Group();
  const crateBox = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.75, 1.75), makeStdMat(0xd97706, { roughness: 0.78 }));
  crateBox.position.y = 0.88;
  crateBox.castShadow = true;
  crateBox.receiveShadow = true;
  const crateRim = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.22, 1.85), makeStdMat(0x78350f, { roughness: 0.85 }));
  crateRim.position.y = 1.58;
  propBox.add(crateBox, crateRim);

  const propBarrel = new THREE.Group();
  const barBody = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 1.85, 16), makeStdMat(0xb91c1c, { roughness: 0.5 }));
  barBody.position.y = 0.92;
  barBody.castShadow = true;
  const barBand = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.2, 16), makeStdMat(0xfbbf24, { metalness: 0.5 }));
  barBand.position.y = 1.3;
  propBarrel.add(barBody, barBand);

  const propChair = new THREE.Group();
  const chSeat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 1.4), makeStdMat(0xc98a4b, { roughness: 0.7 }));
  chSeat.position.y = 0.72;
  chSeat.castShadow = true;
  const chBack = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 0.22), makeStdMat(0x7a4b21, { roughness: 0.75 }));
  chBack.position.set(0, 1.25, -0.58);
  propChair.add(chSeat, chBack);

  const propSafe = new THREE.Group();
  const sfBody = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.65, 1.65), makeStdMat(0x475569, { metalness: 0.55, roughness: 0.35 }));
  sfBody.position.y = 0.82;
  sfBody.castShadow = true;
  const sfDial = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 12), makeStdMat(0xffd23f, { metalness: 0.8 }));
  sfDial.rotation.x = Math.PI / 2;
  sfDial.position.set(0, 0.9, 0.85);
  propSafe.add(sfBody, sfDial);

  const propPillar = new THREE.Group();
  const pilCol = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 2.0, 14), makeStdMat(0x94a3b8, { roughness: 0.7 }));
  pilCol.position.y = 1.0;
  pilCol.castShadow = true;
  propPillar.add(pilCol);

  const propVariants = [propBox, propBarrel, propChair, propSafe, propPillar];
  propVariants.forEach((pv, idx) => { pv.visible = idx === 0; crate.add(pv); });
  crate.visible = false;
  root.add(crate);

  // Waiter tray
  const trayGrp = new THREE.Group();
  const trayDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 18), makeStdMat(0xe2e8f0, { metalness: 0.6, roughness: 0.25 }));
  const foodCols = [0xff5d73, 0xffd23f, 0x6ee7a0, 0x3ec6ff];
  const foodItems = foodCols.map((c, idx) => {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.28), makeStdMat(c));
    f.position.set(-0.36 + idx * 0.24, 0.14, (idx % 2 ? 0.14 : -0.14));
    trayGrp.add(f);
    return f;
  });
  trayGrp.add(trayDisc);
  trayGrp.position.y = 1.85;
  trayGrp.visible = false;
  bodyWrap.add(trayGrp);

  // Magnet / Shield ring
  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.08, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0x3ec6ff, transparent: true, opacity: 0.75 }),
  );
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.75;
  auraRing.visible = false;
  bodyWrap.add(auraRing);

  // Crown attachment
  const crown = new THREE.Group();
  const crownMat = makeStdMat(0xffd23f, { emissive: 0xb8870b, emissiveIntensity: 0.4, metalness: 0.55 });
  const cBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.35, 0.26, 10), crownMat);
  crown.add(cBase);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 5), crownMat);
    sp.position.set(Math.cos(a) * 0.3, 0.22, Math.sin(a) * 0.3);
    crown.add(sp);
  }
  crown.position.y = 1.92;
  crown.visible = false;
  bodyWrap.add(crown);

  // Potato bomb attachment
  const potato = new THREE.Group();
  const pBall = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), makeStdMat(0x1f2937));
  const pSpark = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), makeStdMat(0xff5d73, { emissive: 0xff5d73, emissiveIntensity: 0.95 }));
  pSpark.position.y = 0.48;
  potato.add(pBall, pSpark);
  potato.position.y = 2.18;
  potato.visible = false;
  bodyWrap.add(potato);

  // Basketball overhead attachment
  const hoopBall = new THREE.Mesh(new THREE.SphereGeometry(0.44, 12, 10), makeStdMat(0xff6a1a));
  hoopBall.position.y = 2.15;
  hoopBall.visible = false;
  bodyWrap.add(hoopBall);

  // Flag attachment
  const flag = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 6), makeStdMat(0xffffff));
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, 0.06), makeStdMat(0xff5d73));
  cloth.position.set(0.32, 0.42, 0);
  flag.add(pole, cloth);
  flag.position.set(0.45, 1.65, -0.2);
  flag.visible = false;
  bodyWrap.add(flag);

  // Stun stars
  const stunGrp = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), makeStdMat(0xffd23f, { emissive: 0xffd23f, emissiveIntensity: 0.7 }));
    st.position.set(Math.cos(a) * 0.65, 0, Math.sin(a) * 0.65);
    stunGrp.add(st);
  }
  stunGrp.position.y = 2.05;
  stunGrp.visible = false;
  bodyWrap.add(stunGrp);

  // Bubble shield dome
  const shieldDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.12, 16, 12),
    makeStdMat(0x3ec6ff, { emissive: 0x0ea5e9, emissiveIntensity: 0.35, transparent: true, opacity: 0.32, roughness: 0.1 }),
  );
  shieldDome.position.y = 0.95;
  shieldDome.visible = false;
  bodyWrap.add(shieldDome);

  // Mega Hammer
  const hammerGrp = new THREE.Group();
  const hStick = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.35, 8), makeStdMat(0x92400e));
  hStick.position.y = 0.65;
  const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.95), makeStdMat(0xff5d73, { emissive: 0xb91c1c, emissiveIntensity: 0.25 }));
  hHead.position.y = 1.3;
  hHead.castShadow = true;
  hammerGrp.add(hStick, hHead);
  hammerGrp.position.set(0.68, 0.85, 0.2);
  hammerGrp.visible = false;
  bodyWrap.add(hammerGrp);

  // Punch strike fist flash
  const punchFist = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 12, 10),
    makeStdMat(0xffd23f, { emissive: 0xf59e0b, emissiveIntensity: 0.7 }),
  );
  punchFist.position.set(0, 0.95, 1.15);
  punchFist.visible = false;
  bodyWrap.add(punchFist);

  // Freeze frost ring at feet
  const freezeIce = new THREE.Mesh(
    new THREE.TorusGeometry(0.82, 0.12, 8, 20),
    makeStdMat(0x7dd3fc, { emissive: 0x38bdf8, emissiveIntensity: 0.7 }),
  );
  freezeIce.rotation.x = Math.PI / 2;
  freezeIce.position.y = 0.2;
  freezeIce.visible = false;
  bodyWrap.add(freezeIce);

  // Player Hats (1..7)
  const hats = [null];
  // 1: Straw Hat
  const hStraw = new THREE.Group();
  const hsBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.98, 0.08, 18), makeStdMat(0xfacc15));
  const hsBand = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.16, 16), makeStdMat(0xef4444));
  hsBand.position.y = 0.1;
  const hsDome = new THREE.Mesh(new THREE.SphereGeometry(0.54, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), makeStdMat(0xfacc15));
  hsDome.position.y = 0.12;
  hStraw.add(hsBrim, hsBand, hsDome);
  hStraw.position.y = 1.62;
  hats.push(hStraw);
  // 2: Ninja Band
  const hNinja = new THREE.Group();
  const hnBand = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.22, 16), makeStdMat(0x1d4ed8));
  const hnPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.12), makeStdMat(0xe2e8f0, { metalness: 0.7, roughness: 0.2 }));
  hnPlate.position.z = 0.56;
  hNinja.add(hnBand, hnPlate);
  hNinja.position.y = 1.38;
  hats.push(hNinja);
  // 3: Cap
  const hCap = new THREE.Group();
  const hcDome = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), makeStdMat(0xef4444));
  const hcVisor = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.5), makeStdMat(0x1e293b));
  hcVisor.position.set(0, 0.04, 0.55);
  hCap.add(hcDome, hcVisor);
  hCap.position.y = 1.48;
  hats.push(hCap);
  // 4: Horns
  const hHorns = new THREE.Group();
  for (const sx of [-0.36, 0.36]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 8), makeStdMat(0xdc2626, { emissive: 0x7f1d1d, emissiveIntensity: 0.3 }));
    horn.position.set(sx, 0.2, 0);
    horn.rotation.z = -sx * 0.65;
    hHorns.add(horn);
  }
  hHorns.position.y = 1.56;
  hats.push(hHorns);
  // 5: Halo
  const hHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.075, 8, 22),
    makeStdMat(0xffd23f, { emissive: 0xfacc15, emissiveIntensity: 0.85 }),
  );
  hHalo.rotation.x = Math.PI / 2;
  hHalo.position.y = 1.98;
  hats.push(hHalo);
  // 6: Shades
  const hShades = new THREE.Group();
  const shadeMat = makeStdMat(0x0f172a, { roughness: 0.15, metalness: 0.4 });
  const shL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.12), shadeMat);
  shL.position.set(-0.22, 0, 0);
  const shR = shL.clone();
  shR.position.x = 0.22;
  const shBridge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.1), shadeMat);
  hShades.add(shL, shR, shBridge);
  hShades.position.set(0, 1.09, 0.58);
  hats.push(hShades);
  // 7: Top Hat
  const hTop = new THREE.Group();
  const htMat = makeStdMat(0x111827, { roughness: 0.5 });
  const htBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.08, 16), htMat);
  const htCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.44, 0.72, 16), htMat);
  htCyl.position.y = 0.36;
  const htBand = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.12, 16), makeStdMat(0xffd23f));
  htBand.position.y = 0.1;
  hTop.add(htBrim, htCyl, htBand);
  hTop.position.y = 1.62;
  hats.push(hTop);
  for (let i = 1; i < hats.length; i++) {
    hats[i].visible = false;
    bodyWrap.add(hats[i]);
  }

  // Team ring around feet (for Red vs Blue Teams mode)
  const teamRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.08, 8, 22),
    new THREE.MeshBasicMaterial({ color: 0x3ec6ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
  );
  teamRing.rotation.x = Math.PI / 2;
  teamRing.position.y = 0.08;
  teamRing.visible = false;
  root.add(teamRing);

  // Dizzy ring + Cart cargo + Orbiting blades
  const dizzyRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.07, 8, 18),
    new THREE.MeshBasicMaterial({ color: 0xc084fc }),
  );
  dizzyRing.rotation.x = Math.PI / 2;
  dizzyRing.position.y = 2.05;
  dizzyRing.visible = false;
  bodyWrap.add(dizzyRing);

  const cartStack = [];
  for (let i = 0; i < 5; i++) {
    const bx = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.42), makeStdMat(0xf59e0b));
    bx.position.set(0, 1.9 + i * 0.36, -0.2);
    bx.visible = false;
    bodyWrap.add(bx);
    cartStack.push(bx);
  }

  const orbitBlades = [];
  for (let i = 0; i < 3; i++) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.85), makeStdMat(0xe2e8f0, { metalness: 0.7, emissive: 0x38bdf8, emissiveIntensity: 0.25 }));
    sw.position.y = 0.9;
    sw.visible = false;
    bodyWrap.add(sw);
    orbitBlades.push(sw);
  }

  // Blob shadow on floor
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.76, 18),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;

  return {
    root,
    bodyWrap,
    bodyMat,
    footMat,
    footL,
    footR,
    handL,
    handR,
    ouchMouth,
    meArrow,
    crate,
    propVariants,
    trayGrp,
    foodItems,
    auraRing,
    teamRing,
    dizzyRing,
    cartStack,
    orbitBlades,
    crown,
    potato,
    pSpark,
    hoopBall,
    flag,
    cloth,
    stunGrp,
    shieldDome,
    hammerGrp,
    punchFist,
    freezeIce,
    hats,
    shadow,
    yaw: 0,
    phase: Math.random() * 6,
    wasAir: false,
    wasOuch: false,
  };
}

export function createEngine3D(glCanvas, floorCanvas, onContextLost) {
  const isMobile =
    (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer:coarse)').matches) ||
    (typeof window !== 'undefined' && window.innerWidth < 720);
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: glCanvas,
      antialias: !isMobile,
      powerPreference: isMobile ? 'default' : 'high-performance',
    });
  } catch {
    return null;
  }

  glCanvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    if (onContextLost) onContextLost();
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.15 : 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x161333);
  scene.fog = new THREE.FogExp2(0x161333, 0.0085);

  const camera = new THREE.PerspectiveCamera(38, 800 / 480, 0.5, 180);
  const baseCamPos = new THREE.Vector3(0, 26.5, 22.8);
  const baseLookAt = new THREE.Vector3(0, 0.1, 0.8);
  camera.position.copy(baseCamPos);
  camera.lookAt(baseLookAt);

  // Lighting
  const hemi = new THREE.HemisphereLight(0xfff4e6, 0x2c225a, 0.95);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff8ed, 1.35);
  sun.position.set(12, 28, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
  sun.shadow.camera.left = -24;
  sun.shadow.camera.right = 24;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -18;
  sun.shadow.camera.near = 4;
  sun.shadow.camera.far = 65;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const rimLight = new THREE.DirectionalLight(0x3ec6ff, 0.45);
  rimLight.position.set(-16, 12, -16);
  scene.add(rimLight);

  // Board group (tilts during seesaw)
  const boardGroup = new THREE.Group();
  scene.add(boardGroup);

  const floorTex = new THREE.CanvasTexture(floorCanvas);
  floorTex.colorSpace = THREE.SRGBColorSpace;
  floorTex.minFilter = THREE.LinearFilter;
  floorTex.magFilter = THREE.LinearFilter;

  const sideMat = makeStdMat(0x2a2356, { roughness: 0.7 });
  const topMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.82, metalness: 0.04 });
  const floorSlab = new THREE.Mesh(
    new THREE.BoxGeometry(40, 1.4, 24),
    [sideMat, sideMat, topMat, sideMat, sideMat, sideMat],
  );
  floorSlab.position.y = -0.7;
  floorSlab.receiveShadow = true;
  boardGroup.add(floorSlab);

  // Sleek glowing arena border rails
  const railGroup = new THREE.Group();
  const railMat = makeStdMat(0x3e357a, { roughness: 0.45, metalness: 0.2 });
  const railConfigs = [
    [41.2, 0.7, 0.6, 0, 0.25, -12.3],
    [41.2, 0.7, 0.6, 0, 0.25, 12.3],
    [0.6, 0.7, 25.2, -20.3, 0.25, 0],
    [0.6, 0.7, 25.2, 20.3, 0.25, 0],
  ];
  for (const [w, h, d, x, y, z] of railConfigs) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), railMat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    railGroup.add(m);
  }
  boardGroup.add(railGroup);

  // Player & shadow & clone groups
  const playersGroup = new THREE.Group();
  const shadowsGroup = new THREE.Group();
  boardGroup.add(shadowsGroup, playersGroup);

  const playerRigs = [];
  for (let i = 0; i < 8; i++) {
    const rig = createPlayerRig();
    rig.root.visible = false;
    rig.shadow.visible = false;
    playersGroup.add(rig.root);
    shadowsGroup.add(rig.shadow);
    playerRigs.push(rig);
  }

  // Clone decoys pool (up to 8*3 = 24)
  const cloneMeshes = [];
  for (let i = 0; i < 24; i++) {
    const m = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.54, 0.48, 6, 12),
      makeStdMat(0xffffff, { transparent: true, opacity: 0.78 }),
    );
    m.castShadow = true;
    m.visible = false;
    playersGroup.add(m);
    cloneMeshes.push(m);
  }

  const modes3D = createModes3D(scene, boardGroup);
  const modeOpts = { hideFloor: false, hideRail: false, night: false };

  // 3D Victory Podium (shown during S === 'end')
  const podiumGrp = new THREE.Group();
  const podSpots = [
    [0, 2.4, 0, 0xffd23f],
    [-4.2, 1.5, 0.6, 0xcbd5e1],
    [4.2, 1.0, 0.6, 0xd97706],
  ];
  podSpots.forEach(([px, h, pz, col]) => {
    const colBox = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, h, 3.2),
      makeStdMat(col, { roughness: 0.35, metalness: 0.2 }),
    );
    colBox.position.set(px, h / 2, pz);
    colBox.castShadow = true;
    colBox.receiveShadow = true;
    podiumGrp.add(colBox);
  });
  podiumGrp.visible = false;
  scene.add(podiumGrp);

  // Pooled 3D particle FX (dust, sparks, and end-game confetti)
  const fxGroup = new THREE.Group();
  scene.add(fxGroup);
  const particles = [];
  const pGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
  for (let i = 0; i < 90; i++) {
    const m = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    m.visible = false;
    fxGroup.add(m);
    particles.push({ m, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, spin: 0, grav: 12 });
  }
  let pCursor = 0;
  function spawnBurst(x, y, z, color, count = 6, spd = 4, grav = 14) {
    for (let i = 0; i < count; i++) {
      const pt = particles[pCursor++ % particles.length];
      pt.m.visible = true;
      pt.m.material.color.set(color);
      pt.x = x; pt.y = y; pt.z = z;
      const a = Math.random() * Math.PI * 2;
      const r = (0.3 + Math.random() * 0.7) * spd;
      pt.vx = Math.cos(a) * r;
      pt.vy = (0.5 + Math.random() * 0.8) * spd;
      pt.vz = Math.sin(a) * r;
      pt.maxLife = 0.45 + Math.random() * 0.35;
      pt.life = pt.maxLife;
      pt.spin = (Math.random() - 0.5) * 14;
      pt.grav = grav;
    }
  }
  const confettiCols = [0xff5d73, 0xffd23f, 0x3ec6ff, 0x6ee7a0, 0xc084fc];
  let confettiTimer = 0;

  const projVec = new THREE.Vector3();
  const camCenter = new THREE.Vector3();
  let shakeAmt = 0;
  const DYNAMIC_FLOOR_MODES = new Set([
    'seesaw', 'blast', 'pinball', 'panic', 'chick', 'train', 'dig', 'pairs',
    'race', 'statue', 'hurdles', 'mathgate', 'waiters', 'reverse', 'tug',
    'whirlpool', 'flag', 'order', 'belt',
  ]);
  let lastFloorMode = '';
  let lastFloorState = '';
  let floorAccum = 0;
  let floorDirty = true;

  return {
    isCustomFloor(mode) {
      return CUSTOM_3D_MODES.has(mode);
    },
    paintFloor(mode, g, st, dt = 1 / 60) {
      if (!FLOOR_BG_3D[mode]) return;
      const isDyn = DYNAMIC_FLOOR_MODES.has(mode);
      if (mode !== lastFloorMode || st.S !== lastFloorState) {
        lastFloorMode = mode;
        lastFloorState = st.S;
        floorAccum = 0;
        FLOOR_BG_3D[mode](g, st);
        floorDirty = true;
        return;
      }
      if (!isDyn || modeOpts.hideFloor) return;
      floorAccum += dt;
      if (floorAccum >= 0.045) {
        floorAccum = 0;
        FLOOR_BG_3D[mode](g, st);
        floorDirty = true;
      }
    },
    resize(cssW, cssH) {
      renderer.setSize(cssW, cssH, false);
      camera.aspect = cssW / Math.max(1, cssH);
      camera.updateProjectionMatrix();
    },
    shake(v) {
      shakeAmt = Math.max(shakeAmt, v);
    },
    project(x800, y480, worldY = 0) {
      projVec.set(to3X(x800), worldY, to3Z(y480));
      projVec.applyMatrix4(boardGroup.matrixWorld);
      projVec.project(camera);
      return [(projVec.x * 0.5 + 0.5) * 800, (-projVec.y * 0.5 + 0.5) * 480];
    },
    render(st, dt = 1 / 60) {
      modes3D.update(st, modeOpts);
      boardGroup.updateMatrixWorld();
      const isEnd = st.S === 'end';
      podiumGrp.visible = isEnd;
      floorSlab.visible = !modeOpts.hideFloor;
      railGroup.visible = !modeOpts.hideRail;

      // Dynamic day/night lighting for Flashlight Seek & Waiters blackout
      const targetHemi = modeOpts.night && !isEnd ? 0.14 : 0.95;
      const targetSun = modeOpts.night && !isEnd ? 0.12 : 1.35;
      hemi.intensity += (targetHemi - hemi.intensity) * Math.min(1, dt * 8);
      sun.intensity += (targetSun - sun.intensity) * Math.min(1, dt * 8);

      if (floorDirty && !modeOpts.hideFloor) {
        floorTex.needsUpdate = true;
        floorDirty = false;
      } else if (!CUSTOM_3D_MODES.has(st.mode)) {
        floorTex.needsUpdate = true;
      }

      // Update 3D particles & end-game confetti
      if (isEnd) {
        confettiTimer -= dt;
        if (confettiTimer <= 0) {
          confettiTimer = 0.06;
          spawnBurst((Math.random() - 0.5) * 14, 9.5, (Math.random() - 0.5) * 8, confettiCols[Math.floor(Math.random() * confettiCols.length)], 2, 2.2, 5.5);
        }
      }
      for (const pt of particles) {
        if (pt.life <= 0) { pt.m.visible = false; continue; }
        pt.life -= dt;
        pt.vy -= pt.grav * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt;
        if (pt.y < 0.1) { pt.y = 0.1; pt.vy *= -0.35; }
        pt.m.position.set(pt.x, pt.y, pt.z);
        pt.m.rotation.x += pt.spin * dt;
        pt.m.rotation.y += pt.spin * dt;
        pt.m.scale.setScalar(Math.max(0.15, pt.life / pt.maxLife));
      }

      const rankOrder = isEnd ? [...st.P].sort((a, b) => b.s - a.s) : [];

      // Update player rigs
      let sumX = 0, sumZ = 0, cnt = 0;
      for (let i = 0; i < 8; i++) {
        const p = st.P[i];
        const rig = playerRigs[i];
        if (!p || (!isEnd && (p.resp > 0 || st.mode === 'munch'))) {
          rig.root.visible = false;
          rig.shadow.visible = false;
          continue;
        }
        const vis = isEnd ? 1 : (p.vis === undefined ? 1 : p.vis);
        if (vis < 0.05 && !p.me) {
          rig.root.visible = false;
          rig.shadow.visible = false;
          continue;
        }

        rig.root.visible = true;
        const opacity = vis < 1 ? (p.me ? Math.max(0.36, vis) : vis) : 1;
        rig.bodyMat.color.setStyle(p.col);
        rig.bodyMat.opacity = opacity;
        rig.footMat.opacity = opacity;

        let px = to3X(p.x);
        let pz = to3Z(p.y);
        let jumpY = st.mode === 'trampoline'
          ? Math.max(0, ((p.sz || 1) - 1) * 3.8)
          : (p.air > 0 ? Math.sin(Math.min(1, p.air / 0.45) * Math.PI) * 1.9 : 0);
        let fallY = p.fl ? -1.4 : 0;

        if (isEnd) {
          const rk = rankOrder.indexOf(p);
          if (rk >= 0 && rk < 3) {
            px = podSpots[rk][0];
            pz = podSpots[rk][2];
            jumpY = podSpots[rk][1] + Math.abs(Math.sin(st.T * (5 - rk) + rk)) * (rk === 0 ? 0.9 : 0.35);
            fallY = 0;
          } else {
            rig.root.visible = false;
            rig.shadow.visible = false;
            continue;
          }
        }

        rig.root.position.set(px, jumpY + fallY, pz);

        const sz = isEnd ? 1.15 : (st.mode === 'trampoline' ? 1 : (p.sz || 1));
        const spd = isEnd ? 0 : Math.hypot(p.vx || 0, p.vy || 0);
        const sq = 1 + Math.min(spd / 900, 0.22);
        rig.root.scale.set(sz / Math.sqrt(sq), sz * sq, sz / Math.sqrt(sq));

        // Particle bursts on jump & hit
        const nowAir = p.air > 0.25;
        if (nowAir && !rig.wasAir && !isEnd) spawnBurst(px, 0.2, pz, 0xffffff, 4, 2.8, 10);
        rig.wasAir = nowAir;
        const nowOuch = p.ouch > 0.35;
        if (nowOuch && !rig.wasOuch && !isEnd) spawnBurst(px, 1.1, pz, 0xff5d73, 7, 5.2, 14);
        rig.wasOuch = nowOuch;

        // Ground shadow
        rig.shadow.visible = !p.fl && !isEnd;
        rig.shadow.position.set(px, 0.035, pz);
        const shScale = sz * Math.max(0.45, 1 - jumpY * 0.22);
        rig.shadow.scale.setScalar(shScale);

        // Smooth facing yaw
        if (isEnd) {
          rig.yaw = 0;
        } else {
          const dirX = Math.abs(p.vx || 0) > 12 ? p.vx : (p.fx ?? 1);
          const dirY = Math.abs(p.vy || 0) > 12 ? p.vy : (p.fy ?? 0);
          if (Math.hypot(dirX, dirY) > 0.05) {
            const targetYaw = Math.atan2(dirX, dirY);
            let diff = targetYaw - rig.yaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            rig.yaw += diff * Math.min(1, dt * 16);
          }
        }
        rig.bodyWrap.rotation.y = rig.yaw;

        // Hat selection (1..7)
        const hatId = p.hat || 0;
        for (let hi = 1; hi < rig.hats.length; hi++) {
          rig.hats[hi].visible = hi === hatId;
        }

        // Running walk cycle
        rig.phase += dt * (4 + spd * 0.055);
        const stride = Math.min(1, spd / 160) * 0.45;
        rig.footL.position.z = 0.08 + Math.sin(rig.phase) * stride;
        rig.footR.position.z = 0.08 - Math.sin(rig.phase) * stride;
        rig.handL.position.z = 0.05 - Math.sin(rig.phase) * stride * 0.8;
        rig.handR.position.z = 0.05 + Math.sin(rig.phase) * stride * 0.8;
        rig.handL.position.y = p.air > 0 ? 1.25 : 0.86;
        rig.handR.position.y = p.air > 0 ? 1.25 : 0.86;

        // Disguise props (prop mode) & Team ring
        const isCrate = st.mode === 'prop' && p.role === 1;
        rig.bodyWrap.visible = !isCrate;
        rig.crate.visible = isCrate;
        if (isCrate && rig.propVariants) {
          const pt = (p.items || 0) % rig.propVariants.length;
          rig.propVariants.forEach((pv, k) => { pv.visible = k === pt; });
        }
        rig.teamRing.visible = !!st.TEAMS && !isCrate && !isEnd;
        if (rig.teamRing.visible) {
          rig.teamRing.material.color.setHex((p.team ?? (i % 2)) ? 0xff5d73 : 0x3ec6ff);
        }
        rig.dizzyRing.visible = (p.dzT || 0) > 0 && !isEnd;
        if (rig.dizzyRing.visible) {
          rig.dizzyRing.rotation.z = st.T * 8;
        }
        const cargo = st.mode === 'cart' ? (p.cg || []) : [];
        rig.cartStack.forEach((bx, k) => {
          bx.visible = k < cargo.length && !isEnd;
          if (bx.visible) bx.material.color.setHex(cargo[k] > 1 ? 0x38bdf8 : 0xf59e0b);
        });
        const blades = st.mode === 'blade' && !isEnd ? Math.min(3, p.items || 0) : 0;
        rig.orbitBlades.forEach((sw, k) => {
          sw.visible = k < blades;
          if (sw.visible) {
            const a = st.T * 5 + (k / Math.max(1, blades)) * Math.PI * 2;
            sw.position.set(Math.cos(a) * 1.4, 0.9, Math.sin(a) * 1.4);
            sw.rotation.y = -a;
          }
        });

        // Expressions & markers
        rig.ouchMouth.visible = (p.ouch || 0) > 0;
        rig.meArrow.visible = !!p.me && !isCrate;
        if (rig.meArrow.visible) {
          rig.meArrow.position.y = 2.45 + Math.sin(st.T * 5) * 0.14;
          rig.meArrow.rotation.y = st.T * 3;
        }

        // Waiters tray
        rig.trayGrp.visible = st.mode === 'waiters' && p.items > 0;
        if (rig.trayGrp.visible) {
          const w = p.wob || 0;
          rig.trayGrp.rotation.z = Math.sin(st.T * 12) * w * 0.55;
          rig.trayGrp.position.x = Math.sin(st.T * 10) * w * 0.35;
          rig.foodItems.forEach((f, idx) => { f.visible = idx < p.items; });
        }

        rig.auraRing.visible = !!p.mg || (st.mode === 'flashlight' && p.role === 1);
        rig.crown.visible = st.mode === 'crown' && st.Cr && st.Cr.h === i;
        rig.potato.visible = st.mode === 'potato' && st.Hp && (st.Hp.h === i || (st.Hp.decoy || []).includes(i));
        if (rig.potato.visible) {
          const hot = st.Hp.h === i && st.Hp.fuse < 2;
          rig.pSpark.scale.setScalar(hot ? 1.3 + Math.sin(st.T * 24) * 0.5 : 1);
        }
        rig.hoopBall.visible = st.mode === 'hoop' && st.MS.b && !st.MS.fl && st.MS.b.o === i;
        rig.flag.visible = st.mode === 'flag' && st.MS.f && st.MS.f.some(f => f.c === i);
        if (rig.flag.visible) {
          rig.cloth.material.color.setHex(p.role ? 0x3ec6ff : 0xff5d73);
        }
        rig.stunGrp.visible = (p.stun || 0) > 0;
        if (rig.stunGrp.visible) rig.stunGrp.rotation.y = st.T * 6;

        rig.shieldDome.visible = (p.shld || 0) > 0;
        if (rig.shieldDome.visible) rig.shieldDome.scale.setScalar(1 + Math.sin(st.T * 6) * 0.05);

        rig.hammerGrp.visible = p.pw === 'hammer';
        if (rig.hammerGrp.visible) {
          rig.hammerGrp.rotation.x = p.swg > 0 ? 1.35 : 0.25 + Math.sin(st.T * 6) * 0.1;
        }
        rig.punchFist.visible = p.swg > 0 && p.pw !== 'hammer';
        if (rig.punchFist.visible) {
          rig.punchFist.position.z = 1.05 + (p.swg / 0.26) * 0.45;
        }
        rig.freezeIce.visible = (p.frzT || 0) > 0;

        if (p.me || p.h) {
          sumX += px;
          sumZ += pz;
          cnt++;
        }
      }

      // Clones in Clone Confusion
      let cIdx = 0;
      if (st.mode === 'clone' && st.cpos) {
        for (const p of st.P) {
          for (let k = 0; k < 3; k++) {
            if (p.dead && p.dead[k] > 0) continue;
            if (cIdx >= cloneMeshes.length) break;
            const [cx, cy] = st.cpos(p, k);
            const cm = cloneMeshes[cIdx++];
            cm.visible = true;
            cm.position.set(to3X(cx), 0.9, to3Z(cy));
            cm.material.color.setStyle(p.col);
          }
        }
      }
      for (let i = cIdx; i < cloneMeshes.length; i++) cloneMeshes[i].visible = false;

      // Subtle camera focus, camera presets, victory podium pan, & shake
      const camMode = st.cam || 0;
      const tx = isEnd ? 0 : (cnt ? (sumX / cnt) * (camMode === 1 ? 1 : 0.08) : 0);
      const tz = isEnd ? 0 : (cnt ? (sumZ / cnt) * (camMode === 1 ? 1 : 0.06) : 0);
      camCenter.x += (tx - camCenter.x) * Math.min(1, dt * 4);
      camCenter.z += (tz - camCenter.z) * Math.min(1, dt * 4);
      shakeAmt = 0;
      const sx = 0;
      const sy = 0;

      if (isEnd) {
        camera.position.set(0 + sx, 11.5 + sy, 15.5);
        camera.lookAt(0, 1.8, 0.2);
      } else if (camMode === 1) {
        camera.position.set(camCenter.x * 0.45 + sx, 17.5 + sy, 16.8 + camCenter.z * 0.45);
        camera.lookAt(camCenter.x * 0.35, 0.4, camCenter.z * 0.35);
      } else if (camMode === 2) {
        camera.position.set(0 + sx, 34 + sy, 4.2);
        camera.lookAt(0, 0, 0.4);
      } else {
        camera.position.set(baseCamPos.x + camCenter.x + sx, baseCamPos.y + sy, baseCamPos.z + camCenter.z);
        camera.lookAt(baseLookAt.x + camCenter.x * 0.6, baseLookAt.y, baseLookAt.z + camCenter.z * 0.6);
      }

      renderer.render(scene, camera);
    },
  };
}
