// Précalcule l'occlusion ambiante de la tête 3D (une valeur par sommet, 0 à 255) :
// la part du ciel que chaque point « voit » à moins de 8 cm (ailes du nez, coins des yeux, oreilles, sous le menton).
// Calcul fait une fois, hors ligne : aucun coût dans le navigateur ou le téléphone.
// Usage : node scripts/bake-head-ao.mjs  → src/light-preview/assets/head-ao.bin
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Mesh, MeshBasicMaterial, Ray, Raycaster, Vector3 } from "three";
import { MeshBVH, acceleratedRaycast } from "three-mesh-bvh";
import { parseGlb } from "../src/light-preview/glb.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = path.join(ROOT, "src/light-preview/assets/LeePerrySmith.glb");
const OUT = path.join(ROOT, "src/light-preview/assets/head-ao.bin");
const RAYS = 192;
const REACH = 0.08; // mètres, une fois la tête ramenée à 40 cm de haut

const buffer = fs.readFileSync(SOURCE);
const geometry = parseGlb(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));
geometry.computeBoundingBox();
const scale = 0.4 / (geometry.boundingBox.max.y - geometry.boundingBox.min.y);
geometry.boundsTree = new MeshBVH(geometry);
Mesh.prototype.raycast = acceleratedRaycast;
const mesh = new Mesh(geometry, new MeshBasicMaterial());
const raycaster = new Raycaster();
raycaster.firstHitOnly = true;
raycaster.far = REACH / scale;

const position = geometry.attributes.position;
const normal = geometry.attributes.normal;
const count = position.count;
const values = new Float32Array(count);
const p = new Vector3();
const n = new Vector3();
const t = new Vector3();
const b = new Vector3();
const dir = new Vector3();
// Directions réparties (spirale de Fibonacci) sur l'hémisphère, pondérées en cosinus.
const samples = [];
for (let i = 0; i < RAYS; i += 1) {
  const u = (i + 0.5) / RAYS;
  const r = Math.sqrt(u);
  const phi = i * 2.399963229728653;
  samples.push([r * Math.cos(phi), r * Math.sin(phi), Math.sqrt(1 - u)]);
}
for (let i = 0; i < count; i += 1) {
  p.fromBufferAttribute(position, i);
  n.fromBufferAttribute(normal, i).normalize();
  t.set(Math.abs(n.x) < 0.9 ? 1 : 0, Math.abs(n.x) < 0.9 ? 0 : 1, 0).cross(n).normalize();
  b.copy(n).cross(t);
  const origin = p.clone().addScaledVector(n, 0.0015 / scale);
  let open = 0;
  const twist = (i * 0.618034) % 1 * Math.PI * 2;
  const c = Math.cos(twist);
  const s = Math.sin(twist);
  for (const sample of samples) {
    const x = sample[0] * c - sample[1] * s;
    const y = sample[0] * s + sample[1] * c;
    dir.set(0, 0, 0).addScaledVector(t, x).addScaledVector(b, y).addScaledVector(n, sample[2]);
    raycaster.ray = new Ray(origin, dir);
    const hit = raycaster.intersectObject(mesh, false)[0];
    // Un obstacle proche masque tout, un obstacle à la limite presque rien.
    open += hit ? Math.min(1, hit.distance * scale / REACH) * 0.6 : 1;
  }
  values[i] = open / RAYS;
}
// Lissage léger entre sommets voisins (le bruit d'échantillonnage se voit sur la peau).
const index = geometry.index.array;
for (let pass = 0; pass < 2; pass += 1) {
  const sum = new Float32Array(count);
  const weight = new Float32Array(count);
  for (let f = 0; f < index.length; f += 3) {
    for (let k = 0; k < 3; k += 1) {
      const a = index[f + k];
      for (let m = 0; m < 3; m += 1) {
        sum[a] += values[index[f + m]];
        weight[a] += 1;
      }
    }
  }
  for (let i = 0; i < count; i += 1) values[i] = sum[i] / weight[i];
}
const bytes = new Uint8Array(count);
let min = 1;
for (let i = 0; i < count; i += 1) {
  bytes[i] = Math.round(Math.max(0, Math.min(1, values[i])) * 255);
  min = Math.min(min, values[i]);
}
fs.writeFileSync(OUT, bytes);
console.log(`${count} sommets, occlusion minimale ${(1 - min).toFixed(2)} → ${path.relative(ROOT, OUT)}`);
