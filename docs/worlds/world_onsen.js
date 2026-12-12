import * as THREE from 'three';
import { makeRng, createHaloSprite, lerp, clamp } from '../core/engine.js';

function makeShojiTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#ffd480'); gr.addColorStop(0.55, '#ffbe55'); gr.addColorStop(1, '#e89838');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#331f14'; g.lineWidth = 8;
  for (let x = 0; x <= 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  for (let y = 0; y <= 256; y += 42) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  g.lineWidth = 14; g.strokeRect(7, 7, 242, 242);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function makeKoushiWallTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#38251a'; g.fillRect(0, 0, 256, 256);
  // Warm plaster upper panel + vertical cedar slats
  g.fillStyle = '#e8dfd0'; g.fillRect(14, 14, 228, 100);
  g.fillStyle = '#4a3122';
  for (let x = 0; x < 256; x += 12) g.fillRect(x, 120, 6, 136);
  g.fillStyle = '#291a12'; g.fillRect(0, 114, 256, 10); g.fillRect(0, 0, 256, 12); g.fillRect(0, 244, 256, 12);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function makeKawaraTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#232b38'; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    g.fillStyle = x % 32 === 0 ? '#2e3848' : '#1b222e';
    g.fillRect(x, 0, 12, 256);
  }
  g.strokeStyle = '#141922'; g.lineWidth = 3;
  for (let y = 0; y < 256; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return t;
}

function makeSnowGroundTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d'); const rng = makeRng(314);
  g.fillStyle = '#cfdced'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2000; i++) {
    g.fillStyle = rng() > 0.45 ? 'rgba(255,255,255,0.28)' : 'rgba(130,158,195,0.18)';
    g.beginPath(); g.arc(rng() * 512, rng() * 512, 3 + rng() * 16, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 12); return t;
}

