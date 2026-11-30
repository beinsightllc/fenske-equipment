import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "models");

const C = {
  orange: [0.92, 0.38, 0.08, 1],
  black: [0.08, 0.08, 0.09, 1],
  glass: [0.5, 0.7, 0.82, 0.45],
  rubber: [0.12, 0.12, 0.12, 1],
  steel: [0.62, 0.64, 0.67, 1],
  dark: [0.18, 0.19, 0.2, 1],
  tan: [0.78, 0.62, 0.36, 1],
  red: [0.62, 0.1, 0.08, 1],
  white: [0.9, 0.9, 0.88, 1],
  yellow: [0.86, 0.68, 0.12, 1],
};

function rotX(v, a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
}
function rotY(v, a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
}
function add(v, p) {
  return [v[0] + p[0], v[1] + p[1], v[2] + p[2]];
}

class Builder {
  constructor() {
    this.groups = new Map();
  }
  group(color) {
    const key = color.join(",");
    if (!this.groups.has(key)) this.groups.set(key, { color, pos: [], idx: [] });
    return this.groups.get(key);
  }
  face(g, verts, normal) {
    const start = g.pos.length / 3;
    for (const v of verts) {
      g.pos.push(v[0], v[1], v[2], normal[0], normal[1], normal[2]);
    }
    g.idx.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  box(size, pos = [0, 0, 0], rot = [0, 0], color = C.orange, pivot = null) {
    const [w, h, d] = size;
    const x = w / 2;
    const y = h / 2;
    const z = d / 2;
    const faces = [
      [[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z], [0, 1, 0]],
      [[-x, -y, z], [x, -y, z], [x, -y, -z], [-x, -y, -z], [0, -1, 0]],
      [[-x, -y, -z], [-x, y, -z], [-x, y, z], [-x, -y, z], [-1, 0, 0]],
      [[x, -y, z], [x, y, z], [x, y, -z], [x, -y, -z], [1, 0, 0]],
      [[x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, -z], [0, 0, -1]],
      [[-x, -y, z], [-x, y, z], [x, y, z], [x, -y, z], [0, 0, 1]],
    ];
    const g = this.group(color);
    for (const face of faces) {
      const n = face[4];
      const verts = face.slice(0, 4).map((v) => {
        let p = rotY(rotX(v, rot[0] || 0), rot[1] || 0);
        let nn = rotY(rotX(n, rot[0] || 0), rot[1] || 0);
        if (pivot) {
          p = add(rotX(add(p, pos.map((n, i) => n - pivot[i])), pivot.a || 0), pivot);
          nn = rotX(nn, pivot.a || 0);
        } else {
          p = add(p, pos);
        }
        face.n = nn;
        return p;
      });
      this.face(g, verts, face.n);
    }
  }
  cyl(r, h, pos, axis, color, seg = 14) {
    const g = this.group(color);
    const ring = (y) => {
      const pts = [];
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        pts.push([Math.cos(a) * r, y, Math.sin(a) * r]);
      }
      return pts;
    };
    const map = (v) => {
      let p = v;
      if (axis === "x") p = [v[1], v[0], v[2]];
      if (axis === "z") p = [v[0], v[2], v[1]];
      return add(p, pos);
    };
    const nmap = (v) => {
      if (axis === "x") return [v[1], v[0], v[2]];
      if (axis === "z") return [v[0], v[2], v[1]];
      return v;
    };
    const bottom = ring(-h / 2);
    const top = ring(h / 2);
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      const n = nmap([Math.cos(((i + 0.5) / seg) * Math.PI * 2), 0, Math.sin(((i + 0.5) / seg) * Math.PI * 2)]);
      this.face(g, [map(bottom[i]), map(bottom[j]), map(top[j]), map(top[i])], n);
    }
    const startB = g.pos.length / 6;
    for (const p of bottom) {
      const m = map(p);
      const n = nmap([0, -1, 0]);
      g.pos.push(m[0], m[1], m[2], n[0], n[1], n[2]);
    }
    const centerB = g.pos.length / 6;
    const cb = map([0, -h / 2, 0]);
    const nb = nmap([0, -1, 0]);
    g.pos.push(cb[0], cb[1], cb[2], nb[0], nb[1], nb[2]);
    for (let i = 0; i < seg; i++) g.idx.push(centerB, startB + ((i + 1) % seg), startB + i);
    const startT = g.pos.length / 6;
    for (const p of top) {
      const m = map(p);
      const n = nmap([0, 1, 0]);
      g.pos.push(m[0], m[1], m[2], n[0], n[1], n[2]);
    }
    const centerT = g.pos.length / 6;
    const ct = map([0, h / 2, 0]);
    const nt = nmap([0, 1, 0]);
    g.pos.push(ct[0], ct[1], ct[2], nt[0], nt[1], nt[2]);
    for (let i = 0; i < seg; i++) g.idx.push(centerT, startT + i, startT + ((i + 1) % seg));
  }
}

