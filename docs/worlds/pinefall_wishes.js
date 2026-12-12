import * as T from 'three';

const { sin, cos, PI, min, max } = Math;
const TAU = 2 * PI;
const smooth = T.MathUtils.smoothstep;
const amber = new T.Color(1, 0.45, 0.09);
const gold = new T.Color(1, 0.78, 0.37);
const pearl = new T.Color(0.98, 0.97, 0.92);
const ice = new T.Color(0.54, 0.86, 1);
const rose = new T.Color(1, 0.47, 0.68);

// A shared turned paper shell, with a narrower mouth, gilded rims and pendant.
function lanternGeometry() {
  const positions = [],
    uv = [],
    index = [];
  const rings = [
    // height, radius
    [-0.82, 0.002],
    [-0.8, 0.038],
    [-0.65, 0.013],
    [-0.635, 0.034],
    [-0.61, 0.014],
    [-0.6, 0.009],
    [-0.5, 0.009],
    [-0.49, 0.2],
    [-0.455, 0.2],
    [-0.42, 0.215],
    [-0.31, 0.285],
    [-0.1, 0.345],
    [0.27, 0.365],
    [0.393, 0.35],
    [0.448, 0.318],
    [0.467, 0.305],
    [0.48, 0.304],
    [0.52, 0.26],
    [0.525, 0.001],
  ];
  const sides = 24;
  rings.forEach(([h, r], i) => {
    for (let j = 0; j <= sides; j++) {
      const a = (TAU * j) / sides;
      const radius = j % 3 ? r : r * 0.97;
      const k = positions.length / 3;
      positions.push(radius * sin(a), h, radius * cos(a));
      uv.push(j / sides, h);
      if (i && j) {
        const l = k - sides - 1;
        index.push(l - 1, l, k, k, k - 1, l - 1);
      }
    }
  });
  const g = new T.InstancedBufferGeometry();
  g.setIndex(index);
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  return g;
}

// Both batches use display-space colours, like Pinefall's painted surfaces.
const paper = {
  vertexShader: `
    attribute vec4 body, pose;
    varying vec2 paperUV;
    varying vec3 light;
    mat2 spin(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
    void main(){
      vec3 p=position;
      p.xz=spin(pose.y)*p.xz;
      p.xy=spin(pose.x)*p.xy;
      p.x+=2.3*pose.x*max(0.,-.49-p.y);
      paperUV=uv;
      light=vec3(pose.zw,p.z);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(body.xyz+body.w*p,1.);
    }`,
  fragmentShader: `
    varying vec2 paperUV;
    varying vec3 light;
    void main(){
      float h=paperUV.y;
      float u=paperUV.x*8.;
      float heat=exp(-7.*(h+.26)*(h+.26));
      vec3 hue=mix(vec3(.99,.29,.069),vec3(1.,.95,.49),heat);
      hue.g+=.062*light.z;
      float rib=abs(fract(u+.5)-.5);
      float seam=1.-smoothstep(.01,.055+min(.3,fwidth(u)*.45),rib);
      hue*=1.-.32*seam;
      hue*=1.-.047*pow(abs(sin(h*38.)),8.);
      if(h<-.45 || h>.448) hue=vec3(.73,.29,.08);
      if(h<-.495) hue=vec3(.77,.154,.053);
      if(abs(h-.465)<.017 || abs(h+.462)<.019 || abs(h+.635)<.014)
        hue=vec3(1.,.8,.30);
      if(h<-.48 && h>-.496) hue=vec3(1.,.97,.65);
      gl_FragColor=vec4(hue*light.y,light.x);
    }`,
};