export function createOnsenWorld(engine) {
  const group = new THREE.Group();
  const rng = makeRng(7777);
  const clickables = [];
  const lamps = [];
  const ledMeshes = [];
  const ledHalos = [];

  const shojiTex = makeShojiTexture();
  const wallTex = makeKoushiWallTexture();
  const kawaraTex = makeKawaraTexture();
  const snowTex = makeSnowGroundTex();

  const cedarM = new THREE.MeshStandardMaterial({ color: 0x3b2518, roughness: 0.78 });
  const vermilionM = new THREE.MeshStandardMaterial({ color: 0xc42d26, roughness: 0.42 });
  const roofM = new THREE.MeshStandardMaterial({ map: kawaraTex, roughness: 0.62 });
  const snowM = new THREE.MeshStandardMaterial({ color: 0xedf5ff, roughness: 0.78 });
  const stoneM = new THREE.MeshStandardMaterial({ color: 0x525d6e, roughness: 0.86 });
  const shojiM = new THREE.MeshStandardMaterial({ map: shojiTex, emissiveMap: shojiTex, emissive: new THREE.Color(0xffbe55), emissiveIntensity: 1.25, roughness: 0.4 });
  const wallM = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.8 });
  const goldM = new THREE.MeshStandardMaterial({ color: 0xe6be68, metalness: 0.86, roughness: 0.22 });

  function canalZAt(x) { return 2.5 + Math.sin(x * 0.055) * 1.4; }
  function terrainH(x, z) {
    const cd = Math.abs(z - canalZAt(x));
    if (cd < 3.4) return cd < 2.5 ? -2.0 : lerp(-2.0, 0.0, (cd - 2.5) / 0.9);
    const r = Math.hypot(x * 0.90, z * 0.96);
    if (r < 34) return 0.0; // Wide level snow valley floor — tram loop 100% unburied!
    const k = clamp((r - 34) / 62, 0, 1);
    const ang = Math.atan2(z, x);
    const peaks = 0.40 + 0.60 * Math.pow(Math.abs(Math.sin(ang * 3.0 + 0.7)), 1.4);
    const mt = Math.abs(Math.sin(x * 0.055 + 1.1) * Math.cos(z * 0.05)) * 16;
    return Math.pow(k, 1.55) * (14 + mt) * peaks;
  }

  // ==================== 1. SCULPTED JAPANESE MOUNTAIN VALLEY + CENTRAL HOT-SPRING CANAL ====================
  const tGeo = new THREE.PlaneGeometry(250, 250, 100, 100);
  tGeo.rotateX(-Math.PI / 2);
  const pos = tGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, terrainH(pos.getX(i), pos.getZ(i)));
  }
  tGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ map: snowTex, roughness: 0.86 }));
  terrain.receiveShadow = true; group.add(terrain);

  // Stone Embankment Walls & Snow-Dusted Flagstone Canal Promenades (both banks!) + South Footpath from Fumikiri to Bridge!
  for (let x = -30; x <= 30; x += 2) {
    const cz = canalZAt(x);
    for (const sd of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.0, 0.8), stoneM);
      wall.position.set(x, -0.95, cz + sd * 3.1); wall.receiveShadow = true; group.add(wall);
      const walk = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 3.2), stoneM);
      walk.position.set(x, 0.05, cz + sd * 5.0); walk.receiveShadow = true; group.add(walk);
    }
  }
  const approachPath = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 16.5), stoneM);
  approachPath.position.set(0, 0.05, 16.0); approachPath.receiveShadow = true; group.add(approachPath);

  // Steaming Lantern-Lit Canal Water
  const canalUniforms = { uTime: { value: 0 } };
  const canalWater = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 14),
    new THREE.ShaderMaterial({
      transparent: true, uniforms: canalUniforms,
      vertexShader: 'varying vec3 vWP; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: `uniform float uTime; varying vec3 vWP;
        void main(){
          float w = sin(vWP.x * 0.9 - uTime * 1.6) * cos(vWP.z * 1.4 + uTime * 1.1) * 0.5 + 0.5;
          float ref = exp(-abs(vWP.z - 2.5) * 0.4) * pow(w, 3.0) * 0.45;
          vec3 c = mix(vec3(0.05, 0.14, 0.24), vec3(0.14, 0.30, 0.46), w) + vec3(1.0, 0.72, 0.32) * ref;
          gl_FragColor = vec4(c, 0.90);
        }`
    })
  );
  canalWater.rotation.x = -Math.PI / 2; canalWater.position.set(0, -0.52, 2.5);
  group.add(canalWater);

  // Floating Glowing Paper River Lanterns (Toro Nagashi) + Hot-Spring Steam Wisps!
  const riverLanterns = [];
  const rlMat = new THREE.MeshStandardMaterial({ color: 0xffd57e, emissive: 0xffa838, emissiveIntensity: 1.7 });
  for (let i = 0; i < 10; i++) {
    const lg = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.55), cedarM); lg.add(base);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.38), rlMat); box.position.y = 0.26; lg.add(box);
    lg.add(createHaloSprite(0xffba52, 1.4, 0.48));
    group.add(lg);
    riverLanterns.push({ mesh: lg, x: -24 + i * 5.2, zOff: (rng() - 0.5) * 2.2, spd: 0.75 + rng() * 0.35 });
  }
  const steamWisps = [];
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xe6f2ff, transparent: true, opacity: 0.16, depthWrite: false });
  for (let i = 0; i < 18; i++) {
    const sm = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 8), steamMat);
    sm.userData = { x: -20 + i * 2.4, phase: rng() };
    group.add(sm); steamWisps.push(sm);
  }

  // ==================== 2. CRIMSON ARCHED TAIKO BRIDGE & VERMILION TORII GATE ====================
  // Crimson Drum Bridge spanning the canal at x = 0 WITH curved crimson handrails!
  const bridgeG = new THREE.Group();
  const railPtsL = [], railPtsR = [];
  for (let i = -5; i <= 5; i++) {
    const f = i / 5, y = 0.25 + (1 - f * f) * 1.45, bz = 2.5 + i * 0.84;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.26, 0.95), cedarM);
    plank.position.set(0, y, bz); plank.rotation.x = f * 0.32; plank.castShadow = true; plank.receiveShadow = true; bridgeG.add(plank);
    railPtsL.push(new THREE.Vector3(-1.82, y + 0.96, bz));
    railPtsR.push(new THREE.Vector3( 1.82, y + 0.96, bz));
    for (const sx of [-1.82, 1.82]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 0.18), vermilionM);
      post.position.set(sx, y + 0.52, bz); bridgeG.add(post);
      if (Math.abs(i) === 5 || i === 0) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8), goldM);
        cap.position.set(sx, y + 1.12, bz); bridgeG.add(cap);
      }
    }
  }
  bridgeG.add(
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPtsL), 24, 0.10, 6, false), vermilionM),
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPtsR), 24, 0.10, 6, false), vermilionM)
  );
  group.add(bridgeG);

  // Vermilion Torii Gate framing the Shrine Square on the North Bank (x=0, z=-3.2)
  const torii = new THREE.Group(); torii.position.set(0, 0.05, -3.2);
  for (const sx of [-2.4, 2.4]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 6.2, 10), vermilionM); col.position.set(sx, 3.1, 0); col.castShadow = true; torii.add(col);
    const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.7, 10), stoneM); ft.position.set(sx, 0.35, 0); torii.add(ft);
  }
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.38, 0.32), vermilionM); nuki.position.y = 4.9; torii.add(nuki);
  const kasagi = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.45, 0.62), vermilionM); kasagi.position.y = 6.15; kasagi.castShadow = true; torii.add(kasagi);
  const kCap = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.22, 0.74), new THREE.MeshStandardMaterial({ color: 0x1a1e28 })); kCap.position.y = 6.46; torii.add(kCap);
  const kSnow = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.18, 0.56), snowM); kSnow.position.y = 6.64; torii.add(kSnow);
  group.add(torii);

  // ==================== 3. AUTHENTIC MULTI-STORY GINZAN ONSEN WOODEN RYOKAN INNS (STRICT CLEAR LOTS!) ====================
  const chochinMat = new THREE.MeshStandardMaterial({ color: 0xff4838, emissive: 0xff3b22, emissiveIntensity: 1.5 });
  function buildRyokan({ x, z, rotY, w, d, floors = 2 }) {
    const rg = new THREE.Group(); rg.position.set(x, 0, z); rg.rotation.y = rotY;
    let curY = 0;
    for (let fl = 0; fl < floors; fl++) {
      const fh = fl === 0 ? 3.2 : 2.75;
      const fw = w - fl * 0.45, fd = d - fl * 0.35;
      const body = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, fd), wallM);
      body.position.y = curY + fh / 2; body.castShadow = true; body.receiveShadow = true; rg.add(body);
      // Glowing Japanese Shoji sliding screens on BOTH front AND back facades (no blank backs!)
      for (const sd of [1, -1]) {
        const shoji = new THREE.Mesh(new THREE.PlaneGeometry(fw * 0.78, fh * 0.62), shojiM);
        shoji.position.set(0, curY + fh * 0.48, sd * (fd / 2 + 0.04));
        if (sd === -1) shoji.rotation.y = Math.PI;
        rg.add(shoji);
        if (fl > 0) {
          const bal = new THREE.Mesh(new THREE.BoxGeometry(fw + 0.6, 0.16, 0.72), cedarM);
          bal.position.set(0, curY + 0.08, sd * (fd / 2 + 0.34)); rg.add(bal);
          const rail = new THREE.Mesh(new THREE.BoxGeometry(fw + 0.6, 0.10, 0.10), cedarM);
          rail.position.set(0, curY + 0.82, sd * (fd / 2 + 0.66)); rg.add(rail);
        }
      }
      // Tiered Kawara tile eaves + snow blanket!
      const eaveH = fl === floors - 1 ? 2.1 : 0.75;
      const eave = new THREE.Mesh(new THREE.ConeGeometry(Math.max(fw, fd) * 0.84, eaveH, 4), roofM);
      eave.rotation.y = Math.PI / 4;
      eave.scale.set(fw / Math.max(fw, fd) * 1.14, 1, fd / Math.max(fw, fd) * 1.14);
      eave.position.y = curY + fh + eaveH / 2 - 0.15; eave.castShadow = true; eave.receiveShadow = true; rg.add(eave);
      const sCap = eave.clone(); sCap.material = snowM; sCap.scale.multiplyScalar(0.94); sCap.position.y += 0.24; rg.add(sCap);

      // Glowing Crimson Chochin Paper Lanterns on BOTH sides under ground eave!
      if (fl === 0) {
        for (const sd of [1, -1]) for (const lx of [-fw * 0.36, fw * 0.36]) {
          const lan = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), chochinMat);
          lan.scale.set(0.85, 1.35, 0.85); lan.position.set(lx, curY + fh - 0.5, sd * (fd / 2 + 0.42)); rg.add(lan);
          const lh = createHaloSprite(0xff6b3d, 1.45, 0.40); lh.position.copy(lan.position); rg.add(lh);
        }
      }
      curY += fh + (fl === floors - 1 ? eaveH : 0.35);
    }
    const warmL = new THREE.PointLight(0xffb452, 12, 16, 1.6); warmL.position.set(0, 2.8, d / 2 + 1.8); rg.add(warmL);
    group.add(rg);
  }

  // Strictly spaced Ryokan inns flanking both sides of the canal & shrine square (ZERO road/canal overlap!)
  buildRyokan({ x: -13.5, z: -7.5, rotY:  0.08, w: 8.2, d: 5.4, floors: 3 }); // Grand North-West Onsen Ryokan
  buildRyokan({ x: -14.0, z: 12.8, rotY:  3.05, w: 7.4, d: 5.0, floors: 2 }); // South-West Tea House
  buildRyokan({ x:  14.2, z: 12.5, rotY: -3.02, w: 7.8, d: 5.2, floors: 2 }); // South-East Bathhouse
  buildRyokan({ x: -20.5, z: -16.5, rotY: 0.42, w: 6.4, d: 4.8, floors: 2 }); // Mountain Villa NW
  buildRyokan({ x:  19.5, z: -15.5, rotY:-0.45, w: 6.8, d: 4.8, floors: 2 }); // Mountain Villa NE

  // ==================== 4. HERO #1: TOWERING SACRED CHRISTMAS CEDAR (BIGGEST IN TOWN!) + 15 CLICKABLE LEDs ====================
  const treeG = new THREE.Group();
  treeG.position.set(0, 0.05, -13.5);
  const pine1 = new THREE.MeshStandardMaterial({ color: 0x113d2c, roughness: 0.78 });
  const pine2 = new THREE.MeshStandardMaterial({ color: 0x1a543d, roughness: 0.74 });
  {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.9, 0.9, 8), stoneM); plinth.position.y = 0.45; plinth.castShadow = true; plinth.receiveShadow = true; treeG.add(plinth);
    const rope = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.16, 8, 32), goldM); rope.rotation.x = Math.PI / 2; rope.position.y = 0.92; treeG.add(rope);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 4.8, 10), cedarM); tr.position.y = 2.8; tr.castShadow = true; treeG.add(tr);
    for (let t = 0; t < 10; t++) {
      const f = t / 9, y = 2.5 + f * 14.0, rad = lerp(4.9, 0.62, Math.pow(f, 0.86));
      const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, lerp(2.7, 1.25, f), 12), t % 2 ? pine1 : pine2);
      cone.position.y = y + 0.35; cone.castShadow = true; cone.receiveShadow = true; treeG.add(cone);
      const nf = Math.max(5, Math.round(lerp(12, 5, f)));
      for (let k = 0; k < nf; k++) {
        const a = (k / nf) * Math.PI * 2 + t * 0.55;
        const sn = new THREE.Mesh(new THREE.SphereGeometry(lerp(0.4, 0.14, f), 6, 5), snowM);
        sn.scale.set(1.25, 0.45, 1.1); sn.position.set(Math.cos(a) * rad * 0.85, y - 0.15, Math.sin(a) * rad * 0.85); treeG.add(sn);
      }
    }
    const ledTiers = [[1, 16.6, 0.72], [2, 13.7, 1.6], [3, 10.6, 2.6], [4, 7.4, 3.7], [5, 4.2, 4.65]];
    let idx = 0;
    const orbGeo = new THREE.SphereGeometry(0.38, 14, 14);
    ledTiers.forEach(([cnt, ly, lr]) => {
      for (let k = 0; k < cnt; k++) {
        const ang = cnt === 1 ? 0 : (-Math.PI * 0.40 + (k / (cnt - 1)) * Math.PI * 0.80);
        const orb = new THREE.Mesh(orbGeo, new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffd166, emissiveIntensity: 1.55, roughness: 0.2 }));
        orb.position.set(Math.sin(ang) * lr, ly, Math.cos(ang) * lr);
        orb.userData = { kind: 'treeLed', ledIndex: idx };
        treeG.add(orb); clickables.push(orb); ledMeshes.push(orb);
        const hl = createHaloSprite(0xffd166, 2.0, 0.46); hl.position.copy(orb.position); treeG.add(hl); ledHalos.push(hl);
        idx++;
      }
    });
  }
  const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), new THREE.MeshStandardMaterial({ color: 0xffe888, emissive: 0xffd455, emissiveIntensity: 1.85 }));
  starCore.position.y = 18.2; starCore.userData = { kind: 'treeStar' };
  treeG.add(starCore);
  const starHalo = createHaloSprite(0xffe07d, 4.8, 0.56); starHalo.position.set(0, 18.2, 0); treeG.add(starHalo);
  clickables.push(starCore);
  const treeLight = new THREE.PointLight(0xffcb6e, 28, 36, 1.5); treeLight.position.set(0, 9.5, 0); treeG.add(treeLight);
  group.add(treeG);

  // ==================== 5. HERO #2: GINZA-STYLE CURVED GOLD-TRIMMED OLED MEDIA PAVILION ====================
  const oledG = new THREE.Group();
  oledG.position.set(13.2, 0.04, -7.2);
  oledG.rotation.y = -0.26;
  {
    const base = new THREE.Mesh(new THREE.BoxGeometry(8.6, 2.6, 3.6), wallM); base.position.y = 1.3; base.castShadow = true; base.receiveShadow = true; oledG.add(base);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 1.6), shojiM); sh.position.set(0, 1.25, 1.84); oledG.add(sh);
    const backM = new THREE.MeshStandardMaterial({ color: 0x151a26, roughness: 0.38, metalness: 0.65, side: THREE.BackSide });
    const scr = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 4.2, 32, 1, true, -0.48, 0.96), engine.oled.mat);
    scr.position.set(0, 4.9, -6.5); scr.userData = { kind: 'oledScreen' }; oledG.add(scr); clickables.push(scr);
    const scrBack = new THREE.Mesh(new THREE.CylinderGeometry(8.44, 8.44, 4.28, 32, 1, true, -0.49, 0.98), backM);
    scrBack.position.set(0, 4.9, -6.5); oledG.add(scrBack);
    const bTop = new THREE.Mesh(new THREE.TorusGeometry(8.54, 0.13, 8, 32, 0.96), goldM);
    bTop.rotation.x = Math.PI / 2; bTop.rotation.z = Math.PI / 2 - 0.48; bTop.position.set(0, 7.02, -6.5);
    const bBot = bTop.clone(); bBot.position.y = 2.78;
    oledG.add(bTop, bBot);
  }
  const oledBounceLight = new THREE.PointLight(0xffb454, 16, 20, 1.5); oledBounceLight.position.set(0, 4.6, 2.6); oledG.add(oledBounceLight);
  group.add(oledG);

  // ==================== 6. ENODEN COASTAL TRAM LOOP + WORKING FUMIKIRI CROSSING GATE! ====================
  const tramCurve = new THREE.CatmullRomCurve3([
    [-25,  14], [-10, 20.5], [ 10, 20.5], [ 25,  14],
    [ 26,  -5], [ 22, -22], [  0, -25.5], [-22, -22], [-26, -5]
  ].map(([x, z]) => new THREE.Vector3(x, 0.12, z)), true, 'catmullrom', 0.45);

  {
    const N = 180, up = new THREE.Vector3(0, 1, 0), sV = new THREE.Vector3(), tV = new THREE.Vector3();
    const qR = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1), m = new THREE.Matrix4();
    const tieInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.75, 0.10, 0.28), cedarM, N);
    const rL = [], rR = [];
    for (let i = 0; i < N; i++) {
      const u = i / N, p = tramCurve.getPointAt(u);
      tramCurve.getTangentAt(u, tV).normalize(); sV.crossVectors(up, tV).normalize();
      qR.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tV);
      m.compose(new THREE.Vector3(p.x, 0.08, p.z), qR, s1); tieInst.setMatrixAt(i, m);
      rL.push(new THREE.Vector3(p.x + sV.x * 0.54, 0.16, p.z + sV.z * 0.54));
      rR.push(new THREE.Vector3(p.x - sV.x * 0.54, 0.16, p.z - sV.z * 0.54));
      // Steel girder railway bridge deck & piers whenever track crosses the wavy canal (BOTH East & West!)
      if (Math.abs(p.z - canalZAt(p.x)) < 4.6) {
        const deck = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.34, 1.15), stoneM);
        deck.position.set(p.x, -0.05, p.z); deck.quaternion.copy(qR); deck.receiveShadow = true; group.add(deck);
        for (const sd of [-1.25, 1.25]) {
          const girder = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 1.15), new THREE.MeshStandardMaterial({ color: 0x2a3748, metalness: 0.72, roughness: 0.42 }));
          girder.position.set(p.x + sV.x * sd, 0.42, p.z + sV.z * sd); girder.quaternion.copy(qR); group.add(girder);
        }
        if (i % 5 === 0) {
          const pier = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.2, 0.75), stoneM);
          pier.position.set(p.x, -1.15, p.z); pier.quaternion.copy(qR); group.add(pier);
        }
      }
    }
    tieInst.instanceMatrix.needsUpdate = true; group.add(tieInst);
    const railM = new THREE.MeshStandardMaterial({ color: 0xc8d4e3, metalness: 0.88, roughness: 0.24 });
    group.add(
      new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rL, true), 180, 0.06, 5, true), railM),
      new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rR, true), 180, 0.06, 5, true), railM)
    );
  }

  // Iconic Yellow-Black Striped Japanese Fumikiri Crossing Gate RIGHT on the Stone Footpath Crossing the Enoden Track!
  const hazardTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const g = c.getContext('2d'); g.fillStyle = '#f5c838'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#181a20';
    for (let i = -128; i < 256; i += 32) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 16, 0); g.lineTo(i - 48, 128); g.lineTo(i - 64, 128); g.closePath(); g.fill();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  })();
  const hazardM = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.45 });
  const fumiG = new THREE.Group(); fumiG.position.set(2.4, 0.06, 20.6);
  const fPole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.8, 10), hazardM); fPole.position.y = 1.9; fPole.castShadow = true; fumiG.add(fPole);
  const fBar = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 0.14), hazardM); fBar.position.set(-2.2, 1.35, 0); fumiG.add(fBar);
  const fSign = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.08), hazardM); fSign.position.set(0, 3.35, 0.12); fSign.rotation.z = 0.65; fumiG.add(fSign);
  const fSign2 = fSign.clone(); fSign2.rotation.z = -0.65; fumiG.add(fSign2);
  const fLampL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2828 })); fLampL.position.set(-0.36, 2.75, 0.16); fumiG.add(fLampL);
  const fLampR = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshBasicMaterial({ color: 0x440808 })); fLampR.position.set(0.36, 2.75, 0.16); fumiG.add(fLampR);
  group.add(fumiG);

  // Enoden 300-Series Iconic Green & Cream Vintage Coastal Tram!
  function buildEnoden(isLead) {
    const g = new THREE.Group();
    const grn = new THREE.MeshStandardMaterial({ color: 0x1f5c3a, roughness: 0.42 });
    const crm = new THREE.MeshStandardMaterial({ color: 0xf2e8cf, roughness: 0.48 });
    const win = new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffc65c, emissiveIntensity: 1.5 });
    const low = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.92, 4.9), grn); low.position.y = 0.72; low.castShadow = true; g.add(low);
    const up = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.02, 4.82), crm); up.position.y = 1.68; up.castShadow = true; g.add(up);
    for (const wz of [-1.5, -0.5, 0.5, 1.5]) {
      const wm = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.60, 0.72), win); wm.position.set(0, 1.70, wz); g.add(wm);
    }
    const rf = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.25, 4.75), new THREE.MeshStandardMaterial({ color: 0xdce6f2, roughness: 0.6 })); rf.position.y = 2.30; g.add(rf);
    if (isLead) {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), win); hl.position.set(0, 0.88, 2.48); g.add(hl);
      const tl = new THREE.PointLight(0xffcf78, 12, 14, 1.6); tl.position.set(0, 1.6, 2.4); g.add(tl);
    }
    group.add(g); return g;
  }
  const tram1 = buildEnoden(true), tram2 = buildEnoden(false);
  let tramU = 0.08;

  // ==================== 7. 8 TRADITIONAL STONE & TIMBER MAGIC LANTERN POSTS (4 DISTINCT EFFECTS!) ====================
  const lampPts = [
    [-6.5, -2.5, 0, 0xffbd52], [ 6.5, -2.5, 1, 0x52e5ff], [-6.5,  7.8, 2, 0xff78c8], [ 6.5,  7.8, 3, 0xb666ff],
    [-16.5,-2.5, 2, 0xff78c8], [16.5, -2.5, 0, 0xffbd52], [-16.5, 7.8, 1, 0x52e5ff], [16.5,  7.8, 3, 0xb666ff],
  ];
  lampPts.forEach(([lx, lz, type, col], idx) => {
    const lg = new THREE.Group(); lg.position.set(lx, 0.08, lz);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.6, 6), stoneM); ped.position.y = 0.8; ped.castShadow = true; lg.add(ped);
    const orb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.46), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.65 }));
    orb.position.y = 1.92; orb.userData = { kind: 'lamp', lampIdx: idx }; lg.add(orb);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.38, 4), stoneM); cap.rotation.y = Math.PI / 4; cap.position.y = 2.38; lg.add(cap);
    const halo = createHaloSprite(col, 1.85, 0.48); halo.position.y = 1.92; lg.add(halo);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 3.0, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 1.5; hit.userData = { kind: 'lamp', lampIdx: idx }; lg.add(hit);
    const pl = new THREE.PointLight(col, 10, 14, 1.6); pl.position.y = 1.92; lg.add(pl);
    group.add(lg); clickables.push(hit, orb);
    lamps.push({ x: lx, y: 0.08, z: lz, type, col, orb, halo, pl, boost: 0, baseInt: 10, baseHalo: 1.85 });
  });

  // Surrounding Snowy Japanese Cedars cleanly outside tram loop & NEVER blocking foreground crossing!
  const tramPts = tramCurve.getSpacedPoints(120);
  for (let i = 0; i < 90; i++) {
    const a = rng() * Math.PI * 2, r = 30 + rng() * 32;
    const tx = Math.cos(a) * r, tz = Math.sin(a) * r;
    if (Math.abs(tz - canalZAt(tx)) < 6.0) continue;
    if (tz > 22 && Math.abs(tx) < 16) continue; // Keep foreground view clear!
    let ok = true; for (const p of tramPts) if (Math.hypot(p.x - tx, p.z - tz) < 3.8) { ok = false; break; }
    if (!ok) continue;
    const gy = terrainH(tx, tz);
    if (gy < -0.1) continue;
    const sc = 0.9 + rng() * 0.85;
    const tg = new THREE.Group(); tg.position.set(tx, gy - 0.12, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * sc, 0.28 * sc, 2.0 * sc, 6), cedarM); trunk.position.y = 1.0 * sc; tg.add(trunk);
    for (let k = 0; k < 3; k++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(lerp(1.6, 0.6, k / 2) * sc, 2.2 * sc, 8), k % 2 ? pine1 : pine2);
      c.position.y = (2.0 + k * 1.25) * sc; c.castShadow = true; tg.add(c);
    }
    group.add(tg);
  }

  const tmpP = new THREE.Vector3(), tmpT = new THREE.Vector3(), tmpP2 = new THREE.Vector3(), tmpT2 = new THREE.Vector3();
  let chaseActive = false;

  return {
    group, clickables, lamps, ledMeshes, ledHalos, oledBounceLight,
    defaultEffect: 3, // Warm Lantern Twilight ("天灯祈愿") with visible starry sky & floating lanterns!
    fogScale: 0.45,
    shadowBounds: 48,
    minDist: 10, maxDist: 88,
    views: [
      { name: '温泉街全景', theta: 0.18, phi: 0.21, dist: 62, tx: 0, ty: 7.2, tz: -3 },
      { name: '神社主树', theta: 0.14, phi: 0.15, dist: 34, tx: 0, ty: 9.2, tz: -13.5 },
      { name: '银座巨幕', theta: -0.26, phi: 0.12, dist: 16.0, tx: 13.2, ty: 4.9, tz: -7.2 },
      { name: '太鼓桥运河', theta: -0.52, phi: 0.18, dist: 25, tx: 0, ty: 3.2, tz: 2.5 },
      { name: '跟随江之电', theta: 0.5, phi: 0.24, dist: 15, tx: 0, ty: 2.2, tz: 0, chaseFn: () => {
        tramCurve.getPointAt(tramU, tmpP); tramCurve.getTangentAt(tramU, tmpT);
        return { x: tmpP.x, y: tmpP.y + 1.8, z: tmpP.z, theta: Math.atan2(-tmpT.x, -tmpT.z) + 0.45 };
      }},
    ],
    customAction: {
      label: () => chaseActive ? '🔭 返回全景' : '🚃 跟随江之电',
      isActive: () => chaseActive,
      onClick: () => {
        chaseActive = !chaseActive;
        engine.setView(chaseActive ? 4 : 0);
      },
    },
    update(dt, t) {
      canalUniforms.uTime.value = t;
      starCore.rotation.y = t * 0.85;

      // Enoden tram movement
      tramU = (tramU + dt * (engine.state.playing ? 0.032 : 0.022)) % 1;
      tramCurve.getPointAt(tramU, tmpP); tramCurve.getTangentAt(tramU, tmpT).normalize();
      tram1.position.set(tmpP.x, 0.18, tmpP.z); tram1.lookAt(tmpP.x + tmpT.x, 0.18, tmpP.z + tmpT.z);
      const u2 = (tramU - 0.032 + 1) % 1;
      tramCurve.getPointAt(u2, tmpP2); tramCurve.getTangentAt(u2, tmpT2).normalize();
      tram2.position.set(tmpP2.x, 0.18, tmpP2.z); tram2.lookAt(tmpP2.x + tmpT2.x, 0.18, tmpP2.z + tmpT2.z);

      // Alternating Fumikiri warning flashers!
      const fl = Math.sin(t * 9.0) > 0;
      fLampL.material.color.setHex(fl ? 0xff2828 : 0x3b0808);
      fLampR.material.color.setHex(fl ? 0x3b0808 : 0xff2828);

      // Floating river lanterns & rising hot-spring steam
      riverLanterns.forEach(rl => {
        rl.x += dt * rl.spd; if (rl.x > 26) rl.x = -26;
        const cz = 2.5 + Math.sin(rl.x * 0.055) * 1.4;
        rl.mesh.position.set(rl.x, -0.46 + Math.sin(t * 2.5 + rl.x) * 0.04, cz + rl.zOff);
      });
      steamWisps.forEach(sw => {
        const p = (t * 0.22 + sw.userData.phase) % 1;
        sw.position.set(sw.userData.x + Math.sin(p * 4) * 0.6, -0.2 + p * 3.8, 2.5 + Math.sin(sw.userData.x * 0.055) * 1.4);
        sw.scale.setScalar(0.6 + p * 1.6);
      });
    },
  };
}
