// Rendu sur le sujet : le visage (ou des objets) éclairé par les lumières du plan, vu depuis l'appareil.
//
// Chaque élément du plan devient une source réelle : position, hauteur, orientation, puissance, taille
// (qui règle la douceur des ombres), angle du faisceau (snoot, grilles…), couleur (gélatines, tungstène).
// Les réflecteurs renvoient une part de la lumière qu'ils reçoivent, les drapeaux portent ombre,
// les cadres de diffusion adoucissent les sources qui passent au travers.
//
// Construit avec esbuild (npm run build:render) vers js/light-preview.js, chargé à la demande.
import {
  NeutralToneMapping,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  Group,
  HemisphereLight,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  SpotLight,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  VSMShadowMap,
  WebGLRenderer
} from "three";

const ASSETS = new URL("../assets/render/", import.meta.url);
const DEG = Math.PI / 180;
const MAX_SHADOW_LIGHTS = 6;
// Éclairement visé sur le visage quand l'exposition est automatique (unités three.js, rendu linéaire).
const TARGET_ILLUMINANCE = Math.PI; // lecture incidente : un gris 18 % rendu en gris moyen

// ---------------------------------------------------------------------------
// Caractéristiques des sources, par modèle du catalogue
// ---------------------------------------------------------------------------

const GEL_COLORS = {
  "flash-gel-orange": "#ff9d4d",
  "flash-gel-blue": "#6fa2ff",
  "flash-gel-red": "#ff3b3b",
  "flash-gel-teal": "#27d3cf"
};

// Puissance relative à 100 % (1 = flash compact dans une softbox moyenne).
function strengthOf(id, kind) {
  const table = {
    "speedlight": 0.35, "cob-led-100": 0.3, "cob-led-300": 0.6, "cob-led-600": 1.0, "cob-led-1200": 1.6,
    "hmi-1200": 2.0, "tungsten-800": 0.8, "flash-head-compact": 1.0, "flash-head-pro": 1.6,
    "led-panel-mini": 0.08, "led-panel-1x1": 0.3, "led-panel-1x2": 0.45, "led-panel-mat60x120": 0.6, "led-panel-kino4x120": 0.45,
    "tube-30": 0.08, "tube-60": 0.14, "tube-120": 0.25, "tube-240": 0.4,
    "ringlight-45": 0.3, "ringflash": 0.6, "fresnel-200": 0.45, "fresnel-650": 0.9,
    "projector-19": 0.7, "projector-36": 0.9, "obj-window": 1.2, "obj-lamp": 0.05, "flash-background": 0.8
  };
  if (table[id] !== undefined) return table[id];
  if (kind && kind.indexOf("softbox") === 0) return 0.9;
  if (kind === "umbrella") return 0.9;
  if (kind === "beauty-dish") return 0.95;
  if (kind === "lantern") return 0.6;
  if (kind === "striplight") return 0.7;
  return 0.8;
}

// Demi-angle du faisceau (degrés) et douceur du bord (penumbra three.js, 0 à 1).
function beamOf(id, kind) {
  if (id === "flash-snoot") return [6, 0.5];
  if (id === "flash-grid-20") return [11, 0.45];
  if (id === "flash-grid-40") return [21, 0.45];
  if (id === "flash-barndoors") return [34, 0.25];
  if (id === "flash-background") return [70, 0.8];
  if (id.indexOf("fresnel-") === 0) return [28, 0.5];
  if (id.indexOf("hmi-") === 0) return [34, 0.5];
  if (id.indexOf("tungsten-") === 0) return [42, 0.35];
  switch (kind) {
    case "spot-projector": return [9, 0.12];
    case "speedlight": return [34, 0.6];
    case "spot-head": return [50, 0.55];
    case "beauty-dish": return [46, 0.75];
    case "softbox-octa":
    case "softbox-rect":
    case "softbox-parabolic": return [76, 1];
    case "umbrella": return [80, 1];
    case "lantern": return [88, 1];
    case "led-panel": return [62, 0.9];
    case "striplight": return [72, 1];
    case "tube": return [86, 1];
    case "ringlight": return [70, 1];
    case "window": return [86, 1];
    case "desk-lamp": return [72, 0.85];
    default: return [60, 0.8];
  }
}

