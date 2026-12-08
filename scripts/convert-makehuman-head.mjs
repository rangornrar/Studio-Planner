// Tête neutre de la vue Rendu, tirée du maillage de base de MakeHuman (CC0, domaine public :
// github.com/makehumancommunity/makehuman, makehuman/data/3dobjs/base.obj). Visage générique, ce n'est
// le visage de personne. On garde la tête, le cou et le haut des épaules, plus les globes oculaires ;
// une subdivision (Loop simplifiée) adoucit le maillage, puis le tout est écrit en .glb minimal.
// Résultat en mètres, origine entre les yeux, visage tourné vers +Z.
// Usage : node scripts/convert-makehuman-head.mjs <base.obj> src/light-preview/assets/head-neutral.glb
import fs from "node:fs";
import { BufferAttribute, BufferGeometry } from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { writeGlb } from "./glb-writer.mjs";

const [input, output] = process.argv.slice(2);
const text = fs.readFileSync(input, "utf8");
const vertices = [];
const faces = [];
let group = "";
const KEEP = new Set(["body", "helper-l-eye", "helper-r-eye"]);
for (const line of text.split("\n")) {
  if (line.startsWith("v ")) vertices.push(line.split(/\s+/).slice(1, 4).map(Number));
  else if (line.startsWith("g ")) group = line.slice(2).trim();
  else if (line.startsWith("f ") && KEEP.has(group)) faces.push(line.split(/\s+/).slice(1).filter(Boolean).map((t) => Number(t.split("/")[0]) - 1));
}
// Centre des yeux (origine de la tête dans la vue Rendu) et taille du corps (mise à l'échelle en mètres).
const eyeVertices = new Set();
{
  let g = "";
  for (const line of text.split("\n")) {
    if (line.startsWith("g ")) g = line.slice(2).trim();
    else if (line.startsWith("f ") && (g === "helper-l-eye" || g === "helper-r-eye")) {
      line.split(/\s+/).slice(1).filter(Boolean).forEach((t) => eyeVertices.add(Number(t.split("/")[0]) - 1));
    }
  }
}
const eye = [0, 0, 0];
eyeVertices.forEach((v) => { for (let k = 0; k < 3; k += 1) eye[k] += vertices[v][k] / eyeVertices.size; });
let minY = Infinity;
let maxY = -Infinity;
faces.forEach((f) => f.forEach((v) => { minY = Math.min(minY, vertices[v][1]); maxY = Math.max(maxY, vertices[v][1]); }));
const height = maxY - minY;
// La tête et le cou : les 16,5 % supérieurs du corps (coupe nette sous le cou, comme une tête de plâtre).
const CUT = Number(process.env.CUT || 0.165);
const cut = maxY - height * CUT;
// D'abord la tête, le cou et un peu d'épaules (triangles entiers), lissés par subdivision ;
// ensuite seulement la coupe nette sous le cou (sinon la subdivision déforme le bord).
const looseCut = maxY - height * 0.19;
const loose = [];
faces.forEach((f) => {
  if (!f.every((v) => vertices[v][1] >= looseCut)) return;
  for (let k = 1; k + 1 < f.length; k += 1) loose.push(vertices[f[0]], vertices[f[k]], vertices[f[k + 1]]);
});
const positions = new Float32Array(loose.length * 3);
loose.forEach((v, i) => positions.set(v, i * 3));
let geometry = new BufferGeometry();
geometry.setAttribute("position", new BufferAttribute(positions, 3));
geometry = mergeVertices(geometry, 1e-5);
// Subdivision : chaque triangle en quatre, les sommets lissés (moyenne pondérée des voisins).
function subdivide(geo) {
  const pos = geo.attributes.position.array;
  const index = geo.index.array;
  const count = pos.length / 3;
  const neighbours = Array.from({ length: count }, () => new Set());
  const edges = new Map();
  const edgeFaces = new Map();
  const key = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);
  for (let i = 0; i < index.length; i += 3) {
    for (let k = 0; k < 3; k += 1) {
      const a = index[i + k];
      const b = index[i + (k + 1) % 3];
      const c = index[i + (k + 2) % 3];
      neighbours[a].add(b);
      neighbours[b].add(a);
      const e = key(a, b);
      if (!edgeFaces.has(e)) edgeFaces.set(e, []);
      edgeFaces.get(e).push(c);
    }
  }
  const out = [];
  for (let v = 0; v < count; v += 1) {
    const n = neighbours[v].size;
    const beta = n > 3 ? 3 / (8 * n) : 3 / 16;
    const p = [pos[v * 3] * (1 - n * beta), pos[v * 3 + 1] * (1 - n * beta), pos[v * 3 + 2] * (1 - n * beta)];
    // Les bords (cou coupé) restent en place.
    let border = false;
    neighbours[v].forEach((w) => { if (edgeFaces.get(key(v, w)).length < 2) border = true; });
    if (border) { out.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); continue; }
    neighbours[v].forEach((w) => { for (let k = 0; k < 3; k += 1) p[k] += pos[w * 3 + k] * beta; });
    out.push(p[0], p[1], p[2]);
  }
  edgeFaces.forEach((opposite, e) => {
    const [a, b] = e.split("_").map(Number);
    const p = [0, 0, 0];
    if (opposite.length === 2) {
      for (let k = 0; k < 3; k += 1) p[k] = (pos[a * 3 + k] + pos[b * 3 + k]) * 3 / 8 + (pos[opposite[0] * 3 + k] + pos[opposite[1] * 3 + k]) / 8;
    } else {
      for (let k = 0; k < 3; k += 1) p[k] = (pos[a * 3 + k] + pos[b * 3 + k]) / 2;
    }
    edges.set(e, out.length / 3);
    out.push(p[0], p[1], p[2]);
  });
  const faces4 = [];
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]];
    const ab = edges.get(key(a, b));
    const bc = edges.get(key(b, c));
    const ca = edges.get(key(c, a));
    faces4.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  const next = new BufferGeometry();
  next.setAttribute("position", new BufferAttribute(new Float32Array(out), 3));
  next.setIndex(faces4);
  return next;
}
geometry = subdivide(geometry);
geometry.computeVertexNormals();

