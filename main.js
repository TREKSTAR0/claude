/*
  CODE MAN  —  everything is drawn as text characters on a canvas. No libraries.

  Scene (loops every 24s):
    0-4s    a man builds himself out of code, feet first
    4-10.7s he walks toward a floating, spinning chair; every step sends a ripple through the ground
    10.7s   he touches the chair -> it explodes into code, he is pushed away slowly
    all the time the whole scene turns slowly

  The chair is drawn with NO depth cues (flat projection, same size/brightness for every
  character), so your brain can flip which way it seems to be spinning.
  Press SPACE to really reverse the chair's spin (before it explodes). Press R to restart.

  Handy URL options:   index.html?t=8   freezes the scene at 8 seconds (good for tweaking)
*/
(() => {
  const W = 1080, H = 1920;
  const cv = document.getElementById('c');
  const ctx = cv.getContext('2d');
  const buf = document.createElement('canvas'); buf.width = W; buf.height = H;
  const b = buf.getContext('2d');
  const small = document.createElement('canvas'); small.width = W / 2; small.height = H / 2;
  const sc = small.getContext('2d');
  const hasFilter = 'filter' in sc;

  // ---------- knobs you can play with ----------
  const T = { loop: 24, walk: 4.4, touch: 10.7, fadeStart: 20.5, fadeEnd: 23.2 };
  const SCALE = 215;          // pixels per metre
  const CX = 540, CY = 1180;  // where the world origin sits on screen
  const PITCH = 0.30;         // camera tilt (radians)
  const SCENE_SPIN = 0.07;    // how fast the whole scene turns (radians/second)
  const YAW0 = -0.55;         // starting angle of the scene
  const CHAIR_SPIN = 0.95;    // chair spin speed (radians/second)
  const FONT = '15px "SF Mono", Menlo, Consolas, monospace';

  const X0 = -2.2, X1 = 1.25;                 // man walks from X0 to X1
  const SPEED = (X1 - X0) / (T.touch - T.walk);
  const CH = { x: 2.1, y: 1.3, z: 0 };       // chair centre
  const A = 0.35, L1 = 0.45, L2 = 0.45;       // leg swing + bone lengths
  const FREQ = SPEED / (4 * (L1 + L2) * Math.sin(A)); // walk cycles per second
  const cp = Math.cos(PITCH), sp = Math.sin(PITCH);

  // ---------- helpers ----------
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const R = rng(20261127);
  const clamp = (v, a, b2) => Math.max(a, Math.min(b2, v));
  const smooth = (a, b2, v) => { const x = clamp((v - a) / (b2 - a), 0, 1); return x * x * (3 - 2 * x); };
  const easeOut = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
  const hash = (i, k) => {
    let h = (Math.imul(i, 374761393) + Math.imul(k, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const randUnit = () => {
    const u = R() * 2 - 1, a = R() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    return [s * Math.cos(a), u, s * Math.sin(a)];
  };
  const CODE = '01{}[]()<>/\\=;:+*#$&|%!?_-xyzfnif'.split('');
  const DIM = ['.', ':', ',', '0', '1', '-', '`', '.', ':'];
  const codeChar = (i, k) => CODE[Math.floor(hash(i, k) * CODE.length)];

  // ---------- ripples (the water-like steps) ----------
  const ripples = [];
  (function () {
    for (let k = 0; ; k++) {
      const t = T.walk + (0.25 + 0.5 * k) / FREQ;
      if (t > T.touch - 0.2) break;
      const mx = X0 + SPEED * (t - T.walk);
      ripples.push({ t, x: mx + 0.30, z: k % 2 === 0 ? 0.11 : -0.11, amp: 0.17, c: 1.1, wl: 0.45, w: 0.55, decay: 0.55 });
    }
    ripples.push({ t: T.touch, x: CH.x, z: 0, amp: 0.45, c: 3.4, wl: 0.8, w: 1.1, decay: 0.5 });
  })();
  function groundY(x, z, t) {
    let y = 0;
    for (const r of ripples) {
      const a = t - r.t;
      if (a < 0 || a > 7) continue;
      const d = Math.hypot(x - r.x, z - r.z);
      const f = d - r.c * a;
      const env = Math.exp(-(f * f) / (r.w * r.w)) * Math.exp(-r.decay * a) / (1 + 0.8 * d);
      y += r.amp * Math.cos(2 * Math.PI * f / r.wl) * env;
    }
    return y;
  }

  // ---------- ground points ----------
  const ground = [];
  for (let x = -4.6; x <= 4.6; x += 0.23) {
    for (let z = -4.6; z <= 4.6; z += 0.23) {
      const jx = x + (R() - 0.5) * 0.08, jz = z + (R() - 0.5) * 0.08;
      if (Math.hypot(jx, jz) < 4.6) ground.push({ x: jx, z: jz, ch: DIM[Math.floor(R() * DIM.length)] });
    }
  }

  // ---------- chair points ----------
  const chair = [];
  const cpush = (lx, ly, lz) => chair.push({ lx, ly, lz });
  const line = (a, c, step) => {
    const n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) / step));
    for (let i = 0; i <= n; i++) cpush(a[0] + (c[0] - a[0]) * i / n, a[1] + (c[1] - a[1]) * i / n, a[2] + (c[2] - a[2]) * i / n);
  };
  for (let x = -0.28; x <= 0.281; x += 0.04) for (let z = -0.28; z <= 0.281; z += 0.04) cpush(x, 0, z);
  for (const sx of [-0.25, 0.25]) for (const sz of [-0.25, 0.25]) line([sx, -0.5, sz], [sx, 0, sz], 0.025);
  for (const sx of [-0.25, 0.25]) line([sx, 0, -0.25], [sx, 0.6, -0.25], 0.025);
  for (const y of [0.6, 0.42, 0.26]) line([-0.25, y, -0.25], [0.25, y, -0.25], 0.025);
  line([-0.25, -0.3, -0.25], [0.25, -0.3, -0.25], 0.025);
  line([-0.25, -0.3, 0.25], [0.25, -0.3, 0.25], 0.025);
  line([-0.25, -0.3, -0.25], [-0.25, -0.3, 0.25], 0.025);
  line([0.25, -0.3, -0.25], [0.25, -0.3, 0.25], 0.025);
  chair.forEach((p, i) => {
    p.delay = R() * 2.2; p.dur = 1.2;
    const s = randUnit(), m = 1.2 + R() * 1.8; p.sv = [s[0] * m, s[1] * m, s[2] * m];
    const dir = [p.lx + (R() - 0.5) * 0.5, p.ly + 0.3 + (R() - 0.5) * 0.5, p.lz + (R() - 0.5) * 0.5];
    const dl = Math.hypot(dir[0], dir[1], dir[2]) || 1;
    const sp2 = 0.8 + 3.6 * Math.pow(R(), 1.5);
    p.vel = [dir[0] / dl * sp2, dir[1] / dl * sp2, dir[2] / dl * sp2];
    p.id = i;
  });
  const chairWorld = (p, psi, bob) => {
    const c = Math.cos(psi), s = Math.sin(psi);
    return [CH.x + p.lx * c + p.lz * s, CH.y + bob + p.ly, CH.z - p.lx * s + p.lz * c];
  };
  const bobAt = t => 0.05 * Math.sin(1.3 * Math.min(t, T.touch));

  // ---------- the man ----------
  // bones: 0 torso, 1 head, 2 thighA, 3 shinA, 4 thighB, 5 shinB, 6 footA, 7 footB,
  //        8 upperArmA, 9 foreArmA, 10 upperArmB, 11 foreArmB
  const BONES = [
    { n: 520 }, { n: 230 }, { n: 200 }, { n: 180 }, { n: 200 }, { n: 180 },
    { n: 50 }, { n: 50 }, { n: 120 }, { n: 100 }, { n: 120 }, { n: 100 }
  ];
  function pose(tt) {
    const c = Math.min(tt, T.touch);
    const wt = Math.max(0, c - T.walk);
    const amp = smooth(0, 0.8, wt);
    const ph = 2 * Math.PI * FREQ * wt;
    const mx = X0 + SPEED * wt;
    const legs = [0, 1].map(s => {
      const p = ph + s * Math.PI;
      const th = amp * A * Math.sin(p);
      const bend = amp * 0.9 * Math.max(0, Math.cos(p));
      const kx = L1 * Math.sin(th), ky = -L1 * Math.cos(th);
      const sa = th - bend;
      return { z: s ? -0.11 : 0.11, p, kx, ky, fx: kx + L2 * Math.sin(sa), fy: ky - L2 * Math.cos(sa) };
    });
    const py = -Math.min(legs[0].fy, legs[1].fy);
    const lean = 0.07 * amp;
    const nx = mx + Math.sin(lean) * 0.62, ny = py + Math.cos(lean) * 0.62;
    const seg = [];
    seg[0] = [mx, py, 0, nx, ny, 0, 0.14, 1.3];
    seg[1] = [nx + 0.03, ny + 0.2, 0, nx + 0.03, ny + 0.2, 0, 0.125, 1];
    legs.forEach((l, s) => {
      seg[2 + s * 2] = [mx, py, l.z, mx + l.kx, py + l.ky, l.z, 0.075, 1];
      seg[3 + s * 2] = [mx + l.kx, py + l.ky, l.z, mx + l.fx, py + l.fy, l.z, 0.06, 1];
      seg[6 + s] = [mx + l.fx, py + l.fy, l.z, mx + l.fx + 0.17, py + l.fy, l.z, 0.045, 1];
    });
    legs.forEach((l, s) => {
      const z = s ? -0.21 : 0.21;
      const th = -amp * 0.5 * Math.sin(l.p);
      const sx = nx, sy = ny - 0.06;
      const ex = sx + 0.32 * Math.sin(th), ey = sy - 0.32 * Math.cos(th);
      const fa = th + 0.25 + amp * 0.7 * Math.max(0, -Math.sin(l.p));
      seg[8 + s * 2] = [sx, sy, z, ex, ey, z, 0.05, 1];
      seg[9 + s * 2] = [ex, ey, z, ex + 0.30 * Math.sin(fa), ey - 0.30 * Math.cos(fa), z, 0.04, 1];
    });
    return seg;
  }
  const standing = pose(0);
  const man = [];
  BONES.forEach((bn, bi) => {
    for (let i = 0; i < bn.n; i++) {
      const al = R() * Math.PI * 2, u = randUnit();
      const p = {
        bone: bi, t: R(), ca: Math.cos(al), sa: Math.sin(al),
        rf: bi === 1 ? 0.75 + 0.25 * R() : 0.55 + 0.45 * Math.sqrt(R()),
        u
      };
      const sg = standing[bi];
      p.h0 = sg[1] + (sg[4] - sg[1]) * p.t;
      p.delay = clamp(p.h0 / 1.9, 0, 1) * 2.0 + R() * 0.7; p.dur = 1.1;
      const s = randUnit(), m = 1.2 + R() * 1.6; p.sv = [s[0] * m, s[1] * m, s[2] * m];
      const dir = randUnit(), vm = 0.04 + R() * 0.22;
      p.vel = [-1.25 * (0.85 + 0.3 * R()) + dir[0] * vm, 0.25 + dir[1] * vm, dir[2] * vm];
      man.push(p);
    }
  });
  man.forEach((p, i) => p.id = i);
  function manPos(p, seg) {
    const sg = seg[p.bone];
    const r = sg[6];
    if (p.bone === 1) return [sg[0] + p.u[0] * r * p.rf, sg[1] + p.u[1] * r * p.rf, sg[2] + p.u[2] * r * p.rf];
    const cx = sg[0] + (sg[3] - sg[0]) * p.t, cy = sg[1] + (sg[4] - sg[1]) * p.t;
    const dx = sg[3] - sg[0], dy = sg[4] - sg[1], len = Math.hypot(dx, dy) || 1;
    const rr = r * p.rf;
    return [cx + (-dy / len) * rr * p.ca, cy + (dx / len) * rr * p.ca, sg[2] + rr * p.sa * sg[7]];
  }
  let touchPose = null, touchMan = null, touchChair = null;

  // ---------- state ----------
  const params = new URLSearchParams(location.search);
  const frozen = params.has('t') ? parseFloat(params.get('t')) : null;
  let psi = 0, spinSign = 1, lastT = 0, startMs = performance.now();

  // ---------- render ----------
  const Q = Array.from({ length: 8 }, () => []);
  const push = (ch, x, y, al) => {
    if (al <= 0.03) return;
    Q[Math.min(7, Math.floor(al * 8))].push(ch, x, y);
  };

  function render(t) {
    // chair angle
    if (frozen !== null) psi = CHAIR_SPIN * Math.min(t, T.touch);
    else {
      if (t < lastT) { psi = 0; touchPose = touchMan = touchChair = null; }
      if (t < T.touch) psi += spinSign * CHAIR_SPIN * (t - lastT);
    }
    lastT = t;
    if (t >= T.touch && !touchPose) {
      touchPose = pose(T.touch);
      touchMan = man.map(p => manPos(p, touchPose));
      const bob = bobAt(T.touch);
      touchChair = chair.map(p => chairWorld(p, psi, bob));
    }

    const yaw = YAW0 + SCENE_SPIN * t;
    const cy_ = Math.cos(yaw), sy_ = Math.sin(yaw);
    const X = (x, y, z) => {
      const xr = x * cy_ + z * sy_, zr = -x * sy_ + z * cy_;
      return [CX + SCALE * xr, CY - SCALE * (y * cp - zr * sp)];
    };
    const g = 1 - smooth(T.fadeStart, T.fadeEnd, t);
    Q.forEach(q => q.length = 0);

    // ground
    const gFade = Math.min(1, t / 0.9);
    for (const p of ground) {
      const y = groundY(p.x, p.z, t);
      const ay = Math.abs(y);
      const r = Math.hypot(p.x, p.z);
      let ch = p.ch;
      if (ay > 0.09) ch = '='; else if (ay > 0.05) ch = '~'; else if (ay > 0.022) ch = '-';
      const al = (0.26 + Math.min(0.7, ay * 9)) * (1 - smooth(3.2, 4.6, r)) * g * gFade;
      const s = X(p.x, y, p.z);
      push(ch, s[0], s[1], al);
    }

    // chair
    const bob = bobAt(t);
    const dtT = t - T.touch;
    for (const p of chair) {
      let pos, al = 0.95, ch;
      if (t < T.touch) {
        const w = chairWorld(p, psi, bob);
        const pr = clamp((t - p.delay) / p.dur, 0, 1), e = easeOut(pr);
        pos = [w[0] + p.sv[0] * (1 - e), w[1] + p.sv[1] * (1 - e), w[2] + p.sv[2] * (1 - e)];
        al = clamp(pr * 3, 0, 1) * (0.35 + 0.6 * pr);
        ch = pr < 1 ? codeChar(p.id + 7000, Math.floor(t * 14)) : CODE[(p.id * 7) % CODE.length];
      } else {
        const w = touchChair[p.id], d = 1.0, k = (1 - Math.exp(-d * dtT)) / d;
        pos = [w[0] + p.vel[0] * k, w[1] + p.vel[1] * k, w[2] + p.vel[2] * k];
        al = 0.95 * (1 - smooth(2.5, 7, dtT));
        ch = codeChar(p.id + 7000, Math.floor(t * 10 + p.id));
      }
      const s = X(pos[0], pos[1], pos[2]);
      push(ch, s[0], s[1], al * g);
    }

    // man
    const seg = t < T.touch ? pose(t) : null;
    for (const p of man) {
      let pos, al = 0.95, ch;
      if (t < T.touch) {
        const w = manPos(p, seg);
        const pr = clamp((t - p.delay) / p.dur, 0, 1), e = easeOut(pr);
        pos = [w[0] + p.sv[0] * (1 - e), w[1] + p.sv[1] * (1 - e), w[2] + p.sv[2] * (1 - e)];
        al = clamp(pr * 3, 0, 1) * (0.35 + 0.6 * pr);
        ch = pr < 1 ? codeChar(p.id, Math.floor(t * 14)) : CODE[(p.id * 5) % CODE.length];
      } else {
        const w = touchMan[p.id], d = 0.22, k = (1 - Math.exp(-d * dtT)) / d;
        pos = [w[0] + p.vel[0] * k, w[1] + p.vel[1] * k, w[2] + p.vel[2] * k];
        ch = dtT < 3 ? (hash(p.id, Math.floor(t * 8)) < 0.12 ? codeChar(p.id, Math.floor(t * 8)) : CODE[(p.id * 5) % CODE.length]) : CODE[(p.id * 5) % CODE.length];
      }
      const s = X(pos[0], pos[1], pos[2]);
      push(ch, s[0], s[1], al * g);
    }

    // draw glyphs
    b.globalCompositeOperation = 'source-over';
    b.fillStyle = '#000'; b.fillRect(0, 0, W, H);
    b.font = FONT; b.textAlign = 'center'; b.textBaseline = 'middle';
    for (let lv = 0; lv < 8; lv++) {
      const q = Q[lv];
      if (!q.length) continue;
      b.fillStyle = `rgba(255,255,255,${(lv + 1) / 8})`;
      for (let i = 0; i < q.length; i += 3) b.fillText(q[i], q[i + 1], q[i + 2]);
    }

    // composite + glow
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(buf, 0, 0);
    if (hasFilter) {
      sc.clearRect(0, 0, small.width, small.height);
      sc.filter = 'blur(4px)';
      sc.drawImage(buf, 0, 0, small.width, small.height);
      sc.filter = 'none';
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.55;
      ctx.drawImage(small, 0, 0, W, H);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    // timer
    const txt = 't ' + t.toFixed(2).padStart(5, '0') + 's';
    ctx.font = '22px "SF Mono", Menlo, Consolas, monospace';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,70,80,0.85)';
    ctx.fillText(txt, W - 46, 96);
    ctx.beginPath(); ctx.arc(W - 46 - ctx.measureText(txt).width - 14, 96, 4, 0, 7); ctx.fill();
  }

  window.__frame = t => { render(t); };

  if (frozen !== null) { render(frozen); return; }

  addEventListener('keydown', e => {
    if (e.code === 'Space') { spinSign *= -1; e.preventDefault(); }
    if (e.key === 'r' || e.key === 'R') { startMs = performance.now(); }
  });
  function loop() {
    const t = ((performance.now() - startMs) / 1000) % T.loop;
    render(t);
    requestAnimationFrame(loop);
  }
  loop();
})();
