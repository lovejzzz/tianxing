// Sculpts the baby dragon used by the egg timer and writes it as one small
// binary. The parts are signed distance fields blended together, so every joint
// is soft, like a vinyl toy. Run: node production/dragon/build.mjs
import { writeFileSync } from "node:fs";

const { min, max, abs, hypot, sin, cos, PI } = Math;
const clamp = (v, a, b) => min(b, max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const egg = (p, c, r) => {
  const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2];
  const k0 = hypot(x, y, z), k1 = hypot(x / r[0], y / r[1], z / r[2]);
  return k1 < 1e-6 ? -min(...r) : k0 * (k0 - 1) / k1;
};
const limb = (p, a, b, ra, rb) => {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const t = clamp((ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2), 0, 1);
  return hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t) - mix(ra, rb, t);
};
const chain = (p, pts, k = 0.04) => {
  let d = 9;
  for (let i = 1; i < pts.length; i += 1) d = smin(d, limb(p, pts[i - 1], pts[i], pts[i - 1][3], pts[i][3]), k);
  return d;
};
const mirror = (p) => [abs(p[0]), p[1], p[2]];

// Mask: 0 skin, 1 belly and muzzle. The shader reads it as a colour blend.
const step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const parts = {
  head: {
    box: [[-0.86, -0.62, -0.72], [0.86, 0.72, 0.92]], cell: 0.036,
    sdf(p) {
      const m = mirror(p);
      let d = egg(p, [0, 0.06, -0.02], [0.62, 0.56, 0.57]);
      d = smin(d, egg(m, [0.27, -0.17, 0.16], [0.29, 0.25, 0.3]), 0.22);      // cheeks
      d = smin(d, egg(p, [0, -0.19, 0.42], [0.29, 0.17, 0.27]), 0.2);          // muzzle
      d = smin(d, egg(m, [0.12, -0.085, 0.6], [0.1, 0.075, 0.1]), 0.1);       // nose
      d = smin(d, egg(m, [0.25, 0.32, 0.36], [0.13, 0.05, 0.09]), 0.16);       // brow
      d = smax(d, -egg(m, [0.275, 0.075, 0.53], [0.175, 0.205, 0.15]), 0.05);  // eye socket
      // The mouth and nostrils are drawn by the shader, where a line stays sharp.
      // Ear frills: two soft lobes behind the cheeks.
      const ear = min(limb(m, [0.5, 0.0, -0.1], [0.79, 0.16, -0.26], 0.1, 0.035), limb(m, [0.5, -0.1, -0.12], [0.74, -0.08, -0.28], 0.09, 0.035));
      d = smin(d, ear, 0.09);
      return d;
    },
    mask: (p) => step(0.0, -0.12, p[1] + 0.06 - 0.1 * step(0.3, 0.6, p[2])) * step(0.02, 0.3, p[2]),
  },
  body: {
    box: [[-0.62, -0.98, -0.56], [0.62, 0.34, 0.62]], cell: 0.045,
    sdf(p) {
      let d = egg(p, [0, -0.52, 0], [0.5, 0.5, 0.45]);
      d = smin(d, egg(p, [0, -0.02, 0], [0.31, 0.34, 0.3]), 0.24);
      // Belly plates.
      if (p[2] > 0) d += 0.011 * step(0.32, 0.2, abs(p[0])) * (0.5 - 0.5 * cos(p[1] * 2 * PI / 0.17)) ** 8;
      return d;
    },
    mask: (p) => step(0.31, 0.24, abs(p[0]) + 0.25 * max(0, p[1])) * step(0.0, 0.16, p[2]),
  },
  // Right arm: reaches forward, paw folded over the shell's rim.
  arm: {
    box: [[-0.2, -0.3, -0.24], [0.42, 0.3, 0.42]], cell: 0.028,
    sdf(p) {
      let d = chain(p, [[0, 0.12, -0.08, 0.13], [0.16, 0.02, 0.06, 0.11], [0.2, 0.06, 0.2, 0.105]], 0.08);
      for (const x of [0.115, 0.2, 0.285]) d = smin(d, chain(p, [[x, 0.05, 0.24, 0.052], [x + (x - 0.2) * 0.15, -0.045, 0.315, 0.044]], 0.03), 0.035);
      return d;
    },
    mask: () => 0,
  },
  // Right wing: three finger bones with a scalloped skin between them.
  wing: {
    box: [[-0.12, -0.42, -0.16], [1.02, 0.86, 0.16]], cell: 0.034, cellZ: 0.017,
    sdf(p) {
      const bend = 0.12 * sin(p[0] * 2.6) * 0.5;
      const q = [p[0], p[1], p[2] + bend - 0.03];
      const tips = [[0.52, 0.74], [0.93, 0.36], [0.86, -0.1], [0.36, -0.32]];
      let bones = chain(q, [[0, 0, 0, 0.075], [0.3, 0.34, 0, 0.056], [0.52, 0.74, 0, 0.026]], 0.05);
      bones = smin(bones, limb(q, [0.3, 0.34, 0], [0.93, 0.36, 0], 0.046, 0.02), 0.05);
      bones = smin(bones, limb(q, [0.3, 0.34, 0], [0.86, -0.1, 0], 0.046, 0.02), 0.05);
      // Skin: the fan of the tips, scooped out between neighbours.
      const poly = [[0, 0], [0.3, 0.34], ...tips, [0.02, -0.14]];
      let inside = -9;
      let area = 9, sign = 1;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
        const [ax, ay] = poly[i], [bx, by] = poly[j];
        const ex = bx - ax, ey = by - ay, wx = q[0] - ax, wy = q[1] - ay, t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1);
        area = min(area, hypot(wx - ex * t, wy - ey * t));
        const c = [q[1] >= ay, q[1] < by, ex * wy > ey * wx];
        if (c.every(Boolean) || c.every((v) => !v)) sign = -sign;
      }
      inside = sign * area;
      for (let i = 1; i < tips.length; i += 1) {
        const [ax, ay] = tips[i - 1], [bx, by] = tips[i];
        const cx = (ax + bx) / 2 + (by - ay) * -0.42, cy = (ay + by) / 2 + (bx - ax) * 0.42;
        inside = smax(inside, -(hypot(q[0] - cx, q[1] - cy) - hypot(ax - cx, ay - cy) * 0.985), 0.03);
      }
      const skin = smax(inside, abs(q[2]) - 0.017, 0.012);
      return smin(bones, skin, 0.035);
    },
    mask: (p) => {
      const b = min(limb(p, [0.3, 0.34, p[2]], [0.93, 0.36, p[2]], 0.05, 0.03), limb(p, [0.3, 0.34, p[2]], [0.86, -0.1, p[2]], 0.05, 0.03), limb(p, [0, 0, p[2]], [0.3, 0.34, p[2]], 0.08, 0.06), limb(p, [0.3, 0.34, p[2]], [0.52, 0.74, p[2]], 0.06, 0.03));
      return step(-0.012, 0.062, b);
    },
  },
  tail: {
    box: [[-0.2, -0.5, -0.24], [0.94, 0.72, 0.3]], cell: 0.036,
    sdf(p) {
      let d = chain(p, [[0, -0.3, 0, 0.17], [0.22, -0.12, 0, 0.145], [0.46, -0.04, 0.02, 0.115], [0.63, 0.1, 0.04, 0.09], [0.66, 0.3, 0.05, 0.066], [0.6, 0.42, 0.05, 0.05]], 0.09);
      const q = [p[0] - 0.57, p[1] - 0.5, p[2] - 0.05];
      const a = 0.35, r = [q[0] * cos(a) + q[1] * sin(a), -q[0] * sin(a) + q[1] * cos(a), q[2]];
      const spade = smax(egg(r, [0, 0, 0], [0.155, 0.17, 0.06]), abs(r[0]) * 0.8 + r[1] * 0.5 - 0.09, 0.05);
      return smin(d, spade, 0.05);
    },
    mask: (p) => step(0.36, 0.44, p[1]),
  },
  // Four horn styles, right side only.
  hornNub: { box: [[-0.16, -0.14, -0.16], [0.18, 0.34, 0.16]], cell: 0.018, sdf: (p) => chain(p, [[0, -0.05, 0, 0.1], [0.03, 0.1, -0.01, 0.075], [0.07, 0.22, -0.03, 0.032]], 0.05), mask: () => 1 },
  hornSwept: { box: [[-0.16, -0.14, -0.6], [0.34, 0.52, 0.16]], cell: 0.02, sdf: (p) => chain(p, [[0, -0.05, 0, 0.095], [0.05, 0.12, -0.05, 0.08], [0.11, 0.25, -0.17, 0.06], [0.16, 0.33, -0.32, 0.04], [0.18, 0.4, -0.45, 0.018]], 0.05) + 0.006 * sin((p[1] - p[2]) * 58), mask: () => 1 },
  hornRam: { box: [[-0.16, -0.46, -0.44], [0.5, 0.36, 0.3]], cell: 0.021, sdf: (p) => {
    const pts = []; for (let i = 0; i <= 11; i += 1) { const t = i / 11, a = PI * 0.62 - t * PI * 1.62; pts.push([0.02 + t * 0.32, -0.06 + 0.23 * sin(a) + 0.01, -0.12 - 0.22 * cos(a) - 0.1, mix(0.105, 0.03, t)]); }
    return chain(p, pts, 0.03) + 0.007 * sin(Math.atan2(p[1] + 0.05, p[2] + 0.2) * 15);
  }, mask: () => 1 },
  hornAntler: { box: [[-0.16, -0.14, -0.3], [0.48, 0.74, 0.22]], cell: 0.021, sdf: (p) => {
    let d = chain(p, [[0, -0.05, 0, 0.075], [0.08, 0.18, -0.03, 0.055], [0.19, 0.38, -0.08, 0.044], [0.24, 0.62, -0.1, 0.022]], 0.04);
    d = smin(d, limb(p, [0.08, 0.18, -0.03], [-0.02, 0.36, 0.08], 0.042, 0.02), 0.04);
    return smin(d, limb(p, [0.19, 0.38, -0.08], [0.4, 0.5, -0.04], 0.04, 0.02), 0.04);
  }, mask: () => 1 },
  spike: { box: [[-0.1, -0.12, -0.16], [0.1, 0.24, 0.16]], cell: 0.018, sdf: (p) => smax(egg(p, [0, 0, 0], [0.055, 0.2, 0.12]), -p[1] - 0.08, 0.02), mask: () => 1 },
};

