import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const texDir = join(root, "public", "textures");
const outDir = join(root, "public", "models");

const ORANGE = [0.91, 0.36, 0.07, 1];
const BLACK = [0.07, 0.07, 0.08, 1];
const GLASS = [0.55, 0.72, 0.84, 0.42];
const RUBBER = [0.11, 0.11, 0.12, 1];
const STEEL = [0.58, 0.6, 0.62, 1];
const DARK = [0.16, 0.17, 0.18, 1];
const YELLOW = [0.82, 0.62, 0.1, 1];
const RED = [0.55, 0.08, 0.07, 1];

function rx(v, a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
}
function ry(v, a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
}
function add(v, p) {
  return [v[0] + p[0], v[1] + p[1], v[2] + p[2]];
}
function xf(v, rot, pos) {
  return add(ry(rx(v, rot[0] || 0), rot[1] || 0), pos);
}
function xfn(n, rot) {
  return ry(rx(n, rot[0] || 0), rot[1] || 0);
}

class Model {
  constructor(jpeg) {
    this.jpeg = jpeg;
    this.tex = { pos: [], nor: [], uv: [], idx: [] };
    this.solids = new Map();
  }
  solid(color) {
    const key = color.join(",");
    if (!this.solids.has(key)) this.solids.set(key, { color, pos: [], nor: [], idx: [] });
    return this.solids.get(key);
  }
  pushFace(buf, verts, normal, uvs) {
    const start = buf.pos.length / 3;
    verts.forEach((v, i) => {
      buf.pos.push(v[0], v[1], v[2]);
      buf.nor.push(normal[0], normal[1], normal[2]);
      if (uvs) buf.uv.push(uvs[i][0], uvs[i][1]);
    });
    buf.idx.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  box(size, pos, rot, color, textured = false) {
    const [w, h, d] = size;
    const x = w / 2;
    const y = h / 2;
    const z = d / 2;
    const faces = [
      [[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z], [0, 1, 0]],
      [[-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z], [0, -1, 0]],
      [[-x, -y, z], [-x, y, z], [-x, y, -z], [-x, -y, -z], [-1, 0, 0]],
      [[x, -y, -z], [x, y, -z], [x, y, z], [x, -y, z], [1, 0, 0]],
      [[-x, -y, -z], [-x, y, -z], [x, y, -z], [x, -y, -z], [0, 0, -1]],
      [[x, -y, z], [x, y, z], [-x, y, z], [-x, -y, z], [0, 0, 1]],
    ];
    const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (const face of faces) {
      const n = xfn(face[4], rot);
      const verts = face.slice(0, 4).map((v) => xf(v, rot, pos));
      if (textured) this.pushFace(this.tex, verts, n, uv);
      else this.pushFace(this.solid(color), verts, n);
    }
  }
  sheet(cols, rows, size, pos, rot, color, textured = false) {
    const [w, h] = size;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const cw = w / cols;
        const ch = h / rows;
        const u0 = x / cols;
        const u1 = (x + 1) / cols;
        const v0 = y / rows;
        const v1 = (y + 1) / rows;
        const local = [
          [-w / 2 + x * cw, -h / 2 + y * ch, 0],
          [-w / 2 + (x + 1) * cw, -h / 2 + y * ch, 0],
          [-w / 2 + (x + 1) * cw, -h / 2 + (y + 1) * ch, 0],
          [-w / 2 + x * cw, -h / 2 + (y + 1) * ch, 0],
        ];
        const n = xfn([0, 0, 1], rot);
        const verts = local.map((v) => xf(v, rot, pos));
        const uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
        if (textured) this.pushFace(this.tex, verts, n, uv);
        else this.pushFace(this.solid(color), verts, n);
      }
    }
  }
  cyl(r, h, pos, axis, color, seg = 16) {
    const g = this.solid(color);
    const ring = (yy) => Array.from({ length: seg }, (_, i) => {
      const a = (i / seg) * Math.PI * 2;
      return [Math.cos(a) * r, yy, Math.sin(a) * r];
    });
    const map = (v) => {
      let p = v;
      if (axis === "x") p = [v[1], v[0], v[2]];
      if (axis === "z") p = [v[0], v[2], v[1]];
      return add(p, pos);
    };
    const nmap = (v) => (axis === "x" ? [v[1], v[0], v[2]] : axis === "z" ? [v[0], v[2], v[1]] : v);
    const bottom = ring(-h / 2);
    const top = ring(h / 2);
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      const n = nmap([Math.cos(((i + 0.5) / seg) * Math.PI * 2), 0, Math.sin(((i + 0.5) / seg) * Math.PI * 2)]);
      this.pushFace(g, [map(bottom[i]), map(bottom[j]), map(top[j]), map(top[i])], n);
    }
  }
  track(x, length, z = 0) {
    const shoes = 16;
    for (const lift of [0.06, 0.46]) {
      for (let i = 0; i < shoes; i++) {
        const zz = z - length / 2 + ((i + 0.5) * length) / shoes;
        this.box([0.38, 0.07, (length / shoes) * 0.78], [x, lift, zz], [0, 0], RUBBER);
        this.box([0.3, 0.045, (length / shoes) * 0.28], [x, lift + (lift < 0.2 ? 0.05 : -0.05), zz], [0, 0], BLACK);
      }
    }
    this.cyl(0.2, 0.32, [x, 0.26, z + length * 0.4], "x", DARK, 14);
    this.cyl(0.16, 0.32, [x, 0.26, z - length * 0.4], "x", DARK, 14);
    this.cyl(0.1, 0.28, [x, 0.26, z], "x", STEEL, 10);
  }
}

