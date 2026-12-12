import * as THREE from 'three';
import { makeRng, createHaloSprite, lerp, clamp } from '../core/engine.js';

// ==================== HIGH-RES PROCEDURAL PBR TEXTURES ====================
function makeSnowTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d'); const rng = makeRng(404);
  g.fillStyle = '#dde9f7'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i++) {
    g.fillStyle = rng() > 0.45 ? 'rgba(255,255,255,0.34)' : 'rgba(155,182,216,0.18)';
    g.beginPath(); g.arc(rng() * 512, rng() * 512, 3 + rng() * 18, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 14); return t;
}

function makeCobbleTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d'); const rng = makeRng(707);
  g.fillStyle = '#3c4657'; g.fillRect(0, 0, 512, 512);
  g.translate(256, 256);
  for (let r = 20; r < 248; r += 16) {
    const cnt = Math.max(12, Math.floor(r * 0.42));
    for (let k = 0; k < cnt; k++) {
      const a = (k / cnt) * Math.PI * 2 + (r % 32 ? 0.08 : 0);
      g.save(); g.rotate(a);
      const shades = ['#627087', '#556378', '#6f7e96', '#4c596e'];
      g.fillStyle = shades[Math.floor(rng() * shades.length)];
      g.fillRect(r - 6, -5, 11, 9);
      g.restore();
    }
  }
  g.strokeStyle = '#d9b56a'; g.lineWidth = 7;
  g.beginPath(); g.arc(0, 0, 242, 0, Math.PI * 2); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function makeHalfTimberTexture(stucco = '#f0e7d8', beam = '#462e1f') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d'); const rng = makeRng(808);
  g.fillStyle = stucco; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 600; i++) {
    g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(130,110,90,0.08)';
    g.fillRect(rng() * 256, rng() * 256, 4, 4);
  }
  g.strokeStyle = beam; g.lineWidth = 14;
  g.strokeRect(7, 7, 242, 242);
  g.lineWidth = 10;
  g.beginPath();
  g.moveTo(0, 128); g.lineTo(256, 128);
  g.moveTo(128, 0); g.lineTo(128, 256);
  g.moveTo(0, 128); g.lineTo(128, 0);
  g.moveTo(256, 128); g.lineTo(128, 0);
  g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function makeSlateRoofTexture(base = '#304463', line = '#1f2e45') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = line; g.lineWidth = 3;
  for (let y = 0; y < 256; y += 24) {
    const off = ((y / 24) % 2) * 16;
    for (let x = -16; x < 272; x += 32) {
      g.beginPath(); g.arc(x + off, y, 16, 0, Math.PI); g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t;
}

function buildRibbon(curve, width, segments, y, mat) {
  const pts = curve.getSpacedPoints(segments);
  const pos = [], uvs = [], idx = [];
  const up = new THREE.Vector3(0, 1, 0), tan = new THREE.Vector3(), side = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    curve.getTangentAt(u % 1, tan).normalize();
    side.crossVectors(up, tan).normalize();
    const p = pts[i];
    pos.push(p.x - side.x * width / 2, y, p.z - side.z * width / 2);
    pos.push(p.x + side.x * width / 2, y, p.z + side.z * width / 2);
    uvs.push(0, u * 22, 1, u * 22);
    if (i < segments) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, c, b, b, c, d); // Upward +Y normal!
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; return m;
}