// Naive surface nets: one vertex per cell the surface crosses, joined by quads.
// Normals come from the field itself, so a coarse mesh still shades smoothly.
function surface({ box: [lo, hi], cell, cellZ = cell, sdf, mask }) {
  const size = [cell, cell, cellZ];
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / size[i]) + 1);
  const at = (x, y, z) => x + n[0] * (y + n[1] * z);
  const field = new Float32Array(n[0] * n[1] * n[2]);
  for (let z = 0; z < n[2]; z += 1) for (let y = 0; y < n[1]; y += 1) for (let x = 0; x < n[0]; x += 1) field[at(x, y, z)] = sdf([lo[0] + x * size[0], lo[1] + y * size[1], lo[2] + z * size[2]]);
  const ids = new Int32Array(field.length).fill(-1);
  const pos = [], nor = [], col = [], idx = [];
  for (let z = 0; z < n[2] - 1; z += 1) for (let y = 0; y < n[1] - 1; y += 1) for (let x = 0; x < n[0] - 1; x += 1) {
    let count = 0; const c = [0, 0, 0];
    const v = (a, b, d) => field[at(x + a, y + b, z + d)];
    for (let a = 0; a < 2; a += 1) for (let b = 0; b < 2; b += 1) for (const [p, q, o] of [[v(0, a, b), v(1, a, b), [null, a, b]], [v(a, 0, b), v(a, 1, b), [a, null, b]], [v(a, b, 0), v(a, b, 1), [a, b, null]]]) {
      if ((p < 0) === (q < 0)) continue;
      const t = p / (p - q); count += 1;
      o.forEach((k, i) => { c[i] += k === null ? t : k; });
    }
    if (!count) continue;
    let p = [lo[0] + (x + c[0] / count) * size[0], lo[1] + (y + c[1] / count) * size[1], lo[2] + (z + c[2] / count) * size[2]];
    let g = [0, 0, 1];
    for (let pass = 0; pass < 3; pass += 1) {
      const e = 0.004;
      g = [0, 1, 2].map((i) => { const u = [...p], w = [...p]; u[i] += e; w[i] -= e; return (sdf(u) - sdf(w)) / (2 * e); });
      const l = hypot(...g) || 1, d = clamp(sdf(p) / l, -cell * 0.5, cell * 0.5);
      if (pass < 2) p = p.map((value, i) => value - g[i] / l * d); else g = g.map((value) => value / l);
    }
    ids[at(x, y, z)] = pos.length / 3; pos.push(...p); nor.push(...g); col.push(clamp(mask(p), 0, 1));
  }
  for (let z = 1; z < n[2] - 1; z += 1) for (let y = 1; y < n[1] - 1; y += 1) for (let x = 1; x < n[0] - 1; x += 1) {
    const s = field[at(x, y, z)] < 0;
    const quad = (a, b, c, d) => { const q = s ? [a, b, c, d] : [d, c, b, a]; if (q.every((i) => i >= 0)) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); };
    if (s !== field[at(x + 1, y, z)] < 0) quad(ids[at(x, y - 1, z - 1)], ids[at(x, y, z - 1)], ids[at(x, y, z)], ids[at(x, y - 1, z)]);
    if (s !== field[at(x, y + 1, z)] < 0) quad(ids[at(x - 1, y, z - 1)], ids[at(x - 1, y, z)], ids[at(x, y, z)], ids[at(x, y, z - 1)]);
    if (s !== field[at(x, y, z + 1)] < 0) quad(ids[at(x - 1, y - 1, z)], ids[at(x, y - 1, z)], ids[at(x, y, z)], ids[at(x - 1, y, z)]);
  }
  return { pos, nor, col, idx };
}