function svl(m) {
  m.track(-0.78, 2.05);
  m.track(0.78, 2.05);
  m.box([1.25, 0.55, 1.45], [0, 0.78, -0.1], [0, 0], ORANGE, true);
  m.box([1.12, 1.05, 1.05], [0, 1.45, 0.05], [0, 0], ORANGE, true);
  m.box([0.95, 0.78, 0.04], [0, 1.48, 0.58], [0, 0], GLASS);
  m.box([0.04, 0.7, 0.72], [-0.56, 1.42, 0.02], [0, 0], GLASS);
  m.box([0.04, 0.7, 0.72], [0.56, 1.42, 0.02], [0, 0], GLASS);
  m.box([1.16, 0.08, 1.12], [0, 2.0, 0], [0, 0], BLACK);
  m.box([1.3, 0.72, 0.78], [0, 1.05, -0.95], [0, 0], ORANGE, true);
  m.cyl(0.26, 0.06, [0, 1.05, -1.36], "z", BLACK, 18);
  m.box([0.1, 0.14, 0.85], [-0.55, 1.05, 0.72], [0, 0], DARK);
  m.box([0.1, 0.14, 0.85], [0.55, 1.05, 0.72], [0, 0], DARK);
  m.box([1.45, 0.16, 0.62], [0, 0.48, 1.25], [0.45, 0], STEEL, true);
  m.box([1.38, 0.32, 0.1], [0, 0.28, 1.52], [0, 0], STEEL);
  for (let i = -3; i <= 3; i++) m.box([0.06, 0.1, 0.08], [i * 0.16, 0.16, 1.58], [0.45, 0], BLACK);
}

function u35(m) {
  m.track(-0.55, 1.7, 0);
  m.track(0.55, 1.7, 0);
  m.box([1.25, 0.1, 0.28], [0.08, 0.48, 0.95], [0, 0.22], STEEL);
  m.box([0.08, 0.16, 0.22], [-0.35, 0.58, 0.95], [0, 0.5], STEEL);
  m.box([0.08, 0.16, 0.22], [0.5, 0.58, 0.95], [0, -0.2], STEEL);
  m.box([1.05, 0.5, 0.95], [0, 0.78, -0.1], [0, 0], ORANGE, true);
  m.box([0.82, 0.78, 0.7], [0, 1.32, 0.02], [0, 0], ORANGE, true);
  m.box([0.7, 0.06, 0.74], [0, 1.72, 0], [0, 0], BLACK);
  m.box([0.64, 0.46, 0.04], [0, 1.35, 0.38], [0, 0], GLASS);
  m.box([0.04, 0.42, 0.5], [-0.4, 1.32, 0], [0, 0], GLASS);
  m.box([0.04, 0.42, 0.5], [0.4, 1.32, 0], [0, 0], GLASS);
  m.box([0.55, 0.42, 0.4], [0, 0.9, -0.62], [0, 0], DARK);
  m.box([0.18, 0.16, 0.95], [0, 1.25, 0.7], [-0.65, 0], ORANGE, true);
  m.cyl(0.05, 0.7, [0.14, 1.35, 0.55], "z", STEEL, 10);
  m.box([0.14, 0.14, 0.75], [0, 0.78, 1.2], [0.4, 0], ORANGE, true);
  m.box([0.62, 0.22, 0.32], [0, 0.42, 1.48], [0.25, 0], STEEL, true);
  for (let i = -1; i <= 1; i++) m.box([0.05, 0.08, 0.07], [i * 0.12, 0.28, 1.62], [0.25, 0], BLACK);
}

