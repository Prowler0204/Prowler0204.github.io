/*
 * Procedural point generators shared by the three design explorations.
 * Prototype code: pure functions that return typed arrays and have no three.js dependency,
 * so each direction can style the same geometry its own way.
 *
 * Loaded as a classic script (not an ES module) so the prototypes open straight from disk.
 */
(function (global) {
  'use strict';

  // Deterministic PRNG (mulberry32) so every reload draws the same scene.
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Standard normal sample (Box–Muller).
  function gauss(r) {
    let u = 0;
    while (u === 0) u = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
  }

  // Smooth 2D value noise with fractal Brownian motion.
  function makeNoise(seed) {
    const r = rng(seed);
    const table = new Float32Array(256 * 256);
    for (let i = 0; i < table.length; i++) table[i] = r();
    const at = (x, y) => table[((y & 255) << 8) | (x & 255)];
    const smooth = (t) => t * t * (3 - 2 * t);
    const n2 = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y);
      const u = smooth(x - xi), v = smooth(y - yi);
      const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
    return function fbm(x, y, octaves) {
      let sum = 0, amp = 0.5, freq = 1, norm = 0;
      for (let o = 0; o < (octaves || 5); o++) {
        sum += amp * n2(x * freq, y * freq);
        norm += amp;
        amp *= 0.5;
        freq *= 2.03;
      }
      return sum / norm;
    };
  }

  const normalize = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const basis = (d) => {
    const ref = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = normalize(cross(d, ref));
    return [u, cross(d, u)];
  };

  /*
   * A branching tree sampled the way a laser scanner sees it: points on bark surfaces
   * and Gaussian clumps of foliage. Classes: 0 = wood, 1 = foliage, 2 = ground.
   */
  function tree(options) {
    const o = Object.assign(
      { seed: 7, depth: 4, height: 1.8, leafPoints: 420, ground: 2600, groundRadius: 1.6, offset: [0, 0, 0], scale: 1 },
      options
    );
    const r = rng(o.seed);
    const P = [];
    const C = [];
    const s = o.scale;
    const put = (x, y, z, c) => {
      P.push(o.offset[0] + x * s, o.offset[1] + y * s, o.offset[2] + z * s);
      C.push(c);
    };

    const foliage = (c, spread, n) => {
      for (let i = 0; i < n; i++) put(c[0] + gauss(r) * spread, c[1] + gauss(r) * spread * 0.8, c[2] + gauss(r) * spread, 1);
    };

    const branch = (p, d, len, rad, depth) => {
      const [u, v] = basis(d);
      const n = Math.max(6, Math.round(len * rad * 5200));
      for (let i = 0; i < n; i++) {
        const t = r();
        const th = r() * Math.PI * 2;
        const rr = rad * (1 - 0.35 * t);
        const cx = Math.cos(th) * rr, cy = Math.sin(th) * rr;
        put(
          p[0] + d[0] * len * t + u[0] * cx + v[0] * cy,
          p[1] + d[1] * len * t + u[1] * cx + v[1] * cy,
          p[2] + d[2] * len * t + u[2] * cx + v[2] * cy,
          0
        );
      }
      const end = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len];
      if (depth === 0) {
        foliage(end, 0.15 + r() * 0.08, o.leafPoints);
        return;
      }
      if (depth <= 1) foliage(end, 0.2, Math.round(o.leafPoints * 0.6));
      const kids = depth >= 3 ? 3 : 2 + (r() < 0.5 ? 1 : 0);
      for (let k = 0; k < kids; k++) {
        const t = k === 0 ? 1 : 0.45 + r() * 0.5; // first child continues the leader
        const start = [p[0] + d[0] * len * t, p[1] + d[1] * len * t, p[2] + d[2] * len * t];
        const phi = (k === 0 ? 0.22 : 0.55) + r() * 0.45;
        const psi = r() * Math.PI * 2;
        const side = [u[0] * Math.cos(psi) + v[0] * Math.sin(psi), u[1] * Math.cos(psi) + v[1] * Math.sin(psi), u[2] * Math.cos(psi) + v[2] * Math.sin(psi)];
        const nd = normalize([
          d[0] * Math.cos(phi) + side[0] * Math.sin(phi),
          d[1] * Math.cos(phi) + side[1] * Math.sin(phi) + 0.22, // grow toward light
          d[2] * Math.cos(phi) + side[2] * Math.sin(phi),
        ]);
        branch(start, nd, len * (0.62 + r() * 0.16), rad * 0.6, depth - 1);
      }
    };

    branch([0, 0, 0], [0, 1, 0], o.height * 0.5, 0.075, o.depth);
    for (let i = 0; i < o.ground; i++) {
      const a = r() * Math.PI * 2;
      const rr = Math.sqrt(r()) * o.groundRadius;
      put(Math.cos(a) * rr, gauss(r) * 0.008, Math.sin(a) * rr, 2);
    }
    return { position: new Float32Array(P), cls: new Float32Array(C), count: C.length };
  }

  /* A height-field terrain sampled on a jittered grid. `height` is normalised to 0..1. */
  function terrain(options) {
    const o = Object.assign({ seed: 11, side: 300, size: 10, amp: 2.4 }, options);
    const r = rng(o.seed);
    const f = makeNoise(o.seed);
    const n = o.side * o.side;
    const position = new Float32Array(n * 3);
    const height = new Float32Array(n);
    let min = Infinity, max = -Infinity, k = 0;
    for (let i = 0; i < o.side; i++) {
      for (let j = 0; j < o.side; j++) {
        const x = ((i + r()) / o.side - 0.5) * o.size;
        const z = ((j + r()) / o.side - 0.5) * o.size;
        const e = f(x * 0.17 + 31.7, z * 0.17 + 7.3, 6);
        const ridge = 1 - Math.abs(2 * f(x * 0.31 + 3.1, z * 0.31 + 9.9, 4) - 1);
        const y = Math.pow(e * 0.72 + ridge * 0.4, 2.1) * o.amp;
        position[k * 3] = x;
        position[k * 3 + 1] = y;
        position[k * 3 + 2] = z;
        height[k] = y;
        if (y < min) min = y;
        if (y > max) max = y;
        k++;
      }
    }
    for (let i = 0; i < n; i++) height[i] = (height[i] - min) / (max - min || 1);
    return { position, height, count: n, min, max };
  }

  /*
   * An outdoor site as seen by an idealised terrestrial scanner at `scanner`.
   * Illustrative only: occlusion is approximated with an angular depth buffer;
   * there is no beam divergence, range noise, intensity or multi-return model.
   * Classes: 0 = ground, 1 = vegetation, 2 = structure, 3 = other.
   */
  function scanSite(options) {
    const o = Object.assign(
      {
        seed: 5,
        scanner: [0, 0.45, 0],
        radius: 6.5,
        groundPoints: 70000,
        trees: [[-2.2, -1.6, 1.1], [1.9, -2.4, 0.9], [3.1, 1.2, 1.2], [-1.4, 2.6, 1.0], [-3.8, 0.6, 0.8]],
        structures: [[0.6, 3.6, 2.4, 0.9, 1.3]], // x, z, width, depth, height
        rocks: [[2.4, -0.4, 0.35]],
        binDeg: 0.45,
      },
      options
    );
    const r = rng(o.seed);
    const f = makeNoise(o.seed + 1);
    const ground = (x, z) => (f(x * 0.22 + 4, z * 0.22 + 2, 4) - 0.5) * 0.6;
    const P = [];
    const C = [];
    const put = (x, y, z, c) => {
      P.push(x, y, z);
      C.push(c);
    };

    for (let i = 0; i < o.groundPoints; i++) {
      const a = r() * Math.PI * 2;
      const rr = 0.25 + (o.radius - 0.25) * Math.pow(r(), 1.35); // denser near the instrument
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      put(x, ground(x, z) + gauss(r) * 0.004, z, 0);
    }

    o.trees.forEach(([x, z, sc], i) => {
      const t = tree({ seed: o.seed * 13 + i, ground: 0, leafPoints: 360, scale: sc, offset: [x, ground(x, z), z], depth: 4 });
      for (let k = 0; k < t.count; k++) put(t.position[k * 3], t.position[k * 3 + 1], t.position[k * 3 + 2], 1);
    });

    o.structures.forEach(([cx, cz, w, d, h]) => {
      const y0 = ground(cx, cz) - 0.05;
      const face = (n, fn) => {
        for (let i = 0; i < n; i++) fn(r(), r());
      };
      const dens = 2600;
      face(w * h * dens, (u, v) => put(cx - w / 2 + u * w, y0 + v * h, cz - d / 2, 2));
      face(w * h * dens, (u, v) => put(cx - w / 2 + u * w, y0 + v * h, cz + d / 2, 2));
      face(d * h * dens, (u, v) => put(cx - w / 2, y0 + v * h, cz - d / 2 + u * d, 2));
      face(d * h * dens, (u, v) => put(cx + w / 2, y0 + v * h, cz - d / 2 + u * d, 2));
      face(w * d * dens, (u, v) => put(cx - w / 2 + u * w, y0 + h, cz - d / 2 + v * d, 2));
    });

    o.rocks.forEach(([cx, cz, rad]) => {
      const y0 = ground(cx, cz);
      for (let i = 0; i < 5000; i++) {
        const uu = r() * 2 - 1, th = r() * Math.PI * 2, sq = Math.sqrt(1 - uu * uu);
        const bump = 1 + (f(th * 2 + 9, uu * 3 + 1, 3) - 0.5) * 0.5;
        const y = y0 + rad * 0.55 * uu * bump;
        if (y < y0 - 0.02) continue;
        put(cx + rad * sq * Math.cos(th) * bump, y, cz + rad * sq * Math.sin(th) * bump, 3);
      }
    });

    // Spherical coordinates from the instrument, then keep only the nearest surface per angular bin.
    const [sx, sy, sz] = o.scanner;
    const n = C.length;
    const az = new Float32Array(n), el = new Float32Array(n), range = new Float32Array(n);
    const bin = (o.binDeg * Math.PI) / 180;
    const cols = Math.ceil((2 * Math.PI) / bin), rows = Math.ceil(Math.PI / bin);
    const nearest = new Float32Array(cols * rows).fill(Infinity);
    const cell = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const dx = P[i * 3] - sx, dy = P[i * 3 + 1] - sy, dz = P[i * 3 + 2] - sz;
      const rr = Math.hypot(dx, dy, dz);
      az[i] = Math.atan2(dz, dx);
      el[i] = Math.asin(dy / (rr || 1));
      range[i] = rr;
      const c = Math.min(cols - 1, Math.floor((az[i] + Math.PI) / bin));
      const w = Math.min(rows - 1, Math.floor((el[i] + Math.PI / 2) / bin));
      cell[i] = w * cols + c;
      if (rr < nearest[cell[i]]) nearest[cell[i]] = rr;
    }
    const keep = [];
    for (let i = 0; i < n; i++) if (range[i] <= nearest[cell[i]] * 1.04 + 0.04) keep.push(i);

    const m = keep.length;
    const out = {
      position: new Float32Array(m * 3),
      cls: new Float32Array(m),
      azimuth: new Float32Array(m), // radians, -π..π
      elevation: new Float32Array(m),
      range: new Float32Array(m),
      count: m,
      sampled: n,
      scanner: o.scanner,
      maxRange: 0,
    };
    keep.forEach((i, j) => {
      out.position.set([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], j * 3);
      out.cls[j] = C[i];
      out.azimuth[j] = az[i];
      out.elevation[j] = el[i];
      out.range[j] = range[i];
      if (range[i] > out.maxRange) out.maxRange = range[i];
    });
    return out;
  }

  /*
   * Lift an image into a relief of points: x/y from pixel position, z from a depth map
   * (`options.depthData`, same size, brighter = nearer). In production the depth map would come
   * from an offline monocular depth model; without one, luminance stands in (prototype only).
   */
  function relief(imageData, options) {
    const o = Object.assign({ step: 3, depth: 0.6, width: 2.4, depthData: null }, options);
    const { width: w, height: h, data } = imageData;
    const D = o.depthData ? o.depthData.data : data;
    const P = [], F = [], RGB = [], Z = [];
    const scale = o.width / w;
    for (let y = 0; y < h; y += o.step) {
      for (let x = 0; x < w; x += o.step) {
        const k = (y * w + x) * 4;
        if (data[k + 3] < 20) continue;
        const R = data[k] / 255, G = data[k + 1] / 255, B = data[k + 2] / 255;
        const z = (0.2126 * D[k] + 0.7152 * D[k + 1] + 0.0722 * D[k + 2]) / 255;
        // deterministic sub-pixel jitter breaks up the sampling lattice
        const jx = ((x * 7919 + y * 104729) % 97) / 97 - 0.5;
        const jy = ((x * 104723 + y * 7907) % 89) / 89 - 0.5;
        const px = (x + jx * o.step * 0.8 - w / 2) * scale, py = (h / 2 - y - jy * o.step * 0.8) * scale;
        P.push(px, py, (z - 0.5) * o.depth + jx * 0.012);
        F.push(px, py, 0); // the same sample laid flat: the image itself
        RGB.push(R, G, B);
        Z.push(1 - z); // 0 = near, 1 = far (matches the scanner's range convention)
      }
    }
    return { position: new Float32Array(P), flat: new Float32Array(F), color: new Float32Array(RGB), depth: new Float32Array(Z), count: RGB.length / 3 };
  }

  /*
   * One tree seen by an idealised terrestrial laser scanner from a single position.
   * Returns both representations of every kept return:
   *   position: the 3D point (x, y, z)
   *   flat:     the same return in the scanner's own image (azimuth, elevation), i.e. the range image
   *   range:    normalised 0 (near) … 1 (far); color: an illustrative "colour panorama" RGB.
   * Illustrative only: no beam divergence, noise, intensity or multi-return model.
   */
  function treeScan(options) {
    const o = Object.assign({ seed: 31, scanner: [0, 1.25, 4.4], scale: 1.25, binDeg: 0.32, groundRadius: 2.2 }, options);
    // Lay the range image out at the tree's distance, so the flat image overlays the tree's silhouette
    // exactly as seen from the scanner and unfolding it reads as true unprojection.
    const angular = o.angular || Math.hypot(o.scanner[0], o.scanner[2]);
    const r = rng(o.seed);
    const t = tree({ seed: o.seed, leafPoints: 470, ground: 0, scale: o.scale });
    const P = Array.from(t.position), C = Array.from(t.cls);
    for (let i = 0; i < 24000; i++) { // ground patch under the tree, denser near the trunk
      const a = r() * Math.PI * 2, rr = o.groundRadius * Math.pow(r(), 0.7);
      P.push(Math.cos(a) * rr, gauss(r) * 0.01, Math.sin(a) * rr);
      C.push(2);
    }
    const [sx, sy, sz] = o.scanner;
    const n = C.length;
    const az = new Float32Array(n), el = new Float32Array(n), rg = new Float32Array(n);
    const bin = (o.binDeg * Math.PI) / 180, cols = Math.ceil((2 * Math.PI) / bin), rows = Math.ceil(Math.PI / bin);
    const nearest = new Float32Array(cols * rows).fill(Infinity), cell = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const dx = P[i * 3] - sx, dy = P[i * 3 + 1] - sy, dz = P[i * 3 + 2] - sz;
      rg[i] = Math.hypot(dx, dy, dz);
      az[i] = Math.atan2(dx, -dz); // 0 = straight ahead (towards -z)
      el[i] = Math.asin(dy / (rg[i] || 1));
      const c = Math.min(cols - 1, Math.floor((az[i] + Math.PI) / bin)), w = Math.min(rows - 1, Math.floor((el[i] + Math.PI / 2) / bin));
      cell[i] = w * cols + c;
      if (rg[i] < nearest[cell[i]]) nearest[cell[i]] = rg[i];
    }
    const keep = [];
    for (let i = 0; i < n; i++) if (rg[i] <= nearest[cell[i]] * 1.02 + 0.02) keep.push(i);
    let rMin = Infinity, rMax = -Infinity, yMin = Infinity, yMax = -Infinity;
    keep.forEach((i) => { rMin = Math.min(rMin, rg[i]); rMax = Math.max(rMax, rg[i]); yMin = Math.min(yMin, P[i * 3 + 1]); yMax = Math.max(yMax, P[i * 3 + 1]); });
    const m = keep.length, cy = (yMin + yMax) / 2;
    let eMin = Infinity, eMax = -Infinity;
    keep.forEach((i) => { eMin = Math.min(eMin, el[i]); eMax = Math.max(eMax, el[i]); });
    const ec = (eMin + eMax) / 2; // centre the range image on the same origin as the cloud
    const out = { position: new Float32Array(m * 3), flat: new Float32Array(m * 3), color: new Float32Array(m * 3), range: new Float32Array(m), cls: new Float32Array(m), count: m, sampled: n };
    const bark = [0.42, 0.33, 0.25], ground = [0.55, 0.5, 0.42];
    keep.forEach((i, j) => {
      out.position.set([P[i * 3], P[i * 3 + 1] - cy, P[i * 3 + 2]], j * 3);
      out.flat.set([az[i] * angular, (el[i] - ec) * angular, 0], j * 3);
      out.range[j] = (rg[i] - rMin) / (rMax - rMin || 1);
      out.cls[j] = C[i];
      let col;
      if (C[i] === 1) { const h = (P[i * 3 + 1] - yMin) / (yMax - yMin || 1), v = r() * 0.18; col = [0.2 + v * 0.6, 0.38 + h * 0.18 + v, 0.18 + v * 0.4]; }
      else col = (C[i] === 0 ? bark : ground).map((c) => c + (r() - 0.5) * 0.08);
      out.color.set(col, j * 3);
    });
    return out;
  }

  /*
   * Gaussians for a procedural tree, for exercising a real splat renderer (Spark).
   * Foliage = flattened discs in random orientations; bark = small elongated splats; ground = flat discs.
   * Returns plain arrays; the caller turns them into Spark splats. Not a reconstruction of anything real.
   */
  function splatTree(options) {
    const o = Object.assign({ seed: 17, scale: 1.2, leafPoints: 300 }, options);
    const r = rng(o.seed + 99);
    const t = tree({ seed: o.seed, leafPoints: o.leafPoints, ground: 5200, groundRadius: 2.2, scale: o.scale });
    const n = t.count;
    const out = { center: t.position, scale: new Float32Array(n * 3), quat: new Float32Array(n * 4), color: new Float32Array(n * 3), opacity: new Float32Array(n), cls: t.cls, count: n };
    for (let i = 0; i < n; i++) {
      const c = t.cls[i];
      let s, col, op;
      if (c === 1) { const v = r(); s = [0.018 + v * 0.016, 0.004, 0.016 + r() * 0.012]; col = [0.16 + v * 0.2, 0.34 + r() * 0.22, 0.14 + v * 0.12]; op = 0.75 + r() * 0.25; }
      else if (c === 0) { s = [0.012, 0.03, 0.012]; col = [0.36 + r() * 0.08, 0.27 + r() * 0.05, 0.2]; op = 0.95; }
      else { s = [0.06, 0.004, 0.06]; col = [0.42 + r() * 0.1, 0.38 + r() * 0.08, 0.3]; op = 0.9; }
      out.scale.set(s, i * 3);
      // random unit quaternion (Shoemake), so discs face every direction
      const u1 = r(), u2 = r(), u3 = r(), a = Math.sqrt(1 - u1), b = Math.sqrt(u1);
      const q = c === 2 ? [0, 0, 0, 1] : [a * Math.sin(2 * Math.PI * u2), a * Math.cos(2 * Math.PI * u2), b * Math.sin(2 * Math.PI * u3), b * Math.cos(2 * Math.PI * u3)];
      out.quat.set(q, i * 4);
      out.color.set(col, i * 3);
      out.opacity[i] = op;
    }
    return out;
  }

  /*
   * Return a copy of `data` with every per-point attribute permuted by the same random order.
   * With points shuffled, drawing the first N is a uniform random subsample, so a
   * density/quality control costs nothing (geometry.setDrawRange).
   */
  function shuffled(data, itemSizes, seed) {
    const r = rng(seed || 1234), n = data.count, idx = new Uint32Array(n);
    for (let i = 0; i < n; i++) idx[i] = i;
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const tmp = idx[i]; idx[i] = idx[j]; idx[j] = tmp; }
    const out = Object.assign({}, data);
    Object.entries(itemSizes).forEach(([key, size]) => {
      const src = data[key];
      if (!src) return;
      const dst = new src.constructor(src.length);
      for (let i = 0; i < n; i++) for (let k = 0; k < size; k++) dst[i * size + k] = src[idx[i] * size + k];
      out[key] = dst;
    });
    return out;
  }

  // Colormap stops sampled from matplotlib's cividis (CVD-friendly, perceptually uniform).
  const CIVIDIS = ['#00224e', '#123570', '#3b496c', '#575d6d', '#707173', '#8a8678', '#a59c74', '#c3b369', '#fee838'];
  // matplotlib magma at 0.1 … 0.9 (perceptually uniform; viridis-family maps are CC0).
  const MAGMA = ['#140e36', '#3b0f70', '#641a80', '#8c2981', '#b73779', '#de4968', '#f7705c', '#fe9f6d', '#fecf92'];

  global.ProtoScenes = { rng, gauss, makeNoise, tree, terrain, scanSite, relief, treeScan, splatTree, shuffled, CIVIDIS, MAGMA };
})(window);