// Coupe nette : les triangles qui traversent le plan sont recoupés, puis le cou est fermé par un disque.
const out = [];
const capPoints = [];
function lerp(a, b) {
  const t = (cut - a[1]) / (b[1] - a[1]);
  return a.map((v, k) => (k === 1 ? cut : v + (b[k] - v) * t));
}
const smoothPos = geometry.attributes.position.array;
const smoothNor = geometry.attributes.normal.array;
const smoothIndex = geometry.index.array;
const capNormal = [0, -1, 0];
for (let f = 0; f < smoothIndex.length; f += 3) {
  {
    const ids = [smoothIndex[f], smoothIndex[f + 1], smoothIndex[f + 2]];
    const tri = ids.map((i) => [smoothPos[i * 3], smoothPos[i * 3 + 1], smoothPos[i * 3 + 2], smoothNor[i * 3], smoothNor[i * 3 + 1], smoothNor[i * 3 + 2]]);
    const above = tri.map((v) => v[1] >= cut);
    const n = above.filter(Boolean).length;
    if (n === 3) out.push(tri);
    else if (n === 0) continue;
    else {
      // Polygone découpé (Sutherland–Hodgman sur un plan), puis éventail.
      const poly = [];
      for (let i = 0; i < 3; i += 1) {
        const a = tri[i];
        const b = tri[(i + 1) % 3];
        if (above[i]) poly.push(a);
        if (above[i] !== above[(i + 1) % 3]) {
          const p = lerp(a, b);
          poly.push(p);
          capPoints.push(p);
        }
      }
      for (let i = 1; i + 1 < poly.length; i += 1) out.push([poly[0], poly[i], poly[i + 1]]);
    }
  }
}
// Fond du cou : disque (centre + points de coupe triés par angle) — seulement pour le corps, pas les yeux.
if (capPoints.length) {
  const cx = capPoints.reduce((s, p) => s + p[0], 0) / capPoints.length;
  const cz = capPoints.reduce((s, p) => s + p[2], 0) / capPoints.length;
  const ring = capPoints.slice().sort((a, b) => Math.atan2(a[2] - cz, a[0] - cx) - Math.atan2(b[2] - cz, b[0] - cx));
  for (let i = 0; i < ring.length; i += 1) out.push([[cx, cut, cz], ring[(i + 1) % ring.length].slice(0, 3), ring[i].slice(0, 3)]);
}

const flat = new Float32Array(out.length * 9);
const normals = new Float32Array(out.length * 9);
out.forEach((tri, i) => tri.forEach((v, k) => {
  flat.set(v.slice(0, 3), i * 9 + k * 3);
  normals.set(v.length > 3 ? v.slice(3, 6) : capNormal, i * 9 + k * 3);
}));
// En mètres (adulte de 1,72 m), origine entre les yeux.
const scale = 1.72 / height;
for (let i = 0; i < flat.length; i += 3) for (let k = 0; k < 3; k += 1) flat[i + k] = (flat[i + k] - eye[k]) * scale;
let final = new BufferGeometry();
final.setAttribute("position", new BufferAttribute(flat, 3));
final.setAttribute("normal", new BufferAttribute(normals, 3));
final = mergeVertices(final, 1e-5);
writeGlb(output, {
  POSITION: final.attributes.position.array,
  NORMAL: final.attributes.normal.array
}, final.index.array);

console.log(`${output} : ${final.attributes.position.count} sommets, ${final.index.count / 3} triangles`);