function dump(m, { bed, color, ramps, sides }) {
  m.box([0.14, 0.16, bed + 1.2], [-0.62, 0.55, 0.35], [0, 0], DARK);
  m.box([0.14, 0.16, bed + 1.2], [0.62, 0.55, 0.35], [0, 0], DARK);
  m.box([0.16, 0.14, 1.6], [0, 0.5, bed / 2 + 0.7], [0, 0], DARK);
  m.box([0.7, 0.32, 0.45], [0, 0.68, 2.05], [0, 0], color, true);
  m.box([0.08, 0.55, 0.08], [0.42, 0.22, 1.85], [0, 0], STEEL);
  for (const z of [-0.25, 0.45]) {
    for (const x of [-0.78, 0.78]) m.cyl(0.32, 0.24, [x, 0.32, z], "x", RUBBER, 16);
    m.cyl(0.08, 1.7, [0, 0.32, z], "x", STEEL, 8);
  }
  const hinge = [0, 0.78, -0.95];
  const tilt = 0.55;
  const place = (size, pos, col, textured) => {
    const [w, h, d] = size;
    const x = w / 2;
    const y = h / 2;
    const z = d / 2;
    const faces = [
      [[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z], [0, 1, 0]],
      [[-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z], [0, -1, 0]],
      [[-x, -y, z], [-x, y, z], [-x, y, -z], [-x, -y, -z], [-1, 0, 0]],
      [[x, -y, -z], [x, y, -z], [x, y, z], [x, -y, z], [1, 0, 0]],
      [[-x, -y, -z], [-x, y, -z], [x, y, -z], [x, -y, -z], [0, 0, -1]],
      [[x, -y, z], [x, y, z], [-x, y, z], [-x, -y, z], [0, 0, 1]],
    ];
    for (const face of faces) {
      const n = rx(face[4], tilt);
      const verts = face.slice(0, 4).map((v) => add(rx(add(v, pos).map((n, i) => n - hinge[i]), tilt), hinge));
      const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
      if (textured) m.pushFace(m.tex, verts, n, uv);
      else m.pushFace(m.solid(col), verts, n);
    }
  };
  place([2.05, 0.08, bed], [0, 0.86, 0.15], color, true);
  place([0.06, sides, bed], [-1.02, 0.86 + sides / 2, 0.15], color, true);
  place([0.06, sides, bed], [1.02, 0.86 + sides / 2, 0.15], color, true);
  place([2.05, sides, 0.06], [0, 0.86 + sides / 2, 0.15 + bed / 2], color, true);
  place([2.05, sides * 0.9, 0.06], [0, 0.9 + sides / 2, 0.15 - bed / 2], DARK, false);
  for (let i = 0; i < 12; i++) {
    const z = 0.15 - bed / 2 + 0.25 + i * ((bed - 0.5) / 11);
    place([1.85, 0.1, 0.05], [0, 0.8, z], DARK, false);
    place([0.07, sides * 0.8, 0.05], [-0.98, 0.95, z], DARK, false);
    place([0.07, sides * 0.8, 0.05], [0.98, 0.95, z], DARK, false);
  }
  m.cyl(0.09, 0.45, [0, 0.85, 0.85], "y", STEEL, 12);
  m.cyl(0.065, 0.38, [0, 1.15, 0.95], "y", STEEL, 12);
  m.cyl(0.045, 0.3, [0, 1.42, 1.05], "y", YELLOW, 12);
  if (ramps) {
    m.box([0.14, 0.05, 1.5], [-1.2, 0.72, 0.3], [0, 0], STEEL);
    m.box([0.14, 0.05, 1.5], [1.2, 0.72, 0.3], [0, 0], STEEL);
  } else {
    m.box([1.6, 0.04, 0.08], [0, 0.42, -1.05], [0, 0], RED);
    m.box([1.6, 0.04, 0.08], [0, 0.36, -1.05], [0, 0], [0.92, 0.92, 0.9, 1]);
  }
}

function tooth(m, x, y, z, pitch = 0.35) {
  m.box([0.07, 0.055, 0.07], [x, y, z], [pitch, 0], STEEL);
  m.box([0.042, 0.04, 0.09], [x, y - 0.02, z + 0.07], [pitch + 0.28, 0], BLACK);
  m.box([0.02, 0.022, 0.055], [x, y - 0.038, z + 0.135], [pitch + 0.48, 0], BLACK);
}

function shell(m, width, plates, radius, thick, color, textured) {
  for (let i = 0; i < plates; i++) {
    const span = 1.45;
    const a = 0.2 + ((i + 0.5) / plates) * span;
    const seg = (radius * span) / plates;
    const y = 0.08 + Math.sin(a) * radius;
    const z = 0.22 - Math.cos(a) * radius;
    m.box([width, thick, seg * 1.12], [0, y, z], [a, 0], color, textured);
  }
}

