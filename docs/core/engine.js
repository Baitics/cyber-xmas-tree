import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ==================== HARDWARE BLE & CONSTANTS ====================
// Keep these in sync with firmware/CyberXmasTree/CyberXmasTree.ino.
export const BLE_SVC    = '12250001-2026-4c45-4458-4d4153545245';
export const BLE_CMD    = '12250002-2026-4c45-4458-4d4153545245';
export const BLE_DOODLE = '12250004-2026-4c45-4458-4d4153545245';

// Sky presets and the firmware's animation table use different ordering.
// Rainbow, Aurora, Candle, Gold, Snow, Candy, Sparkle and Auto Showcase.
const DEVICE_EFFECT = [1, 4, 5, 0, 2, 3, 6, 7];

export const EFFECTS = [
  { id:0, short:'晴雪冬昼', day:true,  zen:'#2b74c7', mid:'#6eb3eb', hor:'#d5ecfa', fog:'#b8dcf2', fogD:0.0055, key:'#fff6e0', keyI:2.15, fill:'#8ec5f8', fillI:0.75, hemiS:'#cbe7ff', hemiG:'#5a6b7c', hemiI:0.95, aurora:0.0,  lanterns:0.0,  snow:0.65, sakura:0.0, dot:'#38bdf8', accent:'#38bdf8' },
  { id:1, short:'极光蓝夜', day:false, zen:'#040b1d', mid:'#0b2244', hor:'#1c5070', fog:'#0e2845', fogD:0.0072, key:'#a6dfff', keyI:1.25, fill:'#ffbe76', fillI:0.65, hemiS:'#6ca4d8', hemiG:'#1a2438', hemiI:0.78, aurora:1.0,  lanterns:0.25, snow:1.0,  sakura:0.0, dot:'#34d399', accent:'#5ef2d6' },
  { id:2, short:'金暮暖冬', day:false, zen:'#1a1a42', mid:'#6e3a60', hor:'#f09458', fog:'#5e3a52', fogD:0.0068, key:'#ffc27c', keyI:1.75, fill:'#96a8ff', fillI:0.55, hemiS:'#ffbe8a', hemiG:'#2a2033', hemiI:0.86, aurora:0.0,  lanterns:0.45, snow:0.55, sakura:0.15, dot:'#fb923c', accent:'#ffaa5e' },
  { id:3, short:'天灯祈愿', day:false, zen:'#09081b', mid:'#1e1538', hor:'#5c3152', fog:'#1e1634', fogD:0.0074, key:'#ffcf8c', keyI:1.30, fill:'#ff9658', fillI:0.70, hemiS:'#a482c8', hemiG:'#231a2a', hemiI:0.74, aurora:0.15, lanterns:1.0,  snow:0.45, sakura:0.0, dot:'#fbbf24', accent:'#ffca62' },
  { id:4, short:'漫天飞雪', day:false, zen:'#0e1d36', mid:'#254269', hor:'#688cb3', fog:'#2e4c70', fogD:0.0092, key:'#e0f0ff', keyI:1.45, fill:'#a4c8f0', fillI:0.70, hemiS:'#b8d6f5', hemiG:'#304055', hemiI:0.92, aurora:0.08, lanterns:0.0,  snow:2.5,  sakura:0.0, dot:'#93c5fd', accent:'#7dd3fc' },
  { id:5, short:'冬樱微雪', day:false, zen:'#1b1130', mid:'#4a2359', hor:'#c76a99', fog:'#44244d', fogD:0.0068, key:'#ffd0ea', keyI:1.50, fill:'#ffa4cf', fillI:0.68, hemiS:'#f0b4d8', hemiG:'#2f1f36', hemiI:0.86, aurora:0.15, lanterns:0.35, snow:0.4,  sakura:1.0, dot:'#f472b6', accent:'#ff7bc4' },
  { id:6, short:'赛博霓虹', day:false, zen:'#070418', mid:'#1c0b3d', hor:'#521b7a', fog:'#1b0c36', fogD:0.0074, key:'#5ceeff', keyI:1.30, fill:'#f062ff', fillI:0.78, hemiS:'#66c8ff', hemiG:'#211036', hemiI:0.75, aurora:0.55, lanterns:0.15, snow:1.0,  sakura:0.0, dot:'#c084fc', accent:'#38f2ff' },
  { id:7, short:'圣诞星夜', day:false, zen:'#09132a', mid:'#1d2f5e', hor:'#4c5f94', fog:'#1b2a52', fogD:0.0068, key:'#ffe69e', keyI:1.48, fill:'#8ae6ff', fillI:0.65, hemiS:'#a4c2f0', hemiG:'#1f2740', hemiI:0.84, aurora:0.65, lanterns:0.65, snow:0.85, sakura:0.2, dot:'#fde047', accent:'#ffd86b' },
];

export const SONGS = [
  { id:0, name:'Jingle Bells', bpm:150, notes:[[659,1,262],[659,1,0],[659,2,330],[659,1,262],[659,1,0],[659,2,330],[659,1,262],[784,1,392],[523,1.5,262],[587,0.5,0],[659,4,330],[698,1,349],[698,1,0],[698,1.5,349],[698,0.5,0],[698,1,349],[659,1,330],[659,1,0],[659,1,330],[659,1,294],[587,1,0],[587,1,294],[659,1,0],[587,2,392],[784,2,392]] },
  { id:1, name:'Merry Christmas', bpm:136, notes:[[392,1,196],[523,1,262],[523,0.5,0],[587,0.5,0],[523,0.5,0],[494,0.5,0],[440,1,220],[440,1,0],[440,1,220],[587,1,294],[587,0.5,0],[659,0.5,0],[587,0.5,0],[523,0.5,0],[494,1,247],[392,1,196],[392,1,196],[659,1,330],[659,0.5,0],[698,0.5,0],[659,0.5,0],[587,0.5,0],[523,1,262],[440,1,220],[392,0.5,196],[392,0.5,0],[440,1,220],[587,1,294],[494,1,247],[523,2,262]] },
  { id:2, name:'Silent Night', bpm:96, notes:[[392,1.5,196],[440,0.5,0],[392,1,247],[330,3,262],[392,1.5,196],[440,0.5,0],[392,1,247],[330,3,262],[587,2,294],[587,1,0],[494,3,247],[523,2,262],[523,1,0],[392,3,196]] },
  { id:3, name:'卡农八音盒', bpm:114, notes:[[659,1,262],[587,1,196],[523,1,220],[494,1,165],[440,1,175],[392,1,131],[440,1,175],[494,1,196],[523,0.5,262],[659,0.5,0],[784,0.5,196],[659,0.5,0],[587,0.5,220],[523,0.5,0],[494,0.5,165],[523,0.5,0],[440,0.5,175],[523,0.5,0],[659,0.5,131],[523,0.5,0],[587,1,175],[784,1,196]] }
];

export const PALETTE = ['#ff4d6d','#ff9f1c','#ffd166','#06d6a0','#4cc9f0','#7209b7','#f72585','#ffffff','#67e8f9','#a7f3d0'];

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp  = (a, b, t) => a + (b - a) * t;