function tracks(b, x, z, len, color = C.rubber) {
  b.box([0.34, 0.42, len], [x, 0.28, z], [0, 0], color);
  b.cyl(0.18, 0.3, [x, 0.28, z + len * 0.38], "x", C.dark, 12);
  b.cyl(0.16, 0.3, [x, 0.28, z - len * 0.38], "x", C.dark, 12);
}

function svl(b) {
  tracks(b, -0.72, 0, 1.85);
  tracks(b, 0.72, 0, 1.85);
  b.box([1.15, 0.55, 1.35], [0, 0.72, -0.15], [0, 0], C.orange);
  b.box([1.05, 0.95, 0.95], [0, 1.35, -0.05], [0, 0], C.orange);
  b.box([0.9, 0.72, 0.06], [0, 1.4, 0.46], [0, 0], C.glass);
  b.box([0.06, 0.62, 0.7], [-0.52, 1.38, -0.02], [0, 0], C.glass);
  b.box([0.06, 0.62, 0.7], [0.52, 1.38, -0.02], [0, 0], C.glass);
  b.box([1.0, 0.08, 1.05], [0, 1.86, -0.08], [0, 0], C.black);
  b.box([1.2, 0.7, 0.7], [0, 0.95, -0.85], [0, 0], C.orange);
  b.cyl(0.22, 0.08, [0, 1.0, -1.22], "z", C.black, 16);
  b.box([0.12, 0.16, 0.7], [-0.48, 0.95, 0.55], [0, 0], C.dark);
  b.box([0.12, 0.16, 0.7], [0.48, 0.95, 0.55], [0, 0], C.dark);
  b.box([1.35, 0.12, 0.55], [0, 0.42, 1.15], [0.4, 0], C.steel);
  b.box([1.28, 0.28, 0.12], [0, 0.28, 1.38], [0, 0], C.steel);
  b.box([1.15, 0.08, 0.42], [0, 0.22, 1.22], [0, 0], C.dark);
}

function u35(b) {
  tracks(b, -0.48, 0, 1.55);
  tracks(b, 0.48, 0, 1.55);
  b.box([1.15, 0.12, 0.22], [0.05, 0.42, 0.85], [0, 0.18], C.steel);
  b.box([0.9, 0.48, 0.85], [0, 0.7, -0.15], [0, 0], C.orange);
  b.box([0.78, 0.72, 0.62], [-0.05, 1.2, -0.05], [0, 0], C.orange);
  b.box([0.62, 0.08, 0.7], [-0.05, 1.58, -0.05], [0, 0], C.black);
  b.box([0.58, 0.42, 0.05], [-0.05, 1.25, 0.28], [0, 0], C.glass);
  b.box([0.05, 0.4, 0.45], [-0.36, 1.22, -0.02], [0, 0], C.glass);
  b.box([0.42, 0.38, 0.35], [0, 0.85, -0.55], [0, 0], C.dark);
  b.box([0.16, 0.16, 0.85], [0, 1.15, 0.55], [-0.7, 0], C.orange);
  b.box([0.14, 0.14, 0.7], [0, 0.72, 1.05], [0.35, 0], C.orange);
  b.box([0.55, 0.22, 0.28], [0, 0.42, 1.28], [0.2, 0], C.steel);
  b.box([0.08, 0.22, 0.18], [0.12, 0.62, 1.15], [0, 0], C.dark);
}