// Taille utile de la source (m) : plus elle est grande par rapport à sa distance, plus les ombres sont douces.
function sourceSizeOf(source) {
  const id = source.variantId;
  const kind = source.kind;
  if (id === "flash-snoot") return 0.04;
  if (id === "flash-grid-20" || id === "flash-grid-40") return 0.12;
  if (kind === "spot-projector") return 0.03;
  if (id.indexOf("fresnel-") === 0 || id.indexOf("hmi-") === 0 || id.indexOf("tungsten-") === 0) return 0.12;
  if (kind === "spot-head") return 0.18;
  if (kind === "speedlight") return 0.07;
  if (kind === "striplight") return 0.55;
  if (kind === "tube") return 0.12;
  if (kind === "desk-lamp") return 0.2;
  return Math.max(0.15, Math.max(source.width || 0, source.depth || 0));
}

function colorOf(id) {
  if (GEL_COLORS[id]) return GEL_COLORS[id];
  if (id.indexOf("tungsten-") === 0) return "#ffc489";
  if (id === "obj-lamp") return "#ffd39a";
  if (id === "obj-window") return "#eef4ff";
  if (id.indexOf("hmi-") === 0) return "#f4f8ff";
  return "#ffffff";
}

// Hauteur du centre de la source (m).
function emitterHeight(source, size) {
  const id = source.variantId;
  const kind = source.kind;
  const top = source.height || 2;
  if (id === "flash-background") return 0.45;
  if (id === "obj-window") return 1.5;
  if (id === "obj-lamp") return 0.95;
  if (kind === "tube") return Math.max(0.6, top / 2 + 0.2);
  if (kind === "ringlight") return 1.6;
  if (kind === "striplight") return Math.max(0.9, top - 0.75);
  if (kind && (kind.indexOf("softbox") === 0 || kind === "umbrella" || kind === "lantern" || kind === "led-panel")) {
    return Math.max(0.6, top - Math.min(size, 1.4) / 2);
  }
  return Math.max(0.4, top - 0.15);
}

// Rôle d'un élément qui n'émet pas : renvoi, blocage ou diffusion.
const BOUNCE = {
  "reflector-80": 0.75, "reflector-110": 0.75, "reflector-panel": 0.7, "vflat-100x200": 0.8, "vflat-120x240": 0.8,
  "foamcore-100x150": 0.8, "obj-board-white": 0.8, "obj-box-white": 0.55
};
const DIFFUSE = { "scrim-100": 0.75, "scrim-150": 0.75, "diffusion-100x150": 0.55, "diffusion-200x200": 0.55, "obj-sheet": 0.5 };
const BLOCK = /^(flag-|cutter-|floppy-|negfill-|obj-card-black|obj-box-black)/;

// Dimensions (largeur, hauteur) d'un panneau, lues dans son identifiant (« flag-60x90 ») sinon dans le catalogue.
function panelSize(source) {
  const match = /(\d+)x(\d+)/.exec(source.variantId);
  if (match) return [Number(match[1]) / 100, Number(match[2]) / 100];
  if (source.variantId === "obj-card-black") return [0.7, 0.5];
  if (source.variantId === "obj-board-white") return [1, 1];
  if (source.variantId === "obj-sheet") return [1.5, 1.8];
  const w = Math.max(source.width || 0.6, source.depth || 0.6);
  return [w, Math.min(2, source.height || 1)];
}

function panelCenterHeight(source, h) {
  const id = source.variantId;
  if (/^(flag-|cutter-|floppy-)/.test(id)) return 1.45;
  if (id === "obj-card-black") return 0.85;
  if (/^(scrim-|diffusion-)/.test(id)) return 1.35;
  if (/^reflector-(80|110)/.test(id)) return 1.0;
  return h / 2;
}

// ---------------------------------------------------------------------------
// Géométrie du sujet
// ---------------------------------------------------------------------------