// ==================== WORLD 2: NORDIC ALPINE FJORD DIORAMA ====================
export function createNordicWorld(engine) {
  const group = new THREE.Group();
  const rng = makeRng(8848);
  const clickables = [];
  const lamps = [];
  const ledMeshes = [];
  const ledHalos = [];
  const smokePuffs = [];

  const snowTex = makeSnowTexture();
  const cobbleTex = makeCobbleTexture();
  const timberCream = makeHalfTimberTexture('#f2e8d8', '#483020');
  const timberOchre = makeHalfTimberTexture('#ebd4b0', '#4a3121');
  const timberSage  = makeHalfTimberTexture('#dce6dc', '#3b2d22');
  const roofSlate   = makeSlateRoofTexture('#31486b', '#1e2f47');
  const roofCrimson = makeSlateRoofTexture('#8c332d', '#5c1f1b');

  function smoothstep(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  function terrainH(x, z) {
    const bayDist = Math.hypot((x + 8) * 0.72, (z - 38) * 1.0);
    if (bayDist < 20.5) return lerp(-2.8, -0.04, smoothstep(12.0, 20.5, bayDist));
    const r = Math.hypot(x * 0.94, (z + 2) * 1.0);
    if (r < 35) return 0.0; // Wide level snow village basin — tram loop & all lots 100% unburied!
    const k = clamp((r - 35) / 62, 0, 1);
    // Dramatic distant Alpine peaks with open passes so the starry Aurora night sky shines overhead!
    const ang = Math.atan2(z, x);
    const peaks = 0.45 + 0.55 * Math.pow(Math.abs(Math.sin(ang * 3.5 + 0.4)), 1.4);
    const ridge = Math.abs(Math.sin(x * 0.055 + 0.5) * Math.cos(z * 0.05 - 0.3)) * 16;
    const fjordCut = z > 18 ? Math.max(0.12, 1 - Math.exp(-Math.pow((x + 8) / 24, 2)) * 0.88) : 1.0;
    return Math.pow(k, 1.55) * (15 + ridge) * peaks * fjordCut;
  }

  // ==================== 1. SCULPTED INFINITE ALPINE VALLEY + RINGED MOUNTAIN FJORD (ZERO FLOATING DISC!) ====================
  const terrainGeo = new THREE.PlaneGeometry(250, 250, 100, 100);
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    tPos.setY(i, terrainH(tPos.getX(i), tPos.getZ(i)));
  }
  terrainGeo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({ map: snowTex, roughness: 0.88, metalness: 0.02 })
  );
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Silky Alpine Fjord Water (luminous aurora & golden village reflections!)
  const fjordUniforms = { uTime: { value: 0 }, uCol: { value: new THREE.Color(0x164266) }, uHi: { value: new THREE.Color(0x4fc3d9) } };
  const fjordMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 110),
    new THREE.ShaderMaterial({
      transparent: true, uniforms: fjordUniforms,
      vertexShader: 'varying vec3 vWP; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: `uniform float uTime; uniform vec3 uCol, uHi; varying vec3 vWP;
        void main(){
          float w = sin(vWP.x * 0.48 + uTime * 1.0) * cos(vWP.z * 0.42 - uTime * 0.8) * 0.5
                  + sin((vWP.x - vWP.z) * 1.05 + uTime * 1.4) * 0.28;
          float gl = pow(clamp(0.5 + 0.5 * w, 0.0, 1.0), 4.0) * 0.55;
          float shore = exp(-max(0.0, vWP.z - 22.0) * 0.07);
          vec3 col = mix(uCol, uHi, 0.34 + 0.28 * w) + vec3(1.0, 0.84, 0.55) * gl * (0.45 + 0.55 * shore);
          gl_FragColor = vec4(col, 0.92);
        }`
    })
  );
  fjordMesh.rotation.x = -Math.PI / 2;
  fjordMesh.position.set(0, -0.58, 42);
  group.add(fjordMesh);

  // ==================== 2. CENTRAL COBBLESTONE SQUARE, AVENUE & ICE SKATING POND ====================
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(9.6, 56),
    new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.62, metalness: 0.1 })
  );
  plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.04, -2); plaza.receiveShadow = true;
  group.add(plaza);

  // Clean Stone Boulevard Ring strictly at radius 11.4..13.8 — 100% CLEAR of every single chalet & OLED podium!
  const roadTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#9aa8bc'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#3b4557'; g.fillRect(18, 0, 220, 256);
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 2;
    for (let y = 0; y < 256; y += 32) { g.beginPath(); g.moveTo(18, y); g.lineTo(238, y); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  })();
  const roadCurve = new THREE.CatmullRomCurve3([
    [-12.2, -2], [-9.2, -12.0], [0, -14.2], [9.5, -12.2], [12.4, -2.0], [9.4, 8.2], [0, 10.6], [-9.2, 8.2]
  ].map(([x, z]) => new THREE.Vector3(x, 0.05, z)), true, 'catmullrom', 0.48);
  group.add(buildRibbon(roadCurve, 2.3, 128, 0.055, new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.66 })));

  // Frozen Alpine Ice-Skating Rink on the South-West Snow Meadow (plenty of clear snow around it!)
  const rinkCenter = new THREE.Vector3(-14.5, 0.06, 13.5);
  const iceDisc = new THREE.Mesh(
    new THREE.CircleGeometry(4.4, 36),
    new THREE.MeshStandardMaterial({ color: 0xaadcf7, roughness: 0.14, metalness: 0.25 })
  );
  iceDisc.rotation.x = -Math.PI / 2; iceDisc.position.copy(rinkCenter); iceDisc.receiveShadow = true;
  const iceRim = new THREE.Mesh(
    new THREE.TorusGeometry(4.48, 0.16, 8, 40),
    new THREE.MeshStandardMaterial({ color: 0x5c3e2a, roughness: 0.78 })
  );
  iceRim.rotation.x = Math.PI / 2; iceRim.position.set(rinkCenter.x, 0.14, rinkCenter.z);
  group.add(iceDisc, iceRim);

  // Two cute stylized skaters gliding in figure-8s on the skating pond!
  const skaters = [];
  [0xd63b4e, 0x2a78b8].forEach((coatCol, idx) => {
    const sk = new THREE.Group();
    const coat = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 10), new THREE.MeshStandardMaterial({ color: coatCol, roughness: 0.65 }));
    coat.position.y = 0.62; coat.castShadow = true; sk.add(coat);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 10), new THREE.MeshStandardMaterial({ color: 0xf4d3b8, roughness: 0.7 }));
    head.position.y = 1.24; sk.add(head);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.34, 8), new THREE.MeshStandardMaterial({ color: 0xf5f5f5 }));
    hat.position.y = 1.48; sk.add(hat);
    group.add(sk);
    skaters.push({ mesh: sk, phase: idx * Math.PI });
  });

  // ==================== 3. CONNECTED ALPINE TRAMWAY LOOP + MULTI-ARCH STONE FJORD VIADUCT ====================
  const tramCurve = new THREE.CatmullRomCurve3([
    [-28.5, -11], [-28.5,  7], [-24.0, 21.5], [-9.5, 27.5], [10.5, 27.0],
    [ 25.5,  17.5], [ 29.0,  0], [ 26.0, -18.0], [11.0, -27.5], [-10.5, -27.2], [-24.0, -21.5]
  ].map(([x, z]) => new THREE.Vector3(x, 0.10, z)), true, 'catmullrom', 0.46);

  {
    const ballastM = new THREE.MeshStandardMaterial({ color: 0x454f5e, roughness: 0.9 });
    group.add(buildRibbon(tramCurve, 2.2, 160, 0.06, ballastM));
    const N = 210, up = new THREE.Vector3(0, 1, 0), sV = new THREE.Vector3(), tV = new THREE.Vector3();
    const qR = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1), m = new THREE.Matrix4();
    const tieInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.78, 0.10, 0.28), new THREE.MeshStandardMaterial({ color: 0x4b3322, roughness: 0.85 }), N);
    const rL = [], rR = [];
    const stoneM = new THREE.MeshStandardMaterial({ color: 0x6f7b8e, roughness: 0.8 });
    for (let i = 0; i < N; i++) {
      const u = i / N, p = tramCurve.getPointAt(u);
      tramCurve.getTangentAt(u, tV).normalize(); sV.crossVectors(up, tV).normalize();
      qR.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tV);
      m.compose(new THREE.Vector3(p.x, 0.10, p.z), qR, s1); tieInst.setMatrixAt(i, m);
      rL.push(new THREE.Vector3(p.x + sV.x * 0.54, 0.18, p.z + sV.z * 0.54));
      rR.push(new THREE.Vector3(p.x - sV.x * 0.54, 0.18, p.z - sV.z * 0.54));
      const bayDist = Math.hypot((p.x + 8) * 0.72, (p.z - 38) * 1.0);
      if (bayDist < 21.5) {
        const deck = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.34, 1.25), stoneM);
        deck.position.set(p.x, -0.05, p.z); deck.quaternion.copy(qR); deck.receiveShadow = true; group.add(deck);
        if (i % 6 === 0) {
          const pier = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.8, 0.85), stoneM);
          pier.position.set(p.x, -1.5, p.z); pier.quaternion.copy(qR); group.add(pier);
        }
      }
    }
    tieInst.instanceMatrix.needsUpdate = true; group.add(tieInst);
    const railM = new THREE.MeshStandardMaterial({ color: 0xd0dce8, metalness: 0.88, roughness: 0.22 });
    group.add(
      new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rL, true), 200, 0.06, 6, true), railM),
      new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rR, true), 200, 0.06, 6, true), railM)
    );
  }

  // Sleek Emerald & Brass European Mountain Tram (2 articulated cars)
  function buildAlpineTram(isLead) {
    const g = new THREE.Group();
    const emr = new THREE.MeshStandardMaterial({ color: 0x1d5b49, roughness: 0.38, metalness: 0.28 });
    const crm = new THREE.MeshStandardMaterial({ color: 0xf4ead6, roughness: 0.45 });
    const brs = new THREE.MeshStandardMaterial({ color: 0xe6be68, metalness: 0.86, roughness: 0.22 });
    const win = new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffc862, emissiveIntensity: 1.5 });
    const low = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.92, 4.9), emr); low.position.y = 0.70; low.castShadow = true; g.add(low);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.80, 0.11, 4.96), brs); trim.position.y = 1.18; g.add(trim);
    const up = new THREE.Mesh(new THREE.BoxGeometry(1.70, 1.02, 4.78), crm); up.position.y = 1.70; up.castShadow = true; g.add(up);
    for (const wz of [-1.5, -0.5, 0.5, 1.5]) {
      const wm = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.58, 0.72), win); wm.position.set(0, 1.72, wz); g.add(wm);
    }
    const rf = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.26, 4.7), new THREE.MeshStandardMaterial({ color: 0x263447, roughness: 0.5 })); rf.position.y = 2.32; g.add(rf);
    if (isLead) {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), win); hl.position.set(0, 0.86, 2.48); g.add(hl);
      g.add(createHaloSprite(0xffd880, 1.5, 0.48));
      const tl = new THREE.PointLight(0xffcf75, 12, 14, 1.6); tl.position.set(0, 1.5, 2.5); g.add(tl);
    }
    group.add(g); return g;
  }
  const tram1 = buildAlpineTram(true), tram2 = buildAlpineTram(false);
  let tramU = 0.22;

  // ==================== 4. 7 BESPOKE HALF-TIMBERED NORDIC CHALETS & CHURCH (100% OUTSIDE ROAD & RAIL!) ====================
  const winGlowMat = new THREE.MeshStandardMaterial({ color: 0xfff0b8, emissive: 0xffc65c, emissiveIntensity: 1.5, roughness: 0.25 });
  const frameWoodM = new THREE.MeshStandardMaterial({ color: 0x462f20, roughness: 0.8 });
  const snowRoofM  = new THREE.MeshStandardMaterial({ color: 0xf0f6ff, roughness: 0.72 });
  const stoneBaseM = new THREE.MeshStandardMaterial({ color: 0x5c6678, roughness: 0.86 });

  function buildNordicChalet({ x, z, rotY, w, d, h, wallTex, roofTex, dormer = true, steeple = false }) {
    const cg = new THREE.Group();
    cg.position.set(x, 0, z); cg.rotation.y = rotY;
    // Stone foundation plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.9, d + 0.4), stoneBaseM);
    plinth.position.y = 0.45; plinth.castShadow = true; plinth.receiveShadow = true; cg.add(plinth);
    // Main half-timber wall volume
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.78 }));
    body.position.y = 0.9 + h / 2; body.castShadow = true; body.receiveShadow = true; cg.add(body);
    // Crisp pitched triangular prism roof with overhanging eaves + snow cap!
    const roofH = Math.max(2.6, d * 0.56);
    const rShape = new THREE.Shape();
    rShape.moveTo(-d * 0.62, 0); rShape.lineTo(d * 0.62, 0); rShape.lineTo(0, roofH); rShape.closePath();
    const rGeo = new THREE.ExtrudeGeometry(rShape, { depth: w + 1.1, bevelEnabled: false });
    rGeo.rotateY(Math.PI / 2); rGeo.translate(-(w + 1.1) / 2, 0.9 + h - 0.1, 0);
    const roof = new THREE.Mesh(rGeo, new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.68 }));
    roof.castShadow = true; roof.receiveShadow = true; cg.add(roof);
    // Pillowy snow cap sitting right on top of the pitched roof slopes
    const sShape = new THREE.Shape();
    sShape.moveTo(-d * 0.58, 0.16); sShape.lineTo(0, roofH + 0.24); sShape.lineTo(d * 0.58, 0.16);
    sShape.lineTo(d * 0.52, 0.04); sShape.lineTo(0, roofH + 0.02); sShape.lineTo(-d * 0.52, 0.04); sShape.closePath();
    const sGeo = new THREE.ExtrudeGeometry(sShape, { depth: w + 0.9, bevelEnabled: false });
    sGeo.rotateY(Math.PI / 2); sGeo.translate(-(w + 0.9) / 2, 0.9 + h - 0.05, 0);
    const snowCap = new THREE.Mesh(sGeo, snowRoofM); snowCap.receiveShadow = true; cg.add(snowCap);

    // Warm lit mullioned windows on front & back facades
    const cols = Math.max(2, Math.floor(w / 2.2));
    const rows = h >= 4.2 ? 2 : 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = lerp(-w * 0.34, w * 0.34, cols === 1 ? 0.5 : c / (cols - 1));
        const wy = 1.9 + r * 2.05;
        for (const side of [1, -1]) {
          const wf = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.15, 0.16), frameWoodM);
          wf.position.set(wx, wy, side * (d / 2 + 0.03)); cg.add(wf);
          const wg = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.95, 0.19), winGlowMat);
          wg.position.set(wx, wy, side * (d / 2 + 0.04)); cg.add(wg);
        }
      }
    }
    // Front wooden doorway + warm porch lamp
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.9, 0.22), frameWoodM);
    door.position.set(0, 1.55, d / 2 + 0.06); cg.add(door);

    // Dormer window in roof
    if (dormer) {
      const dm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.3, 1.6), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.8 }));
      dm.position.set(0, 0.9 + h + roofH * 0.42, d * 0.25); dm.castShadow = true; cg.add(dm);
      const dw = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.72, 0.15), winGlowMat);
      dw.position.set(0, 0.9 + h + roofH * 0.42, d * 0.25 + 0.78); cg.add(dw);
    }
    // Stone chimney + smoke
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.6, 0.85), stoneBaseM);
    ch.position.set(w * 0.32, 0.9 + h + roofH * 0.68, -d * 0.14); ch.castShadow = true; cg.add(ch);
    const chWorld = new THREE.Vector3(w * 0.32, 0.9 + h + roofH * 0.68 + 1.4, -d * 0.14).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(new THREE.Vector3(x, 0, z));
    smokePuffs.push(chWorld);

    // Optional Nordic Alpine Church Needle Steeple!
    if (steeple) {
      const tw = new THREE.Mesh(new THREE.BoxGeometry(2.8, 7.8, 2.8), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.8 }));
      tw.position.set(-w * 0.36, 4.8, 0); tw.castShadow = true; cg.add(tw);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.15, 7.6, 4), new THREE.MeshStandardMaterial({ map: roofSlate, roughness: 0.55 }));
      spire.rotation.y = Math.PI / 4; spire.position.set(-w * 0.36, 12.4, 0); spire.castShadow = true; cg.add(spire);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.5, 0.16), new THREE.MeshStandardMaterial({ color: 0xf2cb72, metalness: 0.9, roughness: 0.2 }));
      crossV.position.set(-w * 0.36, 16.8, 0); cg.add(crossV);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 0.16), crossV.material);
      crossH.position.set(-w * 0.36, 17.05, 0); cg.add(crossH);
    }
    group.add(cg);
  }

  // Strictly Verified Non-Colliding Building Lots (ALL outside road radius 13.8 and inside tram radius 26.5 — ZERO overlap!)
  buildNordicChalet({ x: -17.8, z: -15.2, rotY:  0.74, w: 7.4, d: 4.8, h: 4.5, wallTex: timberCream, roofTex: roofSlate, dormer: false, steeple: true });
  buildNordicChalet({ x:  19.8, z: -13.5, rotY: -0.92, w: 7.6, d: 5.0, h: 5.0, wallTex: timberOchre, roofTex: roofCrimson, dormer: true });
  buildNordicChalet({ x: -21.2, z:  -2.2, rotY:  1.48, w: 6.4, d: 4.4, h: 3.6, wallTex: timberSage,  roofTex: roofCrimson, dormer: true });
  buildNordicChalet({ x:  21.4, z:   3.2, rotY: -1.62, w: 6.8, d: 4.6, h: 4.4, wallTex: timberCream, roofTex: roofSlate, dormer: true });
  buildNordicChalet({ x:  15.6, z:  16.2, rotY: -2.42, w: 6.2, d: 4.2, h: 3.5, wallTex: timberOchre, roofTex: roofCrimson, dormer: false });
  buildNordicChalet({ x:  -2.2, z: -21.5, rotY:  0.10, w: 6.8, d: 4.4, h: 3.8, wallTex: timberCream, roofTex: roofSlate, dormer: true });
  buildNordicChalet({ x:  -3.6, z:  17.8, rotY:  3.06, w: 5.8, d: 4.0, h: 3.4, wallTex: timberSage,  roofTex: roofCrimson, dormer: false });

  // ==================== 5. SNOWY NORDIC SPRUCE FOREST (EXACT TERRAIN HEIGHT — ZERO BURIED TREES!) ====================
  const roadPts = roadCurve.getSpacedPoints(80), tramPts = tramCurve.getSpacedPoints(120);
  const pineM1 = new THREE.MeshStandardMaterial({ color: 0x1a4d38, roughness: 0.78 });
  const pineM2 = new THREE.MeshStandardMaterial({ color: 0x245e45, roughness: 0.74 });
  const trunkM = new THREE.MeshStandardMaterial({ color: 0x4a3121, roughness: 0.88 });
  function addSpruce(tx, tz, sc) {
    const gy = terrainH(tx, tz);
    if (gy < -0.1) return;
    const tg = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * sc, 0.28 * sc, 1.8 * sc, 7), trunkM);
    tr.position.y = 0.9 * sc; tr.castShadow = true; tg.add(tr);
    for (let k = 0; k < 4; k++) {
      const f = k / 3;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(lerp(1.75, 0.55, f) * sc, lerp(2.2, 1.35, f) * sc, 8), k % 2 ? pineM1 : pineM2);
      cone.position.y = (1.6 + k * 1.15) * sc; cone.castShadow = true; cone.receiveShadow = true; tg.add(cone);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(lerp(1.45, 0.44, f) * sc, lerp(0.8, 0.55, f) * sc, 8), snowRoofM);
      cap.position.y = (2.15 + k * 1.15) * sc; tg.add(cap);
    }
    tg.position.set(tx, gy - 0.12, tz); group.add(tg);
  }
  for (let i = 0; i < 105; i++) {
    const a = rng() * Math.PI * 2, r = 32 + rng() * 34;
    const tx = Math.cos(a) * r, tz = Math.sin(a) * r;
    if (Math.hypot((tx + 8) * 0.72, (tz - 38) * 1.0) < 22.5) continue;
    let clear = true;
    for (const p of tramPts) if (Math.hypot(p.x - tx, p.z - tz) < 3.6) { clear = false; break; }
    if (!clear) continue;
    addSpruce(tx, tz, 0.88 + rng() * 0.85);
  }

  // ==================== 6. HERO #1: TOWERING SCULPTED HERO CHRISTMAS TREE (15 FACETED CRYSTAL LEDs!) ====================
  const treeG = new THREE.Group();
  treeG.position.set(0, 0.05, -2);
  const brassM = new THREE.MeshStandardMaterial({ color: 0xe6be68, metalness: 0.86, roughness: 0.22 });
  {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.7, 0.85, 32), stoneBaseM); base.position.y = 0.42; base.castShadow = true; base.receiveShadow = true; treeG.add(base);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(4.25, 0.16, 10, 36), brassM); rim.rotation.x = Math.PI / 2; rim.position.y = 0.88; treeG.add(rim);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.82, 4.5, 10), trunkM); trunk.position.y = 2.6; trunk.castShadow = true; treeG.add(trunk);

    for (let t = 0; t < 10; t++) {
      const f = t / 9, y = 2.4 + f * 13.6, rad = lerp(4.75, 0.58, Math.pow(f, 0.85));
      const tier = new THREE.Mesh(new THREE.ConeGeometry(rad, lerp(2.6, 1.2, f), 12), t % 2 ? pineM1 : pineM2);
      tier.position.y = y + 0.35; tier.castShadow = true; tier.receiveShadow = true; treeG.add(tier);
      const nf = Math.max(6, Math.round(lerp(12, 5, f)));
      for (let k = 0; k < nf; k++) {
        const a = (k / nf) * Math.PI * 2 + t * 0.52;
        const sn = new THREE.Mesh(new THREE.SphereGeometry(lerp(0.40, 0.13, f), 7, 5), snowRoofM);
        sn.scale.set(1.3, 0.45, 1.1);
        sn.position.set(Math.cos(a) * rad * 0.84, y - 0.18, Math.sin(a) * rad * 0.84);
        treeG.add(sn);
      }
    }
    // 15 Faceted Crystal Hardware LEDs (1+2+3+4+5 Tiers)
    const ledTiers = [[1, 16.2, 0.72], [2, 13.4, 1.55], [3, 10.4, 2.55], [4, 7.2, 3.60], [5, 4.0, 4.55]];
    let idx = 0;
    const gemGeo = new THREE.OctahedronGeometry(0.38, 1);
    ledTiers.forEach(([cnt, ly, lr]) => {
      for (let k = 0; k < cnt; k++) {
        const ang = cnt === 1 ? 0 : (-Math.PI * 0.40 + (k / (cnt - 1)) * Math.PI * 0.80);
        const orb = new THREE.Mesh(gemGeo, new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffd166, emissiveIntensity: 1.55, roughness: 0.18, metalness: 0.2 }));
        orb.position.set(Math.sin(ang) * lr, ly, Math.cos(ang) * lr);
        orb.userData = { kind: 'treeLed', ledIndex: idx };
        treeG.add(orb); clickables.push(orb); ledMeshes.push(orb);
        const hl = createHaloSprite(0xffd166, 1.9, 0.45); hl.position.copy(orb.position); treeG.add(hl); ledHalos.push(hl);
        idx++;
      }
    });
    // Gifts around base
    const gCols = [0xc93042, 0x2a6d9c, 0xdba73b, 0x267d52];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, r = 2.6 + (i % 2) * 0.65;
      const bx = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 0.85), new THREE.MeshStandardMaterial({ color: gCols[i % gCols.length], roughness: 0.48 }));
      bx.position.set(Math.cos(a) * r, 1.22, Math.sin(a) * r); bx.rotation.y = a; bx.castShadow = true; treeG.add(bx);
    }
  }
  const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), new THREE.MeshStandardMaterial({ color: 0xffe885, emissive: 0xffd455, emissiveIntensity: 1.85, roughness: 0.18 }));
  starCore.position.y = 17.8; starCore.userData = { kind: 'treeStar' };
  treeG.add(starCore);
  const starHalo = createHaloSprite(0xffe07d, 4.6, 0.56); starHalo.position.y = 17.8; treeG.add(starHalo);
  clickables.push(starCore);
  const treeLight = new THREE.PointLight(0xffcb6e, 26, 36, 1.5); treeLight.position.y = 9.0; treeG.add(treeLight);
  group.add(treeG);

  // ==================== 7. HERO #2: LUXURY NORDIC STONE-GALLERY CURVED OLED PAVILION (100% CLEAR OF RING ROAD!) ====================
  const oledPav = new THREE.Group();
  oledPav.position.set(12.8, 0.04, -14.8);
  oledPav.rotation.y = -0.34;
  {
    const backM = new THREE.MeshStandardMaterial({ color: 0x111722, roughness: 0.36, metalness: 0.72, side: THREE.BackSide });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(8.8, 2.5, 3.0), new THREE.MeshStandardMaterial({ map: timberCream, roughness: 0.74 }));
    plinth.position.y = 1.25; plinth.castShadow = true; plinth.receiveShadow = true; oledPav.add(plinth);
    const stoneTrim = new THREE.Mesh(new THREE.BoxGeometry(9.1, 0.55, 3.3), stoneBaseM); stoneTrim.position.y = 0.28; oledPav.add(stoneTrim);
    // Warm glowing arched gallery shop windows beneath the OLED screen!
    for (const wx of [-2.4, 0, 2.4]) {
      const wn = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, 0.16), winGlowMat); wn.position.set(wx, 1.25, 1.52); oledPav.add(wn);
    }
    const scr = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 4.2, 32, 1, true, -0.50, 1.00), engine.oled.mat);
    scr.position.set(0, 4.9, -6.9); scr.userData = { kind: 'oledScreen' }; oledPav.add(scr); clickables.push(scr);
    const scrBack = new THREE.Mesh(new THREE.CylinderGeometry(8.44, 8.44, 4.28, 32, 1, true, -0.51, 1.02), backM);
    scrBack.position.set(0, 4.9, -6.9); oledPav.add(scrBack);
    const bTop = new THREE.Mesh(new THREE.TorusGeometry(8.54, 0.13, 8, 32, 1.00), brassM);
    bTop.rotation.x = Math.PI / 2; bTop.rotation.z = Math.PI / 2 - 0.50; bTop.position.set(0, 7.02, -6.9);
    const bBot = bTop.clone(); bBot.position.y = 2.78;
    oledPav.add(bTop, bBot);
  }
  const oledBounceLight = new THREE.PointLight(0x5ef2d6, 16, 20, 1.5); oledBounceLight.position.set(0, 4.8, 2.8); oledPav.add(oledBounceLight);
  group.add(oledPav);

  // ==================== 8. 8 CLASSIC WROUGHT-IRON MAGIC STREETLAMPS (4 DISTINCT EFFECTS!) ====================
  const ironM = new THREE.MeshStandardMaterial({ color: 0x1f2633, roughness: 0.48, metalness: 0.75 });
  const lampSpecs = [
    [-7.5,  5.5, 0, 0xffbd52], [ 7.8,  5.2, 1, 0x52e5ff], [-8.4, -7.8, 2, 0xff78c8], [ 3.2, -10.8, 3, 0xb666ff],
    [-14.5, 3.8, 1, 0x52e5ff], [14.6,  1.2, 2, 0xff78c8], [-4.8, 10.4, 0, 0xffbd52], [11.2,  9.5, 3, 0xb666ff],
  ];
  lampSpecs.forEach(([lx, lz, type, col], idx) => {
    const lg = new THREE.Group(); lg.position.set(lx, 0.04, lz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.65, 8), ironM); base.position.y = 0.32; lg.add(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.2, 8), ironM); pole.position.y = 2.0; pole.castShadow = true; lg.add(pole);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.28, 6), ironM); cap.position.y = 4.02; lg.add(cap);
    const orb = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.44, 6), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.65, roughness: 0.2 }));
    orb.position.y = 3.72; orb.userData = { kind: 'lamp', lampIdx: idx }; lg.add(orb);
    const halo = createHaloSprite(col, 1.85, 0.46); halo.position.y = 3.72; lg.add(halo);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 4.4, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 2.2; hit.userData = { kind: 'lamp', lampIdx: idx }; lg.add(hit);
    const pl = new THREE.PointLight(col, 10, 14, 1.6); pl.position.y = 3.6; lg.add(pl);
    group.add(lg); clickables.push(hit, orb);
    lamps.push({ x: lx, y: 0.04, z: lz, type, col, orb, halo, pl, boost: 0, baseInt: 10, baseHalo: 1.85 });
  });

  // Chimney smoke puffs
  const smokeMeshes = [];
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0xe6effa, transparent: true, opacity: 0.45, roughness: 1 });
  const smokeGeo = new THREE.SphereGeometry(0.45, 7, 7);
  smokePuffs.forEach(sp => {
    for (let k = 0; k < 3; k++) {
      const m = new THREE.Mesh(smokeGeo, smokeMat);
      m.userData = { ox: sp.x, oy: sp.y, oz: sp.z, phase: k * 0.33 };
      group.add(m); smokeMeshes.push(m);
    }
  });

  const tmpP = new THREE.Vector3(), tmpT = new THREE.Vector3(), tmpP2 = new THREE.Vector3(), tmpT2 = new THREE.Vector3();

  return {
    group, clickables, lamps, ledMeshes, ledHalos, oledBounceLight,
    defaultEffect: 1, // Blue-Hour Aurora Night with crisp visible sky & aurora!
    fogScale: 0.45,
    shadowBounds: 48,
    minDist: 10, maxDist: 88,
    views: [
      { name: '全镇俯瞰', theta: 0.28, phi: 0.22, dist: 62, tx: 0, ty: 7.2, tz: -2 },
      { name: '主树特写', theta: 0.14, phi: 0.15, dist: 33, tx: 0, ty: 9.2, tz: -2 },
      { name: '广场巨幕', theta: -0.32, phi: 0.12, dist: 16.0, tx: 12.8, ty: 4.9, tz: -14.8 },
      { name: '冰湖与教堂', theta: -0.62, phi: 0.22, dist: 42, tx: -10, ty: 5.5, tz: 2 },
      { name: '追高山电车', theta: 0.5, phi: 0.24, dist: 15, tx: 0, ty: 2.2, tz: 0, chaseFn: () => {
        tramCurve.getPointAt(tramU, tmpP); tramCurve.getTangentAt(tramU, tmpT);
        return { x: tmpP.x, y: tmpP.y + 1.8, z: tmpP.z, theta: Math.atan2(-tmpT.x, -tmpT.z) + 0.45 };
      }},
    ],
    customAction: {
      label: () => engine.state.effect === 0 ? '🌌 切换极光蓝夜' : '☀️ 切换晴雪冬昼',
      isActive: () => engine.state.effect === 0,
      onClick: () => engine.setEffect(engine.state.effect === 0 ? 1 : 0),
    },
    update(dt, t, ef) {
      fjordUniforms.uTime.value = t;
      fjordUniforms.uCol.value.set(ef.day ? 0x1c6a9c : 0x0c2744);
      fjordUniforms.uHi.value.set(ef.day ? 0x73c4eb : 0x2b6294);
      starCore.rotation.y = t * 0.85;

      tramU = (tramU + dt * (engine.state.playing ? 0.032 : 0.022)) % 1;
      tramCurve.getPointAt(tramU, tmpP); tramCurve.getTangentAt(tramU, tmpT).normalize();
      tram1.position.set(tmpP.x, 0.18, tmpP.z); tram1.lookAt(tmpP.x + tmpT.x, 0.18, tmpP.z + tmpT.z);
      const u2 = (tramU - 0.032 + 1) % 1;
      tramCurve.getPointAt(u2, tmpP2); tramCurve.getTangentAt(u2, tmpT2).normalize();
      tram2.position.set(tmpP2.x, 0.18, tmpP2.z); tram2.lookAt(tmpP2.x + tmpT2.x, 0.18, tmpP2.z + tmpT2.z);

      // Figure-8 ice skaters!
      skaters.forEach(s => {
        const a = t * 0.85 + s.phase;
        const sx = rinkCenter.x + Math.sin(a) * 2.5;
        const sz = rinkCenter.z + Math.sin(a * 2) * 1.3;
        const nx = rinkCenter.x + Math.sin(a + 0.05) * 2.5;
        const nz = rinkCenter.z + Math.sin((a + 0.05) * 2) * 1.3;
        s.mesh.position.set(sx, 0.08, sz); s.mesh.lookAt(nx, 0.08, nz);
      });

      smokeMeshes.forEach(s => {
        const p = (t * 0.24 + s.userData.phase) % 1;
        s.position.set(s.userData.ox + Math.sin(p * 3.5) * 0.7, s.userData.oy + p * 4.5, s.userData.oz + p * 0.5);
        s.scale.setScalar(0.55 + p * 1.35);
      });
    },
  };
}