function helix(m, origin, axis, length, tubeR, flightR, turns, color) {
  const [ox, oy, oz] = origin;
  const steps = Math.round(turns * 18);
  if (axis === "x") m.cyl(tubeR, length, origin, "x", STEEL, 12);
  else m.cyl(tubeR, length, origin, "y", STEEL, 12);
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    const ang = t * turns * Math.PI * 2;
    const along = -length / 2 + t * length;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const reach = tubeR + flightR * 0.42;
    if (axis === "x") {
      m.box([0.04, flightR * 0.95, 0.016], [ox + along, oy + c * reach, oz + s * reach], [ang, 0], color);
    } else {
      m.box([flightR * 0.95, 0.016, 0.045], [ox + c * reach, oy + along, oz + s * reach], [0, ang], color);
    }
  }
}

function arcBar(m, x, y0, z0, radius, start, sweep, steps, size, color, textured = false) {
  for (let i = 0; i < steps; i++) {
    const a = start + ((i + 0.5) / steps) * sweep;
    const y = y0 + Math.sin(a) * radius;
    const z = z0 + (1 - Math.cos(a)) * radius * 0.85;
    m.box(size, [x, y, z], [a, 0], color, textured && i % 2 === 0);
  }
}

function heavyBucket(m) {
  const w = 1.88;
  shell(m, w, 10, 0.48, 0.04, STEEL, true);
  m.box([w, 0.06, 0.08], [0, 0.06, 0.58], [0.55, 0], STEEL, true);
  m.box([w + 0.04, 0.1, 0.12], [0, 0.72, -0.18], [0.15, 0], ORANGE, true);
  m.box([0.06, 0.42, 0.55], [-w / 2, 0.36, 0.12], [0.35, 0], DARK);
  m.box([0.06, 0.42, 0.55], [w / 2, 0.36, 0.12], [0.35, 0], DARK);
  m.box([0.55, 0.42, 0.06], [0, 0.48, -0.22], [0, 0], ORANGE, true);
  m.cyl(0.04, 0.62, [0, 0.62, -0.18], "x", DARK, 12);
  for (let i = 0; i < 8; i++) {
    const x = -w / 2 + 0.14 + i * ((w - 0.28) / 7);
    tooth(m, x, 0.04, 0.58, 0.5);
  }
}

function snowblower(m) {
  const panels = 12;
  for (let i = 0; i < panels; i++) {
    const a = 0.25 + (i / panels) * 2.4;
    const y = 0.42 + Math.sin(a) * 0.38;
    const z = -0.08 + Math.cos(a) * 0.08;
    m.box([2.13, 0.12, 0.045], [0, y, z], [a - 1.2, 0], ORANGE, true);
  }
  m.box([0.05, 0.72, 0.55], [-1.08, 0.42, 0.08], [0, 0], ORANGE, true);
  m.box([0.05, 0.72, 0.55], [1.08, 0.42, 0.08], [0, 0], ORANGE, true);
  helix(m, [-0.48, 0.4, 0.16], "x", 0.95, 0.06, 0.2, 2.5, STEEL);
  helix(m, [0.52, 0.4, 0.16], "x", 0.95, 0.06, 0.2, 2.5, STEEL);
  m.cyl(0.22, 0.28, [0.02, 0.42, 0.02], "z", DARK, 16);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    m.box([0.06, 0.16, 0.04], [Math.cos(a) * 0.12, 0.42 + Math.sin(a) * 0.12, 0.02], [a, 0], STEEL);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * 0.11;
    m.box([0.26, 0.16, 0.2], [0.62, 0.85 + i * 0.13, -0.02 + i * 0.035], [a, 0], ORANGE, true);
  }
  m.box([0.32, 0.05, 0.28], [0.62, 1.95, 0.28], [0.9, 0], BLACK, true);
  m.box([0.16, 0.05, 0.28], [-0.85, 0.08, 0.18], [0, 0], DARK);
  m.box([0.16, 0.05, 0.28], [0.85, 0.08, 0.18], [0, 0], DARK);
  m.box([0.7, 0.28, 0.06], [0, 0.55, -0.28], [0, 0], DARK, true);
}

