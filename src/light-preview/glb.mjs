// Lecture minimale d'un .glb (partagée par la vue Rendu et le précalcul de l'occlusion de la tête).
import { BufferAttribute, BufferGeometry } from "three";

// Lecture minimale d'un .glb : la première primitive du premier maillage (positions, normales, UV, indices).
export function parseGlb(buffer) {
  const view = new DataView(buffer);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error("glb invalide");
  let offset = 12;
  let json = null;
  let bin = null;
  while (offset < buffer.byteLength) {
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    const start = offset + 8;
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, start, length)));
    if (type === 0x004e4942) bin = buffer.slice(start, start + length);
    offset = start + length;
  }
  const primitive = json.meshes[0].primitives[0];
  const types = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array };
  const sizes = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  function read(index) {
    const accessor = json.accessors[index];
    const bufferView = json.bufferViews[accessor.bufferView];
    const Type = types[accessor.componentType];
    return new Type(bin, (bufferView.byteOffset || 0) + (accessor.byteOffset || 0), accessor.count * sizes[accessor.type]);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(read(primitive.attributes.POSITION), 3));
  geometry.setAttribute("normal", new BufferAttribute(read(primitive.attributes.NORMAL), 3));
  if (primitive.attributes.TEXCOORD_0 !== undefined) geometry.setAttribute("uv", new BufferAttribute(read(primitive.attributes.TEXCOORD_0), 2));
  geometry.setIndex(new BufferAttribute(read(primitive.indices), 1));
  return geometry;
}