function dump(b, { bed, color, ramps }) {
  b.box([0.16, 0.14, 2.1], [-0.55, 0.55, 0.15], [0, 0], C.dark);
  b.box([0.16, 0.14, 2.1], [0.55, 0.55, 0.15], [0, 0], C.dark);
  b.box([0.18, 0.14, 1.15], [0, 0.5, 1.55], [0, 0], C.dark);
  b.cyl(0.28, 0.22, [-0.72, 0.32, -0.15], "x", C.black, 14);
  b.cyl(0.28, 0.22, [0.72, 0.32, -0.15], "x", C.black, 14);
  b.cyl(0.28, 0.22, [-0.72, 0.32, 0.45], "x", C.black, 14);
  b.cyl(0.28, 0.22, [0.72, 0.32, 0.45], "x", C.black, 14);
  b.box([0.55, 0.28, 0.4], [0, 0.62, 1.85], [0, 0], color);
  b.box([0.08, 0.45, 0.08], [0.35, 0.28, 1.7], [0, 0], C.steel);
  const hinge = [0, 0.7, -0.85];
  const tilt = 0.42;
  const bedBox = (size, pos, col) => {
    const local = add(pos, [0, 0, 0]);
    b.box(size, local, [tilt, 0], col, { 0: hinge[0], 1: hinge[1], 2: hinge[2], a: 0 });
  };
  // Build the tilted bed by placing boxes already rotated around the rear hinge.
  const place = (size, pos, col) => {
    const g = b.group(col);
    const [w, h, d] = size;
    const x = w / 2;
    const y = h / 2;
    const z = d / 2;
    const faces = [
      [[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z], [0, 1, 0]],
      [[-x, -y, z], [x, -y, z], [x, -y, -z], [-x, -y, -z], [0, -1, 0]],
      [[-x, -y, -z], [-x, y, -z], [-x, y, z], [-x, -y, z], [-1, 0, 0]],
      [[x, -y, z], [x, y, z], [x, y, -z], [x, -y, -z], [1, 0, 0]],
      [[x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, -z], [0, 0, -1]],
      [[-x, -y, z], [-x, y, z], [x, y, z], [x, -y, z], [0, 0, 1]],
    ];
    for (const face of faces) {
      const n0 = face[4];
      const verts = face.slice(0, 4).map((v) => {
        const world = add(v, pos);
        const rel = [world[0] - hinge[0], world[1] - hinge[1], world[2] - hinge[2]];
        return add(rotX(rel, tilt), hinge);
      });
      const n = rotX(n0, tilt);
      b.face(g, verts, n);
    }
  };
  place([1.55, 0.08, bed], [0, 0.78, 0.1], color);
  place([0.06, 0.42, bed], [-0.76, 1.0, 0.1], color);
  place([0.06, 0.42, bed], [0.76, 1.0, 0.1], color);
  place([1.55, 0.42, 0.06], [0, 1.0, 0.1 + bed / 2], color);
  place([1.55, 0.5, 0.06], [0, 1.02, 0.1 - bed / 2], C.dark);
  // telescopic stages, standing from frame up toward the raised front
  b.cyl(0.07, 0.35, [0, 0.78, 0.72], "y", C.steel, 10);
  b.cyl(0.05, 0.28, [0, 1.02, 0.78], "y", C.steel, 10);
  b.cyl(0.035, 0.22, [0, 1.22, 0.84], "y", C.yellow, 10);
  if (ramps) {
    b.box([0.12, 0.05, 1.3], [-0.95, 0.7, 0.2], [0, 0], C.steel);
    b.box([0.12, 0.05, 1.3], [0.95, 0.7, 0.2], [0, 0], C.steel);
  }
  void bedBox;
}

function bucket(b, width, depth, tall) {
  b.box([width, 0.08, depth], [0, 0.15, 0], [0.5, 0], C.steel);
  b.box([width, tall, 0.06], [0, tall / 2, -depth / 2], [0.15, 0], C.steel);
  b.box([0.05, tall * 0.8, depth], [-width / 2, tall * 0.35, 0], [0.3, 0], C.steel);
  b.box([0.05, tall * 0.8, depth], [width / 2, tall * 0.35, 0], [0.3, 0], C.steel);
  for (let i = -2; i <= 2; i++) b.box([0.06, 0.1, 0.08], [i * width * 0.18, 0.02, depth * 0.42], [0.5, 0], C.dark);
}

