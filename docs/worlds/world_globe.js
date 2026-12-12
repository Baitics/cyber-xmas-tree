import * as THREE from 'three';
import { makeRng, createHaloSprite, getGlowTexture, lerp } from '../core/engine.js';

function makeEngravedPlaqueTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#0f131c'; g.fillRect(0, 0, 512, 160);
  // Subtle brushed gold border
  g.strokeStyle = '#e6be68'; g.lineWidth = 4; g.strokeRect(10, 10, 492, 140);
  // 2 sculpted 6-pointed crystalline snowflakes flanking the signature
  function drawFlake(cx, cy, r) {
    g.save(); g.translate(cx, cy); g.strokeStyle = '#f5d487'; g.lineWidth = 2.6;
    for (let i = 0; i < 6; i++) {
      g.rotate(Math.PI / 3);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); g.stroke();
      g.beginPath(); g.moveTo(0, -r * 0.58); g.lineTo(-r * 0.28, -r * 0.82); g.moveTo(0, -r * 0.58); g.lineTo(r * 0.28, -r * 0.82); g.stroke();
    }
    g.restore();
  }
  drawFlake(74, 80, 26); drawFlake(438, 80, 26);
  g.textAlign = 'center';
  g.fillStyle = '#f5d487'; g.font = 'italic 600 48px Georgia, "Times New Roman", serif';
  g.fillText('Baitics', 256, 78);
  g.fillStyle = 'rgba(255,255,255,0.88)'; g.font = '600 20px -apple-system, sans-serif';
  g.fillText('F O R   Y O U   ·   2 0 2 6', 256, 124);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function makePcbTraceTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
  const g = c.getContext('2d');
  // Matte-black solder mask background
  g.fillStyle = '#090c12'; g.fillRect(0, 0, 1024, 1024);
  // Fine subtle FR4 grid
  g.strokeStyle = 'rgba(245, 212, 135, 0.08)'; g.lineWidth = 1;
  for (let i = 0; i <= 1024; i += 32) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1024); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(1024, i); g.stroke();
  }
  // Outer 24K ENIG gold guard ring
  g.strokeStyle = '#f2c96b'; g.lineWidth = 8;
  g.beginPath(); g.arc(512, 512, 468, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 3;
  g.beginPath(); g.arc(512, 512, 444, 0, Math.PI * 2); g.stroke();

  // Radial 24K gold PCB data/power bus traces radiating from central ESP32-C3 hub!
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r1 = 115, r2 = 250 + (i % 3) * 58, r3 = 432;
    g.strokeStyle = i % 3 === 0 ? '#5ef2d6' : '#f2c96b';
    g.lineWidth = i % 3 === 0 ? 4 : 3;
    g.beginPath();
    g.moveTo(512 + Math.cos(a) * r1, 512 + Math.sin(a) * r1);
    g.lineTo(512 + Math.cos(a) * r2, 512 + Math.sin(a) * r2);
    g.lineTo(512 + Math.cos(a + 0.08) * r3, 512 + Math.sin(a + 0.08) * r3);
    g.stroke();
    // Gold via pads
    g.fillStyle = '#ffe28f';
    g.beginPath(); g.arc(512 + Math.cos(a + 0.08) * r3, 512 + Math.sin(a + 0.08) * r3, 7, 0, Math.PI * 2); g.fill();
  }
  // Central ESP32-C3 + MAX98357A silkscreen footprint pads
  g.strokeStyle = '#f5d487'; g.lineWidth = 5;
  g.strokeRect(432, 432, 160, 160);
  g.fillStyle = '#f5d487'; g.font = 'bold 24px monospace'; g.textAlign = 'center';
  g.fillText('ESP32-C3', 512, 504);
  g.fillStyle = '#5ef2d6'; g.font = 'bold 18px monospace';
  g.fillText('15× WS2812B · I2S', 512, 538);

  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createGlobeWorld(engine) {
  const group = new THREE.Group();
  const rng = makeRng(2424);
  const clickables = [];
  const lamps = [];
  const ledMeshes = [];
  const ledHalos = [];
  const villageSolidMeshes = [];

  const obsidianM = new THREE.MeshStandardMaterial({ color: 0x11151f, roughness: 0.28, metalness: 0.72 });
  const velvetM   = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.85, metalness: 0.08 });
  const goldM     = new THREE.MeshStandardMaterial({ color: 0xf0c970, roughness: 0.20, metalness: 0.92 });
  const snowM     = new THREE.MeshStandardMaterial({ color: 0xf0f6ff, roughness: 0.70, transparent: true, opacity: 1.0 });
  const pineM     = new THREE.MeshStandardMaterial({ color: 0x134a36, roughness: 0.45, metalness: 0.25 });
  const winGlowM  = new THREE.MeshStandardMaterial({ color: 0xffe8a6, emissive: 0xffc65c, emissiveIntensity: 1.5 });

  // ==================== 1. STUDIO VELVET CYCLORAMA & REFLECTIVE SHOWCASE FLOOR ====================
  const stageFloor = new THREE.Mesh(new THREE.CircleGeometry(72, 64), velvetM);
  stageFloor.rotation.x = -Math.PI / 2; stageFloor.position.y = -4.2; stageFloor.receiveShadow = true;
  group.add(stageFloor);
  // Soft studio golden spotlight ring on the table beneath the globe
  const tableGlow = new THREE.Mesh(
    new THREE.RingGeometry(8.5, 16.5, 64),
    new THREE.MeshBasicMaterial({ color: 0xe6be68, transparent: true, opacity: 0.10, side: THREE.DoubleSide, depthWrite: false })
  );
  tableGlow.rotation.x = -Math.PI / 2; tableGlow.position.y = -4.18;
  group.add(tableGlow);

  // ==================== 2. LUXURY OBSIDIAN & 24K CHAMPAGNE-GOLD MUSIC-BOX PEDESTAL ====================
  const baseG = new THREE.Group();
  // Stepped machined obsidian cylinder tiers
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(12.2, 13.0, 1.2, 64), obsidianM); tier1.position.y = -3.6; tier1.castShadow = true; tier1.receiveShadow = true; baseG.add(tier1);
  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(11.3, 12.0, 2.9, 64), obsidianM); tier2.position.y = -1.55; tier2.castShadow = true; tier2.receiveShadow = true; baseG.add(tier2);
  // 24K Gold Machined Trim Rings
  for (const [ry, rr, tr] of [[-4.12, 12.95, 0.14], [-3.0, 12.15, 0.12], [-0.12, 11.42, 0.18]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, tr, 12, 72), goldM);
    ring.rotation.x = Math.PI / 2; ring.position.y = ry; baseG.add(ring);
  }

  // Front Curved Sapphire-Glass 1:1 OLED Display matching the EXACT conical taper of tier2 (topR=11.3 -> botR=12.0, y=-0.1..-3.0)!
  const oledTopR = 11.46, oledBotR = 12.08;
  const oledBack = new THREE.Mesh(
    new THREE.CylinderGeometry(oledTopR - 0.04, oledBotR - 0.04, 2.52, 36, 1, true, -0.34, 0.68),
    new THREE.MeshStandardMaterial({ color: 0x0a0d14, side: THREE.DoubleSide })
  );
  oledBack.position.y = -1.55; baseG.add(oledBack);
  const oledScr = new THREE.Mesh(
    new THREE.CylinderGeometry(oledTopR, oledBotR, 2.38, 36, 1, true, -0.32, 0.64),
    engine.oled.mat
  );
  oledScr.position.y = -1.55; oledScr.userData = { kind: 'oledScreen' };
  baseG.add(oledScr); clickables.push(oledScr);
  // Gold bezel framing the tapered sapphire OLED cleanly!
  for (const [by, br] of [[-0.36, oledTopR + 0.03], [-2.74, oledBotR + 0.03]]) {
    const bz = new THREE.Mesh(new THREE.TorusGeometry(br, 0.08, 8, 36, 0.66), goldM);
    bz.rotation.x = Math.PI / 2; bz.rotation.z = Math.PI / 2 - 0.33; bz.position.y = by; baseG.add(bz);
  }
  const oledBounceLight = new THREE.PointLight(0x5ef2d6, 10, 16, 1.6);
  oledBounceLight.position.set(0, -1.5, 13.5); baseG.add(oledBounceLight);

  // Rear Engraved Gold Plaque matching exact pedestal taper ("Baitics · FOR YOU · 2026" + Crystalline Snowflakes)
  const plaqueTex = makeEngravedPlaqueTex();
  const plaque = new THREE.Mesh(
    new THREE.CylinderGeometry(11.52, 12.02, 2.0, 32, 1, true, Math.PI - 0.36, 0.72),
    new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.35, metalness: 0.5 })
  );
  plaque.position.y = -1.55; baseG.add(plaque);

  // Animated 24K Gold Music-Box Wind-Up Key on the Right Side!
  const windKey = new THREE.Group();
  windKey.position.set(11.9, -1.6, 0);
  {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.8, 12), goldM);
    shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.7; windKey.add(shaft);
    for (const dy of [-0.75, 0.75]) {
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.16, 10, 24), goldM);
      bow.position.set(1.85, dy, 0); bow.rotation.y = Math.PI / 2; windKey.add(bow);
    }
  }
  baseG.add(windKey);
  group.add(baseG);

  // ==================== 3. IRON-MAN 2 PCB BLUEPRINT LAYER UNDERNEATH THE SNOW VILLAGE! ====================
  const pcbTex = makePcbTraceTexture();
  const pcbDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(10.8, 10.8, 0.24, 64),
    new THREE.MeshStandardMaterial({ map: pcbTex, emissiveMap: pcbTex, emissive: new THREE.Color(0xffd275), emissiveIntensity: 0.45, roughness: 0.35, metalness: 0.55 })
  );
  pcbDisc.position.y = -0.02;
  group.add(pcbDisc);

  // 3D Holographic Gold Hardware Components on the PCB layer (visible when X-Ray PCB Mode is toggled!)
  const pcbPartsG = new THREE.Group();
  const icMat = new THREE.MeshStandardMaterial({ color: 0x161d2b, roughness: 0.3, metalness: 0.6 });
  const traceGlowM = new THREE.MeshBasicMaterial({ color: 0x5ef2d6, transparent: true, opacity: 0.85 });
  const espChip = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.65, 3.2), icMat); espChip.position.set(0, 0.45, 0); pcbPartsG.add(espChip);
  const espRim = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.12, 3.32), goldM); espRim.position.set(0, 0.78, 0); pcbPartsG.add(espRim);
  const ampChip = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 1.6), icMat); ampChip.position.set(-4.2, 0.4, 2.5); pcbPartsG.add(ampChip);
  const spkCyl  = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.55, 24), icMat); spkCyl.position.set(4.4, 0.4, 2.2); pcbPartsG.add(spkCyl);
  // Glowing golden/cyan trace rings pulsing in PCB mode
  for (const r of [3.8, 6.4, 9.2]) {
    const tr = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 8, 64), traceGlowM);
    tr.rotation.x = Math.PI / 2; tr.position.y = 0.22; pcbPartsG.add(tr);
  }
  pcbPartsG.visible = false;
  group.add(pcbPartsG);

  // ==================== 4. MINIATURE SNOW VILLAGE + GOLDEN CLOCKWORK GEAR TRAM ====================
  const snowFloor = new THREE.Mesh(new THREE.CylinderGeometry(10.85, 10.85, 0.32, 64), snowM);
  snowFloor.position.y = 0.16; snowFloor.receiveShadow = true;
  group.add(snowFloor);
  villageSolidMeshes.push(snowFloor);

  // Precision Golden Ring Tram Track at radius 8.5 (completely clear of chalets at radius 5.6!)
  const trackR = 8.5;
  for (const dr of [-0.34, 0.34]) {
    const rMesh = new THREE.Mesh(new THREE.TorusGeometry(trackR + dr, 0.06, 8, 72), goldM);
    rMesh.rotation.x = Math.PI / 2; rMesh.position.y = 0.38; group.add(rMesh);
  }
  // Tiny brass clockwork gear teeth along inner rail
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.16), goldM);
    tie.position.set(Math.cos(a) * trackR, 0.34, Math.sin(a) * trackR);
    tie.rotation.y = -a; group.add(tie);
  }
  // Miniature Brass & Emerald Express Tram (2 cars)
  function makeMiniTram() {
    const tg = new THREE.Group();
    const emr = new THREE.MeshStandardMaterial({ color: 0x1a5c46, roughness: 0.3, metalness: 0.5 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.85, 2.3), emr); body.position.y = 0.55; body.castShadow = true; tg.add(body);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.12, 2.35), goldM); band.position.y = 0.52; tg.add(band);
    const win  = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.32, 1.7), winGlowM); win.position.y = 0.72; tg.add(win);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.18, 2.24), goldM); roof.position.y = 1.04; tg.add(roof);
    group.add(tg); return tg;
  }
  const miniTram1 = makeMiniTram(), miniTram2 = makeMiniTram();

  // 6 Handcrafted Miniature Alpine Chalets cleanly placed at radius 5.7 (ZERO collision with track at r=8.5 or tree at r=0!)
  const wallM = new THREE.MeshStandardMaterial({ color: 0xf4ecdc, roughness: 0.65, transparent: true, opacity: 1.0 });
  const timberM = new THREE.MeshStandardMaterial({ color: 0x452d1d, roughness: 0.75, transparent: true, opacity: 1.0 });
  const roofRedM = new THREE.MeshStandardMaterial({ color: 0xa6342c, roughness: 0.55, transparent: true, opacity: 1.0 });
  const roofBluM = new THREE.MeshStandardMaterial({ color: 0x2c4569, roughness: 0.55, transparent: true, opacity: 1.0 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const cg = new THREE.Group();
    cg.position.set(Math.cos(a) * 5.7, 0.32, Math.sin(a) * 5.7);
    cg.rotation.y = -a + Math.PI / 2;
    const h = 1.45 + (i % 2) * 0.4;
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.75, h, 1.38), wallM); b.position.y = h / 2; b.castShadow = true; cg.add(b);
    // Timber corner trim & horizontal eaves beam
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.12, 1.44), timberM); beam.position.y = h; cg.add(beam);
    const rf = new THREE.Mesh(new THREE.ConeGeometry(1.46, 1.32, 4), i % 2 ? roofRedM : roofBluM); rf.rotation.y = Math.PI / 4; rf.position.y = h + 0.64; rf.castShadow = true; cg.add(rf);
    const rfSnow = new THREE.Mesh(new THREE.ConeGeometry(0.92, 0.80, 4), snowM); rfSnow.rotation.y = Math.PI / 4; rfSnow.position.y = h + 0.92; cg.add(rfSnow);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.24), timberM); ch.position.set(0.45, h + 0.88, -0.2); cg.add(ch);
    for (const wx of [-0.42, 0.42]) {
      const wn = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.48, 1.42), winGlowM); wn.position.set(wx, h * 0.50, 0); cg.add(wn);
    }
    group.add(cg);
    villageSolidMeshes.push(b, rf, beam, ch);
  }

  // ==================== 5. HERO EMERALD & 24K GOLD FILIGREE CHRISTMAS TREE (GROUNDED INSIDE DOME!) ====================
  const treeG = new THREE.Group(); treeG.position.y = 0.32;
  {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.8, 0.42, 32), goldM); plinth.position.y = 0.21; treeG.add(plinth);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.44, 2.0, 10), new THREE.MeshStandardMaterial({ color: 0x452d1d })); trunk.position.y = 1.2; treeG.add(trunk);
    for (let t = 0; t < 8; t++) {
      const f = t / 7, y = 1.35 + f * 6.5, rad = lerp(2.85, 0.40, Math.pow(f, 0.85));
      const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, lerp(1.75, 0.85, f), 12), pineM);
      cone.position.y = y + 0.22; cone.castShadow = true; cone.receiveShadow = true; treeG.add(cone);
      const gar = new THREE.Mesh(new THREE.TorusGeometry(rad * 0.88, 0.045, 6, 28), goldM);
      gar.rotation.x = Math.PI / 2; gar.position.y = y - 0.30; treeG.add(gar);
    }
    // 15 Dazzling Diamond-Cut Clickable Hardware LEDs (1+2+3+4+5 Tiers!)
    const ledTiers = [[1, 8.1, 0.44], [2, 6.6, 1.00], [3, 5.05, 1.60], [4, 3.5, 2.20], [5, 1.95, 2.78]];
    let idx = 0;
    const gemGeo = new THREE.OctahedronGeometry(0.25, 0);
    ledTiers.forEach(([cnt, ly, lr]) => {
      for (let k = 0; k < cnt; k++) {
        const ang = cnt === 1 ? 0 : (-Math.PI * 0.42 + (k / (cnt - 1)) * Math.PI * 0.84);
        const orb = new THREE.Mesh(gemGeo, new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffd166, emissiveIntensity: 1.6, roughness: 0.14, metalness: 0.35 }));
        orb.position.set(Math.sin(ang) * lr, ly, Math.cos(ang) * lr);
        orb.userData = { kind: 'treeLed', ledIndex: idx };
        treeG.add(orb); clickables.push(orb); ledMeshes.push(orb);
        const hl = createHaloSprite(0xffd166, 1.3, 0.48); hl.position.copy(orb.position); treeG.add(hl); ledHalos.push(hl);
        idx++;
      }
    });
  }
  const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), new THREE.MeshStandardMaterial({ color: 0xffe888, emissive: 0xffd455, emissiveIntensity: 1.9, metalness: 0.5, roughness: 0.15 }));
  starCore.position.y = 9.05; starCore.userData = { kind: 'treeStar' };
  treeG.add(starCore);
  const starHalo = createHaloSprite(0xffe07d, 3.2, 0.56); starHalo.position.set(0, 9.05, 0); treeG.add(starHalo);
  clickables.push(starCore);
  const treeLight = new THREE.PointLight(0xffcb6e, 18, 22, 1.5); treeLight.position.set(0, 5.2, 0); treeG.add(treeLight);
  group.add(treeG);

  // 4 Clickable Golden Magic Miniature Streetlamps inside the Globe!
  [[3.8, 3.8, 0, 0xffbd52], [-3.8, 3.8, 1, 0x52e5ff], [3.8, -3.8, 2, 0xff78c8], [-3.8, -3.8, 3, 0xb666ff]].forEach(([lx, lz, type, col], idx) => {
    const lg = new THREE.Group(); lg.position.set(lx, 0.32, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.0, 8), goldM); pole.position.y = 1.0; lg.add(pole);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.7 }));
    orb.position.y = 2.08; orb.userData = { kind: 'lamp', lampIdx: idx }; lg.add(orb);
    const halo = createHaloSprite(col, 1.25, 0.48); halo.position.y = 2.08; lg.add(halo);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 2.5, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 1.25; hit.userData = { kind: 'lamp', lampIdx: idx }; lg.add(hit);
    const pl = new THREE.PointLight(col, 6, 9, 1.6); pl.position.y = 2.0; lg.add(pl);
    group.add(lg); clickables.push(hit, orb);
    lamps.push({ x: lx, y: 0.32, z: lz, type, col, orb, halo, pl, boost: 0, baseInt: 6, baseHalo: 1.25 });
  });

  // ==================== 6. CRYSTAL-CLEAR FRESNEL GLASS DOME + SWIRLING GOLDEN SNOW INSIDE ====================
  const glassDome = new THREE.Mesh(
    new THREE.SphereGeometry(11.35, 56, 40, 0, Math.PI * 2, 0, Math.PI * 0.56),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.FrontSide,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `varying vec3 vN, vV;
        void main(){
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vN = normalize(mat3(modelMatrix) * normal);
          vV = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `varying vec3 vN, vV;
        void main(){
          float fres = pow(1.0 - max(dot(normalize(vN), normalize(vV)), 0.0), 3.4);
          vec3 specDir = normalize(vec3(0.45, 0.72, 0.52));
          float spec = pow(max(dot(reflect(-specDir, normalize(vN)), normalize(vV)), 0.0), 48.0);
          vec3 col = vec3(0.84, 0.94, 1.0) * fres * 0.62 + vec3(1.0, 0.98, 0.92) * spec * 0.85;
          float a = clamp(fres * 0.56 + spec * 0.75 + 0.025, 0.0, 0.78);
          gl_FragColor = vec4(col, a);
        }`
    })
  );
  glassDome.position.y = 0.0;
  group.add(glassDome);

  // Swirling Gold & Snow Glitter inside the Crystal Sphere!
  const SN = 280, sPos = new Float32Array(SN * 3), sVel = new Float32Array(SN);
  for (let i = 0; i < SN; i++) {
    const r = Math.cbrt(rng()) * 10.2, th = rng() * Math.PI * 2, y = 0.6 + rng() * 9.5;
    const maxR = Math.sqrt(Math.max(0.2, 10.4 * 10.4 - y * y));
    const rr = Math.min(r, maxR * 0.94);
    sPos[i * 3] = Math.cos(th) * rr; sPos[i * 3 + 1] = y; sPos[i * 3 + 2] = Math.sin(th) * rr;
    sVel[i] = 0.6 + rng() * 1.1;
  }
  const innerSnowGeo = new THREE.BufferGeometry();
  innerSnowGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  const innerSnow = new THREE.Points(innerSnowGeo, new THREE.PointsMaterial({ map: getGlowTexture(), color: 0xfff3d4, size: 0.34, transparent: true, opacity: 0.88, depthWrite: false, blending: THREE.AdditiveBlending }));
  group.add(innerSnow);

  let pcbMode = false;
  let pcbBlend = 0;
  let tramAng = 0;

  return {
    group, clickables, lamps, ledMeshes, ledHalos, oledBounceLight,
    useStudioBg: true,
    studioBgColor: 0x070a12,
    defaultEffect: 7,
    shadowBounds: 18,
    minDist: 14, maxDist: 48,
    views: [
      { name: '音乐盒全景', theta: 0.14, phi: 0.23, dist: 38.5, tx: 0, ty: 2.0, tz: 0 },
      { name: '主树与15灯', theta: 0.08, phi: 0.16, dist: 21, tx: 0, ty: 4.8, tz: 0 },
      { name: '底座蓝宝石屏', theta: 0.0,  phi: 0.08, dist: 19, tx: 0, ty: -1.6, tz: 6.5 },
      { name: '背面铭牌', theta: 3.14, phi: 0.12, dist: 28, tx: 0, ty: -1.4, tz: 0 },
    ],
    customAction: {
      label: () => pcbMode ? '❄️ 返回雪景村落' : '⚡ 透视电路 PCB',
      isActive: () => pcbMode,
      onClick: () => {
        pcbMode = !pcbMode;
        pcbPartsG.visible = pcbMode;
        engine.playChime(pcbMode ? 880 : 587.33, 0.45);
        engine.onToast(pcbMode ? '⚡ 钢铁侠透视模式 · 显现 24K 沉金 PCB 内部电路！' : '❄️ 已恢复水晶雪景音乐盒');
      },
    },
    update(dt, t) {
      starCore.rotation.y = t * 1.0;
      windKey.rotation.x += dt * (engine.state.playing ? 2.4 : 0.45);

      // Clockwork circular tram
      tramAng += dt * (engine.state.playing ? 0.55 : 0.34);
      const setMini = (m, a) => {
        m.position.set(Math.cos(a) * trackR, 0.38, Math.sin(a) * trackR);
        m.rotation.y = -a;
      };
      setMini(miniTram1, tramAng);
      setMini(miniTram2, tramAng - 0.30);

      // Smooth Iron-Man 2 PCB X-Ray dissolve!
      pcbBlend = lerp(pcbBlend, pcbMode ? 1 : 0, 1 - Math.exp(-dt * 5.5));
      const vOp = lerp(1.0, 0.14, pcbBlend);
      snowM.opacity = lerp(1.0, 0.10, pcbBlend);
      wallM.opacity = vOp; timberM.opacity = vOp; roofRedM.opacity = vOp; roofBluM.opacity = vOp;
      pcbDisc.material.emissiveIntensity = lerp(0.35, 1.65, pcbBlend);

      // Swirling glitter snow inside crystal sphere
      const arr = innerSnowGeo.attributes.position.array;
      for (let i = 0; i < SN; i++) {
        let x = arr[i * 3], y = arr[i * 3 + 1], z = arr[i * 3 + 2];
        const rot = dt * 0.25;
        const nx = x * Math.cos(rot) - z * Math.sin(rot);
        const nz = x * Math.sin(rot) + z * Math.cos(rot);
        y -= sVel[i] * dt;
        if (y < 0.5) y = 9.2 + (i % 7) * 0.15;
        const maxR = Math.sqrt(Math.max(0.2, 10.3 * 10.3 - y * y));
        const curR = Math.hypot(nx, nz);
        const clampK = curR > maxR ? maxR / curR : 1;
        arr[i * 3] = nx * clampK; arr[i * 3 + 1] = y; arr[i * 3 + 2] = nz * clampK;
      }
      innerSnowGeo.attributes.position.needsUpdate = true;
    },
  };
}