function cutter(m) {
  m.cyl(0.91, 0.08, [0, 0.32, 0], "y", ORANGE, 36);
  m.sheet(10, 10, [1.5, 1.5], [0, 0.37, 0], [Math.PI / 2, 0], ORANGE, true);
  m.cyl(0.12, 0.22, [0, 0.46, 0], "y", DARK, 14);
  m.box([0.36, 0.16, 0.36], [0, 0.58, 0], [0, 0], DARK, true);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    m.box([0.07, 0.018, 0.78], [0, 0.18, 0], [0, a], STEEL);
    const tip = xf([0, 0, 0.46], [0, a], [0, 0.18, 0]);
    m.box([0.09, 0.012, 0.14], tip, [0, a], BLACK);
  }
  for (let i = 0; i < 16; i++) {
    const a = -0.9 + (i / 15) * 1.8;
    const x = Math.sin(a) * 0.78;
    const z = Math.cos(a) * 0.78;
    for (let k = 0; k < 4; k++) m.box([0.025, 0.045, 0.025], [x, 0.16 - k * 0.045, z], [0, a], DARK);
  }
  m.box([0.12, 0.04, 0.55], [-0.72, 0.1, 0], [0, 0], STEEL);
  m.box([0.12, 0.04, 0.55], [0.72, 0.1, 0], [0, 0], STEEL);
  m.box([0.55, 0.12, 0.08], [0, 0.42, -0.55], [0, 0], ORANGE);
}

function grapple(m) {
  m.box([1.83, 0.12, 0.16], [0, 0.95, -0.05], [0, 0], ORANGE, true);
  m.cyl(0.05, 1.7, [0, 0.78, 0.02], "x", DARK, 12);
  const uppers = [-0.72, -0.36, 0, 0.36, 0.72];
  for (const x of uppers) arcBar(m, x, 0.78, 0.02, 0.62, 0.15, 1.7, 9, [0.07, 0.07, 0.1], DARK, true);
  const lowers = [-0.54, -0.18, 0.18, 0.54];
  for (const x of lowers) arcBar(m, x, 0.42, 0.28, 0.4, -0.2, 1.35, 8, [0.06, 0.06, 0.09], STEEL);
  m.cyl(0.045, 0.42, [-0.78, 0.7, -0.12], "z", YELLOW, 12);
  m.cyl(0.028, 0.28, [-0.78, 0.7, 0.12], "z", STEEL, 10);
  m.cyl(0.045, 0.42, [0.78, 0.7, -0.12], "z", YELLOW, 12);
  m.cyl(0.028, 0.28, [0.78, 0.7, 0.12], "z", STEEL, 10);
  m.box([0.5, 0.28, 0.06], [0, 0.85, -0.16], [0, 0], ORANGE, true);
}

function grader(m) {
  const plates = 8;
  for (let i = 0; i < plates; i++) {
    const a = 0.15 + (i / plates) * 1.15;
    m.box([2.13, 0.045, 0.14], [0, 0.28 + Math.sin(a) * 0.22, 0.18 - Math.cos(a) * 0.12], [a, 0], STEEL, true);
  }
  m.box([0.05, 0.48, 0.16], [-1.08, 0.4, 0.12], [0.3, 0], DARK);
  m.box([0.05, 0.48, 0.16], [1.08, 0.4, 0.12], [0.3, 0], DARK);
  m.box([1.5, 0.1, 0.42], [0, 0.72, -0.12], [0, 0], ORANGE, true);
  m.box([0.12, 0.1, 0.7], [-0.4, 0.62, -0.05], [0, 0], DARK);
  m.box([0.12, 0.1, 0.7], [0.4, 0.62, -0.05], [0, 0], DARK);
  m.cyl(0.04, 0.55, [0.55, 0.58, -0.05], "z", YELLOW, 12);
  for (let i = -4; i <= 4; i++) {
    m.box([0.035, 0.16, 0.035], [i * 0.18, 0.12, 0.28], [0.2, 0], BLACK);
    tooth(m, i * 0.18, 0.02, 0.32, 0.7);
  }
}

function augerDrive(m) {
  m.box([0.62, 0.28, 0.42], [0, 1.15, 0], [0, 0], ORANGE, true);
  m.cyl(0.14, 0.22, [0, 0.95, 0], "y", DARK, 16);
  m.box([0.22, 0.16, 0.08], [-0.28, 1.22, 0], [0, 0], STEEL);
  m.box([0.22, 0.16, 0.08], [0.28, 1.22, 0], [0, 0], STEEL);
  m.cyl(0.025, 0.35, [-0.18, 1.05, 0.22], "z", YELLOW, 8);
  m.cyl(0.025, 0.35, [0.18, 1.05, 0.22], "z", YELLOW, 8);
  helix(m, [-0.16, 0.42, 0], "y", 0.85, 0.04, 0.11, 4, STEEL);
  helix(m, [0.2, 0.48, 0], "y", 0.72, 0.05, 0.16, 3.5, DARK);
  m.box([0.04, 0.07, 0.04], [-0.16, -0.02, 0], [0.4, 0], BLACK);
  m.box([0.05, 0.08, 0.05], [0.2, 0.08, 0], [0.4, 0], BLACK);
}