function models() {
  return {
    "svl75.glb": (b) => svl(b),
    "u35.glb": (b) => u35(b),
    "fox-dump.glb": (b) => dump(b, { bed: 2.35, color: C.dark, ramps: true }),
    "bigtex.glb": (b) => dump(b, { bed: 2.15, color: C.black, ramps: false }),
    "hd-bucket.glb": (b) => bucket(b, 1.55, 0.7, 0.48),
    "snowblower.glb": (b) => {
      b.box([1.85, 0.7, 0.55], [0, 0.4, 0], [0, 0], C.tan);
      b.cyl(0.12, 1.6, [0, 0.4, 0.2], "x", C.steel, 12);
      b.box([0.28, 0.9, 0.28], [0.55, 1.05, -0.05], [0, 0], C.black);
      b.box([0.22, 0.16, 0.35], [0.55, 1.45, 0.1], [0.6, 0], C.orange);
    },
    "brush-cutter.glb": (b) => {
      b.cyl(0.85, 0.16, [0, 0.28, 0], "y", C.tan, 20);
      b.box([0.08, 0.04, 1.15], [0, 0.16, 0], [0, 0.4], C.steel);
      b.box([0.35, 0.22, 0.35], [0, 0.48, -0.15], [0, 0], C.dark);
    },
    "grapple.glb": (b) => {
      b.box([1.35, 0.12, 0.35], [0, 0.7, 0], [0, 0], C.tan);
      b.box([0.1, 0.55, 0.12], [-0.45, 0.4, 0.15], [0.8, 0], C.dark);
      b.box([0.1, 0.55, 0.12], [0.45, 0.4, 0.15], [-0.8, 0], C.dark);
      b.box([0.1, 0.4, 0.1], [-0.28, 0.28, 0.28], [0.4, 0], C.steel);
      b.box([0.1, 0.4, 0.1], [0.28, 0.28, 0.28], [-0.4, 0], C.steel);
      b.cyl(0.06, 0.7, [0, 0.85, 0], "x", C.orange, 10);
    },
    "grader.glb": (b) => {
      b.box([1.7, 0.35, 0.08], [0, 0.35, 0.15], [0.3, 0], C.tan);
      b.box([1.2, 0.08, 0.45], [0, 0.55, -0.1], [0, 0], C.dark);
      for (let i = -3; i <= 3; i++) b.box([0.04, 0.12, 0.04], [i * 0.18, 0.18, 0.22], [0, 0], C.steel);
    },
    "auger.glb": (b) => {
      b.box([0.45, 0.38, 0.4], [0, 0.7, 0], [0, 0], C.tan);
      b.cyl(0.06, 0.9, [-0.18, 0.2, 0.05], "y", C.steel, 10);
      b.cyl(0.09, 0.75, [0.2, 0.28, 0.05], "y", C.dark, 10);
      b.box([0.7, 0.08, 0.28], [0, 0.95, 0], [0, 0], C.orange);
    },
    "forks.glb": (b) => {
      b.box([1.15, 0.35, 0.08], [0, 0.55, -0.15], [0, 0], C.tan);
      b.box([0.08, 0.08, 1.15], [-0.28, 0.28, 0.4], [0, 0], C.steel);
      b.box([0.08, 0.08, 1.15], [0.28, 0.28, 0.4], [0, 0], C.steel);
      b.box([0.08, 0.28, 0.08], [-0.28, 0.42, -0.12], [0, 0], C.steel);
      b.box([0.08, 0.28, 0.08], [0.28, 0.42, -0.12], [0, 0], C.steel);
    },
    "coupler.glb": (b) => {
      b.box([0.55, 0.28, 0.32], [0, 0.35, 0], [0, 0], C.orange);
      b.box([0.48, 0.08, 0.12], [0, 0.52, 0.12], [0.4, 0], C.steel);
      b.cyl(0.04, 0.62, [0, 0.22, -0.1], "x", C.dark, 10);
    },
    "thumb.glb": (b) => {
      b.box([0.28, 0.12, 0.55], [0, 0.45, 0], [0.9, 0], C.orange);
      b.box([0.08, 0.35, 0.1], [-0.08, 0.22, 0.22], [0.4, 0], C.dark);
      b.box([0.08, 0.35, 0.1], [0.08, 0.22, 0.22], [0.4, 0], C.dark);
      b.cyl(0.04, 0.32, [0.16, 0.55, -0.05], "z", C.steel, 10);
    },
    "bucket-12.glb": (b) => bucket(b, 0.32, 0.55, 0.42),
    "bucket-24.glb": (b) => bucket(b, 0.62, 0.58, 0.42),
    "grading-bucket.glb": (b) => {
      b.box([0.95, 0.08, 0.5], [0, 0.16, 0], [0.35, 0], C.steel);
      b.box([0.95, 0.32, 0.06], [0, 0.32, -0.22], [0.1, 0], C.steel);
      b.box([0.95, 0.05, 0.08], [0, 0.05, 0.24], [0.35, 0], C.yellow);
    },
    "cutting-edge.glb": (b) => {
      b.box([0.95, 0.08, 0.1], [0, 0.2, 0], [0, 0], C.steel);
      for (let i = -4; i <= 4; i++) b.cyl(0.015, 0.04, [i * 0.09, 0.2, 0], "y", C.dark, 8);
    },
  };
}