// A single dynamic batch for radial haloes, four-point glints and tapered
// trails. Project each trail's two endpoints so it also works when orbiting.
const sparks = {
  blending: T.AdditiveBlending,
  vertexShader: `
    attribute vec4 body, ink, tail;
    varying vec2 p;
    varying vec4 colour;
    varying float shape;
    void main(){
      p=position.xy*2.;
      shape=tail.w;
      colour=ink;
      vec4 v=modelViewMatrix*vec4(body.xyz,1.);
      if(shape>1.5){
        vec4 end=modelViewMatrix*vec4(tail.xyz,1.);
        vec2 dir=(end.xy/end.z-v.xy/v.z);
        vec2 normal=vec2(-dir.y,dir.x)/max(.00001,length(dir));
        v=mix(end,v,uv.x);
        v.xy+=normal*p.y*body.w;
      } else v.xy+=p*body.w;
      gl_Position=projectionMatrix*v;
    }`,
  fragmentShader: `
    varying vec2 p;
    varying vec4 colour;
    varying float shape;
    void main(){
      float f;
      if(shape>1.5){
        float t=.5+.5*p.x;
        f=pow(t,1.6)*exp(-6.*p.y*p.y);
      }else{
        float r=length(p);
        f=pow(max(0.,1.-r),3.);
        if(shape>.5){
          float crossLight=exp(-12.*min(abs(p.x),abs(p.y)));
          f+=crossLight*max(0.,1.-r)+1.-smoothstep(.08,.31,r);
        }
      }
      gl_FragColor=vec4(colour.rgb,colour.a*f);
    }`,
};

function batch(scene, geometry, capacity, shader, attributes, order) {
  for (const key of attributes) {
    const attr = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    geometry.setAttribute(key, attr.setUsage(T.DynamicDrawUsage));
  }
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      ...shader,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  geometry.instanceCount = 0;
  scene.add(mesh);
  return {
    g: geometry,
    finish() {
      mesh.visible = geometry.instanceCount > 0;
      if (!mesh.visible) return;
      for (const key of attributes) {
        const a = geometry.attributes[key];
        a.clearUpdateRanges();
        a.addUpdateRange(0, geometry.instanceCount * 4);
        a.needsUpdate = true;
      }
    },
  };
}