function forkTine(m, x) {
  const n = 18;
  const length = 1.22;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const w = 0.12 - t * 0.07;
    const h = 0.055 - t * 0.036;
    const d = length / n;
    m.box([w, h, d * 1.08], [x, 0.16 + h / 2, t * length], [t > 0.88 ? -0.35 : 0, 0], STEEL, true);
  }
  for (let i = 0; i < 7; i++) m.box([0.11, 0.055, 0.07], [x, 0.24 + i * 0.055, -0.04], [0, 0], STEEL, true);
}

function forks(m) {
  m.sheet(8, 5, [1.22, 0.55], [0, 0.62, -0.16], [0, 0], ORANGE, true);
  m.box([1.28, 0.08, 0.08], [0, 0.9, -0.16], [0, 0], ORANGE);
  m.box([1.28, 0.08, 0.08], [0, 0.36, -0.16], [0, 0], ORANGE);
  m.box([0.08, 0.62, 0.08], [-0.6, 0.62, -0.16], [0, 0], DARK);
  m.box([0.08, 0.62, 0.08], [0.6, 0.62, -0.16], [0, 0], DARK);
  forkTine(m, -0.32);
  forkTine(m, 0.32);
}

function coupler(m) {
  m.box([0.58, 0.36, 0.26], [0, 0.38, -0.02], [0, 0], ORANGE, true);
  m.sheet(6, 5, [0.5, 0.4], [0.3, 0.4, 0.02], [0, Math.PI / 2], ORANGE, true);
  m.sheet(6, 5, [0.5, 0.4], [-0.3, 0.4, 0.02], [0, -Math.PI / 2], ORANGE, true);
  for (let i = 0; i < 14; i++) {
    const a = -0.7 + i * 0.2;
    const y = 0.66 + Math.sin(a) * 0.2;
    const z = 0.02 + Math.cos(a) * 0.18;
    m.box([0.5, 0.05, 0.055], [0, y, z], [a, 0], STEEL, i < 4);
    m.box([0.07, 0.05, 0.05], [-0.24, y - 0.02, z + 0.02], [a, 0], DARK);
    m.box([0.07, 0.05, 0.05], [0.24, y - 0.02, z + 0.02], [a, 0], DARK);
  }
  m.box([0.5, 0.07, 0.1], [0, 0.16, 0.14], [0.45, 0], STEEL);
  m.cyl(0.04, 0.66, [0, 0.28, -0.08], "x", DARK, 14);
  m.cyl(0.032, 0.52, [0, 0.52, 0.04], "x", YELLOW, 12);
  m.box([0.08, 0.22, 0.1], [-0.3, 0.48, 0.08], [0, 0], DARK);
  m.box([0.08, 0.22, 0.1], [0.3, 0.48, 0.08], [0, 0], DARK);
  m.cyl(0.03, 0.2, [-0.3, 0.62, 0.1], "y", YELLOW, 10);
  m.box([0.12, 0.08, 0.08], [0, 0.12, -0.08], [0, 0], STEEL);
}

function thumb(m) {
  m.box([0.42, 0.16, 0.18], [0, 0.72, -0.12], [0, 0], ORANGE, true);
  m.cyl(0.045, 0.48, [0, 0.72, -0.02], "x", DARK, 12);
  arcBar(m, 0, 0.7, -0.02, 0.7, 0.2, 1.85, 12, [0.16, 0.08, 0.12], ORANGE, true);
  for (const x of [-0.1, 0, 0.1]) arcBar(m, x, 0.55, 0.18, 0.55, 0.35, 1.6, 10, [0.045, 0.05, 0.08], DARK);
  m.cyl(0.045, 0.48, [0.2, 0.78, -0.05], "z", YELLOW, 12);
  m.cyl(0.028, 0.32, [0.2, 0.78, 0.22], "z", STEEL, 10);
  m.box([0.1, 0.1, 0.12], [0.2, 0.78, -0.28], [0, 0], DARK);
}

function trenchBucket(m, width, teeth) {
  shell(m, width, 16, 0.42, 0.035, STEEL, true);
  shell(m, Math.max(0.12, width - 0.08), 14, 0.34, 0.02, DARK, false);
  m.box([0.045, 0.38, 0.48], [-width / 2, 0.32, 0.08], [0.3, 0], DARK);
  m.box([0.045, 0.38, 0.48], [width / 2, 0.32, 0.08], [0.3, 0], DARK);
  m.box([0.03, 0.16, 0.08], [-width / 2, 0.08, 0.42], [0.4, 0], STEEL);
  m.box([0.03, 0.16, 0.08], [width / 2, 0.08, 0.42], [0.4, 0], STEEL);
  m.box([width * 0.7, 0.22, 0.05], [0, 0.55, -0.16], [0, 0], ORANGE, true);
  m.cyl(0.035, width * 0.85, [0, 0.62, -0.12], "x", DARK, 12);
  m.box([width, 0.035, 0.06], [0, 0.05, 0.5], [0.55, 0], STEEL);
  for (let i = 0; i < teeth; i++) {
    const x = teeth === 1 ? 0 : -width / 2 + 0.06 + (i * (width - 0.12)) / (teeth - 1);
    tooth(m, x, 0.03, 0.5, 0.55);
  }
}

