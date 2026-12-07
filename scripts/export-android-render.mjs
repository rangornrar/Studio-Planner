// Copie la vue « Rendu sur le sujet » dans l'appli Android (même code que le site) :
//   npm run build:android-render -- ../LITE-Studio-Android/androidApp/src/main/assets/render
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = process.argv[2];
if (!target) {
  console.error("Indiquer le dossier de destination.");
  process.exit(1);
}
const OUT = path.resolve(target);
await fs.rm(OUT, { recursive: true, force: true });
await fs.mkdir(path.join(OUT, "js"), { recursive: true });
await fs.mkdir(path.join(OUT, "assets/render"), { recursive: true });
await fs.copyFile(path.join(ROOT, "src/light-preview/android.html"), path.join(OUT, "index.html"));
await fs.copyFile(path.join(ROOT, "js/light-field.js"), path.join(OUT, "js/light-field.js"));
await fs.copyFile(path.join(ROOT, "js/light-preview.js"), path.join(OUT, "js/light-preview.js"));
for (const file of await fs.readdir(path.join(ROOT, "assets/render"))) {
  await fs.copyFile(path.join(ROOT, "assets/render", file), path.join(OUT, "assets/render", file));
}
console.log("Rendu copié dans " + OUT);
