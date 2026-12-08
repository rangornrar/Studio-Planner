// Rendu sur le sujet : le visage (ou des objets) éclairé par les lumières du plan, vu depuis l'appareil.
//
// Chaque élément du plan devient une source réelle : position, hauteur, orientation, puissance, taille
// (qui règle la douceur des ombres), angle du faisceau (snoot, grilles…), couleur (gélatines, tungstène).
// Les réflecteurs renvoient une part de la lumière qu'ils reçoivent, les drapeaux portent ombre,
// les cadres de diffusion adoucissent les sources qui passent au travers.
//
// Pour un rendu proche d'une photo :
// - les grandes sources (boîtes, octas, strips, fenêtre, panneaux) éclairent comme des surfaces à leur taille
//   (lumière rectangulaire) et gardent l'ombre portée du spot placé au même endroit ;
// - la peau, la bouteille et les objets reflètent la forme des sources (environnement construit depuis le plan) ;
// - la pièce renvoie de la lumière : sol, fond et murs éclairés, à leur couleur, débouchent un peu les ombres ;
// - les creux du visage (narines, coins des yeux, oreilles) reçoivent moins de cette lumière renvoyée
//   (occlusion précalculée hors ligne, scripts/bake-head-ao.mjs) ;
// - la peau laisse passer un peu de lumière à la limite de l'ombre, plus chaude ;
// - halo autour des sources visibles, fond papier courbe.
// Rendu des couleurs : « Neutral » (Khronos PBR Neutral), qui garde la teinte et la saturation des gélatines ;
// AgX, essayé, délave trop les couleurs franches (teal et orange, néons).
//
// Construit avec esbuild (npm run build:render) vers js/light-preview.js, chargé à la demande.
import {
  AdditiveBlending,
  NeutralToneMapping,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  ClampToEdgeWrapping,
  DataTexture,
  CircleGeometry,
  Color,
  DoubleSide,
  FrontSide,
  HalfFloatType,
  Group,
  LatheGeometry,
  LinearFilter,
  LightProbe,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NearestFilter,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  RectAreaLight,
  RGBAFormat,
  Scene,
  ShaderChunk,
  SphereGeometry,
  SphericalHarmonics3,
  SpotLight,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  UniformsLib,
  UVMapping,
  Vector2,
  Vector3,
  VSMShadowMap,
  WebGLRenderer
} from "three";
import { parseGlb } from "./glb.mjs";

const ASSETS = new URL("../assets/render/", import.meta.url);
// Modèle de lumière partagé avec le plan et la vue 3D (js/light-field.js, chargé par la page).
const LightField = window.LiteLightField;
const computeLights = LightField.computeLights;
const faceIlluminance = LightField.faceIlluminance;
const beamFactor = LightField.beamFactor;
const linearRgb = LightField.linearRgb;

const DEG = Math.PI / 180;
// Couleur du fond ou du sol : texte « #rrggbb » ou objet { color } (nuancier du site).
function hexOf(value, fallback) {
  if (typeof value === "string") return value;
  if (value && typeof value.color === "string") return value.color;
  return fallback;
}
function direction(rotation) {
  return [Math.cos(rotation * DEG), Math.sin(rotation * DEG)];
}
const MAX_SHADOW_LIGHTS = 6;
const MAX_AREA_LIGHTS = 4;
// Éclairement visé sur le visage quand l'exposition est automatique (unités three.js, rendu linéaire).
const TARGET_ILLUMINANCE = Math.PI; // lecture incidente : un gris 18 % rendu en gris moyen
const ROOM_HEIGHT = 3.2;
// Teintes de peau (albédo, sRGB), de très claire à très foncée : pour juger un éclairage sur chaque carnation.
// Même brillance et même transmission pour toutes ; l'exposition reste celle du posemètre (incidente),
// comme en séance : une peau foncée rend donc plus sombre à réglage égal.
export const SKIN_TONES = {
  tone1: "#f3d5c3",
  tone2: "#e6b99d",
  tone3: "#cf9a77",
  tone4: "#b07650",
  tone5: "#7d5034",
  tone6: "#4f3122"
};
// Comparaison : trois têtes côte à côte, même lumière, même exposition.
const COMPARE_TONES = ["tone2", "tone4", "tone6"];
const COMPARE_SPACING = 0.24;
// Ancien réglage (vrai/faux) → teinte.
function toneOf(value) {
  if (value === true) return "tone3";
  if (typeof value === "string" && SKIN_TONES[value]) return value;
  return "plaster";
}
const CYCLO_RADIUS = 0.6;