const header = {}; const chunks = []; let offset = 0;
const push = (array) => { const b = Buffer.from(array.buffer, array.byteOffset, array.byteLength); const start = offset; const pad = (4 - (b.length % 4)) % 4; chunks.push(b, Buffer.alloc(pad)); offset += b.length + pad; return start; };
for (const [name, part] of Object.entries(parts)) {
  const { pos, nor, col, idx } = surface(part);
  const count = pos.length / 3;
  const p = new Int16Array(count * 4), m = new Int8Array(count * 4);
  for (let i = 0; i < count; i += 1) for (let k = 0; k < 3; k += 1) { p[i * 4 + k] = Math.round(pos[i * 3 + k] / 2 * 32767); m[i * 4 + k] = Math.round(nor[i * 3 + k] * 127); }
  for (let i = 0; i < count; i += 1) p[i * 4 + 3] = Math.round(col[i] * 32767);
  header[name] = { count, indices: idx.length, position: push(p), normal: push(m), index: push(Uint16Array.from(idx)) };
  console.log(name, count, idx.length / 3);
}
const json = Buffer.from(JSON.stringify(header)); const jsonPad = Buffer.alloc((4 - (json.length % 4)) % 4, 32);
const size = Buffer.alloc(4); size.writeUInt32LE(json.length + jsonPad.length);
writeFileSync(new URL("../../public/media/dragon/dragon.bin", import.meta.url), Buffer.concat([size, json, jsonPad, ...chunks]));
