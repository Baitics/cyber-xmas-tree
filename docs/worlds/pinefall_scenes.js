import * as T from 'three';

// Indexed by the existing studio effect ID. Lighting, weather and the music
// box remain independently adjustable after a preset has been chosen.
export const SCENES = [
  {
    song: 0,
    top: 0x1c69ae,
    rim: 0xc5e7ff,
    ice: 0xa3defe,
    lights: 0xffdb83,
    wind: 0.22,
    pace: 1.13,
    snow: 0.32,
    glow: 0,
  },
  {
    song: 2,
    top: 0x041433,
    rim: 0x245b8a,
    ice: 0x70f1da,
    lights: 0x6bffe6,
    wind: -0.12,
    pace: 0.71,
    snow: 0.48,
    glow: 1,
  },
  {
    song: 3,
    top: 0x493d84,
    rim: 0xff9c65,
    ice: 0xffad83,
    lights: 0xffaf62,
    wind: -0.25,
    pace: 0.84,
    snow: 0.28,
    glow: 0,
  },
  {
    song: 1,
    top: 0x130f30,
    rim: 0x8f4253,
    ice: 0xffb075,
    lights: 0xffb74f,
    wind: 0.18,
    pace: 0.85,
    snow: 0.23,
    glow: 0,
  },
  {
    song: 2,
    top: 0x345785,
    rim: 0xa1b6d7,
    ice: 0xbddcff,
    lights: 0xffcb7a,
    wind: -0.81,
    pace: 0.72,
    snow: 1,
    glow: 0,
  },
  {
    song: 1,
    top: 0x412759,
    rim: 0xef9dbc,
    ice: 0xff9ec2,
    lights: 0xff99bb,
    wind: 0.56,
    pace: 1.03,
    snow: 0.14,
    glow: 0,
  },
  {
    song: 0,
    top: 0x110936,
    rim: 0x722cb2,
    ice: 0xab8eff,
    lights: 0x53e5ff,
    wind: -0.4,
    pace: 1.19,
    snow: 0.41,
    glow: 0.65,
  },
  {
    song: 3,
    top: 0x0b1846,
    rim: 0x5167a8,
    ice: 0xc3d6ff,
    lights: 0xffce79,
    wind: 0.09,
    pace: 1,
    snow: 0.54,
    glow: 0,
  },
];
const sequence = [0, 5, 2, 3, 4, 1, 6, 7];
const melodies = ['铃儿响叮当', '祝你圣诞快乐', '平安夜', '卡农八音盒'];
const performanceStyles = [
  { pace: 1.32, energy: 0.96, wind: 0.18, accent: 0xffbf64, air: 0xff996d },
  { pace: 1.1, energy: 0.7, wind: 0.08, accent: 0xff988b, air: 0xff7ca6 },
  { pace: 0.66, energy: 0.17, wind: -0.06, accent: 0xa1f3ff, air: 0x4789cf },
  { pace: 0.94, energy: 0.47, wind: 0.02, accent: 0xdbc0ff, air: 0xb598ef },
];
const col = (hex) => new T.Color().setHex(hex, T.LinearSRGBColorSpace);
const smooth = (a, b, f) => a + (b - a) * f;
const uniform = (value) => ({ value });