function gradeBucket(m) {
  const w = 0.91;
  shell(m, w, 16, 0.4, 0.032, STEEL, true);
  shell(m, w - 0.08, 14, 0.32, 0.018, DARK, false);
  m.box([0.04, 0.34, 0.42], [-w / 2, 0.3, 0.06], [0.25, 0], DARK);
  m.box([0.04, 0.34, 0.42], [w / 2, 0.3, 0.06], [0.25, 0], DARK);
  m.box([w, 0.025, 0.1], [0, 0.045, 0.5], [0.35, 0], STEEL, true);
  m.box([w, 0.02, 0.06], [0, 0.02, 0.56], [0.7, 0], YELLOW);
  for (let i = 0; i < 6; i++) m.box([0.03, 0.07, 0.22], [-0.32 + i * 0.13, 0.18, 0.08], [0.35, 0], DARK);
  m.box([w * 0.75, 0.18, 0.05], [0, 0.5, -0.14], [0, 0], ORANGE, true);
  m.cyl(0.03, w * 0.8, [0, 0.56, -0.1], "x", DARK, 12);
}

function boltEdge(m) {
  m.box([0.91, 0.012, 0.1], [0, 0.22, 0], [0, 0], STEEL, true);
  m.box([0.91, 0.02, 0.045], [0, 0.2, 0.05], [0.55, 0], STEEL);
  m.box([0.91, 0.012, 0.03], [0, 0.185, 0.08], [0.85, 0], STEEL);
  for (let i = 0; i < 9; i++) {
    const x = -0.38 + i * (0.76 / 8);
    m.cyl(0.018, 0.018, [x, 0.236, -0.01], "y", BLACK, 12);
    m.cyl(0.008, 0.028, [x, 0.214, -0.01], "y", DARK, 8);
    m.cyl(0.015, 0.012, [x, 0.19, -0.01], "y", BLACK, 6);
  }
}

function build(name, jpeg) {
  const m = new Model(jpeg);
  if (name === "svl75.glb") svl(m);
  else if (name === "u35.glb") u35(m);
  else if (name === "fox-dump.glb") dump(m, { bed: 4.3, color: DARK, ramps: true, sides: 0.7 });
  else if (name === "bigtex.glb") dump(m, { bed: 4.27, color: BLACK, ramps: false, sides: 0.61 });
  else if (name === "hd-bucket.glb") heavyBucket(m);
  else if (name === "snowblower.glb") snowblower(m);
  else if (name === "brush-cutter.glb") cutter(m);
  else if (name === "grapple.glb") grapple(m);
  else if (name === "grader.glb") grader(m);
  else if (name === "auger.glb") augerDrive(m);
  else if (name === "forks.glb") forks(m);
  else if (name === "coupler.glb") coupler(m);
  else if (name === "thumb.glb") thumb(m);
  else if (name === "bucket-12.glb") trenchBucket(m, 0.3, 3);
  else if (name === "bucket-24.glb") trenchBucket(m, 0.61, 5);
  else if (name === "grading-bucket.glb") gradeBucket(m);
  else if (name === "cutting-edge.glb") boltEdge(m);
  return m;
}

function pad(n) {
  return (n + 3) & ~3;
}