// ---------------------------------------------------------------------------
// Shaders : la lumière de l'environnement ne sert qu'aux reflets (la lumière diffuse renvoyée par la pièce
// vient d'une sonde calculée à part, sans les sources, qui éclairent déjà directement).
// ---------------------------------------------------------------------------

let shadersPatched = false;
function patchShaders() {
  if (shadersPatched) return;
  shadersPatched = true;
  ShaderChunk.lights_fragment_maps = ShaderChunk.lights_fragment_maps.replace(
    "iblIrradiance += getIBLIrradiance( geometryNormal );",
    "// Reflets seulement : voir src/light-preview/index.mjs"
  );
  // Les surfaces lumineuses (lumière rectangulaire) n'ont pas d'ombre dans three.js : chacune reprend l'ombre
  // du spot placé au même endroit (même rang dans la liste des spots et des surfaces).
  let begin = ShaderChunk.lights_fragment_begin;
  const shadowLine = "directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;";
  const steps = [
    ["IncidentLight directLight;", "IncidentLight directLight;\n#if NUM_SPOT_LIGHTS > 0\nfloat liteSpotShadow[ NUM_SPOT_LIGHTS ];\n#endif"],
    ["spotLight = spotLights[ i ];", "spotLight = spotLights[ i ];\n\t\tliteSpotShadow[ i ] = 1.0;"],
    [shadowLine, "liteSpotShadow[ i ] = ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;\n\t\tdirectLight.color *= liteSpotShadow[ i ];"],
    // Lumière renvoyée par la pièce, mesurée au sujet : le fond et le sol, plus loin, en reçoivent moins.
    ["irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );", "#ifndef LITE_BOUNCE\n\t#define LITE_BOUNCE 1.0\n\t#endif\n\tirradiance += getLightProbeIrradiance( lightProbe, geometryNormal ) * LITE_BOUNCE;"],
    ["rectAreaLight = rectAreaLights[ i ];", "rectAreaLight = rectAreaLights[ i ];\n\t\t#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHTS )\n\t\trectAreaLight.color *= liteSpotShadow[ i ];\n\t\t#endif"]
  ];
  steps.forEach(function (step) {
    if (begin.indexOf(step[0]) < 0) throw new Error("three.js : extrait de shader introuvable (" + step[0].slice(0, 40) + ")");
    begin = begin.replace(step[0], step[1]);
  });
  ShaderChunk.lights_fragment_begin = begin;
  // Une boîte n'éclaire que devant elle (les lumières rectangulaires de three.js éclairent des deux côtés).
  const rectStart = "vec3 lightPos = rectAreaLight.position;";
  if (ShaderChunk.lights_physical_pars_fragment.indexOf(rectStart) < 0) throw new Error("three.js : lumière rectangulaire introuvable");
  ShaderChunk.lights_physical_pars_fragment = ShaderChunk.lights_physical_pars_fragment.replace(rectStart,
    rectStart + "\n\t\tif ( dot( geometryPosition - rectAreaLight.position, cross( rectAreaLight.halfWidth, rectAreaLight.halfHeight ) ) > 0.0 ) return;");
}

// Tables des lumières rectangulaires (assets/render/ltc.bin, produit par npm run build:render).
let ltcReady = null;
function loadAreaLightTables() {
  if (ltcReady) return ltcReady;
  ltcReady = fetch(new URL("ltc.bin", ASSETS).href).then(function (response) {
    if (!response.ok) throw new Error("ltc.bin introuvable");
    return response.arrayBuffer();
  }).then(function (buffer) {
    const all = new Uint16Array(buffer);
    const half = all.length / 2;
    function table(data) {
      const texture = new DataTexture(data, 64, 64, RGBAFormat, HalfFloatType, UVMapping, ClampToEdgeWrapping, ClampToEdgeWrapping, LinearFilter, NearestFilter, 1);
      texture.needsUpdate = true;
      return texture;
    }
    const first = table(all.slice(0, half));
    const second = table(all.slice(half));
    // Les demi-flottants se filtrent partout : mêmes tables pour les deux cas prévus par three.js.
    UniformsLib.LTC_FLOAT_1 = first;
    UniformsLib.LTC_FLOAT_2 = second;
    UniformsLib.LTC_HALF_1 = first;
    UniformsLib.LTC_HALF_2 = second;
    return true;
  }).catch(function () { return false; });
  return ltcReady;
}

