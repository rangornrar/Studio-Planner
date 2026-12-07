(function () {
  "use strict";
  // Modèle de lumière commun au plan, à la vue 3D et au rendu sur le sujet : chaque élément du plan
  // devient une source (position, hauteur, visée, puissance, taille, faisceau, couleur), les réflecteurs
  // renvoient, les drapeaux bloquent, les cadres de diffusion adoucissent.
  const DEG = Math.PI / 180;

  function linearRgb(hex) {
    const value = parseInt(String(hex).replace("#", ""), 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255].map(function (c) {
      const v = c / 255;
      return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
  }

  function hexFromLinear(rgb) {
    return "#" + rgb.map(function (v) {
      const c = Math.max(0, Math.min(1, v));
      const s = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
      return Math.round(s * 255).toString(16).padStart(2, "0");
    }).join("");
  }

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

  // Forme de la surface lumineuse (m) : largeur, hauteur, ronde ou non. Sert aux reflets et aux sources étendues du rendu.
  function shapeOf(source, size) {
    const id = source.variantId;
    const kind = source.kind;
    if (id === "led-panel-1x1") return [0.3, 0.3, false];
    if (id === "led-panel-1x2") return [0.3, 0.6, false];
    if (id === "led-panel-kino4x120") return [0.5, 1.2, false];
    if (id === "obj-window") return [1, 1.3, false];
    const dims = /(\d+)x(\d+)$/.exec(id);
    if (dims && (kind === "softbox-rect" || kind === "striplight" || kind === "led-panel")) {
      const a = Number(dims[1]) / 100;
      const b = Number(dims[2]) / 100;
      return [Math.min(a, b), Math.max(a, b), false];
    }
    if (kind === "tube") {
      const length = /tube-(\d+)/.exec(id);
      return [0.035, length ? Number(length[1]) / 100 : 0.6, false];
    }
    if (/^(softbox-octa|softbox-parabolic|umbrella|lantern|beauty-dish|ringlight|speedlight|spot-head|spot-projector)$/.test(kind || "")) return [size, size, true];
    return [size, size, false];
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
    if (source.variantId === "reflector-80") return [0.8, 0.8];
    if (source.variantId === "reflector-110") return [1.1, 1.1];
    if (source.variantId === "reflector-panel") return [1.2, 1.8];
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
  function computeLights(scene) {
    const subject = scene.subject;
    const lights = [];
    const diffusers = [];
    const blockers = [];
    const bounces = [];

    scene.items.forEach(function (item) {
      const id = item.variantId;
      if (item.emitter) {
        const size = sourceSizeOf(item);
        let z = emitterHeight(item, size);
      // Comme sur un vrai plateau, une source qui éclaire le sujet est montée au-dessus des yeux
      // (environ 20° au-dessus de l'horizontale), sauf les sources posées (fenêtre, lampe, tubes, ring, fond).
      const fixedHeight = id === "flash-background" || id === "obj-window" || id === "obj-lamp" || item.kind === "tube" || item.kind === "ringlight";
      if (!fixedHeight && !subject.virtual) {
        const horizontal = Math.hypot(subject.x - item.x, subject.y - item.y);
        z = Math.min(2.45, Math.max(z, subject.faceZ + 0.36 * horizontal));
      }
        const dir = direction(item.rotation || 0);
        // Visée : dans la direction du plan, vers la hauteur du visage à la distance du sujet.
        let along = Math.max(0.6, (subject.x - item.x) * dir[0] + (subject.y - item.y) * dir[1]);
      let aimZ = subject.faceZ;
      // Source tournée vers un panneau de rebond plutôt que vers le sujet : on vise le centre du panneau.
      const toSubject = Math.atan2(subject.y - item.y, subject.x - item.x);
      const offSubject = Math.abs(Math.atan2(Math.sin(toSubject - (item.rotation || 0) * DEG), Math.cos(toSubject - (item.rotation || 0) * DEG)));
      if (offSubject > Math.PI / 4) {
        scene.items.forEach(function (other) {
          if (BOUNCE[other.variantId] === undefined) return;
          const ox = other.x - item.x;
          const oy = other.y - item.y;
          const dist = Math.hypot(ox, oy);
          const off = Math.abs(Math.atan2(Math.sin(Math.atan2(oy, ox) - (item.rotation || 0) * DEG), Math.cos(Math.atan2(oy, ox) - (item.rotation || 0) * DEG)));
          if (off < Math.PI / 6 && dist < 3) {
            along = dist;
            aimZ = panelCenterHeight(other, panelSize(other)[1]);
          }
        });
      }
        const aim = id === "flash-background"
          ? aimAt(item.x, item.y, z, item.x + dir[0] * 1.5, item.y + dir[1] * 1.5, 1.2)
          : aimAt(item.x, item.y, z, item.x + dir[0] * along, item.y + dir[1] * along, aimZ);
        const beam = beamOf(id, item.kind);
        lights.push({
          id: item.id, variantId: id, kind: item.kind, x: item.x, y: item.y, z: z, aim: aim,
          angle: beam[0], penumbra: beam[1], size: size, shape: shapeOf(item, size), color: colorOf(id),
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
        light.shape = [frame.width, frame.height, false];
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
        const c = linearRgb(light.color);
        illuminance = [illuminance[0] + e * c[0], illuminance[1] + e * c[1], illuminance[2] + e * c[2]];
      });
      const total = (illuminance[0] + illuminance[1] + illuminance[2]) / 3;
      if (total <= 0.001) return;
      const area = panel.width * panel.height;
      const color = hexFromLinear([illuminance[0] / total, illuminance[1] / total, illuminance[2] / total]);
      lights.push({
        id: "bounce-" + panel.item.id, variantId: panel.item.variantId, kind: "bounce",
        x: panel.item.x, y: panel.item.y, z: Math.max(0.5, Math.min(1.45, panel.z)),
        aim: aimAt(panel.item.x, panel.item.y, panel.z, subject.x, subject.y, subject.faceZ),
        angle: 80, penumbra: 1, size: Math.max(panel.width, panel.height), shape: [panel.width, panel.height, /^reflector-(80|110)$/.test(panel.item.variantId)], color: color,
        intensity: total * panel.albedo * area / Math.PI * 2.5, visible: false, bounce: true
      });
    });

    return { lights: lights, blockers: blockers, panels: bounces.filter(function (panel) { return !/^vflat-/.test(panel.item.variantId); }) };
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
  // Champ de lumière : éclairement en un point, avec les ombres des drapeaux, panneaux et du sujet
  // ---------------------------------------------------------------------------

  // Obstacles vus de dessus : segments (panneaux) et disques (sujet, boîtes), avec leur hauteur.
  function obstaclesOf(scene, computed) {
    const list = [];
    computed.blockers.concat(computed.panels || []).forEach(function (block) {
      const item = block.item;
      if (block.box) {
        list.push({ circle: true, x: item.x, y: item.y, r: Math.max(item.width || 0.6, item.depth || 0.6) / 2, z0: 0, z1: item.height || 0.6 });
        return;
      }
      const d = direction((item.rotation || 0) + 90);
      list.push({
        a: [item.x - d[0] * block.width / 2, item.y - d[1] * block.width / 2],
        b: [item.x + d[0] * block.width / 2, item.y + d[1] * block.width / 2],
        z0: block.z - block.height / 2,
        z1: block.z + block.height / 2
      });
    });
    if (scene.subject && scene.subject.solid) {
      list.push({ circle: true, x: scene.subject.x, y: scene.subject.y, r: 0.2, z0: 0, z1: scene.subject.faceZ + 0.12 });
    }
    return list;
  }

  function blocked(obstacles, light, px, py, pz) {
    for (let i = 0; i < obstacles.length; i += 1) {
      const o = obstacles[i];
      if (o.circle) {
        // Le point appartient à l'obstacle lui-même (le sujet éclairé) : pas d'ombre sur soi.
        if ((px - o.x) * (px - o.x) + (py - o.y) * (py - o.y) < (o.r + 0.12) * (o.r + 0.12)) continue;
        // Distance du segment (vu de dessus) au centre du disque.
        const vx = px - light.x;
        const vy = py - light.y;
        const len2 = vx * vx + vy * vy;
        if (len2 < 1e-6) continue;
        let t = ((o.x - light.x) * vx + (o.y - light.y) * vy) / len2;
        if (t <= 0.02 || t >= 0.98) continue;
        const cx = light.x + vx * t - o.x;
        const cy = light.y + vy * t - o.y;
        if (cx * cx + cy * cy > o.r * o.r) continue;
        const z = light.z + (pz - light.z) * t;
        if (z >= o.z0 && z <= o.z1) return true;
        continue;
      }
      const r = [px - light.x, py - light.y];
      const sx = o.b[0] - o.a[0];
      const sy = o.b[1] - o.a[1];
      const den = r[0] * sy - r[1] * sx;
      if (Math.abs(den) < 1e-9) continue;
      const qx = o.a[0] - light.x;
      const qy = o.a[1] - light.y;
      const t = (qx * sy - qy * sx) / den;
      const u = (qx * r[1] - qy * r[0]) / den;
      if (t <= 0.001 || t >= 0.999 || u < 0 || u > 1) continue;
      const z = light.z + (pz - light.z) * t;
      if (z >= o.z0 && z <= o.z1) return true;
    }
    return false;
  }

  /**
   * Prépare le champ de lumière d'un plan. scene : { subject: {x, y, faceZ} | null, items: [...] } (voir computeLights).
   * Sans sujet, les sources visent droit devant, à hauteur de visage.
   */
  function createField(scene) {
    const subject = scene.subject || null;
    const aimSubject = subject || { x: 0, y: 0, faceZ: 1.6, virtual: true };
    const computed = computeLights(Object.assign({}, scene, { subject: aimSubject }));
    const lights = computed.lights.map(function (light) {
      // Points répartis sur la surface de la source, perpendiculairement à sa visée.
      const side = [-light.aim[1], light.aim[0]];
      const half = Math.min(0.7, light.size / 2);
      const offsets = half < 0.05 ? [[0, 0]] : [[0, 0], [half, 0], [-half, 0], [0, half], [0, -half], [half * 0.7, half * 0.7], [-half * 0.7, -half * 0.7]];
      const samples = offsets.map(function (o) {
        return { x: light.x + side[0] * o[0], y: light.y + side[1] * o[0], z: light.z + o[1] };
      });
      return Object.assign({}, light, { rgb: linearRgb(light.color), samples: samples });
    });
    const obstacles = obstaclesOf(Object.assign({}, scene, { subject: subject ? Object.assign({ solid: true }, subject) : null }), computed);
    // Référence d'exposition : la lumière reçue par le sujet (comme le rendu), sinon la plus forte reçue à 2 m.
    let reference = 0;
    if (subject) {
      const camera = scene.camera || { x: subject.x, y: subject.y + 2 };
      const dir = [camera.x - subject.x, camera.y - subject.y];
      const n = Math.hypot(dir[0], dir[1]) || 1;
      reference = faceIlluminance(lights, subject, [dir[0] / n, dir[1] / n]);
    }
    if (reference <= 1e-4) {
      lights.forEach(function (light) { reference = Math.max(reference, light.intensity / 4); });
    }
    function at(px, py, pz, normal) {
      const out = [0, 0, 0];
      for (let i = 0; i < lights.length; i += 1) {
        const light = lights[i];
        const dx = light.x - px;
        const dy = light.y - py;
        const dz = light.z - pz;
        const d2 = Math.max(0.04, dx * dx + dy * dy + dz * dz);
        const d = Math.sqrt(d2);
        const cos = normal ? (dx * normal[0] + dy * normal[1] + dz * normal[2]) / d : 1;
        if (cos <= 0) continue;
        const beam = beamFactor(light, px, py, pz);
        if (beam <= 0) continue;
        // Ombres douces : on teste plusieurs points de la surface de la source (plus elle est grande, plus le bord est flou).
        let visible = 1;
        if (obstacles.length) {
          const samples = light.samples;
          let hits = 0;
          for (let k = 0; k < samples.length; k += 1) {
            if (blocked(obstacles, samples[k], px, py, pz)) hits += 1;
          }
          visible = 1 - hits / samples.length;
          if (visible <= 0) continue;
        }
        const e = light.intensity * beam * cos * visible / d2;
        out[0] += e * light.rgb[0];
        out[1] += e * light.rgb[1];
        out[2] += e * light.rgb[2];
      }
      return out;
    }
    return { lights: lights, reference: reference || 1, at: at };
  }

  window.LiteLightField = Object.freeze({
    computeLights: computeLights,
    faceIlluminance: faceIlluminance,
    beamFactor: beamFactor,
    createField: createField,
    linearRgb: linearRgb
  });
})();
