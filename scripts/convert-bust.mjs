// Convertit un buste de Three D Scans (version allégée de keijiro/ThreeDScans, .fbx) en .glb minimal
// pour la vue Rendu : positions, normales, UV, indices ; buste recadré (tête, cou, haut des épaules).
// Usage : node scripts/convert-bust.mjs <entrée.fbx> <sortie.glb> [hauteur gardée, fraction depuis le haut]
import fs from "node:fs";
globalThis.window = globalThis;
globalThis.self = globalThis;
const { FBXLoader } = await import("three/examples/jsm/loaders/FBXLoader.js");
const { mergeVertices } = await import("three/examples/jsm/utils/BufferGeometryUtils.js");
const { BufferAttribute, BufferGeometry } = await import("three");

const [input, output, keepArg] = process.argv.slice(2);
const keep = Number(keepArg || 1);
const source = fs.readFileSync(input);
const group = new FBXLoader().parse(source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength), "");
let mesh = null;
group.traverse((child) => { if (child.isMesh && !mesh) mesh = child; });
let geometry = mesh.geometry.clone();
geometry.applyMatrix4(mesh.matrixWorld);
geometry.deleteAttribute("color");
for (const name of Object.keys(geometry.attributes)) if (!["position", "normal", "uv"].includes(name)) geometry.deleteAttribute(name);
geometry = mergeVertices(geometry, 1e-5);
geometry.computeBoundingBox();
const box = geometry.boundingBox;
// Recadrage : on garde la partie haute du buste (triangles entièrement au-dessus du seuil).
const cut = box.max.y - (box.max.y - box.min.y) * keep;
const position = geometry.attributes.position;
const index = geometry.index.array;
const kept = [];
for (let i = 0; i < index.length; i += 3) {
  if ([0, 1, 2].every((k) => position.getY(index[i + k]) >= cut)) kept.push(index[i], index[i + 1], index[i + 2]);
}
// Renumérotation des sommets gardés.
const remap = new Map();
const used = [];
for (const v of kept) if (!remap.has(v)) { remap.set(v, used.length); used.push(v); }
function pick(attribute) {
  const out = new Float32Array(used.length * attribute.itemSize);
  used.forEach((v, i) => { for (let k = 0; k < attribute.itemSize; k += 1) out[i * attribute.itemSize + k] = attribute.array[v * attribute.itemSize + k]; });
  return out;
}
const parts = {
  POSITION: [pick(geometry.attributes.position), "VEC3"],
  NORMAL: [pick(geometry.attributes.normal), "VEC3"],
  ...(geometry.attributes.uv ? { TEXCOORD_0: [pick(geometry.attributes.uv), "VEC2"] } : {})
};
const indices = used.length > 65535 ? Uint32Array.from(kept, (v) => remap.get(v)) : Uint16Array.from(kept, (v) => remap.get(v));
// Écriture glb.
const chunks = [];
const accessors = [];
const views = [];
let offset = 0;
function add(array, type, componentType, target, extra) {
  const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength);
  const pad = (4 - (bytes.length % 4)) % 4;
  views.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, target });
  accessors.push({ bufferView: views.length - 1, componentType, count: array.length / { SCALAR: 1, VEC2: 2, VEC3: 3 }[type], type, ...extra });
  chunks.push(bytes, Buffer.alloc(pad));
  offset += bytes.length + pad;
  return accessors.length - 1;
}
const attributes = {};
for (const [name, [array, type]] of Object.entries(parts)) {
  const extra = {};
  if (name === "POSITION") {
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < array.length; i += 3) for (let k = 0; k < 3; k += 1) { min[k] = Math.min(min[k], array[i + k]); max[k] = Math.max(max[k], array[i + k]); }
    Object.assign(extra, { min, max });
  }
  attributes[name] = add(array, type, 5126, 34962, extra);
}
const indexAccessor = add(indices, "SCALAR", indices instanceof Uint32Array ? 5125 : 5123, 34963, {});
const bin = Buffer.concat(chunks);
const json = {
  asset: { version: "2.0", generator: "LITE Studio convert-bust" },
  buffers: [{ byteLength: bin.length }],
  bufferViews: views,
  accessors,
  meshes: [{ primitives: [{ attributes, indices: indexAccessor }] }],
  nodes: [{ mesh: 0 }],
  scenes: [{ nodes: [0] }],
  scene: 0
};
let jsonBytes = Buffer.from(JSON.stringify(json));
jsonBytes = Buffer.concat([jsonBytes, Buffer.alloc((4 - (jsonBytes.length % 4)) % 4, 0x20)]);
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67, 0);
header.writeUInt32LE(2, 4);
header.writeUInt32LE(12 + 8 + jsonBytes.length + 8 + bin.length, 8);
function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32LE(data.length, 0);
  head.writeUInt32LE(type, 4);
  return Buffer.concat([head, data]);
}
fs.writeFileSync(output, Buffer.concat([header, chunk(0x4e4f534a, jsonBytes), chunk(0x004e4942, bin)]));
console.log(`${output} : ${used.length} sommets, ${kept.length / 3} triangles`);
