// Construit la vue « Rendu sur le sujet » : js/light-preview.js (three.js compris, minifié)
// et ses fichiers dans assets/render/ (tête 3D et textures, voir src/light-preview/assets/LICENCE-tete.txt).
// Usage : npm run build:render
import { build } from "esbuild";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = path.join(ROOT, "src/light-preview");
const ASSETS = path.join(ROOT, "assets/render");

await build({
  entryPoints: [path.join(SOURCE, "index.mjs")],
  outfile: path.join(ROOT, "js/light-preview.js"),
  bundle: true,
  format: "esm",
  minify: true,
  target: ["es2020"],
  legalComments: "none",
  banner: { js: "// LITE Studio : rendu sur le sujet. Généré par npm run build:render depuis src/light-preview (three.js, licence MIT)." }
});

await fs.mkdir(ASSETS, { recursive: true });
const copies = [
  ["LeePerrySmith.glb", "head.glb"],
  ["Map-COL.jpg", "head-color.jpg"],
  ["Infinite-Level_02_Tangent_SmoothUV.jpg", "head-normal.jpg"],
  ["LICENCE-tete.txt", "LICENCE.txt"]
];
for (const [from, to] of copies) await fs.copyFile(path.join(SOURCE, "assets", from), path.join(ASSETS, to));
const size = (await fs.stat(path.join(ROOT, "js/light-preview.js"))).size;
console.log(`js/light-preview.js : ${(size / 1024).toFixed(0)} Ko ; assets/render prêt.`);