export function createWishes(scene) {
  const background = 32,
    slots = 8;
  const lamps = batch(scene, lanternGeometry(), background + slots, paper, ['body', 'pose'], 3);
  const lights = batch(
    scene,
    new T.InstancedBufferGeometry().copy(new T.PlaneGeometry()),
    640,
    sparks,
    ['body', 'ink', 'tail'],
    5,
  );
  const point = new T.Vector3(),
    last = new T.Vector3(),
    tint = new T.Color();
  const windLanes = Array.from({ length: background }, (_, i) => ({
    depth: 31 + ((i * 17) % 39),
    bearing: (i % 2 ? -1 : 1) * (0.068 + 0.49 * ((i * 0.618034 + 0.061) % 1)),
    phase: (i * 0.41421 + 0.378) % 1,
    speed: 0.036 + 0.033 * ((i * 0.3819) % 1),
    size: 0.5 + 0.39 * ((i * 0.741) % 1),
    fade: 0,
  }));
  const flights = Array.from({ length: slots }, () => ({
    start: new T.Vector3(),
    colour: new T.Color(),
    active: false,
  }));
  let clock = 0,
    look = 0,
    next = 0,
    cooldown = 2.5,
    meteor = 0,
    side = 1,
    wind = 0;

  function glint(pos, r, col, opacity, shape = 1, end = pos) {
    if (opacity < 0.002) return;
    const i = lights.g.instanceCount++,
      a = lights.g.attributes;
    a.body.setXYZW(i, pos.x, pos.y, pos.z, r);
    a.ink.setXYZW(i, col.r, col.g, col.b, opacity);
    a.tail.setXYZW(i, end.x, end.y, end.z, shape);
  }

  function lantern(pos, size, opacity, phase, beat) {
    if (opacity < 0.005) return;
    const i = lamps.g.instanceCount++,
      a = lamps.g.attributes;
    const flicker = 0.96 + 0.047 * sin(phase * 6) + beat * 0.11;
    a.body.setXYZW(i, pos.x, pos.y, pos.z, size);
    a.pose.setXYZW(i, 0.08 * sin(phase) - 0.055 * wind, phase * 0.48, opacity, flicker);
    glint(pos, size * 1.49, amber, opacity * 0.68 * flicker, 0);
  }

  function launch(origin, kind = 'star') {
    // Coalesce a chord or a rapid tap on the same light into one flight.
    if (
      flights.some((f) => f.active && f.kind === kind && f.age < 0.21 && f.start.distanceToSquared(origin) < 0.12)
    )
      return;
    const f = flights[next++ % slots];
    f.start.copy(origin);
    f.kind = kind;
    f.active = true;
    f.side = Math.sign(origin.x) || (next % 2 ? -1 : 1);
    f.age = 0;
    f.duration = kind === 'lantern' ? 5.2 : origin.y < 4 ? 2.15 : 1.68;
    f.colour.copy(kind === 'snow' ? ice : kind === 'petal' ? rose : gold);
    f.seed = next * 2.39996;
  }

  // First rise beside the tree, then drift back over the rooftops.
  function arc(f, u) {
    const start = f.start;
    const v = 1 - u,
      w = u * u * (3 - 2 * u);
    const rise = max(0.8, 6.3 - start.y * 0.66);
    return point.set(
      start.x * v * v + f.side * (2 * u * v * 4.35 + u * u * (3.4 + 0.52 * sin(f.seed))),
      start.y * v * v + (start.y + rise) * 2 * u * v + 11.05 * u * u,
      start.z + (-10 - start.z) * w * u,
    );
  }
  function traceFlight(f, m) {
    const phase = f.age / f.duration;
    const tailFade = 1 - smooth(phase, 1, 1.33);
    if (f.kind === 'lantern') {
      const u = min(1, phase);
      const o = f.start;
      point.set(o.x + 0.39 * sin(f.seed + u * 6) + 0.69 * wind * u, o.y + u * 8.4 + 0.54, o.z + 0.58 - 6 * u * u);
      const alpha = smooth(u, 0, 0.07) * (1 - smooth(u, 0.73, 1));
      lantern(point, 0.59, alpha, f.seed + clock, m.beat);
      look = max(look, alpha * (1 - u));
      if (phase >= 1) f.active = false;
      return;
    }
    look = max(look, smooth(phase, 0, 0.45) * (1 - smooth(phase, 1, 1.5)));
    if (phase < 1.33) {
      const p = min(1, phase);
      glint(arc(f, p), 0.29, f.colour, tailFade);
      glint(point, 0.52, f.colour, tailFade * 0.56, 0);
      last.copy(point);
      for (let j = 1; j <= 12; j++) {
        const u = max(0, phase - j * 0.018);
        if (u > 1) continue;
        const alpha = (1 - j / 13) * tailFade;
        arc(f, u);
        glint(last, 0.043, f.colour, 0.86 * alpha, 2, point);
        last.copy(point);
        if (u === 0) break;
      }
      for (let j = 0; j < 21; j++) {
        const delay = (f.age + j * 0.273) % 0.59;
        const u = phase - delay / f.duration;
        if (u < 0 || u > 1) continue;
        arc(f, u);
        point.x += sin(j * 8 + f.seed) * delay * 0.44;
        point.y -= delay * delay * 1.38;
        point.z += delay * cos(j * 15);
        glint(point, 0.042 + 0.078 * (j % 5 === 0), j % 3 ? f.colour : pearl, (1 - delay / 0.59) * tailFade);
      }
    }
    if (phase >= 1) {
      const age = f.age - f.duration;
      if (age > 1.42) {
        f.active = false;
        return;
      }
      tint.copy(f.colour).lerp(m.tint, 0.42);
      for (let j = 0; j < 30; j++) {
        const a = f.seed + j * 2.39996;
        const radius = (1.14 + 0.64 * sin(j * 4)) * (1 - Math.exp(-age * 3));
        arc(f, 1);
        point.x += radius * cos(a) + wind * age * 0.34;
        point.y += radius * sin(a) - 0.68 * age * age;
        point.z += radius * cos(j * 3);
        const fade =
          smooth(age, 0, 0.1) * (1 - smooth(age, 0.13, 1.17 + 0.22 * sin(j))) * (0.76 + 0.24 * sin(age * 16 + j));
        glint(point, j % 4 ? 0.081 : 0.153, j % 3 ? f.colour : tint, fade);
      }
    }
  }

  function shootingStar(dt, m) {
    const night = m.effect === 1 || m.effect === 6 || m.effect === 7;
    if (night && meteor <= 0) {
      cooldown -= dt * (1 + 0.35 * m.energy);
      if (cooldown <= 0 && (m.song === -1 || m.beat > 0.47 || cooldown < -0.7)) {
        meteor = 1;
        side = -side;
        cooldown = 8.5 + 2.1 * sin(clock);
      }
    }
    if (meteor <= 0) return;
    meteor = max(0, meteor - dt * (0.59 + 0.13 * m.energy));
    const u = 1 - meteor;
    const alpha = smooth(u, 0, 0.19) * (1 - smooth(u, 0.53, 1));
    look = max(look, alpha);
    tint.copy(ice).lerp(m.tint, 0.45);
    point.set(side * (20.5 - 22 * u), 21 - 10 * u, -43);
    last.copy(point);
    last.x += side * 9.9 * u;
    last.y += 4.5 * u;
    glint(point, 0.141, tint, alpha * 0.92, 2, last);
    glint(point, 0.52, pearl, alpha);
    glint(point, 1.28, tint, alpha * 0.63, 0);
    for (let j = 0; j < 12; j++) {
      const a = (j * 0.31 + clock * 1.47) % 1;
      last.copy(point);
      last.x += side * 6.3 * a;
      last.y += 2.86 * a + 0.26 * a * sin(j * 7);
      glint(last, 0.135, tint, alpha * (1 - a));
    }
  }

  return {
    launch,
    get look() {
      return look;
    },
    update(dt, m) {
      look = 0;
      lamps.g.instanceCount = lights.g.instanceCount = 0;
      const step = m.still ? 0 : dt;
      clock += step;
      wind += (m.wind - wind) * (1 - Math.exp(-dt * 1.63));
      for (let i = 0; i < windLanes.length; i++) {
        const l = windLanes[i];
        const target = m.effect === 3 || (m.effect === 2 && i < 9) ? 1 : 0;
        l.fade = m.still ? target : l.fade + (target - l.fade) * (1 - Math.exp(-dt * 2.52));
        if (l.fade < 0.004) continue;
        l.phase = (l.phase + step * l.speed * (0.72 + 0.38 * m.speed + 0.26 * m.energy)) % 1;
        const s = l.phase,
          p = clock * 0.85 + i * 2.39;
        const alpha = l.fade * smooth(s, 0, 0.16) * (1 - smooth(s, 0.81, 1));
        point.set(
          l.depth * (l.bearing + 0.026 * wind * s) + 0.36 * sin(p * 0.56),
          4.6 + l.depth * (0.082 + s * 0.246) + 0.118 * cos(p),
          20.4 - l.depth,
        );
        lantern(point, l.size, alpha, p, m.beat);
      }
      if (!m.still) {
        shootingStar(dt, m);
        for (const f of flights) {
          if (!f.active) continue;
          f.age += dt;
          traceFlight(f, m);
        }
      }
      lamps.finish();
      lights.finish();
    },
    dispose() {
      for (const f of flights) f.active = false;
      // Geometry owns the instance buffers; the studio disposes it on switch.
    },
  };
}
