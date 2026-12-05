// Modèle de lumière commun au plan, à la vue 3D et au rendu sur le sujet.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../js/light-field.js"), "utf8"), context);
const LightField = context.window.LiteLightField;

const subject = { x: 4, y: 3.1, faceZ: 1.62 };
const key = { id: 1, variantId: "softbox-octa90", kind: "softbox-octa", emitter: true, x: 3.15, y: 4.45, rotation: 302, power: 100, width: 0.9, depth: 0.9, height: 2.2 };

test("la lumière baisse avec le carré de la distance", () => {
  const field = LightField.createField({ subject: null, items: [Object.assign({}, key, { x: 4, y: 4, rotation: 270 })] });
  const near = field.at(4, 3.5, 1.6, null)[0];
  const far = field.at(4, 3.0, 1.6, null)[0];
  assert.ok(near > far * 2, `${near} / ${far}`);
});

test("un drapeau entre la source et le sujet fait de l'ombre", () => {
  const flag = { id: 2, variantId: "flag-90x120", kind: "flag", emitter: false, x: 3.6, y: 3.8, rotation: 302, width: 0.9, depth: 0.1, height: 2 };
  const open = LightField.createField({ subject, items: [key] }).at(4, 3.1, 1.6, null)[0];
  const flagged = LightField.createField({ subject, items: [key, flag] }).at(4, 3.1, 1.6, null)[0];
  assert.ok(flagged < open * 0.5, `${flagged} / ${open}`);
});

test("un réflecteur renvoie de la lumière vers le sujet", () => {
  const reflector = { id: 3, variantId: "reflector-110", kind: "reflector", emitter: false, x: 5.3, y: 3.6, rotation: 201, width: 1.1, depth: 0.1, height: 1.5 };
  const computed = LightField.computeLights({ subject, items: [key, reflector] });
  const bounce = computed.lights.find((light) => light.bounce);
  assert.ok(bounce && bounce.intensity > 0);
});

test("une gélatine colore la lumière", () => {
  const gel = { id: 4, variantId: "flash-gel-blue", kind: "spot-head", emitter: true, x: 4, y: 4.5, rotation: 270, power: 100, width: 0.3, depth: 0.3, height: 2.1 };
  const e = LightField.createField({ subject, items: [gel] }).at(4, 3.1, 1.6, null);
  assert.ok(e[2] > e[0] * 1.5);
});