export function createAtmosphere(still) {
  const mood = {
    time: 0,
    effect: 7,
    day: 0,
    speed: 1,
    wind: 0.09,
    energy: 0.47,
    beat: 0,
    look: 0,
    trainX: 0,
    trainZ: 0,
    running: true,
    still,
    tint: col(0xffd68a),
    song: -1,
    snow: 0.54,
    petals: 0,
  };
  const u = {
    nightTop: uniform(col(0x0b1846)),
    nightRim: uniform(col(0x5167a8)),
    bounce: uniform(col(0xc3d6ff)),
    lampHue: uniform(mood.tint),
    pulse: uniform(0),
    daylight: uniform(0),
    breeze: uniform(0),
    aurora: uniform(0),
    neon: uniform(0),
    storm: uniform(0),
    spring: uniform(0),
    music: uniform(0),
    canon: uniform(0),
    quiet: uniform(0),
    lift: uniform(0),
    wave: uniform(3),
    reflection: uniform(new T.Vector3(0, 0, 0)),
    snowfall: uniform(0),
    snowPhase: uniform(0),
    windPhase: uniform(0),
    colorMix: uniform(0),
  };
  const target = col(0),
    filter = col(0);
  let previous = -1,
    track = -1,
    listen = 0,
    pulse = 0,
    phase = 3;
  function cue() {
    listen = 1;
    phase = 0;
    pulse = 1;
  }
  function step(dt, state, ef) {
    const id = ef.id,
      song = state.playing ? state.song : -1;
    const preset = SCENES[id],
      style = performanceStyles[song];
    const change = id !== previous || track !== song;
    const f = previous < 0 || still ? 1 : 1 - Math.exp(-dt * 2.15);
    if (change && previous >= 0) cue();
    previous = id;
    track = song;
    const accent = (hex, extra, k) => {
      target.setHex(hex, T.LinearSRGBColorSpace);
      if (style) target.lerp(filter.setHex(extra, T.LinearSRGBColorSpace), k);
      return target;
    };
    const set = (p, n) => {
      p.value = smooth(p.value, n, f);
    };
    u.nightTop.value.lerp(accent(preset.top, style?.air, 0.085), f);
    u.nightRim.value.lerp(accent(preset.rim, style?.air, 0.25), f);
    u.bounce.value.lerp(accent(preset.ice, style?.air, 0.34), f);
    mood.tint.lerp(accent(preset.lights, style?.accent, 0.39), f);
    mood.effect = id;
    mood.song = song;
    mood.energy = smooth(mood.energy, style?.energy ?? 0.43, f);
    mood.speed = smooth(mood.speed, T.MathUtils.clamp(preset.pace * (style?.pace ?? 1), 0.5, 1.5), f);
    mood.wind = smooth(mood.wind, preset.wind + (style?.wind ?? 0), f);
    mood.snow = smooth(mood.snow, preset.snow * (song === 2 ? 0.73 : 1), f);
    mood.time += still ? 0 : dt;
    if (!still) {
      pulse *= Math.exp(-5.5 * dt);
      listen *= Math.exp(-1.15 * dt);
      phase += dt * (0.88 + 0.42 * mood.energy);
      u.snowPhase.value += dt * (0.51 + 0.46 * mood.speed + state.blizzardBurst);
      u.windPhase.value += dt * (mood.wind * 1.7 - state.blizzardBurst);
    }
    mood.beat = still ? 0 : Math.max(state.beatPulse, pulse);
    mood.look = still ? 0 : listen;
    set(u.music, style ? 1 : 0);
    set(u.canon, song === 3 ? 1 : 0);
    set(u.quiet, song === 2 ? 1 : 0);
    set(u.lift, song === 1 ? 1 : 0);
    set(u.daylight, ef.day ? 1 : 0);
    set(u.storm, id === 4 ? 1 : 0);
    set(u.spring, id === 5 ? 1 : 0);
    set(u.neon, id === 6 ? 1 : 0);
    set(u.aurora, preset.glow);
    set(u.colorMix, [0.12, 1, 0.35, 0.14, 0.38, 0.8, 0.95, 0.04][id]);
    mood.day = u.daylight.value;
    mood.petals = u.spring.value;
    u.pulse.value = mood.beat;
    u.breeze.value = mood.wind;
    u.wave.value = still ? 3 : phase;
    u.snowfall.value = Math.min(1, mood.snow + state.blizzardBurst * 0.52);
    return mood;
  }
  return { mood, uniforms: u, step, cue };
}

export function installScenes(engine, effects, renderSongs, closeDrawer) {
  const $ = (id) => document.getElementById(id);
  const { state } = engine;
  const toggle = $('sceneAuto'),
    list = $('scenePresets');
  let auto = false;
  for (const id of sequence) {
    const b = document.createElement('button');
    const s = SCENES[id];
    b.dataset.scene = id;
    b.className = 'scene-preset';
    b.style.setProperty('--zenith', '#' + s.top.toString(16).padStart(6, '0'));
    b.style.setProperty('--horizon', '#' + s.rim.toString(16).padStart(6, '0'));
    b.innerHTML =
      '<span class="little-sky" aria-hidden="true"><i></i></span><span>' +
      effects[id].short +
      '<small>♪ ' +
      melodies[s.song] +
      '</small></span>';
    b.onclick = () => {
      auto = false;
      play(id);
      closeDrawer();
    };
    list.append(b);
  }
  function refresh() {
    const visible = state.worldKey === 'pinefall';
    $('sceneButton').hidden = !visible;
    if (!visible || !state.playing) auto = false;
    toggle.setAttribute('aria-pressed', String(auto));
    toggle.textContent = auto ? '停止连播' : '按曲连播';
    for (const b of list.children) {
      const id = Number(b.dataset.scene);
      b.setAttribute(
        'aria-pressed',
        String(state.effect === id && state.song === SCENES[id].song && !state.customActive),
      );
    }
    $('sceneNow').textContent = auto
      ? '曲终后自动换景'
      : state.playing
        ? '正在播放 · ' + melodies[state.song]
        : '选一幅风景，听一首歌';
    $('sceneStop').hidden = !state.playing;
    $('sceneButton').classList.toggle('touring', auto);
  }
  function play(id) {
    state.song = SCENES[id].song;
    engine.setEffect(id);
    renderSongs();
    engine.startMusic();
    refresh();
  }
  toggle.onclick = () => {
    if (auto) {
      auto = false;
      refresh();
      return;
    }
    // The user gesture starts audio. Later transitions occur at a real phrase boundary.
    play(state.effect);
    auto = true;
    refresh();
    closeDrawer();
  };
  $('sceneStop').onclick = () => {
    auto = false;
    engine.stopMusic();
    refresh();
  };
  function cancel() {
    auto = false;
    refresh();
  }
  engine.onPaint = cancel;
  engine.onSongLoop = () => {
    if (!auto || state.worldKey !== 'pinefall') return false;
    play(sequence[(sequence.indexOf(state.effect) + 1) % sequence.length]);
    return true;
  };
  return { refresh, cancel };
}
