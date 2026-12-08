// Construit la vue « Rendu sur le sujet » : js/light-preview.js (three.js compris, minifié)
// et ses fichiers dans assets/render/ (tête 3D, voir src/light-preview/assets/LICENCE.txt).
// Usage : npm run build:render
import { build } from "esbuild";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = path.join(ROOT, "src/light-preview");
const ASSETS = path.join(ROOT, "assets/render");

// Licence MIT de three.js recopiée en tête du script (la licence exige de garder la mention de copyright).
const threeLicence = (await fs.readFile(path.join(ROOT, "node_modules/three/LICENSE"), "utf8")).trim().replace(/\*\//g, "* /");

await build({
  entryPoints: [path.join(SOURCE, "index.mjs")],
  outfile: path.join(ROOT, "js/light-preview.js"),
  bundle: true,
  format: "esm",
  minify: true,
  target: ["es2020"],
  legalComments: "none",
  banner: {
    js: "// LITE Studio : rendu sur le sujet. Généré par npm run build:render depuis src/light-preview.\n" +
      "/*! Contient three.js (https://threejs.org) :\n\n" + threeLicence + "\n*/"
  }
});

await fs.mkdir(ASSETS, { recursive: true });
const copies = [
  ["head-neutral.glb", "head.glb"],
  ["LICENCE.txt", "LICENCE.txt"],
  ["head-ao.bin", "head-ao.bin"]
];
for (const [from, to] of copies) await fs.copyFile(path.join(SOURCE, "assets", from), path.join(ASSETS, to));
// Tables des lumières rectangulaires (three.js, d'après Heitz et al.) en demi-flottants, chargées à part :
// elles alourdiraient le script de 250 Ko (100 Ko compressés).
const { RectAreaLightTexturesLib } = await import("three/addons/lights/RectAreaLightTexturesLib.js");
RectAreaLightTexturesLib.init();
const halves = [RectAreaLightTexturesLib.LTC_HALF_1.image.data, RectAreaLightTexturesLib.LTC_HALF_2.image.data];
const ltc = new Uint16Array(halves[0].length + halves[1].length);
ltc.set(halves[0], 0);
ltc.set(halves[1], halves[0].length);
await fs.writeFile(path.join(ASSETS, "ltc.bin"), Buffer.from(ltc.buffer));

const size = (await fs.stat(path.join(ROOT, "js/light-preview.js"))).size;
console.log(`js/light-preview.js : ${(size / 1024).toFixed(0)} Ko ; assets/render prêt.`);
