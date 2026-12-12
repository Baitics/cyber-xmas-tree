import * as T from 'three';

const { sin, cos, PI } = Math;
const clamp = T.MathUtils.clamp;
const smooth = (x) => T.MathUtils.smoothstep(x, 0, 1);
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

// Each animal is a single mesh. Joint indices refer to local transforms, so
// the entire little figure can turn without rebuilding the vertex buffers.
function makeFigure(root, uniforms) {
  const joints = [],
    point = [],
    normal = [],
    pigment = [],
    ids = [],
    indices = [];
  const pose = Array.from({ length: 24 }, () => new T.Matrix4());
  function joint(parent, x = 0, y = 0, z = 0) {
    const part = new T.Object3D();
    part.position.set(x, y, z);
    part.userData.index = joints.length;
    joints.push(part);
    parent.add(part);
    return part;
  }
  function append(part, geometry, color, spots = false) {
    const offset = ids.length;
    const g = geometry.attributes;
    const rgb = new T.Color().setHex(color, T.LinearSRGBColorSpace);
    for (let i = 0; i < g.position.count; i++) {
      // Mark the deer's spotted back with the sign of its joint ID.
      ids.push(spots ? -1 - part.userData.index : part.userData.index);
      pigment.push(rgb.r, rgb.g, rgb.b);
    }
    point.push(...g.position.array);
    normal.push(...g.normal.array);
    for (const i of geometry.index.array) indices.push(offset + i);
    geometry.dispose();
  }
  function oval(part, color, x, y, z, w, h, d, tilt = 0, yaw = 0, roll = 0) {
    const g = new T.SphereGeometry(1, 12, 9);
    g.scale(w, h, d).rotateX(roll).rotateZ(tilt).rotateY(yaw).translate(x, y, z);
    append(part, g, color);
  }
  // Cross-sections along the spine or a limb. Each ring supplies its own
  // centre and two radii so the silhouette can taper, bend and flare.
  function loft(part, color, rings, vertical = false, n = 14, spots = false) {
    const p = [],
      index = [];
    for (const [x, y, z, r, s] of rings) {
      const b = p.length / 3;
      for (let j = 0; j < n; j++) {
        const a = (j * 2 * PI) / n;
        if (vertical) p.push(x + r * cos(a), y, z - s * sin(a));
        else p.push(x, y + r * cos(a), z + s * sin(a));
        if (b) {
          const i = b + j,
            k = b + ((j + 1) % n);
          index.push(i - n, k - n, i, k - n, k, i);
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    append(part, g, color, spots);
  }
  function rod(part, color, a, b, r, end) {
    const axis = vec(...b).sub(vec(...a));
    const cylinder = new T.CylinderGeometry(end, r, axis.length(), 8);
    cylinder.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0, 1, 0), axis.normalize()));
    cylinder.translate(...a.map((n, i) => (n + b[i]) / 2));
    append(part, cylinder, color);
  }
  function finish() {
    const g = new T.BufferGeometry();
    for (const [key, values, size] of [
      ['position', point, 3],
      ['normal', normal, 3],
      ['pigment', pigment, 3],
      ['joint', ids, 1],
    ]) {
      g.setAttribute(key, new T.Float32BufferAttribute(values, size));
    }
    g.setIndex(indices);
    const coat = new T.ShaderMaterial({
      uniforms: { ...uniforms, pose: { value: pose } },
      vertexShader: `
        uniform mat4 pose[24];
        attribute float joint;
        attribute vec3 pigment;
        varying vec3 P, N, C, coatPosition;
        void main(){
          bool spots = joint < 0.;
          coatPosition=spots ? position : vec3(5.);
          mat4 m=modelMatrix*pose[int(spots ? -1. - joint : joint)];
          vec4 p=m*vec4(position,1.);
          C=pigment;P=p.xyz;N=normalize(mat3(m)*normal);
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader: `
        uniform vec3 tint;
        uniform float day;
        varying vec3 P,N,C,coatPosition;
        void main(){
          vec3 n=normalize(N),v=normalize(cameraPosition-P);
          float fill=max(0.,dot(n,normalize(vec3(-.46,.8,.75))));
          float key=max(0.,dot(n,normalize(vec3(.51,.89,-.6))));
          float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
          vec3 light=vec3(.61,.56,.62)+vec3(.27,.29,.34)*fill+vec3(.32,.28,.22)*key;
          light+=.15*day+.15*n.y+.13*tint;
          float bounce=max(0.,dot(n,normalize(vec3(-sign(P.x),.68,-.4))));
          vec3 color=C;
          if(coatPosition.x<.235 && coatPosition.x>-.46){
            vec2 uv=coatPosition.xy;
            float row=step(.045,uv.y);
            float x=(uv.x+.394-.05*(1.-row))/.112;
            float y=uv.y-.006-row*(.079+.011*cos(floor(x+.5)));
            float spot=length(vec2((fract(x+.5)-.5)*.104,y));
            float r=.018+.012*row;
            color=mix(vec3(1.,.956,.872),color,smoothstep(r-.004,r+.004,spot));
          }
          vec3 col=color*(light+vec3(.25,.12,.01)*bounce)+rim*(.05+.13*key)*tint;
          col*=.64+.36*smoothstep(.0,.25,P.y);
          gl_FragColor=vec4(col,1.);
        }`,
    });
    const mesh = new T.Mesh(g, coat);
    mesh.frustumCulled = false;
    root.add(mesh);
    return () => {
      for (const node of joints) {
        node.updateMatrix();
        const m = pose[node.userData.index];
        if (node.parent === root) m.copy(node.matrix);
        else m.multiplyMatrices(pose[node.parent.userData.index], node.matrix);
      }
    };
  }
  return { joint, oval, loft, rod, finish };
}

function contactShadow(root, hooves, deer) {
  const material = new T.ShaderMaterial({
    uniforms: { feet: { value: hooves }, scale: { value: deer ? 1 : 0.83 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 p;
      void main(){ p=vec2(position.x,-position.y);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 p;
      uniform vec3 feet[4];
      uniform float scale;
      void main(){
        vec2 d=p/(vec2(.59,.25)*scale);
        float a=.42*exp(-dot(d,d));
        for(int i=0;i<4;i++) {
          vec2 f=(p-feet[i].xz)/vec2(.11,.075);
          a+=.46*exp(-dot(f,f)-feet[i].y*12.);
        }
        gl_FragColor=vec4(.065,.085,.18, min(.78,a));
      }`,
  });
  const patch = new T.Mesh(new T.PlaneGeometry(2.8, 1.7), material);
  patch.rotation.x = -PI / 2;
  patch.position.y = 0.008;
  root.add(patch);
}

const foxFur = 0xff6c24,
  cream = 0xfff0d3,
  soot = 0x38222c,
  fawn = 0xefba7d,
  gold = 0xffb349;
const sides = [-1, 1];

function headDetails(builder, head, deer) {
  const { joint, loft, rod, oval } = builder;
  const ears = [],
    eyes = [];
  const fur = deer ? fawn : foxFur;
  loft(
    head,
    fur,
    [
      [-0.204, 0, 0, 0.01, 0.008],
      [-0.169, 0.005, 0, 0.125, 0.14],
      [-0.065, 0.004, 0, 0.194, 0.213],
      [0.035, 0.008, 0, 0.208, 0.224],
      [0.122, 0.006, 0, 0.174, 0.196],
      [0.18, -0.006, 0, 0.114, 0.14],
      [0.242, -0.043, 0, 0.076, 0.091],
      [0.304, -0.064, 0, 0.05, 0.06],
      [0.325, -0.065, 0, 0.002, 0.002],
    ],
    false,
    20,
  );
  for (const side of sides) {
    const z = side;
    // White muzzle sweeps back to cheek tufts under the dark eyes.
    oval(head, cream, 0.072, -0.088, z * 0.117, 0.161, 0.093, 0.119, -0.225, z * 0.28);
    if (!deer) {
      loft(head, cream, [
        [-0.092, -0.018, z * 0.28, 0.002, 0.002],
        [-0.039, -0.049, z * 0.216, 0.046, 0.044],
        [0.012, -0.077, z * 0.164, 0.072, 0.066],
        [0.088, -0.092, z * 0.13, 0.058, 0.053],
      ]);
      loft(head, cream, [
        [-0.103, -0.119, z * 0.236, 0.001, 0.001],
        [-0.005, -0.115, z * 0.158, 0.05, 0.056],
        [0.063, -0.11, z * 0.122, 0.056, 0.048],
      ]);
    } else {
      oval(head, 0xffe1aa, 0.083, 0.083, z * 0.162, 0.064, 0.042, 0.051, 0.18);
    }
    const eye = joint(head, 0.155, 0.019, z * 0.151);
    eye.rotation.y = -z * 0.71;
    eyes.push(eye);
    oval(eye, 0x3b1d25, 0, 0, 0, 0.038, 0.052, 0.047);
    oval(eye, 0x130e1c, 0.012, 0.003, 0, 0.029, 0.044, 0.041);
    oval(eye, 0xfffaff, 0.038, 0.022, z * 0.008, 0.012, 0.014, 0.014);
    oval(eye, 0xf9b774, 0.036, -0.012, -z * 0.014, 0.005, 0.007, 0.007);
    const ear = joint(head, -0.047, 0.114, z * 0.133);
    ears.push(ear);
    const wide = deer ? 0.072 : 0.1;
    loft(
      ear,
      fur,
      [
        [0, 0, 0, 0.052, wide * 0.75],
        [0, 0.069, 0, 0.071, wide],
        [0, 0.18, 0, 0.04, wide * 0.61],
        [0, 0.253, 0, 0.015, 0.025],
        [0, 0.281, 0, 0.002, 0.003],
      ],
      true,
    );
    loft(
      ear,
      deer ? 0xb96859 : soot,
      [
        [0.049, 0.028, 0, 0.02, 0.021],
        [0.055, 0.079, 0, 0.025, wide * 0.75],
        [0.042, 0.144, 0, 0.021, wide * 0.54],
        [0.017, 0.235, 0, 0.006, 0.008],
      ],
      true,
    );
    loft(
      ear,
      0xffbaa2,
      [
        [0.071, 0.046, 0, 0.007, 0.02],
        [0.078, 0.086, 0, 0.013, wide * 0.51],
        [0.049, 0.157, 0, 0.012, wide * 0.34],
        [0.032, 0.2, 0, 0.003, 0.004],
      ],
      true,
    );
    if (deer) {
      const branch = (a, b, r, s) => {
        rod(head, gold, [a[0], a[1], a[2] * z], [b[0], b[1], b[2] * z], r, s);
        oval(head, 0xffcd68, b[0], b[1], b[2] * z, s, s, s);
      };
      const a = [-0.06, 0.153, 0.076],
        b = [-0.085, 0.272, 0.135],
        c = [-0.112, 0.356, 0.232],
        d = [-0.133, 0.461, 0.276],
        e = [-0.112, 0.55, 0.282];
      branch(a, b, 0.032, 0.025);
      branch(b, c, 0.025, 0.024);
      branch(c, d, 0.024, 0.02);
      branch(d, e, 0.02, 0.009);
      branch(b, [-0.018, 0.373, 0.136], 0.019, 0.011);
      branch(c, [-0.069, 0.486, 0.183], 0.019, 0.009);
      branch(d, [-0.102, 0.506, 0.379], 0.017, 0.008);
    }
  }
  if (deer) {
    for (let i = -1; i <= 1; i++)
      oval(head, cream, 0.141, 0.114 - 0.024 * Math.abs(i), 0.048 * i, 0.021, 0.024, 0.02);
  }
  oval(head, cream, 0.219, -0.093, 0, 0.115, 0.071, 0.106);
  oval(head, 0x281723, 0.318, -0.051, 0, 0.041, 0.038, 0.051);
  oval(head, 0xb68d75, 0.344, -0.03, 0.011, 0.011, 0.008, 0.014);
  return { ears, eyes };
}

function costume(builder, neck, deer) {
  const { oval, loft, rod } = builder;
  const fabric = deer ? 0xd42336 : 0x008581;
  const y = deer ? 0.207 : 0.087,
    r = deer ? 0.176 : 0.207;
  oval(neck, fabric, 0, y, 0, r, 0.078, r);
  oval(neck, deer ? 0xff4449 : 0x15a596, 0, y + 0.035, 0, r * 0.986, 0.042, r * 0.986);
  oval(neck, gold, r + 0.009, y - 0.057, 0, 0.048, 0.046, 0.046);
  oval(neck, 0xffffce, r + 0.037, y - 0.039, 0.022, 0.013, 0.011, 0.01);
  if (!deer) {
    loft(neck, fabric, [
      [-0.203, -0.181, 0.177, 0.001, 0.001],
      [-0.2, -0.181, 0.177, 0.047, 0.02],
      [-0.128, -0.151, 0.178, 0.059, 0.025],
      [-0.089, -0.043, 0.184, 0.06, 0.023],
      [0, 0.093, 0.184, 0.057, 0.026],
    ]);
    rod(neck, 0xfde8ae, [-0.17, -0.21, 0.198], [-0.17, -0.128, 0.198], 0.012, 0.013);
    oval(neck, fabric, -0.01, 0.059, 0.185, 0.063, 0.066, 0.059);
  }
}

function figure(scene, clickables, deer, uniforms) {
  const kind = deer ? 'deer' : 'fox';
  const root = new T.Group();
  root.name = kind;
  scene.add(root);
  const builder = makeFigure(root, uniforms),
    { joint, oval, loft, rod } = builder;
  const level = deer ? 0.787 : 0.42;
  const body = joint(root, 0, level, 0);
  const coat = deer ? fawn : foxFur;
  const reach = deer ? 0.29 : 0.21;
  if (deer) {
    loft(
      body,
      fawn,
      [
        [-0.534, 0.045, 0, 0.017, 0.019],
        [-0.485, 0.036, 0, 0.163, 0.17],
        [-0.343, 0, 0, 0.246, 0.215],
        [-0.16, 0, 0, 0.218, 0.202],
        [0.036, -0.012, 0, 0.229, 0.221],
        [0.223, -0.023, 0, 0.275, 0.225],
        [0.328, -0.012, 0, 0.238, 0.17],
        [0.426, 0.029, 0, 0.122, 0.107],
        [0.436, 0.047, 0, 0.03, 0.03],
      ],
      false,
      20,
      true,
    );
    oval(body, cream, 0.032, -0.179, 0, 0.295, 0.097, 0.17);
  } else {
    loft(
      body,
      foxFur,
      [
        [-0.428, 0, 0, 0.008, 0.008],
        [-0.368, 0.012, 0, 0.131, 0.126],
        [-0.26, -0.009, 0, 0.181, 0.178],
        [-0.024, 0, 0, 0.168, 0.156],
        [0.149, 0.003, 0, 0.209, 0.174],
        [0.302, 0.039, 0, 0.184, 0.179],
        [0.367, 0.033, 0, 0.017, 0.021],
      ],
      false,
      18,
    );
    oval(body, cream, 0.237, -0.031, 0, 0.174, 0.188, 0.16, 0.18);
  }
  const tail = joint(body, deer ? -0.451 : -0.328, deer ? 0.118 : 0.021, 0);
  if (deer) {
    oval(tail, cream, -0.093, 0.043, 0, 0.143, 0.066, 0.077, -0.48);
    oval(tail, 0xd7985b, -0.088, 0.081, 0, 0.117, 0.042, 0.069, -0.48);
  } else {
    loft(tail, 0xf76520, [
      [-0.523, 0.018, 0, 0.134, 0.125],
      [-0.412, -0.032, 0, 0.157, 0.134],
      [-0.268, -0.074, 0, 0.126, 0.11],
      [-0.142, -0.054, 0, 0.088, 0.079],
      [0, 0, 0, 0.066, 0.071],
    ]);
    loft(tail, cream, [
      [-0.762, 0.199, 0, 0.002, 0.003],
      [-0.718, 0.131, 0, 0.057, 0.046],
      [-0.61, 0.067, 0, 0.121, 0.106],
      [-0.522, 0.017, 0, 0.136, 0.126],
    ]);
  }
  const neck = joint(body, deer ? 0.251 : 0.185, deer ? 0.079 : 0.07, 0);
  const neckLength = deer ? 0.466 : 0.183;
  loft(
    neck,
    coat,
    [
      [0, -0.108, 0, 0.171, 0.172],
      [0, 0.041, 0, 0.189, 0.159],
      [0, 0.166, 0, 0.134, 0.137],
      [0, neckLength, 0, 0.116, 0.119],
    ],
    true,
  );
  oval(neck, cream, 0.091, deer ? 0.181 : 0.023, 0, 0.072, deer ? 0.243 : 0.147, 0.108, 0.054);
  costume(builder, neck, deer);
  const head = joint(neck, 0, neckLength, 0);
  const { ears, eyes } = headDetails(builder, head, deer);
  const legs = [];
  // Knee and hock joints are solved from the grounded paw rather than
  // swinging the complete legs through the surface.
  for (const front of sides)
    for (const side of sides) {
      const x = front * reach - (deer ? 0.025 : 0),
        z = side * (deer ? 0.123 : 0.103);
      const upper = joint(root),
        lower = joint(root),
        foot = joint(root);
      const r = deer ? 0.086 : 0.071;
      const start = front < 0 ? r * 1.4 : r;
      rod(upper, coat, [0, 0, 0], [0, -1, 0], start, r * 0.65);
      oval(upper, coat, 0, -0.092, 0, start, 0.253, start * 0.975);
      oval(upper, coat, 0, -1, 0, r * 0.65, 0.166, r * 0.65);
      const lowerColor = deer ? 0xcf8e57 : soot;
      rod(lower, lowerColor, [0, 0, 0], [0, -1, 0], r * 0.59, r * 0.42);
      rod(lower, soot, [0, -0.78, 0], [0, -1, 0], r * 0.46, r * 0.463);
      oval(foot, soot, 0.014, 0.041, 0, 0.068, 0.047, 0.052);
      legs.push({ front, x, z, upper, lower, foot });
    }
  const bake = builder.finish();
  const contact = legs.map(() => vec());
  contactShadow(root, contact, deer);
  const pick = new T.MeshBasicMaterial({ visible: false });
  for (const [parent, w, h, d] of [
    [body, deer ? 0.99 : 0.84, deer ? 0.66 : 0.49, 0.43],
    [head, 0.56, deer ? 0.69 : 0.62, 0.568],
    [tail, deer ? 0.284 : 0.62, 0.22, 0.221],
  ]) {
    const box = new T.Mesh(new T.BoxGeometry(w, h, d), pick);
    box.userData.kind = kind;
    if (parent === head) box.position.set(0.034, 0.1, 0);
    if (parent === tail) box.position.set(-w * 0.58, 0, 0);
    parent.add(box);
    clickables.push(box);
  }
  return { kind, deer, root, body, tail, neck, head, ears, eyes, legs, bake, contact, level };
}

// Walk the two banks of snow outside the track. Turning through the
// camera-facing side leaves the long brush well clear of the trains.
function route(u, deer) {
  const t = ((u % 25) + 25) % 25;
  const s = deer ? 1 : -1;
  const advance = smooth((t - 3) / 2.6),
    back = smooth((t - 10) / 3.5),
    home = smooth((t - 21) / 2);
  const turn = smooth((t - 7.2) / 2.8) - smooth((t - 16) / 2.8);
  const yaw = (deer ? PI : 0) + s * (0.245 + turn * (PI - 0.49));
  return {
    x: s * ((deer ? 2.2 : 2.25) - 0.79 * advance + 1.15 * back - 0.36 * home),
    z: 5.87 + 0.125 * sin(turn * PI),
    yaw,
    forward: s * (1 - 2 * turn),
  };
}

function touchDown(t, deer, leg) {
  const p = route(t, deer);
  return { x: p.x + cos(p.yaw) * leg.x + sin(p.yaw) * leg.z, z: p.z - sin(p.yaw) * leg.x + cos(p.yaw) * leg.z };
}

function segment(part, x, y, bx, by, z) {
  part.position.set(x, y, z);
  part.rotation.z = Math.atan2(bx - x, y - by);
  part.scale.y = Math.hypot(by - y, bx - x);
}

function step(animal, leg, index, path, paw) {
  const { root, deer, body, contact } = animal;
  const stride = deer ? 0.57 : 0.47,
    duration = stride * 0.43;
  const offset = [0, 0.5, 0.75, 0.25][index] * stride;
  const start = Math.floor((path + offset) / stride) * stride - offset;
  const q = clamp((path - start) / duration, 0, 1);
  const a = touchDown(start - (stride - duration) / 2, deer, leg);
  const b = touchDown(start + (stride + duration) / 2, deer, leg);
  const x = T.MathUtils.lerp(a.x, b.x, smooth(q)) - root.position.x;
  const z = T.MathUtils.lerp(a.z, b.z, smooth(q)) - root.position.z;
  const lift = Math.min(1, Math.hypot(b.x - a.x, b.z - a.z) * 5);
  const y = (deer ? 0.101 : 0.085) * sin(PI * q) * lift;
  const foot = contact[index];
  const yaw = root.rotation.y;
  foot.set(cos(yaw) * x - sin(yaw) * z, y, sin(yaw) * x + cos(yaw) * z);
  const wave = index === (deer ? 2 : 3) ? paw : 0;
  foot.x += wave * (deer ? 0.079 : 0.115);
  foot.y += wave * (deer ? 0.147 : 0.119);
  leg.foot.position.copy(foot);
  leg.foot.rotation.z = -(y * 3 + wave * 0.28);
  const X = leg.x,
    Y = body.position.y - 0.046,
    Z = leg.z;
  const endY = foot.y + 0.058;
  const half = Math.hypot(X - foot.x, Y - endY) / 2;
  const length = deer ? 0.347 : 0.163;
  const bend = Math.min(deer ? 0.116 : 0.092, Math.sqrt(Math.max(0.00049, length * length - half * half)));
  const kx = (foot.x + X) / 2 - leg.front * bend;
  const ky = (Y + endY) / 2 - (leg.front * bend * (foot.x - X)) / (Y - endY);
  const kz = (Z + foot.z) / 2;
  segment(leg.upper, X, Y, kx, ky, Z);
  segment(leg.lower, kx, ky, foot.x, endY, kz);
  // Roll the limb slightly when the animal pivots around a planted hoof.
  leg.upper.rotation.x = Math.atan2(Z - kz, Y - ky);
  leg.lower.rotation.x = Math.atan2(kz - foot.z, ky - endY);
}

function animate(a, dt, m) {
  const { root, deer, body, tail, head, neck, eyes, ears } = a;
  const calm = m.effect === 3 || m.song === 2;
  const flurry = m.effect === 4,
    playful = m.effect === 5 || m.effect === 6 || m.song === 0;
  const time = m.still ? 0 : m.time;
  const t = time + (deer ? 2.32 : 0.08);
  a.hello = Math.max(0, a.hello - dt);
  const greet = m.still ? 0 : sin((PI * a.hello) / 1.84) ** 2;
  const train = m.running
    ? smooth((m.trainZ - 2.8) / 1.7) * smooth(1 - Math.abs(root.position.x - m.trainX) / 4.25)
    : 0;
  const gaze = clamp(m.look + greet + 0.11 * (m.effect === 1 || m.effect === 7 ? 1 : 0), 0, 1);
  const pace = (deer ? 0.82 : 1.055) * (calm ? 0.66 : playful ? 1.25 : 1);
  const speed = pace * (0.58 + 0.43 * m.speed) * (0.9 + 0.2 * m.energy) * (1 - 0.69 * train) * (1 - greet);
  if (!m.still) a.path += dt * speed;
  const p = route(a.path, deer),
    up = route(a.path + 0.09, deer);
  root.position.set(p.x, 0, p.z);
  root.rotation.y = p.yaw;
  const walk = smooth(Math.abs(up.x - p.x) * 30 + Math.abs(up.yaw - p.yaw) * 7);
  const pulse = m.still ? 0 : m.beat;
  const cycle = (a.path * 2 * PI) / (deer ? 0.57 : 0.47);
  const sniff = (1 - gaze) * (1 - walk) * (0.5 + 0.5 * sin(t * 0.81 + 2.5)) ** 5;
  const hunch = flurry ? 0.09 : 0;
  const paw = greet ** 1.8;
  body.position.y =
    a.level + 0.01 * sin(t * 2.5) + 0.015 * walk * cos(cycle * 2) + 0.012 * pulse - 0.024 * sniff - hunch * 0.19;
  body.rotation.x = 0.025 * walk * sin(cycle);
  for (let i = 0; i < 4; i++) step(a, a.legs[i], i, a.path, paw);
  neck.rotation.z = (deer ? -0.39 : -0.44) - 0.52 * sniff + 0.23 * gaze + 0.044 * cos(t * 1.8) - hunch;
  head.rotation.order = 'YXZ';
  head.rotation.y = 0.744 * p.forward + 0.155 * sin(t * 0.93) - p.forward * train * 0.84;
  head.rotation.z =
    -neck.rotation.z + 0.095 + 0.39 * gaze - 0.54 * sniff - 0.11 * train + 0.047 * sin(t * 2.6) + pulse * 0.05;
  head.rotation.x = 0.08 * sin(t * 1.76) + greet * (deer ? 0.19 : -0.21);
  tail.rotation.z = (deer ? 0 : -0.153) + 0.084 * sin(t * 3.1) - 0.24 * greet + 0.1 * sniff;
  tail.rotation.y =
    (deer ? 0.17 : 0.225) * sin(t * (deer ? 3.3 : 4.15)) + 0.154 * m.wind + greet * 0.27 * sin(t * 13);
  ears.forEach((ear, i) => {
    const flick = Math.max(0, sin(t * 2.26 + i * 3)) ** 15;
    ear.rotation.x = sides[i] * ((deer ? 0.979 : 0.35) + 0.18 * flick + 0.1 * flurry - 0.17 * gaze);
    ear.rotation.z = 0.04 + 0.13 * sin(t * 3 + i) + pulse * 0.126;
    eyes[i].scale.y = 1 - 0.918 * Math.max(0, cos((t + 0.91) * 1.73)) ** 220;
  });
  a.bake();
}

export function createAnimals(scene, clickables) {
  const uniforms = { tint: { value: new T.Color(1, 0.8, 0.6) }, day: { value: 0 } };
  const fox = figure(scene, clickables, false, uniforms);
  const deer = figure(scene, clickables, true, uniforms);
  for (const a of [fox, deer]) {
    a.path = 0;
    a.hello = 0;
  }
  return {
    fox: fox.root,
    deer: deer.root,
    update(dt, mood) {
      uniforms.day.value = mood.day;
      uniforms.tint.value.copy(mood.tint);
      animate(fox, dt, mood);
      animate(deer, dt, mood);
    },
    greet(kind) {
      (kind === 'fox' ? fox : deer).hello = 1.84;
    },
  };
}
