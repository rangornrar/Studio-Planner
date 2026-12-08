// Liens partagés (?preset=…&lang=…) : la table des anciens identifiants doit exister avant la lecture de l'adresse,
// sinon l'erreur est avalée et le lien ouvre un plateau vide en anglais (bug de décembre 2026).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("les alias de presets sont définis avant la lecture de l'adresse", () => {
  const source = fs.readFileSync(path.join(__dirname, "../js/simple-studio.js"), "utf8");
  const aliases = source.indexOf("const PRESET_ALIASES = {");
  const launch = source.indexOf("const launchOptions = getLaunchOptions();");
  assert.ok(aliases > 0 && launch > 0);
  assert.ok(aliases < launch, "PRESET_ALIASES doit précéder getLaunchOptions()");
});