// Occlusion de la tête (une valeur par sommet) et transmission de la peau.
function patchSubjectMaterial(material, skin) {
  material.onBeforeCompile = function (shader) {
    shader.vertexShader = "attribute float ao;\nvarying float vAo;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n\tvAo = ao;"
    );
    let fragment = "varying float vAo;\n" + shader.fragmentShader.replace(
      "#include <aomap_fragment>",
      [
        "#include <aomap_fragment>",
        "\treflectedLight.indirectDiffuse *= vAo;",
        "\treflectedLight.indirectSpecular *= computeSpecularOcclusion( saturate( dot( geometryNormal, geometryViewDir ) ), vAo, material.roughness );",
        // Les grandes sources n'ont pas d'ombre portée : on assombrit un peu les creux pour elles aussi.
        "\treflectedLight.directDiffuse *= mix( 1.0, vAo, 0.45 );",
        "\treflectedLight.directSpecular *= mix( 1.0, vAo, 0.6 );"
      ].join("\n")
    );
    if (skin) {
      // Lumière « enroulée » par canal : la peau rougit et s'adoucit à la limite de l'ombre.
      const chunk = ShaderChunk.lights_physical_pars_fragment.replace(
        "reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );",
        [
          "vec3 skinWrap = vec3( 0.2, 0.08, 0.05 );",
          "\tvec3 skinIrradiance = saturate( ( dot( geometryNormal, directLight.direction ) + skinWrap ) / ( 1.0 + skinWrap ) ) * directLight.color;",
          "\tskinIrradiance = mix( irradiance, skinIrradiance, 0.8 );",
          "\treflectedLight.directDiffuse += skinIrradiance * diffuseBRDF * ( 1.0 - F );"
        ].join("\n")
      );
      fragment = fragment.replace("#include <lights_physical_pars_fragment>", chunk);
    }
    shader.fragmentShader = fragment;
  };
  material.customProgramCacheKey = function () { return skin ? "lite-skin" : "lite-subject"; };
}

// ---------------------------------------------------------------------------
// Géométrie du sujet
// ---------------------------------------------------------------------------

let headAssets = null;

function loadHeadAssets() {
  if (headAssets) return headAssets;
  function bytes(name) {
    return fetch(new URL(name, ASSETS).href).then(function (response) {
      if (!response.ok) throw new Error(name + " introuvable");
      return response.arrayBuffer();
    });
  }
  // Tête neutre en mètres, origine entre les yeux (MakeHuman, domaine public : voir assets/render/LICENCE.txt).
  headAssets = Promise.all([
    bytes("head.glb").then(parseGlb),
    bytes("head-ao.bin").catch(function () { return null; })
  ]).then(function (parts) {
    const geometry = parts[0];
    geometry.computeBoundingSphere();
    const count = geometry.attributes.position.count;
    const ao = parts[1] && parts[1].byteLength === count ? new Uint8Array(parts[1]) : new Uint8Array(count).fill(255);
    geometry.setAttribute("ao", new BufferAttribute(ao, 1, true));
    return { geometry: geometry };
  });
  return headAssets;
}

