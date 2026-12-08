// Écriture d'un .glb minimal (un maillage, une primitive) lisible par src/light-preview/glb.mjs.
import fs from "node:fs";

export function writeGlb(output, attributesIn, indexArray) {
  const count = attributesIn.POSITION.length / 3;
  const indices = count > 65535 ? Uint32Array.from(indexArray) : Uint16Array.from(indexArray);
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
  for (const [name, source] of Object.entries(attributesIn)) {
    const array = Float32Array.from(source);
    const type = name === "TEXCOORD_0" ? "VEC2" : "VEC3";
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
    asset: { version: "2.0", generator: "LITE Studio" },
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
  const chunk = (type, data) => {
    const head = Buffer.alloc(8);
    head.writeUInt32LE(data.length, 0);
    head.writeUInt32LE(type, 4);
    return Buffer.concat([head, data]);
  };
  fs.writeFileSync(output, Buffer.concat([header, chunk(0x4e4f534a, jsonBytes), chunk(0x004e4942, bin)]));
}
