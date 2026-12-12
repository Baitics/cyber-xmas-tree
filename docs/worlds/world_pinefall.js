import * as T from 'three';
import { createAtmosphere } from './pinefall_scenes.js';
import { createWishes } from './pinefall_wishes.js';
import { createAnimals } from './pinefall_animals.js';

// LED centres on the V2 PCB in mm. LED1 is the star.
const LEDS = [
  [0.0, 90.59926],
  [-4.8006, 79.49946],
  [4.8006, 79.49946],
  [-13.5001, 68.50126],
  [0.0, 70.79996],
  [13.5001, 68.50126],
  [-22.49932, 55.00116],
  [-8.001, 58.0009],
  [8.001, 58.0009],
  [22.49932, 55.00116],
  [-28.99918, 39.79926],
  [-15.00124, 42.99966],
  [0.0, 45.00118],
  [15.00124, 42.99966],
  [28.99918, 39.79926],
];

export function createPinefallWorld(engine, openLetter) {
  const { renderer, camera } = engine;
  const scene = new T.Group();
  const pi = Math.PI,
    tau = 2 * pi,
    sin = Math.sin,
    cos = Math.cos,
    sq = Math.sqrt,
    clamp = (n, a, b) => Math.min(b, Math.max(n, a)),
    mix = (a, b, u) => a + (b - a) * u;
  let seed = 24122026;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  }
  const rn = (a, b) => mix(a, b, rand()),
    choose = (a) => a[Math.floor(rand() * a.length)],
    v = (...p) => new T.Vector3(...p),
    mat = () => new T.Matrix4(),
    Y = v(0, 1, 0);
  const motion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const climate = createAtmosphere(motion);
  const unTime = { value: 0 },
    lightingParams = {
      ...climate.uniforms,
      clipT: unTime,
      power: { value: 0.95 },
      starLit: { value: 1 },
    };
  // All hand-painted colour swatches in these shaders use sRGB channels.
  const tintLights = `
uniform float clipT,power,starLit,pulse,neon,aurora,daylight,breeze,wave,colorMix,music,canon,quiet,lift,spring,storm;
uniform vec3 lampHue,bounce,nightRim;
float echo(float height){
 float d=height-wave;
 return exp(-24.*d*d);
}
vec3 strand(vec3 rgb,vec3 p,float intensity){
 float band=.5+.5*sin(p.y*1.36+clipT*.88+p.x*.65);
 vec3 hue=mix(lampHue,vec3(.63,.49,1.),aurora*band);
 hue=mix(hue,.63+.37*cos(vec3(0.,2.094,4.189)+p.y*1.4+clipT*.83),neon);
 float rhythm=.86+.14*band+.26*echo(p.y*.137)+pulse*(.16+.09*lift);
 return mix(rgb,hue*intensity,colorMix)*power*mix(1.,rhythm,music);
}`;
  function canvas(w, h) {
    let el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    return el.getContext('2d', { willReadFrequently: true });
  }
  function ctex(ctx) {
    let t = new T.CanvasTexture(ctx.canvas);
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  }
  function gradient(c, x, y, w, h, stops) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    let g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (let [k, col] of stops) g.addColorStop(k, col);
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  function poly(c, col, ...pts) {
    c.beginPath();
    for (let [x, y] of pts) c.lineTo(x, y);
    c.closePath();
    c.fillStyle = col;
    c.fill();
  }
  function dot(c, x, y, r, col) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }
  function star2(c, x, y, r, col) {
    poly(
      c,
      col,
      [x, y - r * 1.2],
      [x + r * 0.13, y - r * 0.13],
      [x + r, y],
      [x + r * 0.13, y + r * 0.13],
      [x, y + r * 1.2],
      [x - r * 0.13, y + r * 0.13],
      [x - r, y],
      [x - r * 0.13, y - r * 0.13],
    );
  }
  function skyDome() {
    const w = 8192,
      h = 2048,
      c = canvas(w / 2, h / 2),
      u = 8192 / tau,
      cy = 2048 * 0.7;
    c.scale(0.5, 0.5);
    let g = c.createLinearGradient(0, 0, 0, cy + 180);
    [
      [0, '#040824'],
      [0.48, '#0a1542'],
      [0.64, '#0b1846'],
      [0.81, '#253d78'],
      [0.89, '#6c79a9'],
      [0.98, '#f5ad9b'],
      [1, '#bd8197'],
    ].forEach((a) => g.addColorStop(...a));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 470; i++) {
      let x = rn(0, w),
        y = cy - rn(30, 410) + 45 * sin(x * 0.007);
      gradient(c, x, y, rn(55, 480), rn(8, 65), [
        [0, choose(['#b2beff09', '#c190ff0b', '#7688bf0a'])],
        [1, '#88aaff00'],
      ]);
    }
    for (let i = 0; i < 9800; i++) {
      let x = rn(0, w),
        y = rn(0, cy),
        r = Math.pow(rand(), 6) * 1.75 + 0.37;
      if (r > 1.755) {
        gradient(c, x, y, r * 3.7, r * 3.7, [
          [0, '#ccefff66'],
          [1, '#64bafe00'],
        ]);
        if (rand() < 0.21) star2(c, x, y, r * 3, '#ffebc9ea');
      }
      dot(c, x, y, r, 'rgba(246,247,255,' + rn(0.28, 0.94) + ')');
    }
    let mx = w / 2 + 0.253 * u,
      my = cy - 0.169 * u,
      R = u * 0.033;
    for (let r of [6, 2.6, 1.5])
      gradient(c, mx, my, R * r, R * r, [
        [0, '#fff1c9b0'],
        [0.28, '#ffdfac55'],
        [1, '#87bfff00'],
      ]);
    dot(c, mx, my, R, '#fff6d9');
    for (let i = 0; i < 95; i++) {
      let a = rn(0, tau),
        b = rn(0, 0.83) * R;
      dot(c, mx + b * cos(a), my + b * sin(a), rn(0.6, 7), '#edcf992b');
    }
    for (let i = 0; i < 45; i++) {
      let x = rn(0, w),
        y = cy - rn(35, 198);
      for (let k = 0; k < 12; k++)
        gradient(c, x + rn(-170, 170), y + rn(-12, 12), rn(45, 165), rn(2, 14), [
          [0, '#c7c3ff0c'],
          [1, '#b3c3ff00'],
        ]);
    }
    let layers = [
      ['#586da0', '#91a1c6', '#7388b5'],
      ['#354f81', '#748bbb', '#566ea2'],
      ['#223d6a', '#496795', '#3f5b8c'],
    ];
    layers.forEach(([shade, cap, mid], j) => {
      let x = -450;
      while (x < w + 420) {
        let y = cy + 12 + j * 65 - rn(90, 205) + sin(x * 0.011) * 32,
          l = x - rn(170, 425),
          r = x + rn(170, 450),
          base = cy + 175;
        let pts = [[l, base]],
          n = 20;
        for (let k = 1; k <= 2 * n; k++) {
          let t = k / n;
          pts.push([t <= 1 ? mix(l, x, t) : mix(x, r, t - 1), mix(y, base, Math.abs(t - 1)) + rn(-12, 12)]);
        }
        poly(c, shade, ...pts);
        let ridge = x + rn(-60, 60);
        poly(c, mid, ...pts.slice(0, n + 1), [ridge, y + 90], [x - 18, y + 187], [x + 24, base]);
        let a = 6;
        for (let k = n - a; k < n + a; k++) {
          let [x1, y1] = pts[k],
            [x2, y2] = pts[k + 1],
            s = rn(0.45, 1.05) * (1 - Math.abs(k - n) / 6);
          poly(
            c,
            k >= n ? mid : cap,
            [x1, y1],
            [x2, y2],
            [x2 + rn(-25, 8), y2 + rn(24, 115) * s],
            [x1 + rn(-16, 9), y1 + rn(14, 50) * s],
          );
        }
        x += rn(180, 430);
      }
    });
    let tx = ctex(c);
    tx.wrapS = T.RepeatWrapping;
    let sky = new T.Mesh(
      new T.SphereGeometry(130, 64, 32),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: { ...lightingParams, map: { value: tx } },
        vertexShader:
          'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 dir;
uniform sampler2D map;
uniform float clipT,windPhase,daylight,aurora,neon,canon,storm,pulse;
uniform vec3 nightTop,nightRim;
void main(){
 vec3 d=normalize(dir);
 float a=atan(d.x,-d.z),y=asin(d.y);
 vec3 ink=texture2D(map,vec2(.5+a/6.2831853,.3+y*.63661977)).rgb;
 // Match the painted gradient under the mountain peaks and stars, retaining their texture.
 float f=smoothstep(.004,.311,y);
 vec3 base=mix(vec3(.428,.476,.665),vec3(.147,.24,.47),clamp(y/.097,0.,1.));
 base=mix(base,vec3(.043,.094,.275),clamp((y-.097)/.211,0.,1.));
 vec3 sky=mix(nightRim,nightTop,f);
 float moon=length(vec2(a-.253,y-.169));
 float cloud=sin(a*16.-windPhase*.12+2.*sin(y*43.))+sin(y*104.+a*9.)+.6*sin(a*38.+y*150.-.18*windPhase);
 sky+=vec3(.072,.068,.058)*smoothstep(.6,2.6,cloud)*(.95*daylight+.65*storm+.19);
 float glimmer=1.+sin(clipT*2.+a*329.+y*93.)*.14+.068*pulse;
 float fade=1.-(.95*daylight+.68*storm)*smoothstep(.03,.1,moon)*smoothstep(.085,.159,y);
 vec3 c=sky+(ink-base)*fade*mix(1.,glimmer,smoothstep(.06,.085,moon)*smoothstep(.15,.62,ink.r));
 c=mix(c,ink+vec3(.06,.035,.011)*daylight,1.-smoothstep(.033,.04,moon));
 c+=daylight*vec3(.36,.23,.11)*exp(-moon*18.);
 if(aurora>.003 || canon>.003){
  float z=a+.012*sin(a*34.+clipT*.41)+clipT*.038;
  float h=.177+.040*sin(z*7.)+.029*cos(z*17.)+.012*sin(clipT*1.7+z*5.);
  float t=y-h;
  float k=smoothstep(-.021,.013,t)*exp(-max(0.,t)*11.);
  float shimmer=.88+.076*sin(z*113.)+.047*sin(a*261.);
  vec3 ribbon=mix(vec3(.043,.69,.50),vec3(.423,.14,.67),smoothstep(.002,.12,t));
  ribbon=mix(ribbon,mix(vec3(.8,.06,.61),vec3(.07,.72,1.),smoothstep(.0,.06,t)),neon);
  float answer=y-.208-.027*sin(a*13.-clipT*.39);
  vec3 veil=ribbon*k*shimmer*(.78+.08*pulse)*aurora;
  veil+=vec3(.24,.22,.54)*exp(-22.*abs(answer))*(.36*canon+.45*neon);
  c+=veil*smoothstep(.033,.072,moon);
 }
 gl_FragColor=vec4(c,1.);
}`,
      }),
    );
    sky.renderOrder = -100;
    scene.add(sky);
    return sky;
  }
  const sky = skyDome();
  const fogGL = `
vec3 mist(vec3 rgb,float dist,vec3 p){
 float fd=max(0.,dist-22.);
 float f=1.-exp(-.013*fd-.00072*fd*fd);
 return mix(rgb,nightRim*.91,f);
}`;
  const vert = `
varying vec3 P,N,C;
varying vec2 ST;
void main(){
 mat4 m=modelMatrix*instanceMatrix;
 vec4 p=m*vec4(position,1.);
 ST=uv; P=p.xyz; C=abs(instanceColor);
 mat3 b=mat3(m);
 N=normalize(b*(normal/vec3(dot(b[0],b[0]),dot(b[1],b[1]),dot(b[2],b[2]))));
 gl_Position=projectionMatrix*viewMatrix*p;
}`;
  const frag = `
varying vec3 P,N,C;
varying vec2 ST;
uniform float kind;
${tintLights}
${fogGL}
float hash(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}
void main(){
 vec3 n=normalize(N),V=normalize(cameraPosition-P);
 vec3 l=normalize(vec3(0.55,0.96,-0.55));
 float nl=max(0.,dot(l,n)),side=max(0.,dot(n,normalize(vec3(-.6,.65,.6))));
 float edge=pow(max(0.,1.-abs(dot(V,n))),3.);
 float radial=length(P.xz);
 vec3 L=vec3(.27,.34,.56)+n.y*vec3(.13,.13,.135)+vec3(.33,.365,.36)*nl+vec3(.20,.20,.20)*side;
 vec3 warm=mix(vec3(1.,.53,.16),lampHue,.64*colorMix);
 vec3 T=vec3(0.,clamp(P.y,1.,6.),0.)-P;
 float td=length(T);
 L+=warm*max(0.,dot(normalize(T+.001),n)+.25)*1.08/(.47+.079*td*td);
 L+=warm*.26*max(0.,1.-abs(radial-7.)*.35)*max(0.,1.-abs(P.y-2.2)*.3);
 L*=.59+.41*smoothstep(.0,.7,P.y);
 vec3 lamp=vec3(sign(P.x)*5.103,3.,2.769)-P;
 float bright=max(dot(n,normalize(lamp))+.17,0.)/(.52+dot(lamp,lamp));
 L+=warm*bright*(2.34+.23*pulse);
 L*=1.+(bounce-vec3(.765,.84,1.))*(.43+.15*max(0.,n.y));
 L+=daylight*vec3(.34,.32,.21);vec3 rgb=C*L;
 if(kind==1.){
  float glow=1.-smoothstep(.15,.72,length(ST-.5));
  rgb=C*(.915+.12*n.y+.04*abs(n.z))+vec3(.08,.113,.16)*glow;
  if(radial<3.6&&P.y>1.1){if(P.y>7.05)rgb*=starLit;else rgb=strand(rgb,P,1.07);}
  else {
   float ring=echo((radial-2.)*.097);
   vec3 lit=mix(C,C*lampHue+.14*bounce,.44*colorMix);
   rgb=mix(rgb,lit,.6)+lit*(ring*.17+pulse*.047-.12*quiet);
  }
 }else if(kind==2.){
  vec3 r=reflect(-V,n);
  rgb=C*(.36+.58*L+.23*r.y)+C*.45*pow(max(0.,1.-abs(r.y-.12)),9.);
  rgb+=vec3(.72,.85,1.)*pow(max(dot(l,r),0.),36.)+vec3(1.,.87,.57)*pow(max(dot(r,normalize(vec3(-.65,.53,.6))),0.),21.);
  rgb+=edge*.35;
 }else if(kind==3.){
  rgb=C*(L*.81+vec3(.044,.072,.116))+vec3(.075,.085,.105)*edge;
 }else if(kind==4.){
  rgb=C*(L+.08)+max(0.,n.y)*vec3(.02,.035,.048)+vec3(.1,.14,.15)*edge;
  rgb+=vec3(.08,.035,.015)*max(0.,1.-abs(radial-1.8)*.5)*max(0.,n.y+.2);
 }else if(kind==5.){
  float w=sin(P.y*82.+sin(P.x*4.)+sin(P.z*7.))*.021;
  float ao=smoothstep(.0,.085,min(ST.x,1.-ST.x))*smoothstep(.0,.135,min(ST.y,1.-ST.y));
  float wood=sin(P.y*362.+sin(P.y*45.)*3.+sin(4.*P.z+3.*P.x));
  rgb=rgb*(.81+.19*ao+w+.023*wood)+.014;
  rgb+=vec3(.22,.092,.023)*(1.-abs(n.y))*max(0.,1.-abs(P.y-1.23)*1.29)*smoothstep(4.,6.,radial);
 }
 if(kind!=1.){
  rgb=pow(max(rgb,vec3(0.)),vec3(1.065,1.078,1.05));
 }
 float grain=hash(gl_FragCoord.xy)-.5;
 rgb=mist(rgb,length(cameraPosition-P),P)+grain*.023;
 gl_FragColor=vec4(rgb,1.);
}
`;
  let solids = Array.from(
    { length: 6 },
    (_, k) =>
      new T.ShaderMaterial({
        uniforms: { ...lightingParams, kind: { value: k } },
        vertexShader: vert,
        fragmentShader: frag,
      }),
  );
  const geo = {},
    rgbCache = {};
  function color(code) {
    return (
      rgbCache[code] ??
      (rgbCache[code] = new T.Color().setHex(parseInt(code.replace(/^[^\da-f]/i, ''), 16), T.LinearSRGBColorSpace))
    );
  }
  function shape(name, fn) {
    return geo[name] ?? (geo[name] = fn());
  }
  let frame = mat(),
    batches = new Map(),
    soft = [],
    root = scene;
  function xf(x, y, z, ry = 0, rz = 0, rx = 0, s = 1) {
    let m = mat().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ'));
    m.scale(v(s, s, s));
    return m.setPosition(x, y, z);
  }
  function place(x, y, z, ry, fn, s = 1, rz = 0, rx = 0) {
    let old = frame;
    frame = old.clone().multiply(xf(x, y, z, ry, rz, rx, s));
    fn();
    frame = old;
  }
  function world(x, y, z) {
    return v(x, y, z).applyMatrix4(frame);
  }
  function add(g, c, m) {
    let kind = { '!': 1, '+': 2, '~': 3, '^': 4, '#': 5 }[c[0]] || 0,
      key = g.id + '_' + kind;
    if (!batches.has(key)) batches.set(key, { g, kind, parts: [] });
    batches.get(key).parts.push([mat().multiplyMatrices(frame, m), color(c)]);
  }
  function box(x, y, z, w, h, d, c, rz = 0, ry = 0, rx = 0) {
    add(
      shape('box', () => new T.BoxGeometry()),
      c,
      xf(x, y, z, ry, rz, rx).scale(v(w, h, d)),
    );
  }
  function ball(x, y, z, w, h, d, c, n = 10) {
    add(
      shape('s' + n, () => new T.SphereGeometry(1, n, Math.ceil(n * 0.67))),
      c,
      xf(x, y, z).scale(v(w, h, d)),
    );
  }
  function orb(x, y, z, r, c, n = 10) {
    ball(x, y, z, r, r, r, c, n);
  }
  function cyl(x, y, z, top, bottom, h, c, n = 12, rx = 0, rz = 0) {
    let t = +(top / bottom).toFixed(2);
    add(
      shape('c' + n + '/' + t, () => new T.CylinderGeometry(t, 1, 1, n)),
      c,
      xf(x, y, z, 0, rz, rx).scale(v(bottom, h, bottom)),
    );
  }
  function line(a, b, r, c, s = r, n = 7, square = false) {
    a = v(...a);
    b = v(...b);
    let dir = b.clone().sub(a),
      m = mat().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(Y, dir.clone().normalize()));
    let t = +(s / r).toFixed(2);
    add(
      square
        ? shape('box', () => new T.BoxGeometry())
        : shape('c' + n + '/' + t, () => new T.CylinderGeometry(t, 1, 1, n)),
      c,
      m.scale(v(r, dir.length(), r)).setPosition(a.lerp(b, 0.5)),
    );
  }
  function rod(a, b, w, c) {
    line(a, b, w, c, w, 4, true);
  }
  function ring(x, y, z, r, t, c, rx = 0, ry = 0, n = 28) {
    let a = +(t / r).toFixed(3);
    add(
      shape('ring' + a + '-' + n, () => new T.TorusGeometry(1, a, 7, n)),
      c,
      xf(x, y, z, ry, 0, rx).scale(v(r, r, r)),
    );
  }
  function trace(fn, n, r, c) {
    let a = fn(0);
    for (let i = 1; i <= n; i++) {
      let b = fn(i / n);
      line(a, b, r, c, r, 5);
      a = b;
    }
  }
  function glow(x, y, z, size, c = 'ff963e', amp = 0.65) {
    soft.push([world(x, y, z), size * frame.getMaxScaleOnAxis(), color(c), amp]);
  }
  function haze(arr) {
    let geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1));
    geo.instanceCount = arr.length;
    let a = [],
      b = [];
    for (let [p, size, c, i] of arr) {
      a.push(...p.toArray(), size);
      b.push(c.r * i, c.g * i, c.b * i);
    }
    geo.setAttribute('cen', new T.InstancedBufferAttribute(new Float32Array(a), 4));
    geo.setAttribute('tint', new T.InstancedBufferAttribute(new Float32Array(b), 3));
    let material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: lightingParams,
      vertexShader: `
 ${tintLights}
 attribute vec4 cen,tint;varying vec2 st;varying vec3 tintV;void main(){
 vec4 p=modelViewMatrix*vec4(cen.xyz,1.);st=position.xy*2.;tintV=tint.rgb;
 if(length(cen.xz)<3.7&&cen.y>1.1&&cen.w<1.39)tintV=strand(tint.rgb,cen.xyz,tint.r);
 else tintV*=mix(vec3(1.),lampHue*1.22,.36*colorMix)*(1.+.08*pulse-.21*daylight);
 p.xy+=position.xy*cen.w;p.z+=min(cen.w*.09,.26);gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec2 st;varying vec3 tintV;void main(){float r=length(st);float f=pow(max(0.,1.-r),3.);gl_FragColor=vec4(tintV*f*.70,1.);}`,
    });
    let o = new T.Mesh(geo, material);
    o.frustumCulled = false;
    o.renderOrder = 4;
    root.add(o);
    return o;
  }
  function finish() {
    for (let { g, kind, parts } of batches.values()) {
      let mesh = new T.InstancedMesh(g, solids[kind], parts.length);
      parts.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c);
      });
      mesh.frustumCulled = false;
      root.add(mesh);
    }
    batches.clear();
    if (soft.length) haze(soft);
    soft.length = 0;
  }
  function panelTex(ctx, x, y, z, w, h, transparent = false) {
    let tex = ctex(ctx),
      o = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ map: tex, transparent, depthWrite: !transparent }),
      );
    o.applyMatrix4(frame.clone().multiply(xf(x, y, z)));
    root.add(o);
    return tex;
  }
  const snow = '~d9ebff',
    fresh = '~edf4ff',
    dark = '262639',
    iron = '+374157',
    gold = '+f7b747',
    wood = '#82432b',
    wine = '#b32634',
    fir = '^103f39',
    pine = '^195344',
    light = '!ffdb85';

  // Shaped snow overhangs, ridged gables and contact shadows.
  function skirt(tier) {
    const pos = [],
      idx = [],
      n = 60,
      m = 8;
    const rings = [
      [0.018, 1],
      [0.21, 0.68],
      [0.53, 0.34],
      [0.96, 0.072],
      [1, 0.028],
      [0.963, 0],
      [0.76, 0.012],
      [0.014, 0.14],
    ];
    for (let j = 0; j < m; j++) {
      for (let k = 0; k < n; k++) {
        let a = (k * tau) / n,
          f = 0.5 + 0.5 * cos(a * 10),
          wave = sin(3 * a + tier) * 0.035 + sin(a * 5 + 2 * tier) * 0.031;
        let [r, y] = rings[j];
        r *= 1 + wave + (0.095 * f - 0.05) * Math.min(1, 0.2 * j);
        y += (f * 0.077 + wave) * Math.min(1, 0.28 * j);
        pos.push(sin(a) * r, y, cos(a) * r);
        if (j === 0) continue;
        let a0 = (j - 1) * n + k,
          a1 = (j - 1) * n + ((k + 1) % n);
        idx.push(a0, a0 + n, a1, a1, a0 + n, a1 + n);
      }
    }
    let g = new T.BufferGeometry();
    g.setIndex(idx);
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  }
  function taper(x, y, z, r, h, j, c) {
    add(
      shape('skirt' + j, () => skirt(j)),
      c,
      xf(x, y, z, j * 0.47).scale(v(r, h, r)),
    );
  }
  function gable(w, h, d, y, wall) {
    let g = shape('gable', () => {
      let p = new T.Shape();
      p.moveTo(-0.5, 0);
      p.lineTo(0.5, 0);
      p.lineTo(0, 1);
      p.closePath();
      return new T.ExtrudeGeometry(p, { depth: 1, bevelEnabled: false });
    });
    add(g, wall, xf(0, y, -d / 2).scale(v(w, h, d)));
  }
  function trainShade(n) {
    let c = canvas(128, 64);
    gradient(c, 64, 32, 64, 32, [
      [0, '#050e22ec'],
      [0.54, '#061121a8'],
      [1, '#0b122600'],
    ]);
    let m = new T.Mesh(
      new T.PlaneGeometry(n + 0.59, 1.15),
      new T.MeshBasicMaterial({ map: ctex(c), transparent: true, depthWrite: false }),
    );
    m.rotation.x = -pi / 2;
    m.position.y = 0.011;
    root.add(m);
  }
  function footpath() {
    for (let k of [-1, 1]) {
      for (let i = 0; i < 19; i++) {
        let x = k * (2 + sin(0.34 * i) * 0.82 + (i % 2 ? -0.118 : 0.125)),
          z = 5.55 + i * 0.315;
        floor.save();
        floor.translate(x, z);
        floor.rotate(k * (0.66 * cos(i * 0.34) + rn(-0.08, 0.08)));
        gradient(floor, 0, 0, 0.104, 0.188, [
          [0, '#26395678'],
          [0.55, '#304d7855'],
          [0.83, '#dce8f948'],
          [1, '#5b699300'],
        ]);
        floor.restore();
      }
    }
  }
  function copperBell() {
    place(0, 6.8, 1.14, 0, () => {
      box(0, 0.0, 0.031, 0.85, 0.63, 0.58, wood);
      box(0, 0.014, 0.33, 0.666, 0.51, 0.098, '181f31');
      for (let k of [-1, 1]) box(k * 0.388, 0.012, 0.36, 0.068, 0.581, 0.112, gold);
      cyl(0, 0.027, 0.425, 0.094, 0.18, 0.335, gold);
      cyl(0, -0.117, 0.425, 0.156, 0.217, 0.079, gold);
      orb(0, -0.163, 0.43, 0.061, '!ffbd53');
      for (let k of [-1, 1]) {
        box(k * 0.248, 0.401, 0.048, 0.664, 0.12, 0.805, wood, -k * 0.57);
        box(k * 0.258, 0.48, 0.048, 0.718, 0.091, 0.82, snow, -k * 0.57);
      }
      box(0, -0.297, 0.125, 1, 0.081, 0.691, snow);
      glow(0, 0.046, 0.466, 1.52, 'ffb244', 0.43);
    });
  }
  function shopTrim(w, h) {
    for (let k of [-1, 1]) {
      let s = k * (w * 0.25 + 0.148),
        y = h * 0.201;
      for (let i = 0; i < 3; i++) {
        let X = s + (i - 1) * 0.293;
        cyl(X, y - 0.181, 0.347, 0.086, 0.078, 0.12, '#ad4129', 8);
        cyl(X, y - 0.012, 0.343, 0, 0.131, 0.288, '195340', 9);
        cyl(X, y + 0.077, 0.343, 0, 0.094, 0.227, '246046', 9);
        orb(X, y + 0.18, 0.343, 0.032, '!ffd07b', 7);
      }
      box(s, y - 0.246, 0.339, 0.949, 0.043, 0.132, wood);
    }
  }
  function blinkBorder(x, y, z, r) {
    for (let k = 0; k < 8; k++) {
      let a = (tau * k) / 8;
      orb(x + r * sin(a), y + r * cos(a), z, 0.027, '!ffdb85', 5);
      glow(x + r * sin(a), y + r * cos(a), z, 0.26, 'ffad43', 0.48);
    }
  }

  // Static pavement is painted once. Buildings, lamps and drifts add their contact shadows before upload.
  const floor = canvas(2048, 2048),
    fs = 2048 / 38,
    smokestacks = [];
  function pavement() {
    const c = floor;
    c.translate(1024, 1024);
    c.scale(fs, fs);
    c.fillStyle = '#748cb6';
    c.fillRect(-19, -19, 38, 38);
    let cloud = (x, y, w, h, col) =>
      gradient(c, x, y, w, h, [
        [0, col],
        [1, col.slice(0, 7) + '00'],
      ]);
    for (let i = 0; i < 2400; i++)
      cloud(rn(-16, 16), rn(-16, 16), rn(0.15, 2), rn(0.2, 1.1), choose(['#d6eaff4a', '#344c8a27']));
    // Stonework under a light dusting of snow.
    dot(c, 0, 0, 5.23, '#465171');
    for (let r = 2.15; r < 5.19; r += 0.205) {
      let n = Math.floor((tau * r) / 0.415);
      c.save();
      c.rotate(r * 8);
      for (let i = 0; i < n; i++) {
        c.rotate(tau / n);
        let w = rn(0.369, 0.406);
        c.fillStyle = choose(['#627496', '#58688b', '#697c9c', '#64779c', '#7382a1', '#545f7b']);
        c.beginPath();
        c.roundRect(-w / 2, r - 0.094, w, 0.19, 0.042);
        c.fill();
        c.fillStyle = '#e1e8ff38';
        c.fillRect(-0.162, r - 0.083, 0.31, 0.013);
      }
      c.restore();
    }
    for (let i = 0; i < 1150; i++) {
      let a = rn(0, tau),
        r = rand() < 0.72 ? rn(4.86, 5.42) : rn(2.3, 5.18);
      cloud(r * cos(a), r * sin(a), rn(0.12, 0.6), rn(0.1, 0.48), '#c5dbf579');
    }
    for (let i = 0; i < 81000; i++) {
      c.fillStyle = choose(['#11265714', '#ffffff39', '#c6c6d21a']);
      c.fillRect(rn(-12, 12), rn(-12, 12), rn(0.01, 0.043), rn(0.01, 0.04));
    }
  }
  pavement();
  function shadow(x, z, w, h, amount = 0.66) {
    let p = world(x, 0, z),
      sc = frame.getMaxScaleOnAxis();
    gradient(floor, p.x, p.z, w * sc, h * sc, [
      [0, 'rgba(12,21,54,' + amount + ')'],
      [0.49, 'rgba(24,32,76,' + amount * 0.74 + ')'],
      [1, '#19255100'],
    ]);
  }
  function pool(x, z, w, h, a = 1) {
    let p = world(x, 0, z);
    gradient(floor, p.x, p.z, w, h, [
      [0, 'rgba(255,210,124,' + a + ')'],
      [0.3, 'rgba(255,181,87,' + a * 0.72 + ')'],
      [0.6, 'rgba(255,148,56,' + a * 0.31 + ')'],
      [1, '#ff7f2e00'],
    ]);
  }
  function ground() {
    footpath();
    let f = new T.Mesh(
      new T.PlaneGeometry(38, 38),
      new T.ShaderMaterial({
        uniforms: { ...lightingParams, map: { value: ctex(floor) } },
        vertexShader:
          'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 st;
uniform sampler2D map;
uniform vec3 reflection;
${tintLights}
void main(){
 vec2 p=(st-.5)*vec2(38.,-38.);
 vec3 paper=texture2D(map,st).rgb;
 float r=length(p);
 float lamp=exp(-.35*dot(abs(p)-vec2(5.1,2.77),abs(p)-vec2(5.1,2.77)));
 vec3 c=paper*(1.+(bounce-vec3(.765,.84,1.))*.58+vec3(.30,.24,.16)*daylight);
 c+=lampHue*(lamp*(.055+.09*pulse)+echo((r-2.)*.105)*.073);
 vec2 ahead=reflection.xz+.29*vec2(reflection.z,-reflection.x);
 vec2 q=p-ahead;
 c+=vec3(.24,.135,.037)*exp(-1.25*dot(q,q));
 gl_FragColor=vec4(c,1.);
}`,
      }),
    );
    f.rotation.x = -pi / 2;
    scene.add(f);
    box(0, -0.21, 0, 120, 0.37, 120, snow);
  }
  function drift(x, z, w, h, d) {
    ball(x, -0.04, z, w, h, d, choose([snow, snow, fresh]), 10);
    shadow(x, z, w * 1.45, d * 1.45, 0.32);
  }
  function wreath(x, y, z, r) {
    ring(x, y, z, r, r * 0.27, fir, 0, 0, 20);
    for (let i = 0; i < 19; i++) {
      let a = (tau * i) / 19;
      orb(x + cos(a) * r, y + r * sin(a), z + r * 0.17, r * rn(0.21, 0.32), choose([fir, pine, '^267051']), 6);
      if (i % 2 === 0) orb(x + cos(a) * r, y + r * sin(a), z + r * 0.45, r * 0.115, i % 4 ? gold : '!f64525', 6);
    }
    bow(x, y - r * 0.82, z + 0.53 * r, r * 0.65);
  }
  function bow(x, y, z, r) {
    for (let s of [-1, 1]) {
      line([x, y, z], [x + s * r, y + 0.35 * r, z], 0.14 * r, 'c21228', r * 0.46, 7);
      box(x + s * 0.43 * r, y - 0.53 * r, z, r * 0.38, 1.23 * r, 0.13 * r, 'c91a2b', s * 0.51);
    }
    orb(x, y, z + 0.08 * r, 0.32 * r, '+ff4340');
  }
  function garland(x, y, z, w, d, n, green = true) {
    let pos = (t) => [x + w * (t - 0.5), y - 4 * d * t * (1 - t), z];
    trace(pos, 12, green ? 0.052 : 0.017, green ? fir : '48312d');
    if (green)
      for (let i = 0; i < 2 * n; i++) {
        let [X, Y] = pos(i / (2 * n));
        ball(X, Y, z, 0.102, 0.077, 0.078, choose([pine, fir, '^31684d']), 6);
      }
    for (let i = 0; i <= n; i++) {
      let [X, Y] = pos(i / n),
        Z = z + 0.076;
      orb(X, Y - 0.035, Z, 0.04, i % 5 === 4 ? '!ff6630' : '!fff3ab', 7);
      glow(X, Y - 0.03, Z, 0.41, 'ff9632', 0.78);
    }
  }
  function flue(x, y, z, w) {
    box(x, y, z, w, 1.47, w, '#8e493e');
    for (let b of [0, 0.38, 0.62]) box(x, y + b, z, w + 0.08, 0.088, w + 0.08, '#653a36');
    box(x, y + 0.74, z, w + 0.15, 0.12, w + 0.15, snow);
    box(x, y + 0.815, z, w * 0.64, 0.03, w * 0.64, '313046');
    smokestacks.push(world(x, y + 0.84, z));
  }
  function roof(w, d, y, h, c, lights = true) {
    let half = w / 2 + 0.29,
      a = Math.atan2(h, half),
      s = Math.hypot(h, half),
      front = d * 0.5 + 0.345;
    for (let k of [-1, 1]) {
      place(
        (half * k) / 2,
        y + h * 0.5,
        0,
        0,
        () => {
          box(0, 0, 0, s, 0.23, front * 2, c);
          box(0, 0.174, 0, s + 0.065, 0.175, front * 2 + 0.075, snow);
          box(0, -0.03, front, s + 0.08, 0.29, 0.089, '#683431');
          box(0, 0.029, front + 0.05, s + 0.07, 0.052, 0.018, 'e1b67f');
          if (lights)
            for (let i = 0; i <= s * 5; i++) {
              let X = -s / 2 + i * 0.2;
              if (i % 2 === 0) {
                orb(X, -0.115, front + 0.066, 0.038, '!fff1ad', 6);
                glow(X, -0.111, front + 0.077, 0.4, 'ff9c30', 0.82);
              }
              ball(X, 0.214, front + 0.025, rn(0.13, 0.21), rn(0.058, 0.126), 0.088, snow, 6);
            }
          if (lights)
            for (let i = -front; i < front; i += 0.24) {
              let xx = k * s * 0.5;
              ball(xx, 0.17, i, 0.105, 0.117, 0.22, snow, 7);
              cyl(xx, 0.02, i, 0.036, 0.008, rn(0.16, 0.52), snow, 5);
              if (rand() > 0.46) {
                orb(xx + k * 0.06, -0.104, i, 0.042, '!ffd67e', 6);
                glow(xx + k * 0.06, -0.092, i, 0.45);
              }
            }
        },
        1,
        -k * a,
      );
    }
    box(0, y + h + 0.21, 0, 0.36, 0.19, 2 * front + 0.05, snow);
  }
  function glass(x, y, z, w, h, shutters, detail = true) {
    let trim = '#51272a';
    box(x, y, z, w + 0.18, h + 0.21, 0.112, trim);
    box(x, y, z + 0.062, w + 0.076, h + 0.075, 0.038, 'e5b775');
    box(x, y, z + 0.091, w, h, 0.02, choose(['!ffb74f', '!ffce77', '!ffd276']));
    box(x, y + 0.12 * h, z + 0.103, w * 0.89, h * 0.67, 0.009, '!ffdb80');
    for (let k of [-1, 1]) {
      box(x + k * w * 0.5, y, z + 0.128, 0.056, h + 0.07, 0.08, trim);
      box(x, y + k * h * 0.5, z + 0.119, w + 0.064, 0.056, 0.076, trim);
      if (shutters) {
        let x1 = x + k * (w * 0.68 + 0.095);
        box(x1, y, z + 0.043, w * 0.32, h + 0.11, 0.076, '#284c4e');
        for (let l of [-1, 1]) box(x1, y + h * 0.31 * l, z + 0.09, w * 0.32, 0.056, 0.037, '#142e39');
      }
    }
    for (let j = 1; j < Math.ceil(w / 0.5); j++)
      box(x + w * (-0.5 + j / Math.ceil(w / 0.5)), y, z + 0.131, 0.036, h, 0.034, trim);
    box(x, y + 0.11 * h, z + 0.13, w, 0.045, 0.042, trim);
    box(x, y - h / 2 - 0.055, z + 0.084, w + 0.252, 0.087, 0.29, trim);
    if (detail) {
      box(x, y - h / 2, z + 0.188, w + 0.2, 0.065, 0.117, snow);
      if (w > 1)
        for (let i = -0.38; i < 0.39; i += 0.137) {
          let hh = rn(0.12, 0.31);
          box(x + i * w, y - h * 0.5 + hh * 0.5, z + 0.138, 0.141, hh, 0.12, choose([wood, wine, '296754']));
        }
    }
    glow(x, y, z + 0.2, w * 2.76, 'ff8017', 0.52);
  }
  function sign(x, y, z, w, h, text, bg) {
    box(x, y, z, w + 0.14, h + 0.11, 0.115, wood);
    let c = canvas(1024, 192);
    c.fillStyle = bg;
    c.fillRect(0, 0, 1024, 192);
    c.strokeStyle = '#e3ae6e';
    c.lineWidth = 5;
    c.strokeRect(9, 9, 1006, 174);
    c.textAlign = 'center';
    c.fillStyle = '#fff1c4';
    c.font = 'bold 115px Georgia,serif';
    c.fillText(text, 512, 137, 846);
    for (let x of [55, 969]) star2(c, x, 96, 24, '#f7c380');
    panelTex(c, x, y, z + 0.063, w, h).colorSpace = T.SRGBColorSpace;
  }
  function house(x, z, rot, w, d, h, gh, wall, trim, shop = '', far = false) {
    place(x, 0, z, rot, () => {
      const a = w / 2,
        b = d / 2;
      shadow(0, 0, w * 0.93, d, 0.83);
      box(0, h * 0.5, 0, w, h, d, wall);
      gable(w, gh, d, h, wall);
      box(0, 0.26, 0, w + 0.105, 0.52, d + 0.08, '#564450');
      for (let y of [h * 0.5, h - 0.09]) box(0, y, 0, w + 0.11, 0.148, d + 0.12, trim);
      for (let k of [-1, 1])
        for (let j of [-1, 1]) box(k * (a - 0.05), h * 0.5, j * (b - 0.046), 0.173, h, 0.179, trim);
      if (!far) for (let i = 1; i < h / 0.225; i++) box(0, 0.225 * i, 0, w + 0.018, 0.015, d + 0.016, trim);
      roof(w, d, h, gh, '#3e3941', !far);
      if (!far || rand() < 0.38) flue(w * 0.27, h + gh * 0.69, -d * 0.21, 0.49);
      if (far) {
        for (let i of [-1, 1])
          for (let j = 1; j <= 2; j++) glass(i * w * 0.234, h * (j * 0.48 - 0.18), b, 0.73, 0.83, false, false);
        return;
      }
      place(0, 0, b + 0.02, 0, () => {
        let hc = h * 0.5;
        for (let k of [-1, 1]) glass(k * w * 0.27, h * 0.746, 0.016, 0.72, 1.03, true);
        for (let k of [-1, 0, 1])
          box(k * w * 0.28, h + 0.195 * gh, 0, 0.107, (k === 0 ? 0.92 : 0.37) * gh, 0.115, trim);
        let r = 0.39;
        cyl(0, h + 0.36 * gh, 0.072, 0.52, 0.52, 0.158, trim, 20, pi / 2);
        cyl(0, h + 0.36 * gh, 0.163, r, r, 0.036, '!ffce63', 28, pi / 2);
        for (let i = 0; i < 2; i++) box(0, h + 0.36 * gh, 0.202, 0.069, r * 2, 0.04, trim, (i * pi) / 2);
        blinkBorder(0, h + 0.36 * gh, 0.208, r + 0.095);
        ring(0, h + 0.36 * gh, 0.197, r + 0.016, 0.041, 'ebc387');
        glow(0, h + 0.36 * gh, 0.217, 2.2, 'ff9027', 0.58);
        if (shop) {
          shopTrim(w, h);
          box(0, hc * 0.48, 0.068, w - 0.25, hc * 0.95, 0.173, trim);
          let win = (w - 1.7) * 0.48;
          for (let k of [-1, 1]) glass(k * (win * 0.5 + 0.64), hc * 0.425, 0.152, win, hc * 0.534, false);
          let col = shop === 'NOËL' ? '#a3222d' : '#155256';
          box(0, 0.9, 0.199, 1.02, 1.8, 0.117, col);
          glass(0, 1.19, 0.253, 0.59, 0.84, false);
          orb(0.37, 0.77, 0.31, 0.055, gold);
          sign(0, hc * 0.994, 0.235, 2.54, 0.415, shop, col === '#a3222d' ? '#85212a' : '#113537');
          for (let i = 0; i < 18; i++) {
            let xx = ((i - 8.5) * (w + 0.15)) / 18;
            let C = i % 2 ? 'ffe7ae' : col;
            box(xx, hc * 0.794, 0.424, (w + 0.15) / 18, 0.067, 0.677, C, 0, 0, 0.28);
            box(xx, hc * 0.794 - 0.148, 0.73, (w + 0.15) / 18, 0.155, 0.043, C);
            ball(xx, hc * 0.794 - 0.216, 0.733, (w + 0.15) / 36, 0.082, 0.037, C, 8);
            ball(xx, hc * 0.794 + 0.128, 0.42, 0.244, 0.074, 0.31, snow, 7);
          }
          pool(0, 1.29, 3.86, 2.93, 0.84);
        } else {
          for (let k of [-1, 1]) glass(k * w * 0.302, 1.17, 0, 0.81, 1.12, true);
          box(0, 1, 0.117, 0.96, 2, 0.19, trim);
          glass(0, 1.31, 0.21, 0.59, 0.79, false);
          wreath(0, 1.19, 0.41, 0.31);
          pool(0, 0.9, 2.95, 2.11, 0.66);
        }
        let gy = shop ? hc + 0.58 : hc + 0.19;
        for (let k of [-1, 1]) garland(k * w * 0.25, gy, 0.229, w * 0.5 - 0.11, 0.218, 10);
        wreath(0, h * 0.733, 0.187, 0.43);
        for (let k of [-1, 1]) bow(k * (a - 0.092), gy, 0.29, 0.189);
        box(0, 0.085, 0.36, 1.44, 0.174, 0.73, '655361');
      });
      for (let k of [-1, 1])
        place(a * k, 0, 0, (k * pi) / 2, () => {
          for (let i of [-1, 1]) for (let y of [1.19, h * 0.755]) glass(i * d * 0.245, y, 0, 0.74, 1.04, false);
          garland(0, h - 0.2, 0.145, d * 0.93, 0.249, 13);
          pool(0, 1, 1.62, 2.42, 0.54);
        });
      for (let i of [-1, 1]) {
        drift(i * a, b, 0.72, 0.34, 0.58);
        drift(i * a, 0, 0.51, 0.39, b);
      }
    });
  }
  function clockTower(x, z) {
    place(x, 0, z, 0.2, () => {
      copperBell();
      let y = 6.32,
        r = 1.16;
      box(0, y / 2, 0, 2 * r, y, 2 * r, 'd5976e');
      for (let k of [-1, 1]) for (let j of [-1, 1]) box(k * 1.105, y / 2, j * 1.105, 0.187, y, 0.187, '#824739');
      for (let i = 0; i < 4; i++)
        place(0, 0, 0, (i * pi) / 2, () => {
          place(0, y - 1.35, r + 0.09, 0, () => {
            cyl(0, 0, 0, 0.87, 0.87, 0.2, wood, 36, pi / 2);
            cyl(0, 0, 0.102, 0.752, 0.752, 0.028, '!ffe49a', 36, pi / 2);
            ring(0, 0, 0.161, 0.762, 0.054, gold);
            for (let i = 0; i < 12; i++) {
              let a = (i * pi) / 6;
              box(0.625 * sin(a), 0.625 * cos(a), 0.148, 0.047, 0.127, 0.036, wood, -a);
            }
            for (let [a, l] of [
              [0.3, 0.54],
              [-1.24, 0.35],
            ])
              rod([0, 0, 0.181], [sin(a) * l, cos(a) * l, 0.181], 0.057, dark);
            orb(0, 0, 0.22, 0.076, gold);
            glow(0, 0, 0.33, 3.5, 'ffb147', 0.48);
          });
          for (let k of [-1, 1]) glass(k * 0.47, 2.54, r, 0.45, 1.34, false);
          garland(0, 4.2, r + 0.08, 2.28, 0.29, 11);
        });
      for (let [dh, w, c] of [
        [-2.55, 2.57, wood],
        [-0.16, 2.73, wood],
        [0, 2.98, snow],
      ])
        box(0, y + dh, 0, w, 0.18, w, c);
      place(0, y, 0, pi / 4, () => {
        cyl(0, 1.758, 0, 0.116, 2.01, 3.53, '#264360', 4);
        cyl(0, 0.243, 0, 1.853, 2.126, 0.39, snow, 4);
        for (let i = 0; i < 4; i++) {
          let a = (i * pi) / 2;
          line([2.017 * sin(a), 0.18, 2.017 * cos(a)], [0.098 * sin(a), 3.57, 0.098 * cos(a)], 0.067, snow);
        }
      });
      cyl(0, y + 3.8, 0, 0.037, 0.088, 0.92, gold);
      orb(0, y + 3.57, 0, 0.215, gold);
      orb(0, y + 4.21, 0, 0.101, '!ffdd8a');
      glow(0, y + 4.21, 0, 1);
    });
  }
  function firTree(x, z, h, w, detail = true) {
    place(x, 0, z, rn(0, tau), () => {
      if (detail) shadow(0, 0, w * 1.8, w * 1.72);
      cyl(0, 0.52, 0, 0.114, 0.15, 1.05, wood, 6);
      let n = detail ? 5 : 4;
      for (let i = 0; i < n; i++) {
        let r = w * (1 - (0.73 * i) / (n - 1)),
          y = h * (0.153 + (0.586 * i) / (n - 1)),
          hh = Math.min(h - y, h * 0.44);
        let col = choose(['^103237', '^0e3236', '^143e40', '^1c4143']);
        if (detail) {
          hh = h * (i === 4 ? 0.262 : 0.269);
          taper(0, y, 0, r, 0.688 * hh, i, col);
          taper(0, y + 0.119 * hh, 0, r * 0.987, 0.897 * hh, i, snow);
          if (i === 0) drift(0, 0, w * 0.59, 0.232, w * 0.57);
        } else {
          cyl(0, y + hh * 0.5, 0, 0, r * 0.91, hh, col, 9);
          cyl(0, y + hh * 0.618, 0, 0, r * 0.895, hh * 0.79, '~7289ad', 9);
        }
      }
    });
  }
  function village() {
    clockTower(-5.51, -8.05);
    // The open space inside the railway is reserved for the tree and parcels.
    house(-8.41, -0.82, 0.076, 4.73, 4.21, 4.6, 2.18, '#cf7648', '#602930', 'NOËL');
    house(8.45, -0.63, -0.88, 4.84, 4.22, 4.24, 2.57, '#ad3d39', '#532a2d', 'BAKERY');
    house(5.67, -7.74, -0.28, 4.26, 3.71, 4.13, 2.27, '#e2ad79', '#693931');
    house(-10.07, -7.48, 0.62, 4.14, 4.29, 4.34, 2.19, '#8a4441', '#563135');
    for (let i of [-1, 1]) house(11.2 * i, 6.8, -i * 1.18, 5.55, 3.8, 4.71, 2.17, '#416460', '#252c33', 'CAFÉ');
    for (let i = -4; i <= 4; i++)
      house(
        i * 5.41,
        -15.07 + rn(-0.57, 0.56),
        rn(-0.3, 0.3),
        4.07,
        3.69,
        rn(3.5, 5.7),
        rn(1.7, 2.4),
        choose(['#954237', '#ce8054', '#996c57']),
        '#60302e',
        '',
        true,
      );
    for (let [x, z, h, w] of [
      [-4.87, -3.58, 3.65, 1.01],
      [4.91, -3.82, 4.26, 1.13],
      [-2.85, -7.31, 4.62, 1],
      [2.67, -8.2, 6.16, 1.14],
      [-9.61, 3.24, 6.39, 1.31],
      [9.63, 3.4, 6.54, 1.31],
      [7.93, 4.63, 3.41, 0.81],
      [-7.98, 4.62, 3.51, 0.81],
      [-7.69, -5.24, 6.87, 1.04],
      [9.47, -5.21, 7.69, 1.33],
    ])
      firTree(x, z, h, w);
    for (let i = 0; i < 160; i++) firTree(rn(-35, 35), rn(-38, -20), rn(3, 8.4), rn(1.24, 2.47), false);
  }

  const bulbs = [],
    bulbFlares = [];

  function gemStar(x, y, z, r) {
    let obj = new T.Group();
    obj.position.set(x, y, z);
    scene.add(obj);
    let pts = [];
    for (let i = 0; i < 10; i++) {
      let a = (tau * i) / 10,
        R = r * (i % 2 === 0 ? 1 : 0.48);
      pts.push([R * sin(a), R * cos(a), 0]);
    }
    let pos = [],
      cols = [];
    for (let i = 0; i < 10; i++) {
      let a = pts[i],
        b = pts[(i + 1) % 10];
      pos.push(...a, ...b, 0, 0, 0.32 * r);
      cols.push(...(i % 2 ? [1, 0.61, 0.14] : [1, 0.94, 0.54]), 1, 0.82, 0.29, 1, 1, 0.91);
      line([x + a[0], y + a[1], z], [x + b[0], y + b[1], z], r * 0.031, '!fff1a5');
    }
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    let o = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
    obj.add(o);
    bulbs.push(o);
    bulbFlares.push([v(x, y, z + 0.16), 3.38, color('ffbe5d'), 0.87]);
    cyl(0, y - 0.48, 0, 0.041, 0.056, 0.65, gold);
    for (let i = 0; i < 10; i++) {
      let a = (tau * (i + 0.5)) / 10,
        d = 0.66;
      line([sin(a) * d, y + cos(a) * d, z - 0.01], [sin(a) * 0.77, y + cos(a) * 0.77, z - 0.01], 0.012, '!ffda79');
    }
  }
  function boughGeometry(j) {
    let p = [],
      n = 10,
      k = 7;
    for (let i = 0; i <= n; i++) {
      let u = i / n;
      for (let s = 0; s < k; s++) {
        let a = (tau * s) / k;
        let w = 0.13 + 0.89 * sin(pi * (0.115 + 0.882 * u)) ** 0.8;
        let cx = w * 0.235 * sin(a) * (i % 2 ? 0.83 : 1),
          cy = w * 0.153 * cos(a);
        p.push(
          cx,
          cy + 0.37 * (1 - u) ** 2 - 0.12 * u + 0.12 * Math.max(0, u - 0.71) ** 2 * 8 + 0.015 * sin(i * 2 + j + s),
          u - (i % 2 === 1 ? 0.036 : 0),
        );
      }
    }
    let idx = [];
    for (let i = 0; i < n; i++)
      for (let s = 0; s < k; s++) {
        let a = i * k + s,
          b = i * k + ((s + 1) % k);
        idx.push(a, a + k, b, b, a + k, b + k);
      }
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  function bough(x, y, z, a, len, w, h, c, tilt) {
    let j = Math.floor(rn(0, 4));
    add(
      shape('b' + j, () => boughGeometry(j)),
      c,
      xf(x, y, z, a, rn(-0.14, 0.14), tilt).scale(v(w, h, len)),
    );
  }
  function firRadius(y) {
    return 0.26 + (7.19 - y) * 0.503;
  }
  function tree() {
    shadow(0, 0, 4.66, 4.06, 0.98);
    pool(0, 1.9, 3.8, 2.8, 0.71);
    cyl(0, 0.15, 0, 1.96, 2.07, 0.29, '#713734', 48);
    cyl(0, 0.319, 0, 2, 2.03, 0.134, fresh, 48);
    ring(0, 0.218, 0, 2, 0.05, gold, pi / 2, 0, 56);
    cyl(0, 1.53, 0, 0.18, 0.386, 3.1, wood);
    for (let j = 0; j < 10; j++) {
      let y = 1.46 + j * 0.606,
        rad = firRadius(y),
        n = 10 + Math.ceil(rad * 4.55),
        len = rad * 0.79 + 0.12,
        h = 0.84 + rad * 0.44;
      cyl(0, y + 0.585, 0, 0.16 * rad, 0.91 * rad, 1.71, '^0a302b', n);
      for (let i = 0; i < n; i++) {
        let a = (i * tau) / n + j * 1.65,
          X = sin(a),
          Z = cos(a),
          Y = y + rn(-0.095, 0.095),
          l = len * rn(0.92, 1.073),
          w = (rad / n) * 18.8;
        let b = rad * 0.19;
        bough(X * b, Y, Z * b, a, l, w, h, choose(['^105644', '^114a3b', '^104432', '^115344']), 0.051);
        for (let s of [-1, 0, 1]) {
          let t = a + s * 0.4,
            dx = X * l * 0.392 + s * 0.062 * w * Z,
            dz = Z * l * 0.392 - s * 0.062 * w * X;
          let sz = l * rn(0.47, 0.67),
            H = Y + 0.123 + rn(0.01, 0.116),
            W = w * 0.54;
          bough(
            X * b + dx,
            H,
            Z * b + dz,
            t,
            sz,
            W,
            h * 0.57,
            choose(['^205938', '^18634a', '^116143', '^1b5134']),
            0.105,
          );
          if (rand() < 0.69)
            bough(
              X * b + dx,
              H + 0.083 * h,
              Z * b + dz,
              t,
              sz * 0.97,
              W * 0.9,
              h * 0.34,
              choose([snow, snow, fresh]),
              0.13,
            );
        }
      }
    }
    cyl(0, 6.989, 0, 0.04, 0.389, 0.9, fir);
    // Scalloped chains of tiny warm lamps around the branches.
    for (let i = 0; i < 6; i++) {
      let y = 1.759 + 0.941 * i,
        R = firRadius(y),
        k = Math.round(4 + R),
        off = i * 1.67;
      let pt = (t) => {
        let a = t * tau,
          h = y + 0.215 * cos(a * k + off),
          r = firRadius(h) + 0.128;
        return [sin(a) * r, h, cos(a) * r];
      };
      let N = Math.round(26 * R + 11);
      trace(pt, N, 0.018, '+bf8126');
      for (let j = 0; j < N; j++) {
        let [x, h, z] = pt(j / N);
        let r = j % 3 ? 0.047 : 0.067;
        orb(x, h, z, r, '!ffd770', 7);
        glow(x, h, z, r * 9, 'ff8b22', 0.61);
        if (j % 2 === 0) glow(x, h, z, r * 20, 'ff8022', 0.24);
      }
      let pt2 = (t) => {
        let [x, h, z] = pt(t);
        return [x * 0.98, h - 0.089, z * 0.98];
      };
      if (i % 2 === 0) trace(pt2, N, 0.012, gold);
    }
    // Individually hung blown-glass ornaments.
    for (let i = 0; i < 112; i++) {
      let y = rn(1.49, 6.93),
        r = firRadius(y) + 0.097,
        a = i * 2.39996,
        x = sin(a) * r,
        z = cos(a) * r,
        R = rn(0.073, 0.154);
      line([x, y, z], [x * 0.86, y + 0.302, z * 0.86], 0.008, gold);
      cyl(x, y + R, z, 0.038, 0.046, 0.062, gold, 7);
      orb(x, y, z, R, choose(['+f51323', '+e4212b', '+ffb123', '+ffd055', '+ffebbd', '+bd1326']), 11);
    }
    gemStar(0, 7.77, 0.055, 0.686);
    for (let [bx, by] of LEDS.slice(1)) {
      let y = 1.76 + (by - 39.8) * 0.117,
        x = bx * 0.087,
        r = Math.max(firRadius(y) + 0.22, Math.abs(x) + 0.167),
        z = sq(r * r - x * x),
        p = v(x, y, z);
      let radius = 0.163;
      let o = new T.Mesh(
        new T.SphereGeometry(radius, 20, 14),
        new T.ShaderMaterial({
          uniforms: { rgb: { value: new T.Color() } },
          vertexShader:
            'varying vec3 N,V;void main(){N=normal;V=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader:
            'uniform vec3 rgb;varying vec3 N,V;void main(){vec3 n=normalize(N);float l=max(0.,dot(n,normalize(V)));float w=pow(l,3.);float q=pow(max(0.,dot(n,normalize(vec3(-.52,.62,.65)))),24.);float i=max(max(rgb.r,rgb.g),rgb.b);gl_FragColor=vec4(rgb*(.67+.38*w+.15*n.y)+i*(.28*w+.6*q)+.09*(1.-l),1.);}',
        }),
      );
      o.position.copy(p);
      scene.add(o);
      bulbs.push(o);
      cyl(x, y + radius, z, 0.057, 0.074, 0.092, gold, 9);
      ring(x, y + radius + 0.061, z, 0.047, 0.013, gold);
      line([x, y + 0.213, z], [x * 0.9, y + 0.397, z * 0.88], 0.009, gold);
      orb(x - 0.048, y + 0.069, z + 0.134, 0.029, '!fffbd8', 8);
      ring(x, y, z + 0.021, 0.174, 0.015, gold);
      bulbFlares.push([v(x, y, z + 0.1), 1.43, color('ffdd88'), 0.73]);
    }
  }
  let lampHaze;
  function setLights(levels) {
    let attr = lampHaze.geometry.attributes.tint;
    for (let i = 0; i < 15; i++) {
      let [r, g, b] = levels[i];
      if (i) bulbs[i].material.uniforms.rgb.value.setRGB(r, g, b);
      if (!i) bulbs[0].material.color.setRGB(r * 1.1, g * 1.32, b * 1.96, T.SRGBColorSpace);
      attr.setXYZW(i, r * (i ? 0.61 : 0.87), g * 0.61, b * 0.61, 1);
    }
    attr.needsUpdate = true;
  }

  const rail = 4.52,
    vehicles = [],
    clickables = [],
    lamps = [];
  const pickMat = new T.MeshBasicMaterial({ visible: false });
  function hit(x, y, z, w, h, d, kind, parent = scene) {
    const target = new T.Mesh(new T.BoxGeometry(w, h, d), pickMat);
    target.position.copy(world(x, y, z));
    target.userData.kind = kind;
    parent.add(target);
    clickables.push(target);
    return target;
  }
  function lantern(x, z) {
    place(x, 0, z, 0, () => {
      const orbTarget = hit(0, 3, 0, 0.6, 0.81, 0.6, 'lamp');
      orbTarget.userData.lampIdx = lamps.length;
      lamps.push({ x, y: 3, z, orb: orbTarget, boost: 0, type: lamps.length });
      pool(0, 0, 2.2, 2, 0.94);
      shadow(0, 0, 0.53, 0.45, 0.82);
      cyl(0, 1.505, 0, 0.047, 0.084, 2.89, iron);
      for (let [y, w, h] of [
        [0.16, 0.179, 0.313],
        [0.055, 0.226, 0.11],
        [0.367, 0.113, 0.23],
        [2.57, 0.098, 0.151],
        [2.74, 0.202, 0.074],
        [3.258, 0.292, 0.084],
      ])
        cyl(0, y, 0, w * 0.846, w, h, iron, 9);
      for (let y of [0.31, 0.48, 2.59, 2.726, 3.31]) cyl(0, y, 0, 0.113, 0.112, 0.04, gold, 10);
      cyl(0, 3.013, 0, 0.219, 0.145, 0.472, '!ffde78', 6);
      for (let j = 0; j < 6; j++) {
        let a = (tau * j) / 6;
        line([0.164 * cos(a), 2.76, 0.164 * sin(a)], [0.244 * cos(a), 3.245, 0.244 * sin(a)], 0.018, iron);
      }
      cyl(0, 3.391, 0, 0.063, 0.33, 0.247, iron, 6);
      cyl(0, 3.441, 0, 0.054, 0.295, 0.223, snow, 6);
      orb(0, 3.579, 0, 0.062, gold);
      glow(0, 3, 0.12, 1.53, 'ffab40', 1.1);
      glow(0, 3, 0, 3.19, 'ff8124', 0.51);
      wreath(0, 2.25, 0.076, 0.229);
      bow(0, 2.11, 0.219, 0.179);
    });
  }
  function parcel(x, y, z, s, c, t, a) {
    place(x, y, z, a, () => {
      let w = s,
        h = s * rn(0.73, 1.26),
        d = s * 0.802;
      box(0, h * 0.48, 0, w, h * 0.96, d, c);
      box(0, h * 0.922, 0, w + 0.038, h * 0.158, d + 0.032, c);
      box(0, h / 2, 0, w * 0.16, h + 0.02, d + 0.048, t);
      box(0, h / 2, 0, w + 0.048, h + 0.022, w * 0.159, t);
      for (let k of [-1, 1]) ring(k * w * 0.114, h + 0.081, 0, w * 0.12, w * 0.035, t, 0.28, k * 0.364, 12);
      if (!y) shadow(0, 0, s * 1.21, s * 0.962, 0.83);
    });
  }

  function gifts() {
    let palette = ['b71633', 'd02232', '126667', 'e68c36', '165452', 'b3223c'];
    for (let s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        let a = s * (0.73 + i * 0.356);
        parcel(
          2.34 * sin(a),
          0,
          2.34 * cos(a),
          rn(0.472, 0.657),
          choose(palette),
          choose([gold, 'ffdd9a']),
          rn(-0.43, 0.53),
        );
      }
      parcel(1.283 * s, 0.375, 1.077, 0.68, palette[s + 2], gold, 0.142 * s);
      parcel(1.175 * s, 0, 2.417, 0.499, choose(palette), gold, 0.111 * s);
      parcel(2.142 * s, 0, 1.966, 0.438, '#ce312a', 'ffdaad', s * 0.417);
    }
    place(0, 0, 2.249, 0, () => {
      shadow(0, 0, 1.42, 0.66);
      box(0, 0.484, 0, 1.724, 0.94, 0.224, '#673827');
      box(0, 0.486, 0.117, 1.67, 0.879, 0.022, gold);
      box(0, 0.49, 0.132, 1.613, 0.818, 0.011, '0f262d');
      const panel = new T.Mesh(new T.PlaneGeometry(1.55, 0.766), engine.oled.mat);
      panel.position.copy(world(0, 0.495, 0.148));
      panel.userData.kind = 'oledScreen';
      scene.add(panel);
      clickables.push(panel);
    });
  }
  function snowman(x, z) {
    place(x, 0, z, -0.28, () => {
      shadow(0, 0, 0.93, 0.723, 0.89);
      ball(0, 0.498, 0, 0.589, 0.568, 0.534, fresh, 22);
      ball(0, 1.135, 0, 0.421, 0.402, 0.412, fresh, 22);
      ring(0, 0.887, 0, 0.368, 0.084, 'c91a2d', pi / 2);
      for (let i = 0; i < 11; i++) {
        let y = 0.912 - 0.056 * i,
          x = 0.146 + 0.018 * i,
          z = 0.53 * sq(Math.max(0.02, 1 - ((y - 0.498) / 0.568) ** 2 - (x / 0.589) ** 2)) + 0.03;
        box(x, y, z, 0.196, 0.076, 0.097, i % 4 ? 'bd1327' : 'fff3bb', 0.3, Math.atan2(x, z));
      }
      for (let i = 0; i < 3; i++) orb(-0.064, 0.737 - 0.187 * i, 0.487 + 0.03 * i, 0.048, dark);
      for (let k of [-1, 1]) {
        orb(k * 0.155, 1.192, 0.381, 0.045, '+221528', 10);
        line([0.386 * k, 0.648, 0.056], [0.836 * k, 1.045 + 0.221 * k, 0.082], 0.037, wood, 0.024);
        line([0.726 * k, 0.944 + 0.172 * k, 0.078], [0.767 * k, 1.17 + 0.203 * k, 0.011], 0.023, wood, 0.012);
      }
      for (let i = -2; i <= 2; i++) orb(0.065 * i, 1.011 + 0.011 * i * i, 0.395, 0.017, dark, 6);
      line([0, 1.136, 0.381], [-0.048, 1.111, 0.671], 0.067, 'f26816', 0.005, 9);
      place(
        0,
        1.451,
        0,
        0,
        () => {
          cyl(0, 0, 0, 0.45, 0.45, 0.063, '#1f2536', 26);
          cyl(0, 0.192, 0, 0.33, 0.29, 0.383, '#222740', 26);
          cyl(0, 0.109, 0, 0.314, 0.3, 0.11, 'bd1529', 26);
          ball(0, 0.386, 0, 0.338, 0.086, 0.332, snow, 18);
          bow(0.217, 0.135, 0.22, 0.103);
        },
        1,
        -0.129,
      );
      hit(0, 0.955, 0, 1.18, 2, 0.95, 'snowman');
    });
  }
  function mailbox(x, z) {
    place(x, 0, z, 0.36, () => {
      shadow(0, 0, 0.83, 0.692, 0.92);
      cyl(0, 0.21, 0, 0.227, 0.277, 0.41, iron);
      box(0, 0.821, 0, 0.709, 1.075, 0.584, '#c32131');
      cyl(0, 1.348, 0, 0.359, 0.359, 0.583, '#c32131', 22, pi / 2);
      for (let k of [0.326, 1.307]) box(0, k, 0, 0.774, 0.067, 0.649, '#731520');
      box(0, 1.168, 0.348, 0.491, 0.096, 0.041, '281f2a');
      box(0, 1.244, 0.363, 0.601, 0.054, 0.112, gold);
      box(0, 0.79, 0.304, 0.383, 0.25, 0.029, 'fff1ba');
      for (let k of [-1, 1]) line([0, 0.759, 0.326], [k * 0.19, 0.913, 0.326], 0.013, 'a03923');
      orb(0, 0.769, 0.344, 0.047, wine);
      ball(0.021, 1.643, 0, 0.349, 0.133, 0.342, snow, 14);
      drift(-0.335, 0, 0.369, 0.219, 0.377);
      hit(0, 0.862, 0, 0.816, 1.77, 0.718, 'letter');
    });
  }
  function fence(x, z, ry, L) {
    place(x, 0, z, ry, () => {
      for (let i = 0; i <= 4; i++) {
        let X = ((i - 2) * L) / 4;
        box(X, 0.435, 0, 0.148, 0.87, 0.148, wood);
        box(X, 0.831, 0, 0.208, 0.063, 0.219, wood);
        ball(X, 0.881, 0, 0.139, 0.064, 0.131, snow, 7);
        shadow(X, 0, 0.35, 0.34, 0.75);
      }
      for (let h of [0.28, 0.664]) box(0, h, 0, L, 0.106, 0.085, '#64322b');
      box(0, 0.728, 0, L, 0.049, 0.094, snow);
      for (let i of [-1, 1]) garland(L * i * 0.25, 0.786, 0.087, L * 0.5, 0.24, 9, false);
      drift(0, 0, L * 0.6, 0.18, 0.37);
    });
  }
  function crossing() {
    for (let x of [-1, 1]) {
      lantern(x * 5.103, 2.769);
      fence(x * 6.179, 4.546, -x * 0.486, 2.55);
      for (let i = 0; i < 6; i++)
        drift(x * rn(5.07, 8.17), rn(4.772, 6.28), rn(0.32, 0.95), rn(0.215, 0.42), rn(0.35, 0.852));
    }
    snowman(3.97, 4.065);
    mailbox(-3.979, 4.084);
    for (let i = 0; i < 99; i++) {
      let a = (tau * i) / 99,
        x = rail * sin(a),
        z = rail * cos(a);
      box(x, 0.026, z, 0.137, 0.056, 0.755, '#775149', 0, a);
      shadow(x, z, 0.36, 0.35, 0.39);
    }
    for (let w of [0.245, -0.245]) {
      ring(0, 0.081, 0, rail + w, 0.039, '+a18361', pi / 2, 0, 128);
      ring(0, 0.055, 0, rail + w, 0.054, '#392b37', pi / 2, 0, 128);
    }
  }
  function train() {
    for (let i = 0; i < 4; i++) {
      let locomotive = i === 0;
      root = new T.Group();
      scene.add(root);
      vehicles.push(root);
      let L = locomotive ? 1.426 : 1.212;
      hit(0, 0.59, 0, L, 0.992, 0.75, 'rail', root);
      trainShade(L);
      box(0, 0.299, 0, L, 0.117, 0.631, iron);
      box(0, 0.368, 0, L + 0.023, 0.086, 0.644, '#af1923');
      box(0, 0.286, 0, L + 0.308, 0.076, 0.146, iron);
      for (let k of [-1, 1])
        for (let j of [-1, 1]) {
          let X = k * L * 0.315,
            Z = 0.287 * j;
          cyl(X, 0.273, Z, 0.165, 0.165, 0.079, '#262638', 16, pi / 2);
          cyl(X, 0.273, Z + 0.052 * j, 0.115, 0.115, 0.03, '#bc1c2b', 14, pi / 2);
          cyl(X, 0.273, Z + 0.072 * j, 0.04, 0.04, 0.027, gold, 10, pi / 2);
        }
      if (locomotive) {
        box(-0.387, 0.693, 0, 0.571, 0.546, 0.602, '#b41d23');
        for (let k of [-1, 1]) {
          box(-0.387, 0.788, k * 0.302, 0.37, 0.271, 0.033, '!ffd172');
          box(-0.387, 0.79, k * 0.326, 0.033, 0.269, 0.029, wood);
          for (let j of [-1, 1]) box(-0.387 + 0.212 * j, 0.776, k * 0.312, 0.034, 0.354, 0.032, gold);
          box(-0.387, 0.581, k * 0.313, 0.447, 0.033, 0.027, gold);
        }
        box(-0.386, 1.02, 0, 0.725, 0.117, 0.777, '#144d43');
        ball(-0.391, 1.074, 0, 0.36, 0.048, 0.361, snow);
        cyl(0.284, 0.62, 0, 0.246, 0.246, 0.824, '#c21d26', 22, 0, pi / 2);
        for (let x of [0.05, 0.458, 0.664]) cyl(x, 0.62, 0, 0.262, 0.262, 0.047, gold, 20, 0, pi / 2);
        cyl(0.713, 0.62, 0, 0.225, 0.225, 0.069, iron, 18, 0, pi / 2);
        cyl(0.75, 0.62, 0, 0.136, 0.136, 0.061, gold, 18, 0, pi / 2);
        cyl(0.792, 0.62, 0, 0.093, 0.093, 0.033, '!ffea86', 18, 0, pi / 2);
        glow(0.865, 0.62, 0, 0.961, 'ff9933', 1);
        cyl(0.466, 0.949, 0, 0.117, 0.073, 0.307, iron, 10);
        cyl(0.466, 1.101, 0, 0.135, 0.135, 0.061, gold);
        orb(0.083, 0.855, 0, 0.109, gold);
        for (let k of [-1, 1]) box(0, 0.279, k * 0.382, 0.946, 0.051, 0.033, gold);
      } else {
        let c = i % 2 ? '#13514b' : '#9f1b28';
        box(0, 0.642, 0, L - 0.128, 0.52, 0.606, c);
        for (let j of [-1, 1]) {
          for (let k = -1; k <= 1; k++) {
            box(k * 0.332, 0.705, j * 0.306, 0.242, 0.235, 0.032, '!ffcf69');
            box(k * 0.332, 0.705, j * 0.327, 0.024, 0.243, 0.029, wood);
          }
          box(0, 0.509, j * 0.321, L - 0.1, 0.037, 0.022, gold);
          glow(0, 0.711, j * 0.345, 1.061, 'ffa739', 0.355);
        }
        box(0, 0.93, 0, L + 0.036, 0.104, 0.686, '#582833');
        box(0, 0.995, 0, L, 0.053, 0.641, snow);
      }
      finish();
    }
    root = scene;
  }
  function moveTrain(angle) {
    vehicles.forEach((o, i) => {
      let a = angle - (i === 0 ? 0 : i * 0.325 + 0.033);
      o.rotation.y = a;
      o.position.set(rail * sin(a), 0, rail * cos(a));
    });
  }
  function weather() {
    let n = 3400,
      g = new T.BufferGeometry(),
      a = [];
    for (let i = 0; i < n; i++) a.push(rn(-20, 20), rn(0, 17), rn(-13, 18), rn(0.1, 1));
    let arr = new Float32Array(a);
    g.setAttribute('position', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(arr, 4), 3, 0));
    g.setAttribute('rnd', new T.InterleavedBufferAttribute(g.attributes.position.data, 1, 3));
    let flakes = new T.Points(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { ...lightingParams, pix: { value: renderer.getPixelRatio() } },
        vertexShader: `attribute float rnd;
uniform float clipT,pix,snowPhase,windPhase,snowfall,spring,storm;
varying float opacity,petal,spin;
void main(){
 vec3 p=position;
 float weight=fract(rnd*157.7);
 petal=spring*smoothstep(.26,.34,rnd);
 spin=clipT*(1.3+rnd*2.)+position.x*58.;
 p.y=mod(p.y-snowPhase*(rnd*.69+.59),17.);
 p.x=mod(p.x+20.+windPhase*(.62+.58*rnd),40.)-20.;
 p.x+=sin(clipT*.69+p.z)*.412+cos(p.y*.8)*.21+petal*.245*sin(spin);
 vec4 cp=modelViewMatrix*vec4(p,1.);
 gl_PointSize=clamp((rnd*.75+.25)*(66.+87.*petal+49.*storm)/max(-cp.z,2.),1.,6.+7.*petal+3.*storm)*pix;
 gl_Position=projectionMatrix*cp;
 float density=1.-smoothstep(snowfall-.041,snowfall+.041,weight);
 opacity=density*(rnd*.47+.36+petal*.2)*smoothstep(1.,8.,-cp.z)*smoothstep(.0,.75,p.y);
}`,
        fragmentShader: `varying float opacity,petal,spin;
void main(){
 vec2 s=gl_PointCoord-.5;
 float c=cos(spin),k=sin(spin);
 vec2 p=mat2(c,-k,k,c)*s;
 p.y*=1.+petal*(.74+.54*sin(spin*.7));
 float r=length(p);
 vec3 col=mix(vec3(1.,.978,.947),vec3(1.,.60+p.x*.32,.74+p.x*.3),petal);
 gl_FragColor=vec4(col,opacity*(1.-smoothstep(.16+.12*petal,.5,r)));
}`,
      }),
    );
    flakes.frustumCulled = false;
    flakes.renderOrder = 10;
    scene.add(flakes);
    return flakes;
  }
  function smoke(stacks, par = scene) {
    let positions = [],
      offsets = [];
    for (let v of stacks)
      for (let i = 0; i < 11; i++) {
        positions.push(v.x, v.y, v.z);
        offsets.push(i / 11 + rand() * 0.05);
      }
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    g.setAttribute('off', new T.Float32BufferAttribute(offsets, 1));
    let o = new T.Points(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { ...lightingParams, t: unTime, size: { value: par === scene ? 1 : 0.47 } },
        vertexShader: `attribute float off;uniform float t,size,breeze;varying float opacity;void main(){float a=fract(t*.22/size+off);vec3 p=position;
 p.y+=a*2.93*size;p.x+=(a*a*(size>.5?2.*breeze-.86:-1.6)+sin(a*9.+t)*.19)*size;vec4 cp=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*cp;
 gl_PointSize=(.42+a)*790.*size/-cp.z;opacity=.23*(1.-a);}`,
        fragmentShader: `varying float opacity;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(.89,.91,1.,opacity*(1.-smoothstep(.0,.48,r)));}`,
      }),
    );
    o.frustumCulled = false;
    par.add(o);
  }

  // Only the studio owns the renderer, frame loop, controls and Bluetooth session.
  village();
  tree();
  gifts();
  crossing();
  ground();
  finish();
  train();
  weather();
  smoke(smokestacks);
  smoke([v(0.466, 1.143, 0)], vehicles[0]);
  lampHaze = haze(bulbFlares);
  bulbs.forEach((mesh, ledIndex) => {
    mesh.userData = { kind: 'treeLed', ledIndex };
    clickables.push(mesh);
  });
  scene.traverse((obj) => {
    if (obj.material?.isMeshBasicMaterial) {
      obj.material.toneMapped = false;
      obj.material.fog = false;
    }
  });
  const animals = createAnimals(scene, clickables);
  const wishes = createWishes(scene);
  function wish(origin, kind) {
    climate.cue();
    if (motion) return;
    const type = ['snow', 'star', 'lantern', 'lantern', 'snow', 'petal', 'star', 'star'][engine.state.effect];
    wishes.launch(origin, kind ?? type);
  }
  const previousFov = camera.fov;
  let angle = -0.365,
    running = !motion,
    sweep = 1,
    lastView = 0;
  const notes = [];
  let priorEffect = -1,
    blend = 1;
  let lastColors, fromColors;
  function toggleTrain() {
    running = !running;
    engine.playChime(running ? 784 : 523, 0.54);
    engine.onToast(running ? '列车出发了' : '列车已停靠');
  }
  const views = [
    { name: '中央广场', theta: 0, phi: 0.05142, dist: 20.427, tx: 0, ty: 3.6, tz: 0 },
    { name: '钟楼之夜', theta: 0.236, phi: 0.065, dist: 18.98, tx: -1.59, ty: 3.56, tz: 0 },
    { name: '雪中列车', theta: -0.21, phi: 0.056, dist: 14.33, tx: 0.98, ty: 1.72, tz: 0 },
    { name: '星光俯瞰', theta: 0.12, phi: 0.563, dist: 22.86, tx: 0, ty: 2.01, tz: 0 },
    { name: '小狐狸', theta: -0.08, phi: 0.107, dist: 5.3, tx: -2.25, ty: 0.85, tz: 5.92 },
    { name: '雪鹿', theta: 0.08, phi: 0.125, dist: 5.55, tx: 2.2, ty: 1.04, tz: 5.84 },
  ];
  return {
    group: scene,
    clickables,
    lamps,
    views,
    useStudioBg: true,
    defaultEffect: 7,
    get minDist() {
      return engine.state.activeView >= 4 ? 3.95 : 10.25;
    },
    maxDist: 23.6,
    customAction: { label: () => '写贺卡', isActive: () => false, onClick: openLetter },
    onPianoKey(index) {
      const lamp = lamps[index % lamps.length];
      wish(v(lamp.x, lamp.y, lamp.z));
    },
    onMusicNote(index) {
      // Send up a wish from each side of the square on alternating phrases.
      if (motion || index % 8 !== 0) return;
      const lamp = lamps[(index / 8) % lamps.length];
      const origin = index === 0 ? bulbs[0].getWorldPosition(v()) : v(lamp.x, lamp.y, lamp.z);
      wish(origin);
    },
    onInteraction({ object }) {
      const { kind } = object.userData;
      if (kind === 'fox' || kind === 'deer') {
        animals.greet(kind);
        engine.playChime(kind === 'fox' ? 1175 : 880, 0.5);
        wish(animals[kind].getWorldPosition(v()).add(v(0, kind === 'fox' ? 0.93 : 1.55, 0)));
      } else if (['treeLed', 'lamp', 'rail', 'snowman'].includes(kind)) {
        wish(object.getWorldPosition(v()), kind === 'snowman' ? 'snow' : undefined);
      }
    },
    onCustomHit({ object }) {
      switch (object.userData.kind) {
        case 'fox':
        case 'deer':
          return true;
        case 'rail':
          toggleTrain();
          break;
        case 'letter':
          openLetter();
          break;
        case 'snowman':
          engine.state.blizzardBurst = 1.6;
          [784, 988, 1175, 1568].forEach((hz, i) =>
            notes.push(setTimeout(() => engine.playChime(hz, 0.43), i * 114)),
          );
          engine.onToast('圣诞快乐！愿好事像雪花一样落下。');
          break;
        default:
          return false;
      }
      return true;
    },
    // Keep the orbit within the open side of the square, clear of the buildings.
    constrainOrbit(goal, dt, auto) {
      if (auto) {
        if (goal.theta >= 0.32) sweep = -1;
        if (goal.theta <= -0.32) sweep = 1;
        goal.theta += sweep * dt * 0.062;
      }
      goal.theta = clamp(goal.theta, -0.357, 0.357);
      goal.phi = clamp(goal.phi, 0.045, 0.77);
    },
    update(dt, t, ef, briK) {
      const fov = (2 * Math.atan(Math.tan((19 * pi) / 180) * Math.max(1, 0.784 / camera.aspect)) * 180) / pi;
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      sky.position.copy(camera.position);
      sky.rotation.y = clamp((1.1 - camera.aspect) * 0.19, 0, 0.098);
      if (lastView !== engine.state.activeView) {
        lastView = engine.state.activeView;
        if (lastView === 2) angle = -0.151;
      }
      const mood = climate.step(dt, engine.state, ef);
      if (running) angle = (angle + dt * 0.262 * mood.speed) % tau;
      moveTrain(angle);
      const front = vehicles[0].position;
      mood.trainX = front.x;
      mood.trainZ = front.z;
      mood.running = running;
      lightingParams.reflection.value.copy(front);
      unTime.value = mood.time;
      lightingParams.power.value = sq(briK);
      wishes.update(dt, mood);
      mood.look = Math.max(mood.look, wishes.look);
      animals.update(dt, mood);
      // Blend only between presets. Individual LED painting remains immediate.
      if (priorEffect !== ef.id) {
        priorEffect = ef.id;
        fromColors = lastColors;
        blend = fromColors && !motion ? 0 : 1;
      }
      blend = engine.state.customActive ? 1 : Math.min(1, blend + dt * 1.5);
      const levels = bulbs.map((_, i) =>
        engine.evalLedRgb(i, t).map((c, j) => (blend < 1 ? mix(fromColors[i][j], c * briK, blend) : c * briK)),
      );
      lastColors = levels;
      lightingParams.starLit.value = Math.max(...levels[0]);
      setLights(levels);
    },
    dispose() {
      wishes.dispose();
      notes.forEach(clearTimeout);
      camera.fov = previousFov;
      camera.updateProjectionMatrix();
      // StudioEngine disposes ordinary geometry, materials and maps. Shader
      // uniforms and the per-instance buffers are owned by this scene.
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
        if (o.material?.uniforms?.map?.value?.isTexture) o.material.uniforms.map.value.dispose();
      });
    },
  };
}