function withAo(geometry, value) {
  geometry.setAttribute("ao", new BufferAttribute(new Uint8Array(geometry.attributes.position.count).fill(value), 1, true));
  return geometry;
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
  const bottle = new Mesh(new LatheGeometry(profile, 64), new MeshPhysicalMaterial({ color: "#2c4a32", roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }));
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

// Fond papier : mur, arrondi (cyclo) puis papier posé au sol jusqu'au sujet.
function cycloGeometry(width, sweep) {
  const profile = [[0, ROOM_HEIGHT + 0.2]];
  const steps = 14;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps * Math.PI / 2;
    profile.push([CYCLO_RADIUS * (1 - Math.cos(t)), CYCLO_RADIUS * (1 - Math.sin(t))]);
  }
  profile.push([Math.max(CYCLO_RADIUS + 0.2, sweep), 0]);
  const positions = [];
  const normals = [];
  const index = [];
  profile.forEach(function (point, i) {
    // Normale du profil (vers la pièce) : perpendiculaire au segment, moyenne des deux voisins.
    const prev = profile[Math.max(0, i - 1)];
    const next = profile[Math.min(profile.length - 1, i + 1)];
    const dy = next[0] - prev[0];
    const dz = next[1] - prev[1];
    const length = Math.hypot(dy, dz) || 1;
    const ny = -dz / length;
    const nz = dy / length;
    [-1, width + 1].forEach(function (x) {
      positions.push(x, point[1], point[0]);
      normals.push(0, nz, ny);
    });
    if (i > 0) {
      const a = (i - 1) * 2;
      // Faces tournées vers la pièce (sinon three.js retourne la normale du côté visible).
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  return geometry;
}

// Halo doux autour d'une source visible (diffusion dans l'objectif).
let haloTexture = null;
function getHaloTexture() {
  if (haloTexture) return haloTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255,255,255,0.85)");
  gradient.addColorStop(0.18, "rgba(255,255,255,0.32)");
  gradient.addColorStop(0.45, "rgba(255,255,255,0.08)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  haloTexture = new CanvasTexture(canvas);
  haloTexture.colorSpace = SRGBColorSpace;
  return haloTexture;
}

// ---------------------------------------------------------------------------
// Lumière renvoyée par la pièce
// ---------------------------------------------------------------------------

// Éclairement reçu en un point d'une surface (normale n), sans ombres : sert à la luminance du sol, du fond, des murs.
function surfaceIlluminance(lights, px, py, pz, nx, ny, nz) {
  const out = [0, 0, 0];
  lights.forEach(function (light) {
    const dx = light.x - px;
    const dy = light.y - py;
    const dz = light.z - pz;
    const d2 = Math.max(0.15, dx * dx + dy * dy + dz * dz);
    const d = Math.sqrt(d2);
    const cos = (dx * nx + dy * ny + dz * nz) / d;
    if (cos <= 0) return;
    const e = light.intensity * beamFactor(light, px, py, pz) * cos / d2;
    const c = linearRgb(light.color);
    out[0] += e * c[0];
    out[1] += e * c[1];
    out[2] += e * c[2];
  });
  return out;
}

// La pièce vue depuis le sujet : quelle surface dans chaque direction, et sa luminance (albédo × éclairement / π).
const WALL_NORMALS = { floor: [0, 0, 1], ceiling: [0, 0, -1], backdrop: [0, 1, 0], front: [0, -1, 0], left: [1, 0, 0], right: [-1, 0, 0] };
function roomRadiance(context, dir) {
  const s = context.origin;
  const studio = context.studio;
  let best = Infinity;
  let surface = "floor";
  function test(t, kind) {
    if (t > 1e-4 && t < best) { best = t; surface = kind; }
  }
  // Repère du plan : x largeur, y profondeur (fond en y = 0), z hauteur.
  if (dir[2] < 0) test(-s[2] / dir[2], "floor");
  if (dir[2] > 0) test((ROOM_HEIGHT - s[2]) / dir[2], "ceiling");
  if (dir[1] < 0) test(-s[1] / dir[1], "backdrop");
  if (dir[1] > 0) test((studio.depth - s[1]) / dir[1], "front");
  if (dir[0] < 0) test(-s[0] / dir[0], "left");
  if (dir[0] > 0) test((studio.width - s[0]) / dir[0], "right");
  if (!isFinite(best)) best = 1;
  const p = [s[0] + dir[0] * best, s[1] + dir[1] * best, s[2] + dir[2] * best];
  const albedo = surface === "floor" ? context.floor : surface === "backdrop" ? context.backdrop : context.wall;
  const n = WALL_NORMALS[surface];
  const e = surfaceIlluminance(context.lights, p[0], p[1], p[2], n[0], n[1], n[2]);
  return [albedo[0] * e[0] / Math.PI, albedo[1] * e[1] / Math.PI, albedo[2] * e[2] / Math.PI];
}

// Sonde de lumière (harmoniques sphériques) : la lumière diffuse renvoyée par la pièce, par direction.
const BOUNCE_DIRECTIONS = (function () {
  const list = [];
  const count = 192;
  for (let i = 0; i < count; i += 1) {
    const z = 1 - 2 * (i + 0.5) / count;
    const r = Math.sqrt(1 - z * z);
    const phi = i * 2.399963229728653;
    list.push([r * Math.cos(phi), r * Math.sin(phi), z]);
  }
  return list;
}());

function bounceProbe(context, sh) {
  const basis = new Array(9);
  const normal = new Vector3();
  const total = new SphericalHarmonics3();
  const color = new Vector3();
  BOUNCE_DIRECTIONS.forEach(function (dir) {
    const radiance = roomRadiance(context, dir);
    // Directions three.js : x = x du plan, y = hauteur, z = profondeur.
    normal.set(dir[0], dir[2], dir[1]);
    SphericalHarmonics3.getBasisAt(normal, basis);
    for (let i = 0; i < 9; i += 1) {
      color.set(radiance[0], radiance[1], radiance[2]).multiplyScalar(basis[i]);
      total.coefficients[i].add(color);
    }
  });
  total.scale(4 * Math.PI / BOUNCE_DIRECTIONS.length);
  sh.copy(total);
}

// ---------------------------------------------------------------------------
// Vue
// ---------------------------------------------------------------------------

export function createLightPreview(container, options) {
  const settings = Object.assign({ subject: "face", skin: "plaster", compare: false, exposure: 0, framing: "portrait" }, options || {});
  patchShaders();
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
  const pmrem = new PMREMGenerator(renderer);
  // Téléphones : environnement plus petit (reflets un peu moins nets, calcul plus rapide).
  const small = Math.min(window.innerWidth || 1024, window.innerHeight || 768) < 600;

  const scene = new Scene();
  scene.background = new Color("#111");
  const camera = new PerspectiveCamera(20, 4 / 3, 0.05, 40);
  const probe = new LightProbe();
  scene.add(probe);

  const stage = new Group();
  scene.add(stage);
  const paper = new MeshStandardMaterial({ color: "#888", roughness: 0.95, side: DoubleSide });
  paper.defines.LITE_BOUNCE = "0.35";
  let cyclo = null;
  let cycloKey = "";
  const floor = new Mesh(new PlaneGeometry(1, 1), new MeshStandardMaterial({ color: "#777", roughness: 0.95 }));
  floor.material.defines.LITE_BOUNCE = "0.35";
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.003;
  floor.receiveShadow = true;
  stage.add(floor);

  // Peau : teinte unie (pas de photo de visage), lumière transmise à la limite de l'ombre, léger velouté.
  const skins = {};
  function skinMaterial(tone) {
    if (!skins[tone]) {
      const material = new MeshPhysicalMaterial({
        color: SKIN_TONES[tone], roughness: 0.5, metalness: 0, specularIntensity: 0.55,
        sheen: 0.35, sheenRoughness: 0.5, sheenColor: new Color("#f3c9b4")
      });
      patchSubjectMaterial(material, true);
      if (envTarget) material.envMap = envTarget.texture;
      skins[tone] = material;
    }
    return skins[tone];
  }
  const plaster = new MeshStandardMaterial({ color: "#d8d4ce", roughness: 0.9, metalness: 0 });
  patchSubjectMaterial(plaster, false);
  function headMaterial(tone) {
    return tone === "plaster" ? plaster : skinMaterial(tone);
  }
  const person = new Group();
  const headHolder = new Group();
  person.add(headHolder);
  const products = productSet();
  let head = null;
  // Sans les tables (fichier absent), les grandes sources restent de simples spots.
  let areaLights = false;
  const tables = loadAreaLightTables().then(function (ok) { areaLights = ok; });
  // Une tête, ou trois pour la comparaison des teintes (même géométrie).
  let heads = [];
  const headReady = loadHeadAssets().then(function (assets) {
    heads = [0, 1, 2].map(function () {
      const mesh = new Mesh(assets.geometry, plaster);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      headHolder.add(mesh);
      return mesh;
    });
    head = heads[0];
  }).catch(function () {
    // Sans le scan, une tête simple garde la vue utilisable.
    head = new Mesh(withAo(new SphereGeometry(0.1, 48, 32), 255), plaster);
    head.scale.set(0.8, 1.15, 0.95);
    head.castShadow = true;
    head.receiveShadow = true;
    headHolder.add(head);
    heads = [head];
  });
  const ready = Promise.all([headReady, tables]);
  scene.add(person);
  scene.add(products);

  const spots = [];
  const areas = [];
  let extraObjects = [];
  let lastScene = null;
  let pending = 0;
  let width = 0;
  let height = 0;
  let envTarget = null;
  let envKey = "";

  // Les sources sont réutilisées d'un rendu à l'autre (déplacer une lumière ne recrée ni ombres ni shaders).
  function pool(list, count, create) {
    while (list.length < count) {
      const light = create();
      scene.add(light);
      if (light.target) scene.add(light.target);
      list.push(light);
    }
    while (list.length > count) {
      const light = list.pop();
      scene.remove(light);
      if (light.target) scene.remove(light.target);
      light.dispose();
    }
    return list;
  }
  function createSpot() {
    const light = new SpotLight();
    light.decay = 2;
    light.distance = 0;
    return light;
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

  // Part de la lumière d'une source confiée à la surface lumineuse (le reste reste au spot).
  // La surface reprend l'ombre du spot : elle peut porter l'essentiel de la lumière des grandes sources.
  function areaShare(source) {
    return Math.max(0, Math.min(0.85, (source.size - 0.2) / 0.8));
  }

  function shapeOf(source) {
    const shape = source.shape || [source.size, source.size, true];
    // Une source ronde devient un carré de même surface.
    const k = shape[2] ? Math.sqrt(Math.PI) / 2 : 1;
    return [Math.max(0.03, shape[0] * k), Math.max(0.03, shape[1] * k), shape[2]];
  }

  function reflective() {
    const list = [plaster].concat(Object.keys(skins).map(function (tone) { return skins[tone]; }));
    products.traverse(function (child) { if (child.material) list.push(child.material); });
    return list;
  }

  // Environnement pour les reflets : la pièce à sa luminance, les sources à leur forme, les drapeaux en noir.
  function buildEnvironment(computed, context, origin) {
    const key = JSON.stringify([computed.lights.map(function (l) {
      return [l.x, l.y, l.z, l.aim, l.intensity, l.color, l.shape];
    }), context.floor, context.backdrop, origin]);
    if (key === envKey && envTarget) return;
    envKey = key;
    const env = new Scene();
    env.background = new Color(0, 0, 0);
    const materials = [];
    function surface(geometry, radiance, place, oneSided) {
      // Une source ne brille que de face : vue de dos, c'est un objet sombre.
      const material = new MeshBasicMaterial({ color: new Color(radiance[0], radiance[1], radiance[2]), side: oneSided ? FrontSide : DoubleSide, toneMapped: false });
      const mesh = new Mesh(geometry, material);
      place(mesh);
      env.add(mesh);
      materials.push(material);
    }
    const studio = context.studio;
    // Chaque paroi à la luminance de son centre (vue depuis le sujet, les détails comptent peu dans un reflet).
    const walls = [
      [[studio.width / 2, studio.depth / 2, 0], [studio.width, studio.depth], function (m) { m.rotation.x = -Math.PI / 2; m.position.set(studio.width / 2, 0, studio.depth / 2); }],
      [[studio.width / 2, studio.depth / 2, ROOM_HEIGHT], [studio.width, studio.depth], function (m) { m.rotation.x = Math.PI / 2; m.position.set(studio.width / 2, ROOM_HEIGHT, studio.depth / 2); }],
      [[origin[0], 0, 1.2], [studio.width, ROOM_HEIGHT], function (m) { m.position.set(studio.width / 2, ROOM_HEIGHT / 2, 0); }],
      [[origin[0], studio.depth, 1.4], [studio.width, ROOM_HEIGHT], function (m) { m.position.set(studio.width / 2, ROOM_HEIGHT / 2, studio.depth); }],
      [[0, origin[1], 1.4], [studio.depth, ROOM_HEIGHT], function (m) { m.rotation.y = Math.PI / 2; m.position.set(0, ROOM_HEIGHT / 2, studio.depth / 2); }],
      [[studio.width, origin[1], 1.4], [studio.depth, ROOM_HEIGHT], function (m) { m.rotation.y = -Math.PI / 2; m.position.set(studio.width, ROOM_HEIGHT / 2, studio.depth / 2); }]
    ];
    walls.forEach(function (wall) {
      const p = wall[0];
      const d = [p[0] - origin[0], p[1] - origin[1], p[2] - origin[2]];
      const length = Math.hypot(d[0], d[1], d[2]) || 1;
      const radiance = roomRadiance(context, [d[0] / length, d[1] / length, d[2] / length]);
      surface(new PlaneGeometry(wall[1][0], wall[1][1]), radiance, wall[2]);
    });
    computed.lights.forEach(function (light) {
      const shape = shapeOf(light);
      const area = Math.max(0.0025, shape[0] * shape[1]);
      // Luminance d'une surface qui donne la même lumière que la source : intensité / surface.
      const c = linearRgb(light.color);
      const l = Math.min(4000, light.intensity / area);
      const geometry = shape[2] ? new CircleGeometry(light.size / 2, 32) : new PlaneGeometry(shape[0], shape[1]);
      surface(geometry, [c[0] * l, c[1] * l, c[2] * l], function (mesh) {
        mesh.position.set(light.x, light.z, light.y);
        mesh.lookAt(light.x + light.aim[0], light.z + light.aim[2], light.y + light.aim[1]);
      }, true);
    });
    computed.blockers.forEach(function (block) {
      surface(new PlaneGeometry(block.width, block.height), [0, 0, 0], function (mesh) {
        mesh.position.set(block.item.x, block.z, block.item.y);
        const facing = direction(block.item.rotation || 0);
        mesh.lookAt(block.item.x + facing[0], block.z, block.item.y + facing[1]);
      });
    });
    const next = pmrem.fromScene(env, 0.02, 0.05, 40, { size: small ? 128 : 256, position: new Vector3(origin[0], origin[2], origin[1]) });
    env.traverse(function (child) { if (child.geometry) child.geometry.dispose(); });
    materials.forEach(function (material) { material.dispose(); });
    if (envTarget) envTarget.dispose();
    envTarget = next;
    // Reflets sur le sujet seulement : le papier et le sol, mats et loin du sujet, n'en ont pas.
    reflective().forEach(function (material) {
      if (material.envMap !== envTarget.texture) {
        material.envMap = envTarget.texture;
        material.needsUpdate = true;
      }
    });
  }

  function build(description) {
    clearDynamic();
    const studio = description.studio;
    const subject = description.subject;

    const isFace = settings.subject === "face";
    person.visible = isFace;
    products.visible = !isFace;
    const tableZ = 0.9;
    const subjectForLights = Object.assign({}, subject, { faceZ: isFace ? subject.faceZ : tableZ + 0.12 });

    // Fond papier courbe, posé au sol jusque sous le sujet.
    const sweep = Math.max(CYCLO_RADIUS + 0.3, Math.min(studio.depth - 0.5, subject.y + 0.9));
    const key = [studio.width, sweep].join(",");
    if (key !== cycloKey) {
      if (cyclo) { stage.remove(cyclo); cyclo.geometry.dispose(); }
      cyclo = new Mesh(cycloGeometry(studio.width, sweep), paper);
      cyclo.receiveShadow = true;
      stage.add(cyclo);
      cycloKey = key;
    }
    paper.color.set(hexOf(description.backdropColor, "#888"));
    floor.scale.set(studio.width + 2, studio.depth + 2, 1);
    floor.position.set(studio.width / 2, -0.003, studio.depth / 2);
    floor.material.color.set(hexOf(description.floorColor, "#777"));

    const cam = description.camera || { x: subject.x, y: subject.y + 2.2, z: subject.faceZ };
    const faceDir = [cam.x - subject.x, cam.y - subject.y];
    const faceLen = Math.hypot(faceDir[0], faceDir[1]) || 1;
    faceDir[0] /= faceLen;
    faceDir[1] /= faceLen;
    const yaw = Math.atan2(faceDir[0], faceDir[1]);

    if (isFace) {
      person.position.set(subject.x, subject.faceZ, subject.y);
      person.rotation.set(0, yaw, 0);
      person.scale.setScalar(subject.kind === "child" ? 0.82 : 1);
      const compare = Boolean(settings.compare) && heads.length === 3;
      heads.forEach(function (mesh, i) {
        if (compare) {
          mesh.visible = true;
          mesh.position.set((i - 1) * COMPARE_SPACING, 0, 0);
          mesh.material = headMaterial(COMPARE_TONES[i]);
        } else {
          mesh.visible = i === 0;
          mesh.position.set(0, 0, 0);
          mesh.material = headMaterial(toneOf(settings.skin));
        }
      });
    } else {
      products.position.set(subject.x, tableZ, subject.y);
      products.rotation.set(0, yaw, 0);
    }
    const target = isFace
      ? new Vector3(subject.x, subject.faceZ - (settings.framing === "bust" ? 0.1 : 0.02), subject.y)
      : new Vector3(subject.x, tableZ + 0.12, subject.y);

    const computed = computeLights(Object.assign({}, description, { subject: subjectForLights }));
    // Les plus fortes portent ombre (limite des cartes graphiques), les autres éclairent sans ombre.
    const byIntensity = computed.lights.slice().sort(function (a, b) { return b.intensity - a.intensity; });
    const extended = areaLights ? byIntensity.filter(function (source) { return areaShare(source) > 0; }).slice(0, MAX_AREA_LIGHTS) : [];
    // Les sources étendues en tête : la surface n° i reprend l'ombre du spot n° i.
    const ranked = extended.concat(byIntensity.filter(function (source) { return extended.indexOf(source) < 0; }));
    pool(spots, ranked.length, createSpot);
    pool(areas, extended.length, function () { return new RectAreaLight(); });
    ranked.forEach(function (source, index) {
      const light = spots[index];
      const areaIndex = extended.indexOf(source);
      const share = areaIndex >= 0 ? areaShare(source) : 0;
      light.color.set(source.color);
      light.intensity = source.intensity * (1 - share);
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
      if (areaIndex >= 0) {
        // La surface lumineuse à sa taille : grand reflet doux qui épouse la forme de la boîte.
        const area = areas[areaIndex];
        const shape = shapeOf(source);
        area.width = shape[0];
        area.height = shape[1];
        area.color.set(source.color);
        area.intensity = source.intensity * share / (shape[0] * shape[1]);
        area.position.set(source.x, source.z, source.y);
        area.lookAt(source.x + source.aim[0], source.z + source.aim[2], source.y + source.aim[1]);
      }
      if (source.visible) {
        // La source elle-même, lumineuse, si elle entre dans le cadre (face avant seulement), avec un halo.
        const shape = shapeOf(source);
        const geometry = shape[2] || source.size < 0.25
          ? new CircleGeometry(Math.max(0.04, Math.min(source.size, 1.4)) / 2, 32)
          : new PlaneGeometry(shape[0], shape[1]);
        const glow = new Mesh(geometry, new MeshBasicMaterial({ color: source.color, toneMapped: false }));
        glow.position.set(source.x, source.z, source.y);
        glow.lookAt(source.x + source.aim[0], source.z + source.aim[2], source.y + source.aim[1]);
        extraObjects.push(glow);
        scene.add(glow);
        const halo = new Sprite(new SpriteMaterial({
          map: getHaloTexture(), color: source.color, blending: AdditiveBlending,
          depthWrite: false, transparent: true, opacity: 0.3, toneMapped: false
        }));
        const reach = Math.max(0.15, Math.min(1.6, Math.max(shape[0], shape[1]) * 1.35));
        halo.scale.set(reach, reach, 1);
        // Juste devant la surface, pour ne pas être caché par elle.
        halo.position.set(source.x + source.aim[0] * 0.02, source.z + source.aim[2] * 0.02, source.y + source.aim[1] * 0.02);
        halo.renderOrder = 2;
        extraObjects.push(halo);
        scene.add(halo);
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

    // Lumière renvoyée par la pièce (sol, fond, murs à leur couleur) et reflets des sources.
    const origin = [subject.x, subject.y, subjectForLights.faceZ];
    const context = {
      lights: computed.lights, studio: studio, origin: origin,
      floor: linearRgb(hexOf(description.floorColor, "#777")),
      backdrop: linearRgb(hexOf(description.backdropColor, "#888")),
      // Murs d'un studio : gris foncé.
      wall: [0.16, 0.16, 0.16]
    };
    bounceProbe(context, probe.sh);
    buildEnvironment(computed, context, origin);

    // Exposition : comme un posemètre posé sur le visage, puis la correction choisie (±2 IL).
    const measured = faceIlluminance(computed.lights, subjectForLights, faceDir);
    const auto = measured > 0.0001 ? TARGET_ILLUMINANCE / measured : 1;
    renderer.toneMappingExposure = Math.min(40, Math.max(0.02, auto)) * Math.pow(2, settings.exposure);

    // Cadrage : depuis la position de l'appareil, focale réglée pour un portrait serré ou un buste.
    camera.position.set(cam.x, cam.z, cam.y);
    camera.lookAt(target);
    const distance = camera.position.distanceTo(target);
    let frame = isFace ? (settings.framing === "bust" ? 0.5 : 0.33) : 0.6;
    // Comparaison : les trois têtes tiennent en largeur.
    if (isFace && settings.compare) frame = Math.max(frame, (COMPARE_SPACING * 2 + 0.3) / Math.max(0.5, camera.aspect));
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
      pool(spots, 0);
      pool(areas, 0);
      if (envTarget) envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    }
  };
}