// Lecture minimale d'un .glb : la première primitive du premier maillage (positions, normales, UV, indices).
function parseGlb(buffer) {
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

let headAssets = null;

function loadHeadAssets() {
  if (headAssets) return headAssets;
  const textures = new TextureLoader();
  function texture(name, srgb) {
    return new Promise(function (resolve) {
      textures.load(new URL(name, ASSETS).href, function (tex) {
        if (srgb) tex.colorSpace = SRGBColorSpace;
        resolve(tex);
      }, undefined, function () { resolve(null); });
    });
  }
  headAssets = Promise.all([
    fetch(new URL("head.glb", ASSETS).href).then(function (response) {
      if (!response.ok) throw new Error("tête introuvable");
      return response.arrayBuffer();
    }).then(parseGlb),
    texture("head-color.jpg", true),
    texture("head-normal.jpg", false)
  ]).then(function (parts) {
    const geometry = parts[0];
    // Le scan (tête, cou, haut des épaules) est en unités arbitraires : on le ramène à 40 cm de haut,
    // le sommet du crâne 12 cm au-dessus des yeux (l'origine du groupe est à hauteur des yeux).
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    const scale = 0.4 / (box.max.y - box.min.y);
    const center = box.getCenter(new Vector3());
    geometry.translate(-center.x, -box.max.y, -center.z);
    geometry.scale(scale, scale, scale);
    geometry.translate(0, 0.12, 0);
    geometry.computeBoundingSphere();
    return { geometry: geometry, color: parts[1], normal: parts[2] };
  });
  return headAssets;
}

function productSet() {
  // Nature morte : sphère mate, bouteille brillante, cube coloré sur une table blanche.
  const group = new Group();
  const table = new Mesh(new BoxGeometry(1.2, 0.04, 0.7), new MeshStandardMaterial({ color: "#f1efea", roughness: 0.85 }));
  table.position.set(0, -0.02, 0);
  const sphere = new Mesh(new SphereGeometry(0.075, 48, 32), new MeshStandardMaterial({ color: "#dedad4", roughness: 0.7 }));
  sphere.position.set(-0.16, 0.075, 0.04);
  const profile = [[0, 0], [0.05, 0], [0.055, 0.01], [0.055, 0.17], [0.045, 0.2], [0.02, 0.23], [0.016, 0.3], [0.019, 0.31], [0, 0.31]]
    .map(function (p) { return new Vector2(p[0], p[1]); });
  const bottle = new Mesh(new LatheGeometry(profile, 48), new MeshPhysicalMaterial({ color: "#2c4a32", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }));
  bottle.position.set(0.02, 0, -0.06);
  const cube = new Mesh(new BoxGeometry(0.1, 0.1, 0.1), new MeshStandardMaterial({ color: "#c8743c", roughness: 0.55 }));
  cube.position.set(0.17, 0.05, 0.06);
  cube.rotation.y = 0.5;
  [table, sphere, bottle, cube].forEach(function (mesh) {
    mesh.castShadow = mesh !== table;
    mesh.receiveShadow = true;
    group.add(mesh);
  });
  return group;
}

// ---------------------------------------------------------------------------
// Calcul des sources à partir du plan
// ---------------------------------------------------------------------------

function direction(rotation) {
  return [Math.cos(rotation * DEG), Math.sin(rotation * DEG)];
}

function segmentsCross(a, b, c, d) {
  function side(p, q, r) { return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); }
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

// Part du faisceau d'une source qui atteint un point (1 au centre, 0 hors du faisceau).
function beamFactor(light, px, py, pz) {
  const dx = px - light.x;
  const dy = py - light.y;
  const dz = pz - light.z;
  const length = Math.hypot(dx, dy, dz) || 1;
  const cos = (dx * light.aim[0] + dy * light.aim[1] + dz * light.aim[2]) / length;
  const outer = Math.cos(light.angle * DEG);
  const inner = Math.cos(light.angle * (1 - light.penumbra) * DEG);
  if (cos <= outer) return 0;
  if (cos >= inner) return 1;
  return (cos - outer) / Math.max(1e-6, inner - outer);
}

function aimAt(fromX, fromY, fromZ, toX, toY, toZ) {
  const v = [toX - fromX, toY - fromY, toZ - fromZ];
  const n = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / n, v[1] / n, v[2] / n];
}