export function makeRng(seed = 20261225) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function hsvRgb(h, s, v) {
  h = ((h % 1) + 1) % 1;
  const i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), tt = v * (1 - (1 - f) * s);
  return [[v,tt,p],[q,v,p],[p,v,tt],[p,q,v],[tt,p,v],[v,p,q]][i % 6];
}

// ==================== SHARED STUDIO TEXTURES ====================
let _glowTex = null;
export function getGlowTexture() {
  if (_glowTex) return _glowTex;
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  gr.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  gr.addColorStop(0.22, 'rgba(255,255,255,0.68)');
  gr.addColorStop(0.55, 'rgba(255,255,255,0.16)');
  gr.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  _glowTex = new THREE.CanvasTexture(c);
  _glowTex.colorSpace = THREE.SRGBColorSpace;
  return _glowTex;
}

export function createHaloSprite(colorHex, scale = 1.6, opacity = 0.52) {
  const mat = new THREE.SpriteMaterial({
    map: getGlowTexture(),
    color: new THREE.Color(colorHex),
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(scale, scale, 1);
  return sp;
}

// Crisp High-Res Live OLED Canvas & Sharp Dot-Matrix Shader (ZERO blur, crisp pixel cells, opaque front-side)
export function createOledSystem(state, doodleCanvas) {
  const can = document.createElement('canvas'); can.width = 512; can.height = 256;
  const ctx = can.getContext('2d');
  const tex = new THREE.CanvasTexture(can);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const uniforms = {
    tMedia: { value: tex },
    uTime: { value: 0 },
    uAccent: { value: new THREE.Color(EFFECTS[state.effect].accent) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.FrontSide,
    vertexShader: `varying vec2 vUv; varying vec3 vWN, vWP;
      void main(){
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWP = wp.xyz;
        vWN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `uniform sampler2D tMedia; uniform float uTime; uniform vec3 uAccent;
      varying vec2 vUv; varying vec3 vWN, vWP;
      void main(){
        vec3 tex = texture2D(tMedia, vUv).rgb;
        vec2 g = fract(vUv * vec2(128.0, 64.0));
        float cell = smoothstep(0.05, 0.18, g.x) * smoothstep(0.95, 0.82, g.x) *
                     smoothstep(0.05, 0.18, g.y) * smoothstep(0.95, 0.82, g.y);
        vec3 V = normalize(cameraPosition - vWP);
        float fres = pow(1.0 - max(dot(normalize(vWN), V), 0.0), 3.2);
        float sweep = exp(-pow(fract(vUv.x - uTime * 0.12) - 0.5, 2.0) * 90.0) * 0.16;
        vec3 col = tex * mix(0.84, 1.15, cell) * 1.18 + uAccent * (fres * 0.35 + sweep);
        gl_FragColor = vec4(col, 1.0);
      }`
  });

  function draw(t) {
    const W = 512, H = 256, ef = EFFECTS[state.effect];
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#050b18');
    bg.addColorStop(0.5, '#0b1e38');
    bg.addColorStop(1, '#070c1c');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // Subtle crisp border frame
    ctx.strokeStyle = 'rgba(245, 212, 135, 0.85)';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 14, W - 36, H - 28);

    if (state.page === 4 && state.hasDoodle && doodleCanvas) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(doodleCanvas, 28, 22, W - 56, H - 44);
    } else if (state.page === 1) {
      ctx.fillStyle = '#ffe49e'; ctx.textAlign = 'center'; ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText('★  MERRY CHRISTMAS 2026  ★', W / 2, 56);
      ctx.strokeStyle = ef.accent; ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(W / 2, 78); ctx.lineTo(W / 2 - 58, 184); ctx.lineTo(W / 2 + 58, 184); ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 22px monospace';
      ctx.fillText(state.name, W / 2, 222);
    } else if (state.page === 2) {
      ctx.textAlign = 'center'; ctx.fillStyle = '#fff5d8'; ctx.font = 'bold 68px monospace';
      ctx.fillText(new Date().toTimeString().slice(0, 8), W / 2, 146);
      ctx.fillStyle = ef.accent; ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText(state.name, W / 2, 204);
    } else if (state.page === 3) {
      for (let i = 0; i < 12; i++) {
        const val = Math.max(0.12, state.noteViz[i] + (state.playing ? 0.25 * Math.abs(Math.sin(t * 5 + i)) : 0.08 * Math.sin(t * 2 + i)));
        ctx.fillStyle = i % 2 ? ef.accent : '#ffe49e';
        ctx.fillRect(46 + i * 36, 220 - val * 148, 24, val * 148);
      }
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = ef.accent; ctx.font = 'bold 17px monospace';
      ctx.fillText('✦  CYBER XMAS · BY BAITICS  ✦', W / 2, 56, 420);
      ctx.fillStyle = '#fff8df'; ctx.font = 'bold 58px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(state.name, W / 2, 138, 420);
      ctx.fillStyle = '#9be8ff'; ctx.font = '600 26px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(state.msg, W / 2, 198, 420);
    }
    tex.needsUpdate = true;
  }

  return { mat, tex, uniforms, draw };
}

// ==================== SHARED CRISP STUDIO ENGINE ====================
export class StudioEngine {
  constructor({ canvas, doodleCanvas, onToast, onSkyUpdate, onViewsUpdate, onCustomActionUpdate }) {
    this.canvas = canvas;
    this.onToast = onToast || (() => {});
    this.onSkyUpdate = onSkyUpdate || (() => {});
    this.onViewsUpdate = onViewsUpdate || (() => {});
    this.onCustomActionUpdate = onCustomActionUpdate || (() => {});

    this.state = {
      worldKey: 'voxel',
      effect: 0, // Starts in vibrant crisp sunlit snow valley (user can switch to Aurora Night / Sunset / Neon in 1 tap!)
      brightness: 110,
      speed: 55,
      volume: 65,
      song: 0,
      playing: false,
      beatPulse: 0,
      paintColor: '#ffd166',
      customColors: Array.from({ length: 15 }, () => [255, 212, 120]),
      customActive: false,
      name: 'FOR YOU',
      msg: 'Merry Christmas!',
      page: 0,
      hasDoodle: false,
      autoCam: false,
      activeView: 0,
      noteViz: new Float32Array(12),
      blizzardBurst: 0,
      fpMode: false,
    };

    // CRISP NATIVE MSAA RENDERER — ZERO blurry post-process bloom ("散光" completely eliminated!)
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.studioEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.scene = new THREE.Scene();
    this.scene.environment = this.studioEnv;
    this.scene.environmentIntensity = 0.42;
    this.scene.fog = new THREE.FogExp2(EFFECTS[0].fog, EFFECTS[0].fogD);

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.18, 420);

    // Core Lights (dynamically graded per effect preset & world overrides)
    this.hemiLight = new THREE.HemisphereLight(EFFECTS[0].hemiS, EFFECTS[0].hemiG, EFFECTS[0].hemiI);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(EFFECTS[0].key, EFFECTS[0].keyI);
    this.keyLight.position.set(36, 52, 32);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.left = -48;
    this.keyLight.shadow.camera.right = 48;
    this.keyLight.shadow.camera.top = 48;
    this.keyLight.shadow.camera.bottom = -48;
    this.keyLight.shadow.near = 6;
    this.keyLight.shadow.far = 165;
    this.keyLight.shadow.bias = -0.00045;
    this.keyLight.shadow.normalBias = 0.032;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight(EFFECTS[0].fill, EFFECTS[0].fillI);
    this.fillLight.position.set(-34, 24, -28);
    this.scene.add(this.fillLight);

    // Sky Dome + Pinpoint Stars + Sun/Moon Disc + Aurora Ribbons
    this._buildSky();
    // Shared Atmosphere Particles (Snow + Sakura + Sky Lanterns)
    this._buildAtmosphere();
    // Shared Live OLED System
    this.oled = createOledSystem(this.state, doodleCanvas);
    // Shared Interactive Magic FX Pool
    this.fxGroup = new THREE.Group();
    this.scene.add(this.fxGroup);
    this.fxBursts = [];
    this.fxRings = [];
    this.fxBeams = [];

    // World Container
    this.worldRoot = new THREE.Group();
    this.scene.add(this.worldRoot);
    this.currentWorld = null;
    this.worldsRegistry = {};

    // Camera Orbit + First-Person Controller
    this.cam = {
      cur:  { theta: 0.65, phi: 0.36, dist: 50, tx: 0, ty: 5, tz: 0 },
      goal: { theta: 0.65, phi: 0.36, dist: 50, tx: 0, ty: 5, tz: 0 },
      drag: false, px: 0, py: 0, moved: 0, downT: 0,
      chaseFn: null,
      fpPos: new THREE.Vector3(0, 3.2, 14),
      fpYaw: 0, fpPitch: -0.04,
      keys: {},
    };
    this._bindInputs();

    // Audio & BLE
    this.cmdChar = null;
    this.doodleChar = null;
    this.audioCtx = null;
    this.seqT = null;
    this.seqIdx = 0;

    // Loop
    this.clock = new THREE.Clock();
    this.frame = 0;
    this._c1 = new THREE.Color();
    this._c2 = new THREE.Color();
    this._c3 = new THREE.Color();
    this._ray = new THREE.Raycaster();
    this._ptr = new THREE.Vector2();
    this._animate = this._animate.bind(this);
    requestAnimationFrame(this._animate);
  }

  _buildSky() {
    this.skyUniforms = {
      uZen: { value: new THREE.Color(EFFECTS[0].zen) },
      uMid: { value: new THREE.Color(EFFECTS[0].mid) },
      uHor: { value: new THREE.Color(EFFECTS[0].hor) },
      uSunDir: { value: new THREE.Vector3(0.45, 0.55, 0.35).normalize() },
      uDay: { value: 1.0 },
      uTime: { value: 0 },
    };
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(280, 40, 24),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, uniforms: this.skyUniforms,
        vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform vec3 uZen, uMid, uHor, uSunDir; uniform float uDay, uTime; varying vec3 vD;
          float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
          void main(){
            float y = vD.y;
            vec3 c = mix(uHor * 0.92, uHor, smoothstep(-0.22, 0.03, y));
            c = mix(c, uMid, smoothstep(0.02, 0.30, y));
            c = mix(c, uZen, smoothstep(0.28, 0.82, y));
            // Crisp sun/moon glow disc
            float sunDot = max(dot(normalize(vD), normalize(uSunDir)), 0.0);
            vec3 sunCol = mix(vec3(0.92, 0.96, 1.0), vec3(1.0, 0.95, 0.80), uDay);
            c += sunCol * (smoothstep(0.9965, 0.9985, sunDot) * 1.15 + pow(sunDot, 28.0) * 0.32);
            // Crisp pinpoint stars at night
            float nightK = 1.0 - smoothstep(0.15, 0.75, uDay);
            if (y > 0.02 && nightK > 0.01) {
              vec2 st = vD.xz / (y + 0.28) * 38.0;
              vec2 id = floor(st), f = fract(st) - 0.5;
              float r = h21(id);
              if (r > 0.942) {
                vec2 off = vec2(h21(id + 13.7), h21(id + 29.3)) - 0.5;
                float star = smoothstep(0.085, 0.012, length(f - off * 0.52));
                float tw = 0.55 + 0.45 * sin(uTime * (1.8 + r * 3.8) + r * 95.0);
                c += vec3(1.1, 1.06, 0.96) * star * tw * smoothstep(0.02, 0.26, y) * nightK * 0.95;
              }
            }
            gl_FragColor = vec4(c, 1.0);
          }`
      })
    );
    this.scene.add(this.skyDome);

    this.auroraUniforms = { uTime: { value: 0 }, uAlpha: { value: 0.0 } };
    const auroraMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: this.auroraUniforms,
      vertexShader: `uniform float uTime; varying vec2 vUv;
        void main(){ vUv = uv; vec3 p = position;
          p.z += sin(p.x * 0.042 + uTime * 0.45) * 8.0 + cos(p.x * 0.085 - uTime * 0.3) * 3.0;
          p.y += sin(p.x * 0.028 + uTime * 0.35) * 2.5;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `uniform float uTime, uAlpha; varying vec2 vUv;
        void main(){
          float rays = pow(sin(vUv.x * 40.0 - uTime * 1.1) * 0.5 + 0.5, 2.3);
          float vf = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.14, vUv.y);
          float ef = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
          vec3 col = mix(vec3(0.08, 0.95, 0.72), vec3(0.55, 0.32, 1.0), vUv.y);
          float a = vf * ef * (0.28 + 0.72 * rays) * uAlpha * 0.42;
          gl_FragColor = vec4(col * a, a);
        }`
    });
    this.auroraGroup = new THREE.Group();
    for (let i = 0; i < 2; i++) {
      const r = new THREE.Mesh(new THREE.PlaneGeometry(230, 38, 56, 4), auroraMat);
      r.position.set(i * 14 - 7, 30 + i * 7, -96 - i * 16);
      r.rotation.y = i ? -0.18 : 0.14;
      this.auroraGroup.add(r);
    }
    this.scene.add(this.auroraGroup);
  }

  _buildAtmosphere() {
    const rng = makeRng(9091);
    this.atmoGroup = new THREE.Group();
    this.scene.add(this.atmoGroup);

    const makePts = (n, spread, height, size, color, opacity) => {
      const pos = new Float32Array(n * 3), vel = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        pos[i * 3] = (rng() - 0.5) * spread;
        pos[i * 3 + 1] = rng() * height;
        pos[i * 3 + 2] = (rng() - 0.5) * spread;
        vel[i] = 1.2 + rng() * 2.0;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({
        map: getGlowTexture(), color, size, transparent: true, opacity, depthWrite: false,
      });
      const pts = new THREE.Points(geo, mat);
      this.atmoGroup.add(pts);
      return { geo, mat, vel, n, spread, height };
    };

    this.snowFine = makePts(900, 110, 52, 0.42, 0xffffff, 0.82);
    this.sakuraPts = makePts(220, 92, 42, 0.65, 0xffa6d6, 0.0);

    // Floating warm sky lanterns
    this.lanternMat = new THREE.MeshBasicMaterial({ color: 0xffc864, transparent: true, opacity: 0.0 });
    const lGeo = new THREE.CylinderGeometry(0.32, 0.22, 0.62, 8);
    this.lanterns = [];
    for (let i = 0; i < 20; i++) {
      const l = new THREE.Mesh(lGeo, this.lanternMat);
      l.position.set((rng() - 0.5) * 90, 6 + rng() * 38, (rng() - 0.5) * 90);
      l.userData = { speed: 0.65 + rng() * 0.85, phase: rng() * 6.28 };
      this.atmoGroup.add(l);
      this.lanterns.push(l);
    }
  }

  // ==================== BLE & AUDIO ====================
  // All characteristics share one GATT link. Keep complete bitmap transfers together.
  _bleWrite(channel, packets) {
    if (!channel) return Promise.resolve(false);
    const current = () => channel === this.cmdChar || channel === this.doodleChar;
    this.bleQueue = (this.bleQueue || Promise.resolve()).then(async () => {
      const write = channel.writeValueWithResponse || channel.writeValueWithoutResponse;
      for (const packet of packets) {
        if (!current()) return false;
        await write.call(channel, packet);
      }
      return current();
    }).catch(() => {
      if (current()) this.onToast('蓝牙写入失败，请检查设备连接后重试');
      return false;
    });
    return this.bleQueue;
  }

  sendCmd(...commands) {
    const encoder = new TextEncoder();
    return this._bleWrite(this.cmdChar, commands.map(cmd => {
      if (/^E:[0-7]$/.test(cmd)) cmd = 'E:' + DEVICE_EFFECT[Number(cmd.slice(2))];
      // The web slider spans 15..120. The firmware accepts five speed steps.
      if (cmd.startsWith('S:')) cmd = 'S:' + clamp(Math.round(1 + (+cmd.slice(2) - 15) * 4 / 105), 1, 5);
      return encoder.encode(cmd);
    }));
  }

  sendDoodle(canvas) {
    const data = canvas.getContext('2d').getImageData(0, 0, 128, 64).data;
    // Adafruit_GFX drawBitmap uses horizontal scan lines, most significant bit first.
    const packets = Array.from({ length: 8 }, (_, i) => {
      const bytes = new Uint8Array(129);
      bytes[0] = i;
      for (let k = 0; k < 1024; k++) {
        const p = (1024 * i + k) * 4;
        if (data[p] + data[p + 1] + data[p + 2] > 100) {
          bytes[1 + (k >> 3)] |= 0x80 >> (k & 7);
        }
      }
      return bytes;
    });
    return this._bleWrite(this.doodleChar, packets);
  }

  sendCard() {
    const { name, msg } = this.state;
    this.bitmapCard = false;
    if (/^[ -~]{0,16}$/.test(name) && /^[ -~]{0,20}$/.test(msg)) {
      return this.sendCmd('N:' + name, 'M:' + msg);
    }
    // The firmware's built-in font only covers Latin text. Rasterize other cards
    // without overwriting the user's drawing or storing truncated UTF-8 on the tree.
    const card = document.createElement('canvas');
    card.width = 128; card.height = 64;
    const ctx = card.getContext('2d');
    ctx.fillStyle = 'black'; ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = 'white'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let lines, size;
    for (size = 15; size >= 10; size--) {
      ctx.font = size + 'px sans-serif';
      lines = [];
      for (const text of [name, msg]) {
        let line = '';
        for (const ch of text) {
          if (ctx.measureText(line + ch).width > 126) { lines.push(line); line = ''; }
          line += ch;
        }
        lines.push(line);
      }
      if (lines.length * (size + 2) <= 64 || size === 10) break;
    }
    const step = Math.min(size + 3, 64 / lines.length);
    lines.forEach((line, i) => ctx.fillText(line, 64, 32 + (i - (lines.length - 1) / 2) * step));
    this.bitmapCard = true;
    return this.sendDoodle(card);
  }

  sendPage() {
    // The device's built-in card page cannot show the rasterized greeting.
    if (this.state.page === 0 && this.bitmapCard) return this.sendCard();
    return this.sendCmd('G:' + this.state.page);
  }

  _syncPaint() {
    return this.sendCmd(...this.state.customColors.map((rgb, i) => `P:${i},${rgb.join(',')}`));
  }

  async connectBle(btnEl) {
    if (!navigator.bluetooth) { this.onToast('请使用 Chrome / Edge 启用 Web 蓝牙'); return; }
    if (this.bleConnecting) return;
    if (this.bleDevice?.gatt.connected) { this.bleDevice.gatt.disconnect(); return; }
    this.bleConnecting = true;
    let dev;
    try {
      dev = await navigator.bluetooth.requestDevice({
        filters: [{ services: [BLE_SVC] }, { namePrefix: 'CyberXmasTree' }],
        optionalServices: [BLE_SVC]
      });
      const srv = await dev.gatt.connect();
      const svc = await srv.getPrimaryService(BLE_SVC);
      const cmd = await svc.getCharacteristic(BLE_CMD);
      this.doodleChar = await svc.getCharacteristic(BLE_DOODLE);
      this.cmdChar = cmd;
      this.bleDevice = dev;
      this.bleQueue = Promise.resolve();
      btnEl.classList.add('connected'); btnEl.title = '断开 ' + (dev.name || 'CyberXmasTree');
      dev.addEventListener('gattserverdisconnected', () => {
        if (this.cmdChar !== cmd) return;
        this.bleDevice = this.cmdChar = this.doodleChar = null;
        btnEl.classList.remove('connected'); btnEl.title = '连接实体圣诞树蓝牙';
        this.onToast('蓝牙已断开');
      }, { once: true });
      this.onToast('已连接 ' + (dev.name || 'CyberXmasTree'));
      const s = this.state;
      if (s.customActive) this._syncPaint();
      else this.sendCmd(`E:${s.effect}`);
      this.sendCmd(`B:${s.brightness}`, `S:${s.speed}`, `V:${s.volume}`, `T:${s.song},${+s.playing}`);
      if (s.page < 4) this.sendPage();
      await this.bleQueue;
    } catch (e) {
      if (dev?.gatt.connected) dev.gatt.disconnect();
      if (dev || e.name !== 'NotFoundError') this.onToast('连接失败，请检查 CyberXmasTree 固件和蓝牙权限');
    } finally {
      this.bleConnecting = false;
    }
  }

  playChime(freq, gainScale = 1.0, wave = 'sine') {
    try {
      if (!this.audioCtx) this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
      const now = this.audioCtx.currentTime, master = (this.state.volume / 100) * 0.18 * gainScale;
      [1, 2, 3].forEach((h, i) => {
        const osc = this.audioCtx.createOscillator(), g = this.audioCtx.createGain();
        osc.type = i === 0 ? wave : 'triangle';
        osc.frequency.setValueAtTime(freq * h, now);
        const amp = master * (i === 0 ? 1 : i === 1 ? 0.28 : 0.10);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(amp, now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + (i === 0 ? 1.45 : 0.6));
        osc.connect(g); g.connect(this.audioCtx.destination);
        osc.start(now); osc.stop(now + 1.55);
      });
    } catch (_) {}
    this.state.beatPulse = 1.0;
    this.state.noteViz[clamp(Math.floor((freq - 240) / 85), 0, 11)] = 1.0;
  }

  startMusic() {
    this.state.playing = true; clearTimeout(this.seqT); this.seqIdx = 0;
    this.onSkyUpdate();
    if (this.cmdChar) this.sendCmd(`T:${this.state.song},1`);
    const step = () => {
      if (!this.state.playing) return;
      const s = SONGS[this.state.song], beatMs = 60000 / s.bpm;
      if (this.seqIdx > 0 && this.seqIdx % s.notes.length === 0 && this.onSongLoop?.()) return;
      const [m, d, b] = s.notes[this.seqIdx % s.notes.length];
      if (m) this.currentWorld?.onMusicNote?.(this.seqIdx % s.notes.length, m, d);
      if (m) this.playChime(m, 0.82);
      if (b) this.playChime(b, 0.40);
      this.seqIdx++;
      this.seqT = setTimeout(step, d * beatMs);
    };
    step();
  }

  stopMusic() {
    this.state.playing = false; clearTimeout(this.seqT);
    this.onSkyUpdate();
    if (this.cmdChar) this.sendCmd(`T:${this.state.song},0`);
  }

  // ==================== SHARED INTERACTIVE MAGIC FX ====================
  spawnParticles(origin, colHex, count = 36, speed = 4.6, spiral = false) {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colHex) });
    const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const rng = makeRng((performance.now() * 13) | 0);
    for (let i = 0; i < count; i++) {
      const p = new THREE.Mesh(geo, mat); p.position.copy(origin);
      const a = rng() * Math.PI * 2, spd = (0.35 + rng() * 0.9) * speed;
      p.userData = { vel: new THREE.Vector3(Math.cos(a) * spd, 3.2 + rng() * speed * 1.25, Math.sin(a) * spd), life: 1.0 + rng() * 0.75, spiral, ang: a };
      this.fxGroup.add(p); this.fxBursts.push(p);
    }
  }

  spawnShockRing(origin, colHex, maxScale = 12) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(colHex), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.95, 36), m);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(origin.x, origin.y + 0.15, origin.z);
    ring.userData = { life: 1.0, maxScale };
    this.fxGroup.add(ring); this.fxRings.push(ring);
  }

  spawnSkyBeam(origin, colHex) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(colHex), transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.9, 34, 14, 1, true), m);
    beam.position.set(origin.x, origin.y + 17, origin.z);
    beam.userData = { life: 1.35 };
    this.fxGroup.add(beam); this.fxBeams.push(beam);
  }

  triggerLampEffect(lamp) {
    if (!lamp) return;
    const wp = new THREE.Vector3();
    if (lamp.orb) lamp.orb.getWorldPosition(wp);
    else wp.set(lamp.x, (lamp.y || 0) + 3.2, lamp.z);
    lamp.boost = 1.6;
    const t = lamp.type % 4;
    if (t === 0) {
      this.spawnParticles(wp, 0xffcc55, 40, 4.6, false);
      this.playChime(523.25, 0.55); setTimeout(() => this.playChime(659.25, 0.45), 75); setTimeout(() => this.playChime(783.99, 0.45), 150);
      this.onToast('🔥 暖金星火灯 · 绽放金色星火雨');
    } else if (t === 1) {
      this.spawnShockRing(new THREE.Vector3(wp.x, (lamp.y || 0) + 0.1, wp.z), 0x52e5ff, 13);
      this.spawnParticles(wp, 0x99f2ff, 34, 5.2, false);
      this.state.blizzardBurst = 2.6;
      this.playChime(1046.5, 0.5); setTimeout(() => this.playChime(1318.5, 0.42), 90);
      this.onToast('❄️ 极冰暴雪灯 · 触发冰晶寒霜冲击波');
    } else if (t === 2) {
      this.spawnParticles(wp, 0xff85cc, 44, 4.0, true);
      this.spawnShockRing(new THREE.Vector3(wp.x, (lamp.y || 0) + 0.1, wp.z), 0xff85cc, 9);
      this.playChime(587.33, 0.48); setTimeout(() => this.playChime(880, 0.48), 80); setTimeout(() => this.playChime(1174.7, 0.42), 160);
      this.onToast('🌸 樱雪花瓣灯 · 卷起漫天樱花旋风');
    } else {
      this.spawnSkyBeam(new THREE.Vector3(wp.x, lamp.y || 0, wp.z), 0xb866ff);
      this.spawnShockRing(new THREE.Vector3(wp.x, (lamp.y || 0) + 0.1, wp.z), 0x38f2ff, 11);
      this.playChime(440, 0.5, 'sawtooth'); setTimeout(() => this.playChime(659.25, 0.42, 'triangle'), 90);
      this.onToast('⚡ 赛博极光灯 · 发射极光冲天光柱');
    }
  }

  evalLedRgb(idx, t) {
    if (this.state.customActive) {
      const [r, g, b] = this.state.customColors[idx];
      return [r / 255, g / 255, b / 255];
    }
    const sp = this.state.speed / 55, e = this.state.effect;
    if (idx === 0) return [1.0, 0.90, 0.48];
    if (e === 0) return hsvRgb(0.06 + (idx % 5) * 0.16 + t * 0.05 * sp, 0.82, 1.0);
    if (e === 1) return hsvRgb(0.45 + 0.18 * Math.sin(t * 0.7 * sp + idx * 0.4), 0.78, 1.0);
    if (e === 2) return [1.0, 0.66, 0.28];
    if (e === 3) return [1.0, 0.74, 0.26];
    if (e === 4) return [0.70, 0.90, 1.0];
    if (e === 5) return [1.0, 0.56, 0.84];
    if (e === 6) return idx % 2 ? [0.18, 0.95, 1.0] : [0.96, 0.26, 0.94];
    return hsvRgb(t * 0.24 * sp + idx / 15, 0.85, 1.0);
  }

  // ==================== WORLD LIFECYCLE & HOT-SWAP ====================
  registerWorld(key, factory) {
    this.worldsRegistry[key] = factory;
  }

  setWorld(key) {
    if (!this.worldsRegistry[key]) return;
    // Dispose old world cleanly (zero GPU leaks!)
    if (this.currentWorld) {
      if (this.currentWorld.dispose) this.currentWorld.dispose();
      this.worldRoot.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(m => {
            if (m === this.oled.mat) return;
            if (m.map && m.map !== getGlowTexture() && m.map !== this.oled.tex) m.map.dispose();
            m.dispose();
          });
        }
      });
      this.worldRoot.clear();
    }
    // Clear active FX particles
    this.fxGroup.clear();
    this.fxBursts.length = 0; this.fxRings.length = 0; this.fxBeams.length = 0;

    this.state.worldKey = key;
    this.state.fpMode = false;
    this.cam.chaseFn = null;

    const w = this.worldsRegistry[key](this);
    this.currentWorld = w;
    this.worldRoot.add(w.group);

    // Apply world default lighting/atmosphere preferences
    if (typeof w.defaultEffect === 'number') {
      this.state.effect = w.defaultEffect;
      if (this.cmdChar && !this.state.customActive) this.sendCmd(`E:${w.defaultEffect}`);
    }
    this.skyDome.visible = w.useStudioBg ? false : true;
    this.auroraGroup.visible = w.useStudioBg ? false : true;
    this.atmoGroup.visible = w.useStudioBg ? false : true;
    this.scene.background = w.useStudioBg ? new THREE.Color(w.studioBgColor || 0x070b14) : null;
    if (w.shadowBounds) {
      const b = w.shadowBounds;
      this.keyLight.shadow.camera.left = -b; this.keyLight.shadow.camera.right = b;
      this.keyLight.shadow.camera.top = b; this.keyLight.shadow.camera.bottom = -b;
      this.keyLight.shadow.camera.updateProjectionMatrix();
    }

    // Jump camera smoothly to World View 0
    if (w.views && w.views.length) {
      const v0 = w.views[0];
      this.state.activeView = 0;
      this.cam.goal = { theta: v0.theta, phi: v0.phi, dist: v0.dist, tx: v0.tx, ty: v0.ty, tz: v0.tz };
      this.cam.cur  = { theta: v0.theta, phi: v0.phi, dist: v0.dist * 1.12, tx: v0.tx, ty: v0.ty, tz: v0.tz };
    }

    this.onSkyUpdate();
    this.onViewsUpdate(w.views || []);
    this.onCustomActionUpdate(w.customAction || null);

    // Update URL query param silently so user can share any chosen style directly!
    try {
      const u = new URL(window.location.href);
      u.searchParams.set('world', key);
      window.history.replaceState({}, '', u.toString());
    } catch (_) {}
  }

  setView(idx) {
    const w = this.currentWorld;
    if (!w || !w.views || !w.views[idx]) return;
    const v = w.views[idx];
    this.state.activeView = idx;
    this.state.fpMode = false;
    this.cam.chaseFn = v.chaseFn || null;
    if (v.fpStart) {
      this.enterFirstPerson(v.fpStart, v.fpYaw || 0);
      return;
    }
    if (!this.cam.chaseFn) {
      this.cam.goal = { theta: v.theta, phi: v.phi, dist: v.dist, tx: v.tx, ty: v.ty, tz: v.tz };
    } else {
      this.cam.goal.phi = v.phi; this.cam.goal.dist = v.dist;
    }
    this.onCustomActionUpdate(w.customAction || null);
  }

  enterFirstPerson(startPos, yaw = 0) {
    this.state.fpMode = true;
    this.cam.chaseFn = null;
    this.cam.fpPos.copy(startPos);
    this.cam.fpYaw = yaw;
    this.cam.fpPitch = -0.05;
    this.onToast('🚶 漫游模式：WASD 移动 · 拖拽环顾 · 点击方块放置太阳灯');
  }

  exitFirstPerson() {
    this.state.fpMode = false;
    this.setView(0);
  }

  setEffect(id) {
    this.state.effect = id;
    this.state.customActive = false;
    this.onSkyUpdate();
    this.sendCmd(`E:${id}`);
  }

  // ==================== INPUT HANDLING (ORBIT + FP + RAYCAST) ====================
  _bindInputs() {
    const c = this.canvas;
    const pointers = new Map();
    const gap = () => {
      const [a, b] = pointers.values();
      return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
    };
    c.addEventListener('pointerdown', e => {
      pointers.set(e.pointerId, e);
      if (pointers.size > 1) {
        this.cam.drag = false;
        c.classList.remove('drag');
        return;
      }
      if (this.onCanvasPointerDown) this.onCanvasPointerDown();
      this.cam.drag = true; this.cam.px = e.clientX; this.cam.py = e.clientY;
      this.cam.moved = 0; this.cam.downT = performance.now();
      c.classList.add('drag');
    });
    window.addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId)) return;
      if (pointers.size > 1 && !this.state.fpMode) {
        const before = gap();
        pointers.set(e.pointerId, e);
        const w = this.currentWorld;
        this.cam.goal.dist = clamp(this.cam.goal.dist * before / gap(), w?.minDist || 8, w?.maxDist || 95);
        return;
      }
      pointers.set(e.pointerId, e);
      if (!this.cam.drag) return;
      const dx = e.clientX - this.cam.px, dy = e.clientY - this.cam.py;
      this.cam.px = e.clientX; this.cam.py = e.clientY;
      this.cam.moved += Math.abs(dx) + Math.abs(dy);
      if (this.state.fpMode) {
        this.cam.fpYaw -= dx * 0.0045;
        this.cam.fpPitch = clamp(this.cam.fpPitch - dy * 0.004, -0.75, 0.85);
      } else {
        if (this.cam.moved > 5) { this.state.autoCam = false; this.cam.chaseFn = null; }
        this.cam.goal.theta -= dx * 0.0052;
        this.cam.goal.phi = clamp(this.cam.goal.phi + dy * 0.0046, 0.06, 1.30);
      }
    });
    window.addEventListener('pointercancel', e => {
      pointers.delete(e.pointerId);
      this.cam.drag = false;
      c.classList.remove('drag');
    });
    window.addEventListener('pointerup', e => {
      if (!pointers.delete(e.pointerId)) return;
      if (!this.cam.drag) return;
      this.cam.drag = false; c.classList.remove('drag');
      if (this.cam.moved < 7 && performance.now() - this.cam.downT < 420) {
        this._handleClick(e);
      }
    });
    c.addEventListener('wheel', e => {
      e.preventDefault();
      if (this.state.fpMode) return;
      const minD = this.currentWorld?.minDist || 8;
      const maxD = this.currentWorld?.maxDist || 95;
      this.cam.goal.dist = clamp(this.cam.goal.dist * Math.exp(e.deltaY * 0.001), minD, maxD);
    }, { passive: false });

    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      this.cam.keys[e.code] = true;
      if (e.code === 'Escape' && this.state.fpMode) this.exitFirstPerson();
    });
    window.addEventListener('keyup', e => { this.cam.keys[e.code] = false; });

    window.addEventListener('resize', () => {
      this.renderer.setSize(window.innerWidth, window.innerHeight, false);
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
    });
  }

  _handleClick(e) {
    const w = this.currentWorld;
    if (!w) return;
    const r = this.canvas.getBoundingClientRect();
    this._ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    this._ptr.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    this._ray.setFromCamera(this._ptr, this.camera);

    const targets = w.clickables || [];
    const hits = this._ray.intersectObjects(targets, false);
    if (hits.length) {
      const hit = hits[0];
      const ud = hit.object.userData || {};
      w.onInteraction?.(hit);
      if (ud.kind === 'lamp') {
        this.triggerLampEffect(w.lamps?.[ud.lampIdx]);
        return;
      }
      if (ud.kind === 'treeLed') {
        const idx = ud.ledIndex;
        // Preserve the other fourteen lamps on the first stroke.
        if (!this.state.customActive) {
          this.state.customColors = this.state.customColors.map((_, i) =>
            this.evalLedRgb(i, this.clock.elapsedTime).map(c => Math.round(255 * c)));
        }
        const col = new THREE.Color(this.state.paintColor).convertLinearToSRGB();
        this.state.customColors[idx] = [Math.round(col.r * 255), Math.round(col.g * 255), Math.round(col.b * 255)];
        if (this.state.customActive) this.sendCmd(`P:${idx},${this.state.customColors[idx].join(',')}`);
        else this._syncPaint();
        this.state.customActive = true;
        this.onPaint?.();
        const wp = new THREE.Vector3(); hit.object.getWorldPosition(wp);
        this.spawnParticles(wp, this.state.paintColor, 20, 2.8, false);
        this.playChime(523.25 + idx * 45, 0.45);
        this.onToast(`✨ 点涂主树灯珠 #${idx + 1}（1:1 同步实体 LED${idx + 1}）`);
        return;
      }
      if (ud.kind === 'treeStar') {
        const wp = new THREE.Vector3(); hit.object.getWorldPosition(wp);
        this.spawnParticles(wp, 0xffe07d, 55, 6.8, false);
        this.spawnShockRing(new THREE.Vector3(wp.x, 0.2, wp.z), 0xffe07d, 22);
        (w.lamps || []).forEach((L, i) => {
          if (L) setTimeout(() => { L.boost = 1.4; this.spawnShockRing(new THREE.Vector3(L.x, L.y || 0.1, L.z), L.col, 6); }, i * 75);
        });
        this.playChime(784, 0.55); setTimeout(() => this.playChime(1046.5, 0.55), 110);
        this.onToast('🌟 主树顶星触发 · 全镇波浪接力点亮！');
        return;
      }
      if (ud.kind === 'oledScreen') {
        this.state.page = (this.state.page + 1) % 4;
        this.sendPage();
        this.playChime(880, 0.35);
        this.onToast('🖥️ 切换广场 OLED 巨幕频道');
        return;
      }
      if (w.onCustomHit && w.onCustomHit(hit)) return;
    }
    if (w.onWorldClick) w.onWorldClick(this._ray);
  }

  // ==================== MAIN ANIMATION LOOP ====================
  _animate() {
    requestAnimationFrame(this._animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;
    const ef = EFFECTS[this.state.effect];
    const sm = 1 - Math.exp(-dt * 2.8);
    const briK = (this.state.brightness / 110) * (1.0 + this.state.beatPulse * 0.18);

    this.state.beatPulse = Math.max(0, this.state.beatPulse - dt * 2.8);
    this.state.blizzardBurst = Math.max(0, this.state.blizzardBurst - dt);
    for (let i = 0; i < 12; i++) this.state.noteViz[i] = Math.max(0, this.state.noteViz[i] - dt * 2.2);

    // Smooth Sky / Light / Fog Grading
    const useStudio = this.currentWorld?.useStudioBg;
    this.skyUniforms.uTime.value = t;
    this.skyUniforms.uZen.value.lerp(this._c1.set(ef.zen), sm);
    this.skyUniforms.uMid.value.lerp(this._c2.set(ef.mid), sm);
    this.skyUniforms.uHor.value.lerp(this._c3.set(ef.hor), sm);
    this.skyUniforms.uDay.value = lerp(this.skyUniforms.uDay.value, ef.day ? 1.0 : 0.0, sm);
    this.auroraUniforms.uTime.value = t;
    this.auroraUniforms.uAlpha.value = lerp(this.auroraUniforms.uAlpha.value, ef.aurora, sm);

    if (useStudio) {
      this.scene.fog.density = lerp(this.scene.fog.density, 0.002, sm);
      this.keyLight.color.lerp(this._c1.set('#fff3dc'), sm);
      this.keyLight.intensity = lerp(this.keyLight.intensity, 1.85, sm);
      this.fillLight.color.lerp(this._c2.set('#9fd2ff'), sm);
      this.fillLight.intensity = lerp(this.fillLight.intensity, 0.9, sm);
      this.hemiLight.intensity = lerp(this.hemiLight.intensity, 0.72, sm);
    } else {
      this.scene.fog.color.lerp(this._c1.set(ef.fog), sm);
      this.scene.fog.density = lerp(this.scene.fog.density, ef.fogD * (this.currentWorld?.fogScale ?? 1.0), sm);
      this.keyLight.color.lerp(this._c1.set(ef.key), sm);
      this.keyLight.intensity = lerp(this.keyLight.intensity, ef.keyI * (this.currentWorld?.keyScale ?? 1.0), sm);
      this.fillLight.color.lerp(this._c2.set(ef.fill), sm);
      this.fillLight.intensity = lerp(this.fillLight.intensity, ef.fillI, sm);
      this.hemiLight.color.lerp(this._c1.set(ef.hemiS), sm);
      this.hemiLight.groundColor.lerp(this._c2.set(ef.hemiG), sm);
      this.hemiLight.intensity = lerp(this.hemiLight.intensity, ef.hemiI, sm);
    }

    // OLED Uniforms + Periodic Redraw
    this.oled.uniforms.uTime.value = t;
    this.oled.uniforms.uAccent.value.lerp(this._c1.set(ef.accent), sm);
    if (this.frame++ % 5 === 0) this.oled.draw(t);

    // Update Current World + Shared Hardware LEDs + Lamps
    const w = this.currentWorld;
    if (w) {
      if (w.ledMeshes && w.ledMeshes.length === 15) {
        for (let i = 0; i < 15; i++) {
          const [r, g, b] = this.evalLedRgb(i, t);
          const m = w.ledMeshes[i].material;
          if (m.emissive) {
            m.color.setRGB(r * 0.85, g * 0.85, b * 0.85);
            m.emissive.setRGB(r * briK, g * briK, b * briK);
            m.emissiveIntensity = 1.45;
          } else if (m.color) {
            m.color.setRGB(r * 1.15 * briK, g * 1.15 * briK, b * 1.15 * briK);
          }
          if (w.ledHalos && w.ledHalos[i]) {
            w.ledHalos[i].material.color.setRGB(r, g, b);
            w.ledHalos[i].material.opacity = clamp((ef.day ? 0.28 : 0.56) * briK, 0.15, 0.72);
          }
        }
      }
      if (w.oledBounceLight) {
        w.oledBounceLight.color.lerp(this._c1.set(ef.accent), sm);
      }
      if (w.lamps) {
        const nightMult = ef.day ? 0.35 : 1.0;
        for (let i = 0; i < w.lamps.length; i++) {
          const L = w.lamps[i];
          if (!L) continue;
          if (L.boost > 0) L.boost = Math.max(0, L.boost - dt * 1.1);
          if (L.pl) L.pl.intensity = (L.baseInt || 8) * nightMult + L.boost * 22;
          if (L.halo) L.halo.scale.setScalar((L.baseHalo || 1.4) * (1.0 + L.boost * 0.55));
        }
      }
      if (w.update) w.update(dt, t, ef, briK);
    }

    // Atmosphere Update (Snow / Sakura / Sky Lanterns)
    if (this.atmoGroup.visible) {
      const snowK = ef.snow + this.state.blizzardBurst * 1.8;
      const windX = this.state.blizzardBurst > 0 ? 7.5 : 0.8;
      const pArr = this.snowFine.geo.attributes.position.array;
      for (let i = 0; i < this.snowFine.n; i++) {
        pArr[i * 3 + 1] -= this.snowFine.vel[i] * snowK * dt;
        pArr[i * 3] += (windX + Math.sin(t * 0.8 + i) * 0.45) * dt;
        if (pArr[i * 3 + 1] < 0) { pArr[i * 3 + 1] = this.snowFine.height; pArr[i * 3] = ((i * 37.3) % this.snowFine.spread) - this.snowFine.spread / 2; }
      }
      this.snowFine.geo.attributes.position.needsUpdate = true;
      this.snowFine.mat.opacity = clamp(0.45 + snowK * 0.25, 0.35, 0.92);

      this.sakuraPts.mat.opacity = lerp(this.sakuraPts.mat.opacity, ef.sakura * 0.88, sm);
      if (this.sakuraPts.mat.opacity > 0.02) {
        const sArr = this.sakuraPts.geo.attributes.position.array;
        for (let i = 0; i < this.sakuraPts.n; i++) {
          sArr[i * 3 + 1] -= 1.3 * dt;
          sArr[i * 3] += Math.sin(t + i) * 1.4 * dt;
          if (sArr[i * 3 + 1] < 0) sArr[i * 3 + 1] = this.sakuraPts.height;
        }
        this.sakuraPts.geo.attributes.position.needsUpdate = true;
      }

      this.lanternMat.opacity = lerp(this.lanternMat.opacity, ef.lanterns * 0.92, sm);
      if (this.lanternMat.opacity > 0.02) {
        for (const l of this.lanterns) {
          l.position.y += l.userData.speed * dt;
          l.position.x += Math.sin(t * 0.6 + l.userData.phase) * 0.35 * dt;
          if (l.position.y > 46) l.position.y = 4;
        }
      }
    }

    // Active Magic FX Update
    for (let i = this.fxBursts.length - 1; i >= 0; i--) {
      const p = this.fxBursts[i];
      if (p.userData.spiral) {
        p.userData.ang += dt * 4.5;
        p.position.x += Math.cos(p.userData.ang) * dt * 3.4;
        p.position.z += Math.sin(p.userData.ang) * dt * 3.4;
        p.position.y += dt * 2.5;
      } else {
        p.userData.vel.y -= 9.5 * dt;
        p.position.addScaledVector(p.userData.vel, dt);
      }
      p.rotation.x += dt * 4; p.rotation.y += dt * 3;
      p.userData.life -= dt;
      p.scale.setScalar(Math.max(0.01, p.userData.life));
      if (p.userData.life <= 0) { this.fxGroup.remove(p); this.fxBursts.splice(i, 1); }
    }
    for (let i = this.fxRings.length - 1; i >= 0; i--) {
      const r = this.fxRings[i];
      r.userData.life -= dt * 1.1;
      const p = 1 - r.userData.life;
      r.scale.setScalar(1 + p * r.userData.maxScale);
      r.material.opacity = Math.max(0, r.userData.life * 0.85);
      if (r.userData.life <= 0) { this.fxGroup.remove(r); r.geometry.dispose(); r.material.dispose(); this.fxRings.splice(i, 1); }
    }
    for (let i = this.fxBeams.length - 1; i >= 0; i--) {
      const b = this.fxBeams[i];
      b.userData.life -= dt * 0.9;
      b.material.opacity = Math.max(0, b.userData.life * 0.68);
      if (b.userData.life <= 0) { this.fxGroup.remove(b); b.geometry.dispose(); b.material.dispose(); this.fxBeams.splice(i, 1); }
    }

    // Camera Update (First-Person Walk vs Chase vs Smooth Damped Orbit)
    if (this.state.fpMode) {
      const spd = (this.cam.keys['ShiftLeft'] ? 12.5 : 7.2) * dt;
      const fwd = new THREE.Vector3(-Math.sin(this.cam.fpYaw), 0, -Math.cos(this.cam.fpYaw));
      const right = new THREE.Vector3(Math.cos(this.cam.fpYaw), 0, -Math.sin(this.cam.fpYaw));
      if (this.cam.keys['KeyW'] || this.cam.keys['ArrowUp'])    this.cam.fpPos.addScaledVector(fwd, spd);
      if (this.cam.keys['KeyS'] || this.cam.keys['ArrowDown'])  this.cam.fpPos.addScaledVector(fwd, -spd);
      if (this.cam.keys['KeyA'] || this.cam.keys['ArrowLeft'])  this.cam.fpPos.addScaledVector(right, -spd);
      if (this.cam.keys['KeyD'] || this.cam.keys['ArrowRight']) this.cam.fpPos.addScaledVector(right, spd);
      this.cam.fpPos.x = clamp(this.cam.fpPos.x, -36, 36);
      this.cam.fpPos.z = clamp(this.cam.fpPos.z, -36, 36);
      if (w && w.sampleGroundY) {
        const gy = w.sampleGroundY(this.cam.fpPos.x, this.cam.fpPos.z);
        this.cam.fpPos.y = lerp(this.cam.fpPos.y, gy + 1.85, 1 - Math.exp(-dt * 12));
      }
      this.camera.position.copy(this.cam.fpPos);
      const look = new THREE.Vector3(
        this.cam.fpPos.x - Math.sin(this.cam.fpYaw) * Math.cos(this.cam.fpPitch),
        this.cam.fpPos.y + Math.sin(this.cam.fpPitch),
        this.cam.fpPos.z - Math.cos(this.cam.fpYaw) * Math.cos(this.cam.fpPitch)
      );
      this.camera.lookAt(look);
    } else {
      if (this.cam.chaseFn) {
        const ch = this.cam.chaseFn();
        if (ch) {
          this.cam.goal.tx = ch.x; this.cam.goal.ty = ch.y; this.cam.goal.tz = ch.z;
          this.cam.goal.theta = ch.theta;
        }
      } else if (w?.constrainOrbit) {
        w.constrainOrbit(this.cam.goal, dt, this.state.autoCam && !this.cam.drag);
      } else if (this.state.autoCam && !this.cam.drag) {
        this.cam.goal.theta += dt * 0.08;
      }
      const ck = 1 - Math.exp(-dt * 6.5);
      for (const k of ['theta', 'phi', 'dist', 'tx', 'ty', 'tz']) {
        this.cam.cur[k] = lerp(this.cam.cur[k], this.cam.goal[k], ck);
      }
      const { theta, phi, dist, tx, ty, tz } = this.cam.cur;
      this.camera.position.set(
        tx + Math.sin(theta) * Math.cos(phi) * dist,
        ty + Math.sin(phi) * dist,
        tz + Math.cos(theta) * Math.cos(phi) * dist
      );
      this.camera.lookAt(tx, ty, tz);
    }

    this.renderer.render(this.scene, this.camera);
  }
}