function toGlb(builder) {
  const primitives = [...builder.groups.values()];
  const blobs = [];
  let byteLength = 0;
  const bufferViews = [];
  const accessors = [];
  const meshPrims = [];
  const materials = [];
  primitives.forEach((g, index) => {
    const pos = new Float32Array(g.pos.filter((_, i) => i % 6 < 3));
    const nor = new Float32Array(g.pos.filter((_, i) => i % 6 >= 3));
    const idx = new Uint16Array(g.idx);
    const chunks = [
      { data: pos, type: "VEC3", component: 5126 },
      { data: nor, type: "VEC3", component: 5126 },
      { data: idx, type: "SCALAR", component: 5123 },
    ];
    const attr = {};
    chunks.forEach((chunk, ci) => {
      const pad = (4 - (byteLength % 4)) % 4;
      byteLength += pad;
      const viewIndex = bufferViews.length;
      bufferViews.push({ buffer: 0, byteOffset: byteLength, byteLength: chunk.data.byteLength, target: ci === 2 ? 34963 : 34962 });
      const count = ci === 2 ? chunk.data.length : chunk.data.length / 3;
      const accessor = { bufferView: viewIndex, componentType: chunk.component, count, type: chunk.type };
      if (ci === 0) {
        let min = [Infinity, Infinity, Infinity];
        let max = [-Infinity, -Infinity, -Infinity];
        for (let i = 0; i < chunk.data.length; i += 3) {
          for (let k = 0; k < 3; k++) {
            min[k] = Math.min(min[k], chunk.data[i + k]);
            max[k] = Math.max(max[k], chunk.data[i + k]);
          }
        }
        accessor.min = min;
        accessor.max = max;
      }
      accessors.push(accessor);
      blobs.push(Buffer.from(chunk.data.buffer));
      byteLength += chunk.data.byteLength;
      if (ci === 0) attr.POSITION = accessors.length - 1;
      if (ci === 1) attr.NORMAL = accessors.length - 1;
      if (ci === 2) meshPrims.push({ attributes: attr, indices: accessors.length - 1, material: index });
    });
    const alpha = g.color[3] < 1;
    materials.push({
      pbrMetallicRoughness: {
        baseColorFactor: g.color,
        metallicFactor: 0.2,
        roughnessFactor: 0.55,
      },
      alphaMode: alpha ? "BLEND" : "OPAQUE",
      doubleSided: true,
    });
  });
  const bin = Buffer.concat(blobs);
  const paddedBin = Buffer.alloc((bin.length + 3) & ~3);
  bin.copy(paddedBin);
  const json = {
    asset: { version: "2.0", generator: "fenske-yard-models" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: meshPrims }],
    materials,
    buffers: [{ byteLength: paddedBin.length }],
    bufferViews,
    accessors,
  };
  const jsonBuf = Buffer.from(JSON.stringify(json));
  const jsonPad = Buffer.alloc((jsonBuf.length + 3) & ~3, 0x20);
  jsonBuf.copy(jsonPad);
  const total = 12 + 8 + jsonPad.length + 8 + paddedBin.length;
  const header = Buffer.alloc(12);
  header.write("glTF", 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(total, 8);
  const jh = Buffer.alloc(8);
  jh.writeUInt32LE(jsonPad.length, 0);
  jh.write("JSON", 4);
  const bh = Buffer.alloc(8);
  bh.writeUInt32LE(paddedBin.length, 0);
  bh.write("BIN\0", 4);
  return Buffer.concat([header, jh, jsonPad, bh, paddedBin]);
}

mkdirSync(outDir, { recursive: true });
for (const [name, draw] of Object.entries(models())) {
  const builder = new Builder();
  draw(builder);
  const glb = toGlb(builder);
  writeFileSync(join(outDir, name), glb);
  if (glb.toString("utf8", 0, 4) !== "glTF") throw new Error(`bad glb ${name}`);
  console.log(name, glb.length);
}