/**
 * Transforme la description du plan en sources physiques.
 * scene : { subject: {x, y, faceZ, kind}, camera: {x, y, z} | null, items: [{variantId, kind, x, y, rotation, power, width, depth, height, emitter}] }
 */
export function computeLights(scene) {
  const subject = scene.subject;
  const lights = [];
  const diffusers = [];
  const blockers = [];
  const bounces = [];

  scene.items.forEach(function (item) {
    const id = item.variantId;
    if (item.emitter) {
      const size = sourceSizeOf(item);
      const z = emitterHeight(item, size);
      const dir = direction(item.rotation || 0);
      // Visée : dans la direction du plan, vers la hauteur du visage à la distance du sujet.
      const along = Math.max(0.6, (subject.x - item.x) * dir[0] + (subject.y - item.y) * dir[1]);
      const aim = id === "flash-background"
        ? aimAt(item.x, item.y, z, item.x + dir[0] * 1.5, item.y + dir[1] * 1.5, 1.2)
        : aimAt(item.x, item.y, z, item.x + dir[0] * along, item.y + dir[1] * along, subject.faceZ);
      const beam = beamOf(id, item.kind);
      lights.push({
        id: item.id, variantId: id, kind: item.kind, x: item.x, y: item.y, z: z, aim: aim,
        angle: beam[0], penumbra: beam[1], size: size, color: colorOf(id),
        intensity: strengthOf(id, item.kind) * Math.max(0.05, (item.power || 100) / 100) * 5,
        visible: true
      });
      return;
    }
    if (DIFFUSE[id] !== undefined) {
      const dims = panelSize(item);
      diffusers.push({ item: item, transmit: DIFFUSE[id], width: dims[0], height: dims[1], z: panelCenterHeight(item, dims[1]) });
      return;
    }
    if (BOUNCE[id] !== undefined) {
      const dims = panelSize(item);
      bounces.push({ item: item, albedo: BOUNCE[id], width: dims[0], height: dims[1], z: panelCenterHeight(item, dims[1]) });
    }
    if (BLOCK.test(id) || /^vflat-/.test(id)) {
      const dims = panelSize(item);
      blockers.push({ item: item, width: dims[0], height: dims[1], z: panelCenterHeight(item, dims[1]), box: /^obj-box-/.test(id) });
    }
  });

  // Diffusion : une source dont le trajet vers le sujet traverse un cadre devient aussi grande que le cadre.
  lights.forEach(function (light) {
    diffusers.forEach(function (frame) {
      const d = direction((frame.item.rotation || 0) + 90);
      const a = [frame.item.x - d[0] * frame.width / 2, frame.item.y - d[1] * frame.width / 2];
      const b = [frame.item.x + d[0] * frame.width / 2, frame.item.y + d[1] * frame.width / 2];
      if (!segmentsCross([light.x, light.y], [subject.x, subject.y], a, b)) return;
      const before = Math.hypot(subject.x - light.x, subject.y - light.y);
      const after = Math.hypot(subject.x - frame.item.x, subject.y - frame.item.y);
      light.intensity *= frame.transmit * Math.pow(after / Math.max(0.3, before), 2);
      light.x = frame.item.x;
      light.y = frame.item.y;
      light.z = frame.z;
      light.size = Math.max(light.size, frame.width);
      light.angle = Math.max(light.angle, 78);
      light.penumbra = 1;
      light.aim = aimAt(light.x, light.y, light.z, subject.x, subject.y, subject.faceZ);
      light.diffused = true;
    });
  });

  // Renvoi : chaque réflecteur rediffuse la lumière qu'il reçoit des sources placées devant lui.
  bounces.forEach(function (panel) {
    const facing = direction(panel.item.rotation || 0);
    let illuminance = [0, 0, 0];
    lights.forEach(function (light) {
      const tx = light.x - panel.item.x;
      const ty = light.y - panel.item.y;
      if (tx * facing[0] + ty * facing[1] <= 0) return; // source derrière le panneau
      const d2 = Math.max(0.1, tx * tx + ty * ty + Math.pow(light.z - panel.z, 2));
      const e = light.intensity * beamFactor(light, panel.item.x, panel.item.y, panel.z) / d2;
      const c = new Color(light.color);
      illuminance = [illuminance[0] + e * c.r, illuminance[1] + e * c.g, illuminance[2] + e * c.b];
    });
    const total = (illuminance[0] + illuminance[1] + illuminance[2]) / 3;
    if (total <= 0.001) return;
    const area = panel.width * panel.height;
    const color = new Color(illuminance[0] / total, illuminance[1] / total, illuminance[2] / total);
    lights.push({
      id: "bounce-" + panel.item.id, variantId: panel.item.variantId, kind: "bounce",
      x: panel.item.x, y: panel.item.y, z: Math.max(0.5, Math.min(1.45, panel.z)),
      aim: aimAt(panel.item.x, panel.item.y, panel.z, subject.x, subject.y, subject.faceZ),
      angle: 80, penumbra: 1, size: Math.max(panel.width, panel.height), color: "#" + color.getHexString(),
      intensity: total * panel.albedo * area / Math.PI * 1.5, visible: false, bounce: true
    });
  });

  return { lights: lights, blockers: blockers };
}

