/* Interactive figures for main.html (load after scripts/init.js).
   Each demo draws into the <canvas> with the id it names and skips itself when
   that canvas is missing, so slides can be cut or reordered freely. Animated
   demos only redraw while their own slide is on screen. */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Shared helpers                                                      */
  /* ------------------------------------------------------------------ */

  const S = { base01: '#586e75', base00: '#657b83', base0: '#839496', base1: '#93a1a1',
              base2: '#eee8d5', base3: '#fdf6e3', yellow: '#b58900', orange: '#cb4b16',
              red: '#dc322f', magenta: '#d33682', violet: '#6c71c4', blue: '#268bd2',
              cyan: '#2aa198', green: '#859900' };
  const FONT = '"Lato", "Helvetica Neue", Arial, sans-serif';
  const TAU = 2 * Math.PI;
  const SUB = ['₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈'];

  function get(id) {
    const cv = document.getElementById(id);
    return cv ? { cv: cv, ctx: cv.getContext('2d'), W: cv.width, H: cv.height } : null;
  }
  // Pointer position in canvas pixels (reveal.js scales the slides with CSS).
  function ptr(cv, e) {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height };
  }
  function onSlide(cv) {
    const s = cv.closest('section');
    return !s || s.classList.contains('present');
  }
  function animate(cv, step) {
    const f = function (t) { if (onSlide(cv)) step(t); requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }
  function onClick(id, fn) {
    const b = document.getElementById(id);
    if (b) b.addEventListener('click', function (e) { e.preventDefault(); fn(); b.blur(); });
  }
  // h.down(p) may return false to decline the drag (used for plain clicks).
  function drag(cv, h) {
    let last = null;
    cv.addEventListener('pointerdown', function (e) {
      const p = ptr(cv, e);
      if (h.down && h.down(p) === false) return;
      last = p; cv.setPointerCapture(e.pointerId); e.preventDefault();
    });
    cv.addEventListener('pointermove', function (e) {
      if (!last) return;
      const p = ptr(cv, e);
      if (h.move) h.move(p, last);
      last = p;
    });
    const end = function () { if (last && h.up) h.up(); last = null; };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
  }

  // Seeded random numbers, so every figure looks the same on every run.
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(r) { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); }
  function shuffle(a, r) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function perms(n) {
    if (n === 0) return [[]];
    const out = [];
    perms(n - 1).forEach(function (p) {
      for (let k = 0; k <= p.length; k++) out.push(p.slice(0, k).concat([n - 1], p.slice(k)));
    });
    return out;
  }
  function range(n) { const a = []; for (let i = 0; i < n; i++) a.push(i); return a; }
  function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function num(v, k) { return (v < 0 ? '−' : '') + Math.abs(v).toFixed(k); }

  // Drawing
  function txt(ctx, s, x, y, o) {
    o = o || {};
    ctx.font = (o.italic ? 'italic ' : '') + (o.bold ? 'bold ' : '') + (o.size || 16) + 'px ' + FONT;
    ctx.fillStyle = o.color || S.base01;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.base || 'alphabetic';
    ctx.fillText(s, x, y);
  }
  function seg(ctx, x1, y1, x2, y2, color, w, dash) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = w || 1; ctx.setLineDash(dash || []);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.restore();
  }
  function disc(ctx, x, y, r, fill, stroke, w) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w || 1.5; ctx.stroke(); }
  }
  function arrow(ctx, x1, y1, x2, y2, color, w) {
    seg(ctx, x1, y1, x2, y2, color, w);
    const a = Math.atan2(y2 - y1, x2 - x1), h = 7 + 1.5 * (w || 2);
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - h * Math.cos(a - 0.4), y2 - h * Math.sin(a - 0.4));
    ctx.lineTo(x2 - h * Math.cos(a + 0.4), y2 - h * Math.sin(a + 0.4));
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  }
  function star(ctx, x, y, r, fill, stroke) {
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const rr = k % 2 ? 0.45 * r : r, a = -Math.PI / 2 + k * Math.PI / 5;
      ctx.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a));
    }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); }
  }
  function poly(ctx, pts, fill, stroke, w) {
    if (!pts.length) return;
    ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w || 1.5; ctx.stroke(); }
  }
  function bracket(ctx, x, y, h, side) {
    ctx.strokeStyle = S.base01; ctx.lineWidth = 2; ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(x + 7 * side, y); ctx.lineTo(x, y); ctx.lineTo(x, y + h); ctx.lineTo(x + 7 * side, y + h); ctx.stroke();
  }
  function rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function mix(a, b, t) {
    const p = rgb(a), q = rgb(b);
    t = Math.max(0, Math.min(1, t));
    return 'rgb(' + p.map(function (v, i) { return Math.round(v + (q[i] - v) * t); }).join(',') + ')';
  }
  // Draw in a fixed reference frame rw x rh, scaled uniformly into the canvas.
  function fit(g, rw, rh) {
    const s = Math.min(g.W / rw, g.H / rh);
    g.ctx.setTransform(s, 0, 0, s, (g.W - rw * s) / 2, (g.H - rh * s) / 2);
  }
  function unfit(g) { g.ctx.setTransform(1, 0, 0, 1, 0, 0); }

  // 3x3 linear algebra (matrices are arrays of rows)
  function I3() { return [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; }
  function Z3() { return [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; }
  function mm(A, B) { return A.map(function (r) { return [0, 1, 2].map(function (j) { return r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]; }); }); }
  function tp(A) { return [0, 1, 2].map(function (i) { return [A[0][i], A[1][i], A[2][i]]; }); }
  function mv(A, v) { return A.map(function (r) { return r[0] * v[0] + r[1] * v[1] + r[2] * v[2]; }); }
  function vm(v, A) { return [0, 1, 2].map(function (j) { return v[0] * A[0][j] + v[1] * A[1][j] + v[2] * A[2][j]; }); }
  function ip(L, X) { let s = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s += L[i][j] * X[i][j]; return s; }
  function unit(v) { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  function det3(A) {
    return A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) +
           A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
  }
  // exp of the skew matrix with axis vector w (Rodrigues' formula)
  function expSkew(w) {
    const th = Math.hypot(w[0], w[1], w[2]);
    if (th < 1e-12) return I3();
    const k = [w[0] / th, w[1] / th, w[2] / th];
    const K = [[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]], K2 = mm(K, K);
    const s = Math.sin(th), c = 1 - Math.cos(th);
    return [0, 1, 2].map(function (i) { return [0, 1, 2].map(function (j) { return (i === j ? 1 : 0) + s * K[i][j] + c * K2[i][j]; }); });
  }
  function rotAxis(u, t) { const v = unit(u); return expSkew([v[0] * t, v[1] * t, v[2] * t]); }
  function rotX(a) { return expSkew([a, 0, 0]); }
  function rotY(a) { return expSkew([0, a, 0]); }
  function rotZ(a) { return expSkew([0, 0, a]); }
  function randRot(r) { // uniform on SO(3), via a random unit quaternion
    let w = gauss(r), x = gauss(r), y = gauss(r), z = gauss(r);
    const n = Math.hypot(w, x, y, z); w /= n; x /= n; y /= n; z /= n;
    return [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
            [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
            [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]];
  }
  function reortho(X) { // undo rounding drift: Gram-Schmidt on the rows
    const a = unit(X[0]);
    const d = X[1][0] * a[0] + X[1][1] * a[1] + X[1][2] * a[2];
    const b = unit([X[1][0] - d * a[0], X[1][1] - d * a[1], X[1][2] - d * a[2]]);
    return [a, b, [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]];
  }
  // 3D -> screen with a fixed view rotation V and mild perspective
  function viewer(V, cx, cy, s, persp) {
    return function (p) {
      const q = mv(V, p), f = persp ? persp / (persp - q[2]) : 1;
      return [cx + s * f * q[0], cy - s * f * q[1], q[2]];
    };
  }
  function hull(P) { // monotone chain, counter-clockwise
    const p = P.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    const cr = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); };
    const lo = [], up = [];
    p.forEach(function (q) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
    for (let i = p.length - 1; i >= 0; i--) {
      const q = p[i];
      while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
      up.push(q);
    }
    up.pop(); lo.pop();
    return lo.concat(up);
  }
  function clipAbove(P, b) { // polygon intersected with the half-plane y >= b
    const out = [];
    for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length], pin = p[1] >= b, qin = q[1] >= b;
      if (pin) out.push(p);
      if (pin !== qin) { const t = (b - p[1]) / (q[1] - p[1]); out.push([p[0] + t * (q[0] - p[0]), b]); }
    }
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* The orthogonal group: a cube to drag around                         */
  /* ------------------------------------------------------------------ */

  function demoCubeRotate() {
    const g = get('demo-cube-rotate'); if (!g) return;
    const ctx = g.ctx, W = g.W, H = g.H;
    const V = [];
    [-1, 1].forEach(function (x) { [-1, 1].forEach(function (y) { [-1, 1].forEach(function (z) { V.push([x, y, z]); }); }); });
    const faces = [[[0, 1, 3, 2], [-1, 0, 0], S.blue], [[4, 5, 7, 6], [1, 0, 0], S.cyan],
                   [[0, 1, 5, 4], [0, -1, 0], S.green], [[2, 3, 7, 6], [0, 1, 0], S.yellow],
                   [[0, 2, 6, 4], [0, 0, -1], S.magenta], [[1, 3, 7, 5], [0, 0, 1], S.orange]];
    const view = viewer(I3(), W / 2, H / 2, 0.26 * Math.min(W, H), 6);
    let R = mm(rotX(0.45), rotY(-0.6));
    function draw() {
      ctx.clearRect(0, 0, W, H);
      const P = V.map(function (v) { return view(mv(R, v)); });
      faces.map(function (f) { return { f: f, z: f[0].reduce(function (a, i) { return a + P[i][2]; }, 0), nz: mv(R, f[1])[2] }; })
           .sort(function (a, b) { return a.z - b.z; })
           .forEach(function (o) {
             poly(ctx, o.f[0].map(function (i) { return [P[i][0], P[i][1]]; }), mix(o.f[2], S.base3, 0.6 - 0.45 * o.nz), S.base01, 1.5);
           });
    }
    drag(g.cv, { move: function (p, q) {
      R = reortho(mm(expSkew([0.01 * (p.y - q.y), 0.01 * (p.x - q.x), 0]), R));
      draw();
    } });
    draw();
  }

  /* ------------------------------------------------------------------ */
  /* Orthogonal Procrustes in 3D: two point clouds and rubber bands      */
  /* ------------------------------------------------------------------ */

  function inv3(A) {
    const d = det3(A);
    const cof = function (i, j) {
      const r = [0, 1, 2].filter(function (x) { return x !== i; }), s = [0, 1, 2].filter(function (x) { return x !== j; });
      return A[r[0]][s[0]] * A[r[1]][s[1]] - A[r[0]][s[1]] * A[r[1]][s[0]];
    };
    return [0, 1, 2].map(function (i) { return [0, 1, 2].map(function (j) { return ((i + j) % 2 ? -1 : 1) * cof(j, i) / d; }); });
  }
  function logRot(R) { // axis-angle vector w with expSkew(w) = R
    const c = Math.max(-1, Math.min(1, (R[0][0] + R[1][1] + R[2][2] - 1) / 2)), th = Math.acos(c);
    if (th < 1e-9) return [0, 0, 0];
    const s = Math.sin(th);
    if (s > 1e-4) { const k = th / (2 * s); return [k * (R[2][1] - R[1][2]), k * (R[0][2] - R[2][0]), k * (R[1][0] - R[0][1])]; }
    const cols = [0, 1, 2].map(function (j) { return [0, 1, 2].map(function (i) { return R[i][j] + (i === j ? 1 : 0); }); });
    const u = unit(cols.reduce(function (a, b) { return Math.hypot(a[0], a[1], a[2]) >= Math.hypot(b[0], b[1], b[2]) ? a : b; }));
    return [th * u[0], th * u[1], th * u[2]];
  }

  function demoProcrustes() {
    const g = get('demo-procrustes'); if (!g) return;
    const ctx = g.ctx, W = g.W, H = g.H, n = 8;
    const K = 40, DAMP = 5, DT = 1 / 240;             // spring stiffness, damping, physics time step
    const V0 = mm(rotX(0.35), rotY(-0.5));
    const R0 = 0.38 * H, view = viewer(V0, W / 2, H / 2, R0, 6);
    let seed = 7, A = [], B = [], X = I3(), omega = [0, 0, 0], held = false, forceOn = false;
    // points on the unit sphere; B is a rotation of A plus a little noise, pushed back onto the sphere
    function fresh() {
      const r = rng(seed++), X0 = randRot(r);
      A = range(n).map(function () { return unit([gauss(r), gauss(r), gauss(r)]); });
      B = A.map(function (a) { return unit(mv(X0, a).map(function (c) { return c + 0.08 * gauss(r); })); });
    }
    // gradient of sum |X a_i - b_i|^2 as an axis vector w (world frame): exp(-t w) X decreases it fastest
    function grad(Y) {
      const G = Z3();
      A.forEach(function (a, i) {
        const e = mv(Y, a).map(function (c, k) { return c - B[i][k]; });
        for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) G[p][q] += 2 * e[p] * a[q];
      });
      const M = mm(G, tp(Y));
      return [(M[2][1] - M[1][2]) / 2, (M[0][2] - M[2][0]) / 2, (M[1][0] - M[0][1]) / 2];
    }
    // ground state in closed form: the orthogonal polar factor of M = sum b_i a_i^T (Newton iteration)
    function ground() {
      let Y = Z3();
      A.forEach(function (a, i) { for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) Y[p][q] += B[i][p] * a[q]; });
      for (let k = 0; k < 40; k++) {
        const Yi = tp(inv3(Y));
        Y = Y.map(function (row, i) { return row.map(function (v, j) { return (v + Yi[i][j]) / 2; }); });
      }
      if (det3(Y) > 0) return reortho(Y);
      Y = I3(); // reflection is optimal over O(3): settle for the best rotation by descent instead
      for (let k = 0; k < 5000; k++) { const w = grad(Y); Y = reortho(mm(expSkew([-0.03 * w[0], -0.03 * w[1], -0.03 * w[2]]), Y)); }
      return Y;
    }
    fresh(); X = ground();
    onClick('demo-procrustes-new', function () { fresh(); X = ground(); omega = [0, 0, 0]; });
    onClick('demo-procrustes-force', function () {
      forceOn = !forceOn;
      omega = [0, 0, 0];
      const button = document.getElementById('demo-procrustes-force');
      button.textContent = forceOn ? 'Unforced' : 'Forced';
      button.setAttribute('aria-pressed', String(forceOn));
    });
    drag(g.cv, {
      down: function () { held = true; omega = [0, 0, 0]; },
      move: function (p, q) {
        X = reortho(mm(tp(V0), mm(expSkew([0.01 * (p.y - q.y), 0.01 * (p.x - q.x), 0]), mm(V0, X))));
      },
      up: function () { held = false; omega = [0, 0, 0]; }
    });
    animate(g.cv, function () {
      if (forceOn && !held) {
        for (let k = 0; k < 4; k++) { // damped rigid-body motion under the spring torques
          const w = grad(X);
          omega = omega.map(function (o, i) { return o + DT * (-K * w[i] - DAMP * o); });
          X = reortho(mm(expSkew([DT * omega[0], DT * omega[1], DT * omega[2]]), X));
        }
      }
      ctx.clearRect(0, 0, W, H);
      // the sphere: silhouette plus faint equator and meridians (rotated by X), dashed on the far side
      disc(ctx, W / 2, H / 2, R0 * 6 / Math.sqrt(35), 'rgba(238,232,213,0.5)', S.base1, 1.5);
      [[0, 2], [0, 1], [1, 2]].forEach(function (ax) {
        const pts = range(73).map(function (k) {
          const t = TAU * k / 72, v = [0, 0, 0];
          v[ax[0]] = Math.cos(t); v[ax[1]] = Math.sin(t);
          return view(mv(X, v));
        });
        for (let k = 0; k < 72; k++)
          seg(ctx, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], pts[k][2] < 0 ? 'rgba(147,161,161,0.25)' : 'rgba(147,161,161,0.55)', 1, pts[k][2] < 0 ? [3, 3] : null);
      });
      const PA = A.map(function (a) { return view(mv(X, a)); }), PB = B.map(view);
      PA.forEach(function (p, i) { seg(ctx, p[0], p[1], PB[i][0], PB[i][1], S.base1, 2); });
      PA.map(function (p) { return [p, S.red]; }).concat(PB.map(function (p) { return [p, S.blue]; }))
        .sort(function (a, b) { return a[0][2] - b[0][2]; })
        .forEach(function (o) { disc(ctx, o[0][0], o[0][1], 6 + 1.5 * o[0][2], o[1], S.base3, 1.5); });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Constrained Wahba: Procrustes pull, but X must stay near X0         */
  /* ------------------------------------------------------------------ */

  // minimize sum |X a_i - b_i|^2 over X in SO(3) subject to angle(X, X0) <= THETA, which is the same
  // as ||X - X0||_F <= eps with eps^2 = 4 (1 - cos THETA). The free optimum lies outside this ball, so
  // the sphere rests against the constraint. Each red point X a_i can only roam within a cap of angular
  // radius THETA around its reference position X0 a_i (hollow grey dot); the caps are drawn on the sphere.
  // Drag to disturb it; it springs back along the constraint.
  function demoWahbaConstrained() {
    const g = get('demo-wahba-constrained'); if (!g) return;
    const ctx = g.ctx, W = g.W, H = g.H, n = 6, THETA = 0.6;
    const K = 40, DAMP = 5, DT = 1 / 240;
    const V0 = mm(rotX(0.35), rotY(-0.5));
    const R0 = 0.38 * H, view = viewer(V0, W / 2, H / 2, R0, 6);
    let seed = 3, A = [], B = [], X0 = I3(), X = I3(), omega = [0, 0, 0], held = false;
    function fresh() {
      const r = rng(seed++), Xt = randRot(r);
      A = range(n).map(function () { return unit([gauss(r), gauss(r), gauss(r)]); });
      B = A.map(function (a) { return unit(mv(Xt, a).map(function (c) { return c + 0.05 * gauss(r); })); });
      X0 = mm(Xt, rotAxis([gauss(r), gauss(r), gauss(r)], 1.4)); // reference orientation, 1.4 rad from the truth
    }
    function grad(Y) {
      const G = Z3();
      A.forEach(function (a, i) {
        const e = mv(Y, a).map(function (c, k) { return c - B[i][k]; });
        for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) G[p][q] += 2 * e[p] * a[q];
      });
      const M = mm(G, tp(Y));
      return [(M[2][1] - M[1][2]) / 2, (M[0][2] - M[2][0]) / 2, (M[1][0] - M[0][1]) / 2];
    }
    // nearest feasible rotation along the geodesic from X0; returns [Y, wasActive]
    function project(Y) {
      const w = logRot(mm(tp(X0), Y)), th = Math.hypot(w[0], w[1], w[2]);
      if (th <= THETA) return [Y, false];
      const s = THETA / th;
      return [reortho(mm(X0, expSkew([s * w[0], s * w[1], s * w[2]]))), true];
    }
    function ground() { // projected gradient descent from X0
      let Y = X0;
      for (let k = 0; k < 6000; k++) { const w = grad(Y); Y = project(reortho(mm(expSkew([-0.02 * w[0], -0.02 * w[1], -0.02 * w[2]]), Y)))[0]; }
      return Y;
    }
    fresh(); X = ground();
    onClick('demo-wahba-constrained-new', function () { fresh(); X = ground(); omega = [0, 0, 0]; });
    drag(g.cv, {
      down: function () { held = true; omega = [0, 0, 0]; },
      move: function (p, q) {
        X = project(reortho(mm(tp(V0), mm(expSkew([0.01 * (p.y - q.y), 0.01 * (p.x - q.x), 0]), mm(V0, X)))))[0];
      },
      up: function () { held = false; omega = [0, 0, 0]; }
    });
    // circle of angular radius THETA around the unit vector c, as screen points
    function cap(c) {
      const t = Math.abs(c[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
      const u = unit([c[1] * t[2] - c[2] * t[1], c[2] * t[0] - c[0] * t[2], c[0] * t[1] - c[1] * t[0]]);
      const v = [c[1] * u[2] - c[2] * u[1], c[2] * u[0] - c[0] * u[2], c[0] * u[1] - c[1] * u[0]];
      return range(49).map(function (k) {
        const a = TAU * k / 48, cs = Math.cos(THETA), sn = Math.sin(THETA);
        return view([0, 1, 2].map(function (i) { return cs * c[i] + sn * (Math.cos(a) * u[i] + Math.sin(a) * v[i]); }));
      });
    }
    animate(g.cv, function () {
      if (!held) {
        for (let k = 0; k < 4; k++) { // damped rigid-body motion under the pull, kept inside the constraint
          const w = grad(X);
          omega = omega.map(function (o, i) { return o + DT * (-K * w[i] - DAMP * o); });
          const pr = project(reortho(mm(expSkew([DT * omega[0], DT * omega[1], DT * omega[2]]), X)));
          X = pr[0];
          if (pr[1]) omega = omega.map(function (o) { return 0.9 * o; }); // contact with the constraint absorbs energy
        }
      }
      ctx.clearRect(0, 0, W, H);
      disc(ctx, W / 2, H / 2, R0 * 6 / Math.sqrt(35), 'rgba(238,232,213,0.5)', S.base1, 1.5);
      [[0, 2], [0, 1], [1, 2]].forEach(function (ax) {
        const pts = range(73).map(function (k) {
          const t = TAU * k / 72, v = [0, 0, 0];
          v[ax[0]] = Math.cos(t); v[ax[1]] = Math.sin(t);
          return view(mv(X, v));
        });
        for (let k = 0; k < 72; k++)
          seg(ctx, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], pts[k][2] < 0 ? 'rgba(147,161,161,0.25)' : 'rgba(147,161,161,0.55)', 1, pts[k][2] < 0 ? [3, 3] : null);
      });
      // allowed caps around the reference positions X0 a_i
      A.forEach(function (a) {
        const pts = cap(mv(X0, a));
        for (let k = 0; k < 48; k++)
          seg(ctx, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], S.orange, pts[k][2] < 0 ? 1 : 1.8, pts[k][2] < 0 ? [3, 3] : null);
      });
      const PR = A.map(function (a) { return view(mv(X0, a)); });
      const PA = A.map(function (a) { return view(mv(X, a)); }), PB = B.map(view);
      PA.forEach(function (p, i) { seg(ctx, p[0], p[1], PB[i][0], PB[i][1], S.base1, 2); });
      PR.forEach(function (p) { disc(ctx, p[0], p[1], 4, null, S.base01, 1.5); });
      PA.map(function (p) { return [p, S.red]; }).concat(PB.map(function (p) { return [p, S.blue]; }))
        .sort(function (a, b) { return a[0][2] - b[0][2]; })
        .forEach(function (o) { disc(ctx, o[0][0], o[0][1], 6 + 1.5 * o[0][2], o[1], S.base3, 1.5); });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Linear assignment: permutation matrix next to the cost matrix       */
  /* ------------------------------------------------------------------ */

  function demoAssignment() {
    const g = get('demo-assignment'); if (!g) return;
    const ctx = g.ctx, W = g.W, n = 5, cell = 48, y0 = 30, xs = [70, W - 40 - n * cell];
    const all = perms(n);
    let seed = 3, C = [], sigma = [];
    const cost = function (s) { return s.reduce(function (acc, j, i) { return acc + C[i][j]; }, 0); };
    function grid(x, isX) {
      for (let i = 0; i < n; i++) {
        txt(ctx, String(i + 1), x - 12, y0 + cell * (i + 0.5), { align: 'right', base: 'middle', size: 15, color: S.base1 });
        txt(ctx, String(i + 1), x + cell * (i + 0.5), y0 - 9, { align: 'center', size: 15, color: S.base1 });
        for (let j = 0; j < n; j++) {
          const on = sigma[i] === j, cx = x + j * cell, cy = y0 + i * cell;
          ctx.fillStyle = on ? (isX ? S.base01 : S.blue) : S.base3; ctx.fillRect(cx + 1, cy + 1, cell - 2, cell - 2);
          ctx.strokeStyle = S.base2; ctx.lineWidth = 1; ctx.strokeRect(cx + 1, cy + 1, cell - 2, cell - 2);
          txt(ctx, isX ? (on ? '1' : '0') : String(C[i][j]), cx + cell / 2, cy + cell / 2 + 1,
              { align: 'center', base: 'middle', size: 20, bold: on, color: on ? S.base3 : (isX ? S.base1 : S.base01) });
        }
      }
    }
    function draw() { ctx.clearRect(0, 0, W, g.H); grid(xs[0], true); grid(xs[1], false); }
    function fresh() {
      const r = rng(seed++);
      C = range(n).map(function () { return range(n).map(function () { return 1 + Math.floor(9 * r()); }); });
      sigma = shuffle(range(n), r);
      draw();
    }
    drag(g.cv, { down: function (p) {
      xs.forEach(function (x) {
        const j = Math.floor((p.x - x) / cell), i = Math.floor((p.y - y0) / cell);
        if (i >= 0 && i < n && j >= 0 && j < n) { const k = sigma.indexOf(j); sigma[k] = sigma[i]; sigma[i] = j; }
      });
      draw();
      return false;
    } });
    onClick('demo-assignment-best', function () {
      sigma = all.reduce(function (b, s) { return cost(s) < cost(b) ? s : b; }).slice(); draw();
    });
    onClick('demo-assignment-shuffle', fresh);
    fresh();
  }

  /* ------------------------------------------------------------------ */
  /* Quadratic assignment: drag columns to relabel                       */
  /* ------------------------------------------------------------------ */

  function demoQAP() {
    const g = get('demo-qap'); if (!g) return;
    const ctx = g.ctx, W = g.W, H = g.H, n = 6, cell = 34, y0 = 20;
    const xs = [40, (W - n * cell) / 2, W - 40 - n * cell];
    const all = perms(n);
    let seed = 21, A = [], B = [], sigma = [], grab = -1, on = -1, maxA = 1, maxB = 1;
    const obj = function (s) {
      let v = 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) v += A[i][j] * B[s[i]][s[j]];
      return v;
    };
    function heatmap(x, M, max, color, numbers) {
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const t = M[i][j] / max;
        ctx.fillStyle = mix(S.base3, color, t); ctx.fillRect(x + j * cell, y0 + i * cell, cell, cell);
        if (numbers && M[i][j]) txt(ctx, String(M[i][j]), x + (j + 0.5) * cell, y0 + (i + 0.5) * cell + 1,
                                    { align: 'center', base: 'middle', size: 14, color: t > 0.55 ? S.base3 : S.base01 });
      }
      ctx.strokeStyle = S.base1; ctx.lineWidth = 1.5; ctx.strokeRect(x, y0, n * cell, n * cell);
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      const PB = sigma.map(function (si) { return sigma.map(function (sj) { return B[si][sj]; }); });
      const X = range(n).map(function () { return range(n).map(function () { return 0; }); });
      sigma.forEach(function (s, i) { X[s][i] = 1; });
      heatmap(xs[0], A, maxA, S.violet, true);
      heatmap(xs[1], X, 1, S.base01, false);
      heatmap(xs[2], PB, maxB, S.blue, true);
      if (grab >= 0) {
        ctx.strokeStyle = S.orange; ctx.lineWidth = 3;
        ctx.strokeRect(xs[1] + grab * cell, y0 - 2, cell, n * cell + 4);
        ctx.strokeRect(xs[2] + grab * cell, y0 - 2, cell, n * cell + 4);
        ctx.strokeRect(xs[2] - 2, y0 + grab * cell, n * cell + 4, cell);
      }
    }
    function fresh() {
      const r = rng(seed++);
      A = range(n).map(function () { return range(n).map(function () { return 0; }); });
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) A[i][j] = A[j][i] = r() < 0.55 ? 1 + Math.floor(8 * r()) : 0;
      const pts = range(n).map(function () { return [r(), r()]; });
      B = pts.map(function (p) { return pts.map(function (q) { return Math.round(10 * Math.hypot(p[0] - q[0], p[1] - q[1])); }); });
      maxA = Math.max(1, Math.max.apply(null, A.map(function (row) { return Math.max.apply(null, row); })));
      maxB = Math.max(1, Math.max.apply(null, B.map(function (row) { return Math.max.apply(null, row); })));
      sigma = shuffle(range(n), r); grab = -1;
      draw();
    }
    const col = function (p) { return Math.max(0, Math.min(n - 1, Math.floor((p.x - xs[on]) / cell))); };
    // grab a column of X or of X^T B X and drag it sideways; it swaps places as it passes other columns
    drag(g.cv, {
      down: function (p) {
        on = -1;
        [1, 2].forEach(function (k) { if (p.x >= xs[k] && p.x < xs[k] + n * cell && p.y >= y0 && p.y < y0 + n * cell) on = k; });
        if (on < 0) return false;
        grab = col(p); draw();
      },
      move: function (p) {
        const k = col(p);
        if (k !== grab) { const t = sigma[grab]; sigma[grab] = sigma[k]; sigma[k] = t; grab = k; }
        draw();
      },
      up: function () { grab = -1; draw(); }
    });
    onClick('demo-qap-best', function () {
      sigma = all.reduce(function (b, s) { return obj(s) < obj(b) ? s : b; }).slice(); grab = -1; draw();
    });
    onClick('demo-qap-shuffle', fresh);
    fresh();
  }

  /* ------------------------------------------------------------------ */
  /* TSP as a QAP: a weighted complete graph and one tour (static)       */
  /* ------------------------------------------------------------------ */

  function demoTSP() {
    const g = get('demo-tsp'); if (!g) return;
    const ctx = g.ctx, W = g.W, H = g.H, n = 5, r = rng(41);
    const pos = range(n).map(function (k) { const a = -Math.PI / 2 + TAU * k / n; return [W / 2 + 0.40 * W * Math.cos(a), H / 2 + 6 + 0.42 * H * Math.sin(a)]; });
    const C = range(n).map(function () { return range(n).map(function () { return 0; }); });
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) C[i][j] = C[j][i] = 1 + Math.floor(9 * r());
    const len = function (t) { let s = 0; for (let k = 0; k < n; k++) s += C[t[k]][t[(k + 1) % n]]; return s; };
    const tour = perms(n - 1).map(function (p) { return [0].concat(p.map(function (x) { return x + 1; })); })
                             .reduce(function (b, t) { return len(t) < len(b) ? t : b; });
    const onTour = function (i, j) { for (let k = 0; k < n; k++) { const a = tour[k], b = tour[(k + 1) % n]; if ((a === i && b === j) || (a === j && b === i)) return true; } return false; };
    const pairs = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([i, j, onTour(i, j)]);
    pairs.sort(function (a, b) { return a[2] - b[2]; }); // tour edges on top
    pairs.forEach(function (e) { seg(ctx, pos[e[0]][0], pos[e[0]][1], pos[e[1]][0], pos[e[1]][1], e[2] ? S.blue : S.base1, e[2] ? 4 : 1.5); });
    pairs.forEach(function (e) {
      const m = [(pos[e[0]][0] + pos[e[1]][0]) / 2, (pos[e[0]][1] + pos[e[1]][1]) / 2];
      disc(ctx, m[0], m[1], 12, S.base3, e[2] ? S.blue : S.base1, 1.5);
      txt(ctx, String(C[e[0]][e[1]]), m[0], m[1] + 1, { align: 'center', base: 'middle', size: 15, bold: e[2], color: e[2] ? S.blue : S.base01 });
    });
    pos.forEach(function (p, i) {
      disc(ctx, p[0], p[1], 15, S.base3, S.base01, 2);
      txt(ctx, String(i + 1), p[0], p[1] + 1, { align: 'center', base: 'middle', size: 16 });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Unbalanced Procrustes: two side-by-side panels                      */
  /* ------------------------------------------------------------------ */

  // Both versions show the 3D scene (sphere turning with X, fixed image plane z = 0) on the left.
  // decomp = false: left, red AX joined to its purple projection AXP; right, the image plane seen
  //                 straight on, purple AXP joined to the blue targets B.
  // decomp = true:  left, orange drops from AX to the plane (the distance to its projection);
  //                 right, the same 3D scene with AX joined to B in 3D, as in balanced Procrustes.
  function demoUPP(id, decomp) {
    const g = get(id); if (!g) return;
    const ctx = g.ctx, W = g.W, H = g.H, d = 7;
    const r = rng(11);
    const A = range(d).map(function () { return unit([gauss(r), gauss(r), gauss(r)]); });
    const X0 = randRot(r);
    // B: the projection of a rotation of A, plus noise
    const noise = 0.15;
    const B = A.map(function (a) { const q = vm(a, X0); return [q[0] + noise * gauss(r), q[1] + noise * gauss(r)]; });
    const rr = rng(99);
    let X = randRot(rr), steps = 0;
    const Vv = mm(rotX(-1.05), rotZ(0.5)), persp = 7, sc = 0.34 * H;
    const viewL = viewer(Vv, W / 4, H / 2 + 0.03 * H, sc, persp), viewR = viewer(Vv, 3 * W / 4, H / 2 + 0.03 * H, sc, persp);
    const ext = 1.25, sc2 = (H - 30) / (2 * ext); // half-width of the plane square; scale of the flat right panel
    const flat = function (v) { return [3 * W / 4 + sc2 * v[0], H / 2 - sc2 * v[1]]; };
    // one step of Riemannian gradient descent on SO(3) (points are rows: p = aX); returns |grad|
    function step() {
      const G = Z3();
      A.forEach(function (a, i) {
        const p = vm(a, X), e = [p[0] - B[i][0], p[1] - B[i][1], 0];
        for (let u = 0; u < 3; u++) for (let v = 0; v < 3; v++) G[u][v] += 2 * a[u] * e[v];
      });
      const M = mm(tp(X), G);
      const w = [(M[2][1] - M[1][2]) / 2, (M[0][2] - M[2][0]) / 2, (M[1][0] - M[0][1]) / 2];
      X = reortho(mm(X, expSkew([-0.03 * w[0], -0.03 * w[1], -0.03 * w[2]])));
      return Math.hypot(w[0], w[1], w[2]);
    }
    onClick(id + '-random', function () { X = randRot(rr); steps = 0; });
    onClick(id + '-descend', function () { steps = 4000; });
    drag(g.cv, { move: function (p, q) {
      steps = 0;
      const Rd = expSkew([0.01 * (p.y - q.y), 0.01 * (p.x - q.x), 0]);
      X = reortho(mm(X, mm(tp(Vv), mm(tp(Rd), Vv))));
    } });
    // the tilted image plane, and the sphere with great circles that turn with X
    function backdrop(view) {
      poly(ctx, [[-ext, -ext, 0], [ext, -ext, 0], [ext, ext, 0], [-ext, ext, 0]].map(view), 'rgba(38,139,210,0.08)', S.base1, 1);
      const o = view([0, 0, 0]);
      disc(ctx, o[0], o[1], sc * persp / Math.sqrt(persp * persp - 1), 'rgba(238,232,213,0.35)', S.base1, 1.2);
      [[0, 2], [0, 1], [1, 2]].forEach(function (ax) {
        const pts = range(73).map(function (k) {
          const t = TAU * k / 72, v = [0, 0, 0];
          v[ax[0]] = Math.cos(t); v[ax[1]] = Math.sin(t);
          return view(vm(v, X));
        });
        for (let k = 0; k < 72; k++)
          seg(ctx, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], pts[k][2] < 0 ? 'rgba(147,161,161,0.25)' : 'rgba(147,161,161,0.55)', 1, pts[k][2] < 0 ? [3, 3] : null);
      });
    }
    // points as [screen point, colour], drawn back to front
    function dots(list) {
      list.sort(function (a, b) { return a[0][2] - b[0][2]; })
          .forEach(function (e) { disc(ctx, e[0][0], e[0][1], 5.5 + 0.8 * e[0][2], e[1], S.base3, 1.5); });
    }
    const tag = function (pts, col) { return pts.map(function (q) { return [q, col]; }); };
    animate(g.cv, function () {
      for (let k = 0; k < 10 && steps > 0; k++) { steps--; if (step() < 1e-4) steps = 0; }
      ctx.clearRect(0, 0, W, H);
      seg(ctx, W / 2, 12, W / 2, H - 12, S.base2, 1.5);
      const P = A.map(function (a) { return vm(a, X); });
      const onPlane = function (p) { return [p[0], p[1], 0]; };
      // left half: AX and its projection onto the plane
      backdrop(viewL);
      const red = P.map(viewL), purple = P.map(function (p) { return viewL(onPlane(p)); });
      P.forEach(function (p, i) { seg(ctx, red[i][0], red[i][1], purple[i][0], purple[i][1], decomp ? S.orange : S.base1, decomp ? 2.5 : 1.5); });
      dots(tag(red, S.red).concat(tag(purple, S.violet)));
      if (decomp) { // right half: AX and B, in 3D
        backdrop(viewR);
        const redR = P.map(viewR), blueR = B.map(function (b) { return viewR([b[0], b[1], 0]); });
        P.forEach(function (p, i) { seg(ctx, redR[i][0], redR[i][1], blueR[i][0], blueR[i][1], S.base01, 2); });
        dots(tag(redR, S.red).concat(tag(blueR, S.blue)));
      } else { // right half: the image plane seen straight on, AXP and B
        const c = flat([-ext, ext]), side = 2 * ext * sc2;
        ctx.fillStyle = 'rgba(38,139,210,0.08)'; ctx.fillRect(c[0], c[1], side, side);
        ctx.strokeStyle = S.base1; ctx.lineWidth = 1; ctx.strokeRect(c[0], c[1], side, side);
        const fp = P.map(flat), fb = B.map(flat);
        fp.forEach(function (q, i) { seg(ctx, q[0], q[1], fb[i][0], fb[i][1], S.base01, 2); });
        fb.forEach(function (q) { disc(ctx, q[0], q[1], 6, S.blue, S.base3, 1.5); });
        fp.forEach(function (q) { disc(ctx, q[0], q[1], 6, S.violet, S.base3, 1.5); });
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Rotation synchronization on a graph (planar version)                */
  /* ------------------------------------------------------------------ */

  function demoSync() {
    const g = get('demo-sync'); if (!g) return;
    const ctx = g.ctx, W = g.W, H = g.H, n = 6;
    const pos = range(n).map(function (k) { const a = TAU * k / n - Math.PI / 2; return [210 + 165 * Math.cos(a), H / 2 + 0.36 * H * Math.sin(a)]; });
    const E = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 3], [1, 4]];
    const r = rng(5);
    const phi = pos.map(function () { return TAU * r(); });
    const m = E.map(function (e) { return phi[e[0]] - phi[e[1]] + 0.18 * gauss(r); });
    let th = pos.map(function () { return TAU * r(); }), running = false, active = -1;
    const res = function (k) { return 1 - Math.cos(th[E[k][0]] - th[E[k][1]] - m[k]); };
    onClick('demo-sync-run', function () { running = true; });
    onClick('demo-sync-scramble', function () { th = pos.map(function () { return TAU * Math.random(); }); running = false; });
    drag(g.cv, {
      down: function (p) {
        active = -1;
        pos.forEach(function (q, i) { if (Math.hypot(p.x - q[0], p.y - q[1]) < 32) active = i; });
        if (active < 0) return false;
        running = false;
      },
      move: function (p) { if (active >= 0) th[active] = Math.atan2(-(p.y - pos[active][1]), p.x - pos[active][0]); },
      up: function () { active = -1; }
    });
    animate(g.cv, function () {
      if (running) {
        for (let it = 0; it < 6; it++) {
          const gr = th.map(function () { return 0; });
          E.forEach(function (e, k) { const s = 2 * Math.sin(th[e[0]] - th[e[1]] - m[k]); gr[e[0]] += s; gr[e[1]] -= s; });
          th = th.map(function (t, i) { return t - 0.05 * gr[i]; });
          if (Math.hypot.apply(null, gr) < 1e-4) running = false;
        }
      }
      ctx.clearRect(0, 0, W, H);
      E.forEach(function (e, k) {
        const a = pos[e[0]], b = pos[e[1]];
        seg(ctx, a[0], a[1], b[0], b[1], mix(S.green, S.red, res(k) / 1.2), 4);
      });
      pos.forEach(function (p, i) {
        disc(ctx, p[0], p[1], 26, S.base3, i === active ? S.orange : S.base1, 2);
        const c = Math.cos(th[i]), s = Math.sin(th[i]);
        arrow(ctx, p[0], p[1], p[0] + 20 * c, p[1] - 20 * s, S.red, 2.5);
        arrow(ctx, p[0], p[1], p[0] - 20 * s, p[1] - 20 * c, S.green, 2.5);
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Sign-flip orbit of a point on the sphere                            */
  /* ------------------------------------------------------------------ */

  function demoCube() {
    const g = get('demo-cube'); if (!g) return;
    const ctx = g.ctx, W = g.W, H = g.H, cx = 180, cy = H / 2, R = 0.37 * H;
    const signs = [];
    [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { [-1, 1].forEach(function (c) { signs.push([a, b, c]); }); }); });
    const edges = [];
    for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++)
      if (signs[i].filter(function (v, k) { return v !== signs[j][k]; }).length === 1) edges.push([i, j]);
    animate(g.cv, function (t) {
      const s = t / 1000;
      const V = mm(rotX(0.45), rotY(0.35 + 0.25 * s));
      const pr = function (p) { const q = mv(V, p); return [cx + R * q[0], cy - R * q[1], q[2]]; };
      ctx.clearRect(0, 0, W, H);
      disc(ctx, cx, cy, R, 'rgba(238,232,213,0.55)', S.base1, 1.5);
      [0, 1, 2].forEach(function (ax) {
        const pts = range(73).map(function (k) {
          const a = TAU * k / 72, v = [0, 0, 0];
          v[(ax + 1) % 3] = Math.cos(a); v[(ax + 2) % 3] = Math.sin(a);
          return pr(v);
        });
        for (let k = 0; k < 72; k++) seg(ctx, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], pts[k][2] < 0 ? 'rgba(147,161,161,0.25)' : 'rgba(147,161,161,0.6)', 1);
      });
      const lam = (1 - Math.cos(0.6 * s)) / 2, base = [0.95, 0.25, 0.55];
      const y = unit(base.map(function (c) { return c + lam * (1 - c); }));
      const P = signs.map(function (e) { return pr([e[0] * y[0], e[1] * y[1], e[2] * y[2]]); });
      edges.forEach(function (e) {
        const a = P[e[0]], b = P[e[1]], back = a[2] + b[2] < 0;
        seg(ctx, a[0], a[1], b[0], b[1], back ? mix(S.violet, S.base3, 0.55) : S.violet, 2, back ? [4, 4] : null);
      });
      P.forEach(function (p, i) {
        const me = signs[i].every(function (v) { return v > 0; });
        disc(ctx, p[0], p[1], me ? 8 : 5.5, me ? S.red : (p[2] < 0 ? mix(S.magenta, S.base3, 0.5) : S.magenta));
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* The UPP's spherical objective for n = 3, m = 2                      */
  /* ------------------------------------------------------------------ */

  // f(y) = y^T Q y + ||(I - y y^T) C||_1 on the unit sphere, C = [diag(c1, c2); 0], Q = diag(q).
  // Both terms are unchanged by flipping the sign of any coordinate of y, so a maximizer y* with all
  // coordinates nonzero comes with 8: (+-y1*, +-y2*, +-y3*), a square in (y1, y2) and its mirror image
  // across y3 = 0. Q is chosen so that y* = (0.68, 0.68, 0.27)/|.| is stationary:
  //   q1 = c1^2 / 2S,  q2 = c2^2 / 2S,  q3 = -c1 c2 / (2 S y3*),   S = trace-norm term at y*;
  // numerically these 8 points are then exactly the global maximizers (checked on 400k samples).
  // The peaks are shallow, so colour is by rank (equal-count bands), not by raw value.
  function demoSphereObjective() {
    const g = get('demo-upp-sphere'); if (!g) return;
    const ctx = g.ctx, W = g.W, H = g.H, cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 6;
    const ramp = ['#cce3fd', '#b6d5f8', '#9dc8f7', '#84b9f3', '#6aabf1', '#519ced', '#338ced',
                  '#257de0', '#2370cd', '#1b64be', '#1757ac', '#0f4a96', '#0e3d7e'].map(rgb);
    const levels = 12;
    const c = [2.9, 0.4], ys = unit([0.68, 0.68, 0.27]);
    const S0 = Math.sqrt(c[0] * c[0] * (1 - ys[0] * ys[0]) + c[1] * c[1] * (1 - ys[1] * ys[1]) + 2 * c[0] * c[1] * ys[2]);
    const q = [c[0] * c[0] / (2 * S0), c[1] * c[1] / (2 * S0), -c[0] * c[1] / (2 * S0 * ys[2])];
    const maxima = [];
    [1, -1].forEach(function (a) { [1, -1].forEach(function (b) { [1, -1].forEach(function (d) { maxima.push([a * ys[0], b * ys[1], d * ys[2]]); }); }); });
    let V = mm(rotX(0.5), rotY(-0.4));
    const f = function (y) {
      const tr = c[0] * c[0] * (1 - y[0] * y[0]) + c[1] * c[1] * (1 - y[1] * y[1]);
      return q[0] * y[0] * y[0] + q[1] * y[1] * y[1] + q[2] * y[2] * y[2] + Math.sqrt(Math.max(0, tr + 2 * Math.abs(c[0] * c[1] * y[2])));
    };
    // sorted values on a dense Fibonacci sample: rank(v) = fraction of the sphere below v
    const sorted = (function () {
      const N = 20000, v = new Float64Array(N);
      for (let k = 0; k < N; k++) {
        const z = 1 - 2 * (k + 0.5) / N, rr = Math.sqrt(1 - z * z), a = k * Math.PI * (3 - Math.sqrt(5));
        v[k] = f([rr * Math.cos(a), rr * Math.sin(a), z]);
      }
      return v.sort();
    })();
    const rank = function (v) {
      let lo = 0, hi = sorted.length;
      while (lo < hi) { const m = (lo + hi) >> 1; if (sorted[m] < v) lo = m + 1; else hi = m; }
      return lo / sorted.length;
    };
    const img = ctx.createImageData(W, H), T = new Float32Array(W * H);
    function draw() {
      const Vt = tp(V), d = img.data;
      for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
        const x = (px + 0.5 - cx) / R, yy = (cy - py - 0.5) / R, r2 = x * x + yy * yy, k = py * W + px;
        if (r2 > 1) { T[k] = -1; d[4 * k + 3] = 0; continue; }
        const z = Math.sqrt(1 - r2), t = rank(f(mv(Vt, [x, yy, z])));
        T[k] = t;
        const s = Math.min(ramp.length - 1.001, Math.max(0, t * (ramp.length - 1))), i0 = Math.floor(s), fr = s - i0;
        const shade = 0.78 + 0.22 * z;
        for (let ch = 0; ch < 3; ch++) d[4 * k + ch] = shade * (ramp[i0][ch] + fr * (ramp[i0 + 1][ch] - ramp[i0][ch]));
        d[4 * k + 3] = 255;
      }
      // contour lines where the level index changes between neighbouring pixels
      for (let py = 0; py < H - 1; py++) for (let px = 0; px < W - 1; px++) {
        const k = py * W + px, t = T[k];
        if (t < 0 || T[k + 1] < 0 || T[k + W] < 0) continue;
        const l = Math.floor(t * levels);
        if (l !== Math.floor(T[k + 1] * levels) || l !== Math.floor(T[k + W] * levels)) {
          const ink = t > 0.55 ? 253 : 88;
          for (let ch = 0; ch < 3; ch++) d[4 * k + ch] = 0.45 * d[4 * k + ch] + 0.55 * ink;
        }
      }
      ctx.clearRect(0, 0, W, H);
      ctx.putImageData(img, 0, 0);
      disc(ctx, cx, cy, R, null, S.base1, 1.5);
      maxima.forEach(function (m) {
        const p = mv(V, m);
        if (p[2] > 0.05) disc(ctx, cx + R * p[0], cy - R * p[1], 7, null, S.orange, 3);
      });
    }
    drag(g.cv, { move: function (p, q) {
      V = reortho(mm(expSkew([0.01 * (p.y - q.y), 0.01 * (p.x - q.x), 0]), V));
      draw();
    } });
    draw();
  }

  /* ------------------------------------------------------------------ */
  /* Support function of a nonconvex planar set                          */
  /* ------------------------------------------------------------------ */

  // A nonconvex star-shaped set (filled), its convex hull (dashed), and a dial: the ring around the
  // set. Drag anywhere to turn the knob to a direction v on the circle; the orange point is
  // phi(v) = argmax_{x in S} <v, x>, sitting on the hull boundary. Where the hull
  // has an edge that is not in S, the maximizer jumps across it (and at the exact direction both
  // endpoints are maximizers, shown together). Static until dragged.
  function demoSupport() {
    const g = get('demo-support'); if (!g) return;
    const ctx = g.ctx, W = g.W, H = g.H, cx = W / 2, cy = H / 2, ring = 0.44 * Math.min(W, H), sc = 0.25 * Math.min(W, H);
    const N = 720;
    const set = range(N).map(function (k) {
      const a = TAU * k / N, r = 1 + 0.32 * Math.sin(3 * a) + 0.18 * Math.cos(5 * a + 1);
      return [r * Math.cos(a), r * Math.sin(a)];
    });
    const hp = hull(set);
    const scr = function (p) { return [cx + sc * p[0], cy - sc * p[1]]; };
    let th = 0.9;
    drag(g.cv, {
      down: function (p) { th = Math.atan2(cy - p.y, p.x - cx); draw(); },
      move: function (p) { th = Math.atan2(cy - p.y, p.x - cx); draw(); }
    });
    function draw() {
      const v = [Math.cos(th), Math.sin(th)];
      ctx.clearRect(0, 0, W, H);
      // dial
      disc(ctx, cx, cy, ring, null, S.base1, 2);
      for (let k = 0; k < 24; k++) {
        const a = TAU * k / 24, r0 = ring - (k % 6 ? 4 : 8);
        seg(ctx, cx + r0 * Math.cos(a), cy - r0 * Math.sin(a), cx + ring * Math.cos(a), cy - ring * Math.sin(a), S.base1, 1.5);
      }
      // set and convex hull
      poly(ctx, set.map(scr), '#cce3fd', '#338ced', 2);
      ctx.save(); ctx.setLineDash([6, 5]); poly(ctx, hp.map(scr), null, S.base01, 1.5); ctx.restore();
      // maximizers of <v, x>
      let best = -Infinity;
      set.forEach(function (p) { best = Math.max(best, v[0] * p[0] + v[1] * p[1]); });
      const tops = [];
      set.forEach(function (p) {
        if (v[0] * p[0] + v[1] * p[1] > best - 2e-3 && !tops.some(function (q) { return Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.15; })) tops.push(p);
      });
      // direction v from the centre to the knob
      const knob = [cx + ring * v[0], cy - ring * v[1]];
      seg(ctx, cx, cy, knob[0], knob[1], S.base1, 1.2, [4, 4]);
      if (tops.length > 1) { const a = scr(tops[0]), b = scr(tops[1]); seg(ctx, a[0], a[1], b[0], b[1], S.orange, 3); }
      tops.forEach(function (p) { const q = scr(p); disc(ctx, q[0], q[1], 7, S.orange, S.base3, 2); });
      disc(ctx, knob[0], knob[1], 10, S.orange, S.base3, 2.5);
    }
    draw();
  }

  /* ------------------------------------------------------------------ */
  /* The loop T∘phi(S^1) contracting to a point in the plane            */
  /* ------------------------------------------------------------------ */

  // Same instance as images/support_diagram.svg: lambda = (1,0,0), T(M) = (tr A1 M, tr A2 M), and
  // T∘phi(v) = (x^T A1 x, x^T A2 x) for x the top eigenvector of v1 A1 + v2 A2, which traces the
  // boundary of T(O_lambda). The loop shrinks to a point through the region (shrinking toward an
  // interior point with an inward wobble keeps it inside the convex set); the area it has swept is
  // shaded darker, so by the end it covers everything the loop winds around. Loops forever.
  function demoContractLoop(id) {
    const g = get(id); if (!g) return;
    const ctx = g.ctx, W = g.W, H = g.H, N = 240;
    const A1 = [[2.0, 0.3, 0.0], [0.3, -1.0, 0.4], [0.0, 0.4, 0.2]], A2 = [[0.3, 1.0, 0.0], [1.0, 0.1, 0.5], [0.0, 0.5, -0.6]];
    const quad = function (A, x) { return mv(A, x).reduce(function (s, v, i) { return s + v * x[i]; }, 0); };
    const curve = range(N).map(function (k) {
      const t = TAU * k / N, M = A1.map(function (r, i) { return r.map(function (a, j) { return Math.cos(t) * a + Math.sin(t) * A2[i][j] + (i === j ? 10 : 0); }); });
      let x = [1, 0.3, 0.2];
      for (let it = 0; it < 300; it++) x = unit(mv(M, x)); // power iteration: top eigenvector
      return [quad(A1, x), quad(A2, x)];
    });
    const xs = curve.map(function (p) { return p[0]; }), ys = curve.map(function (p) { return p[1]; });
    const x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    const sc = 0.82 * Math.min(W / (x1 - x0), H / (y1 - y0));
    const scr = function (p) { return [W / 2 + sc * (p[0] - (x0 + x1) / 2), H / 2 - sc * (p[1] - (y0 + y1) / 2)]; };
    const c0 = [0.62 * x0 + 0.38 * x1, 0.45 * y0 + 0.55 * y1]; // interior point the loop contracts to
    const cols = [S.yellow, S.orange, S.red, S.magenta, S.violet, S.blue, S.cyan, S.green];
    const loop = function (s) { // H(s, theta): s = 0 is the boundary curve, s = 1 the point c0
      return curve.map(function (p, k) {
        const wob = 1 - 1.2 * s * (1 - s) * (0.5 + 0.5 * Math.sin(3 * TAU * k / N + 2));
        const f = (1 - s) * wob;
        return scr([c0[0] + f * (p[0] - c0[0]), c0[1] + f * (p[1] - c0[1])]);
      });
    };
    const outer = loop(0);
    const trace = function (pts) { pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); };
    let t0 = null;
    animate(g.cv, function (t) {
      if (t0 === null) t0 = t;
      const T = ((t - t0) / 1000) % 5.2, u = Math.min(1, Math.max(0, (T - 0.8) / 3.2));
      const s = u * u * (3 - 2 * u); // ease in and out
      const cur = loop(s);
      ctx.clearRect(0, 0, W, H);
      ctx.beginPath(); trace(outer); ctx.fillStyle = '#cce3fd'; ctx.fill();          // T(O_lambda)
      ctx.beginPath(); trace(outer); trace(cur); ctx.fillStyle = '#519ced'; ctx.fill('evenodd'); // swept so far
      if (s < 0.999) {
        ctx.beginPath(); trace(cur); ctx.strokeStyle = S.base01; ctx.lineWidth = 2.5; ctx.stroke();
        cols.forEach(function (c, k) { const p = cur[30 * k]; disc(ctx, p[0], p[1], 6, c, S.base3, 1.5); });
      } else disc(ctx, cur[0][0], cur[0][1], 6, S.base01, S.base3, 1.5);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Two-dimensional images of SO(3)                                     */
  /* ------------------------------------------------------------------ */

  function demoImage(id, mode) {
    const g = get(id); if (!g) return;
    const ctx = g.ctx, W = g.W, H = g.H, pad = 36;
    const rs = rng(5), rots = range(2500).map(function () { return randRot(rs); });
    let seed = mode === 'wahba' ? 3 : 8, L1, L2, pts, hp, box, k = 1, ox = 0, oy = 0, b = 0, trail = [], frame = 0;
    const sx = function (x) { return ox + k * (x - box.x0); };
    const sy = function (y) { return oy - k * (y - box.y0); };
    function newMap() {
      const r = rng(seed++);
      const G = function () { return [0, 1, 2].map(function () { return [0, 1, 2].map(function () { return gauss(r); }); }); };
      L1 = G();
      if (mode === 'wahba') { // rank-one constraint u^T X v >= b
        const u = unit([gauss(r), gauss(r), gauss(r)]), v = unit([gauss(r), gauss(r), gauss(r)]);
        L2 = u.map(function (a) { return v.map(function (c) { return a * c; }); });
      } else L2 = G();
      pts = rots.map(function (X) { return [ip(L1, X), ip(L2, X)]; });
      hp = hull(pts);
      box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
      hp.forEach(function (p) { box.x0 = Math.min(box.x0, p[0]); box.x1 = Math.max(box.x1, p[0]); box.y0 = Math.min(box.y0, p[1]); box.y1 = Math.max(box.y1, p[1]); });
      k = Math.min((W - 2 * pad) / (box.x1 - box.x0), (H - 2 * pad - 20) / (box.y1 - box.y0));
      ox = (W - k * (box.x1 - box.x0)) / 2; oy = (H - 20 + k * (box.y1 - box.y0)) / 2;
      b = box.y0 + 0.55 * (box.y1 - box.y0); trail = [];
    }
    function cloud() {
      poly(ctx, hp.map(function (p) { return [sx(p[0]), sy(p[1])]; }), 'rgba(38,139,210,0.10)', S.blue, 1.5);
      ctx.fillStyle = 'rgba(88,110,117,0.35)';
      pts.forEach(function (p) { ctx.fillRect(sx(p[0]) - 1, sy(p[1]) - 1, 2, 2); });
    }
    function drawWahba() {
      ctx.clearRect(0, 0, W, H);
      const ly = sy(b);
      ctx.fillStyle = 'rgba(133,153,0,0.07)'; ctx.fillRect(0, 0, W, ly);
      cloud();
      const feas = clipAbove(hp, b);
      poly(ctx, feas.map(function (p) { return [sx(p[0]), sy(p[1])]; }), 'rgba(133,153,0,0.28)', null);
      seg(ctx, 0, ly, W, ly, S.green, 2, [7, 5]);
      if (feas.length) {
        const o = feas.reduce(function (m, p) { return p[0] < m[0] ? p : m; });
        disc(ctx, sx(o[0]), sy(o[1]), 7, S.red, S.base3, 2);
      }
    }
    newMap();
    if (mode === 'wahba') {
      onClick(id + '-map', function () { newMap(); drawWahba(); });
      drag(g.cv, {
        down: function (p) { b = box.y0 + (oy - p.y) / k; drawWahba(); },
        move: function (p) { b = box.y0 + (oy - p.y) / k; drawWahba(); }
      });
      drawWahba();
      return;
    }
    onClick(id + '-map', newMap);
    animate(g.cv, function (t) {
      const s = t / 1000, ph = Math.PI * (0.5 + 0.45 * Math.sin(0.23 * s)), ps = 0.9 * s;
      const u = [Math.sin(ph) * Math.cos(ps), Math.sin(ph) * Math.sin(ps), Math.cos(ph)];
      const loop = range(121).map(function (j) { const X = rotAxis(u, TAU * j / 120); return [sx(ip(L1, X)), sy(ip(L2, X))]; });
      if (frame++ % 6 === 0) { trail.push(loop); if (trail.length > 40) trail.shift(); }
      ctx.clearRect(0, 0, W, H);
      cloud();
      trail.forEach(function (l, i) {
        ctx.globalAlpha = 0.08 + 0.4 * i / trail.length;
        ctx.beginPath(); l.forEach(function (p, j) { if (j) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
        ctx.strokeStyle = S.magenta; ctx.lineWidth = 1; ctx.stroke();
      });
      ctx.globalAlpha = 1;
      ctx.beginPath(); loop.forEach(function (p, j) { if (j) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
      ctx.strokeStyle = S.magenta; ctx.lineWidth = 3; ctx.stroke();
      const e = [sx(ip(L1, I3())), sy(ip(L2, I3()))];
      disc(ctx, e[0], e[1], 6, S.base01, S.base3, 2);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Static figures: applications                                        */
  /* ------------------------------------------------------------------ */

  function tri(ctx, x, y, ang, size, fill) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(size, 0); ctx.lineTo(-0.7 * size, 0.6 * size); ctx.lineTo(-0.7 * size, -0.6 * size); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); ctx.restore();
  }

  function drawSlam(id, labels) {
    const g = get(id); if (!g) return;
    const ctx = g.ctx; fit(g, 560, 300);
    const N = 14, truth = [], est = [];
    for (let k = 0; k <= N; k++) { const a = TAU * k / N - Math.PI / 2; truth.push([280 + 190 * Math.cos(a), 150 + 95 * Math.sin(a), a + Math.PI / 2]); }
    let x = truth[0][0], y = truth[0][1];
    est.push([x, y, truth[0][2]]);
    for (let k = 1; k <= N; k++) { // dead reckoning: the heading error accumulates
      const dx = truth[k][0] - truth[k - 1][0], dy = truth[k][1] - truth[k - 1][1], e = 0.022 * k, c = Math.cos(e), s = Math.sin(e);
      x += 1.04 * (c * dx - s * dy); y += 1.04 * (s * dx + c * dy);
      est.push([x, y, truth[k][2] + e]);
    }
    ctx.setLineDash([5, 5]); ctx.strokeStyle = S.base1; ctx.lineWidth = 1.5;
    ctx.beginPath(); truth.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke();
    ctx.setLineDash([]); ctx.strokeStyle = S.blue; ctx.lineWidth = 2.5;
    ctx.beginPath(); est.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke();
    seg(ctx, est[N][0], est[N][1], est[0][0], est[0][1], S.red, 2.5, [7, 5]);
    est.forEach(function (p) { tri(ctx, p[0], p[1], p[2], 10, S.orange); });
    if (labels) {
      const mx = (est[N][0] + est[0][0]) / 2, my = (est[N][1] + est[0][1]) / 2;
    }
    unfit(g);
  }

  function drawCryo(id, labels) {
    const g = get(id); if (!g) return;
    const ctx = g.ctx; fit(g, 560, 300);
    const atoms = [[0, 0, 0, 0.42], [0.55, 0.25, 0.1, 0.32], [-0.5, 0.38, -0.2, 0.36], [0.22, -0.55, 0.3, 0.3],
                   [-0.32, -0.35, -0.45, 0.33], [0.1, 0.5, 0.55, 0.28], [0.62, -0.38, -0.3, 0.27], [-0.58, -0.12, 0.48, 0.3]];
    const V = mm(rotX(0.3), rotY(0.5));
    atoms.map(function (a) { const q = mv(V, a); return [110 + 85 * q[0], 140 - 85 * q[1], q[2], a[3]]; })
         .sort(function (p, q) { return p[2] - q[2]; })
         .forEach(function (p) { disc(ctx, p[0], p[1], 85 * p[3], mix(S.violet, S.base3, 0.45 - 0.35 * p[2]), S.violet, 1); });
    const r = rng(17), bs = 80, boxes = [[300, 12], [300, 110], [300, 208]];
    boxes.forEach(function (b) {
      arrow(ctx, 205, 140, b[0] - 8, b[1] + bs / 2, S.base1, 2);
      ctx.save(); ctx.beginPath(); ctx.rect(b[0], b[1], bs, bs); ctx.clip();
      ctx.fillStyle = S.base2; ctx.fillRect(b[0], b[1], bs, bs);
      const Rk = randRot(r);
      atoms.forEach(function (a) {
        const q = mv(Rk, a);
        for (let s = 3; s >= 1; s--) disc(ctx, b[0] + bs / 2 + 34 * q[0], b[1] + bs / 2 - 34 * q[1], 34 * a[3] * (0.6 + 0.3 * s), 'rgba(88,110,117,0.16)');
      });
      for (let i = 0; i < 160; i++) disc(ctx, b[0] + bs * r(), b[1] + bs * r(), 1.2, r() < 0.5 ? 'rgba(88,110,117,0.35)' : 'rgba(253,246,227,0.7)');
      ctx.restore();
      ctx.strokeStyle = S.base1; ctx.lineWidth = 1.5; ctx.strokeRect(b[0], b[1], bs, bs);
    });
    [[0, 0.5], [1, -0.7]].forEach(function (e) {
      const b = boxes[e[0]], c = [b[0] + bs / 2, b[1] + bs / 2], a = e[1];
      seg(ctx, c[0] - 38 * Math.cos(a), c[1] + 38 * Math.sin(a), c[0] + 38 * Math.cos(a), c[1] - 38 * Math.sin(a), S.red, 2.5, [6, 4]);
    });
    if (labels) {
    }
    unfit(g);
  }

  /* ------------------------------------------------------------------ */

  function init() {
    demoCubeRotate();
    demoProcrustes();
    demoWahbaConstrained();
    demoAssignment();
    demoQAP();
    demoTSP();
    demoUPP('demo-upp', false);
    demoUPP('demo-upp-decomp', true);
    demoSync();
    drawSlam('demo-slam', false);
    drawCryo('demo-cryo', false);
    demoSphereObjective();
    demoCube();
    demoSupport();
    demoContractLoop('demo-contract-loop-1');
    demoContractLoop('demo-contract-loop-2');
    demoImage('demo-wahba', 'wahba');
    demoImage('demo-contract', 'loops');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