function toGlb(model) {
  const parts = [];
  if (model.tex.idx.length) parts.push({ kind: "tex", buf: model.tex });
  for (const solid of model.solids.values()) {
    if (solid.idx.length) parts.push({ kind: "solid", buf: solid, color: solid.color });
  }
  const blobs = [];
  let offset = 0;
  const views = [];
  const accessors = [];
  const prims = [];
  const materials = [];
  const put = (arr, target) => {
    offset = pad(offset);
    const view = views.length;
    const bytes = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
    views.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, target });
    blobs.push(bytes);
    offset += bytes.length;
    return view;
  };
  parts.forEach((part) => {
    const pos = new Float32Array(part.buf.pos);
    const nor = new Float32Array(part.buf.nor);
    const idx = new Uint16Array(part.buf.idx);
    const posView = put(pos, 34962);
    let min = [Infinity, Infinity, Infinity];
    let max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < pos.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], pos[i + k]);
        max[k] = Math.max(max[k], pos[i + k]);
      }
    }
    const posAcc = accessors.length;
    accessors.push({ bufferView: posView, componentType: 5126, count: pos.length / 3, type: "VEC3", min, max });
    const norView = put(nor, 34962);
    const norAcc = accessors.length;
    accessors.push({ bufferView: norView, componentType: 5126, count: nor.length / 3, type: "VEC3" });
    const attrs = { POSITION: posAcc, NORMAL: norAcc };
    let matIndex;
    if (part.kind === "tex") {
      const uv = new Float32Array(part.buf.uv);
      const uvView = put(uv, 34962);
      const uvAcc = accessors.length;
      accessors.push({ bufferView: uvView, componentType: 5126, count: uv.length / 2, type: "VEC2" });
      attrs.TEXCOORD_0 = uvAcc;
      matIndex = materials.length;
      materials.push({
        pbrMetallicRoughness: {
          baseColorTexture: { index: 0 },
          metallicFactor: 0.15,
          roughnessFactor: 0.65,
        },
        doubleSided: true,
      });
    } else {
      const alpha = part.color[3] < 1;
      matIndex = materials.length;
      materials.push({
        pbrMetallicRoughness: {
          baseColorFactor: part.color,
          metallicFactor: part.color === STEEL ? 0.6 : 0.15,
          roughnessFactor: 0.5,
        },
        alphaMode: alpha ? "BLEND" : "OPAQUE",
        doubleSided: true,
      });
    }
    const idxView = put(idx, 34963);
    const idxAcc = accessors.length;
    accessors.push({ bufferView: idxView, componentType: 5123, count: idx.length, type: "SCALAR" });
    prims.push({ attributes: attrs, indices: idxAcc, material: matIndex });
  });
  offset = pad(offset);
  const imageView = views.length;
  views.push({ buffer: 0, byteOffset: offset, byteLength: model.jpeg.length });
  blobs.push(model.jpeg);
  offset += model.jpeg.length;
  const bin = Buffer.concat(blobs.map((b) => b));
  const padded = Buffer.alloc(pad(bin.length));
  bin.copy(padded);
  const json = {
    asset: { version: "2.0", generator: "fenske-photo-models" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: prims }],
    materials,
    textures: [{ sampler: 0, source: 0 }],
    samplers: [{ magFilter: 9729, minFilter: 9729, wrapS: 10497, wrapT: 10497 }],
    images: [{ mimeType: "image/jpeg", bufferView: imageView }],
    buffers: [{ byteLength: padded.length }],
    bufferViews: views,
    accessors,
  };
  const jsonBuf = Buffer.from(JSON.stringify(json));
  const jsonPad = Buffer.alloc(pad(jsonBuf.length), 0x20);
  jsonBuf.copy(jsonPad);
  const total = 12 + 8 + jsonPad.length + 8 + padded.length;
  const header = Buffer.alloc(12);
  header.write("glTF", 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(total, 8);
  const jh = Buffer.alloc(8);
  jh.writeUInt32LE(jsonPad.length, 0);
  jh.write("JSON", 4);
  const bh = Buffer.alloc(8);
  bh.writeUInt32LE(padded.length, 0);
  bh.write("BIN\0", 4);
  return Buffer.concat([header, jh, jsonPad, bh, padded]);
}

mkdirSync(outDir, { recursive: true });
const names = [
  "svl75.glb", "u35.glb", "fox-dump.glb", "bigtex.glb", "hd-bucket.glb", "snowblower.glb",
  "brush-cutter.glb", "grapple.glb", "grader.glb", "auger.glb", "forks.glb", "coupler.glb",
  "thumb.glb", "bucket-12.glb", "bucket-24.glb", "grading-bucket.glb", "cutting-edge.glb",
];
for (const name of names) {
  const jpeg = readFileSync(join(texDir, name.replace(".glb", ".jpg")));
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) throw new Error(`not a jpeg: ${name}`);
  const model = build(name, jpeg);
  const glb = toGlb(model);
  if (glb.toString("utf8", 0, 4) !== "glTF") throw new Error(`bad glb ${name}`);
  if (!glb.includes(Buffer.from([0xff, 0xd8]))) throw new Error(`no texture ${name}`);
  const verts = model.tex.pos.length / 3 + [...model.solids.values()].reduce((n, g) => n + g.pos.length / 3, 0);
  const keep = new Set(["svl75.glb", "u35.glb", "fox-dump.glb", "bigtex.glb"]);
  if (!keep.has(name) && verts < 900) throw new Error(`${name} is still too simple (${verts} verts)`);
  for (const solid of model.solids.values()) {
    if (solid.pos.length / 3 > 65535 || solid.idx.length > 65535 * 3) throw new Error(`${name} index overflow`);
  }
  if (model.tex.pos.length / 3 > 65535) throw new Error(`${name} texture index overflow`);
  writeFileSync(join(outDir, name), glb);
  console.log(`${name} verts=${verts} bytes=${glb.length}`);
}