// Éclairement reçu par le visage (pour l'exposition automatique, comme un posemètre sur le sujet).
function faceIlluminance(lights, subject, faceDir) {
  let total = 0;
  let all = 0;
  lights.forEach(function (light) {
    const dx = light.x - subject.x;
    const dy = light.y - subject.y;
    const dz = light.z - subject.faceZ;
    const d2 = Math.max(0.1, dx * dx + dy * dy + dz * dz);
    const d = Math.sqrt(d2);
    // Dôme du posemètre tourné vers l'appareil : réponse en cosinus, rien de ce qui vient de derrière.
    const facing = Math.max(0, (dx * faceDir[0] + dy * faceDir[1]) / d);
    const received = light.intensity * beamFactor(light, subject.x, subject.y, subject.faceZ) / d2;
    total += received * facing;
    all += received;
  });
  // Sujet éclairé seulement de côté ou de derrière : on expose pour la lumière qui le touche quand même.
  return Math.max(total, all * 0.3);
}

// ---------------------------------------------------------------------------
// Vue
// ---------------------------------------------------------------------------

export function createLightPreview(container, options) {
  const settings = Object.assign({ subject: "face", skin: true, exposure: 0, framing: "portrait" }, options || {});
  const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;
  container.appendChild(renderer.domElement);
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";

  const scene = new Scene();
  scene.background = new Color("#111");
  const camera = new PerspectiveCamera(20, 4 / 3, 0.05, 40);
  const ambient = new HemisphereLight("#ffffff", "#808080", 0.05);
  scene.add(ambient);

  const stage = new Group();
  scene.add(stage);
  const backdrop = new Mesh(new PlaneGeometry(1, 1), new MeshStandardMaterial({ color: "#888", roughness: 0.95 }));
  backdrop.receiveShadow = true;
  stage.add(backdrop);
  const floor = new Mesh(new PlaneGeometry(1, 1), new MeshStandardMaterial({ color: "#777", roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  stage.add(floor);

  const skin = new MeshStandardMaterial({ color: "#ffffff", roughness: 0.58, metalness: 0 });
  const plaster = new MeshStandardMaterial({ color: "#d8d4ce", roughness: 0.9, metalness: 0 });
  const person = new Group();
  const headHolder = new Group();
  person.add(headHolder);
  const products = productSet();
  let head = null;
  const ready = loadHeadAssets().then(function (assets) {
    skin.map = assets.color;
    skin.normalMap = assets.normal;
    skin.needsUpdate = true;
    head = new Mesh(assets.geometry, settings.skin ? skin : plaster);
    head.castShadow = true;
    head.receiveShadow = true;
    headHolder.add(head);
  }).catch(function () {
    // Sans le scan, une tête simple garde la vue utilisable.
    head = new Mesh(new SphereGeometry(0.1, 48, 32), plaster);
    head.scale.set(0.8, 1.15, 0.95);
    head.castShadow = true;
    head.receiveShadow = true;
    headHolder.add(head);
  });
  scene.add(person);
  scene.add(products);

  let lightObjects = [];
  let extraObjects = [];
  let lastScene = null;
  let pending = 0;
  let width = 0;
  let height = 0;

  function disposeLights() {
    lightObjects.forEach(function (light) {
      scene.remove(light);
      scene.remove(light.target);
      light.dispose();
    });
    lightObjects = [];
  }

  // Les sources sont réutilisées d'un rendu à l'autre (déplacer une lumière ne recrée ni ombres ni shaders).
  function lightPool(count) {
    while (lightObjects.length < count) {
      const light = new SpotLight();
      light.decay = 2;
      light.distance = 0;
      scene.add(light);
      scene.add(light.target);
      lightObjects.push(light);
    }
    while (lightObjects.length > count) {
      const light = lightObjects.pop();
      scene.remove(light);
      scene.remove(light.target);
      light.dispose();
    }
    return lightObjects;
  }

  function clearDynamic() {
    extraObjects.forEach(function (object) {
      scene.remove(object);
      object.traverse(function (child) {
        if (child.geometry) child.geometry.dispose();
        if (child.material && child.material.dispose) child.material.dispose();
      });
    });
    extraObjects = [];
  }

  function build(description) {
    clearDynamic();
    const studioWidth = description.studio.width;
    const studioDepth = description.studio.depth;
    backdrop.scale.set(studioWidth + 2, 3.4, 1);
    backdrop.position.set(studioWidth / 2, 1.7, 0.02);
    backdrop.material.color.set(description.backdropColor || "#888");
    floor.scale.set(studioWidth + 2, studioDepth + 2, 1);
    floor.position.set(studioWidth / 2, 0, studioDepth / 2);
    floor.material.color.set(description.floorColor || "#777");

    const subject = description.subject;
    const cam = description.camera || { x: subject.x, y: subject.y + 2.2, z: subject.faceZ };
    const faceDir = [cam.x - subject.x, cam.y - subject.y];
    const faceLen = Math.hypot(faceDir[0], faceDir[1]) || 1;
    faceDir[0] /= faceLen;
    faceDir[1] /= faceLen;
    const yaw = Math.atan2(faceDir[0], faceDir[1]);

    const isFace = settings.subject === "face";
    person.visible = isFace;
    products.visible = !isFace;
    const tableZ = 0.9;
    if (isFace) {
      person.position.set(subject.x, subject.faceZ, subject.y);
      person.rotation.set(0, yaw, 0);
      person.scale.setScalar(subject.kind === "child" ? 0.82 : 1);
      if (head) head.material = settings.skin ? skin : plaster;
    } else {
      products.position.set(subject.x, tableZ, subject.y);
      products.rotation.set(0, yaw, 0);
    }
    const target = isFace
      ? new Vector3(subject.x, subject.faceZ - (settings.framing === "bust" ? 0.1 : 0.02), subject.y)
      : new Vector3(subject.x, tableZ + 0.12, subject.y);
    const subjectForLights = Object.assign({}, subject, { faceZ: isFace ? subject.faceZ : tableZ + 0.12 });

    const computed = computeLights(Object.assign({}, description, { subject: subjectForLights }));
    // Les plus fortes portent ombre (limite des cartes graphiques), les autres éclairent sans ombre.
    const ranked = computed.lights.slice().sort(function (a, b) { return b.intensity - a.intensity; });
    const pool = lightPool(ranked.length);
    ranked.forEach(function (source, index) {
      const light = pool[index];
      light.color.set(source.color);
      light.intensity = source.intensity;
      light.angle = Math.min(89, source.angle) * DEG;
      light.penumbra = source.penumbra;
      light.position.set(source.x, source.z, source.y);
      light.target.position.set(source.x + source.aim[0], source.z + source.aim[2], source.y + source.aim[1]);
      light.castShadow = index < MAX_SHADOW_LIGHTS;
      if (light.castShadow) {
        light.shadow.mapSize.set(1024, 1024);
        light.shadow.camera.near = 0.1;
        light.shadow.camera.far = 14;
        light.shadow.bias = -0.0004;
        light.shadow.normalBias = 0.004;
        const distance = Math.hypot(source.x - subject.x, source.y - subject.y, source.z - subjectForLights.faceZ);
        light.shadow.radius = Math.max(1.5, Math.min(26, source.size / Math.max(0.3, distance) * 12));
        light.shadow.blurSamples = 16;
      }
      if (source.visible) {
        // La source elle-même, lumineuse, si elle entre dans le cadre.
        // Face avant seulement : on ne voit la surface lumineuse que si elle est tournée vers l'appareil.
        const glow = new Mesh(new CircleGeometry(Math.max(0.04, Math.min(source.size, 1.4)) / 2, 32), new MeshBasicMaterial({ color: source.color, toneMapped: false }));
        glow.position.set(source.x, source.z, source.y);
        glow.lookAt(source.x + source.aim[0], source.z + source.aim[2], source.y + source.aim[1]);
        extraObjects.push(glow);
        scene.add(glow);
      }
    });

    computed.blockers.forEach(function (block) {
      const material = new MeshStandardMaterial({ color: "#141414", roughness: 1, side: DoubleSide });
      let mesh;
      if (block.box) {
        const w = block.item.width || 0.6;
        const d = block.item.depth || 0.6;
        const h = block.item.height || 0.6;
        mesh = new Mesh(new BoxGeometry(w, h, d), material);
        mesh.position.set(block.item.x, h / 2, block.item.y);
      } else {
        mesh = new Mesh(new PlaneGeometry(block.width, block.height), material);
        mesh.position.set(block.item.x, block.z, block.item.y);
        const facing = direction(block.item.rotation || 0);
        mesh.lookAt(block.item.x + facing[0], block.z, block.item.y + facing[1]);
      }
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      extraObjects.push(mesh);
      scene.add(mesh);
    });

    // Exposition : comme un posemètre posé sur le visage, puis la correction choisie (±2 IL).
    const measured = faceIlluminance(computed.lights, subjectForLights, faceDir);
    const auto = measured > 0.0001 ? TARGET_ILLUMINANCE / measured : 1;
    renderer.toneMappingExposure = Math.min(40, Math.max(0.02, auto)) * Math.pow(2, settings.exposure);
    // Rebonds de la pièce : un peu de lumière partout, proportionnelle à la lumière du plateau.
    ambient.intensity = 0.07 * measured;
    ambient.groundColor.set(description.floorColor || "#808080");

    // Cadrage : depuis la position de l'appareil, focale réglée pour un portrait serré ou un buste.
    camera.position.set(cam.x, cam.z, cam.y);
    camera.lookAt(target);
    const distance = camera.position.distanceTo(target);
    const frame = isFace ? (settings.framing === "bust" ? 0.5 : 0.33) : 0.6;
    camera.fov = 2 * Math.atan(frame / 2 / distance) / DEG;
    camera.updateProjectionMatrix();

    return { lights: computed.lights.length, measured: measured };
  }

  function draw() {
    pending = 0;
    if (!lastScene) return;
    const rect = container.getBoundingClientRect();
    const w = Math.max(10, Math.round(rect.width));
    const h = Math.max(10, Math.round(rect.height));
    if (w !== width || h !== height) {
      width = w;
      height = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
    }
    const info = build(lastScene);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    if (settings.onRender) settings.onRender(info);
  }

  function schedule() {
    if (!pending) pending = requestAnimationFrame(draw);
  }

  ready.then(schedule);

  return {
    update: function (description) {
      lastScene = description;
      schedule();
    },
    set: function (changes) {
      Object.assign(settings, changes);
      schedule();
    },
    get settings() { return Object.assign({}, settings); },
    resize: schedule,
    ready: ready,
    snapshot: function () {
      draw();
      return renderer.domElement.toDataURL("image/jpeg", 0.92);
    },
    dispose: function () {
      if (pending) cancelAnimationFrame(pending);
      clearDynamic();
      disposeLights();
      renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    }
  };
}
