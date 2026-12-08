(function () {
  // Adresse de ce script : la vue « Rendu » (module chargé à la demande) est rangée à côté.
  const SCRIPT_URL = document.currentScript && document.currentScript.src ? document.currentScript.src : new URL("js/simple-studio.js", document.baseURI).href;
  const StudioModels = window.LiteStudioModels;
  const { LANGUAGE_OPTIONS, LOCALES, LOCALE_CODES, TYPE_LABEL_TRANSLATIONS, SHORT_LABEL_KEYS, SHORT_LABEL_TRANSLATIONS, PRESET_TOKEN_TRANSLATIONS, UI_COPY, COLOR_NOUN_TRANSLATIONS, COLOR_MODIFIER_TRANSLATIONS } = window.LiteStudioLocales;
  // Taille du studio : 8 x 6 m par défaut ; un plateau peut avoir la sienne (champ « studio » du plateau,
  // « s » dans le lien), partagée avec l'appli Android.
  const STUDIO = {
    width: 8,
    depth: 6,
    backdropDepth: 0.75,
    backdropHeight: 2.8
  };
  const DEFAULT_STUDIO = { width: 8, depth: 6, backdropDepth: 0.75 };

  function isDefaultStudio() {
    return STUDIO.width === DEFAULT_STUDIO.width && STUDIO.depth === DEFAULT_STUDIO.depth && STUDIO.backdropDepth === DEFAULT_STUDIO.backdropDepth;
  }

  // Applique une taille de studio valide (1,5 à 30 m), sinon revient au studio par défaut.
  function applyStudio(dims) {
    const width = dims && Number(dims.width);
    const depth = dims && Number(dims.depth);
    if (!(width >= 1.5 && width <= 30 && depth >= 1.5 && depth <= 30)) {
      STUDIO.width = DEFAULT_STUDIO.width;
      STUDIO.depth = DEFAULT_STUDIO.depth;
      STUDIO.backdropDepth = DEFAULT_STUDIO.backdropDepth;
      return;
    }
    const backdrop = Number(dims.backdropDepth);
    STUDIO.width = Math.round(width * 100) / 100;
    STUDIO.depth = Math.round(depth * 100) / 100;
    STUDIO.backdropDepth = backdrop >= 0 && backdrop <= depth / 2 ? backdrop : Math.min(0.75, depth / 4);
  }

  function studioSnapshot() {
    return isDefaultStudio() ? undefined : { width: STUDIO.width, depth: STUDIO.depth, backdropDepth: STUDIO.backdropDepth };
  }

  const PLAN_CORNER_RADIUS = 8;
  let planLabelQueue = [];
  const NUMERIC_TOKEN = /(f\/)?\d+(?:[.,]\d+)?(?:\s?[x×]\s?\d+(?:[.,]\d+)?)*(?:\s?(?:cm|mm|m|°|%))?/g;
  const STORAGE_KEY_LANGUAGE = "lite-studio-language";
  const STORAGE_KEY_CUSTOM_PRESETS = "lite-studio-custom-presets";
  const STORAGE_KEY_INSET_COLLAPSED = "lite-studio-inset-collapsed";
  const STORAGE_KEY_RENDER = "lite-studio-render";
  const STORAGE_KEY_LIGHT_VIEW = "lite-studio-light-view";
  const STORAGE_KEY_LIGHT_CONTOURS = "lite-studio-light-contours";
  const STORAGE_KEY_SCENE = "lite-studio-scene";
  const HISTORY_LIMIT = 100;
  // Historique de la scene : chaque etat stable (hors glisser en cours) est un
  // instantane JSON. Il sert a annuler / retablir et a la sauvegarde automatique.
  const history = { undo: [], redo: [], current: null, timer: 0 };


  const FLOOR_COLORS = [
    { id: "white", label: "Blanc", color: "#f1f3f5" },
    { id: "light-gray", label: "Gris clair", color: "#d7dbe0" },
    { id: "neutral-gray", label: "Gris neutre", color: "#a4aab2" },
    { id: "charcoal", label: "Anthracite", color: "#525963" },
    { id: "black", label: "Noir", color: "#181b20" },
    { id: "cream", label: "Crème", color: "#ece2d2" },
    { id: "sand", label: "Sable", color: "#c9af8f" },
    { id: "slate", label: "Bleu ardoise", color: "#60728a" }
  ];

  const BACKDROP_COLORS = [
    { id: "white", label: "Blanc", color: "#f7f7f3" },
    { id: "super-white", label: "Super blanc", color: "#fbfbf8" },
    { id: "black", label: "Noir", color: "#17181b" },
    { id: "light-gray", label: "Gris clair", color: "#d8dde0" },
    { id: "medium-gray", label: "Gris moyen", color: "#b8bec6" },
    { id: "neutral-gray", label: "Gris neutre", color: "#9ea4ac" },
    { id: "dark-gray", label: "Gris fonce", color: "#454b54" },
    { id: "thunder-gray", label: "Gris orage", color: "#6d747e" },
    { id: "charcoal", label: "Anthracite", color: "#32373f" },
    { id: "stone", label: "Pierre", color: "#c6beb4" },
    { id: "pebble", label: "Galet", color: "#a89f95" },
    { id: "cream", label: "Crème", color: "#efe4d4" },
    { id: "ivory", label: "Ivoire", color: "#f2ede1" },
    { id: "vanilla", label: "Vanille", color: "#efe1bf" },
    { id: "oat", label: "Avoine", color: "#d7ccb8" },
    { id: "beige", label: "Beige", color: "#d2b697" },
    { id: "camel", label: "Camel", color: "#b99268" },
    { id: "sand", label: "Sable", color: "#bb986f" },
    { id: "tan", label: "Sable chaud", color: "#c59a72" },
    { id: "caramel", label: "Caramel", color: "#b8784f" },
    { id: "mocha", label: "Moka", color: "#7a5f50" },
    { id: "cocoa", label: "Cacao", color: "#6b4f41" },
    { id: "chestnut", label: "Châtaigne", color: "#8a5b46" },
    { id: "chocolate", label: "Chocolat", color: "#4e352e" },
    { id: "clay", label: "Argile", color: "#b2876a" },
    { id: "terracotta", label: "Terracotta", color: "#b66649" },
    { id: "rust", label: "Rouille", color: "#9d4d36" },
    { id: "brick", label: "Brique", color: "#8b3632" },
    { id: "burgundy", label: "Bordeaux", color: "#6d2431" },
    { id: "red", label: "Rouge", color: "#b83335" },
    { id: "coral", label: "Corail", color: "#d77967" },
    { id: "peach", label: "Pêche", color: "#e6b391" },
    { id: "blush", label: "Rose poudre", color: "#d5b5bc" },
    { id: "dusty-rose", label: "Rose nude", color: "#bf8f95" },
    { id: "lavender", label: "Lavande", color: "#a39bbc" },
    { id: "lilac", label: "Lilas", color: "#bca9ca" },
    { id: "plum", label: "Prune", color: "#6d526f" },
    { id: "sky", label: "Bleu ciel", color: "#89afcc" },
    { id: "powder-blue", label: "Bleu poudre", color: "#b7cadc" },
    { id: "arctic-blue", label: "Bleu glacier", color: "#d8e8f1" },
    { id: "steel", label: "Bleu acier", color: "#5f7890" },
    { id: "cobalt", label: "Bleu cobalt", color: "#3f5f8f" },
    { id: "navy", label: "Bleu marine", color: "#22324d" },
    { id: "teal", label: "Sarcelle", color: "#2f6f72" },
    { id: "turquoise", label: "Turquoise", color: "#58a6a6" },
    { id: "mint", label: "Menthe", color: "#bcd8c9" },
    { id: "sage", label: "Sauge", color: "#95a08a" },
    { id: "olive", label: "Olive", color: "#737a58" },
    { id: "forest", label: "Vert forêt", color: "#375542" },
    { id: "emerald", label: "Émeraude", color: "#1f7a62" },
    { id: "mustard", label: "Moutarde", color: "#bf9240" },
    { id: "sunflower", label: "Jaune studio", color: "#ddb64f" },
    { id: "chroma", label: "Vert chroma", color: "#41a54c" },
    { id: "chroma-blue", label: "Bleu chroma", color: "#2d63c8" }
  ];
  const ITEM_VARIANTS = {
    "subject-adult": {
      family: "subject",
      typeLabel: "Sujet",
      shortLabel: "Adulte",
      sizeLabel: "58 x 58 cm",
      heightLabel: "H 1.75 m",
      description: "1 personne debout",
      width: 0.58,
      depth: 0.58,
      height: 1.75,
      shape: "ellipse"
    },
    "subject-child": {
      family: "subject",
      typeLabel: "Sujet",
      shortLabel: "Enfant",
      sizeLabel: "44 x 44 cm",
      heightLabel: "H 1.30 m",
      description: "1 enfant debout",
      width: 0.44,
      depth: 0.44,
      height: 1.3,
      shape: "ellipse"
    },
    "subject-couple": {
      family: "subject",
      typeLabel: "Sujet",
      shortLabel: "Couple serre",
      sizeLabel: "95 x 65 cm",
      heightLabel: "H 1.75 m",
      description: "2 personnes rapprochées",
      width: 0.95,
      depth: 0.65,
      height: 1.75,
      shape: "ellipse"
    },
    "camera-standard": {
      family: "camera",
      typeLabel: "Appareil",
      shortLabel: "Trépied standard",
      sizeLabel: "70 x 86 cm",
      heightLabel: "H 1.62 m",
      description: "Boîtier sur trépied",
      width: 0.7,
      depth: 0.86,
      height: 1.62,
      shape: "rect"
    },
    "camera-high": {
      family: "camera",
      typeLabel: "Appareil",
      shortLabel: "Trépied haut",
      sizeLabel: "70 x 86 cm",
      heightLabel: "H 1.90 m",
      description: "Appareil pour prise haute",
      width: 0.7,
      depth: 0.86,
      height: 1.9,
      shape: "rect"
    },
    "camera-video": {
      family: "camera",
      typeLabel: "Caméra vidéo",
      shortLabel: "Trépied vidéo",
      sizeLabel: "78 x 92 cm",
      heightLabel: "H 1.72 m",
      description: "Caméra cinéma ou interview",
      width: 0.78,
      depth: 0.92,
      height: 1.72,
      shape: "rect"
    },
    "softbox-octa90": {
      family: "softbox",
      typeLabel: "Softbox",
      shortLabel: "Octa 90",
      sizeLabel: "90 cm",
      heightLabel: "H 2.10 m",
      description: "Octabox compacte",
      width: 0.78,
      depth: 0.62,
      height: 2.1,
      shape: "rect"
    },
    "softbox-octa120": {
      family: "softbox",
      typeLabel: "Softbox",
      shortLabel: "Octa 120",
      sizeLabel: "120 cm",
      heightLabel: "H 2.18 m",
      description: "Octabox portrait",
      width: 0.92,
      depth: 0.68,
      height: 2.18,
      shape: "rect"
    },
    "softbox-rect60x90": {
      family: "softbox",
      typeLabel: "Softbox",
      shortLabel: "Recta 60 x 90",
      sizeLabel: "60 x 90 cm",
      heightLabel: "H 2.08 m",
      description: "Rectangulaire compacte",
      width: 0.72,
      depth: 0.52,
      height: 2.08,
      shape: "rect"
    },
    "softbox-rect90x120": {
      family: "softbox",
      typeLabel: "Softbox",
      shortLabel: "Recta 90 x 120",
      sizeLabel: "90 x 120 cm",
      heightLabel: "H 2.22 m",
      description: "Grande source diffuse",
      width: 1.02,
      depth: 0.68,
      height: 2.22,
      shape: "rect"
    },
    "softbox-parabolic150": {
      family: "softbox",
      typeLabel: "Softbox",
      shortLabel: "Parabolique 150",
      sizeLabel: "150 cm",
      heightLabel: "H 2.25 m",
      description: "Grande parabolique",
      width: 1.08,
      depth: 0.78,
      height: 2.25,
      shape: "rect"
    },
    "strip-30x120": {
      family: "striplight",
      typeLabel: "Striplight",
      shortLabel: "30 x 120",
      sizeLabel: "30 x 120 cm",
      heightLabel: "H 2.12 m",
      description: "Bande lumineuse fine",
      width: 0.32,
      depth: 0.52,
      height: 2.12,
      shape: "rect"
    },
    "strip-40x140": {
      family: "striplight",
      typeLabel: "Striplight",
      shortLabel: "40 x 140",
      sizeLabel: "40 x 140 cm",
      heightLabel: "H 2.22 m",
      description: "Bande lumineuse haute",
      width: 0.4,
      depth: 0.58,
      height: 2.22,
      shape: "rect"
    },
    "tube-60": {
      family: "striplight",
      typeLabel: "Tube LED",
      shortLabel: "60 cm",
      sizeLabel: "60 cm",
      heightLabel: "H 1.60 m",
      description: "Tube LED court",
      width: 0.22,
      depth: 0.32,
      height: 1.6,
      shape: "rect"
    },
    "tube-120": {
      family: "striplight",
      typeLabel: "Tube LED",
      shortLabel: "120 cm",
      sizeLabel: "120 cm",
      heightLabel: "H 2.05 m",
      description: "Tube LED standard",
      width: 0.24,
      depth: 0.42,
      height: 2.05,
      shape: "rect"
    },
    "tube-240": {
      family: "striplight",
      typeLabel: "Tube LED",
      shortLabel: "240 cm",
      sizeLabel: "240 cm",
      heightLabel: "H 2.30 m",
      description: "Tube LED long",
      width: 0.26,
      depth: 0.52,
      height: 2.3,
      shape: "rect"
    },
    "led-panel-1x1": {
      family: "softbox",
      typeLabel: "Panneau LED",
      shortLabel: "1 x 1",
      sizeLabel: "30 x 30 cm",
      heightLabel: "H 1.95 m",
      description: "Panneau LED carré",
      width: 0.42,
      depth: 0.38,
      height: 1.95,
      shape: "rect"
    },
    "led-panel-1x2": {
      family: "striplight",
      typeLabel: "Panneau LED",
      shortLabel: "1 x 2",
      sizeLabel: "30 x 60 cm",
      heightLabel: "H 2.05 m",
      description: "Panneau LED allonge",
      width: 0.36,
      depth: 0.56,
      height: 2.05,
      shape: "rect"
    },
    "beauty-dish-55": {
      family: "reflector",
      typeLabel: "Beauty Dish",
      shortLabel: "55 cm",
      sizeLabel: "55 cm",
      heightLabel: "H 2.00 m",
      description: "Dish beauté compact",
      width: 0.6,
      depth: 0.6,
      height: 2.0,
      shape: "circle"
    },
    "beauty-dish-70": {
      family: "reflector",
      typeLabel: "Beauty Dish",
      shortLabel: "70 cm",
      sizeLabel: "70 cm",
      heightLabel: "H 2.05 m",
      description: "Dish beauté standard",
      width: 0.74,
      depth: 0.74,
      height: 2.05,
      shape: "circle"
    },
    "umbrella-shoot-105": {
      family: "reflector",
      typeLabel: "Parapluie diffusant",
      shortLabel: "105 cm",
      sizeLabel: "105 cm",
      heightLabel: "H 2.10 m",
      description: "Shoot-through blanc",
      width: 0.98,
      depth: 0.98,
      height: 2.1,
      shape: "circle"
    },
    "umbrella-deep-135": {
      family: "reflector",
      typeLabel: "Parapluie profond",
      shortLabel: "135 cm",
      sizeLabel: "135 cm",
      heightLabel: "H 2.20 m",
      description: "Parapluie profond blanc",
      width: 1.16,
      depth: 1.16,
      height: 2.2,
      shape: "circle"
    },
    "umbrella-silver-150": {
      family: "reflector",
      typeLabel: "Parapluie argent",
      shortLabel: "150 cm",
      sizeLabel: "150 cm",
      heightLabel: "H 2.25 m",
      description: "Parapluie reflex argent",
      width: 1.26,
      depth: 1.26,
      height: 2.25,
      shape: "circle"
    },
    "lantern-65": {
      family: "reflector",
      typeLabel: "Lantern",
      shortLabel: "65 cm",
      sizeLabel: "65 cm",
      heightLabel: "H 2.10 m",
      description: "Boule diffuse compacte",
      width: 0.7,
      depth: 0.7,
      height: 2.1,
      shape: "circle"
    },
    "lantern-90": {
      family: "reflector",
      typeLabel: "Lantern",
      shortLabel: "90 cm",
      sizeLabel: "90 cm",
      heightLabel: "H 2.20 m",
      description: "Boule diffuse grande",
      width: 0.9,
      depth: 0.9,
      height: 2.2,
      shape: "circle"
    },
    "ringlight-45": {
      family: "reflector",
      typeLabel: "Ring Light",
      shortLabel: "45 cm",
      sizeLabel: "45 cm",
      heightLabel: "H 1.85 m",
      description: "Lumière frontale circulaire",
      width: 0.5,
      depth: 0.5,
      height: 1.85,
      shape: "circle"
    },
    "fresnel-200": {
      family: "reflector",
      typeLabel: "Fresnel",
      shortLabel: "200 W",
      sizeLabel: "40 cm",
      heightLabel: "H 1.95 m",
      description: "Fresnel petite tête",
      width: 0.42,
      depth: 0.42,
      height: 1.95,
      shape: "circle"
    },
    "fresnel-650": {
      family: "reflector",
      typeLabel: "Fresnel",
      shortLabel: "650 W",
      sizeLabel: "55 cm",
      heightLabel: "H 2.05 m",
      description: "Fresnel standard",
      width: 0.56,
      depth: 0.56,
      height: 2.05,
      shape: "circle"
    },
    "projector-19": {
      family: "camera",
      typeLabel: "Projecteur optique",
      shortLabel: "19°",
      sizeLabel: "45 x 50 cm",
      heightLabel: "H 2.00 m",
      description: "Optical spot faisceau serre",
      width: 0.46,
      depth: 0.52,
      height: 2.0,
      shape: "rect"
    },
    "projector-36": {
      family: "camera",
      typeLabel: "Projecteur optique",
      shortLabel: "36°",
      sizeLabel: "45 x 50 cm",
      heightLabel: "H 2.00 m",
      description: "Optical spot faisceau moyen",
      width: 0.46,
      depth: 0.52,
      height: 2.0,
      shape: "rect"
    },
    "reflector-80": {
      family: "reflector",
      typeLabel: "Réflecteur",
      shortLabel: "80 cm",
      sizeLabel: "80 cm",
      heightLabel: "H 1.70 m",
      description: "Réflecteur compact",
      width: 0.8,
      depth: 0.8,
      height: 1.7,
      shape: "circle"
    },
    "reflector-110": {
      family: "reflector",
      typeLabel: "Réflecteur",
      shortLabel: "110 cm",
      sizeLabel: "110 cm",
      heightLabel: "H 1.84 m",
      description: "Réflecteur grand format",
      width: 1.1,
      depth: 1.1,
      height: 1.84,
      shape: "circle"
    },
    "reflector-panel": {
      family: "vflat",
      typeLabel: "Réflecteur panneau",
      shortLabel: "120 x 180",
      sizeLabel: "120 x 180 cm",
      heightLabel: "H 1.80 m",
      description: "Grand rebond blanc",
      width: 1.2,
      depth: 0.12,
      height: 1.8,
      shape: "rect"
    },
    "flag-60x90": {
      family: "flag",
      typeLabel: "Drapeau",
      shortLabel: "60 x 90",
      sizeLabel: "60 x 90 cm",
      heightLabel: "H 2.00 m",
      description: "Coupe-flux standard",
      width: 0.62,
      depth: 0.16,
      height: 2.0,
      shape: "rect"
    },
    "flag-90x120": {
      family: "flag",
      typeLabel: "Drapeau",
      shortLabel: "90 x 120",
      sizeLabel: "90 x 120 cm",
      heightLabel: "H 2.08 m",
      description: "Coupe-flux large",
      width: 0.9,
      depth: 0.18,
      height: 2.08,
      shape: "rect"
    },
    "cutter-45x120": {
      family: "flag",
      typeLabel: "Cutter",
      shortLabel: "45 x 120",
      sizeLabel: "45 x 120 cm",
      heightLabel: "H 2.05 m",
      description: "Coupe-flux étroit",
      width: 0.45,
      depth: 0.14,
      height: 2.05,
      shape: "rect"
    },
    "floppy-120x120": {
      family: "flag",
      typeLabel: "Floppy",
      shortLabel: "120 x 120",
      sizeLabel: "120 x 120 cm",
      heightLabel: "H 2.10 m",
      description: "Drapeau double volet",
      width: 1.08,
      depth: 0.2,
      height: 2.1,
      shape: "rect"
    },
    "scrim-100": {
      family: "flag",
      typeLabel: "Scrim",
      shortLabel: "100 x 100",
      sizeLabel: "100 x 100 cm",
      heightLabel: "H 2.00 m",
      description: "Cadre diffusion légère",
      width: 1.0,
      depth: 0.12,
      height: 2.0,
      shape: "rect"
    },
    "scrim-150": {
      family: "flag",
      typeLabel: "Scrim",
      shortLabel: "150 x 150",
      sizeLabel: "150 x 150 cm",
      heightLabel: "H 2.18 m",
      description: "Cadre diffusion grand",
      width: 1.35,
      depth: 0.14,
      height: 2.18,
      shape: "rect"
    },
    "diffusion-100x150": {
      family: "vflat",
      typeLabel: "Cadre diffusion",
      shortLabel: "100 x 150",
      sizeLabel: "100 x 150 cm",
      heightLabel: "H 2.05 m",
      description: "Cadre diffusion portrait",
      width: 1.0,
      depth: 0.1,
      height: 2.05,
      shape: "rect"
    },
    "diffusion-200x200": {
      family: "vflat",
      typeLabel: "Cadre diffusion",
      shortLabel: "200 x 200",
      sizeLabel: "200 x 200 cm",
      heightLabel: "H 2.30 m",
      description: "Cadre diffusion grande taille",
      width: 1.8,
      depth: 0.12,
      height: 2.3,
      shape: "rect"
    },
    "vflat-100x200": {
      family: "vflat",
      typeLabel: "V-Flat",
      shortLabel: "100 x 200",
      sizeLabel: "100 x 200 cm",
      heightLabel: "H 2.00 m",
      description: "Panneau de contrôle compact",
      width: 1.0,
      depth: 0.2,
      height: 2.0,
      shape: "rect"
    },
    "vflat-120x240": {
      family: "vflat",
      typeLabel: "V-Flat",
      shortLabel: "120 x 240",
      sizeLabel: "120 x 240 cm",
      heightLabel: "H 2.40 m",
      description: "Panneau grand format",
      width: 1.2,
      depth: 0.22,
      height: 2.4,
      shape: "rect"
    },
    "foamcore-100x150": {
      family: "vflat",
      typeLabel: "Foamcore",
      shortLabel: "100 x 150",
      sizeLabel: "100 x 150 cm",
      heightLabel: "H 1.85 m",
      description: "Panneau mousse léger",
      width: 1.0,
      depth: 0.08,
      height: 1.85,
      shape: "rect"
    },
    "negfill-120x200": {
      family: "vflat",
      typeLabel: "Negative Fill",
      shortLabel: "120 x 200",
      sizeLabel: "120 x 200 cm",
      heightLabel: "H 2.00 m",
      description: "Absorption de lumière",
      width: 1.2,
      depth: 0.1,
      height: 2.0,
      shape: "rect"
    },
    "stool-low": {
      family: "stool",
      typeLabel: "Tabouret",
      shortLabel: "Bas",
      sizeLabel: "45 x 45 cm",
      heightLabel: "H 45 cm",
      description: "Assise basse",
      width: 0.45,
      depth: 0.45,
      height: 0.45,
      shape: "circle"
    },
    "stool-high": {
      family: "stool",
      typeLabel: "Tabouret",
      shortLabel: "Haut",
      sizeLabel: "52 x 52 cm",
      heightLabel: "H 65 cm",
      description: "Assise haute",
      width: 0.52,
      depth: 0.52,
      height: 0.65,
      shape: "circle"
    },
    "chair-standard": {
      family: "stool",
      typeLabel: "Chaise",
      shortLabel: "Standard",
      sizeLabel: "50 x 50 cm",
      heightLabel: "H 85 cm",
      description: "Chaise de posing",
      width: 0.5,
      depth: 0.5,
      height: 0.85,
      shape: "circle"
    },
    "chair-director": {
      family: "stool",
      typeLabel: "Chaise réalisateur",
      shortLabel: "Plateau",
      sizeLabel: "58 x 58 cm",
      heightLabel: "H 1.10 m",
      description: "Chaise de plateau",
      width: 0.58,
      depth: 0.58,
      height: 1.1,
      shape: "circle"
    },
    "bench-120": {
      family: "table",
      typeLabel: "Banc",
      shortLabel: "120 cm",
      sizeLabel: "120 x 40 cm",
      heightLabel: "H 48 cm",
      description: "Banc portrait famille",
      width: 1.2,
      depth: 0.4,
      height: 0.48,
      shape: "rect"
    },
    "sofa-180": {
      family: "table",
      typeLabel: "Canapé",
      shortLabel: "180 cm",
      sizeLabel: "180 x 80 cm",
      heightLabel: "H 88 cm",
      description: "Canapé lifestyle",
      width: 1.8,
      depth: 0.8,
      height: 0.88,
      shape: "rect"
    },
    "cube-50": {
      family: "table",
      typeLabel: "Cube posing",
      shortLabel: "50 cm",
      sizeLabel: "50 x 50 cm",
      heightLabel: "H 50 cm",
      description: "Cube d'assise ou pose",
      width: 0.5,
      depth: 0.5,
      height: 0.5,
      shape: "rect"
    },
    "applebox-full": {
      family: "table",
      typeLabel: "Apple Box",
      shortLabel: "Full",
      sizeLabel: "50 x 30 cm",
      heightLabel: "H 20 cm",
      description: "Caisse full",
      width: 0.5,
      depth: 0.3,
      height: 0.2,
      shape: "rect"
    },
    "applebox-half": {
      family: "table",
      typeLabel: "Apple Box",
      shortLabel: "Half",
      sizeLabel: "50 x 30 cm",
      heightLabel: "H 10 cm",
      description: "Caisse half",
      width: 0.5,
      depth: 0.3,
      height: 0.1,
      shape: "rect"
    },
    "applebox-quarter": {
      family: "table",
      typeLabel: "Apple Box",
      shortLabel: "Quarter",
      sizeLabel: "50 x 30 cm",
      heightLabel: "H 5 cm",
      description: "Caisse quarter",
      width: 0.5,
      depth: 0.3,
      height: 0.05,
      shape: "rect"
    },
    "obj-box-black": {
      family: "table",
      typeLabel: "Boîte noire",
      shortLabel: "60 cm",
      sizeLabel: "60 x 60 cm",
      heightLabel: "H 60 cm",
      description: "Grosse boîte noire (cube, assise, support)",
      width: 0.6,
      depth: 0.6,
      height: 0.6,
      shape: "rect"
    },
    "obj-box-white": {
      family: "table",
      typeLabel: "Boîte blanche",
      shortLabel: "60 cm",
      sizeLabel: "60 x 60 cm",
      heightLabel: "H 60 cm",
      description: "Grosse boîte blanche (cube, assise, réflecteur bas)",
      width: 0.6,
      depth: 0.6,
      height: 0.6,
      shape: "rect"
    },
    "obj-box-black-long": {
      family: "table",
      typeLabel: "Boîte noire",
      shortLabel: "100 cm",
      sizeLabel: "100 x 50 cm",
      heightLabel: "H 45 cm",
      description: "Longue boîte noire",
      width: 0.5,
      depth: 1.0,
      height: 0.45,
      shape: "rect"
    },
    "obj-table-product": {
      family: "table",
      typeLabel: "Table produit",
      shortLabel: "120 x 70",
      sizeLabel: "120 x 70 cm",
      heightLabel: "H 90 cm",
      description: "Table de prise de vue produit avec fond courbe",
      width: 0.7,
      depth: 1.2,
      height: 0.9,
      shape: "rect"
    },
    "obj-window": {
      family: "softbox",
      typeLabel: "Fenêtre",
      shortLabel: "120 cm",
      sizeLabel: "120 x 130 cm",
      heightLabel: "H 220 cm",
      description: "Fenêtre : grande source douce naturelle",
      width: 0.15,
      depth: 1.2,
      height: 2.2,
      shape: "rect"
    },
    "obj-sheet": {
      family: "vflat",
      typeLabel: "Drap blanc",
      shortLabel: "150 cm",
      sizeLabel: "150 x 180 cm",
      heightLabel: "H 200 cm",
      description: "Drap blanc tendu : diffusion ou rebond",
      width: 0.3,
      depth: 1.5,
      height: 2.0,
      shape: "rect"
    },
    "obj-board-white": {
      family: "vflat",
      typeLabel: "Plaque blanche",
      shortLabel: "100 x 100",
      sizeLabel: "100 x 100 cm",
      heightLabel: "H 100 cm",
      description: "Plaque de polystyrène blanche : rebond",
      width: 0.2,
      depth: 1.0,
      height: 1.0,
      shape: "rect"
    },
    "obj-card-black": {
      family: "flag",
      typeLabel: "Carton noir",
      shortLabel: "70 x 50",
      sizeLabel: "70 x 50 cm",
      heightLabel: "H 110 cm",
      description: "Carton noir : coupe-flux ou débouchage négatif",
      width: 0.2,
      depth: 0.7,
      height: 1.1,
      shape: "rect"
    },
    "obj-lamp": {
      family: "reflector",
      typeLabel: "Lampe de bureau",
      shortLabel: "30 cm",
      sizeLabel: "30 x 30 cm",
      heightLabel: "H 50 cm",
      description: "Lampe de bureau : petite source continue",
      width: 0.3,
      depth: 0.3,
      height: 0.5,
      shape: "rect"
    },
    "flash-reflector-std": {
      family: "reflector",
      typeLabel: "Réflecteur standard",
      shortLabel: "18 cm",
      sizeLabel: "Ø 18 cm",
      heightLabel: "H 2.10 m",
      description: "Tête flash avec réflecteur standard : lumière dure et directe",
      width: 0.3,
      depth: 0.3,
      height: 2.1,
      shape: "circle"
    },
    "flash-snoot": {
      family: "reflector",
      typeLabel: "Snoot",
      shortLabel: "Conique",
      sizeLabel: "Ø 6 cm",
      heightLabel: "H 2.10 m",
      description: "Tête flash avec snoot : petit faisceau rond, pour un accent ou un détail",
      width: 0.26,
      depth: 0.26,
      height: 2.1,
      shape: "circle"
    },
    "flash-grid-20": {
      family: "reflector",
      typeLabel: "Grille nid d'abeille",
      shortLabel: "20°",
      sizeLabel: "Ø 18 cm",
      heightLabel: "H 2.10 m",
      description: "Réflecteur avec grille 20° : faisceau serré, sans débord",
      width: 0.3,
      depth: 0.3,
      height: 2.1,
      shape: "circle"
    },
    "flash-grid-40": {
      family: "reflector",
      typeLabel: "Grille nid d'abeille",
      shortLabel: "40°",
      sizeLabel: "Ø 18 cm",
      heightLabel: "H 2.10 m",
      description: "Réflecteur avec grille 40° : faisceau dirigé, bords doux",
      width: 0.3,
      depth: 0.3,
      height: 2.1,
      shape: "circle"
    },
    "flash-barndoors": {
      family: "reflector",
      typeLabel: "Volets coupe-flux",
      shortLabel: "4 volets",
      sizeLabel: "Ø 18 cm",
      heightLabel: "H 2.10 m",
      description: "Réflecteur avec volets : découpe nette du faisceau",
      width: 0.34,
      depth: 0.34,
      height: 2.1,
      shape: "circle"
    },
    "flash-gel-orange": {
      family: "reflector",
      typeLabel: "Gélatine",
      shortLabel: "CTO orange",
      sizeLabel: "Ø 18 cm",
      heightLabel: "H 2.10 m",
      description: "Flash avec gélatine orange : lumière chaude (tungstène, coucher de soleil)",
      width: 0.3,
      depth: 0.3,
      height: 2.1,
      shape: "circle"
    },
    "flash-gel-blue": {
      family: "reflector",
      typeLabel: "Gélatine",
      shortLabel: "CTB bleu",
      sizeLabel: "Ø 18 cm",
      heightLabel: "H 2.10 m",
      description: "Flash avec gélatine bleue : lumière froide (nuit, clair de lune)",
      width: 0.3,
      depth: 0.3,
      height: 2.1,
      shape: "circle"
    },
    "flash-gel-red": {
      family: "reflector",
      typeLabel: "Gélatine",
      shortLabel: "Rouge",
      sizeLabel: "Ø 18 cm",
      heightLabel: "H 2.10 m",
      description: "Flash avec gélatine rouge : effet couleur sur le fond ou en contre",
      width: 0.3,
      depth: 0.3,
      height: 2.1,
      shape: "circle"
    },
    "flash-gel-teal": {
      family: "reflector",
      typeLabel: "Gélatine",
      shortLabel: "Cyan",
      sizeLabel: "Ø 18 cm",
      heightLabel: "H 2.10 m",
      description: "Flash avec gélatine cyan : complément de l'orange (teal & orange)",
      width: 0.3,
      depth: 0.3,
      height: 2.1,
      shape: "circle"
    },
    "flash-background": {
      family: "reflector",
      typeLabel: "Réflecteur de fond",
      shortLabel: "Bol large",
      sizeLabel: "Ø 30 cm",
      heightLabel: "H 60 cm",
      description: "Tête basse avec réflecteur large, pour éclairer le fond",
      width: 0.4,
      depth: 0.4,
      height: 0.6,
      shape: "circle"
    },
    "speedlight": {
      family: "reflector",
      typeLabel: "Flash cobra",
      shortLabel: "Sur pied",
      sizeLabel: "8 x 7 cm",
      heightLabel: "H 1.90 m",
      description: "Flash cobra sur pied avec rotule, nu ou derrière un modeleur",
      width: 0.2,
      depth: 0.2,
      height: 1.9,
      shape: "circle"
    },
    "ringflash": {
      family: "reflector",
      typeLabel: "Flash annulaire",
      shortLabel: "20 cm",
      sizeLabel: "Ø 20 cm",
      heightLabel: "H 1.60 m",
      description: "Flash circulaire autour de l'objectif : lumière frontale presque sans ombre",
      width: 0.3,
      depth: 0.3,
      height: 1.6,
      shape: "circle"
    },
    "cob-led-100": {
      family: "reflector",
      typeLabel: "COB LED",
      shortLabel: "100 W",
      sizeLabel: "22 x 22 cm",
      heightLabel: "H 2.00 m",
      description: "Petite LED continue à monture Bowens, légère",
      width: 0.26,
      depth: 0.26,
      height: 2.0,
      shape: "circle"
    },
    "cob-led-1200": {
      family: "reflector",
      typeLabel: "COB LED",
      shortLabel: "1200 W",
      sizeLabel: "40 x 40 cm",
      heightLabel: "H 2.30 m",
      description: "LED continue très puissante, remplace un HMI",
      width: 0.42,
      depth: 0.42,
      height: 2.3,
      shape: "circle"
    },
    "tungsten-800": {
      family: "reflector",
      typeLabel: "Mandarine",
      shortLabel: "800 W",
      sizeLabel: "25 x 20 cm",
      heightLabel: "H 2.10 m",
      description: "Projecteur tungstène à face ouverte avec volets : lumière chaude et dure",
      width: 0.3,
      depth: 0.3,
      height: 2.1,
      shape: "rect"
    },
    "led-panel-mini": {
      family: "softbox",
      typeLabel: "Panneau LED",
      shortLabel: "Mini",
      sizeLabel: "15 x 10 cm",
      heightLabel: "H 1.70 m",
      description: "Petit panneau LED sur batterie, pour un accent ou une lumière d'appoint",
      width: 0.24,
      depth: 0.24,
      height: 1.7,
      shape: "rect"
    },
    "led-panel-mat60x120": {
      family: "softbox",
      typeLabel: "Tapis LED souple",
      shortLabel: "60 x 120",
      sizeLabel: "60 x 120 cm",
      heightLabel: "H 2.00 m",
      description: "Tapis LED souple avec diffuseur : grande source douce continue",
      width: 0.35,
      depth: 0.7,
      height: 2.0,
      shape: "rect"
    },
    "led-panel-kino4x120": {
      family: "softbox",
      typeLabel: "Banc de tubes",
      shortLabel: "4 x 120",
      sizeLabel: "120 x 60 cm",
      heightLabel: "H 2.00 m",
      description: "Quatre tubes en caisson (type Kino Flo) : lumière douce et régulière",
      width: 0.35,
      depth: 0.7,
      height: 2.0,
      shape: "rect"
    },
    "tube-30": {
      family: "striplight",
      typeLabel: "Tube LED",
      shortLabel: "30 cm",
      sizeLabel: "30 cm",
      heightLabel: "H 1.40 m",
      description: "Tube LED très court, pour un liseré ou un accent",
      width: 0.2,
      depth: 0.3,
      height: 1.4,
      shape: "rect"
    },
    "table-120": {
      family: "table",
      typeLabel: "Table",
      shortLabel: "120 x 70",
      sizeLabel: "120 x 70 cm",
      heightLabel: "H 78 cm",
      description: "Table de produit",
      width: 1.2,
      depth: 0.7,
      height: 0.78,
      shape: "rect"
    },
    "table-160": {
      family: "table",
      typeLabel: "Table",
      shortLabel: "160 x 80",
      sizeLabel: "160 x 80 cm",
      heightLabel: "H 78 cm",
      description: "Table de stylisme",
      width: 1.6,
      depth: 0.8,
      height: 0.78,
      shape: "rect"
    },
    "table-round": {
      family: "table",
      typeLabel: "Table ronde",
      shortLabel: "90 cm",
      sizeLabel: "90 cm",
      heightLabel: "H 76 cm",
      description: "Petite table ronde",
      width: 0.9,
      depth: 0.9,
      height: 0.76,
      shape: "rect"
    },
    "cart-rolling": {
      family: "table",
      typeLabel: "Chariot",
      shortLabel: "Rolling cart",
      sizeLabel: "80 x 50 cm",
      heightLabel: "H 92 cm",
      description: "Chariot accessoires ou tether",
      width: 0.8,
      depth: 0.5,
      height: 0.92,
      shape: "rect"
    },
    "ladder-small": {
      family: "table",
      typeLabel: "Escabeau",
      shortLabel: "Petit",
      sizeLabel: "60 x 45 cm",
      heightLabel: "H 1.10 m",
      description: "Escabeau photographe",
      width: 0.6,
      depth: 0.45,
      height: 1.1,
      shape: "rect"
    },
    "flash-head-compact": {
      family: "reflector",
      typeLabel: "Tête flash",
      shortLabel: "Compacte",
      sizeLabel: "24 x 24 cm",
      heightLabel: "H 2.10 m",
      description: "Flash monobloc compact sur pied",
      width: 0.24,
      depth: 0.24,
      height: 2.1,
      shape: "circle"
    },
    "flash-head-pro": {
      family: "reflector",
      typeLabel: "Tête flash",
      shortLabel: "Pro",
      sizeLabel: "28 x 28 cm",
      heightLabel: "H 2.20 m",
      description: "Flash studio puissant sur pied",
      width: 0.28,
      depth: 0.28,
      height: 2.2,
      shape: "circle"
    },
    "cob-led-300": {
      family: "reflector",
      typeLabel: "COB LED",
      shortLabel: "300 W",
      sizeLabel: "32 x 32 cm",
      heightLabel: "H 2.15 m",
      description: "Projecteur LED continu polyvalent",
      width: 0.32,
      depth: 0.32,
      height: 2.15,
      shape: "circle"
    },
    "cob-led-600": {
      family: "reflector",
      typeLabel: "COB LED",
      shortLabel: "600 W",
      sizeLabel: "38 x 38 cm",
      heightLabel: "H 2.25 m",
      description: "Projecteur LED puissant pour modeleurs",
      width: 0.38,
      depth: 0.38,
      height: 2.25,
      shape: "circle"
    },
    "hmi-1200": {
      family: "reflector",
      typeLabel: "HMI",
      shortLabel: "1200 W",
      sizeLabel: "42 x 42 cm",
      heightLabel: "H 2.35 m",
      description: "Source daylight puissante sur pied",
      width: 0.42,
      depth: 0.42,
      height: 2.35,
      shape: "circle"
    },
    "cstand-grip": {
      family: "stand",
      typeLabel: "Pied C",
      shortLabel: "Grip",
      sizeLabel: "85 x 85 cm",
      heightLabel: "H 2.40 m",
      description: "Pied C avec grip head",
      width: 0.85,
      depth: 0.85,
      height: 2.4,
      shape: "rect"
    },
    "cstand-arm": {
      family: "stand",
      typeLabel: "Pied C",
      shortLabel: "Bras 40 in",
      sizeLabel: "110 x 85 cm",
      heightLabel: "H 2.40 m",
      description: "Pied C avec bras et grip head",
      width: 1.1,
      depth: 0.85,
      height: 2.4,
      shape: "rect"
    },
    "combo-stand": {
      family: "stand",
      typeLabel: "Pied combo",
      shortLabel: "Junior",
      sizeLabel: "90 x 90 cm",
      heightLabel: "H 3.20 m",
      description: "Pied combo pour grosses sources",
      width: 0.9,
      depth: 0.9,
      height: 3.2,
      shape: "rect"
    },
    "roller-stand": {
      family: "stand",
      typeLabel: "Pied roller",
      shortLabel: "Low base",
      sizeLabel: "88 x 88 cm",
      heightLabel: "H 2.90 m",
      description: "Pied à roulettes pour sources lourdes",
      width: 0.88,
      depth: 0.88,
      height: 2.9,
      shape: "rect"
    },
    "boom-stand": {
      family: "stand",
      typeLabel: "Girafe",
      shortLabel: "Boom",
      sizeLabel: "150 x 90 cm",
      heightLabel: "H 2.80 m",
      description: "Girafe pour overhead et perche",
      width: 1.5,
      depth: 0.9,
      height: 2.8,
      shape: "rect"
    },
    "sandbag-single": {
      family: "table",
      typeLabel: "Sac de lest",
      shortLabel: "Simple",
      sizeLabel: "30 x 18 cm",
      heightLabel: "H 10 cm",
      description: "Lest pour sécuriser un pied",
      width: 0.3,
      depth: 0.18,
      height: 0.1,
      shape: "rect"
    },
    "sandbag-double": {
      family: "table",
      typeLabel: "Sac de lest",
      shortLabel: "Double",
      sizeLabel: "42 x 20 cm",
      heightLabel: "H 12 cm",
      description: "Lest double pour gros pied",
      width: 0.42,
      depth: 0.2,
      height: 0.12,
      shape: "rect"
    },
    "tether-station": {
      family: "table",
      typeLabel: "Station tether",
      shortLabel: "Laptop",
      sizeLabel: "60 x 40 cm",
      heightLabel: "H 1.05 m",
      description: "Station de contrôle capture",
      width: 0.6,
      depth: 0.4,
      height: 1.05,
      shape: "rect"
    },
    "monitor-station": {
      family: "table",
      typeLabel: "Moniteur contrôle",
      shortLabel: "24 pouces",
      sizeLabel: "70 x 45 cm",
      heightLabel: "H 1.40 m",
      description: "Moniteur client ou direction artistique",
      width: 0.7,
      depth: 0.45,
      height: 1.4,
      shape: "rect"
    },
    "dimmer-desk": {
      family: "table",
      typeLabel: "Console dimmer",
      shortLabel: "Desk",
      sizeLabel: "100 x 50 cm",
      heightLabel: "H 1.05 m",
      description: "Commande intensité et DMX",
      width: 1,
      depth: 0.5,
      height: 1.05,
      shape: "rect"
    },
    "armchair-90": {
      family: "table",
      typeLabel: "Fauteuil",
      shortLabel: "90 cm",
      sizeLabel: "90 x 80 cm",
      heightLabel: "H 82 cm",
      description: "Fauteuil lounge photo",
      width: 0.9,
      depth: 0.8,
      height: 0.82,
      shape: "rect"
    },
    "ottoman-80": {
      family: "stool",
      typeLabel: "Pouf",
      shortLabel: "80 cm",
      sizeLabel: "80 x 80 cm",
      heightLabel: "H 45 cm",
      description: "Assise basse ronde",
      width: 0.8,
      depth: 0.8,
      height: 0.45,
      shape: "ellipse"
    },
    "desk-140": {
      family: "table",
      typeLabel: "Bureau",
      shortLabel: "140 x 70",
      sizeLabel: "140 x 70 cm",
      heightLabel: "H 75 cm",
      description: "Poste stylisme ou retouche",
      width: 1.4,
      depth: 0.7,
      height: 0.75,
      shape: "rect"
    },
    "makeup-station": {
      family: "table",
      typeLabel: "Poste maquillage",
      shortLabel: "120 cm",
      sizeLabel: "120 x 55 cm",
      heightLabel: "H 1.75 m",
      description: "Table avec miroir pour HMUA",
      width: 1.2,
      depth: 0.55,
      height: 1.75,
      shape: "rect"
    },
    "mirror-standing": {
      family: "vflat",
      typeLabel: "Miroir",
      shortLabel: "Pied",
      sizeLabel: "60 x 170 cm",
      heightLabel: "H 1.75 m",
      description: "Miroir pied pour styling et pose",
      width: 0.6,
      depth: 0.06,
      height: 1.75,
      shape: "rect"
    }
  };

  const PALETTE_CATEGORIES = [
    {
      id: "subjects",
      label: "Sujets",
      groups: [
        {
          title: "Sujet",
          description: "Personnes et occupation du plateau.",
          variants: ["subject-adult", "subject-child", "subject-couple"]
        }
      ]
    },
    {
      id: "capture",
      label: "Capture",
      groups: [
        {
          title: "Caméra",
          description: "Prise de vue photo ou vidéo.",
          variants: ["camera-standard", "camera-high", "camera-video"]
        }
      ]
    },
    {
      id: "lights",
      label: "Lumières",
      groups: [
        {
          title: "Sources diffuses",
          description: "Softbox, parapluies et lanternes.",
          variants: ["softbox-octa90", "softbox-octa120", "softbox-rect60x90", "softbox-rect90x120", "softbox-parabolic150", "umbrella-shoot-105", "umbrella-deep-135", "umbrella-silver-150", "lantern-65", "lantern-90"]
        },
        {
          title: "Sources dirigées",
          description: "Flashs, cobras, beauty dish, strips et projecteurs.",
          variants: ["strip-30x120", "strip-40x140", "beauty-dish-55", "beauty-dish-70", "flash-head-compact", "flash-head-pro", "speedlight", "ringflash", "projector-19", "projector-36"]
        },
        {
          title: "Accessoires de flash",
          description: "Réflecteur, snoot, grilles, volets, gélatines et réflecteur de fond.",
          variants: ["flash-reflector-std", "flash-snoot", "flash-grid-20", "flash-grid-40", "flash-barndoors", "flash-gel-orange", "flash-gel-blue", "flash-gel-red", "flash-gel-teal", "flash-background"]
        },
        {
          title: "Lumière continue",
          description: "LED COB, Fresnel, mandarine et HMI.",
          variants: ["cob-led-100", "cob-led-300", "cob-led-600", "cob-led-1200", "fresnel-200", "fresnel-650", "tungsten-800", "hmi-1200"]
        },
        {
          title: "Panneaux et tubes LED",
          description: "Panneaux, tapis souples, tubes et ring light.",
          variants: ["led-panel-mini", "led-panel-1x1", "led-panel-1x2", "led-panel-mat60x120", "led-panel-kino4x120", "tube-30", "tube-60", "tube-120", "tube-240", "ringlight-45"]
        }
      ]
    },
    {
      id: "control",
      label: "Contrôle",
      groups: [
        {
          title: "Réflecteurs et rebond",
          description: "Contrôle doux et relance de lumière.",
          variants: ["reflector-80", "reflector-110", "reflector-panel"]
        },
        {
          title: "Coupe-flux",
          description: "Flags, cutters et floppy.",
          variants: ["flag-60x90", "flag-90x120", "cutter-45x120", "floppy-120x120"]
        },
        {
          title: "Diffusion et flats",
          description: "Scrims, diffusion, V-flat et panneaux.",
          variants: ["scrim-100", "scrim-150", "diffusion-100x150", "diffusion-200x200", "vflat-100x200", "vflat-120x240", "foamcore-100x150", "negfill-120x200"]
        },
        {
          title: "Pieds et grip",
          description: "Supports, girafes, lest et grip de plateau.",
          variants: ["cstand-grip", "cstand-arm", "combo-stand", "roller-stand", "boom-stand", "sandbag-single", "sandbag-double"]
        },
        {
          title: "Contrôle plateau",
          description: "Stations tether, moniteurs et dimmer.",
          variants: ["tether-station", "monitor-station", "dimmer-desk"]
        }
      ]
    },
    {
      id: "furniture",
      label: "Mobilier",
      groups: [
        {
          title: "Assises",
          description: "Sièges et pose des sujets.",
          variants: ["stool-low", "stool-high", "chair-standard", "chair-director", "armchair-90", "ottoman-80", "bench-120", "sofa-180"]
        },
        {
          title: "Supports",
          description: "Tables, cubes, postes maquillage et boîtes.",
          variants: ["cube-50", "applebox-full", "applebox-half", "applebox-quarter", "table-120", "table-160", "table-round", "desk-140", "makeup-station"]
        },
        {
          title: "Plateau",
          description: "Aides de travail et accessoires volumineux.",
          variants: ["cart-rolling", "ladder-small", "mirror-standing"]
        },
        {
          title: "Objets du quotidien",
          description: "Boîtes, table produit, fenêtre, drap, plaque, carton et lampe : ce que vous avez sous la main.",
          variants: ["obj-box-black", "obj-box-white", "obj-box-black-long", "obj-table-product", "obj-window", "obj-sheet", "obj-board-white", "obj-card-black", "obj-lamp"]
        }
      ]
    }
  ];
  const STUDIO_PRESET_CATEGORIES = [
    {
      id: "classics",
      label: "Schémas classiques",
      description: "Les schémas de base du portrait : Rembrandt, papillon, loop et split.",
      presets: [
        {
          id: "rembrandt-classic",
          name: "Rembrandt classique",
          summary: "Lumière haute à 55°, neg fill opposé : triangle de lumière sur la joue côté ombre.",
          floorId: "charcoal",
          backdropId: "dark-gray",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.1, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.05, rotation: 270 },
            { variantId: "softbox-rect60x90", x: 2.69, y: 4.02, rotation: 325, power: 100 },
            { variantId: "negfill-120x200", x: 5.2, y: 3.2, rotation: 185 }
          ]
        },
        {
          id: "butterfly-paramount",
          name: "Papillon (Paramount)",
          summary: "Beauty dish haut dans l'axe, réflecteur sous le visage : ombre en papillon sous le nez.",
          floorId: "light-gray",
          backdropId: "neutral-gray",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.1, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.05, rotation: 270 },
            { variantId: "beauty-dish-55", x: 4.0, y: 4.25, rotation: 270, power: 100 },
            { variantId: "reflector-110", x: 4.0, y: 3.65, rotation: 270 }
          ]
        },
        {
          id: "loop-portrait",
          name: "Loop portrait",
          summary: "Octa à 35° un peu au-dessus des yeux : petite boucle d'ombre du nez, réflecteur opposé.",
          floorId: "white",
          backdropId: "light-gray",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.1, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.05, rotation: 270 },
            { variantId: "softbox-octa90", x: 3.08, y: 4.41, rotation: 305, power: 100 },
            { variantId: "reflector-110", x: 5.21, y: 3.8, rotation: 210 }
          ]
        },
        {
          id: "split-light",
          name: "Split lumière latérale",
          summary: "Source à 90° et neg fill opposé : une moitié du visage dans la lumière, l'autre dans l'ombre.",
          floorId: "charcoal",
          backdropId: "charcoal",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.1, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.05, rotation: 270 },
            { variantId: "softbox-rect60x90", x: 2.7, y: 3.1, rotation: 0, power: 100 },
            { variantId: "negfill-120x200", x: 5.2, y: 3.1, rotation: 180 }
          ]
        }
      ]
    },
    {
      id: "portrait",
      label: "Portrait",
      description: "Headshots, book comédien et portraits éditoriaux polyvalents.",
      presets: [
        {
          id: "portrait-soft-45",
          name: "Portrait doux 45°",
          summary: "Octa principale, réflecteur opposé et drapeau de contour.",
          floorId: "white",
          backdropId: "neutral-gray",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.1, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.05, rotation: 270 },
            { variantId: "softbox-octa120", x: 2.55, y: 3.9, rotation: 331, power: 100 },
            { variantId: "reflector-110", x: 5.75, y: 3.1, rotation: 180 },
            { variantId: "flag-60x90", x: 6.35, y: 2.25, rotation: 160 }
          ]
        },
        {
          id: "headshot-corporate-clean",
          name: "Headshot corporate clean",
          summary: "Grande recta, rebond contrôle et station tether latérale.",
          floorId: "cream",
          backdropId: "light-gray",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.05, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.0, rotation: 270 },
            { variantId: "softbox-rect90x120", x: 2.35, y: 3.85, rotation: 334, power: 100 },
            { variantId: "reflector-panel", x: 5.55, y: 3.1, rotation: 182 },
            { variantId: "vflat-100x200", x: 6.55, y: 3.05, rotation: 180 },
            { variantId: "tether-station", x: 5.95, y: 4.65, rotation: 0 }
          ]
        },
        {
          id: "actor-low-key",
          name: "Book comédien low key",
          summary: "Petite source douce, neg fill et contre de Fresnel.",
          floorId: "charcoal",
          backdropId: "charcoal",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.1, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.05, rotation: 270 },
            { variantId: "softbox-octa90", x: 2.55, y: 4.0, rotation: 328, power: 100 },
            { variantId: "negfill-120x200", x: 5.85, y: 3.0, rotation: 177 },
            { variantId: "fresnel-200", x: 6.2, y: 1.95, rotation: 152, power: 70 },
            { variantId: "flag-60x90", x: 1.7, y: 2.8, rotation: 7 }
          ]
        },
        {
          id: "daylight-vflat",
          name: "Portrait daylight V-flat",
          summary: "Diffusion large type fenêtre, source COB et V-flat de retour.",
          floorId: "cream",
          backdropId: "ivory",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.1, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.05, rotation: 270 },
            { variantId: "diffusion-200x200", x: 2.05, y: 3.65, rotation: 344 },
            { variantId: "cob-led-600", x: 1.25, y: 3.65, rotation: 349, power: 100 },
            { variantId: "vflat-120x240", x: 6.0, y: 2.9, rotation: 174 },
            { variantId: "reflector-panel", x: 4.75, y: 4.1, rotation: 233 }
          ]
        }
      ]
    },
    {
      id: "beauty",
      label: "Beauty",
      description: "Schémas propres pour peau, maquillage et glamour studio.",
      presets: [
        {
          id: "beauty-clamshell",
          name: "Beauty clamshell",
          summary: "Beauty dish frontal, réflecteur sous visage et fond propre.",
          floorId: "cream",
          backdropId: "light-gray",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.05, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.0, rotation: 270 },
            { variantId: "beauty-dish-70", x: 4.0, y: 4.15, rotation: 270, power: 100 },
            { variantId: "reflector-110", x: 4.0, y: 3.6, rotation: 270 },
            { variantId: "flag-90x120", x: 2.6, y: 2.95, rotation: 4 },
            { variantId: "flag-90x120", x: 5.4, y: 2.95, rotation: 176 }
          ]
        },
        {
          id: "beauty-ring-clean",
          name: "Beauty ring clean",
          summary: "Ring light axial avec coupe latérale et rebond frontal.",
          floorId: "cream",
          backdropId: "super-white",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.0, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.0, rotation: 270 },
            { variantId: "ringlight-45", x: 4.0, y: 4.7, rotation: 270, power: 100 },
            { variantId: "flag-60x90", x: 2.7, y: 2.95, rotation: 2 },
            { variantId: "flag-60x90", x: 5.3, y: 2.95, rotation: 178 },
            { variantId: "reflector-110", x: 4.0, y: 3.6, rotation: 270 }
          ]
        },
        {
          id: "beauty-gloss-strips",
          name: "Beauty glossy strips",
          summary: "Dish central et deux strips pour les accroches latérales.",
          floorId: "white",
          backdropId: "light-gray",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.05, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.05, rotation: 270 },
            { variantId: "beauty-dish-55", x: 4.0, y: 4.15, rotation: 270, power: 100 },
            { variantId: "strip-30x120", x: 2.25, y: 2.6, rotation: 14, power: 60 },
            { variantId: "strip-30x120", x: 5.75, y: 2.6, rotation: 166, power: 60 },
            { variantId: "reflector-110", x: 4.0, y: 3.65, rotation: 270 }
          ]
        },
        {
          id: "makeup-editorial",
          name: "Makeup éditorial",
          summary: "Double LED douce avec station maquillage et miroir.",
          floorId: "cream",
          backdropId: "blush",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.1, rotation: 270 },
            { variantId: "stool-high", x: 4.0, y: 3.1, rotation: 0 },
            { variantId: "camera-standard", x: 4.0, y: 5.1, rotation: 270 },
            { variantId: "led-panel-1x2", x: 2.4, y: 3.85, rotation: 335, power: 100 },
            { variantId: "led-panel-1x2", x: 5.45, y: 3.9, rotation: 209, power: 70 },
            { variantId: "mirror-standing", x: 6.0, y: 2.8, rotation: 270 },
            { variantId: "makeup-station", x: 6.3, y: 3.75, rotation: 270 }
          ]
        }
      ]
    },
    {
      id: "corporate",
      label: "Corporate",
      description: "Portrait business, dirigeant et communication d'entreprise.",
      presets: [
        {
          id: "executive-desk",
          name: "Portrait dirigeant bureau",
          summary: "Bureau hero, LED clé et fond structuré vidéo corporate.",
          floorId: "sand",
          backdropId: "steel",
          items: [
            { variantId: "desk-140", x: 4.0, y: 3.65, rotation: 0 },
            { variantId: "chair-standard", x: 4.0, y: 3.15, rotation: 0 },
            { variantId: "subject-adult", x: 4.0, y: 3.15, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "led-panel-1x2", x: 2.4, y: 3.95, rotation: 333, power: 100 },
            { variantId: "tube-120", x: 6.15, y: 1.85, rotation: 149, power: 70 },
            { variantId: "monitor-station", x: 5.9, y: 4.55, rotation: 0 }
          ]
        },
        {
          id: "linkedin-umbrella",
          name: "LinkedIn umbrella",
          summary: "Parapluie diffusant, petit fill et fond pastel corporate.",
          floorId: "cream",
          backdropId: "powder-blue",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.05, rotation: 270 },
            { variantId: "camera-high", x: 4.0, y: 5.05, rotation: 270 },
            { variantId: "umbrella-shoot-105", x: 2.45, y: 3.9, rotation: 331, power: 100 },
            { variantId: "reflector-80", x: 5.7, y: 3.0, rotation: 178 },
            { variantId: "vflat-100x200", x: 6.55, y: 3.05, rotation: 180 }
          ]
        }
      ]
    },
    {
      id: "mode",
      label: "Mode",
      description: "Silhouettes, plein pied et éclairage éditorial plus contrasté.",
      presets: [
        {
          id: "fashion-parabolic",
          name: "Mode parabolique plus strips",
          summary: "Grande source clé, deux strips d'accent et neg fill latéral.",
          floorId: "light-gray",
          backdropId: "white",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.0, rotation: 270 },
            { variantId: "camera-high", x: 4.0, y: 5.2, rotation: 270 },
            { variantId: "softbox-parabolic150", x: 2.3, y: 3.85, rotation: 333, power: 100 },
            { variantId: "strip-40x140", x: 2.2, y: 1.8, rotation: 34, power: 60 },
            { variantId: "strip-40x140", x: 5.85, y: 1.95, rotation: 150, power: 60 },
            { variantId: "negfill-120x200", x: 6.6, y: 3.0, rotation: 180 }
          ]
        },
        {
          id: "catalog-clean",
          name: "Plein pied catalogue",
          summary: "Deux grandes rectas croisées et grand rebond frontal.",
          floorId: "white",
          backdropId: "cream",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 2.6, rotation: 270 },
            { variantId: "camera-high", x: 4.0, y: 5.6, rotation: 270 },
            { variantId: "softbox-rect90x120", x: 2.15, y: 2.9, rotation: 351, power: 100 },
            { variantId: "softbox-rect90x120", x: 5.9, y: 2.85, rotation: 187, power: 70 },
            { variantId: "reflector-panel", x: 3.07, y: 3.71, rotation: 310 }
          ]
        },
        {
          id: "fashion-silhouette-strips",
          name: "Silhouette strips",
          summary: "Deux bandes latérales pour détacher la silhouette sur fond dense.",
          floorId: "charcoal",
          backdropId: "dark-gray",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.15, rotation: 270 },
            { variantId: "camera-high", x: 4.0, y: 5.2, rotation: 270 },
            { variantId: "strip-40x140", x: 2.15, y: 2.7, rotation: 14, power: 100 },
            { variantId: "strip-40x140", x: 5.85, y: 2.7, rotation: 166, power: 100 },
            { variantId: "reflector-panel", x: 3.07, y: 4.26, rotation: 310 }
          ]
        },
        {
          id: "editorial-projector",
          name: "Éditorial projector",
          summary: "Projecteur optique, fill doux et coupe latérale pour texture mode.",
          floorId: "charcoal",
          backdropId: "clay",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.0, rotation: 270 },
            { variantId: "camera-high", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "projector-19", x: 2.25, y: 3.85, rotation: 334, power: 100 },
            { variantId: "softbox-octa90", x: 5.65, y: 3.55, rotation: 198, power: 40 },
            { variantId: "flag-90x120", x: 1.35, y: 2.9, rotation: 2 },
            { variantId: "flag-90x120", x: 6.65, y: 2.9, rotation: 178 },
            { variantId: "applebox-full", x: 5.65, y: 4.45, rotation: 0 }
          ]
        },
        {
          id: "highkey-umbrellas",
          name: "High key umbrellas",
          summary: "Double parapluie profond, deux lumières de fond pour le blanc, rebond frontal et V-flats.",
          floorId: "white",
          backdropId: "super-white",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.2, rotation: 270 },
            { variantId: "camera-high", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "umbrella-deep-135", x: 2.05, y: 4.1, rotation: 335, power: 100 },
            { variantId: "umbrella-deep-135", x: 5.95, y: 4.1, rotation: 205, power: 100 },
            { variantId: "reflector-panel", x: 3.07, y: 4.31, rotation: 310 },
            { variantId: "vflat-120x240", x: 1.1, y: 2.95, rotation: 5 },
            { variantId: "vflat-120x240", x: 6.9, y: 2.95, rotation: 175 },
            { variantId: "flash-background", x: 2.9, y: 1.5, rotation: 332, power: 100 },
            { variantId: "flash-background", x: 5.1, y: 1.5, rotation: 208, power: 100 }
          ]
        }
      ]
    },
    {
      id: "product",
      label: "Produit",
      description: "Packshots, table-top et plateaux publicitaires contrôles.",
      presets: [
        {
          id: "packshot-tabletop",
          name: "Packshot table-top",
          summary: "Table produit, deux rectas à 45°, fond éclairé et rebond frontal.",
          floorId: "white",
          backdropId: "white",
          items: [
            { variantId: "table-120", x: 4.0, y: 2.95, rotation: 0 },
            { variantId: "camera-standard", x: 4.0, y: 5.05, rotation: 270 },
            { variantId: "softbox-rect60x90", x: 2.55, y: 3.8, rotation: 330, power: 100 },
            { variantId: "softbox-rect60x90", x: 5.45, y: 3.8, rotation: 210, power: 70 },
            { variantId: "reflector-panel", x: 3.07, y: 4.06, rotation: 310 },
            { variantId: "applebox-full", x: 5.85, y: 4.45, rotation: 0 },
            { variantId: "flash-background", x: 4.0, y: 1.45, rotation: 270, power: 85 }
          ]
        },
        {
          id: "bottle-specular",
          name: "Bouteille spéculaire",
          summary: "Deux strips de contour, diffusion rétroéclairée derrière la bouteille et coupe noire latérale.",
          floorId: "white",
          backdropId: "white",
          items: [
            { variantId: "table-120", x: 4.0, y: 2.95, rotation: 0 },
            { variantId: "camera-standard", x: 4.0, y: 5.0, rotation: 270 },
            { variantId: "strip-30x120", x: 2.45, y: 2.45, rotation: 18, power: 70 },
            { variantId: "strip-30x120", x: 5.55, y: 2.45, rotation: 162, power: 70 },
            { variantId: "diffusion-200x200", x: 4.0, y: 1.55, rotation: 90 },
            { variantId: "negfill-120x200", x: 6.6, y: 2.95, rotation: 180 },
            { variantId: "applebox-half", x: 5.7, y: 4.35, rotation: 0 },
            { variantId: "flash-head-compact", x: 4.0, y: 0.95, rotation: 90, power: 85 }
          ]
        },
        {
          id: "jewelry-scrim",
          name: "Bijou scrim control",
          summary: "Petite source COB, scrim de coupe et fill discret.",
          floorId: "white",
          backdropId: "light-gray",
          items: [
            { variantId: "table-120", x: 4.0, y: 3.0, rotation: 0 },
            { variantId: "camera-high", x: 4.0, y: 5.05, rotation: 270 },
            { variantId: "cob-led-300", x: 2.15, y: 3.75, rotation: 338, power: 100 },
            { variantId: "scrim-100", x: 2.85, y: 3.4, rotation: 341 },
            { variantId: "reflector-80", x: 5.35, y: 3.0, rotation: 180 },
            { variantId: "flag-60x90", x: 6.1, y: 2.45, rotation: 165 },
            { variantId: "applebox-quarter", x: 5.7, y: 4.25, rotation: 0 }
          ]
        },
        {
          id: "food-editorial",
          name: "Food éditorial top light",
          summary: "Lantern haute, retours mousse et chariot de styling.",
          floorId: "cream",
          backdropId: "oat",
          items: [
            { variantId: "table-160", x: 4.0, y: 3.25, rotation: 0 },
            { variantId: "camera-high", x: 4.0, y: 5.1, rotation: 270 },
            { variantId: "lantern-90", x: 4.0, y: 1.75, rotation: 90, power: 100 },
            { variantId: "foamcore-100x150", x: 5.55, y: 2.95, rotation: 169 },
            { variantId: "vflat-100x200", x: 2.1, y: 2.95, rotation: 9 },
            { variantId: "cart-rolling", x: 6.45, y: 4.45, rotation: 0 }
          ]
        },
        {
          id: "flatlay-clothing",
          name: "Flatlay vêtement",
          summary: "Caméra haute, double grande recta et échelle de prise de vue.",
          floorId: "white",
          backdropId: "super-white",
          items: [
            { variantId: "table-160", x: 4.0, y: 3.1, rotation: 0 },
            { variantId: "camera-high", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "ladder-small", x: 5.95, y: 5.05, rotation: 0 },
            { variantId: "softbox-rect90x120", x: 2.15, y: 4.0, rotation: 334, power: 100 },
            { variantId: "softbox-rect90x120", x: 5.85, y: 4.0, rotation: 206, power: 100 },
            { variantId: "reflector-panel", x: 3.07, y: 4.21, rotation: 310 }
          ]
        },
        {
          id: "dark-field-glass",
          name: "Verre fond noir",
          summary: "Deux strips derrière le verre et drapeaux noirs : contours lumineux sur fond noir.",
          floorId: "black",
          backdropId: "black",
          items: [
            { variantId: "table-120", x: 4.0, y: 3.0, rotation: 0 },
            { variantId: "camera-standard", x: 4.0, y: 5.0, rotation: 270 },
            { variantId: "strip-30x120", x: 3.45, y: 2.05, rotation: 60, power: 100 },
            { variantId: "strip-30x120", x: 4.55, y: 2.05, rotation: 120, power: 100 },
            { variantId: "flag-60x90", x: 3.13, y: 3.5, rotation: 330 },
            { variantId: "flag-60x90", x: 4.87, y: 3.5, rotation: 210 }
          ]
        },
        {
          id: "ecommerce-white-background",
          name: "Packshot fond blanc e-commerce",
          summary: "Deux rectas à 45°, deux lumières de fond pour un blanc pur, rebond devant la table.",
          floorId: "white",
          backdropId: "super-white",
          items: [
            { variantId: "table-120", x: 4.0, y: 3.0, rotation: 0 },
            { variantId: "camera-standard", x: 4.0, y: 5.0, rotation: 270 },
            { variantId: "softbox-rect60x90", x: 2.94, y: 4.06, rotation: 315, power: 100 },
            { variantId: "softbox-rect60x90", x: 5.06, y: 4.06, rotation: 225, power: 70 },
            { variantId: "flash-background", x: 3.0, y: 1.6, rotation: 327, power: 100 },
            { variantId: "flash-background", x: 5.0, y: 1.6, rotation: 213, power: 100 },
            { variantId: "reflector-panel", x: 3.07, y: 4.11, rotation: 310 }
          ]
        }
      ]
    },
    {
      id: "group",
      label: "Groupe",
      description: "Duo, famille, enfants et petites équipes en studio.",
      presets: [
        {
          id: "duo-soft-wide",
          name: "Duo source large",
          summary: "Grande octa clé, panel d'appoint et drapeaux latéraux.",
          floorId: "light-gray",
          backdropId: "dark-gray",
          items: [
            { variantId: "subject-couple", x: 4.0, y: 3.2, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.2, rotation: 270 },
            { variantId: "softbox-parabolic150", x: 2.3, y: 4.3, rotation: 327, power: 100 },
            { variantId: "led-panel-1x2", x: 5.85, y: 4.0, rotation: 203, power: 40 },
            { variantId: "flag-90x120", x: 1.35, y: 2.9, rotation: 6 },
            { variantId: "flag-90x120", x: 6.65, y: 2.9, rotation: 174 },
            { variantId: "bench-120", x: 4.0, y: 3.2, rotation: 0 }
          ]
        },
        {
          id: "family-soft-daylight",
          name: "Famille soft daylight",
          summary: "Grande source type fenêtre, banc et retour frontal doux.",
          floorId: "cream",
          backdropId: "vanilla",
          items: [
            { variantId: "subject-adult", x: 3.35, y: 3.2, rotation: 270 },
            { variantId: "subject-child", x: 4.75, y: 3.25, rotation: 270 },
            { variantId: "subject-child", x: 5.35, y: 3.25, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "softbox-parabolic150", x: 2.15, y: 4.3, rotation: 317, power: 100 },
            { variantId: "reflector-panel", x: 5.6, y: 4.25, rotation: 218 },
            { variantId: "bench-120", x: 3.35, y: 3.2, rotation: 0 }
          ]
        },
        {
          id: "trio-corporate",
          name: "Trio corporate",
          summary: "Double recta propre pour équipe ou associés.",
          floorId: "light-gray",
          backdropId: "steel",
          items: [
            { variantId: "subject-couple", x: 3.55, y: 3.15, rotation: 270 },
            { variantId: "subject-adult", x: 5.25, y: 3.15, rotation: 270 },
            { variantId: "camera-high", x: 4.0, y: 5.2, rotation: 270 },
            { variantId: "softbox-rect90x120", x: 2.1, y: 4.1, rotation: 327, power: 100 },
            { variantId: "softbox-rect90x120", x: 5.95, y: 4.05, rotation: 201, power: 70 },
            { variantId: "reflector-panel", x: 2.62, y: 4.26, rotation: 310 }
          ]
        },
        {
          id: "kids-playful",
          name: "Kids playful",
          summary: "Double parapluie doux, cubes et fond plus vivant.",
          floorId: "cream",
          backdropId: "coral",
          items: [
            { variantId: "subject-child", x: 3.55, y: 3.15, rotation: 270 },
            { variantId: "subject-child", x: 4.55, y: 3.2, rotation: 270 },
            { variantId: "cube-50", x: 2.85, y: 3.2, rotation: 0 },
            { variantId: "cube-50", x: 5.25, y: 3.25, rotation: 0 },
            { variantId: "camera-standard", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "umbrella-shoot-105", x: 2.2, y: 4.05, rotation: 326, power: 100 },
            { variantId: "umbrella-shoot-105", x: 5.8, y: 4.05, rotation: 202, power: 70 }
          ]
        }
      ]
    },
    {
      id: "budget",
      label: "Petit budget",
      description: "Une seule lumière ou ce que vous avez déjà : flash cobra, fenêtre, plaque blanche.",
      presets: [
        {
          id: "speedlight-bounce-one",
          name: "Un cobra en rebond",
          summary: "Un flash cobra renvoyé sur un panneau mousse, une plaque blanche en appoint : grande source douce pour presque rien.",
          floorId: "white",
          backdropId: "light-gray",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.1, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.05, rotation: 270 },
            { variantId: "foamcore-100x150", x: 2.6, y: 4.0, rotation: 327 },
            { variantId: "speedlight", x: 3.55, y: 4.6, rotation: 212, power: 100 },
            { variantId: "obj-board-white", x: 4.77, y: 3.31, rotation: 195 }
          ]
        },
        {
          id: "home-window-board",
          name: "Fenêtre et plaque blanche",
          summary: "La lumière d'une fenêtre, une plaque blanche pour déboucher, un drap pour l'adoucir.",
          floorId: "cream",
          backdropId: "cream",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.1, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.05, rotation: 270 },
            { variantId: "obj-window", x: 2.65, y: 3.46, rotation: 345, power: 100 },
            { variantId: "obj-board-white", x: 4.74, y: 3.23, rotation: 190 }
          ]
        }
      ]
    },
    {
      id: "boudoir",
      label: "Boudoir",
      description: "Ambiances intimes, douces, luxueuses ou graphiques pour séries boudoir.",
      presets: [
        {
          id: "boudoir-window-soft",
          name: "Boudoir fenêtre douce",
          summary: "Grande fenêtre latérale, canapé et V-flat de retour, ambiance chambre d'hôtel.",
          floorId: "cream",
          backdropId: "ivory",
          items: [
            { variantId: "sofa-180", x: 4.0, y: 3.55, rotation: 0 },
            { variantId: "subject-adult", x: 4.0, y: 3.55, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "vflat-120x240", x: 6.1, y: 2.9, rotation: 163 },
            { variantId: "ottoman-80", x: 5.45, y: 4.15, rotation: 0 },
            { variantId: "obj-window", x: 2.05, y: 4.1, rotation: 344, power: 100 }
          ]
        },
        {
          id: "boudoir-armchair-lowkey",
          name: "Boudoir fauteuil low key",
          summary: "Parapluie argent, neg fill et accent tube pour contraste chic.",
          floorId: "charcoal",
          backdropId: "cocoa",
          items: [
            { variantId: "armchair-90", x: 4.0, y: 3.45, rotation: 0 },
            { variantId: "subject-adult", x: 4.0, y: 3.45, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "umbrella-silver-150", x: 2.15, y: 4.75, rotation: 325, power: 100 },
            { variantId: "negfill-120x200", x: 6.45, y: 3.0, rotation: 170 },
            { variantId: "tube-120", x: 6.15, y: 1.9, rotation: 144, power: 70 }
          ]
        },
        {
          id: "boudoir-lantern-lounge",
          name: "Boudoir lantern lounge",
          summary: "Lantern haute, fill latéral et petit salon éditorial.",
          floorId: "sand",
          backdropId: "blush",
          items: [
            { variantId: "sofa-180", x: 4.0, y: 3.55, rotation: 0 },
            { variantId: "subject-adult", x: 4.0, y: 3.55, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "lantern-90", x: 4.0, y: 5.4, rotation: 270, power: 100 },
            { variantId: "strip-30x120", x: 6.0, y: 4.7, rotation: 210, power: 40 },
            { variantId: "reflector-panel", x: 2.35, y: 3.55, rotation: 0 },
            { variantId: "ottoman-80", x: 5.2, y: 4.25, rotation: 0 }
          ]
        },
        {
          id: "boudoir-parabolic",
          name: "Boudoir parabolic",
          summary: "Grande source enveloppante, accent vertical et miroir d'ambiance.",
          floorId: "cream",
          backdropId: "dusty-rose",
          items: [
            { variantId: "armchair-90", x: 4.0, y: 3.4, rotation: 0 },
            { variantId: "subject-adult", x: 4.0, y: 3.4, rotation: 270 },
            { variantId: "camera-high", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "softbox-parabolic150", x: 2.2, y: 4.7, rotation: 324, power: 100 },
            { variantId: "strip-40x140", x: 5.95, y: 3.45, rotation: 181, power: 60 },
            { variantId: "mirror-standing", x: 6.45, y: 2.9, rotation: 270 }
          ]
        },
        {
          id: "boudoir-projector-shadow",
          name: "Boudoir projecteur d'ombres",
          summary: "Projecteur optique, rim Fresnel et neg fill très contrôle.",
          floorId: "black",
          backdropId: "charcoal",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.05, rotation: 270 },
            { variantId: "camera-high", x: 4.0, y: 5.2, rotation: 270 },
            { variantId: "projector-19", x: 2.25, y: 3.95, rotation: 333, power: 100 },
            { variantId: "fresnel-650", x: 6.15, y: 2.2, rotation: 158, power: 70 },
            { variantId: "negfill-120x200", x: 6.55, y: 3.3, rotation: 186 }
          ]
        },
        {
          id: "boudoir-neon-tubes",
          name: "Boudoir néon tubes",
          summary: "Deux tubes longs et un COB frontal pour ambiance néon studio.",
          floorId: "charcoal",
          backdropId: "plum",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.05, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "tube-240", x: 2.05, y: 2.9, rotation: 4, power: 60 },
            { variantId: "tube-240", x: 5.95, y: 2.9, rotation: 176, power: 60 },
            { variantId: "cob-led-300", x: 4.0, y: 4.15, rotation: 270, power: 40 }
          ]
        },
        {
          id: "boudoir-sofa-contrast",
          name: "Boudoir canapé contrasté",
          summary: "Sofa central, parapluie argent et bande latérale de séparation.",
          floorId: "charcoal",
          backdropId: "brick",
          items: [
            { variantId: "sofa-180", x: 4.0, y: 3.55, rotation: 0 },
            { variantId: "subject-adult", x: 4.0, y: 3.55, rotation: 270 },
            { variantId: "camera-high", x: 4.0, y: 5.2, rotation: 270 },
            { variantId: "umbrella-silver-150", x: 2.15, y: 5.0, rotation: 322, power: 100 },
            { variantId: "strip-30x120", x: 5.95, y: 3.1, rotation: 167, power: 70 },
            { variantId: "reflector-panel", x: 2.55, y: 4.05, rotation: 341 }
          ]
        }
      ]
    },
    {
      id: "nu",
      label: "Nu artistique",
      description: "Éclairages sculpturaux, high key ou graphiques pour nu d'art.",
      presets: [
        {
          id: "nu-sculptural-hard",
          name: "Nu sculptural hard",
          summary: "Fresnel dur, petit fill et coupe latérale pour volumes marqués.",
          floorId: "charcoal",
          backdropId: "charcoal",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.05, rotation: 270 },
            { variantId: "camera-high", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "fresnel-650", x: 2.25, y: 3.95, rotation: 333, power: 100 },
            { variantId: "reflector-80", x: 5.35, y: 3.45, rotation: 197 },
            { variantId: "flag-90x120", x: 6.25, y: 2.85, rotation: 175 }
          ]
        },
        {
          id: "nu-outline-backlight",
          name: "Nu outline backlight",
          summary: "Deux bandes arrière et neg fill frontal pour contour pur.",
          floorId: "black",
          backdropId: "black",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.05, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.2, rotation: 270 },
            { variantId: "strip-40x140", x: 2.15, y: 2.45, rotation: 18, power: 70 },
            { variantId: "strip-40x140", x: 5.85, y: 2.45, rotation: 162, power: 70 },
            { variantId: "negfill-120x200", x: 2.95, y: 4.0, rotation: 318 }
          ]
        },
        {
          id: "nu-graphic-projector",
          name: "Nu graphique projector",
          summary: "Projection de motif, V-flat et retour mousse pour dessin plus abstrait.",
          floorId: "cream",
          backdropId: "sand",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.05, rotation: 270 },
            { variantId: "camera-high", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "projector-36", x: 2.2, y: 3.95, rotation: 333, power: 100 },
            { variantId: "vflat-100x200", x: 6.1, y: 2.95, rotation: 177 },
            { variantId: "foamcore-100x150", x: 5.2, y: 4.1, rotation: 221 }
          ]
        }
      ]
    },
    {
      id: "video",
      label: "Vidéo",
      description: "Interviews, podcast, greenscreen et plateaux hybrides.",
      presets: [
        {
          id: "interview-led",
          name: "Interview LED 2 points",
          summary: "Panneau clé, panneau fill, tube de séparation et fauteuil.",
          floorId: "sand",
          backdropId: "steel",
          items: [
            { variantId: "armchair-90", x: 4.0, y: 3.2, rotation: 0 },
            { variantId: "subject-adult", x: 4.0, y: 3.2, rotation: 270 },
            { variantId: "camera-video", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "led-panel-1x2", x: 2.45, y: 4.05, rotation: 331, power: 100 },
            { variantId: "led-panel-1x1", x: 5.55, y: 3.7, rotation: 198, power: 40 },
            { variantId: "tube-120", x: 6.35, y: 1.95, rotation: 152, power: 70 },
            { variantId: "monitor-station", x: 5.7, y: 4.6, rotation: 0 }
          ]
        },
        {
          id: "podcast-desk",
          name: "Podcast desk",
          summary: "Bureau, double LED, fond tube et station de contrôle.",
          floorId: "sand",
          backdropId: "teal",
          items: [
            { variantId: "desk-140", x: 4.0, y: 3.45, rotation: 0 },
            { variantId: "chair-standard", x: 4.0, y: 3.05, rotation: 0 },
            { variantId: "subject-adult", x: 4.0, y: 3.05, rotation: 270 },
            { variantId: "camera-video", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "led-panel-1x2", x: 2.35, y: 3.8, rotation: 336, power: 100 },
            { variantId: "led-panel-1x1", x: 5.75, y: 3.55, rotation: 196, power: 40 },
            { variantId: "tube-120", x: 6.2, y: 1.95, rotation: 153, power: 70 },
            { variantId: "monitor-station", x: 5.95, y: 4.55, rotation: 0 },
            { variantId: "dimmer-desk", x: 6.55, y: 4.65, rotation: 0 }
          ]
        },
        {
          id: "greenscreen-presenter",
          name: "Greenscreen présenter",
          summary: "Présenter simple, double source frontale et fonds uniformisés.",
          floorId: "neutral-gray",
          backdropId: "chroma",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.1, rotation: 270 },
            { variantId: "camera-video", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "cob-led-600", x: 2.35, y: 4.0, rotation: 331, power: 100 },
            { variantId: "cob-led-300", x: 5.65, y: 3.75, rotation: 202, power: 70 },
            { variantId: "led-panel-1x2", x: 1.55, y: 1.85, rotation: 307, power: 85 },
            { variantId: "led-panel-1x2", x: 6.45, y: 1.85, rotation: 233, power: 85 }
          ]
        },
        {
          id: "masterclass-soft",
          name: "Masterclass soft",
          summary: "Lantern de dessus, bureau sobre et contrôle vidéo latérale.",
          floorId: "cream",
          backdropId: "steel",
          items: [
            { variantId: "desk-140", x: 4.0, y: 3.55, rotation: 0 },
            { variantId: "stool-high", x: 4.0, y: 3.05, rotation: 0 },
            { variantId: "subject-adult", x: 4.0, y: 3.05, rotation: 270 },
            { variantId: "camera-video", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "lantern-90", x: 4.0, y: 4.45, rotation: 270, power: 100 },
            { variantId: "tube-120", x: 6.2, y: 2.1, rotation: 157, power: 70 },
            { variantId: "monitor-station", x: 5.95, y: 4.55, rotation: 0 }
          ]
        },
        {
          id: "fashion-bts-video",
          name: "Fashion BTS vidéo",
          summary: "Tubes longs, panneau central et chariot de plateau pour BTS.",
          floorId: "charcoal",
          backdropId: "cobalt",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.05, rotation: 270 },
            { variantId: "camera-video", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "tube-240", x: 2.15, y: 2.8, rotation: 8, power: 60 },
            { variantId: "tube-240", x: 5.85, y: 2.8, rotation: 172, power: 60 },
            { variantId: "led-panel-1x2", x: 4.0, y: 4.15, rotation: 270, power: 100 },
            { variantId: "cart-rolling", x: 6.35, y: 4.45, rotation: 0 },
            { variantId: "monitor-station", x: 5.65, y: 4.65, rotation: 0 }
          ]
        },
        {
          id: "video-tungsten-warm",
          name: "Vidéo tungstène chaud",
          summary: "Mandarine 800 W en clé, petit panneau LED en appoint, tube de séparation : lumière chaude et continue.",
          floorId: "charcoal",
          backdropId: "mocha",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.1, rotation: 270 },
            { variantId: "camera-video", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "tungsten-800", x: 2.84, y: 4.48, rotation: 310, power: 100 },
            { variantId: "led-panel-1x1", x: 5.23, y: 4.13, rotation: 220, power: 40 },
            { variantId: "tube-120", x: 4.8, y: 1.71, rotation: 120, power: 70 }
          ]
        }
      ]
    },
    {
      id: "creative",
      label: "Créatif",
      description: "Presets de projection, miroir, chroma et ombres dessinées.",
      presets: [
        {
          id: "cinema-gobo",
          name: "Cinéma gobo",
          summary: "Projecteur optique, Fresnel d'accent et drapeaux type cinéma.",
          floorId: "charcoal",
          backdropId: "olive",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.05, rotation: 270 },
            { variantId: "camera-high", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "projector-19", x: 2.2, y: 3.95, rotation: 333, power: 100 },
            { variantId: "fresnel-650", x: 5.95, y: 2.15, rotation: 155, power: 70 },
            { variantId: "flag-90x120", x: 1.35, y: 2.9, rotation: 3 },
            { variantId: "cutter-45x120", x: 6.45, y: 3.1, rotation: 181 }
          ]
        },
        {
          id: "mirror-tubes",
          name: "Mirror tubes",
          summary: "Miroir debout et tubes LED pour rendu éditorial réflexif.",
          floorId: "black",
          backdropId: "cobalt",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.05, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "mirror-standing", x: 5.85, y: 3.0, rotation: 270 },
            { variantId: "tube-240", x: 2.1, y: 3.6, rotation: 344, power: 100 },
            { variantId: "tube-240", x: 5.95, y: 1.95, rotation: 151, power: 70 }
          ]
        },
        {
          id: "chroma-pop",
          name: "Chroma pop",
          summary: "Fond chroma bleu avec contre uniformes et clé douce.",
          floorId: "neutral-gray",
          backdropId: "chroma-blue",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.05, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.1, rotation: 270 },
            { variantId: "softbox-octa120", x: 2.35, y: 3.9, rotation: 333, power: 100 },
            { variantId: "led-panel-1x2", x: 6.15, y: 1.9, rotation: 152, power: 70 },
            { variantId: "led-panel-1x2", x: 1.85, y: 1.9, rotation: 28, power: 70 }
          ]
        },
        {
          id: "shadow-play",
          name: "Shadow play",
          summary: "Fresnel, cutter et V-flat pour ombres nettes et graphiques.",
          floorId: "cream",
          backdropId: "stone",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.05, rotation: 270 },
            { variantId: "camera-high", x: 4.0, y: 5.15, rotation: 270 },
            { variantId: "fresnel-200", x: 2.2, y: 3.95, rotation: 333, power: 100 },
            { variantId: "cutter-45x120", x: 3.03, y: 3.82, rotation: 322 },
            { variantId: "vflat-120x240", x: 6.1, y: 2.95, rotation: 177 },
            { variantId: "foamcore-100x150", x: 5.1, y: 4.15, rotation: 225 }
          ]
        },
        {
          id: "teal-orange-gels",
          name: "Teal et orange",
          summary: "Clé à la gélatine orange, contre et fond à la gélatine cyan : contraste de couleurs façon cinéma.",
          floorId: "charcoal",
          backdropId: "charcoal",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.1, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.05, rotation: 270 },
            { variantId: "flash-gel-orange", x: 2.94, y: 4.16, rotation: 315, power: 100 },
            { variantId: "flash-gel-teal", x: 5.03, y: 1.87, rotation: 130, power: 80 },
            { variantId: "flash-gel-teal", x: 3.52, y: 1.78, rotation: 288, power: 90 }
          ]
        },
        {
          id: "grid-hair-snoot-accent",
          name: "Grille cheveux et snoot",
          summary: "Octa principale, grille de cheveux en contre haut, snoot pour un rond de lumière sur le fond.",
          floorId: "neutral-gray",
          backdropId: "dark-gray",
          items: [
            { variantId: "subject-adult", x: 4.0, y: 3.1, rotation: 270 },
            { variantId: "camera-standard", x: 4.0, y: 5.05, rotation: 270 },
            { variantId: "softbox-octa90", x: 3.04, y: 4.25, rotation: 310, power: 100 },
            { variantId: "flash-grid-20", x: 3.79, y: 1.92, rotation: 80, power: 70 },
            { variantId: "flash-snoot", x: 4.55, y: 1.6, rotation: 263, power: 80 }
          ]
        }
      ]
    }
  ];

  const refs = {
    librarySearch: document.getElementById("librarySearch"),
    categoryTabs: document.getElementById("categoryTabs"),
    palettePanel: document.getElementById("palettePanel"),
    floorMenuSwatches: document.getElementById("floorMenuSwatches"),
    backdropMenuSwatches: document.getElementById("backdropMenuSwatches"),
    presetMenuList: document.getElementById("presetMenuList"),
    actionSavePreset: document.getElementById("actionSavePreset"),
    languageMenuList: document.getElementById("languageMenuList"),
    selectionPanel: document.getElementById("selectionPanel"),
    studioBadge: document.getElementById("studioBadge"),
    countBadge: document.getElementById("countBadge"),
    workspace: document.querySelector(".workspace"),
    libraryPanel: document.querySelector(".library-panel"),
    stageCanvasWrap: document.getElementById("stageCanvasWrap"),
    planViewPane: document.getElementById("planViewPane"),
    isoViewPane: document.getElementById("isoViewPane"),
    insetToggle: document.getElementById("insetToggle"),
    insetToggleLabel: document.getElementById("insetToggleLabel"),
    planCanvas: document.getElementById("planCanvas"),
    isoCanvas: document.getElementById("isoCanvas"),
    viewPlanToggle: document.getElementById("viewPlanToggle"),
    viewIsoToggle: document.getElementById("viewIsoToggle"),
    libraryToggle: document.getElementById("libraryToggle"),
    libraryClose: document.getElementById("libraryClose"),
    libraryBackdrop: document.getElementById("libraryBackdrop"),
    measureToggle: document.getElementById("measureToggle"),
    renderToggle: document.getElementById("renderToggle"),
    lightViewToggle: document.getElementById("lightViewToggle"),
    lightViewToggleLabel: document.getElementById("lightViewToggleLabel"),
    lightContoursToggle: document.getElementById("lightContoursToggle"),
    lightContoursLabel: document.getElementById("lightContoursLabel"),
    renderToggleLabel: document.getElementById("renderToggleLabel"),
    renderMonitor: document.getElementById("renderMonitor"),
    renderView: document.getElementById("renderView"),
    renderMessage: document.getElementById("renderMessage"),
    renderEnlarge: document.getElementById("renderEnlarge"),
    renderClose: document.getElementById("renderClose"),
    renderExposureValue: document.getElementById("renderExposureValue"),
    undoButton: document.getElementById("undoButton"),
    redoButton: document.getElementById("redoButton"),
    toast: document.getElementById("stageToast"),
    emptyState: document.getElementById("stageEmpty"),
    emptyPresetButton: document.getElementById("emptyPresetButton"),
    emptyLibraryButton: document.getElementById("emptyLibraryButton"),
    appModeButtons: Array.from(document.querySelectorAll("[data-app-mode-target]")),
    projectFileInput: document.getElementById("projectFileInput"),
    gearDialog: document.getElementById("gearDialog"),
    projectsDialog: document.getElementById("projectsDialog"),
    projectsList: document.getElementById("projectsList"),
    projectsNote: document.getElementById("projectsNote"),
    projectsNewButton: document.getElementById("projectsNewButton"),
    projectTitle: document.getElementById("projectTitle"),
    projectTitleName: document.getElementById("projectTitleName"),
    projectTitleState: document.getElementById("projectTitleState"),
    shareButton: document.getElementById("shareButton"),
    shareButtonLabel: document.getElementById("shareButtonLabel"),
    sheetDialog: document.getElementById("sheetDialog"),
    setSheet: document.getElementById("setSheet"),
    sheetPrintButton: document.getElementById("sheetPrintButton"),
    installAction: document.getElementById("actionInstall"),
    onboardingDialog: document.getElementById("onboardingDialog"),
    onboardingPreset: document.getElementById("onboardingPreset"),
    libraryHint: document.getElementById("libraryHint"),
    gearDialogBody: document.getElementById("gearDialogBody"),
    gearCopyButton: document.getElementById("gearCopyButton"),
    printGearList: document.getElementById("printGearList"),
    stageCanvasWrap: document.getElementById("stageCanvasWrap"),
    planZoomTools: document.getElementById("planZoomTools"),
    isoZoomTools: document.getElementById("isoZoomTools"),
    planZoomOut: document.getElementById("planZoomOut"),
    planZoomReset: document.getElementById("planZoomReset"),
    planZoomIn: document.getElementById("planZoomIn"),
    isoZoomOut: document.getElementById("isoZoomOut"),
    isoZoomReset: document.getElementById("isoZoomReset"),
    isoZoomIn: document.getElementById("isoZoomIn"),
    menus: Array.from(document.querySelectorAll(".menu")),
    menuTriggers: Array.from(document.querySelectorAll("[data-menu-trigger]")),
    menuPanels: Array.from(document.querySelectorAll(".menu-panel")),
    menuActions: Array.from(document.querySelectorAll("[data-menu-action]"))
  };

  const planCtx = refs.planCanvas.getContext("2d");
  const isoCtx = refs.isoCanvas.getContext("2d");
  // Défini avant la lecture de l'adresse (getLaunchOptions s'en sert dès le démarrage).
  const PRESET_ALIASES = {
    "erotique-projector-shadow": "boudoir-projector-shadow",
    "erotique-neon-tubes": "boudoir-neon-tubes",
    "erotique-sofa-contrast": "boudoir-sofa-contrast"
  };

  const launchOptions = getLaunchOptions();

  const state = {
    floorId: FLOOR_COLORS[0].id,
    backdropId: BACKDROP_COLORS[3].id,
    activeCategoryId: PALETTE_CATEGORIES[0].id,
    language: launchOptions.language || detectInitialLanguage(),
    paletteQuery: "",
    customPresets: loadCustomPresets(),
    items: [],
    selectedId: null,
    interaction: null,
    hoverItemId: null,
    hoverHandle: false,
    measurementMode: false,
    measureStart: null,
    measurePreview: null,
    measureEnd: null,
    openMenu: null,
    primaryView: "plan",
    libraryCollapsed: window.matchMedia("(max-width: 700px)").matches, // mobile : bibliotheque fermee au depart
    planZoom: 1,
    planPanX: 0,
    planPanY: 0,
    activePointers: new Map(),
    pinchGesture: null,
    isoActivePointers: new Map(),
    isoPinchGesture: null,
    isoZoom: 1,
    insetPreference: loadInsetPreference(),
    render: loadRenderPreference(),
    lightView: (function () {
      try { return window.localStorage.getItem(STORAGE_KEY_LIGHT_VIEW) === "1"; } catch (error) { return false; }
    })(),
    lightContours: (function () {
      try { return window.localStorage.getItem(STORAGE_KEY_LIGHT_CONTOURS) === "1"; } catch (error) { return false; }
    })(),
    insetCollapsed: false,
    planRegion: null,
    nextId: 1
  };

  // Vue « Rendu » : ouverte ou non, et ses réglages, retenus d'une visite à l'autre.
  function loadRenderPreference() {
    const defaults = { open: false, large: false, subject: "face", skin: "plaster", compare: false, framing: "portrait", exposure: 0 };
    try {
      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY_RENDER) || "null");
      const merged = Object.assign(defaults, stored && typeof stored === "object" ? stored : {});
      // Ancien réglage Peau/Plâtre (vrai/faux) → teinte.
      if (typeof merged.skin !== "string") merged.skin = merged.skin ? "tone3" : "plaster";
      return merged;
    } catch (error) {
      return defaults;
    }
  }

  function saveRenderPreference() {
    try {
      window.localStorage.setItem(STORAGE_KEY_RENDER, JSON.stringify(state.render));
    } catch (error) {
      // Stockage indisponible : réglages pour cette visite seulement.
    }
  }

  // Choix explicite de l'utilisateur pour la vignette : true (repliee), false (depliee)
  // ou null (automatique : repliee seulement si elle masquerait le plan).
  function loadInsetPreference() {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY_INSET_COLLAPSED);
      if (stored === "1") return true;
      if (stored === "0") return false;
    } catch (error) {
      // Stockage indisponible : mode automatique.
    }
    return null;
  }

  function setInsetCollapsed(collapsed) {
    state.insetPreference = Boolean(collapsed);
    state.insetCollapsed = state.insetPreference;
    try {
      window.localStorage.setItem(STORAGE_KEY_INSET_COLLAPSED, state.insetPreference ? "1" : "0");
    } catch (error) {
      // Stockage indisponible : le choix vaut pour la session.
    }
    renderAll();
  }

  function detectInitialLanguage() {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY_LANGUAGE);
      if (stored && LANGUAGE_OPTIONS.some(function (option) { return option.id === stored; })) {
        return stored;
      }
    } catch (error) {
      // Ignore storage access issues and fallback to browser language.
    }

    const browserLanguage = String(navigator.language || "fr").slice(0, 2).toLowerCase();
    return LANGUAGE_OPTIONS.some(function (option) { return option.id === browserLanguage; }) ? browserLanguage : "fr";
  }

  function getLaunchOptions() {
    try {
      const params = new URLSearchParams(window.location.search);
      const language = String(params.get("lang") || "").slice(0, 2).toLowerCase();
      const requested = String(params.get("preset") || "").trim();
      // Anciens identifiants (catégorie fusionnée dans Boudoir) : les liens déjà partagés restent valides.
      const preset = PRESET_ALIASES[requested] || requested;
      return {
        language: LANGUAGE_OPTIONS.some(function (option) { return option.id === language; }) ? language : "",
        preset: preset
      };
    } catch (error) {
      return { language: "", preset: "" };
    }
  }

  function getLocaleBundle(language) {
    return LOCALES[language || state.language] || LOCALES.fr;
  }

  function interpolateText(template, replacements) {
    if (!replacements) return template;
    return Object.keys(replacements).reduce(function (result, key) {
      return result.replace(new RegExp(`\\{${key}\\}`, "g"), String(replacements[key]));
    }, template);
  }

  function t(path, replacements) {
    const parts = path.split(".");
    const bundles = [getLocaleBundle(), LOCALES.fr];

    for (let index = 0; index < bundles.length; index += 1) {
      let value = bundles[index];
      for (let partIndex = 0; partIndex < parts.length; partIndex += 1) {
        value = value && typeof value === "object" ? value[parts[partIndex]] : undefined;
      }
      if (typeof value === "string") {
        return interpolateText(value, replacements);
      }
    }

    return path;
  }

  function getLocalizedPaletteCategoryLabel(category) {
    const bundle = getLocaleBundle();
    return (bundle.paletteCategories && bundle.paletteCategories[category.id]) || category.label;
  }

  function getLocalizedPaletteGroupCopy(categoryId, groupIndex, group) {
    const bundle = getLocaleBundle();
    const groupSet = bundle.paletteGroups && bundle.paletteGroups[categoryId];
    const groupCopy = groupSet && groupSet[groupIndex];
    return {
      title: groupCopy && groupCopy.title ? groupCopy.title : group.title,
      description: groupCopy && groupCopy.description ? groupCopy.description : group.description
    };
  }

  function getLocalizedPresetCategory(category) {
    if (category.id === "custom") {
      return {
        label: getUiCopy("customPresets"),
        description: getUiCopy("customPresetsDescription")
      };
    }

    const bundle = getLocaleBundle();
    const categoryCopy = bundle.presetCategories && bundle.presetCategories[category.id];
    return {
      label: categoryCopy && categoryCopy.label ? categoryCopy.label : category.label,
      description: categoryCopy && categoryCopy.description ? categoryCopy.description : category.description
    };
  }





  function getLocaleCode(language) {
    return LOCALE_CODES[language || state.language] || LOCALE_CODES.fr;
  }

  function getUiCopy(key, replacements) {
    const bundle = UI_COPY[state.language] || UI_COPY.fr;
    const fallback = UI_COPY.fr[key] || key;
    return interpolateText(bundle[key] || fallback, replacements);
  }

  function getLocalizedTypeLabel(baseLabel) {
    const bundle = TYPE_LABEL_TRANSLATIONS[state.language];
    return bundle && bundle[baseLabel] ? bundle[baseLabel] : baseLabel;
  }

  function getLocalizedShortLabel(variantId, variant) {
    if (!variant) return "";
    if (state.language === "fr") return variant.shortLabel;

    const key = SHORT_LABEL_KEYS[variantId];
    const translated = key && SHORT_LABEL_TRANSLATIONS[state.language] && SHORT_LABEL_TRANSLATIONS[state.language][key];
    if (translated) return translated;

    let label = variant.shortLabel;
    if (label.indexOf("deg") !== -1) label = label.replace(/\bdeg\b/g, "°");
    if (label.indexOf("pouces") !== -1) {
      const inchUnit = { en: "in", es: "pulgadas", de: "Zoll", ar: "بوصة" }[state.language] || "in";
      label = label.replace(/\bpouces\b/g, inchUnit);
    }
    return label;
  }

  function formatLocalizedHeightLabel(heightValue, fallbackLabel) {
    if (typeof heightValue !== "number" || Number.isNaN(heightValue)) return fallbackLabel || "";

    const value = heightValue < 1 ? Math.round(heightValue * 100) : heightValue.toFixed(2);
    const unit = heightValue < 1 ? "cm" : "m";
    const pattern = {
      fr: "H {value} {unit}",
      en: "H {value} {unit}",
      es: "Alt. {value} {unit}",
      de: "H {value} {unit}",
      ar: "ارتفاع {value} {unit}"
    }[state.language] || "H {value} {unit}";

    return interpolateText(pattern, { value: value, unit: unit });
  }

  function getLocalizedVariantCopy(variantId, source) {
    const variant = source || ITEM_VARIANTS[variantId];
    if (!variant) {
      return { type: "", short: "", size: "", height: "" };
    }

    return {
      type: getLocalizedTypeLabel(variant.typeLabel),
      short: getLocalizedShortLabel(variantId, variant),
      size: variant.sizeLabel,
      height: formatLocalizedHeightLabel(variant.height, variant.heightLabel)
    };
  }

  function getItemTypeKey(item) {
    const variant = ITEM_VARIANTS[item.variantId];
    return variant ? variant.typeLabel : item.typeLabel;
  }

  function getLocalizedItemLabel(item) {
    const typeKey = getItemTypeKey(item);
    const localizedType = getLocalizedTypeLabel(typeKey);
    let count = 0;

    for (let index = 0; index < state.items.length; index += 1) {
      const entry = state.items[index];
      if (getItemTypeKey(entry) !== typeKey) continue;
      count += 1;
      if (entry.id === item.id) return `${localizedType} ${count}`;
    }

    return localizedType;
  }

  function toTitleCase(value) {
    return String(value || "")
      .replace(/-/g, " ")
      .replace(/\b\w/g, function (match) {
        return match.toUpperCase();
      });
  }

  function composeColorLabel(noun, modifiers, language) {
    if (!modifiers.length) return noun;
    if (language === "en") return `${modifiers.join(" ")} ${noun}`;
    if (language === "ar") return `${noun} ${modifiers.join(" ")}`;
    if (language === "es") return `${noun} ${modifiers.join(" ")}`;
    if (language === "de") return `${modifiers.join(" ")}${noun}`;
    return `${noun} ${modifiers.join(" ")}`;
  }

  function getLocalizedColorLabel(entry) {
    if (!entry) return "";
    if (state.language === "fr") return entry.label;

    const tokens = entry.id.split("-");
    const nounMap = COLOR_NOUN_TRANSLATIONS[state.language] || {};
    const modifierMap = COLOR_MODIFIER_TRANSLATIONS[state.language] || {};
    const nounKey = tokens[tokens.length - 1];
    const noun = nounMap[nounKey];

    if (noun) {
      const modifiers = tokens.slice(0, -1).map(function (token) {
        return modifierMap[token] || nounMap[token] || toTitleCase(token);
      });
      return composeColorLabel(noun, modifiers, state.language);
    }

    return tokens.map(function (token) {
      return modifierMap[token] || nounMap[token] || toTitleCase(token);
    }).join(" ");
  }

  function getLocalizedVariantTitle(variantId, source) {
    const copy = getLocalizedVariantCopy(variantId, source);
    return copy.short ? `${copy.type} ${copy.short}`.trim() : copy.type;
  }

  function formatLocalizedList(items) {
    const values = items.filter(Boolean);
    if (!values.length) return "";

    try {
      return new Intl.ListFormat(getLocaleCode(), { style: "short", type: "conjunction" }).format(values);
    } catch (error) {
      return values.join(", ");
    }
  }

  function getLocalizedPresetName(preset) {
    if (preset.isCustom || state.language === "fr") return preset.name;

    const dictionary = PRESET_TOKEN_TRANSLATIONS[state.language] || PRESET_TOKEN_TRANSLATIONS.en;
    const tokens = preset.id.split("-").map(function (token) {
      return dictionary[token] || toTitleCase(token);
    }).filter(Boolean);

    return tokens.join(" ");
  }

  function getLocalizedPresetSummary(preset) {
    if (preset.isCustom) return buildDynamicPresetSummary(preset);
    if (state.language === "fr") return preset.summary;

    const labels = [];
    const seen = new Set();

    preset.items.forEach(function (entry) {
      const variant = ITEM_VARIANTS[entry.variantId];
      if (!variant || variant.family === "subject") return;
      const label = getLocalizedVariantTitle(entry.variantId, variant);
      if (seen.has(label)) return;
      seen.add(label);
      labels.push(label);
    });

    const visible = labels.slice(0, 4);
    const suffix = labels.length > 4 ? ` +${labels.length - 4}` : "";
    return `${formatLocalizedList(visible)}${suffix}`.trim();
  }
  function renderLanguageMenu() {

    if (!refs.languageMenuList) return;

    if (!refs.languageMenuList.children.length) {
      refs.languageMenuList.innerHTML = LANGUAGE_OPTIONS.map(function (option) {
        return `
          <button class="language-item" type="button" data-language-id="${option.id}">
            <em class="language-code">${escapeHtml(option.code)}</em>
            <strong>${escapeHtml(option.nativeLabel)}</strong>
          </button>
        `;
      }).join("");
    }

    refs.languageMenuList.querySelectorAll("[data-language-id]").forEach(function (button) {
      const languageId = button.getAttribute("data-language-id");
      button.classList.toggle("active", languageId === state.language);
      button.setAttribute("aria-pressed", languageId === state.language ? "true" : "false");
      button.onclick = function (event) {
        event.preventDefault();
        event.stopPropagation();
        applyLanguage(languageId);
        closeMenus();
      };
    });
  }

  function translateStaticUi() {
    document.documentElement.lang = state.language;
    document.documentElement.dir = getLocaleBundle().dir || "ltr";
    document.title = t("documentTitle");

    const metaDescription = document.querySelector('meta[name="description"]');
    const metaOgTitle = document.querySelector('meta[property="og:title"]');
    const metaOgDescription = document.querySelector('meta[property="og:description"]');
    const metaTwitterTitle = document.querySelector('meta[name="twitter:title"]');
    const metaTwitterDescription = document.querySelector('meta[name="twitter:description"]');
    const localizedMetaDescription = t("metaDescription");

    if (metaDescription) metaDescription.setAttribute("content", localizedMetaDescription);
    if (metaOgTitle) metaOgTitle.setAttribute("content", t("documentTitle"));
    if (metaOgDescription) metaOgDescription.setAttribute("content", localizedMetaDescription);
    if (metaTwitterTitle) metaTwitterTitle.setAttribute("content", t("documentTitle"));
    if (metaTwitterDescription) metaTwitterDescription.setAttribute("content", localizedMetaDescription);

    refs.appModeButtons.forEach(function (button) {
      const isLab = button.getAttribute("data-app-mode-target") === "photo-lab";
      button.textContent = getUiCopy(isLab ? "modeLab" : "modeStudio");
      button.title = getUiCopy(isLab ? "modeLabHint" : "modeStudioHint");
    });
    if (refs.undoButton) {
      refs.undoButton.setAttribute("aria-label", getUiCopy("undo"));
      refs.undoButton.title = getUiCopy("undoTitle");
    }
    if (refs.redoButton) {
      refs.redoButton.setAttribute("aria-label", getUiCopy("redo"));
      refs.redoButton.title = getUiCopy("redoTitle");
    }
    [["actionShareLink", "copyLink"], ["actionShare", "shareMenu"], ["actionProjects", "myProjects"], ["actionNewProject", "newProject"], ["actionSheet", "sheet"], ["actionInstall", "install"], ["projectsDialogTitle", "myProjects"], ["projectsNewButton", "newProject"], ["projectsCloseButton", "dialogClose"], ["sheetDialogTitle", "sheetTitle"], ["sheetPrintButton", "sheetPrint"], ["sheetCloseButton", "dialogClose"], ["shareButtonLabel", "share"], ["libraryHint", "libraryHint"], ["actionOnboarding", "onbMenu"], ["onboardingTitle", "onbTitle"], ["onboardingIntro", "onbIntro"], ["onb1Title", "onb1Title"], ["onb1Text", "onb1Text"], ["onb2Title", "onb2Title"], ["onb2Text", "onb2Text"], ["onb3Title", "onb3Title"], ["onb3Text", "onb3Text"], ["onb4Title", "onb4Title"], ["onb4Text", "onb4Text"], ["onboardingPreset", "onbPreset"], ["onboardingStart", "onbStart"], ["actionSaveProject", "saveProject"], ["actionOpenProject", "openProject"], ["actionGearList", "gearList"], ["gearCloseButton", "gearClose"], ["linkLegal", "legalLink"], ["linkPrivacy", "privacyLink"]].forEach(function (pair) {
      const element = document.getElementById(pair[0]);
      if (element) element.textContent = getUiCopy(pair[1]);
    });
    document.querySelectorAll(".gear-dialog-close").forEach(function (button) {
      button.setAttribute("aria-label", getUiCopy("dialogClose"));
    });
    // Pages légales dans la langue choisie (le français est à la racine du site).
    document.querySelectorAll("[data-legal-page]").forEach(function (link) {
      const language = state.language || "fr";
      link.href = (language === "fr" ? "" : language + "/") + link.getAttribute("data-legal-page");
    });
    if (typeof syncProjectUi === "function" && refs.projectTitleName) syncProjectUi();
    if (refs.emptyState) {
      const title = refs.emptyState.querySelector("[data-empty-title]");
      const text = refs.emptyState.querySelector("[data-empty-text]");
      if (title) title.textContent = getUiCopy("emptyTitle");
      if (text) text.textContent = getUiCopy("emptyText");
      if (refs.emptyPresetButton) refs.emptyPresetButton.textContent = getUiCopy("emptyPreset");
      if (refs.emptyLibraryButton) refs.emptyLibraryButton.textContent = getUiCopy("emptyLibrary");
    }

    const supportStrip = document.getElementById("supportStrip");
    const supportText = document.getElementById("supportText");
    const supportButton = document.getElementById("supportButton");
    const brandTagline = document.getElementById("brandTagline");
    const mainMenuBar = document.getElementById("mainMenuBar");
    const menuFileTrigger = document.getElementById("menuFileTrigger");
    const menuColorTrigger = document.getElementById("menuColorTrigger");
    const menuPresetsTrigger = document.getElementById("menuPresetsTrigger");
    const menuLanguageTrigger = document.getElementById("menuLanguageTrigger");
    const actionReset = document.getElementById("actionReset");
    const actionCopyImage = document.getElementById("actionCopyImage");
    const actionExportPng = document.getElementById("actionExportPng");
    const actionExportPdf = document.getElementById("actionExportPdf");
    const actionPrint = document.getElementById("actionPrint");
    const floorMenuLabel = document.getElementById("floorMenuLabel");
    const backdropMenuLabel = document.getElementById("backdropMenuLabel");
    const libraryEyebrow = document.getElementById("libraryEyebrow");
    const stageViewSwitch = document.getElementById("stageViewSwitch");
    const viewPlanToggle = document.getElementById("viewPlanToggle");
    const viewIsoToggle = document.getElementById("viewIsoToggle");
    const libraryTitle = document.getElementById("libraryTitle");
    const libraryCopy = document.getElementById("libraryCopy");
    const planEyebrow = document.getElementById("planEyebrow");
    const planTitle = document.getElementById("planTitle");
    const hintDrag = document.getElementById("hintDrag");
    const hintRotate = document.getElementById("hintRotate");
    const libraryToggle = document.getElementById("libraryToggle");
    const measureToggle = document.getElementById("measureToggle");
    const previewEyebrow = document.getElementById("previewEyebrow");
    const previewTitle = document.getElementById("previewTitle");

    if (supportStrip) supportStrip.setAttribute("aria-label", t("supportAriaLabel"));
    if (supportText) supportText.textContent = t("supportText");
    if (supportButton) supportButton.textContent = t("supportButton");
    if (brandTagline) brandTagline.textContent = t("brandTagline");
    if (mainMenuBar) mainMenuBar.setAttribute("aria-label", t("navAriaLabel"));
    if (menuFileTrigger) menuFileTrigger.textContent = t("menu.file");
    if (menuColorTrigger) menuColorTrigger.textContent = t("menu.color");
    if (menuPresetsTrigger) menuPresetsTrigger.textContent = t("menu.presets");
    if (menuLanguageTrigger) menuLanguageTrigger.textContent = t("menu.language");
    if (actionReset) actionReset.textContent = t("actions.reset");
    if (actionCopyImage) actionCopyImage.textContent = t("actions.copyImage");
    if (actionExportPng) actionExportPng.textContent = t("actions.exportPng");
    if (actionExportPdf) actionExportPdf.textContent = t("actions.exportPdf");
    if (actionPrint) actionPrint.textContent = t("actions.print");
    if (floorMenuLabel) floorMenuLabel.textContent = t("colors.floor");
    if (backdropMenuLabel) backdropMenuLabel.textContent = t("colors.backdrop");
    if (libraryEyebrow) libraryEyebrow.textContent = t("library.eyebrow");
    if (stageViewSwitch) stageViewSwitch.setAttribute("aria-label", t("stage.viewSwitchAria"));
    if (viewPlanToggle) viewPlanToggle.textContent = t("stage.viewPlan");
    if (viewIsoToggle) viewIsoToggle.textContent = t("stage.viewIso");
    if (libraryTitle) libraryTitle.textContent = t("library.title");
    if (libraryCopy) libraryCopy.textContent = t("library.copy");
    if (planEyebrow) planEyebrow.textContent = t("stage.eyebrow");
    if (planTitle) planTitle.textContent = t("stage.title");
    if (hintDrag) hintDrag.textContent = t("stage.hintDrag");
    if (hintRotate) hintRotate.textContent = t("stage.hintRotate");
    if (libraryToggle) libraryToggle.textContent = t("stage.toggleLibrary");
    const libraryClose = document.getElementById("libraryClose");
    if (libraryClose) {
      libraryClose.textContent = t("stage.closeLibrary");
      libraryClose.setAttribute("aria-label", `${t("stage.closeLibrary")} : ${t("stage.toggleLibrary")}`);
    }
    if (measureToggle) measureToggle.textContent = t("stage.hintMeasure");
    if (previewEyebrow) previewEyebrow.textContent = t("stage.previewEyebrow");
    if (previewTitle) previewTitle.textContent = t("stage.previewTitle");
    if (refs.librarySearch) refs.librarySearch.placeholder = getUiCopy("searchPlaceholder");
    if (refs.actionSavePreset) refs.actionSavePreset.textContent = getUiCopy("savePreset");
    if (refs.planZoomOut) refs.planZoomOut.setAttribute("aria-label", getUiCopy("zoomOut"));
    if (refs.planZoomIn) refs.planZoomIn.setAttribute("aria-label", getUiCopy("zoomIn"));
    if (refs.isoZoomOut) refs.isoZoomOut.setAttribute("aria-label", getUiCopy("zoomOut"));
    if (refs.isoZoomIn) refs.isoZoomIn.setAttribute("aria-label", getUiCopy("zoomIn"));
    if (refs.planCanvas) refs.planCanvas.setAttribute("aria-label", t("stage.planAriaLabel"));
    if (refs.isoCanvas) refs.isoCanvas.setAttribute("aria-label", t("stage.isoAriaLabel"));
    renderPlanZoomUi();
    renderIsoZoomUi();
  }

  function applyLanguage(language, persist) {
    const normalized = LANGUAGE_OPTIONS.some(function (option) {
      return option.id === language;
    }) ? language : "fr";

    state.language = normalized;

    if (persist !== false) {
      try {
        window.localStorage.setItem(STORAGE_KEY_LANGUAGE, normalized);
      } catch (error) {
        // Ignore storage access issues.
      }
    }

    translateStaticUi();
    renderLanguageMenu();
    renderCategoryTabs();
    renderColorSwatches(refs.floorMenuSwatches, FLOOR_COLORS, "floor");
    renderColorSwatches(refs.backdropMenuSwatches, BACKDROP_COLORS, "backdrop");
    renderPalette();
    renderPresetMenu();
    renderAll();
  }

  function renderPlanZoomUi() {
    if (!refs.planZoomReset) return;
    const value = Math.round(state.planZoom * 100);
    refs.planZoomReset.textContent = getUiCopy("zoomReset", { value: value });
    if (refs.planZoomOut) refs.planZoomOut.disabled = state.planZoom <= 0.71;
    if (refs.planZoomIn) refs.planZoomIn.disabled = state.planZoom >= 2.39;
  }

  function renderIsoZoomUi() {
    if (!refs.isoZoomReset) return;
    const value = Math.round(state.isoZoom * 100);
    refs.isoZoomReset.textContent = getUiCopy("zoomReset", { value: value });
    if (refs.isoZoomOut) refs.isoZoomOut.disabled = state.isoZoom <= 0.71;
    if (refs.isoZoomIn) refs.isoZoomIn.disabled = state.isoZoom >= 2.19;
  }

  function getSecondaryView() {
    return state.primaryView === "plan" ? "iso" : "plan";
  }

  function isCompactLibraryViewport() {
    return window.matchMedia("(max-width: 1180px)").matches;
  }

  function closeLibraryPanel() {
    if (!isCompactLibraryViewport() || state.libraryCollapsed) return;
    state.libraryCollapsed = true;
    renderAll();
    if (refs.libraryToggle && !refs.libraryToggle.hidden) refs.libraryToggle.focus();
  }

  function syncCompactLibraryUi() {
    const compact = isCompactLibraryViewport();
    const expanded = !compact || !state.libraryCollapsed;

    if (refs.workspace) {
      refs.workspace.classList.toggle("is-library-collapsed", compact && !expanded);
      refs.workspace.classList.toggle("is-library-open", compact && expanded);
    }
    if (refs.libraryPanel) {
      refs.libraryPanel.classList.toggle("is-collapsed", compact && !expanded);
      refs.libraryPanel.classList.toggle("is-active", compact && expanded);
      refs.libraryPanel.setAttribute("aria-hidden", expanded ? "false" : "true");
      // Sur mobile, la bibliotheque ouverte est un panneau modal par-dessus le plan.
      const isSheet = window.matchMedia("(max-width: 700px)").matches;
      if (isSheet) {
        refs.libraryPanel.setAttribute("role", "dialog");
        refs.libraryPanel.setAttribute("aria-modal", expanded ? "true" : "false");
      } else {
        refs.libraryPanel.removeAttribute("role");
        refs.libraryPanel.removeAttribute("aria-modal");
      }
    }
    if (refs.libraryBackdrop) {
      refs.libraryBackdrop.hidden = !(compact && expanded && window.matchMedia("(max-width: 700px)").matches);
    }
    if (refs.libraryToggle) {
      refs.libraryToggle.hidden = !compact;
      refs.libraryToggle.classList.toggle("active", compact && expanded);
      refs.libraryToggle.setAttribute("aria-pressed", compact && expanded ? "true" : "false");
      refs.libraryToggle.setAttribute("aria-expanded", expanded ? "true" : "false");
    }
  }

  function syncStageViewUi() {
    const isPlanMain = state.primaryView !== "iso";

    if (refs.stageCanvasWrap) {
      refs.stageCanvasWrap.setAttribute("data-main-view", isPlanMain ? "plan" : "iso");
      refs.stageCanvasWrap.classList.toggle("is-inset-collapsed", state.insetCollapsed);
    }
    if (refs.insetToggle) {
      const showLabel = isPlanMain ? t("stage.insetShowIso") : t("stage.insetShowPlan");
      const toggleLabel = state.insetCollapsed ? showLabel : t("stage.insetHide");
      refs.insetToggle.setAttribute("aria-pressed", state.insetCollapsed ? "true" : "false");
      refs.insetToggle.setAttribute("aria-label", toggleLabel);
      refs.insetToggle.setAttribute("title", toggleLabel);
      if (refs.insetToggleLabel) refs.insetToggleLabel.textContent = showLabel;
    }
    if (refs.planViewPane) {
      refs.planViewPane.classList.toggle("is-main", isPlanMain);
      refs.planViewPane.classList.toggle("is-secondary", !isPlanMain);
      refs.planViewPane.setAttribute("tabindex", isPlanMain ? "-1" : "0");
      refs.planViewPane.setAttribute("role", isPlanMain ? "presentation" : "button");
      refs.planViewPane.setAttribute("aria-label", isPlanMain ? t("stage.planAriaLabel") : t("stage.openPlan"));
    }
    if (refs.isoViewPane) {
      refs.isoViewPane.classList.toggle("is-main", !isPlanMain);
      refs.isoViewPane.classList.toggle("is-secondary", isPlanMain);
      refs.isoViewPane.setAttribute("tabindex", isPlanMain ? "0" : "-1");
      refs.isoViewPane.setAttribute("role", isPlanMain ? "button" : "presentation");
      refs.isoViewPane.setAttribute("aria-label", isPlanMain ? t("stage.openIso") : t("stage.isoAriaLabel"));
    }

    if (refs.viewPlanToggle) {
      refs.viewPlanToggle.classList.toggle("active", isPlanMain);
      refs.viewPlanToggle.setAttribute("aria-pressed", isPlanMain ? "true" : "false");
    }
    if (refs.viewIsoToggle) {
      refs.viewIsoToggle.classList.toggle("active", !isPlanMain);
      refs.viewIsoToggle.setAttribute("aria-pressed", !isPlanMain ? "true" : "false");
    }

    if (refs.planZoomTools) refs.planZoomTools.classList.toggle("is-active", isPlanMain);
    if (refs.isoZoomTools) refs.isoZoomTools.classList.toggle("is-active", !isPlanMain);
    if (refs.planCanvas) refs.planCanvas.style.pointerEvents = isPlanMain ? "auto" : "none";
    if (refs.isoCanvas) refs.isoCanvas.style.pointerEvents = isPlanMain ? "none" : "auto";
    if (refs.planCanvas && !isPlanMain) refs.planCanvas.style.cursor = "default";
  }

  function setPrimaryView(viewId) {
    const nextView = viewId === "iso" ? "iso" : "plan";
    if (state.primaryView === nextView) return;

    state.activePointers.clear();
    state.pinchGesture = null;
    state.isoActivePointers.clear();
    state.isoPinchGesture = null;

    if (nextView === "iso") {
      cancelCanvasInteraction();
      state.measurementMode = false;
      state.measureStart = null;
      state.measurePreview = null;
      state.measureEnd = null;
      if (refs.planCanvas) refs.planCanvas.style.cursor = "default";
    }

    if (refs.isoCanvas) refs.isoCanvas.style.cursor = "default";
    state.primaryView = nextView;
    renderAll();
  }

  function syncMeasurementToggle() {
    if (!refs.measureToggle) return;
    refs.measureToggle.classList.toggle("active", state.measurementMode);
    refs.measureToggle.setAttribute("aria-pressed", state.measurementMode ? "true" : "false");
  }

  function toggleLibraryPanel() {
    if (!isCompactLibraryViewport()) return;
    state.libraryCollapsed = !state.libraryCollapsed;
    closeMenus();
    renderAll();
  }

  function toggleMeasurementMode() {
    if (state.primaryView !== "plan") {
      state.primaryView = "plan";
    }
    state.measurementMode = !state.measurementMode;
    state.measureStart = null;
    state.measurePreview = null;
    state.measureEnd = null;
    refs.planCanvas.style.cursor = state.measurementMode ? "crosshair" : "default";
    renderAll();
  }

  function setIsoZoom(nextValue) {
    state.isoZoom = clamp(nextValue, 0.7, 2.2);
    renderIsoZoomUi();
    drawIsoView();
  }

  function getPlanZoomAnchorPoint() {
    if (!refs.planCanvas.width || !refs.planCanvas.height) return null;
    const selected = getSelectedItem();
    if (!selected) {
      const base = getPlanBaseMetrics(refs.planCanvas.width, refs.planCanvas.height);
      return {
        x: base.centerX,
        y: base.centerY
      };
    }

    return studioToPlan(selected.x, selected.y, getPlanMetrics(refs.planCanvas.width, refs.planCanvas.height));
  }

  function setPlanZoom(nextValue, anchorCanvasPoint) {
    const clampedZoom = clamp(nextValue, 0.7, 2.4);
    if (Math.abs(clampedZoom - state.planZoom) < 0.001) return;

    const width = refs.planCanvas.width;
    const height = refs.planCanvas.height;
    const anchor = anchorCanvasPoint || getPlanZoomAnchorPoint();

    if (anchor && width && height) {
      const currentMetrics = getPlanMetrics(width, height);
      const anchorStudio = planToStudio(anchor.x, anchor.y, currentMetrics);
      state.planZoom = clampedZoom;
      const nextBaseMetrics = getPlanBaseMetrics(width, height);
      const nextScale = nextBaseMetrics.scale * state.planZoom;
      const nextStageWidth = STUDIO.width * nextScale;
      const nextStageHeight = STUDIO.depth * nextScale;
      state.planPanX = anchor.x - nextBaseMetrics.centerX + nextStageWidth / 2 - anchorStudio.x * nextScale;
      state.planPanY = anchor.y - nextBaseMetrics.centerY + nextStageHeight / 2 - anchorStudio.y * nextScale;
      const clampedPan = getClampedPlanPan(width, height, state.planZoom, state.planPanX, state.planPanY);
      state.planPanX = clampedPan.x;
      state.planPanY = clampedPan.y;
    } else {
      state.planZoom = clampedZoom;
      state.planPanX = 0;
      state.planPanY = 0;
    }

    renderPlanZoomUi();
    drawPlanView();
  }

  function resetPlanZoom() {
    state.planZoom = 1;
    state.planPanX = 0;
    state.planPanY = 0;
    renderPlanZoomUi();
    drawPlanView();
  }

  function cancelCanvasInteraction() {
    if (!state.interaction) return;
    try {
      refs.planCanvas.releasePointerCapture(state.interaction.pointerId);
    } catch (error) {
      // Pointer capture may already be released.
    }
    state.interaction = null;
  }

  function updateActivePointer(event, canvasPoint) {
    if (!canvasPoint) return;
    state.activePointers.set(event.pointerId, canvasPoint);
  }

  function clearActivePointer(pointerId) {
    state.activePointers.delete(pointerId);
    if (state.pinchGesture && state.pinchGesture.pointerIds.indexOf(pointerId) !== -1) {
      state.pinchGesture = null;
      refs.planCanvas.style.cursor = state.measurementMode ? "crosshair" : "default";
    }
  }

  function startPinchGesture() {
    const pointers = Array.from(state.activePointers.entries()).slice(0, 2);
    if (pointers.length < 2) return false;

    const first = pointers[0];
    const second = pointers[1];
    const dx = second[1].x - first[1].x;
    const dy = second[1].y - first[1].y;
    const distance = Math.max(24, Math.sqrt(dx * dx + dy * dy));

    cancelCanvasInteraction();
    if (state.measurementMode) {
      state.measureStart = null;
      state.measurePreview = null;
      state.measureEnd = null;
    }

    state.pinchGesture = {
      pointerIds: [first[0], second[0]],
      startDistance: distance,
      startZoom: state.planZoom
    };
    refs.planCanvas.style.cursor = "zoom-in";
    return true;
  }

  function updateIsoActivePointer(event, canvasPoint) {
    if (!canvasPoint) return;
    state.isoActivePointers.set(event.pointerId, canvasPoint);
  }

  function clearIsoActivePointer(pointerId) {
    state.isoActivePointers.delete(pointerId);
    if (state.isoPinchGesture && state.isoPinchGesture.pointerIds.indexOf(pointerId) !== -1) {
      state.isoPinchGesture = null;
      refs.isoCanvas.style.cursor = "default";
    }
  }

  function startIsoPinchGesture() {
    const pointers = Array.from(state.isoActivePointers.entries()).slice(0, 2);
    if (pointers.length < 2) return false;

    const first = pointers[0];
    const second = pointers[1];
    const dx = second[1].x - first[1].x;
    const dy = second[1].y - first[1].y;
    const distance = Math.max(24, Math.sqrt(dx * dx + dy * dy));

    state.isoPinchGesture = {
      pointerIds: [first[0], second[0]],
      startDistance: distance,
      startZoom: state.isoZoom
    };
    refs.isoCanvas.style.cursor = "zoom-in";
    return true;
  }

  const spawnPoints = [
    { x: 4, y: 3, rotation: 270 },
    { x: 2.2, y: 2.15, rotation: 35 },
    { x: 5.8, y: 2.2, rotation: 145 },
    { x: 2.4, y: 4.2, rotation: 325 },
    { x: 5.6, y: 4.1, rotation: 215 },
    { x: 4, y: 4.8, rotation: 270 }
  ];

  // Emprise au sol (largeur selon l'orientation, profondeur sur le cote) tiree des
  // modeles 3D : selection, collisions et distances suivent la forme reelle.
  function applyModelFootprints() {
    Object.keys(ITEM_VARIANTS).forEach(function (variantId) {
      const variant = ITEM_VARIANTS[variantId];
      const model = getVariantModel(variantId, variant);
      variant.width = Math.max(0.12, Number(model.width.toFixed(2)));
      variant.depth = Math.max(0.12, Number(model.depth.toFixed(2)));
    });
  }

  function getVariantModel(variantId, variant) {
    return StudioModels.buildModel(getVariantVisualKind(variantId, variant.family), variantId, variant);
  }

  // Assise sur laquelle se trouve un sujet (a moins de 45 cm de son centre).
  function findSeatUnder(subject, items) {
    let best = null;
    items.forEach(function (other) {
      const seatZ = StudioModels.seatHeights[other.variantId];
      if (!seatZ || other === subject) return;
      const distance = Math.hypot(other.x - subject.x, other.y - subject.y);
      if (distance <= 0.45 && (!best || distance < best.distance)) {
        best = { item: other, seatZ: seatZ, distance: distance };
      }
    });
    return best;
  }

  function getItemModelInstances(items) {
    return items.map(function (item) {
      const variant = ITEM_VARIANTS[item.variantId] || item;
      if (item.family === "subject") {
        const seat = findSeatUnder(item, items);
        if (seat) {
          // Sujet assis : place sur l'assise et tourne vers sa face avant.
          const front = StudioModels.seatFront[seat.item.variantId];
          const rotation = typeof front === "number"
            ? degreesToRadians(seat.item.rotation) + front - Math.PI
            : degreesToRadians(item.rotation);
          const back = typeof front === "number" ? 0.08 : 0;
          return {
            model: StudioModels.buildModel(getVariantVisualKind(item.variantId, item.family), item.variantId, variant, { seatZ: seat.seatZ }),
            x: seat.item.x - Math.cos(rotation) * -back,
            y: seat.item.y - Math.sin(rotation) * -back,
            rotation: rotation
          };
        }
      }
      return {
        model: getVariantModel(item.variantId, variant),
        x: item.x,
        y: item.y,
        rotation: degreesToRadians(item.rotation)
      };
    });
  }

  function init() {
    applyModelFootprints();
    renderColorSwatches(refs.floorMenuSwatches, FLOOR_COLORS, "floor");
    renderColorSwatches(refs.backdropMenuSwatches, BACKDROP_COLORS, "backdrop");
    bindEvents();
    applyLanguage(state.language, false);

    let migrateLegacyScene = false;
    const openProjectsOnLaunch = new URLSearchParams(window.location.search).get("view") === "projects";
    const requestedProject = new URLSearchParams(window.location.search).get("project");
    const requestedEntry = requestedProject ? readProjects().find(function (entry) { return entry.id === requestedProject; }) : null;
    if (requestedEntry && applyProject(requestedEntry)) {
      renderAll();
    } else if (launchOptions.preset && findPreset(launchOptions.preset)) {
      loadPreset(launchOptions.preset);
      startProject(getLocalizedPresetName(findPreset(launchOptions.preset)));
    } else {
      migrateLegacyScene = restoreSavedScene();
    }
    history.current = snapshotScene();
    syncHistoryUi();
    if (migrateLegacyScene) saveCurrentProject();
    // Le preset ou le plateau demande dans l'adresse ne doit pas revenir au rechargement.
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has("preset") || url.searchParams.has("project") || url.searchParams.has("view")) {
        ["preset", "project", "view"].forEach(function (key) { url.searchParams.delete(key); });
        window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      }
    } catch (error) {
      // Adresse non modifiable : sans consequence.
    }
    syncProjectUi();
    bindInstallPrompt();
    void loadSceneFromLink();
    if (openProjectsOnLaunch) openProjectsDialog();
    else if (!hasFlag(STORAGE_KEY_ONBOARDED) && !readProjects().length && !/scene=/.test(window.location.hash || "")) openOnboarding();
    hintsReady = true;


    // Les etiquettes du canvas utilisent la police de l'interface : on redessine
    // une fois les polices chargees pour que leur largeur soit mesuree correctement.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(renderAll);
    }
  }

  function bindPress(button, handler) {
    if (!button) return;

    let touchGesture = null;
    let suppressClick = false;

    button.addEventListener("pointerdown", function (event) {
      if (event.pointerType === "mouse") return;
      touchGesture = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        moved: false
      };
    });

    button.addEventListener("pointermove", function (event) {
      if (!touchGesture || event.pointerId !== touchGesture.pointerId) return;
      if (Math.hypot(event.clientX - touchGesture.startX, event.clientY - touchGesture.startY) > 10) {
        touchGesture.moved = true;
      }
    });

    button.addEventListener("pointerup", function (event) {
      if (!touchGesture || event.pointerId !== touchGesture.pointerId) return;
      const shouldHandle = !touchGesture.moved;
      touchGesture = null;
      if (!shouldHandle) return;
      suppressClick = true;
      event.preventDefault();
      event.stopPropagation();
      handler(event);
    });

    button.addEventListener("pointercancel", function () {
      touchGesture = null;
      suppressClick = false;
    });

    button.addEventListener("click", function (event) {
      if (suppressClick) {
        suppressClick = false;
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      handler(event);
    });
  }

  function bindEvents() {
    refs.menuTriggers.forEach(function (trigger) {
      bindPress(trigger, function (event) {
        if (event) event.stopPropagation();
        const id = trigger.getAttribute("data-menu-trigger");
        toggleMenu(id);
      });
    });

    refs.menuPanels.forEach(function (panel) {
      panel.addEventListener("click", function (event) {
        event.stopPropagation();
      });
    });

    if (refs.projectFileInput) {
      refs.projectFileInput.addEventListener("change", function () {
        const file = refs.projectFileInput.files && refs.projectFileInput.files[0];
        refs.projectFileInput.value = "";
        if (file) void openProjectFile(file);
      });
    }
    // Glisser un fichier projet sur le plateau l'ouvre aussi.
    if (refs.stageCanvasWrap) {
      refs.stageCanvasWrap.addEventListener("dragover", function (event) {
        if (event.dataTransfer && Array.from(event.dataTransfer.types || []).includes("Files")) event.preventDefault();
      });
      refs.stageCanvasWrap.addEventListener("drop", function (event) {
        const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
        if (!file) return;
        event.preventDefault();
        void openProjectFile(file);
      });
    }
    if (refs.onboardingDialog) {
      refs.onboardingDialog.addEventListener("close", markOnboarded);
    }
    if (refs.onboardingPreset) {
      refs.onboardingPreset.addEventListener("click", function (event) {
        event.stopPropagation();
        refs.onboardingDialog.close();
        toggleMenu("presets");
      });
    }

    [refs.onboardingDialog, refs.projectsDialog, refs.sheetDialog].forEach(function (dialog) {
      if (!dialog) return;
      dialog.addEventListener("click", function (event) {
        if (event.target === dialog || event.target.closest("[data-dialog-close]")) dialog.close();
      });
    });
    if (refs.projectsList) {
      refs.projectsList.addEventListener("click", function (event) {
        const open = event.target.closest("[data-project-open]");
        const rename = event.target.closest("[data-project-rename]");
        const remove = event.target.closest("[data-project-delete]");
        if (open) {
          if (openProjectById(open.getAttribute("data-project-open"))) refs.projectsDialog.close();
        } else if (rename) {
          renameProject(rename.getAttribute("data-project-rename"));
        } else if (remove) {
          deleteProject(remove.getAttribute("data-project-delete"));
        }
      });
    }
    if (refs.projectsNewButton) {
      refs.projectsNewButton.addEventListener("click", function () {
        refs.projectsDialog.close();
        createNewProject();
      });
    }
    if (refs.projectTitle) {
      refs.projectTitle.addEventListener("click", function () {
        renameProject(project.id);
      });
    }
    if (refs.shareButton) {
      refs.shareButton.addEventListener("click", function () {
        void shareScene();
      });
    }
    if (refs.sheetPrintButton) {
      refs.sheetPrintButton.addEventListener("click", printSetSheet);
    }
    window.addEventListener("pagehide", function () {
      flushHistory();
      flushProjectSave();
    });

    if (refs.studioBadge) refs.studioBadge.addEventListener("click", openStudioDialog);
    bindRenderMonitor();
    if (refs.lightViewToggle) refs.lightViewToggle.addEventListener("click", toggleLightView);
    if (refs.lightContoursToggle) refs.lightContoursToggle.addEventListener("click", toggleLightContours);

    if (refs.gearDialog) {
      refs.gearDialog.addEventListener("click", function (event) {
        // Clic sur le voile (hors contenu) ou sur un bouton Fermer.
        if (event.target === refs.gearDialog || event.target.closest("[data-gear-close]")) refs.gearDialog.close();
      });
    }
    if (refs.gearCopyButton) {
      refs.gearCopyButton.addEventListener("click", async function () {
        try {
          await navigator.clipboard.writeText(buildGearListText());
          refs.gearCopyButton.textContent = getUiCopy("gearCopied");
        } catch (error) {
          window.prompt(getUiCopy("gearTitle"), buildGearListText());
        }
      });
    }
    window.addEventListener("beforeprint", renderPrintGearList);
    if (refs.undoButton) refs.undoButton.addEventListener("click", undoScene);
    if (refs.redoButton) refs.redoButton.addEventListener("click", redoScene);
    if (refs.toast) {
      refs.toast.addEventListener("click", function (event) {
        if (event.target.closest("[data-toast-undo]")) {
          undoScene();
          hideToast();
        }
      });
    }
    if (refs.emptyPresetButton) {
      refs.emptyPresetButton.addEventListener("click", function (event) {
        event.stopPropagation();
        toggleMenu("presets");
      });
    }
    if (refs.emptyLibraryButton) {
      refs.emptyLibraryButton.addEventListener("click", function () {
        if (isCompactLibraryViewport() && state.libraryCollapsed) {
          state.libraryCollapsed = false;
          renderAll();
        }
        const search = document.querySelector(".search-field input");
        if (search) search.focus();
      });
    }

    refs.menuActions.forEach(function (button) {
      button.addEventListener("click", function () {
        const action = button.getAttribute("data-menu-action");
        closeMenus();
        if (action === "reset") handleReset();
        if (action === "share-link") void copyShareLink();
        if (action === "share") void shareScene();
        if (action === "projects") openProjectsDialog();
        if (action === "new-project") createNewProject();
        if (action === "sheet") openSetSheet();
        if (action === "install") void promptInstall();
        if (action === "onboarding") openOnboarding();
        if (action === "save-project") saveProjectFile();
        if (action === "open-project" && refs.projectFileInput) refs.projectFileInput.click();
        if (action === "gear-list") openGearList();
        if (action === "copy-image") void copyImage();
        if (action === "export-png") exportPng();
        if (action === "export-pdf") exportPdf();
        if (action === "print") printPlan();
      });
    });

    if (refs.presetMenuList) {
      refs.presetMenuList.addEventListener("click", function (event) {
        const button = event.target.closest("[data-preset-id]");
        if (!button) return;
        const presetId = button.getAttribute("data-preset-id");
        const preset = findPreset(presetId);
        flushHistory();
        flushProjectSave();
        loadPreset(presetId);
        if (preset) startProject(getLocalizedPresetName(preset));
        rememberCurrentProject(null);
        resetHistoryToCurrent();
        closeMenus();
      });
    }

    if (refs.languageMenuList) {
      refs.languageMenuList.addEventListener("click", function (event) {
        const button = event.target.closest("[data-language-id]");
        if (!button) return;
        applyLanguage(button.getAttribute("data-language-id"));
        closeMenus();
      });
    }

    [refs.floorMenuSwatches, refs.backdropMenuSwatches].forEach(function (container) {
      container.addEventListener("click", function (event) {
        const button = event.target.closest("[data-color-id]");
        if (!button) return;
        const id = button.getAttribute("data-color-id");
        const kind = button.getAttribute("data-color-kind");
        if (kind === "floor") state.floorId = id;
        if (kind === "backdrop") state.backdropId = id;
        renderAll();
      });
    });

    refs.categoryTabs.addEventListener("click", function (event) {
      const button = event.target.closest("[data-category-id]");
      if (!button) return;
      state.activeCategoryId = button.getAttribute("data-category-id");
      renderCategoryTabs();
      renderPalette();
    });

    if (refs.librarySearch) {
      refs.librarySearch.addEventListener("input", function (event) {
        state.paletteQuery = String(event.target.value || "").trim().toLowerCase();
        renderPalette();
      });
    }

    refs.palettePanel.addEventListener("click", function (event) {
      const button = event.target.closest("[data-variant-id]");
      if (!button) return;
      addItem(button.getAttribute("data-variant-id"));
      // Sur ecran compact, on referme la bibliotheque pour montrer l'element ajoute.
      if (isCompactLibraryViewport()) {
        state.libraryCollapsed = true;
        renderAll();
      }
    });

    if (refs.actionSavePreset) {
      bindPress(refs.actionSavePreset, function (event) {
        event.preventDefault();
        event.stopPropagation();
        saveCurrentPreset();
      });
    }

    [refs.viewPlanToggle, refs.viewIsoToggle].forEach(function (button) {
      if (!button) return;
      bindPress(button, function () {
        const viewId = button.getAttribute("data-stage-view-toggle");
        setPrimaryView(viewId);
      });
    });

    [refs.planViewPane, refs.isoViewPane].forEach(function (pane) {
      if (!pane) return;
      pane.addEventListener("click", function () {
        if (pane.classList.contains("is-main")) return;
        setPrimaryView(pane.getAttribute("data-stage-view-pane"));
      });
      pane.addEventListener("keydown", handleStageViewPaneKeydown);
    });

    if (refs.isoZoomOut) {
      refs.isoZoomOut.addEventListener("click", function () {
        setIsoZoom(state.isoZoom - 0.15);
      });
    }

    if (refs.planZoomOut) {
      refs.planZoomOut.addEventListener("click", function () {
        setPlanZoom(state.planZoom - 0.15);
      });
    }

    if (refs.planZoomReset) {
      refs.planZoomReset.addEventListener("click", function () {
        resetPlanZoom();
      });
    }

    if (refs.planZoomIn) {
      refs.planZoomIn.addEventListener("click", function () {
        setPlanZoom(state.planZoom + 0.15);
      });
    }

    if (refs.isoZoomReset) {
      refs.isoZoomReset.addEventListener("click", function () {
        setIsoZoom(1);
      });
    }

    if (refs.isoZoomIn) {
      refs.isoZoomIn.addEventListener("click", function () {
        setIsoZoom(state.isoZoom + 0.15);
      });
    }

    if (refs.measureToggle) {
      bindPress(refs.measureToggle, function () {
        toggleMeasurementMode();
      });
    }

    if (refs.libraryToggle) {
      bindPress(refs.libraryToggle, function () {
        toggleLibraryPanel();
      });
    }

    if (refs.libraryClose) {
      bindPress(refs.libraryClose, function () {
        closeLibraryPanel();
      });
    }

    if (refs.libraryBackdrop) {
      refs.libraryBackdrop.addEventListener("click", function () {
        closeLibraryPanel();
      });
    }

    refs.selectionPanel.addEventListener("input", handleSelectionInput);
    refs.selectionPanel.addEventListener("click", handleSelectionClick);
    // En quittant un champ, il reprend la valeur retenue (arrondie, bornee au studio).
    refs.selectionPanel.addEventListener("focusout", function () {
      window.setTimeout(updateSelectionPanel, 0);
    });

    refs.planCanvas.addEventListener("pointerdown", handlePointerDown);
    refs.planCanvas.addEventListener("pointermove", handlePointerMove);
    refs.planCanvas.addEventListener("pointerup", handlePointerUp);
    refs.planCanvas.addEventListener("pointercancel", handlePointerUp);
    refs.planCanvas.addEventListener("pointerleave", handlePointerLeave);
    refs.planCanvas.addEventListener("wheel", handlePlanWheel, { passive: false });
    refs.isoCanvas.addEventListener("pointerdown", handleIsoPointerDown);
    refs.isoCanvas.addEventListener("pointermove", handleIsoPointerMove);
    refs.isoCanvas.addEventListener("pointerup", handleIsoPointerUp);
    refs.isoCanvas.addEventListener("pointercancel", handleIsoPointerUp);
    refs.isoCanvas.addEventListener("pointerleave", handleIsoPointerLeave);
    refs.isoCanvas.addEventListener("wheel", handleIsoWheel, { passive: false });

    document.addEventListener("click", function () {
      closeMenus();
    });

    if (refs.insetToggle) {
      refs.insetToggle.addEventListener("click", function (event) {
        event.stopPropagation();
        setInsetCollapsed(!state.insetCollapsed);
      });
    }

    window.addEventListener("resize", renderAll);
    window.addEventListener("beforeprint", function () {
      // A l'impression la vignette est masquee : le plan reprend toute la surface.
      state.planRegion = null;
      drawPlanView();
    });
    window.addEventListener("afterprint", renderAll);
    window.addEventListener("keydown", handleKeydown);
  }
  function toggleMenu(id) {
    state.openMenu = state.openMenu === id ? null : id;
    syncMenus();
  }

  function closeMenus() {
    if (!state.openMenu) return;
    state.openMenu = null;
    syncMenus();
  }

  function syncMenus() {
    refs.menus.forEach(function (menu) {
      const isOpen = menu.getAttribute("data-menu") === state.openMenu;
      menu.classList.toggle("open", isOpen);
      const panel = menu.querySelector(".menu-panel");
      if (!panel) return;
      if (isOpen) {
        fitMenuPanelToViewport(panel);
      } else {
        panel.style.removeProperty("transform");
        panel.style.removeProperty("max-height");
      }
    });
  }

  // Garde un menu deroulant entierement visible : decalage horizontal si le panneau
  // depasse l'ecran, hauteur bornee au bas de la fenetre (le contenu defile).
  function fitMenuPanelToViewport(panel) {
    const margin = 12;
    panel.style.removeProperty("transform");
    panel.style.removeProperty("max-height");
    const rect = panel.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight;
    let shift = 0;
    if (rect.right > viewportWidth - margin) {
      shift = viewportWidth - margin - rect.right;
    }
    if (rect.left + shift < margin) {
      shift = margin - rect.left;
    }
    if (shift) panel.style.transform = `translateX(${Math.round(shift)}px)`;
    const available = Math.floor(viewportHeight - rect.top - margin);
    if (available > 120 && rect.height > available) {
      panel.style.maxHeight = `${available}px`;
      panel.style.overflowY = "auto";
    }
  }

  function renderCategoryTabs() {
    refs.categoryTabs.innerHTML = PALETTE_CATEGORIES.map(function (category) {
      const label = getLocalizedPaletteCategoryLabel(category);
      return `
        <button class="category-tab${category.id === state.activeCategoryId ? " active" : ""}" type="button" data-category-id="${category.id}">
          ${escapeHtml(label)}
        </button>
      `;
    }).join("");
  }

  function matchesPaletteQuery(variantId, variant, groupCopy) {
    if (!state.paletteQuery) return true;
    const copy = getLocalizedVariantCopy(variantId, variant);
    const terms = [
      copy.type,
      copy.short,
      copy.size,
      copy.height,
      groupCopy.title,
      groupCopy.description,
      variant.family,
      variant.description
    ].join(" ").toLowerCase();
    return terms.indexOf(state.paletteQuery) !== -1;
  }

  function renderPalette() {
    const activeCategory = PALETTE_CATEGORIES.find(function (entry) {
      return entry.id === state.activeCategoryId;
    }) || PALETTE_CATEGORIES[0];
    const categories = state.paletteQuery ? PALETTE_CATEGORIES : [activeCategory];

    const sections = categories.reduce(function (allSections, category) {
      category.groups.forEach(function (group, groupIndex) {
        const groupCopy = getLocalizedPaletteGroupCopy(category.id, groupIndex, group);
        const visibleVariants = group.variants.filter(function (variantId) {
          const variant = ITEM_VARIANTS[variantId];
          return variant && matchesPaletteQuery(variantId, variant, groupCopy);
        });

        if (!visibleVariants.length) return;

        allSections.push(`
          <section class="palette-group">
            <div class="palette-head">
              <h3>${escapeHtml(groupCopy.title)}</h3>
              <p>${escapeHtml(groupCopy.description)}</p>
            </div>
            <div class="variant-grid">
              ${visibleVariants.map(function (variantId) {
                const variant = ITEM_VARIANTS[variantId];
                const copy = getLocalizedVariantCopy(variantId, variant);
                return `
                  <button class="variant-btn" type="button" data-variant-id="${variantId}">
                    ${getVariantPreviewMarkup(variantId, variant)}
                    <span class="variant-copy">
                      <strong>${escapeHtml(copy.type || copy.short)}</strong>
                      <span class="variant-meta">${escapeHtml(isolateNumbers([copy.short !== copy.type ? copy.short : "", copy.size].filter(Boolean).join(" · ")))}</span>
                      <span class="variant-meta">${escapeHtml(isolateNumbers(copy.height))}</span>
                    </span>
                  </button>
                `;
              }).join("")}
            </div>
          </section>
        `);
      });
      return allSections;
    }, []);

    refs.palettePanel.innerHTML = sections.length ? sections.join("") : `<div class="palette-empty">${escapeHtml(getUiCopy("searchEmpty"))}</div>`;
  }

  function getVariantVisualKind(variantId, family) {
    if (variantId === "obj-box-black" || variantId === "obj-box-white" || variantId === "obj-box-black-long") return "object-box";
    if (variantId === "obj-table-product") return "product-table";
    if (variantId === "obj-window") return "window";
    if (variantId === "obj-sheet") return "flat-panel";
    if (variantId === "obj-board-white" || variantId === "obj-card-black") return "leaning-board";
    if (variantId === "obj-lamp") return "desk-lamp";
    if (variantId.indexOf("softbox-octa") === 0) return "softbox-octa";
    if (variantId.indexOf("softbox-parabolic") === 0) return "softbox-parabolic";
    if (variantId.indexOf("softbox-rect") === 0) return "softbox-rect";
    if (variantId.indexOf("led-panel-") === 0) return "led-panel";
    if (variantId.indexOf("strip-") === 0) return "striplight";
    if (variantId.indexOf("tube-") === 0) return "tube";
    if (variantId.indexOf("umbrella-") === 0) return "umbrella";
    if (variantId.indexOf("lantern-") === 0) return "lantern";
    if (variantId.indexOf("beauty-dish-") === 0) return "beauty-dish";
    if (variantId.indexOf("ringlight-") === 0 || variantId === "ringflash") return "ringlight";
    if (variantId === "speedlight") return "speedlight";
    if (variantId.indexOf("flash-") === 0 || variantId.indexOf("tungsten-") === 0) return "spot-head";
    if (variantId.indexOf("flash-head-") === 0 || variantId.indexOf("cob-led-") === 0 || variantId.indexOf("hmi-") === 0 || variantId.indexOf("fresnel-") === 0) return "spot-head";
    if (variantId.indexOf("projector-") === 0) return "spot-projector";
    if (variantId === "reflector-panel") return "flat-panel";
    if (variantId.indexOf("reflector-") === 0) return "reflector-disc";
    if (variantId.indexOf("flag-") === 0 || variantId.indexOf("cutter-") === 0 || variantId.indexOf("floppy-") === 0 || variantId.indexOf("scrim-") === 0) return "flag";
    if (variantId.indexOf("diffusion-") === 0 || variantId.indexOf("vflat-") === 0 || variantId.indexOf("foamcore-") === 0 || variantId.indexOf("negfill-") === 0) return "flat-panel";
    if (variantId.indexOf("camera-") === 0) return "camera";
    if (variantId.indexOf("subject-") === 0) return "subject";
    if (variantId.indexOf("stool-") === 0 || variantId.indexOf("ottoman-") === 0) return "stool";
    if (variantId.indexOf("chair-director") === 0) return "director-chair";
    if (variantId.indexOf("chair-") === 0) return "chair";
    if (variantId.indexOf("armchair-") === 0) return "armchair";
    if (variantId.indexOf("bench-") === 0) return "bench";
    if (variantId.indexOf("sofa-") === 0) return "sofa";
    if (variantId.indexOf("table-round") === 0) return "round-table";
    if (variantId.indexOf("table-") === 0) return "table";
    if (variantId.indexOf("desk-") === 0) return "desk";
    if (variantId.indexOf("makeup-station") === 0) return "makeup-station";
    if (variantId.indexOf("cube-") === 0) return "block";
    if (variantId.indexOf("applebox-") === 0) return "applebox";
    if (variantId.indexOf("sandbag-") === 0) return "sandbag";
    if (variantId.indexOf("cart-") === 0) return "cart";
    if (variantId.indexOf("ladder-") === 0) return "ladder";
    if (variantId.indexOf("mirror-") === 0) return "mirror";
    if (variantId.indexOf("tether-") === 0) return "tether-station";
    if (variantId.indexOf("monitor-") === 0) return "monitor-station";
    if (variantId.indexOf("dimmer-") === 0) return "dimmer-desk";
    if (variantId.indexOf("cstand-arm") === 0) return "cstand-arm";
    if (variantId.indexOf("cstand-") === 0) return "cstand";
    if (variantId.indexOf("combo-") === 0) return "combo-stand";
    if (variantId.indexOf("roller-") === 0) return "roller-stand";
    if (variantId.indexOf("boom-") === 0) return "boom-stand";
    if (variantId.indexOf("power-pack") === 0) return "power-pack";
    if (family === "camera") return "camera";
    if (family === "softbox") return "softbox-rect";
    if (family === "striplight") return "striplight";
    if (family === "reflector") return "spot-head";
    if (family === "flag") return "flag";
    if (family === "vflat") return "flat-panel";
    if (family === "stool") return "stool";
    if (family === "table") return "table";
    if (family === "stand") return "stand";
    return "block";
  }

  function isEmitterVisualKind(kind) {
    return [
      "softbox-octa",
      "softbox-parabolic",
      "softbox-rect",
      "led-panel",
      "striplight",
      "tube",
      "umbrella",
      "lantern",
      "ringlight",
      "beauty-dish",
      "spot-head",
      "speedlight",
      "spot-projector",
      "window",
      "desk-lamp"
    ].indexOf(kind) !== -1;
  }

  function getDefaultPowerPercent(kind) {
    if (kind === "tube") return 55;
    if (kind === "led-panel" || kind === "ringlight") return 60;
    if (kind === "umbrella" || kind === "lantern") return 68;
    if (kind === "softbox-octa" || kind === "softbox-rect" || kind === "softbox-parabolic") return 72;
    if (kind === "striplight") return 74;
    if (kind === "beauty-dish") return 78;
    if (kind === "spot-head") return 80;
    if (kind === "speedlight") return 70;
    if (kind === "spot-projector") return 84;
    if (kind === "window") return 75;
    if (kind === "desk-lamp") return 40;
    return 70;
  }

  function isLightEmitter(item) {
    if (!item) return false;
    return isEmitterVisualKind(getVariantVisualKind(item.variantId, item.family));
  }

  function clampPowerPercent(value) {
    return clamp(value, 10, 100);
  }

  function formatPowerLabel(value) {
    return `${Math.round(clampPowerPercent(value))}%`;
  }

  function formatFStopLabel(value) {
    return `f/${Math.max(0.7, value).toFixed(1)}`;
  }

  function getNearestEmitter(sourceItem) {
    const matches = state.items.filter(function (item) {
      return item.id !== sourceItem.id && isLightEmitter(item);
    });

    if (!matches.length) return null;

    return matches.reduce(function (closest, item) {
      if (!closest) return item;
      return distanceBetweenItems(sourceItem, item) < distanceBetweenItems(sourceItem, closest) ? item : closest;
    }, null);
  }

  function getLightGuideNumber(item) {
    const kind = getVariantVisualKind(item.variantId, item.family);
    if (kind === "tube") return 6.3;
    if (kind === "led-panel") return 7.8;
    if (kind === "ringlight") return 8.6;
    if (kind === "umbrella") return 10.8;
    if (kind === "lantern") return 8.8;
    if (kind === "softbox-octa" || kind === "softbox-rect") return 11.6;
    if (kind === "softbox-parabolic") return 12.8;
    if (kind === "striplight") return 12.2;
    if (kind === "beauty-dish") return 15.2;
    if (kind === "spot-head") return 16.4;
    if (kind === "spot-projector") return 18.8;
    return 11;
  }

  function getLightEstimation(lightItem, subjectItem) {
    if (!isLightEmitter(lightItem) || !subjectItem) return null;
    const distance = Math.max(0.35, distanceBetweenItems(lightItem, subjectItem));
    const angle = getAngleToTarget(lightItem, subjectItem);
    const aimFactor = Math.max(0.18, Math.cos(degreesToRadians(Math.min(angle, 89))));
    const power = clampPowerPercent(typeof lightItem.power === "number" ? lightItem.power : getDefaultPowerPercent(getVariantVisualKind(lightItem.variantId, lightItem.family)));
    const guideNumber = getLightGuideNumber(lightItem);
    const fStop = (guideNumber * Math.sqrt(power / 100) * Math.sqrt(aimFactor)) / distance;
    return {
      distance: distance,
      angle: angle,
      power: power,
      fStop: Math.max(0.7, fStop)
    };
  }

  function getVariantPreviewMarkup(variantId, variant) {
    const title = escapeHtml(getLocalizedVariantTitle(variantId, variant));
    const kind = getVariantVisualKind(variantId, variant.family);
    const ratio = Math.min(3, Math.max(1, window.devicePixelRatio || 1) * 1.5);
    const src = StudioModels.thumbnail(kind, variantId, variant, 150, 92, ratio);
    return `
      <span class="variant-preview" aria-hidden="true">
        <img class="variant-img" src="${src}" alt="" width="150" height="92" draggable="false" data-title="${title}">
      </span>
    `;
  }

  function renderColorSwatches(container, palette, kind) {
    container.innerHTML = palette.map(function (entry) {
      const label = getLocalizedColorLabel(entry);
      return `
        <button class="menu-swatch" type="button" data-color-kind="${kind}" data-color-id="${entry.id}">
          <span class="menu-swatch-chip" style="background:${entry.color}"></span>
          <strong>${escapeHtml(label)}</strong>
        </button>
      `;
    }).join("");
  }

  function updateColorSwatchState() {
    document.querySelectorAll('[data-color-kind="floor"]').forEach(function (button) {
      button.classList.toggle("active", button.getAttribute("data-color-id") === state.floorId);
    });
    document.querySelectorAll('[data-color-kind="backdrop"]').forEach(function (button) {
      button.classList.toggle("active", button.getAttribute("data-color-id") === state.backdropId);
    });
  }

  function normalizeCustomPreset(input) {
    const preset = input && typeof input === "object" ? input : {};
    const items = Array.isArray(preset.items) ? preset.items : [];
    return {
      id: String(preset.id || ""),
      name: String(preset.name || "").trim(),
      floorId: String(preset.floorId || FLOOR_COLORS[0].id),
      backdropId: String(preset.backdropId || BACKDROP_COLORS[3].id),
      items: items.map(function (entry) {
        return {
          variantId: String(entry.variantId || ""),
          x: typeof entry.x === "number" ? entry.x : 0,
          y: typeof entry.y === "number" ? entry.y : 0,
          rotation: typeof entry.rotation === "number" ? entry.rotation : 0,
          label: typeof entry.label === "string" ? entry.label : "",
          power: typeof entry.power === "number" ? clampPowerPercent(entry.power) : null
        };
      }).filter(function (entry) {
        return entry.variantId && ITEM_VARIANTS[entry.variantId];
      }),
      isCustom: true
    };
  }

  function loadCustomPresets() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY_CUSTOM_PRESETS);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.map(normalizeCustomPreset).filter(function (preset) {
        return preset.id && preset.name && preset.items.length;
      });
    } catch (error) {
      return [];
    }
  }

  function persistCustomPresets() {
    try {
      window.localStorage.setItem(STORAGE_KEY_CUSTOM_PRESETS, JSON.stringify(state.customPresets.map(function (preset) {
        return {
          id: preset.id,
          name: preset.name,
          floorId: preset.floorId,
          backdropId: preset.backdropId,
          items: preset.items
        };
      })));
    } catch (error) {
      // Ignore storage access issues.
    }
  }

  function slugifyPresetName(name) {
    return String(name || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || `preset-${Date.now()}`;
  }

  function buildDynamicPresetSummary(preset) {
    const labels = [];
    const seen = new Set();

    preset.items.forEach(function (entry) {
      const variant = ITEM_VARIANTS[entry.variantId];
      if (!variant || variant.family === "subject") return;
      const label = getLocalizedVariantTitle(entry.variantId, variant);
      if (seen.has(label)) return;
      seen.add(label);
      labels.push(label);
    });

    const itemWord = preset.items.length === 1 ? t("status.itemSingular") : t("status.itemPlural");
    const countLabel = `${preset.items.length} ${itemWord}`;
    const visible = labels.slice(0, 3);
    const suffix = labels.length > 3 ? ` +${labels.length - 3}` : "";
    if (!visible.length) return countLabel;
    return `${countLabel} · ${formatLocalizedList(visible)}${suffix}`.trim();
  }

  function serializeCurrentPreset(name) {
    return normalizeCustomPreset({
      id: `custom-${slugifyPresetName(name)}`,
      name: name,
      floorId: state.floorId,
      backdropId: state.backdropId,
      items: state.items.map(function (item) {
        return {
          variantId: item.variantId,
          x: Number(item.x.toFixed(3)),
          y: Number(item.y.toFixed(3)),
          rotation: Number(item.rotation.toFixed(1)),
          label: item.label,
          power: typeof item.power === "number" ? item.power : null
        };
      }),
      studio: studioSnapshot()
    });
  }

  function saveCurrentPreset() {
    if (!state.items.length) {
      window.alert(getUiCopy("savePresetEmpty"));
      return;
    }

    const name = window.prompt(getUiCopy("savePresetPrompt"), "");
    if (name === null) return;

    const trimmed = String(name || "").trim();
    if (!trimmed) return;

    const preset = serializeCurrentPreset(trimmed);
    const existingIndex = state.customPresets.findIndex(function (entry) {
      return entry.id === preset.id;
    });

    if (existingIndex >= 0) state.customPresets.splice(existingIndex, 1, preset);
    else state.customPresets.unshift(preset);

    persistCustomPresets();
    renderPresetMenu();
    window.alert(getUiCopy("savePresetSaved", { name: trimmed }));
  }

  function getPresetCategories() {
    if (!state.customPresets.length) return STUDIO_PRESET_CATEGORIES;
    return [{
      id: "custom",
      label: getUiCopy("customPresets"),
      description: getUiCopy("customPresetsDescription"),
      presets: state.customPresets
    }].concat(STUDIO_PRESET_CATEGORIES);
  }

  function renderPresetMenu() {
    if (!refs.presetMenuList) return;
    refs.presetMenuList.innerHTML = getPresetCategories().map(function (category) {
      const categoryCopy = getLocalizedPresetCategory(category);
      return `
        <section class="preset-group">
          <div class="preset-head">
            <h3>${escapeHtml(categoryCopy.label)}</h3>
            <p>${escapeHtml(categoryCopy.description)}</p>
          </div>
          <div class="preset-list">
            ${category.presets.map(function (preset) {
              return `
                <button class="preset-item" type="button" data-preset-id="${preset.id}">
                  <em>${escapeHtml(categoryCopy.label)}</em>
                  <strong>${escapeHtml(getLocalizedPresetName(preset))}</strong>
                  <span>${escapeHtml(getLocalizedPresetSummary(preset))}</span>
                </button>
              `;
            }).join("")}
          </div>
        </section>
      `;
    }).join("");
  }

  function findPreset(presetId) {
    const categories = getPresetCategories();
    for (let i = 0; i < categories.length; i += 1) {
      const category = categories[i];
      const preset = category.presets.find(function (entry) {
        return entry.id === presetId;
      });
      if (preset) return preset;
    }
    return null;
  }
  function createPlacedItem(variantId, options) {
    const variant = ITEM_VARIANTS[variantId];
    if (!variant) return null;

    const spawn = spawnPoints[state.items.length % spawnPoints.length];
    const config = options || {};
    const kind = getVariantVisualKind(variantId, variant.family);
    const emitter = isEmitterVisualKind(kind);
    return {
      id: `item-${state.nextId++}`,
      variantId: variantId,
      family: variant.family,
      typeLabel: variant.typeLabel,
      variantLabel: variant.shortLabel,
      sizeLabel: variant.sizeLabel,
      heightLabel: variant.heightLabel,
      description: variant.description,
      width: variant.width,
      depth: variant.depth,
      height: variant.height,
      shape: variant.shape,
      label: config.label || nextLabel(variant.typeLabel),
      x: clamp(typeof config.x === "number" ? config.x : spawn.x + randomOffset(), 0.75, STUDIO.width - 0.75),
      y: clamp(typeof config.y === "number" ? config.y : spawn.y + randomOffset(), 1.0, STUDIO.depth - 0.5),
      rotation: normalizeDegrees(typeof config.rotation === "number" ? config.rotation : defaultRotation(variant.family)),
      power: emitter ? clampPowerPercent(typeof config.power === "number" ? config.power : getDefaultPowerPercent(kind)) : null
    };
  }

  function loadPreset(presetId) {
    const preset = findPreset(presetId);
    if (!preset) return;

    applyStudio(null);
    state.floorId = preset.floorId || FLOOR_COLORS[0].id;
    state.backdropId = preset.backdropId || BACKDROP_COLORS[3].id;
    state.items = [];
    state.selectedId = null;
    state.interaction = null;
    state.nextId = 1;

    preset.items.forEach(function (entry) {
      const item = createPlacedItem(entry.variantId, entry);
      if (item) state.items.push(item);
    });

    state.selectedId = state.items[0] ? state.items[0].id : null;
    renderAll();
  }

  function addItem(variantId) {
    const item = createPlacedItem(variantId);
    if (!item) return;

    state.items.push(item);
    state.selectedId = item.id;
    renderAll();
  }
  function defaultRotation(family) {
    if (family === "softbox") return 45;
    if (family === "striplight") return 90;
    if (family === "reflector") return 90;
    if (family === "flag") return 90;
    if (family === "vflat") return 90;
    if (family === "stand") return 90;
    if (family === "table" || family === "stool") return 0;
    return 270;
  }

  function nextLabel(base) {
    const count = state.items.filter(function (item) {
      return item.typeLabel === base;
    }).length;
    return `${base} ${count + 1}`;
  }

  function randomOffset() {
    return (Math.random() - 0.5) * 0.28;
  }

  function handleReset() {
    if (!state.items.length && state.floorId === FLOOR_COLORS[0].id && state.backdropId === BACKDROP_COLORS[3].id) return;
    flushHistory();
    state.floorId = FLOOR_COLORS[0].id;
    state.backdropId = BACKDROP_COLORS[3].id;
    state.items = [];
    state.selectedId = null;
    state.interaction = null;
    renderAll();
    flushHistory();
    showToast(getUiCopy("toastReset"), true);
  }

  function handleSelectionInput(event) {
    const item = getSelectedItem();
    if (!item) return;
    const field = event.target.getAttribute("data-field");
    if (!field) return;
    const value = parseFloat(event.target.value);
    if (Number.isNaN(value)) return;

    if (field === "x" || field === "y") {
      item[field] = clampItemPosition(item, field, value);
    } else if (field === "rotation") {
      item.rotation = normalizeDegrees(value);
    } else if (field === "power" && isLightEmitter(item)) {
      item.power = clampPowerPercent(value);
    }

    renderAll();
  }

  function handleSelectionClick(event) {
    const action = event.target.getAttribute("data-action");
    if (action !== "delete") return;
    deleteSelectedItem();
  }

  function distanceBetweenItems(a, b) {
    if (!a || !b) return 0;
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt((dx * dx) + (dy * dy));
  }

  function getNearestItemByFamily(sourceItem, family) {
    const matches = state.items.filter(function (item) {
      return item.id !== sourceItem.id && item.family === family;
    });

    if (!matches.length) return null;

    return matches.reduce(function (closest, item) {
      if (!closest) return item;
      return distanceBetweenItems(sourceItem, item) < distanceBetweenItems(sourceItem, closest) ? item : closest;
    }, null);
  }

  function formatDistanceLabel(distance) {
    if (distance < 1) return `${Math.round(distance * 100)} cm`;
    return `${distance.toFixed(distance < 10 ? 2 : 1)} m`;
  }

  function formatAngleLabel(angle) {
    return `${Math.round(normalizeDegrees(angle))}°`;
  }

  function getAngleToTarget(sourceItem, targetItem) {
    const bearing = normalizeDegrees(radiansToDegrees(Math.atan2(targetItem.y - sourceItem.y, targetItem.x - sourceItem.x)));
    const diff = Math.abs(normalizeDegrees(bearing) - normalizeDegrees(sourceItem.rotation));
    return diff > 180 ? 360 - diff : diff;
  }

  function getBackdropDistance(item) {
    return Math.max(0, item.y - STUDIO.backdropDepth);
  }

  function getBackdropMeasureY(item) {
    return item.y <= STUDIO.backdropDepth ? item.y : STUDIO.backdropDepth;
  }

  function buildSelectionMetrics(item, copy) {
    const metrics = [{
      label: getUiCopy("metricHeight"),
      value: copy.height
    }, {
      label: getUiCopy("metricRotation"),
      value: formatAngleLabel(item.rotation)
    }];

    if (item.family === "subject") {
      const camera = getNearestItemByFamily(item, "camera");
      const mainLight = getNearestEmitter(item);
      metrics.push({
        label: getUiCopy("metricBackdropDistance"),
        value: formatDistanceLabel(getBackdropDistance(item))
      });
      if (camera) {
        metrics.push({
          label: getUiCopy("metricCameraDistance"),
          value: formatDistanceLabel(distanceBetweenItems(item, camera))
        });
      }
      if (mainLight) {
        const lightEstimate = getLightEstimation(mainLight, item);
        metrics.push({
          label: getUiCopy("metricMainLightDistance"),
          value: formatDistanceLabel(lightEstimate.distance)
        });
        metrics.push({
          label: getUiCopy("metricMainLightPower"),
          value: formatPowerLabel(lightEstimate.power)
        });
        metrics.push({
          label: getUiCopy("metricEstimatedFStop"),
          value: formatFStopLabel(lightEstimate.fStop)
        });
      }
      return metrics;
    }

    const subject = getNearestItemByFamily(item, "subject");
    if (!subject) return metrics;

    if (isLightEmitter(item)) {
      const lightEstimate = getLightEstimation(item, subject);
      metrics.push({
        label: getUiCopy("metricSubjectDistance"),
        value: formatDistanceLabel(lightEstimate.distance)
      });
      metrics.push({
        label: getUiCopy("metricLightAngle"),
        value: formatAngleLabel(lightEstimate.angle)
      });
      metrics.push({
        label: getUiCopy("metricMainLightPower"),
        value: formatPowerLabel(lightEstimate.power)
      });
      metrics.push({
        label: getUiCopy("metricEstimatedFStop"),
        value: formatFStopLabel(lightEstimate.fStop)
      });
      return metrics;
    }

    metrics.push({
      label: getUiCopy("metricSubjectDistance"),
      value: formatDistanceLabel(distanceBetweenItems(item, subject))
    });

    return metrics;
  }

  function updateSelectionPanel() {
    const item = getSelectedItem();
    if (!item) {
      refs.selectionPanel.className = "selection-panel empty is-hidden";
      refs.selectionPanel.innerHTML = "";
      refs.selectionPanel.dataset.renderKey = "";
      return;
    }

    const copy = getLocalizedVariantCopy(item.variantId, ITEM_VARIANTS[item.variantId]);
    const itemLabel = getLocalizedItemLabel(item);
    const powerMarkup = isLightEmitter(item) ? `
      <div class="selection-power">
        <label>
          <span>${escapeHtml(getUiCopy("power"))}</span>
          <span class="power-readout">${escapeHtml(formatPowerLabel(item.power))}</span>
        </label>
        <input type="range" min="10" max="100" step="5" data-field="power" value="${item.power}">
        <span class="inline-note">${escapeHtml(getUiCopy("powerHint"))}</span>
      </div>
    ` : "";
    const metricMarkup = buildSelectionMetrics(item, copy).map(function (entry) {
      return `
        <div class="metric-chip">
          <dt>${escapeHtml(entry.label)}</dt>
          <dd>${escapeHtml(isolateNumbers(entry.value))}</dd>
        </div>
      `;
    }).join("");

    refs.selectionPanel.className = "selection-panel";

    // Meme element deja affiche : mise a jour sur place, sans recreer les champs.
    // Sinon le champ en cours de saisie serait detruit a chaque frappe (perte du focus).
    const renderKey = `${item.id}|${state.language}|${powerMarkup ? 1 : 0}`;
    if (refs.selectionPanel.dataset.renderKey === renderKey) {
      const active = document.activeElement;
      refs.selectionPanel.querySelectorAll("input[data-field]").forEach(function (input) {
        if (input === active) return;
        const field = input.getAttribute("data-field");
        if (field === "x") input.value = item.x.toFixed(2);
        else if (field === "y") input.value = item.y.toFixed(2);
        else if (field === "rotation") input.value = item.rotation.toFixed(0);
        else if (field === "power") input.value = item.power;
      });
      const readout = refs.selectionPanel.querySelector(".power-readout");
      if (readout && isLightEmitter(item)) readout.textContent = formatPowerLabel(item.power);
      const title = refs.selectionPanel.querySelector(".selection-copy strong");
      if (title) title.textContent = itemLabel;
      const metrics = refs.selectionPanel.querySelector(".selection-metrics");
      if (metrics) metrics.innerHTML = metricMarkup;
      return;
    }
    refs.selectionPanel.dataset.renderKey = renderKey;
    refs.selectionPanel.innerHTML = `
      <div class="selection-head">
        <div class="selection-copy">
          <strong>${escapeHtml(itemLabel)}</strong>
          <span>${escapeHtml(copy.type)} · ${escapeHtml(copy.short)} · ${escapeHtml(isolateNumbers(copy.size))}</span>
        </div>
        <button class="delete-btn" type="button" data-action="delete" aria-label="${escapeHtml(t("stage.deleteAria"))}">
          <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5h6.6L12 4M6.8 6.8v4.4M9.2 6.8v4.4"/></svg>
          <span>${escapeHtml(t("selection.delete"))}</span>
        </button>
      </div>
      <div class="selection-grid">
        <label>${escapeHtml(getUiCopy("x"))}<input type="number" step="0.1" data-field="x" value="${item.x.toFixed(2)}"></label>
        <label>${escapeHtml(getUiCopy("y"))}<input type="number" step="0.1" data-field="y" value="${item.y.toFixed(2)}"></label>
        <label>${escapeHtml(t("selection.rotation"))}<input type="number" step="1" data-field="rotation" value="${item.rotation.toFixed(0)}"></label>
      </div>
      ${powerMarkup}
      <dl class="selection-metrics">${metricMarkup}</dl>
    `;
  }

  function updateStatus() {
    const floor = getFloorColor();
    const backdrop = getBackdropColor();
    const itemWord = state.items.length === 1 ? t("status.itemSingular") : t("status.itemPlural");
    refs.studioBadge.textContent = getUiCopy("studio", { width: STUDIO.width, depth: STUDIO.depth });
    refs.studioBadge.title = getUiCopy("studioSizeTitle");
    refs.countBadge.textContent = `${state.items.length} ${itemWord} · ${getLocalizedColorLabel(floor)} / ${getLocalizedColorLabel(backdrop)}`;
  }


  // ---------------------------------------------------------------------------
  // Aperçu de l'éclairage sur le plan et la vue 3D : pièce dans la pénombre, lumière des sources
  // (même modèle que le rendu sur le sujet, js/light-field.js)
  // ---------------------------------------------------------------------------
  const ROOM_LIGHT = 0.2;
  let lightFieldCache = null;

  function getLightField() {
    if (!state.lightView || !window.LiteLightField) return null;
    const scene = buildRenderScene(true);
    const key = JSON.stringify(scene);
    if (lightFieldCache && lightFieldCache.key === key) return lightFieldCache;
    const field = window.LiteLightField.createField(scene);
    // Éclairement → luminosité affichée : le sujet (ou la source la plus forte) donne un ton clair, sans brûler.
    // La courbe porte sur la luminance, puis la couleur est rendue à sa teinte : deux gélatines qui se croisent
    // donnent la couleur du mélange au lieu d'un blanc saturé.
    const gain = 1.5 / field.reference;
    const toneRgb = function (e) {
      const luminance = 0.2126 * e[0] + 0.7152 * e[1] + 0.0722 * e[2];
      if (luminance <= 1e-9) return [0, 0, 0];
      const scale = 1.15 * (1 - Math.exp(-luminance * gain)) / luminance;
      const rgb = [e[0] * scale, e[1] * scale, e[2] * scale];
      const peak = Math.max(rgb[0], rgb[1], rgb[2]);
      if (peak > 1) {
        // Trop fort pour l'écran : on garde la teinte en éclaircissant vers le blanc.
        const white = Math.min(1, (peak - 1) * 0.6);
        for (let k = 0; k < 3; k += 1) rgb[k] = rgb[k] / peak * (1 - white) + white;
      }
      return rgb;
    };
    lightFieldCache = {
      key: key,
      scene: scene,
      field: field,
      toneRgb: toneRgb,
      shade: function (point, normal) {
        return toneRgb(field.at(point[0], point[1], Math.max(0.01, point[2]), normal));
      }
    };
    return lightFieldCache;
  }

  // Lissage d'une grille (flou en boîte séparable, deux passes ≈ gaussien) : efface les marches des ombres.
  function smoothGrid(values, cols, rows, channels) {
    const temp = new Float32Array(values.length);
    for (let pass = 0; pass < 2; pass += 1) {
      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          for (let c = 0; c < channels; c += 1) {
            let sum = 0;
            let count = 0;
            for (let k = -1; k <= 1; k += 1) {
              const cc = col + k;
              if (cc < 0 || cc >= cols) continue;
              sum += values[(row * cols + cc) * channels + c];
              count += 1;
            }
            temp[(row * cols + col) * channels + c] = sum / count;
          }
        }
      }
      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          for (let c = 0; c < channels; c += 1) {
            let sum = 0;
            let count = 0;
            for (let k = -1; k <= 1; k += 1) {
              const rr = row + k;
              if (rr < 0 || rr >= rows) continue;
              sum += temp[(rr * cols + col) * channels + c];
              count += 1;
            }
            values[(row * cols + col) * channels + c] = sum / count;
          }
        }
      }
    }
    return values;
  }

  // Carte de lumière d'une surface plane : sol (vu de dessus) ou fond (mur du fond).
  function buildLightMap(lit, surface) {
    // Pendant un déplacement, carte deux fois moins fine pour rester fluide ; nette au relâchement.
    const coarse = Boolean(state.interaction);
    const cacheKey = surface + (coarse ? ":coarse" : "");
    lit.maps = lit.maps || {};
    if (lit.maps[cacheKey]) return lit.maps[cacheKey];
    const extentX = STUDIO.width;
    const extentY = surface === "wall" ? STUDIO.backdropHeight : STUDIO.depth;
    const cell = Math.max(0.05, Math.max(extentX, extentY) / 180) * (coarse ? 2 : 1);
    const cols = Math.max(2, Math.round(extentX / cell));
    const rows = Math.max(2, Math.round(extentY / cell));
    const values = new Float32Array(cols * rows * 3);
    const up = [0, 0, 1];
    const front = [0, 1, 0];
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const x = (col + 0.5) * extentX / cols;
        let e;
        if (surface === "wall") {
          e = lit.field.at(x, 0.02, extentY - (row + 0.5) * extentY / rows, front);
        } else {
          const y = (row + 0.5) * extentY / rows;
          // Sur le plan, la bande du fond montre l'éclairage du fond lui-même.
          e = y < STUDIO.backdropDepth && surface === "plan"
            ? lit.field.at(x, 0.02, 1.2, front)
            : lit.field.at(x, y, 0.02, up);
        }
        const index = (row * cols + col) * 3;
        values[index] = e[0];
        values[index + 1] = e[1];
        values[index + 2] = e[2];
      }
    }
    smoothGrid(values, cols, rows, 3);
    const canvas = document.createElement("canvas");
    canvas.width = cols;
    canvas.height = rows;
    const ctx = canvas.getContext("2d");
    const image = ctx.createImageData(cols, rows);
    for (let i = 0; i < cols * rows; i += 1) {
      const rgb = lit.toneRgb([values[i * 3], values[i * 3 + 1], values[i * 3 + 2]]);
      image.data[i * 4] = Math.round(255 * Math.min(1, rgb[0]));
      image.data[i * 4 + 1] = Math.round(255 * Math.min(1, rgb[1]));
      image.data[i * 4 + 2] = Math.round(255 * Math.min(1, rgb[2]));
      image.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    lit.maps[cacheKey] = canvas;
    return canvas;
  }

  // Faisceau de chaque source, vu de dessus ou en 3D : d'où part la lumière et où elle va.
  // Plus dense près de la source ; étroit pour un snoot ou une grille, large et diffus pour une boîte.
  function lightBeamShape(light, scene) {
    const subject = scene.subject;
    const toSubject = subject ? Math.hypot(subject.x - light.x, subject.y - light.y) : 2;
    const length = Math.max(0.9, Math.min(4.2, toSubject * 1.25));
    const half = Math.min(80, light.angle) * Math.PI / 180;
    const narrow = light.angle < 30;
    return {
      length: length,
      half: half,
      // Opacité au départ : un faisceau étroit est dense, une grande boîte éclaire large et doux.
      alpha: light.bounce ? 0.14 : narrow ? 0.5 : light.angle > 70 ? 0.24 : 0.34
    };
  }

  function beamColor(light, alpha) {
    const rgb = light.rgb || [1, 1, 1];
    const peak = Math.max(rgb[0], rgb[1], rgb[2], 1e-6);
    // Teinte de la source (gélatine, tungstène), éclaircie pour rester lisible sur le fond sombre.
    const channel = function (v) { return Math.round(255 * Math.pow(Math.min(1, v / peak), 1 / 2.2) * 0.85 + 38); };
    return `rgba(${channel(rgb[0])}, ${channel(rgb[1])}, ${channel(rgb[2])}, ${alpha})`;
  }

  function drawPlanBeams(ctx, metrics, lit) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    lit.field.lights.forEach(function (light) {
      const flat = Math.hypot(light.aim[0], light.aim[1]);
      if (flat < 0.05) return; // source tournée vers le bas : déjà visible sur la carte
      const shape = lightBeamShape(light, lit.scene);
      const heading = Math.atan2(light.aim[1], light.aim[0]);
      const origin = studioToPlan(light.x, light.y, metrics);
      const radius = shape.length * metrics.scale;
      const gradient = ctx.createRadialGradient(origin.x, origin.y, 0, origin.x, origin.y, radius);
      gradient.addColorStop(0, beamColor(light, shape.alpha));
      gradient.addColorStop(0.55, beamColor(light, shape.alpha * 0.35));
      gradient.addColorStop(1, beamColor(light, 0));
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.arc(origin.x, origin.y, radius, heading - shape.half, heading + shape.half);
      ctx.closePath();
      ctx.fill();
      // Bords du faisceau en trait fin, qui s'estompe : on lit sa direction et son ouverture.
      if (shape.half <= 78 * Math.PI / 180) {
        const edge = ctx.createRadialGradient(origin.x, origin.y, 0, origin.x, origin.y, radius * 0.8);
        edge.addColorStop(0, beamColor(light, 0.7));
        edge.addColorStop(1, beamColor(light, 0));
        ctx.strokeStyle = edge;
        ctx.lineWidth = Math.max(1, 1.2 * metrics.unit);
        ctx.setLineDash([4 * metrics.unit, 4 * metrics.unit]);
        [-1, 1].forEach(function (side) {
          const a = heading + side * shape.half;
          ctx.beginPath();
          ctx.moveTo(origin.x, origin.y);
          ctx.lineTo(origin.x + Math.cos(a) * radius * 0.8, origin.y + Math.sin(a) * radius * 0.8);
          ctx.stroke();
        });
        ctx.setLineDash([]);
      }
    });
    ctx.restore();
  }

  function convexHull(points) {
    const list = points.slice().sort(function (a, b) { return a.x - b.x || a.y - b.y; });
    function cross(o, a, b) { return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); }
    const lower = [];
    list.forEach(function (p) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
      lower.push(p);
    });
    const upper = [];
    list.slice().reverse().forEach(function (p) {
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
      upper.push(p);
    });
    return lower.slice(0, -1).concat(upper.slice(0, -1));
  }

  function drawIsoBeams(ctx, metrics, lit) {
    ctx.save();
    // Les faisceaux restent dans la pièce (volume du plateau jusqu'à la hauteur du fond).
    const W = STUDIO.width;
    const D = STUDIO.depth;
    const H = STUDIO.backdropHeight;
    const room = convexHull([[0, 0, 0], [W, 0, 0], [W, D, 0], [0, D, 0], [0, 0, H], [W, 0, H], [W, D, H], [0, D, H]].map(function (p) {
      return isoProject(p[0], p[1], p[2], metrics);
    }));
    ctx.beginPath();
    room.forEach(function (p, i) { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.closePath();
    ctx.clip();
    ctx.globalCompositeOperation = "screen";
    lit.field.lights.forEach(function (light) {
      const shape = lightBeamShape(light, lit.scene);
      const aim = light.aim;
      // Base orthonormée autour de l'axe du faisceau.
      const helper = Math.abs(aim[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
      let u = [aim[1] * helper[2] - aim[2] * helper[1], aim[2] * helper[0] - aim[0] * helper[2], aim[0] * helper[1] - aim[1] * helper[0]];
      const un = Math.hypot(u[0], u[1], u[2]) || 1;
      u = [u[0] / un, u[1] / un, u[2] / un];
      const v = [aim[1] * u[2] - aim[2] * u[1], aim[2] * u[0] - aim[0] * u[2], aim[0] * u[1] - aim[1] * u[0]];
      const length = shape.length * 0.8;
      // Grandes sources : le cône est dessiné plus fermé (sinon il remplit toute la pièce).
      const radius = Math.tan(Math.min(shape.half, 0.9)) * length;
      const end = [light.x + aim[0] * length, light.y + aim[1] * length, light.z + aim[2] * length];
      const points = [isoProject(light.x, light.y, light.z, metrics)];
      for (let k = 0; k < 16; k += 1) {
        const a = k / 16 * Math.PI * 2;
        const c = Math.cos(a) * radius;
        const s = Math.sin(a) * radius;
        // Le faisceau s'arrête au sol.
        points.push(isoProject(end[0] + u[0] * c + v[0] * s, end[1] + u[1] * c + v[1] * s, Math.max(0, end[2] + u[2] * c + v[2] * s), metrics));
      }
      const hull = convexHull(points);
      const apex = points[0];
      const tip = isoProject(end[0], end[1], Math.max(0, end[2]), metrics);
      const gradient = ctx.createLinearGradient(apex.x, apex.y, tip.x, tip.y);
      gradient.addColorStop(0, beamColor(light, shape.alpha * 0.9));
      gradient.addColorStop(1, beamColor(light, 0));
      ctx.fillStyle = gradient;
      ctx.beginPath();
      hull.forEach(function (p, i) { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  }

  // Courbes d'égal éclairement (1 IL) : un posemètre à hauteur du visage, dôme tourné vers l'appareil,
  // promené sur le plateau. 0 = la lecture sur le sujet.
  const CONTOUR_MIN = -4;
  const CONTOUR_MAX = 2;
  function buildContours(lit) {
    if (lit.contours) return lit.contours;
    const scene = lit.scene;
    const subject = scene.subject;
    if (!subject) return (lit.contours = { segments: [], labels: [], backdrop: null });
    const camera = scene.camera || { x: subject.x, y: subject.y + 2 };
    let dir = [camera.x - subject.x, camera.y - subject.y, 0];
    const dn = Math.hypot(dir[0], dir[1]) || 1;
    dir = [dir[0] / dn, dir[1] / dn, 0];
    const luminance = function (e) { return 0.2126 * e[0] + 0.7152 * e[1] + 0.0722 * e[2]; };
    const reference = luminance(lit.field.at(subject.x, subject.y + dir[1] * 0.12, subject.faceZ, dir)) || lit.field.reference;
    const cell = 0.1;
    const y0 = STUDIO.backdropDepth;
    const cols = Math.max(2, Math.round(STUDIO.width / cell));
    const rows = Math.max(2, Math.round((STUDIO.depth - y0) / cell));
    const values = new Float32Array(cols * rows);
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const x = (col + 0.5) * STUDIO.width / cols;
        const y = y0 + (row + 0.5) * (STUDIO.depth - y0) / rows;
        values[row * cols + col] = luminance(lit.field.at(x, y, subject.faceZ, dir));
      }
    }
    smoothGrid(values, cols, rows, 1);
    for (let i = 0; i < values.length; i += 1) values[i] = Math.log2(Math.max(1e-6, values[i] / reference));
    const px = function (col) { return (col + 0.5) * STUDIO.width / cols; };
    const py = function (row) { return y0 + (row + 0.5) * (STUDIO.depth - y0) / rows; };
    const segments = [];
    for (let level = CONTOUR_MIN; level <= CONTOUR_MAX; level += 1) {
      for (let row = 0; row < rows - 1; row += 1) {
        for (let col = 0; col < cols - 1; col += 1) {
          const a = values[row * cols + col];
          const b = values[row * cols + col + 1];
          const c = values[(row + 1) * cols + col + 1];
          const d = values[(row + 1) * cols + col];
          const points = [];
          // Arêtes du carré : interpolation linéaire là où la courbe les traverse.
          [[a, b, px(col), py(row), px(col + 1), py(row)], [b, c, px(col + 1), py(row), px(col + 1), py(row + 1)],
            [c, d, px(col + 1), py(row + 1), px(col), py(row + 1)], [d, a, px(col), py(row + 1), px(col), py(row)]].forEach(function (edge) {
            if ((edge[0] < level) === (edge[1] < level)) return;
            const t = (level - edge[0]) / (edge[1] - edge[0]);
            points.push([edge[2] + (edge[4] - edge[2]) * t, edge[3] + (edge[5] - edge[3]) * t]);
          });
          if (points.length >= 2) segments.push({ level: level, a: points[0], b: points[1] });
          if (points.length === 4) segments.push({ level: level, a: points[2], b: points[3] });
        }
      }
    }
    // Une étiquette par courbe, près de l'horizontale du sujet, sans chevaucher les autres ni le sujet.
    const labels = [];
    for (let level = CONTOUR_MAX; level >= CONTOUR_MIN; level -= 1) {
      const candidates = segments.filter(function (segment) { return segment.level === level; }).map(function (segment) {
        const mx = (segment.a[0] + segment.b[0]) / 2;
        const my = (segment.a[1] + segment.b[1]) / 2;
        return { x: mx, y: my, level: level, cost: Math.abs(my - subject.y) * 2 + Math.abs(mx - subject.x) * 0.25 + (mx < subject.x ? 0.4 : 0) };
      }).filter(function (c) {
        if (Math.hypot(c.x - subject.x, c.y - subject.y) < 0.45) return false;
        return labels.every(function (placed) { return Math.hypot(c.x - placed.x, (c.y - placed.y) * 2.2) > 0.75; });
      }).sort(function (a, b) { return a.cost - b.cost; });
      if (candidates.length) labels.push(candidates[0]);
    }
    const backdropReading = luminance(lit.field.at(subject.x, 0.02, Math.min(1.4, subject.faceZ), [0, 1, 0]));
    lit.contours = {
      segments: segments,
      labels: labels,
      backdrop: backdropReading > 0 ? Math.log2(backdropReading / reference) : null
    };
    return lit.contours;
  }

  function formatEv(value) {
    const rounded = Math.round(value * 10) / 10;
    const text = Math.abs(rounded).toLocaleString(state.language || "fr", { maximumFractionDigits: 1 });
    const sign = rounded > 0 ? "+" : rounded < 0 ? "−" : "";
    return `${sign}${text} ${getUiCopy("renderEv")}`;
  }

  function drawContourLabel(ctx, text, x, y, metrics) {
    const fontSize = getPlanLabelFontSize(metrics) * 0.92;
    ctx.font = canvasFont(fontSize, 600);
    const width = ctx.measureText(isolateNumbers(text)).width + fontSize * 1.3;
    const height = Math.round(fontSize * 1.7);
    roundRect(ctx, x - width / 2, y - height / 2, width, height, height / 2);
    ctx.fillStyle = "rgba(10, 11, 14, 0.8)";
    ctx.fill();
    ctx.fillStyle = "#f4efe6";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isolateNumbers(text), x, y + fontSize * 0.06);
  }

  function drawPlanContours(ctx, metrics, lit) {
    if (!state.lightContours || state.interaction) return;
    const contours = buildContours(lit);
    ctx.save();
    roundRect(ctx, metrics.left, metrics.top, STUDIO.width * metrics.scale, STUDIO.depth * metrics.scale, PLAN_CORNER_RADIUS * metrics.unit);
    ctx.clip();
    ctx.lineCap = "round";
    contours.segments.forEach(function (segment) {
      const a = studioToPlan(segment.a[0], segment.a[1], metrics);
      const b = studioToPlan(segment.b[0], segment.b[1], metrics);
      // 0 (le sujet) en plein, les autres en plus fin.
      ctx.strokeStyle = segment.level === 0 ? "rgba(255, 214, 150, 0.95)" : "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = (segment.level === 0 ? 1.8 : 1) * metrics.unit;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    });
    contours.labels.forEach(function (label) {
      const p = studioToPlan(label.x, label.y, metrics);
      drawContourLabel(ctx, label.level === 0 ? `0 ${getUiCopy("renderEv")}` : formatEv(label.level), p.x, p.y, metrics);
    });
    if (contours.backdrop !== null) {
      const p = studioToPlan(STUDIO.width / 2, STUDIO.backdropDepth / 2, metrics);
      drawContourLabel(ctx, `${getUiCopy("lightContoursBackdrop")} ${formatEv(contours.backdrop)}`, p.x, p.y, metrics);
    }
    ctx.restore();
  }

  // Sol et fond du plan : on assombrit la pièce, puis on ajoute la lumière reçue.
  function drawPlanLightMap(ctx, metrics, lit) {
    const left = metrics.left;
    const top = metrics.top;
    const width = STUDIO.width * metrics.scale;
    const height = STUDIO.depth * metrics.scale;
    ctx.save();
    roundRect(ctx, left, top, width, height, PLAN_CORNER_RADIUS * metrics.unit);
    ctx.clip();
    ctx.fillStyle = "rgba(6, 7, 9, 0.82)";
    ctx.fillRect(left, top, width, height);
    ctx.globalCompositeOperation = "screen";
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(buildLightMap(lit, "plan"), left, top, width, height);
    ctx.restore();
    ctx.save();
    roundRect(ctx, left, top, width, height, PLAN_CORNER_RADIUS * metrics.unit);
    ctx.clip();
    drawPlanBeams(ctx, metrics, lit);
    ctx.restore();
  }

  function drawIsoLightMaps(ctx, metrics, lit) {
    const W = STUDIO.width;
    const D = STUDIO.depth;
    const H = STUDIO.backdropHeight;
    const sx = metrics.scaleX;
    const sy = metrics.scaleY;
    const sz = metrics.scaleZ;
    function polygon(points) {
      ctx.beginPath();
      points.forEach(function (p, i) {
        const q = isoProject(p[0], p[1], p[2], metrics);
        if (i === 0) ctx.moveTo(q.x, q.y);
        else ctx.lineTo(q.x, q.y);
      });
      ctx.closePath();
    }
    // Sol
    const floorMap = buildLightMap(lit, "floor");
    ctx.save();
    polygon([[0, 0, 0], [W, 0, 0], [W, D, 0], [0, D, 0]]);
    ctx.clip();
    ctx.fillStyle = "rgba(6, 7, 9, 0.82)";
    ctx.fill();
    ctx.globalCompositeOperation = "screen";
    const cx = W / floorMap.width;
    const cy = D / floorMap.height;
    ctx.transform(sx * cx, sy * cx, -sx * cy, sy * cy, metrics.originX - sx * (W - D) / 2, metrics.originY - sy * (W + D) / 2);
    ctx.drawImage(floorMap, 0, 0);
    ctx.restore();
    // Fond
    const wallMap = buildLightMap(lit, "wall");
    ctx.save();
    polygon([[0, 0, 0], [W, 0, 0], [W, 0, H], [0, 0, H]]);
    ctx.clip();
    ctx.fillStyle = "rgba(6, 7, 9, 0.82)";
    ctx.fill();
    ctx.globalCompositeOperation = "screen";
    const wx = W / wallMap.width;
    const wz = H / wallMap.height;
    ctx.transform(sx * wx, sy * wx, 0, sz * wz, metrics.originX + (D / 2 - W / 2) * sx, metrics.originY - (W / 2 + D / 2) * sy - H * sz);
    ctx.drawImage(wallMap, 0, 0);
    ctx.restore();
    drawIsoBeams(ctx, metrics, lit);
  }

  function syncLightViewToggle() {
    if (!refs.lightViewToggle) return;
    refs.lightViewToggle.classList.toggle("active", state.lightView);
    refs.lightViewToggle.setAttribute("aria-pressed", state.lightView ? "true" : "false");
    refs.lightViewToggle.title = getUiCopy("lightViewHint");
    if (refs.lightViewToggleLabel) refs.lightViewToggleLabel.textContent = getUiCopy("lightView");
    if (refs.lightContoursToggle) {
      // Les courbes se lisent sur le plan, seulement quand l'aperçu de l'éclairage est allumé.
      refs.lightContoursToggle.hidden = !state.lightView || state.primaryView === "iso";
      refs.lightContoursToggle.classList.toggle("active", state.lightContours);
      refs.lightContoursToggle.setAttribute("aria-pressed", state.lightContours ? "true" : "false");
      refs.lightContoursToggle.title = getUiCopy("lightContoursHint");
      if (refs.lightContoursLabel) refs.lightContoursLabel.textContent = getUiCopy("lightContours");
    }
  }

  function toggleLightContours() {
    state.lightContours = !state.lightContours;
    try { window.localStorage.setItem(STORAGE_KEY_LIGHT_CONTOURS, state.lightContours ? "1" : "0"); } catch (error) { /* visite seulement */ }
    renderAll();
  }

  function toggleLightView() {
    state.lightView = !state.lightView;
    try { window.localStorage.setItem(STORAGE_KEY_LIGHT_VIEW, state.lightView ? "1" : "0"); } catch (error) { /* visite seulement */ }
    renderAll();
  }

  // ---------------------------------------------------------------------------
  // Rendu sur le sujet (js/light-preview.js, chargé à la première ouverture)
  // ---------------------------------------------------------------------------
  let lightPreview = null;
  let lightPreviewLoading = null;

  const SUBJECT_FACE_HEIGHT = { "subject-adult": 1.62, "subject-couple": 1.62, "subject-child": 1.15 };
  const CAMERA_HEIGHT = { "camera-standard": 1.6, "camera-high": 2.2, "camera-video": 1.5 };

  // Le plan, décrit pour le rendu : sujet, appareil et chaque élément avec sa taille et sa puissance.
  function buildRenderScene(allowNoSubject) {
    const subjectItem = state.items.find(function (item) { return item.variantId.indexOf("subject-") === 0; })
      || state.items.find(function (item) { return item.variantId === "obj-table-product" || item.variantId.indexOf("table-") === 0; });
    if (!subjectItem && !allowNoSubject) return null;
    const cameraItem = state.items.find(function (item) { return item.variantId.indexOf("camera-") === 0; });
    return {
      studio: { width: STUDIO.width, depth: STUDIO.depth },
      backdropColor: getBackdropColor(),
      floorColor: getFloorColor(),
      subject: subjectItem ? {
        x: subjectItem.x,
        y: subjectItem.y,
        faceZ: SUBJECT_FACE_HEIGHT[subjectItem.variantId] || (subjectItem.variantId.indexOf("subject-") === 0 ? 1.62 : 1.0),
        kind: subjectItem.variantId === "subject-child" ? "child" : "adult"
      } : null,
      camera: cameraItem ? { x: cameraItem.x, y: cameraItem.y, z: CAMERA_HEIGHT[cameraItem.variantId] || 1.6 } : null,
      items: state.items.filter(function (item) {
        return item !== subjectItem && item !== cameraItem && item.variantId.indexOf("subject-") !== 0 && item.variantId.indexOf("camera-") !== 0;
      }).map(function (item) {
        const variant = ITEM_VARIANTS[item.variantId] || {};
        const kind = getVariantVisualKind(item.variantId, variant.family);
        const emitter = isEmitterVisualKind(kind);
        return {
          id: item.id,
          variantId: item.variantId,
          kind: kind,
          emitter: emitter,
          x: item.x,
          y: item.y,
          rotation: item.rotation,
          power: emitter ? (typeof item.power === "number" ? item.power : getDefaultPowerPercent(kind)) : null,
          width: variant.width,
          depth: variant.depth,
          height: variant.height
        };
      })
    };
  }

  function showRenderMessage(text) {
    if (!refs.renderMessage) return;
    refs.renderMessage.textContent = text || "";
    refs.renderMessage.hidden = !text;
  }

  function webglAvailable() {
    try {
      const canvas = document.createElement("canvas");
      return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
    } catch (error) {
      return false;
    }
  }

  function ensureLightPreview() {
    if (lightPreview || lightPreviewLoading) return lightPreviewLoading;
    if (!webglAvailable()) {
      showRenderMessage(getUiCopy("renderNoWebgl"));
      return null;
    }
    showRenderMessage(getUiCopy("renderLoading"));
    lightPreviewLoading = import(new URL("light-preview.js", SCRIPT_URL).href).then(function (module) {
      lightPreview = module.createLightPreview(refs.renderView, {
        subject: state.render.subject,
        skin: state.render.skin,
        compare: state.render.compare,
        framing: state.render.framing,
        exposure: state.render.exposure / 3
      });
      lightPreview.ready.then(function () { updateLightPreview(); });
      updateLightPreview();
      return lightPreview;
    }).catch(function () {
      lightPreviewLoading = null;
      showRenderMessage(getUiCopy("renderError"));
    });
    return lightPreviewLoading;
  }

  function updateLightPreview() {
    if (!state.render.open || !lightPreview) return;
    const scene = buildRenderScene();
    const canvas = refs.renderView ? refs.renderView.querySelector("canvas") : null;
    if (!scene) {
      showRenderMessage(getUiCopy("renderNoSubject"));
      if (canvas) canvas.style.visibility = "hidden";
      return;
    }
    if (canvas) canvas.style.visibility = "visible";
    showRenderMessage("");
    lightPreview.update(scene);
  }

  function formatExposure(thirds) {
    if (!thirds) return "0 " + getUiCopy("renderEv");
    const sign = thirds > 0 ? "+" : "−";
    const whole = Math.floor(Math.abs(thirds) / 3);
    const rest = Math.abs(thirds) % 3;
    const fraction = rest === 1 ? "⅓" : rest === 2 ? "⅔" : "";
    return sign + (whole ? String(whole) : "") + (whole && fraction ? " " : "") + (fraction || (whole ? "" : "0")) + " " + getUiCopy("renderEv");
  }

  function syncRenderMonitorUi() {
    const render = state.render;
    if (refs.renderToggle) {
      refs.renderToggle.classList.toggle("active", render.open);
      refs.renderToggle.setAttribute("aria-pressed", render.open ? "true" : "false");
      refs.renderToggle.title = getUiCopy("renderToggleHint");
    }
    if (refs.renderToggleLabel) refs.renderToggleLabel.textContent = getUiCopy("renderToggle");
    if (!refs.renderMonitor) return;
    // Sur téléphone, le panneau est fixé en bas de l'écran : il doit sortir du plateau
    // (dont les effets visuels empêcheraient la position fixe).
    const host = window.matchMedia("(max-width: 700px)").matches ? document.body : refs.stageCanvasWrap;
    if (host && refs.renderMonitor.parentNode !== host) host.appendChild(refs.renderMonitor);
    refs.renderMonitor.hidden = !render.open;
    document.body.classList.toggle("has-render-sheet", render.open && host === document.body);
    refs.renderMonitor.classList.toggle("is-large", render.large);
    if (refs.stageCanvasWrap) refs.stageCanvasWrap.classList.toggle("has-render-monitor", render.open);
    const copy = {
      renderTitle: getUiCopy("renderTitle"),
      renderNote: getUiCopy(render.subject === "face" ? "renderNoteFace" : "renderNoteObjects"),
      renderCredit: getUiCopy("renderCredit")
    };
    Object.keys(copy).forEach(function (id) {
      const node = document.getElementById(id);
      if (node) node.textContent = copy[id];
    });
    if (refs.renderEnlarge) {
      const label = getUiCopy(render.large ? "renderShrink" : "renderEnlarge");
      refs.renderEnlarge.setAttribute("aria-pressed", render.large ? "true" : "false");
      refs.renderEnlarge.setAttribute("aria-label", label);
      refs.renderEnlarge.title = label;
    }
    if (refs.renderClose) {
      refs.renderClose.setAttribute("aria-label", getUiCopy("renderClose"));
      refs.renderClose.title = getUiCopy("renderClose");
    }
    refs.renderMonitor.querySelectorAll("[data-render-subject]").forEach(function (button) {
      const value = button.getAttribute("data-render-subject");
      button.textContent = getUiCopy(value === "face" ? "renderFace" : "renderObjects");
      button.setAttribute("aria-pressed", value === render.subject ? "true" : "false");
    });
    refs.renderMonitor.querySelectorAll("[data-render-skin]").forEach(function (button) {
      const value = button.getAttribute("data-render-skin");
      if (value === "plaster") {
        button.textContent = getUiCopy("renderPlaster");
      } else {
        // Pastille : le nom de la teinte pour les lecteurs d'écran et au survol.
        const name = getUiCopy("renderTone" + value.slice(4));
        button.setAttribute("aria-label", name);
        button.title = name;
      }
      button.setAttribute("aria-pressed", !render.compare && value === render.skin ? "true" : "false");
      button.disabled = render.subject !== "face";
    });
    refs.renderMonitor.querySelectorAll("[data-render-compare]").forEach(function (button) {
      button.textContent = getUiCopy("renderCompare");
      button.title = getUiCopy("renderCompareHint");
      button.setAttribute("aria-pressed", render.compare ? "true" : "false");
      button.disabled = render.subject !== "face";
    });
    const toneGroup = document.getElementById("renderSkinGroup");
    if (toneGroup) toneGroup.setAttribute("aria-label", getUiCopy("renderSkin"));
    refs.renderMonitor.querySelectorAll("[data-render-framing]").forEach(function (button) {
      const value = button.getAttribute("data-render-framing");
      button.textContent = getUiCopy(value === "bust" ? "renderBust" : "renderPortrait");
      button.setAttribute("aria-pressed", value === render.framing ? "true" : "false");
      button.disabled = render.subject !== "face";
    });
    refs.renderMonitor.querySelectorAll("[data-render-exposure]").forEach(function (button) {
      const up = button.getAttribute("data-render-exposure") === "1";
      button.setAttribute("aria-label", getUiCopy(up ? "renderExposureUp" : "renderExposureDown"));
      button.disabled = up ? render.exposure >= 6 : render.exposure <= -6;
    });
    if (refs.renderExposureValue) refs.renderExposureValue.textContent = formatExposure(render.exposure);
    const group = document.getElementById("renderExposureGroup");
    if (group) group.setAttribute("aria-label", getUiCopy("renderExposure"));
  }

  function setRenderOption(changes) {
    const layoutChanged = "open" in changes || "large" in changes;
    Object.assign(state.render, changes);
    saveRenderPreference();
    if (layoutChanged) renderAll();
    syncRenderMonitorUi();
    if (state.render.open) {
      ensureLightPreview();
      if (lightPreview) {
        lightPreview.set({
          subject: state.render.subject,
          skin: state.render.skin,
          compare: state.render.compare,
          framing: state.render.framing,
          exposure: state.render.exposure / 3
        });
        updateLightPreview();
      }
    }
  }

  function bindRenderMonitor() {
    if (refs.renderToggle) {
      refs.renderToggle.addEventListener("click", function () {
        setRenderOption({ open: !state.render.open });
      });
    }
    if (refs.renderClose) refs.renderClose.addEventListener("click", function () {
      setRenderOption({ open: false });
      if (refs.renderToggle) refs.renderToggle.focus();
    });
    if (refs.renderEnlarge) refs.renderEnlarge.addEventListener("click", function () {
      setRenderOption({ large: !state.render.large });
      if (lightPreview) lightPreview.resize();
    });
    if (refs.renderMonitor) {
      refs.renderMonitor.addEventListener("click", function (event) {
        const subject = event.target.closest("[data-render-subject]");
        const skin = event.target.closest("[data-render-skin]");
        const framing = event.target.closest("[data-render-framing]");
        const exposure = event.target.closest("[data-render-exposure]");
        if (subject) setRenderOption({ subject: subject.getAttribute("data-render-subject") });
        const compare = event.target.closest("[data-render-compare]");
        if (skin) setRenderOption({ skin: skin.getAttribute("data-render-skin"), compare: false });
        if (compare) setRenderOption({ compare: !state.render.compare });
        if (framing) setRenderOption({ framing: framing.getAttribute("data-render-framing") });
        if (exposure) {
          const step = exposure.getAttribute("data-render-exposure") === "1" ? 1 : -1;
          setRenderOption({ exposure: clamp(state.render.exposure + step, -6, 6) });
        }
      });
    }
    if (window.ResizeObserver && refs.renderView) {
      new ResizeObserver(function () { if (lightPreview) lightPreview.resize(); }).observe(refs.renderView);
    }
  }

  function renderAll() {
    syncCompactLibraryUi();
    syncRenderMonitorUi();
    syncLightViewToggle();
    syncStageViewUi();
    resizeCanvas(refs.planCanvas);
    resizeCanvas(refs.isoCanvas);
    if (updatePlanRegion()) syncStageViewUi();
    updateColorSwatchState();
    updateSelectionPanel();
    updateStatus();
    renderPlanZoomUi();
    renderIsoZoomUi();
    syncMeasurementToggle();
    syncMenus();
    drawPlanView();
    drawIsoView();
    if (state.render.open) {
      ensureLightPreview();
      updateLightPreview();
    }
    syncEmptyState();
    maybeShowRotateHint();
    scheduleHistoryCommit();
  }

  function syncEmptyState() {
    if (!refs.emptyState) return;
    refs.emptyState.hidden = state.items.length > 0;
  }

  function getSelectedItem() {
    return findItem(state.selectedId);
  }

  function findItem(id) {
    return state.items.find(function (item) {
      return item.id === id;
    }) || null;
  }

  function deleteSelectedItem() {
    const item = getSelectedItem();
    if (!item) return;
    flushHistory();
    state.items = state.items.filter(function (entry) {
      return entry.id !== item.id;
    });
    state.selectedId = null;
    state.interaction = null;
    renderAll();
    flushHistory();
    showToast(getUiCopy("toastDeleted", { name: item.label }), true);
  }

  // ---------------------------------------------------------------------------
  // Historique, annulation et sauvegarde automatique
  // ---------------------------------------------------------------------------

  function snapshotScene() {
    return JSON.stringify({
      v: 1,
      floorId: state.floorId,
      backdropId: state.backdropId,
      items: state.items.map(function (item) {
        return {
          id: item.id,
          variantId: item.variantId,
          x: Number(item.x.toFixed(3)),
          y: Number(item.y.toFixed(3)),
          rotation: Number(item.rotation.toFixed(1)),
          label: item.label,
          power: typeof item.power === "number" ? item.power : null
        };
      })
    });
  }

  function applySceneSnapshot(json) {
    let data;
    try {
      data = JSON.parse(json);
    } catch (error) {
      return false;
    }
    if (!data || !Array.isArray(data.items)) return false;
    const selectedId = state.selectedId;
    applyStudio(data.studio);
    state.floorId = FLOOR_COLORS.some(function (c) { return c.id === data.floorId; }) ? data.floorId : FLOOR_COLORS[0].id;
    state.backdropId = BACKDROP_COLORS.some(function (c) { return c.id === data.backdropId; }) ? data.backdropId : BACKDROP_COLORS[3].id;
    state.items = [];
    state.interaction = null;
    let maxId = 0;
    data.items.forEach(function (entry) {
      const item = createPlacedItem(entry.variantId, entry);
      if (!item) return;
      if (entry.id) {
        item.id = entry.id;
        const n = parseInt(String(entry.id).replace(/\D+/g, ""), 10);
        if (n > maxId) maxId = n;
      }
      state.items.push(item);
    });
    state.nextId = Math.max(state.nextId, maxId + 1);
    state.selectedId = findItem(selectedId) ? selectedId : null;
    return true;
  }

  function persistSceneOnly(json) {
    try {
      window.localStorage.setItem(STORAGE_KEY_SCENE, json);
    } catch (error) {
      // Stockage plein ou indisponible : la scene reste en memoire.
    }
  }

  function persistScene(json) {
    persistSceneOnly(json);
    scheduleProjectSave();
  }

  function restoreSavedScene() {
    const list = readProjects();
    let currentId = null;
    try {
      currentId = window.localStorage.getItem(STORAGE_KEY_CURRENT_PROJECT);
    } catch (error) {
      currentId = null;
    }
    const entry = list.find(function (candidate) { return candidate.id === currentId; }) || list.slice().sort(function (a, b) {
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    })[0];
    if (entry && applyProject(entry)) {
      renderAll();
      return false;
    }
    let json = null;
    try {
      json = window.localStorage.getItem(STORAGE_KEY_SCENE);
    } catch (error) {
      return false;
    }
    if (json && applySceneSnapshot(json)) {
      renderAll();
      // Ancienne sauvegarde unique : elle devient le premier plateau de la liste.
      return state.items.length > 0;
    }
    return false;
  }

  // Appele apres chaque rendu : enregistre l'etat une fois la scene stable
  // (pas pendant un glisser), pour qu'un deplacement ne compte que pour un pas.
  function scheduleHistoryCommit() {
    if (history.current === null) return;
    window.clearTimeout(history.timer);
    history.timer = window.setTimeout(commitHistory, 320);
  }

  function commitHistory() {
    if (state.interaction) {
      scheduleHistoryCommit();
      return;
    }
    const snapshot = snapshotScene();
    if (snapshot === history.current) return;
    history.undo.push(history.current);
    if (history.undo.length > HISTORY_LIMIT) history.undo.shift();
    history.redo.length = 0;
    history.current = snapshot;
    persistScene(snapshot);
    syncHistoryUi();
  }

  function flushHistory() {
    window.clearTimeout(history.timer);
    if (history.current !== null && !state.interaction) commitHistory();
  }

  function restoreHistoryState(snapshot) {
    applySceneSnapshot(snapshot);
    history.current = snapshot;
    persistScene(snapshot);
    renderAll();
    syncHistoryUi();
  }

  function undoScene() {
    flushHistory();
    if (!history.undo.length) return;
    history.redo.push(history.current);
    restoreHistoryState(history.undo.pop());
  }

  function redoScene() {
    flushHistory();
    if (!history.redo.length) return;
    history.undo.push(history.current);
    restoreHistoryState(history.redo.pop());
  }

  function syncHistoryUi() {
    if (refs.undoButton) refs.undoButton.disabled = !history.undo.length;
    if (refs.redoButton) refs.redoButton.disabled = !history.redo.length;
  }

  function showToast(message, withUndo) {
    if (!refs.toast) return;
    window.clearTimeout(showToast.timer);
    refs.toast.innerHTML = `<span>${escapeHtml(message)}</span>` +
      (withUndo ? `<button type="button" data-toast-undo>${escapeHtml(getUiCopy("undo"))}</button>` : "");
    refs.toast.hidden = false;
    showToast.timer = window.setTimeout(hideToast, 6000);
  }

  function hideToast() {
    if (refs.toast) refs.toast.hidden = true;
  }

  // ---------------------------------------------------------------------------
  // Partage par lien et fichier projet
  // ---------------------------------------------------------------------------

  const PROJECT_FORMAT = "lite-studio-project";
  const SHARE_PARAM = "scene";

  // Forme compacte pour le lien : [variante, x, y, rotation, nom, puissance].
  function compactScene() {
    const data = JSON.parse(snapshotScene());
    const compact = {
      v: 1,
      f: data.floorId,
      b: data.backdropId,
      i: data.items.map(function (item) {
        const row = [item.variantId, item.x, item.y, item.rotation, item.label];
        if (typeof item.power === "number") row.push(item.power);
        return row;
      })
    };
    if (data.studio) compact.s = [data.studio.width, data.studio.depth, data.studio.backdropDepth];
    return compact;
  }

  function expandScene(compact) {
    if (!compact || !Array.isArray(compact.i)) return null;
    return JSON.stringify({
      v: 1,
      floorId: compact.f,
      backdropId: compact.b,
      items: compact.i.map(function (row, index) {
        return {
          id: `item-${index + 1}`,
          variantId: row[0],
          x: Number(row[1]),
          y: Number(row[2]),
          rotation: Number(row[3]),
          label: typeof row[4] === "string" ? row[4] : undefined,
          power: typeof row[5] === "number" ? row[5] : null
        };
      }),
      studio: Array.isArray(compact.s) && compact.s.length >= 2
        ? { width: Number(compact.s[0]), depth: Number(compact.s[1]), backdropDepth: compact.s.length >= 3 ? Number(compact.s[2]) : 0.75 }
        : undefined
    });
  }

  function bytesToBase64Url(bytes) {
    let binary = "";
    for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function base64UrlToBytes(text) {
    const base64 = text.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(base64 + "===".slice((base64.length + 3) % 4));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  async function transformBytes(bytes, Stream, format) {
    const stream = new Blob([bytes]).stream().pipeThrough(new Stream(format));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  // "z." + deflate quand le navigateur sait compresser, sinon "j." + JSON brut.
  async function encodeSceneForLink() {
    const bytes = new TextEncoder().encode(JSON.stringify(compactScene()));
    if (typeof CompressionStream === "function") {
      try {
        return "z." + bytesToBase64Url(await transformBytes(bytes, CompressionStream, "deflate-raw"));
      } catch (error) {
        // Repli sur le JSON brut.
      }
    }
    return "j." + bytesToBase64Url(bytes);
  }

  async function decodeSceneFromLink(token) {
    const prefix = token.slice(0, 2);
    let bytes = base64UrlToBytes(token.slice(2));
    if (prefix === "z.") bytes = await transformBytes(bytes, DecompressionStream, "deflate-raw");
    else if (prefix !== "j.") return null;
    return expandScene(JSON.parse(new TextDecoder().decode(bytes)));
  }

  async function buildShareLink() {
    const url = new URL(window.location.href);
    url.search = "";
    url.searchParams.set("lang", state.language);
    url.hash = `${SHARE_PARAM}=${await encodeSceneForLink()}`;
    return url.toString();
  }

  async function copyShareLink() {
    if (!state.items.length) {
      showToast(getUiCopy("toastShareEmpty"), false);
      return;
    }
    await copyLinkText(await buildShareLink());
  }

  // Une scene recue par lien prime sur le preset et sur la sauvegarde locale.
  // Elle n'ecrase la sauvegarde qu'a la premiere modification.
  async function loadSceneFromLink() {
    const match = /(?:^#|&)scene=([^&]+)/.exec(window.location.hash || "");
    if (!match) return;
    let snapshot = null;
    try {
      snapshot = await decodeSceneFromLink(decodeURIComponent(match[1]));
    } catch (error) {
      snapshot = null;
    }
    try {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    } catch (error) {
      // Adresse non modifiable : sans consequence.
    }
    flushHistory();
    flushProjectSave();
    if (!snapshot || !applySceneSnapshot(snapshot)) {
      showToast(getUiCopy("toastLinkInvalid"), false);
      return;
    }
    state.selectedId = null;
    startProject(getUiCopy("projectSharedName"));
    renderAll();
    resetHistoryToCurrent();
    saveCurrentProject();
    showToast(getUiCopy("toastSceneFromLink"), false);
  }

  function saveProjectFile() {
    const scene = JSON.parse(snapshotScene());
    const payload = {
      format: PROJECT_FORMAT,
      version: 1,
      app: "LITE Studio",
      savedAt: new Date().toISOString(),
      studio: { width: STUDIO.width, depth: STUDIO.depth },
      scene: scene
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `lite-studio-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1200);
  }

  async function openProjectFile(file) {
    let snapshot = null;
    try {
      const data = JSON.parse(await file.text());
      const scene = data && data.format === PROJECT_FORMAT ? data.scene : data;
      // Fichiers enregistrés avant que le plateau porte sa taille : on reprend celle du fichier.
      if (scene && !scene.studio && data && data.studio) scene.studio = data.studio;
      if (scene && Array.isArray(scene.items)) snapshot = JSON.stringify(scene);
    } catch (error) {
      snapshot = null;
    }
    flushHistory();
    if (!snapshot || !applySceneSnapshot(snapshot)) {
      showToast(getUiCopy("toastProjectInvalid"), false);
      return;
    }
    state.selectedId = null;
    renderAll();
    flushHistory();
    showToast(getUiCopy("toastProjectOpened", { name: file.name }), true);
  }

  // ---------------------------------------------------------------------------
  // Premiere visite : guide en trois etapes et astuce sur la poignee de rotation
  // ---------------------------------------------------------------------------

  const STORAGE_KEY_ONBOARDED = "lite-studio-onboarded";
  const STORAGE_KEY_ROTATE_HINT = "lite-studio-rotate-hint";
  let hintsReady = false;

  function hasFlag(key) {
    try {
      return window.localStorage.getItem(key) === "1";
    } catch (error) {
      return true;
    }
  }

  function setFlag(key) {
    try {
      window.localStorage.setItem(key, "1");
    } catch (error) {
      // Sans stockage, l'aide reapparaitra a la prochaine visite.
    }
  }

  function markOnboarded() {
    setFlag(STORAGE_KEY_ONBOARDED);
    maybeShowRotateHint();
  }

  function openOnboarding() {
    if (!refs.onboardingDialog || refs.onboardingDialog.open) return;
    showDialog(refs.onboardingDialog);
  }

  // Une seule fois : la premiere fois qu'un element est selectionne hors de toute fenetre.
  function maybeShowRotateHint() {
    if (!hintsReady || !state.selectedId || state.interaction || hasFlag(STORAGE_KEY_ROTATE_HINT)) return;
    if (document.querySelector("dialog[open]")) return;
    setFlag(STORAGE_KEY_ROTATE_HINT);
    window.setTimeout(function () {
      showToast(getUiCopy("rotateHint"), false);
    }, 400);
  }

  // ---------------------------------------------------------------------------
  // Mes plateaux : plusieurs scenes enregistrees dans ce navigateur
  // ---------------------------------------------------------------------------

  const STORAGE_KEY_PROJECTS = "lite-studio-projects";
  const STORAGE_KEY_CURRENT_PROJECT = "lite-studio-current-project";
  const PROJECT_LIMIT = 40;
  const project = { id: null, name: "", notes: "", timer: 0 };

  function readProjects() {
    try {
      const list = JSON.parse(window.localStorage.getItem(STORAGE_KEY_PROJECTS) || "[]");
      return Array.isArray(list) ? list.filter(function (entry) { return entry && entry.id && entry.scene; }) : [];
    } catch (error) {
      return [];
    }
  }

  // Stockage plein : on retire d'abord les vignettes des plus anciens, puis les plus anciens.
  function writeProjects(list) {
    list.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
    let entries = list.slice(0, PROJECT_LIMIT);
    for (let attempt = 0; attempt < entries.length + 2; attempt += 1) {
      try {
        window.localStorage.setItem(STORAGE_KEY_PROJECTS, JSON.stringify(entries));
        return true;
      } catch (error) {
        const withThumb = entries.slice(1).reverse().find(function (entry) { return entry.thumb; });
        if (withThumb) withThumb.thumb = "";
        else if (entries.length > 1) entries = entries.slice(0, -1);
        else return false;
      }
    }
    return false;
  }

  function rememberCurrentProject(id) {
    try {
      if (id) window.localStorage.setItem(STORAGE_KEY_CURRENT_PROJECT, id);
      else window.localStorage.removeItem(STORAGE_KEY_CURRENT_PROJECT);
    } catch (error) {
      // Sans stockage, le plateau reste en memoire.
    }
  }

  function newProjectId() {
    return `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  }

  function formatProjectDate(timestamp) {
    try {
      return new Intl.DateTimeFormat(getLocaleCode(), { dateStyle: "medium", timeStyle: "short" }).format(new Date(timestamp));
    } catch (error) {
      return new Date(timestamp).toLocaleString();
    }
  }

  function defaultProjectName() {
    let date;
    try {
      date = new Intl.DateTimeFormat(getLocaleCode(), { day: "numeric", month: "long" }).format(new Date());
    } catch (error) {
      date = new Date().toLocaleDateString();
    }
    return getUiCopy("projectDefaultName", { date: date });
  }

  function renderStageImage(view, width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const selectedId = state.selectedId;
    state.selectedId = null;
    try {
      drawStageView(view === "plan" ? "plan" : "iso", canvas.getContext("2d"), width, height, { compact: false });
    } finally {
      state.selectedId = selectedId;
    }
    return canvas;
  }

  function projectThumbnail() {
    if (!state.items.length) return "";
    try {
      const canvas = renderStageImage("iso", 320, 200);
      const webp = canvas.toDataURL("image/webp", 0.72);
      return webp.indexOf("data:image/webp") === 0 ? webp : canvas.toDataURL("image/jpeg", 0.75);
    } catch (error) {
      return "";
    }
  }

  function resetHistoryToCurrent() {
    window.clearTimeout(history.timer);
    history.current = snapshotScene();
    history.undo.length = 0;
    history.redo.length = 0;
    syncHistoryUi();
  }

  // Un plateau n'est enregistre qu'a sa premiere modification (sauf reprise explicite).
  function startProject(name) {
    flushProjectSave();
    project.id = null;
    project.name = name || "";
    project.notes = "";
    syncProjectUi();
  }

  function scheduleProjectSave() {
    window.clearTimeout(project.timer);
    project.timer = window.setTimeout(saveCurrentProject, 900);
  }

  function flushProjectSave() {
    if (!project.timer) return;
    window.clearTimeout(project.timer);
    saveCurrentProject();
  }

  function saveCurrentProject() {
    project.timer = 0;
    if (!state.items.length && !project.id) return;
    const list = readProjects();
    const now = Date.now();
    let entry = project.id ? list.find(function (candidate) { return candidate.id === project.id; }) : null;
    if (!entry) {
      entry = { id: project.id || newProjectId(), createdAt: now };
      list.push(entry);
      project.id = entry.id;
    }
    if (!project.name) project.name = defaultProjectName();
    entry.name = project.name;
    entry.notes = project.notes;
    entry.scene = history.current || snapshotScene();
    entry.count = state.items.length;
    entry.updatedAt = now;
    entry.thumb = projectThumbnail();
    writeProjects(list);
    rememberCurrentProject(entry.id);
    syncProjectUi();
  }

  function applyProject(entry) {
    if (!entry || !applySceneSnapshot(entry.scene)) return false;
    project.id = entry.id;
    project.name = entry.name || defaultProjectName();
    project.notes = entry.notes || "";
    state.selectedId = null;
    rememberCurrentProject(entry.id);
    persistSceneOnly(entry.scene);
    return true;
  }

  function openProjectById(id) {
    flushHistory();
    flushProjectSave();
    const entry = readProjects().find(function (candidate) { return candidate.id === id; });
    if (!applyProject(entry)) return false;
    renderAll();
    resetHistoryToCurrent();
    syncProjectUi();
    return true;
  }

  function createNewProject() {
    flushHistory();
    startProject("");
    state.items = [];
    state.selectedId = null;
    state.interaction = null;
    state.floorId = FLOOR_COLORS[0].id;
    state.backdropId = BACKDROP_COLORS[3].id;
    rememberCurrentProject(null);
    renderAll();
    resetHistoryToCurrent();
    showToast(getUiCopy("toastProjectCreated"), false);
  }

  function renameProject(id) {
    const list = readProjects();
    const entry = id ? list.find(function (candidate) { return candidate.id === id; }) : null;
    const current = entry ? entry.name : (project.name || defaultProjectName());
    const name = window.prompt(getUiCopy("projectRenamePrompt"), current);
    if (name === null) return;
    const clean = name.trim().slice(0, 80);
    if (!clean) return;
    if (!entry || entry.id === project.id) project.name = clean;
    if (entry) {
      entry.name = clean;
      writeProjects(list);
    } else if (state.items.length) {
      saveCurrentProject();
    }
    syncProjectUi();
    if (refs.projectsDialog && refs.projectsDialog.open) renderProjectsList();
  }

  function deleteProject(id) {
    const list = readProjects();
    const entry = list.find(function (candidate) { return candidate.id === id; });
    if (!entry) return;
    if (!window.confirm(getUiCopy("projectDeleteConfirm", { name: entry.name }))) return;
    writeProjects(list.filter(function (candidate) { return candidate.id !== id; }));
    if (id === project.id) {
      project.id = null;
      project.timer && window.clearTimeout(project.timer);
      project.timer = 0;
      createNewProject();
    }
    showToast(getUiCopy("toastProjectDeleted", { name: entry.name }), false);
    renderProjectsList();
  }

  function renderProjectsList() {
    if (!refs.projectsList) return;
    const list = readProjects();
    if (refs.projectsNote) refs.projectsNote.textContent = getUiCopy("projectsNote");
    if (!list.length) {
      refs.projectsList.innerHTML = `<li class="projects-empty">${escapeHtml(getUiCopy("projectsEmpty"))}</li>`;
      return;
    }
    refs.projectsList.innerHTML = list.map(function (entry) {
      const isCurrent = entry.id === project.id;
      const thumb = entry.thumb
        ? `<img src="${escapeHtml(entry.thumb)}" alt="" width="160" height="100">`
        : `<span class="project-thumb-empty" aria-hidden="true"></span>`;
      return `
        <li class="project-row${isCurrent ? " is-current" : ""}">
          <button class="project-open" type="button" data-project-open="${escapeHtml(entry.id)}">
            ${thumb}
            <span class="project-meta">
              <strong>${escapeHtml(entry.name)}</strong>
              <span>${escapeHtml(getUiCopy("projectEdited", { date: formatProjectDate(entry.updatedAt) }))} · ${escapeHtml(getUiCopy("sheetItems", { count: entry.count || 0 }))}</span>
              ${isCurrent ? `<span class="project-badge">${escapeHtml(getUiCopy("projectCurrent"))}</span>` : ""}
            </span>
          </button>
          <span class="project-actions">
            <button type="button" data-project-rename="${escapeHtml(entry.id)}">${escapeHtml(getUiCopy("projectRename"))}</button>
            <button type="button" class="is-danger" data-project-delete="${escapeHtml(entry.id)}">${escapeHtml(getUiCopy("projectDelete"))}</button>
          </span>
        </li>
      `;
    }).join("");
  }

  function openProjectsDialog() {
    if (!refs.projectsDialog) return;
    flushHistory();
    flushProjectSave();
    renderProjectsList();
    showDialog(refs.projectsDialog);
  }

  // Réglage de la taille du studio (partagée avec l'appli Android par le lien et le fichier).
  function openStudioDialog() {
    let dialog = document.getElementById("studioDialog");
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.className = "gear-dialog";
      dialog.id = "studioDialog";
      dialog.setAttribute("aria-labelledby", "studioDialogTitle");
      document.body.appendChild(dialog);
      dialog.addEventListener("click", function (event) {
        if (event.target === dialog || event.target.closest("[data-studio-close]")) dialog.close();
        const preset = event.target.closest("[data-studio-size]");
        if (preset) {
          const parts = preset.getAttribute("data-studio-size").split("x");
          dialog.querySelector("#studioWidthInput").value = parts[0];
          dialog.querySelector("#studioDepthInput").value = parts[1];
        }
      });
      dialog.addEventListener("submit", function (event) {
        event.preventDefault();
        const width = parseFloat(String(dialog.querySelector("#studioWidthInput").value).replace(",", "."));
        const depth = parseFloat(String(dialog.querySelector("#studioDepthInput").value).replace(",", "."));
        if (!(width >= 1.5 && width <= 30 && depth >= 1.5 && depth <= 30)) {
          dialog.querySelector("#studioWidthInput").focus();
          return;
        }
        applyStudio({ width: width, depth: depth, backdropDepth: Math.min(0.75, depth / 4) });
        state.items.forEach(function (item) {
          item.x = clamp(item.x, 0, STUDIO.width);
          item.y = clamp(item.y, 0, STUDIO.depth);
        });
        dialog.close();
        renderAll();
        scheduleHistoryCommit();
      });
    }
    const sizes = [[3, 4], [5, 4], [8, 6]];
    dialog.innerHTML = `
      <form method="dialog">
        <div class="gear-dialog-head">
          <h2 id="studioDialogTitle">${escapeHtml(getUiCopy("studioSizeTitle"))}</h2>
          <button class="gear-dialog-close" type="button" data-studio-close aria-label="${escapeHtml(getUiCopy("studioSizeCancel"))}">&times;</button>
        </div>
        <div class="gear-dialog-body">
          <p>${escapeHtml(getUiCopy("studioSizeHint"))}</p>
          <div class="studio-size-presets">
            ${sizes.map(function (size) {
              return `<button class="stage-empty-button" type="button" data-studio-size="${size[0]}x${size[1]}">${isolateNumbers(`${size[0]} × ${size[1]} m`)}</button>`;
            }).join("")}
          </div>
          <div class="studio-size-fields">
            <label>${escapeHtml(getUiCopy("studioSizeWidth"))}<input id="studioWidthInput" type="number" inputmode="decimal" min="1.5" max="30" step="0.1" value="${STUDIO.width}"></label>
            <label>${escapeHtml(getUiCopy("studioSizeDepth"))}<input id="studioDepthInput" type="number" inputmode="decimal" min="1.5" max="30" step="0.1" value="${STUDIO.depth}"></label>
          </div>
        </div>
        <div class="gear-dialog-actions">
          <button class="stage-empty-button is-primary" type="submit">${escapeHtml(getUiCopy("studioSizeApply"))}</button>
          <button class="stage-empty-button" type="button" data-studio-close>${escapeHtml(getUiCopy("studioSizeCancel"))}</button>
        </div>
      </form>`;
    showDialog(dialog);
  }

  function showDialog(dialog) {
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }

  function syncProjectUi() {
    if (refs.projectTitleName) refs.projectTitleName.textContent = project.name || getUiCopy("newProject");
    if (refs.projectTitleState) refs.projectTitleState.textContent = project.id ? getUiCopy("projectSaved") : "";
    if (refs.projectTitle) {
      refs.projectTitle.title = getUiCopy("projectTitleHint");
      refs.projectTitle.setAttribute("aria-label", `${project.name || getUiCopy("newProject")} – ${getUiCopy("projectTitleHint")}`);
    }
  }

  // ---------------------------------------------------------------------------
  // Partage natif (menu du telephone) avec repli sur la copie du lien
  // ---------------------------------------------------------------------------

  async function copyLinkText(link) {
    try {
      await navigator.clipboard.writeText(link);
      showToast(getUiCopy("toastLinkCopied"), false);
    } catch (error) {
      window.prompt(getUiCopy("shareLinkPrompt"), link);
    }
  }

  async function shareScene() {
    if (!state.items.length) {
      showToast(getUiCopy("toastShareEmpty"), false);
      return;
    }
    const link = await buildShareLink();
    const data = { title: `${project.name || "LITE Studio"} · LITE Studio`, text: getUiCopy("shareText"), url: link };
    if (typeof navigator.share === "function" && (typeof navigator.canShare !== "function" || navigator.canShare(data))) {
      try {
        await navigator.share(data);
        return;
      } catch (error) {
        if (error && error.name === "AbortError") return;
      }
    }
    await copyLinkText(link);
  }

  // ---------------------------------------------------------------------------
  // Installation de l'application (navigateurs qui proposent l'installation)
  // ---------------------------------------------------------------------------

  let deferredInstallPrompt = null;

  function bindInstallPrompt() {
    window.addEventListener("beforeinstallprompt", function (event) {
      event.preventDefault();
      deferredInstallPrompt = event;
      if (refs.installAction) refs.installAction.hidden = false;
    });
    window.addEventListener("appinstalled", function () {
      deferredInstallPrompt = null;
      if (refs.installAction) refs.installAction.hidden = true;
    });
  }

  async function promptInstall() {
    if (!deferredInstallPrompt) return;
    const promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    if (refs.installAction) refs.installAction.hidden = true;
    try {
      await promptEvent.prompt();
    } catch (error) {
      // L'utilisateur peut toujours installer depuis le menu du navigateur.
    }
  }

  // ---------------------------------------------------------------------------
  // Feuille de plateau A4, claire et imprimable
  // ---------------------------------------------------------------------------

  function buildSetSheet() {
    if (!refs.setSheet) return;
    const groups = computeGearList();
    const name = project.name || defaultProjectName();
    let date;
    try {
      date = new Intl.DateTimeFormat(getLocaleCode(), { dateStyle: "long" }).format(new Date());
    } catch (error) {
      date = new Date().toLocaleDateString();
    }
    const plan = renderStageImage("plan", 1500, 1040).toDataURL("image/png");
    const iso = renderStageImage("iso", 1100, 720).toDataURL("image/jpeg", 0.9);
    const studio = getUiCopy("studio", { width: STUDIO.width, depth: STUDIO.depth });
    refs.setSheet.innerHTML = `
      <header class="sheet-head">
        <span class="sheet-brand"><span class="sheet-logo" aria-hidden="true"></span>LITE Studio</span>
        <div class="sheet-title">
          <h3>${escapeHtml(name)}</h3>
          <p>${escapeHtml(date)} · ${escapeHtml(studio)} · ${escapeHtml(getUiCopy("sheetItems", { count: state.items.length }))}</p>
        </div>
      </header>
      <figure class="sheet-plan"><img src="${plan}" alt="${escapeHtml(getUiCopy("sheetPlan"))}"><figcaption>${escapeHtml(getUiCopy("sheetPlan"))}</figcaption></figure>
      <div class="sheet-row">
        <figure class="sheet-iso"><img src="${iso}" alt="${escapeHtml(getUiCopy("sheetScene"))}"><figcaption>${escapeHtml(getUiCopy("sheetScene"))}</figcaption></figure>
        <section class="sheet-gear">
          <h4>${escapeHtml(getUiCopy("gearTitle"))} · ${countGear(groups)}</h4>
          ${gearListMarkup(groups)}
        </section>
      </div>
      <section class="sheet-notes">
        <label for="sheetNotesInput">${escapeHtml(getUiCopy("sheetNotes"))}</label>
        <textarea id="sheetNotesInput" rows="4" placeholder="${escapeHtml(getUiCopy("sheetNotesPlaceholder"))}">${escapeHtml(project.notes)}</textarea>
        <div class="sheet-notes-print" id="sheetNotesPrint">${escapeHtml(project.notes)}</div>
      </section>
      <footer class="sheet-foot">${escapeHtml(getUiCopy("sheetFooter"))}</footer>
    `;
    const notes = refs.setSheet.querySelector("#sheetNotesInput");
    const notesPrint = refs.setSheet.querySelector("#sheetNotesPrint");
    if (notes) {
      notes.addEventListener("input", function () {
        project.notes = notes.value.slice(0, 2000);
        if (notesPrint) notesPrint.textContent = project.notes;
        if (project.id || state.items.length) scheduleProjectSave();
      });
    }
  }

  function openSetSheet() {
    if (!refs.sheetDialog) return;
    flushHistory();
    buildSetSheet();
    showDialog(refs.sheetDialog);
  }

  // La feuille sort de la boite de dialogue le temps de l'impression.
  function printSetSheet() {
    if (!refs.setSheet || !refs.sheetDialog) return;
    const home = refs.setSheet.parentNode;
    const restore = function () {
      document.body.classList.remove("is-printing-sheet");
      if (refs.setSheet.parentNode !== home) home.appendChild(refs.setSheet);
      window.removeEventListener("afterprint", restore);
    };
    refs.sheetDialog.close();
    document.body.appendChild(refs.setSheet);
    document.body.classList.add("is-printing-sheet");
    window.addEventListener("afterprint", restore);
    window.print();
    window.setTimeout(restore, 0);
  }

  // ---------------------------------------------------------------------------
  // Liste du materiel
  // ---------------------------------------------------------------------------

  // Materiel du plateau (hors sujets), regroupe par categorie de la bibliotheque.
  function computeGearList() {
    const counts = new Map();
    state.items.forEach(function (item) {
      if (item.family === "subject") return;
      counts.set(item.variantId, (counts.get(item.variantId) || 0) + 1);
    });
    const groups = [];
    const toRow = function (variantId) {
      const variant = ITEM_VARIANTS[variantId];
      const title = getLocalizedVariantTitle(variantId, variant);
      // La taille n'est rappelee que si le nom ne la contient pas deja (« Octa 120 », « 150 cm »).
      const numbers = String(variant.sizeLabel || "").match(/\d+(?:[.,]\d+)?/g) || [];
      const redundant = numbers.length > 0 && numbers.every(function (n) { return title.indexOf(n) >= 0; });
      const row = { count: counts.get(variantId), title: title, size: redundant ? "" : variant.sizeLabel };
      counts.delete(variantId);
      return row;
    };
    PALETTE_CATEGORIES.forEach(function (category) {
      const rows = [];
      category.groups.forEach(function (group) {
        group.variants.forEach(function (variantId) {
          if (counts.has(variantId)) rows.push(toRow(variantId));
        });
      });
      if (rows.length) groups.push({ label: getLocalizedPaletteCategoryLabel(category), rows: rows });
    });
    if (counts.size) {
      groups.push({ label: getUiCopy("gearOther"), rows: Array.from(counts.keys()).map(toRow) });
    }
    return groups;
  }

  function countGear(groups) {
    return groups.reduce(function (total, group) {
      return total + group.rows.reduce(function (sum, row) { return sum + row.count; }, 0);
    }, 0);
  }

  function buildGearListText() {
    const groups = computeGearList();
    const lines = [`${getUiCopy("gearTitle")} — LITE Studio`];
    groups.forEach(function (group) {
      lines.push("", group.label);
      group.rows.forEach(function (row) {
        lines.push(`- ${row.count} × ${row.title}${row.size ? ` (${row.size})` : ""}`);
      });
    });
    return lines.join("\n");
  }

  function gearListMarkup(groups) {
    if (!groups.length) return `<p class="gear-empty">${escapeHtml(getUiCopy("gearEmpty"))}</p>`;
    return groups.map(function (group) {
      return `
        <section class="gear-group">
          <h3>${escapeHtml(group.label)}</h3>
          <ul>
            ${group.rows.map(function (row) {
              return `<li><span class="gear-count">${row.count} ×</span><span class="gear-name">${escapeHtml(row.title)}</span><span class="gear-size">${escapeHtml(isolateNumbers(row.size))}</span></li>`;
            }).join("")}
          </ul>
        </section>
      `;
    }).join("");
  }

  function openGearList() {
    if (!refs.gearDialog || !refs.gearDialogBody) return;
    const groups = computeGearList();
    const title = refs.gearDialog.querySelector("#gearDialogTitle");
    if (title) title.textContent = `${getUiCopy("gearTitle")} · ${countGear(groups)}`;
    refs.gearDialogBody.innerHTML = gearListMarkup(groups);
    if (refs.gearCopyButton) {
      refs.gearCopyButton.textContent = getUiCopy("gearCopy");
      refs.gearCopyButton.disabled = !groups.length;
    }
    if (typeof refs.gearDialog.showModal === "function") refs.gearDialog.showModal();
    else refs.gearDialog.setAttribute("open", "");
  }

  function renderPrintGearList() {
    if (!refs.printGearList) return;
    const groups = computeGearList();
    refs.printGearList.innerHTML = groups.length
      ? `<h2>${escapeHtml(getUiCopy("gearTitle"))}</h2>${gearListMarkup(groups)}`
      : "";
  }

  // Colonne de droite des exports PNG / PDF : liste du materiel sous la vignette.
  function drawGearListOnCanvas(ctx, x, y, width, maxBottom) {
    const groups = computeGearList();
    if (!groups.length) return;
    const padding = Math.round(width * 0.06);
    const titleSize = Math.round(width * 0.062);
    const groupSize = Math.round(width * 0.045);
    const lineSize = Math.round(width * 0.05);
    const lineHeight = Math.round(lineSize * 1.5);
    const lines = [];
    groups.forEach(function (group) {
      lines.push({ kind: "group", text: group.label.toUpperCase() });
      group.rows.forEach(function (row) {
        lines.push({ kind: "row", count: `${row.count} ×`, text: row.title });
      });
    });
    const titleBlock = Math.round(titleSize * 2);
    const capacity = Math.max(1, Math.floor((maxBottom - y - titleBlock - padding * 2) / lineHeight));
    let visible = lines;
    let hidden = 0;
    if (lines.length > capacity) {
      visible = lines.slice(0, capacity - 1);
      hidden = lines.slice(capacity - 1).filter(function (line) { return line.kind === "row"; }).length;
    }
    const groupGap = Math.round(lineHeight * 0.45);
    const extraGaps = visible.filter(function (line, index) { return line.kind === "group" && index > 0; }).length * groupGap;
    const cardHeight = padding * 2 + titleBlock + (visible.length + (hidden ? 1 : 0)) * lineHeight + extraGaps;

    ctx.save();
    ctx.fillStyle = "rgba(9, 16, 28, 0.88)";
    roundRect(ctx, x, y, width, cardHeight, Math.round(width * 0.04));
    ctx.fill();
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#f1f5f9";
    ctx.font = canvasFont(titleSize, 700);
    ctx.fillText(`${getUiCopy("gearTitle")} · ${countGear(groups)}`, x + padding, y + padding + titleSize);
    let cursor = y + padding + titleBlock;
    const countWidth = Math.round(lineSize * 2.6);
    visible.forEach(function (line, index) {
      if (line.kind === "group" && index > 0) cursor += groupGap;
      if (line.kind === "group") {
        ctx.fillStyle = "rgba(255, 211, 156, 0.95)";
        ctx.font = canvasFont(groupSize, 700);
        ctx.fillText(fitText(ctx, line.text, width - padding * 2), x + padding, cursor + groupSize);
      } else {
        ctx.fillStyle = "rgba(241, 245, 249, 0.7)";
        ctx.font = canvasFont(lineSize, 600);
        ctx.fillText(line.count, x + padding, cursor + lineSize);
        ctx.fillStyle = "#f1f5f9";
        ctx.font = canvasFont(lineSize, 500);
        ctx.fillText(fitText(ctx, line.text, width - padding * 2 - countWidth), x + padding + countWidth, cursor + lineSize);
      }
      cursor += lineHeight;
    });
    if (hidden) {
      ctx.fillStyle = "rgba(241, 245, 249, 0.6)";
      ctx.font = canvasFont(lineSize, 500);
      ctx.fillText(getUiCopy("gearMore", { count: hidden }), x + padding, cursor + lineSize);
    }
    ctx.restore();
  }

  function fitText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let value = text;
    while (value.length > 1 && ctx.measureText(value + "…").width > maxWidth) value = value.slice(0, -1);
    return value + "…";
  }

  function isTextEntryTarget(target) {
    if (!target || !(target instanceof Element)) return false;
    if (target.isContentEditable) return true;
    if (target.tagName === "TEXTAREA" || target.tagName === "SELECT") return true;
    if (target.tagName !== "INPUT") return false;
    const type = (target.getAttribute("type") || "text").toLowerCase();
    return !["button", "checkbox", "radio", "range", "submit", "reset", "color"].includes(type);
  }

  function handleKeydown(event) {
    if (event.key === "Escape" && isCompactLibraryViewport() && !state.libraryCollapsed) {
      closeLibraryPanel();
      return;
    }

    // Les raccourcis ne s'appliquent jamais pendant une saisie (champs X, Y,
    // rotation, recherche) : Retour arriere y efface un caractere, pas l'element.
    if (isTextEntryTarget(event.target)) return;
    const page = document.querySelector(".page");
    if (page && page.dataset.appMode === "photo-lab") return;

    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && !event.altKey) {
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undoScene();
      } else if ((key === "z" && event.shiftKey) || key === "y") {
        event.preventDefault();
        redoScene();
      }
      return;
    }
    if (event.altKey) return;

    const item = getSelectedItem();
    if (!item) return;

    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      deleteSelectedItem();
      return;
    }

    const step = event.shiftKey ? 0.05 : 0.1;
    let changed = false;

    if (event.key === "ArrowLeft") {
      item.x = clampItemPosition(item, "x", item.x - step);
      changed = true;
    } else if (event.key === "ArrowRight") {
      item.x = clampItemPosition(item, "x", item.x + step);
      changed = true;
    } else if (event.key === "ArrowUp") {
      item.y = clampItemPosition(item, "y", item.y - step);
      changed = true;
    } else if (event.key === "ArrowDown") {
      item.y = clampItemPosition(item, "y", item.y + step);
      changed = true;
    } else if (event.key.toLowerCase() === "r") {
      item.rotation = normalizeDegrees(item.rotation + (event.shiftKey ? -10 : 10));
      changed = true;
    }

    if (changed) {
      event.preventDefault();
      renderAll();
    }
  }

  function handlePlanWheel(event) {
    const anchor = getCanvasPointFromEvent(event, refs.planCanvas);
    if (!anchor) return;
    const delta = event.deltaY < 0 ? 0.14 : -0.14;
    if (!delta) return;
    event.preventDefault();
    closeMenus();
    setPlanZoom(state.planZoom + delta, anchor);
  }

  function handleIsoWheel(event) {
    if (state.primaryView !== "iso") return;
    const delta = event.deltaY < 0 ? 0.14 : -0.14;
    if (!delta) return;
    event.preventDefault();
    closeMenus();
    setIsoZoom(state.isoZoom + delta);
  }

  function handleIsoPointerDown(event) {
    if (state.primaryView !== "iso") return;
    closeMenus();
    const canvasPoint = getCanvasPointFromEvent(event, refs.isoCanvas);
    if (!canvasPoint) return;
    updateIsoActivePointer(event, canvasPoint);

    if (state.isoActivePointers.size >= 2 && startIsoPinchGesture()) {
      drawIsoView();
    }
  }

  function handleIsoPointerMove(event) {
    if (state.primaryView !== "iso") return;
    const canvasPoint = getCanvasPointFromEvent(event, refs.isoCanvas);
    if (!canvasPoint) return;
    updateIsoActivePointer(event, canvasPoint);

    if (state.isoPinchGesture && state.isoPinchGesture.pointerIds.indexOf(event.pointerId) !== -1) {
      const first = state.isoActivePointers.get(state.isoPinchGesture.pointerIds[0]);
      const second = state.isoActivePointers.get(state.isoPinchGesture.pointerIds[1]);
      if (first && second) {
        const dx = second.x - first.x;
        const dy = second.y - first.y;
        const distance = Math.max(24, Math.sqrt(dx * dx + dy * dy));
        const nextZoom = state.isoPinchGesture.startZoom * (distance / state.isoPinchGesture.startDistance);
        setIsoZoom(nextZoom);
      }
    }
  }

  function handleIsoPointerUp(event) {
    clearIsoActivePointer(event.pointerId);
  }

  function handleIsoPointerLeave(event) {
    if (event) clearIsoActivePointer(event.pointerId);
  }

  function handleStageViewPaneKeydown(event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    const pane = event.currentTarget;
    if (!pane || pane.classList.contains("is-main")) return;
    event.preventDefault();
    setPrimaryView(pane.getAttribute("data-stage-view-pane"));
  }

  function handlePointerDown(event) {
    closeMenus();
    const canvasPoint = getCanvasPointFromEvent(event, refs.planCanvas);
    if (!canvasPoint) return;
    updateActivePointer(event, canvasPoint);

    if (state.activePointers.size >= 2 && startPinchGesture()) {
      drawPlanView();
      return;
    }

    const point = planToStudio(canvasPoint.x, canvasPoint.y, getPlanMetrics(refs.planCanvas.width, refs.planCanvas.height));
    if (!point) return;

    if (state.measurementMode) {
      const measurePoint = resolveMeasurePoint(point.x, point.y);
      if (!state.measureStart || state.measureEnd) {
        state.measureStart = measurePoint;
        state.measurePreview = null;
        state.measureEnd = null;
      } else {
        state.measureEnd = measurePoint;
        state.measurePreview = null;
      }
      drawPlanView();
      return;
    }

    const selected = getSelectedItem();
    if (selected && isOnRotateHandle(point.x, point.y, selected)) {
      state.interaction = {
        mode: "rotate",
        pointerId: event.pointerId,
        itemId: selected.id
      };
      refs.planCanvas.setPointerCapture(event.pointerId);
      refs.planCanvas.style.cursor = "grabbing";
      return;
    }

    const hit = hitTest(point.x, point.y);
    if (!hit) {
      state.selectedId = null;
      state.interaction = null;
      renderAll();
      return;
    }

    state.selectedId = hit.id;
    state.interaction = {
      mode: "drag",
      pointerId: event.pointerId,
      itemId: hit.id,
      offsetX: point.x - hit.x,
      offsetY: point.y - hit.y
    };
    refs.planCanvas.setPointerCapture(event.pointerId);
    refs.planCanvas.style.cursor = "grabbing";
    renderAll();
  }

  function handlePointerMove(event) {
    const canvasPoint = getCanvasPointFromEvent(event, refs.planCanvas);
    if (!canvasPoint) return;
    updateActivePointer(event, canvasPoint);

    if (state.pinchGesture && state.pinchGesture.pointerIds.indexOf(event.pointerId) !== -1) {
      const first = state.activePointers.get(state.pinchGesture.pointerIds[0]);
      const second = state.activePointers.get(state.pinchGesture.pointerIds[1]);
      if (first && second) {
        const dx = second.x - first.x;
        const dy = second.y - first.y;
        const distance = Math.max(24, Math.sqrt(dx * dx + dy * dy));
        const midpoint = {
          x: (first.x + second.x) / 2,
          y: (first.y + second.y) / 2
        };
        const nextZoom = state.pinchGesture.startZoom * (distance / state.pinchGesture.startDistance);
        setPlanZoom(nextZoom, midpoint);
      }
      return;
    }

    const point = planToStudio(canvasPoint.x, canvasPoint.y, getPlanMetrics(refs.planCanvas.width, refs.planCanvas.height));
    if (!point) return;

    if (state.measurementMode) {
      if (state.measureStart && !state.measureEnd) {
        state.measurePreview = resolveMeasurePoint(point.x, point.y);
      }
      refs.planCanvas.style.cursor = "crosshair";
      drawPlanView();
      return;
    }

    if (state.interaction && state.interaction.pointerId === event.pointerId) {
      const item = findItem(state.interaction.itemId);
      if (!item) return;

      if (state.interaction.mode === "drag") {
        item.x = clampItemPosition(item, "x", point.x - state.interaction.offsetX);
        item.y = clampItemPosition(item, "y", point.y - state.interaction.offsetY);
      } else if (state.interaction.mode === "rotate") {
        item.rotation = normalizeDegrees(radiansToDegrees(Math.atan2(point.y - item.y, point.x - item.x)));
      }

      renderAll();
      return;
    }

    const selected = getSelectedItem();
    const hoverHandle = selected ? isOnRotateHandle(point.x, point.y, selected) : false;
    const hoverItem = hoverHandle ? selected : hitTest(point.x, point.y);
    state.hoverHandle = hoverHandle;
    state.hoverItemId = hoverItem ? hoverItem.id : null;

    if (hoverHandle) refs.planCanvas.style.cursor = "crosshair";
    else if (hoverItem) refs.planCanvas.style.cursor = "grab";
    else refs.planCanvas.style.cursor = "default";

    drawPlanView();
  }

  function handlePointerUp(event) {
    clearActivePointer(event.pointerId);
    if (state.pinchGesture) return;
    if (state.measurementMode) return;
    if (state.interaction && state.interaction.pointerId === event.pointerId) {
      state.interaction = null;
      refs.planCanvas.releasePointerCapture(event.pointerId);
      refs.planCanvas.style.cursor = "default";
      renderAll();
    }
  }

  function handlePointerLeave(event) {
    if (event) clearActivePointer(event.pointerId);
    if (state.pinchGesture) return;
    if (state.measurementMode) {
      if (!state.measureEnd) state.measurePreview = null;
      refs.planCanvas.style.cursor = "crosshair";
      drawPlanView();
      return;
    }

    if (!state.interaction) {
      state.hoverHandle = false;
      state.hoverItemId = null;
      refs.planCanvas.style.cursor = "default";
      drawPlanView();
    }
  }

  function getCanvasPointFromEvent(event, canvas) {
    const targetCanvas = canvas || refs.planCanvas;
    if (!targetCanvas) return null;
    const rect = targetCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const ratioX = targetCanvas.width / rect.width;
    const ratioY = targetCanvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * ratioX,
      y: (event.clientY - rect.top) * ratioY
    };
  }


  function resolveMeasurePoint(studioX, studioY) {
    const hit = hitTest(studioX, studioY);
    if (hit) {
      return {
        x: hit.x,
        y: hit.y,
        label: getLocalizedItemLabel(hit)
      };
    }

    return {
      x: clamp(studioX, 0, STUDIO.width),
      y: clamp(studioY, 0, STUDIO.depth),
      label: ""
    };
  }

  function hitTest(studioX, studioY) {
    const items = state.items.slice().reverse();
    for (let index = 0; index < items.length; index += 1) {
      if (isPointInsideItem(studioX, studioY, items[index])) {
        return items[index];
      }
    }
    return null;
  }

  function isPointInsideItem(studioX, studioY, item) {
    const radians = degreesToRadians(item.rotation);
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    const dx = studioX - item.x;
    const dy = studioY - item.y;
    const localX = dx * cos + dy * sin;
    const localY = -dx * sin + dy * cos;

    if (item.shape === "circle" || item.shape === "ellipse") {
      const rx = item.width / 2;
      const ry = item.depth / 2;
      return ((localX * localX) / (rx * rx)) + ((localY * localY) / (ry * ry)) <= 1;
    }

    return Math.abs(localX) <= item.width / 2 && Math.abs(localY) <= item.depth / 2;
  }

  function isOnRotateHandle(studioX, studioY, item) {
    const handle = getRotateHandle(item);
    const dx = studioX - handle.x;
    const dy = studioY - handle.y;
    return Math.sqrt(dx * dx + dy * dy) <= 0.18;
  }

  function getRotateHandle(item) {
    const distance = Math.max(item.width, item.depth) * 0.7 + 0.45;
    const radians = degreesToRadians(item.rotation);
    return {
      x: item.x + Math.cos(radians) * distance,
      y: item.y + Math.sin(radians) * distance
    };
  }

  function clampItemPosition(item, axis, value) {
    const radius = Math.max(item.width, item.depth) * 0.5;
    if (axis === "x") {
      return clamp(value, radius + 0.18, STUDIO.width - radius - 0.18);
    }
    return clamp(value, radius + 0.2, STUDIO.depth - radius - 0.18);
  }

  function drawPlanView(targetCtx, width, height, options) {
    const ctx = targetCtx || planCtx;
    // Plan affiche en vignette (a l'ecran ou dans un export) : sans etiquettes ni cotes.
    const compact = options && typeof options.compact === "boolean"
      ? options.compact
      : (!targetCtx && state.primaryView === "iso");
    const canvasWidth = width || refs.planCanvas.width;
    const canvasHeight = height || refs.planCanvas.height;
    const metrics = getPlanMetrics(canvasWidth, canvasHeight);
    const floor = getFloorColor();
    const backdrop = getBackdropColor();

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    planLabelQueue = [];

    const bg = ctx.createLinearGradient(0, 0, 0, canvasHeight);
    bg.addColorStop(0, "rgba(255,255,255,0.07)");
    bg.addColorStop(1, "rgba(255,255,255,0.02)");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    const stageLeft = metrics.left;
    const stageTop = metrics.top;
    const stageWidth = STUDIO.width * metrics.scale;
    const stageHeight = STUDIO.depth * metrics.scale;

    const shell = ctx.createLinearGradient(stageLeft, stageTop, stageLeft, stageTop + stageHeight);
    shell.addColorStop(0, lightenHex(floor.color, 0.14));
    shell.addColorStop(1, darkenHex(floor.color, 0.18));
    roundRect(ctx, stageLeft, stageTop, stageWidth, stageHeight, PLAN_CORNER_RADIUS * metrics.unit);
    ctx.fillStyle = shell;
    ctx.fill();

    drawPlanBackdrop(ctx, metrics, backdrop.color);
    drawPlanGrid(ctx, metrics);
    // Aperçu de l'éclairage (à l'écran seulement, pas dans les exports).
    const lit = targetCtx ? null : getLightField();
    if (lit) {
      drawPlanLightMap(ctx, metrics, lit);
      if (!compact) drawPlanContours(ctx, metrics, lit);
    }
    if (!compact) drawPlanMeasures(ctx, metrics);

    drawPlanItems(ctx, metrics, lit);

    if (compact) {
      planLabelQueue = [];
      return;
    }

    const measurementGuides = state.measurementMode ? getMeasurementModeGuides() : [];
    if (measurementGuides.length) {
      const theme = getCanvasTheme();
      drawMeasurementGuides(ctx, measurementGuides, metrics, {
        stroke: theme.measureModeLine,
        border: theme.measureModeBorder,
        fill: theme.measureBg,
        text: theme.measureText
      });
    }

    const selected = getSelectedItem();
    if (selected) {
      if (!state.measurementMode || !measurementGuides.length) {
        drawSelectedMeasurementGuides(ctx, selected, metrics);
      }
      drawSelectionOutline(ctx, selected, metrics);
    }

    drawManualMeasurement(ctx, metrics);
    queuePlanItemLabels(metrics);
    flushPlanLabels(ctx, metrics);
  }

  function drawPlanBackdrop(ctx, metrics, color) {
    const width = STUDIO.width * metrics.scale;
    const depth = STUDIO.backdropDepth * metrics.scale;
    const left = metrics.left;
    const top = metrics.top;

    // Mur de fond : bande pleine, puis arrondi du cyclo rendu par un degrade d'ombre.
    const backdropGradient = ctx.createLinearGradient(0, top, 0, top + depth);
    backdropGradient.addColorStop(0, lightenHex(color, 0.12));
    backdropGradient.addColorStop(1, darkenHex(color, 0.06));
    roundTopRect(ctx, left, top, width, depth, PLAN_CORNER_RADIUS * metrics.unit);
    ctx.fillStyle = backdropGradient;
    ctx.fill();

    const sweep = 18 * metrics.unit;
    const sweepGradient = ctx.createLinearGradient(0, top + depth, 0, top + depth + sweep);
    sweepGradient.addColorStop(0, rgbaFromHex(darkenHex(color, 0.35), 0.28));
    sweepGradient.addColorStop(1, rgbaFromHex(darkenHex(color, 0.35), 0));
    ctx.fillStyle = sweepGradient;
    ctx.fillRect(left, top + depth, width, sweep);

    ctx.strokeStyle = rgbaFromHex(darkenHex(color, 0.3), 0.55);
    ctx.lineWidth = Math.max(1, 1.5 * metrics.unit);
    ctx.beginPath();
    ctx.moveTo(left, top + depth);
    ctx.lineTo(left + width, top + depth);
    ctx.stroke();
  }


  function drawPlanGrid(ctx, metrics) {
    const left = metrics.left;
    const top = metrics.top;
    const width = STUDIO.width * metrics.scale;
    const height = STUDIO.depth * metrics.scale;
    const floorTop = top + STUDIO.backdropDepth * metrics.scale;
    const hairline = Math.max(1, (metrics.px || 1));

    ctx.save();
    // Grille uniquement sur le sol, pas sur le mur de fond.
    ctx.beginPath();
    ctx.rect(left, floorTop, width, top + height - floorTop);
    ctx.clip();

    // Traits fins tous les 50 cm, traits marques tous les metres.
    [[0.5, "rgba(255,255,255,0.16)"], [1, "rgba(255,255,255,0.34)"]].forEach(function (pass) {
      const step = pass[0];
      ctx.strokeStyle = pass[1];
      ctx.lineWidth = hairline;
      ctx.beginPath();
      for (let x = step; x < STUDIO.width; x += step) {
        if (step === 0.5 && Number.isInteger(x)) continue;
        const px = Math.round(left + x * metrics.scale) + 0.5;
        ctx.moveTo(px, floorTop);
        ctx.lineTo(px, top + height);
      }
      for (let y = step; y < STUDIO.depth; y += step) {
        if (step === 0.5 && Number.isInteger(y)) continue;
        const py = Math.round(top + y * metrics.scale) + 0.5;
        if (py <= floorTop) continue;
        ctx.moveTo(left, py);
        ctx.lineTo(left + width, py);
      }
      ctx.stroke();
    });

    ctx.restore();

    ctx.strokeStyle = "rgba(7, 10, 16, 0.28)";
    ctx.lineWidth = 2 * metrics.unit;
    roundRect(ctx, left, top, width, height, PLAN_CORNER_RADIUS * metrics.unit);
    ctx.stroke();
  }


  function drawPlanMeasures(ctx, metrics) {
    ctx.save();
    const fontSize = Math.max(12 * metrics.unit, 13 * (metrics.px || 1));
    const offset = fontSize * 1.6;
    ctx.fillStyle = getCanvasTheme().dimensionText;
    ctx.font = canvasFont(fontSize, 600);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isolateNumbers(`${STUDIO.width} m`), metrics.left + (STUDIO.width * metrics.scale) / 2, metrics.top + STUDIO.depth * metrics.scale + offset);
    ctx.save();
    ctx.translate(metrics.left - offset, metrics.top + (STUDIO.depth * metrics.scale) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(isolateNumbers(`${STUDIO.depth} m`), 0, 0);
    ctx.restore();
    ctx.restore();
  }

  // Gélatines : couleur du faisceau sur le plan.
  const GEL_BEAM_COLORS = {
    "flash-gel-orange": "rgba(255, 150, 60, 0.26)",
    "flash-gel-blue": "rgba(90, 150, 255, 0.26)",
    "flash-gel-red": "rgba(240, 60, 70, 0.26)",
    "flash-gel-teal": "rgba(40, 200, 200, 0.26)"
  };

  function getPlanBeamConfig(item) {
    const kind = getVariantVisualKind(item.variantId, item.family);
    if (kind === "camera") return { lengthMeters: 2.7, widthMeters: 0.55, color: "rgba(116, 180, 255, 0.14)" };
    if (kind === "softbox-octa" || kind === "softbox-rect" || kind === "softbox-parabolic") return { lengthMeters: 2.45, widthMeters: 0.82, color: "rgba(255, 232, 184, 0.18)" };
    if (kind === "striplight") return { lengthMeters: 2.6, widthMeters: 0.48, color: "rgba(255, 232, 184, 0.16)" };
    if (kind === "tube") return { lengthMeters: 2.2, widthMeters: 0.3, color: "rgba(179, 228, 255, 0.14)" };
    if (kind === "led-panel" || kind === "ringlight") return { lengthMeters: 2.2, widthMeters: 0.6, color: "rgba(255, 236, 198, 0.15)" };
    if (kind === "umbrella" || kind === "lantern") return { lengthMeters: 2.4, widthMeters: 0.92, color: "rgba(255, 237, 206, 0.15)" };
    if (kind === "spot-head" && GEL_BEAM_COLORS[item.variantId]) return { lengthMeters: 2.8, widthMeters: 0.38, color: GEL_BEAM_COLORS[item.variantId] };
    if (item.variantId === "flash-snoot") return { lengthMeters: 3.0, widthMeters: 0.14, color: "rgba(255, 225, 157, 0.22)" };
    if (item.variantId === "flash-grid-20") return { lengthMeters: 3.0, widthMeters: 0.2, color: "rgba(255, 225, 157, 0.2)" };
    if (item.variantId === "flash-grid-40") return { lengthMeters: 2.9, widthMeters: 0.3, color: "rgba(255, 225, 157, 0.19)" };
    if (item.variantId === "flash-background") return { lengthMeters: 1.8, widthMeters: 1.2, color: "rgba(255, 225, 157, 0.14)" };
    if (kind === "beauty-dish" || kind === "spot-head" || kind === "speedlight") return { lengthMeters: 2.8, widthMeters: 0.38, color: "rgba(255, 225, 157, 0.18)" };
    if (kind === "spot-projector") return { lengthMeters: 3.1, widthMeters: 0.22, color: "rgba(255, 219, 140, 0.22)" };
    if (kind === "window") return { lengthMeters: 3.0, widthMeters: 1.1, color: "rgba(214, 234, 255, 0.18)" };
    if (kind === "desk-lamp") return { lengthMeters: 1.6, widthMeters: 0.4, color: "rgba(255, 214, 140, 0.16)" };
    return null;
  }


  // Elements du plan : faisceaux lumineux au sol, puis modeles 3D vus de dessus.
  function drawPlanItems(ctx, metrics, lit) {
    if (!lit) {
      state.items.forEach(function (item) {
        const beam = getPlanBeamConfig(item);
        if (beam) drawPlanBeam(ctx, item, metrics, beam.lengthMeters, beam.widthMeters, beam.color);
      });
    }
    const view = StudioModels.planView(function (p) {
      return [metrics.left + p[0] * metrics.scale, metrics.top + p[1] * metrics.scale];
    }, Math.max(0.6, (metrics.px || 1) * 0.8));
    if (lit) {
      view.lightField = lit.shade;
      view.roomLight = ROOM_LIGHT;
    }
    StudioModels.render(ctx, getItemModelInstances(state.items), view);
  }


  // ---------------------------------------------------------------------------
  // Etiquettes du plan : elles sont mises en file pendant le rendu, puis placees
  // a la fin pour eviter les objets, la poignee de rotation et les autres etiquettes.
  // ---------------------------------------------------------------------------
  function getCanvasFontFamily() {
    if (!getCanvasFontFamily.cached) {
      const value = getComputedStyle(document.documentElement).getPropertyValue("--font-base").trim();
      getCanvasFontFamily.cached = value || "Inter, system-ui, sans-serif";
    }
    return getCanvasFontFamily.cached;
  }

  const CANVAS_THEME_DEFAULTS = {
    labelBg: "rgba(8, 12, 18, 0.88)",
    labelBgSelected: "rgba(8, 12, 18, 0.96)",
    labelBorder: "rgba(255, 255, 255, 0.14)",
    labelBorderSelected: "rgba(140, 220, 255, 0.55)",
    labelText: "rgba(247, 241, 235, 0.98)",
    leader: "rgba(8, 12, 18, 0.55)",
    dimensionText: "rgba(238, 245, 255, 0.82)",
    measureLine: "rgba(143, 208, 255, 0.62)",
    measureBorder: "rgba(143, 208, 255, 0.4)",
    measureBg: "rgba(9, 16, 28, 0.9)",
    measureText: "rgba(240, 248, 255, 0.96)",
    measureModeLine: "rgba(255, 190, 114, 0.72)",
    measureModeBorder: "rgba(255, 190, 114, 0.35)",
    manualLine: "rgba(251, 191, 36, 0.92)",
    manualPoint: "#fbbf24",
    manualBorder: "rgba(251, 191, 36, 0.45)",
    manualText: "#fff7e0",
    selection: "rgba(116, 180, 255, 0.95)",
    handle: "#ffb561",
    handleHover: "#ffd49a"
  };

  // Couleurs d'interface du canvas, definies en variables CSS (--canvas-*) dans
  // css/simple-studio.css ; les valeurs ci-dessus servent de secours.
  function getCanvasTheme() {
    if (getCanvasTheme.cached) return getCanvasTheme.cached;
    const styles = getComputedStyle(document.documentElement);
    const theme = {};
    Object.keys(CANVAS_THEME_DEFAULTS).forEach(function (key) {
      const cssName = "--canvas-" + key.replace(/[A-Z]/g, function (letter) { return "-" + letter.toLowerCase(); });
      theme[key] = styles.getPropertyValue(cssName).trim() || CANVAS_THEME_DEFAULTS[key];
    });
    getCanvasTheme.cached = theme;
    return theme;
  }

  function canvasFont(sizePx, weight) {
    return `${weight || 500} ${Math.round(sizePx)}px ${getCanvasFontFamily()}`;
  }

  // Isole chaque valeur chiffree (1.66 m, 58 x 58 cm, f/5.9, 72%) dans un bloc
  // gauche-a-droite, pour qu'elle reste lisible dans une phrase en arabe.

  function isolateNumbers(text) {
    if (state.language !== "ar") return String(text);
    return String(text).replace(NUMERIC_TOKEN, function (match) {
      return "\u2066" + match + "\u2069";
    });
  }

  function getPlanLabelFontSize(metrics) {
    return Math.max(11 * metrics.unit, 12 * (metrics.px || 1));
  }

  function measurePlanLabel(ctx, text, metrics, weight) {
    const fontSize = getPlanLabelFontSize(metrics);
    ctx.save();
    ctx.font = canvasFont(fontSize, weight);
    const textWidth = ctx.measureText(isolateNumbers(text)).width;
    ctx.restore();
    return {
      width: textWidth + fontSize * 1.7,
      height: Math.round(fontSize * 1.85),
      fontSize: fontSize
    };
  }

  function queuePlanItemLabels(metrics) {
    const selectedId = state.selectedId;
    const ordered = state.items.slice().sort(function (a, b) {
      return (b.id === selectedId) - (a.id === selectedId);
    });
    ordered.forEach(function (item) {
      planLabelQueue.push({
        kind: "item",
        itemId: item.id,
        text: getLocalizedItemLabel(item),
        anchor: studioToPlan(item.x, item.y, metrics),
        radius: Math.max(item.width, item.depth) * metrics.scale * 0.5,
        selected: item.id === selectedId
      });
    });
  }

  function queueMeasureLabel(text, from, to, labelT, palette) {
    planLabelQueue.push({
      kind: "measure",
      text: text,
      from: from,
      to: to,
      labelT: typeof labelT === "number" ? labelT : 0.5,
      palette: palette
    });
  }

  function rectOverlapArea(a, b) {
    const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return w > 0 && h > 0 ? w * h : 0;
  }

  function getPlanLabelObstacles(metrics) {
    const obstacles = state.items.map(function (item) {
      const center = studioToPlan(item.x, item.y, metrics);
      const half = Math.max(item.width, item.depth) * metrics.scale * 0.5;
      return { itemId: item.id, x: center.x - half, y: center.y - half, w: half * 2, h: half * 2 };
    });
    const selected = getSelectedItem();
    if (selected) {
      const handlePoint = getRotateHandle(selected);
      const handle = studioToPlan(handlePoint.x, handlePoint.y, metrics);
      const r = 12 * metrics.unit;
      obstacles.push({ x: handle.x - r, y: handle.y - r, w: r * 2, h: r * 2, weight: 4 });
    }
    return obstacles;
  }

  function getItemLabelCandidates(entry, size) {
    const gap = 6 * (size.fontSize / 12);
    const r = Math.max(entry.radius, 8);
    const a = entry.anchor;
    const out = [];
    [1, 1.9].forEach(function (ring) {
      const dy = r * ring + size.height / 2 + gap;
      const dx = r * ring + size.width / 2 + gap;
      out.push(
        { x: a.x, y: a.y - dy },
        { x: a.x, y: a.y + dy },
        { x: a.x + dx, y: a.y },
        { x: a.x - dx, y: a.y },
        { x: a.x + dx * 0.8, y: a.y - dy * 0.8 },
        { x: a.x - dx * 0.8, y: a.y - dy * 0.8 },
        { x: a.x + dx * 0.8, y: a.y + dy * 0.8 },
        { x: a.x - dx * 0.8, y: a.y + dy * 0.8 }
      );
    });
    return out;
  }

  function getMeasureLabelCandidates(entry, size) {
    const out = [];
    const dx = entry.to.x - entry.from.x;
    const dy = entry.to.y - entry.from.y;
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length;
    const ny = dx / length;
    const shift = size.height * 0.9;
    [entry.labelT, 0.35, 0.65, 0.25, 0.75].forEach(function (t) {
      const x = entry.from.x + dx * t;
      const y = entry.from.y + dy * t;
      out.push(
        { x: x, y: y },
        { x: x + nx * shift, y: y + ny * shift },
        { x: x - nx * shift, y: y - ny * shift }
      );
    });
    return out;
  }

  function flushPlanLabels(ctx, metrics) {
    const queue = planLabelQueue;
    planLabelQueue = [];
    if (!queue.length) return;

    const bounds = {
      left: metrics.left + 6 * metrics.unit,
      top: metrics.top + 6 * metrics.unit,
      right: metrics.left + metrics.stageWidth - 6 * metrics.unit,
      bottom: metrics.top + metrics.stageHeight - 6 * metrics.unit
    };
    const obstacles = getPlanLabelObstacles(metrics);
    const placed = [];
    const ordered = queue.filter(function (entry) { return entry.kind === "measure"; })
      .concat(queue.filter(function (entry) { return entry.kind !== "measure"; }));

    ordered.forEach(function (entry) {
      const weight = entry.kind === "item" && entry.selected ? 650 : 550;
      const size = measurePlanLabel(ctx, entry.text, metrics, weight);
      const candidates = entry.kind === "measure"
        ? getMeasureLabelCandidates(entry, size)
        : getItemLabelCandidates(entry, size);
      let best = null;

      candidates.forEach(function (candidate, index) {
        const x = clamp(candidate.x - size.width / 2, bounds.left, Math.max(bounds.left, bounds.right - size.width));
        const y = clamp(candidate.y - size.height / 2, bounds.top, Math.max(bounds.top, bounds.bottom - size.height));
        const rect = { x: x, y: y, w: size.width, h: size.height };
        // Petite penalite par rang : a recouvrement egal, on garde la position la plus naturelle.
        let score = index * 0.5;
        placed.forEach(function (other) {
          score += rectOverlapArea(rect, other) * 6;
        });
        obstacles.forEach(function (obstacle) {
          if (obstacle.itemId && obstacle.itemId === entry.itemId) return;
          score += rectOverlapArea(rect, obstacle) * (obstacle.weight || 1);
        });
        if (!best || score < best.score) best = { rect: rect, score: score, index: index };
      });

      placed.push(best.rect);
      drawPlanLabel(ctx, entry, best.rect, size, weight, metrics, entry.kind === "item" && best.index >= 8);
    });
  }

  function drawPlanLabel(ctx, entry, rect, size, weight, metrics, needsLeader) {
    const theme = getCanvasTheme();
    const palette = entry.kind === "measure"
      ? Object.assign({
        fill: theme.measureBg,
        border: theme.measureBorder,
        text: theme.measureText
      }, entry.palette || {})
      : {
        fill: entry.selected ? theme.labelBgSelected : theme.labelBg,
        border: entry.selected ? theme.labelBorderSelected : theme.labelBorder,
        text: theme.labelText
      };
    const lineWidth = Math.max(1, 1.2 * metrics.unit);

    ctx.save();
    if (needsLeader && entry.anchor) {
      // Etiquette eloignee de son objet : trait de rappel.
      ctx.strokeStyle = theme.leader;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.moveTo(entry.anchor.x, entry.anchor.y);
      ctx.lineTo(clamp(entry.anchor.x, rect.x, rect.x + rect.w), clamp(entry.anchor.y, rect.y, rect.y + rect.h));
      ctx.stroke();
    }
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, rect.h / 2);
    ctx.fillStyle = palette.fill;
    ctx.fill();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    ctx.font = canvasFont(size.fontSize, weight);
    ctx.fillStyle = palette.text;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isolateNumbers(entry.text), rect.x + rect.w / 2, rect.y + rect.h / 2 + size.fontSize * 0.06);
    ctx.restore();
  }

  function getSelectedMeasurementGuides(item) {
    const guides = [];

    if (item.family === "subject") {
      guides.push({
        from: { x: item.x, y: item.y },
        to: { x: item.x, y: getBackdropMeasureY(item) },
        label: formatDistanceLabel(getBackdropDistance(item))
      });

      const camera = getNearestItemByFamily(item, "camera");
      if (camera) {
        guides.push({
          from: { x: item.x, y: item.y },
          to: { x: camera.x, y: camera.y },
          label: formatDistanceLabel(distanceBetweenItems(item, camera))
        });
      }

      const mainLight = getNearestEmitter(item);
      if (mainLight) {
        const estimate = getLightEstimation(mainLight, item);
        guides.push({
          from: { x: item.x, y: item.y },
          to: { x: mainLight.x, y: mainLight.y },
          label: `${getUiCopy("guideMainLight")} ${formatDistanceLabel(estimate.distance)} · ${formatFStopLabel(estimate.fStop)}`
        });
      }

      return guides;
    }

    const subject = getNearestItemByFamily(item, "subject");
    if (!subject) return guides;

    let label = formatDistanceLabel(distanceBetweenItems(item, subject));
    if (isLightEmitter(item)) {
      const estimate = getLightEstimation(item, subject);
      label = `${formatDistanceLabel(estimate.distance)} · ${formatAngleLabel(estimate.angle)} · ${formatFStopLabel(estimate.fStop)}`;
    }

    guides.push({
      from: { x: item.x, y: item.y },
      to: { x: subject.x, y: subject.y },
      label: label
    });

    return guides;
  }

  function getMeasurementModeSubject() {
    const selected = getSelectedItem();
    if (selected && selected.family === "subject") return selected;

    const subjects = state.items.filter(function (item) {
      return item.family === "subject";
    });
    if (!subjects.length) return null;
    if (!selected) return subjects[0];

    return subjects.reduce(function (closest, item) {
      if (!closest) return item;
      return distanceBetweenItems(selected, item) < distanceBetweenItems(selected, closest) ? item : closest;
    }, null);
  }

  function getMeasurementModeGuides() {
    const subject = getMeasurementModeSubject();
    if (!subject) {
      const selected = getSelectedItem();
      return selected ? getSelectedMeasurementGuides(selected) : [];
    }

    const guides = [{
      from: { x: subject.x, y: subject.y },
      to: { x: subject.x, y: getBackdropMeasureY(subject) },
      label: `${getUiCopy("metricBackdropDistance")} · ${formatDistanceLabel(getBackdropDistance(subject))}`,
      distance: getBackdropDistance(subject),
      labelT: 0.38
    }];

    state.items.forEach(function (item) {
      if (item.id === subject.id) return;
      const distance = distanceBetweenItems(subject, item);
      guides.push({
        from: { x: subject.x, y: subject.y },
        to: { x: item.x, y: item.y },
        label: `${getLocalizedItemLabel(item)} · ${formatDistanceLabel(distance)}`,
        distance: distance,
        labelT: 0.72
      });
    });

    return guides.sort(function (a, b) {
      return (b.distance || 0) - (a.distance || 0);
    });
  }

  function drawMeasurementGuides(ctx, guides, metrics, palette) {
    if (!guides.length) return;

    const theme = getCanvasTheme();
    const colors = Object.assign({
      stroke: theme.measureLine,
      border: theme.measureBorder,
      fill: theme.measureBg,
      text: theme.measureText
    }, palette || {});

    ctx.save();
    ctx.setLineDash([10 * metrics.unit, 8 * metrics.unit]);
    ctx.lineWidth = 2 * metrics.unit;
    ctx.strokeStyle = colors.stroke;

    guides.forEach(function (guide) {
      const from = studioToPlan(guide.from.x, guide.from.y, metrics);
      const to = studioToPlan(guide.to.x, guide.to.y, metrics);
      const labelT = typeof guide.labelT === "number" ? guide.labelT : 0.5;

      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();

      queueMeasureLabel(guide.label, from, to, labelT, {
        fill: colors.fill,
        border: colors.border,
        text: colors.text
      });
    });

    ctx.restore();
  }

  function drawSelectedMeasurementGuides(ctx, item, metrics) {
    drawMeasurementGuides(ctx, getSelectedMeasurementGuides(item), metrics);
  }

  function drawManualMeasurement(ctx, metrics) {
    if (!state.measureStart) return;
    const endPoint = state.measureEnd || state.measurePreview;
    if (!endPoint) return;

    const start = studioToPlan(state.measureStart.x, state.measureStart.y, metrics);
    const end = studioToPlan(endPoint.x, endPoint.y, metrics);
    const distance = formatDistanceLabel(distanceBetweenItems(state.measureStart, endPoint));
    const labelParts = [];

    if (state.measureStart.label) labelParts.push(state.measureStart.label);
    if (endPoint.label) labelParts.push(endPoint.label);

    const label = labelParts.length ? `${labelParts.join(" <-> ")} · ${distance}` : distance;

    const theme = getCanvasTheme();
    ctx.save();
    ctx.strokeStyle = theme.manualLine;
    ctx.setLineDash([12 * metrics.unit, 8 * metrics.unit]);
    ctx.lineWidth = 2.2 * metrics.unit;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.setLineDash([]);

    [start, end].forEach(function (point) {
      ctx.beginPath();
      ctx.arc(point.x, point.y, 5 * metrics.unit, 0, Math.PI * 2);
      ctx.fillStyle = theme.manualPoint;
      ctx.fill();
      ctx.strokeStyle = "rgba(12, 20, 34, 0.88)";
      ctx.lineWidth = 1.6 * metrics.unit;
      ctx.stroke();
    });

    queueMeasureLabel(label, start, end, 0.5, {
      fill: theme.measureBg,
      border: theme.manualBorder,
      text: theme.manualText
    });
    ctx.restore();
  }

  function drawSelectionOutline(ctx, item, metrics) {
    const center = studioToPlan(item.x, item.y, metrics);
    const width = item.width * metrics.scale;
    const depth = item.depth * metrics.scale;
    const handle = studioToPlan(getRotateHandle(item).x, getRotateHandle(item).y, metrics);

    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.rotate(degreesToRadians(item.rotation));
    const theme = getCanvasTheme();
    ctx.strokeStyle = theme.selection;
    ctx.lineWidth = 3 * metrics.unit;
    if (item.shape === "circle" || item.shape === "ellipse") {
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(0, width * 0.7), Math.max(0, depth * 0.7), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      roundRect(ctx, -width / 2 - 8 * metrics.unit, -depth / 2 - 8 * metrics.unit, width + 16 * metrics.unit, depth + 16 * metrics.unit, 18 * metrics.unit);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = theme.handle;
    ctx.lineWidth = 2.6 * metrics.unit;
    ctx.beginPath();
    ctx.moveTo(center.x, center.y);
    ctx.lineTo(handle.x, handle.y);
    ctx.stroke();
    ctx.fillStyle = state.hoverHandle ? theme.handleHover : theme.handle;
    ctx.beginPath();
    ctx.arc(handle.x, handle.y, 8 * metrics.unit, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2 * metrics.unit;
    ctx.strokeStyle = "rgba(17, 20, 27, 0.8)";
    ctx.stroke();
    ctx.restore();
  }





  function drawPlanBeam(ctx, item, metrics, lengthMeters, widthMeters, color) {
    const center = studioToPlan(item.x, item.y, metrics);
    const angle = degreesToRadians(item.rotation);
    const length = lengthMeters * metrics.scale;
    const halfSpread = widthMeters * metrics.scale;
    const forwardX = Math.cos(angle);
    const forwardY = Math.sin(angle);
    const sideX = -Math.sin(angle);
    const sideY = Math.cos(angle);

    const tipX = center.x + forwardX * length;
    const tipY = center.y + forwardY * length;
    const leftX = center.x + sideX * halfSpread;
    const leftY = center.y + sideY * halfSpread;
    const rightX = center.x - sideX * halfSpread;
    const rightY = center.y - sideY * halfSpread;

    const beamColor = isLightEmitter(item) ? scaleColorAlpha(color, 0.55 + (clampPowerPercent(item.power) / 100) * 0.9) : color;
    const gradient = ctx.createLinearGradient(center.x, center.y, tipX, tipY);
    gradient.addColorStop(0, beamColor);
    gradient.addColorStop(1, "rgba(255,255,255,0)");

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(leftX, leftY);
    ctx.lineTo(rightX, rightY);
    ctx.lineTo(tipX + sideX * halfSpread * 0.9, tipY + sideY * halfSpread * 0.34);
    ctx.lineTo(tipX - sideX * halfSpread * 0.9, tipY - sideY * halfSpread * 0.34);
    ctx.closePath();
    ctx.fill();
  }



  function drawIsoView(targetCtx, width, height) {
    const ctx = targetCtx || isoCtx;
    const canvasWidth = width || refs.isoCanvas.width;
    const canvasHeight = height || refs.isoCanvas.height;
    const metrics = getIsoMetrics(canvasWidth, canvasHeight);
    const floor = getFloorColor();
    const backdrop = getBackdropColor();

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const bg = ctx.createLinearGradient(0, 0, 0, canvasHeight);
    bg.addColorStop(0, "rgba(255,255,255,0.08)");
    bg.addColorStop(1, "rgba(255,255,255,0.02)");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    drawIsoStudio(ctx, metrics, floor.color, backdrop.color);
    const lit = targetCtx ? null : getLightField();
    if (lit) {
      drawIsoLightMaps(ctx, metrics, lit);
    } else {
      state.items.forEach(function (item) {
        drawIsoLightSpread(ctx, item, metrics);
      });
    }

    const view = StudioModels.isoView(function (p) {
      const q = isoProject(p[0], p[1], p[2], metrics);
      return [q.x, q.y];
    }, Math.max(0.6, getCanvasPixelRatio(refs.isoCanvas, canvasWidth, canvasHeight) * 0.8));
    if (lit) {
      view.lightField = lit.shade;
      view.roomLight = ROOM_LIGHT;
    }
    StudioModels.render(ctx, getItemModelInstances(state.items), view);
  }

  function drawIsoStudio(ctx, metrics, floorColor, backdropColor) {
    const a = isoProject(0, STUDIO.depth, 0, metrics);
    const b = isoProject(STUDIO.width, STUDIO.depth, 0, metrics);
    const c = isoProject(STUDIO.width, 0, 0, metrics);
    const d = isoProject(0, 0, 0, metrics);

    const floorGradient = ctx.createLinearGradient(0, d.y, 0, a.y);
    floorGradient.addColorStop(0, lightenHex(floorColor, 0.18));
    floorGradient.addColorStop(1, darkenHex(floorColor, 0.2));
    ctx.fillStyle = floorGradient;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1.2 * metrics.unit;
    for (let x = 0.5; x < STUDIO.width; x += 0.5) {
      const front = isoProject(x, STUDIO.depth, 0, metrics);
      const back = isoProject(x, 0, 0, metrics);
      ctx.beginPath();
      ctx.moveTo(front.x, front.y);
      ctx.lineTo(back.x, back.y);
      ctx.stroke();
    }
    for (let y = 0.5; y < STUDIO.depth; y += 0.5) {
      const left = isoProject(0, y, 0, metrics);
      const right = isoProject(STUDIO.width, y, 0, metrics);
      ctx.beginPath();
      ctx.moveTo(left.x, left.y);
      ctx.lineTo(right.x, right.y);
      ctx.stroke();
    }

    const wallBL = isoProject(0, 0, 0, metrics);
    const wallBR = isoProject(STUDIO.width, 0, 0, metrics);
    const wallTR = isoProject(STUDIO.width, 0, STUDIO.backdropHeight, metrics);
    const wallTL = isoProject(0, 0, STUDIO.backdropHeight, metrics);
    const wallGradient = ctx.createLinearGradient(0, wallTL.y, 0, wallBL.y);
    wallGradient.addColorStop(0, lightenHex(backdropColor, 0.12));
    wallGradient.addColorStop(1, darkenHex(backdropColor, 0.08));
    ctx.fillStyle = wallGradient;
    ctx.beginPath();
    ctx.moveTo(wallBL.x, wallBL.y);
    ctx.lineTo(wallBR.x, wallBR.y);
    ctx.lineTo(wallTR.x, wallTR.y);
    ctx.lineTo(wallTL.x, wallTL.y);
    ctx.closePath();
    ctx.fill();

    const sweepLeft = isoProject(0, STUDIO.backdropDepth, 0, metrics);
    const sweepRight = isoProject(STUDIO.width, STUDIO.backdropDepth, 0, metrics);
    ctx.fillStyle = rgbaFromHex(lightenHex(backdropColor, 0.08), 0.82);
    ctx.beginPath();
    ctx.moveTo(wallBL.x, wallBL.y);
    ctx.lineTo(wallBR.x, wallBR.y);
    ctx.lineTo(sweepRight.x, sweepRight.y);
    ctx.lineTo(sweepLeft.x, sweepLeft.y);
    ctx.closePath();
    ctx.fill();
  }

  function withAlpha(color, alpha) {
    const match = String(color || "").match(/^rgba\(([^)]+),\s*[\d.]+\)$/);
    if (!match) return color;
    return `rgba(${match[1]}, ${alpha})`;
  }

  function scaleColorAlpha(color, factor) {
    const match = String(color || "").match(/^rgba\(\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([\d.]+)\s*\)$/);
    if (!match) return color;
    const alpha = clamp(parseFloat(match[4]) * factor, 0, 1);
    return `rgba(${match[1]}, ${match[2]}, ${match[3]}, ${alpha.toFixed(3)})`;
  }

  function drawIsoLightSpread(ctx, item, metrics) {
    const beam = getPlanBeamConfig(item);
    if (!beam) return;

    const radians = degreesToRadians(item.rotation);
    const beamLength = beam.lengthMeters * (item.family === "camera" ? 0.9 : 1);
    const beamWidth = beam.widthMeters * 0.7;
    const startX = clamp(item.x + Math.cos(radians) * 0.18, 0, STUDIO.width);
    const startY = clamp(item.y + Math.sin(radians) * 0.18, 0, STUDIO.depth);
    const endX = clamp(item.x + Math.cos(radians) * beamLength, 0, STUDIO.width);
    const endY = clamp(item.y + Math.sin(radians) * beamLength, 0, STUDIO.depth);
    const perpX = -Math.sin(radians);
    const perpY = Math.cos(radians);
    const start = isoProject(startX, startY, 0, metrics);
    const endCenter = isoProject(endX, endY, 0, metrics);
    const endLeft = isoProject(clamp(endX + perpX * beamWidth, 0, STUDIO.width), clamp(endY + perpY * beamWidth, 0, STUDIO.depth), 0, metrics);
    const endRight = isoProject(clamp(endX - perpX * beamWidth, 0, STUDIO.width), clamp(endY - perpY * beamWidth, 0, STUDIO.depth), 0, metrics);

    const powerFactor = isLightEmitter(item) ? 0.55 + (clampPowerPercent(item.power) / 100) * 0.9 : 1;
    const fill = ctx.createLinearGradient(start.x, start.y, endCenter.x, endCenter.y);
    fill.addColorStop(0, item.family === "camera" ? withAlpha(beam.color, 0.1) : scaleColorAlpha(beam.color, powerFactor));
    fill.addColorStop(1, withAlpha(beam.color, 0.02));
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(endLeft.x, endLeft.y);
    ctx.lineTo(endRight.x, endRight.y);
    ctx.closePath();
    ctx.fill();
  }






















  async function copyImage() {
    try {
      const canvas = createStudioSnapshotCanvas(1800, 1180);
      if (!navigator.clipboard || typeof window.ClipboardItem === "undefined") {
        window.alert(t("alerts.clipboardUnsupported"));
        return;
      }

      const blob = await new Promise(function (resolve) {
        canvas.toBlob(resolve, "image/png");
      });

      if (!blob) {
        window.alert(t("alerts.imageFailed"));
        return;
      }

      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    } catch (error) {
      window.alert(t("alerts.clipboardDenied"));
    }
  }

  function exportPng() {
    const canvas = createStudioSnapshotCanvas(1800, 1180);
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `lite-studio-${new Date().toISOString().slice(0, 10)}.png`;
    link.click();
  }

  function exportPdf() {
    try {
      const canvas = createStudioSnapshotCanvas(1800, 1180);
      const bytes = buildPdfFromCanvas(canvas);
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `lite-studio-${new Date().toISOString().slice(0, 10)}.pdf`;
      link.click();
      window.setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1200);
    } catch (error) {
      window.alert(getUiCopy("pdfFailed"));
    }
  }

  function printPlan() {
    window.print();
  }

  function drawStageView(viewId, ctx, width, height, options) {
    if (viewId === "iso") {
      drawIsoView(ctx, width, height);
      return;
    }
    drawPlanView(ctx, width, height, options);
  }

  function createStudioSnapshotCanvas(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");

    const mainView = state.primaryView === "iso" ? "iso" : "plan";
    const secondaryView = getSecondaryView();
    // Le plan exporte est un document : sans cadre de selection ni poignee.
    const selectedId = state.selectedId;
    const hoverItemId = state.hoverItemId;
    state.selectedId = null;
    state.hoverItemId = null;

    // Mise en page de l'export : vue principale a gauche, vignette dans une colonne
    // a droite, pour qu'elle ne recouvre jamais le plan.
    const gap = Math.round(width * 0.02);
    const columnWidth = Math.round(width * 0.26);
    const mainWidth = width - columnWidth - gap;
    const mainCanvas = document.createElement("canvas");
    mainCanvas.width = mainWidth;
    mainCanvas.height = height;
    drawStageView(mainView, mainCanvas.getContext("2d"), mainWidth, height, { compact: false });
    ctx.drawImage(mainCanvas, 0, 0);

    const padding = Math.round(width * 0.012);
    const radius = Math.round(width * 0.012);
    const insetWidth = columnWidth - gap - padding * 2;
    const insetHeight = Math.round(insetWidth * 0.7);
    const insetCanvas = document.createElement("canvas");
    insetCanvas.width = insetWidth;
    insetCanvas.height = insetHeight;
    drawStageView(secondaryView, insetCanvas.getContext("2d"), insetWidth, insetHeight, { compact: true });

    const cardX = mainWidth + gap + padding;
    const cardY = Math.round(height * 0.08);

    ctx.save();
    ctx.fillStyle = "rgba(9, 16, 28, 0.88)";
    roundRect(ctx, cardX - padding, cardY - padding, insetWidth + padding * 2, insetHeight + padding * 2, radius);
    ctx.fill();
    ctx.drawImage(insetCanvas, cardX, cardY);
    ctx.restore();

    drawGearListOnCanvas(ctx, cardX - padding, cardY + insetHeight + padding * 3, insetWidth + padding * 2, height - Math.round(height * 0.04));

    state.selectedId = selectedId;
    state.hoverItemId = hoverItemId;
    return canvas;
  }


  function buildPdfFromCanvas(canvas) {
    const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.92);
    return buildPdfFromJpegDataUrl(jpegDataUrl, canvas.width, canvas.height);
  }

  function buildPdfFromJpegDataUrl(dataUrl, imageWidth, imageHeight) {
    const binary = atob(String(dataUrl).split(",")[1] || "");
    const imageBytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      imageBytes[index] = binary.charCodeAt(index);
    }

    const landscape = imageWidth >= imageHeight;
    const pageWidth = landscape ? 841.89 : 595.28;
    const pageHeight = landscape ? 595.28 : 841.89;
    const margin = 24;
    const scale = Math.min((pageWidth - margin * 2) / imageWidth, (pageHeight - margin * 2) / imageHeight);
    const drawWidth = imageWidth * scale;
    const drawHeight = imageHeight * scale;
    const drawX = (pageWidth - drawWidth) / 2;
    const drawY = (pageHeight - drawHeight) / 2;
    const content = `q\n${drawWidth.toFixed(2)} 0 0 ${drawHeight.toFixed(2)} ${drawX.toFixed(2)} ${drawY.toFixed(2)} cm\n/Im0 Do\nQ\n`;

    const encoder = new TextEncoder();
    const parts = [];
    const offsets = [0];
    let totalLength = 0;

    function pushAscii(value) {
      const bytes = encoder.encode(value);
      parts.push(bytes);
      totalLength += bytes.length;
    }

    function pushBytes(bytes) {
      parts.push(bytes);
      totalLength += bytes.length;
    }

    function addObject(objectId, dictionary, streamBytes) {
      offsets[objectId] = totalLength;
      pushAscii(`${objectId} 0 obj\n${dictionary}`);
      if (streamBytes) {
        pushAscii("stream\n");
        pushBytes(streamBytes);
        pushAscii("\nendstream\n");
      }
      pushAscii("endobj\n");
    }

    pushAscii("%PDF-1.4\n");
    addObject(1, "<< /Type /Catalog /Pages 2 0 R >>\n", null);
    addObject(2, "<< /Type /Pages /Count 1 /Kids [3 0 R] >>\n", null);
    addObject(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth.toFixed(2)} ${pageHeight.toFixed(2)}] /Resources << /ProcSet [/PDF /ImageC] /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\n`, null);
    addObject(4, `<< /Type /XObject /Subtype /Image /Width ${imageWidth} /Height ${imageHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imageBytes.length} >>\n`, imageBytes);
    addObject(5, `<< /Length ${encoder.encode(content).length} >>\n`, encoder.encode(content));

    const xrefOffset = totalLength;
    pushAscii("xref\n0 6\n0000000000 65535 f \n");
    for (let objectId = 1; objectId <= 5; objectId += 1) {
      pushAscii(`${String(offsets[objectId]).padStart(10, "0")} 00000 n \n`);
    }
    pushAscii(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

    const output = new Uint8Array(totalLength);
    let cursor = 0;
    parts.forEach(function (part) {
      output.set(part, cursor);
      cursor += part.length;
    });
    return output;
  }


  function resizeCanvas(canvas) {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  }

  // Zone du canvas plan non couverte par la vignette secondaire (en pixels canvas).
  // Calculee a chaque rendu ; ignoree pour les exports qui ont leur propre taille.
  // Renvoie true si l'etat replie/deplie de la vignette a change.
  // Fenêtre « Rendu » ouverte : le plan se place à côté (ou au-dessus sur mobile) pour rester manipulable.
  function computePlanRegionAvoidingRender() {
    const canvas = refs.planCanvas;
    const monitor = refs.renderMonitor;
    if (!canvas || !monitor || monitor.hidden || state.primaryView === "iso") return null;
    const canvasRect = canvas.getBoundingClientRect();
    const monitorRect = monitor.getBoundingClientRect();
    if (!canvasRect.width || !canvasRect.height || !monitorRect.width) return null;
    const ratio = canvas.width / canvasRect.width;
    const gap = 12;
    const W = canvasRect.width;
    const H = canvasRect.height;
    const left = monitorRect.left - canvasRect.left;
    const right = monitorRect.right - canvasRect.left;
    const top = monitorRect.top - canvasRect.top;
    const candidates = [
      { x: 0, y: 0, w: left - gap, h: H },
      { x: right + gap, y: 0, w: W - right - gap, h: H },
      { x: 0, y: 0, w: W, h: top - gap }
    ].filter(function (region) { return region.w > 160 && region.h > 140; });
    if (!candidates.length) return null;
    function fitScale(region) {
      return Math.min(region.w / STUDIO.width, region.h / STUDIO.depth);
    }
    const best = candidates.reduce(function (a, b) { return fitScale(b) > fitScale(a) ? b : a; });
    return { canvasWidth: canvas.width, canvasHeight: canvas.height, x: best.x * ratio, y: best.y * ratio, w: best.w * ratio, h: best.h * ratio };
  }

  function updatePlanRegion() {
    const wasCollapsed = state.insetCollapsed;
    state.planRegion = null;
    if (state.render.open && state.primaryView !== "iso") {
      // La vignette 3D cède sa place au rendu.
      state.insetCollapsed = true;
      state.planRegion = computePlanRegionAvoidingRender();
      return wasCollapsed !== state.insetCollapsed;
    }
    const region = computePlanRegionAvoidingInset();

    if (state.primaryView === "iso") {
      state.insetCollapsed = state.insetPreference === true;
    } else if (state.insetPreference === null) {
      // Automatique : on replie la vignette si elle ne peut pas etre evitee sans trop reduire le plan.
      state.insetCollapsed = !region;
    } else {
      state.insetCollapsed = state.insetPreference;
    }

    if (region && !state.insetCollapsed && state.primaryView !== "iso") {
      state.planRegion = region;
    }
    return wasCollapsed !== state.insetCollapsed;
  }

  // Le plan d'abord : il prend toute la hauteur (ou la largeur) disponible, et la
  // vignette iso se loge dans la bande laissee libre a cote, a sa taille.
  // Renvoie null si la bande est trop etroite pour une vignette lisible.
  function fitInsetBesidePlan(W, H) {
    const padding = Math.max(36, Math.min(W, H) * 0.06);
    const sMax = Math.min((W - padding * 2) / STUDIO.width, (H - padding * 2) / STUDIO.depth);
    const gap = 16;
    const minW = 180;
    const maxW = 300;
    const ratio = 0.7;
    // Le plan peut ceder jusqu'a 15 % de sa taille maximale pour faire de la place.
    const minScale = sMax * 0.85;
    const rtl = document.documentElement.dir === "rtl";

    // Vignette a cote du plan (ecrans larges).
    let scale = sMax;
    let free = W - (STUDIO.width * scale + padding * 2) - gap;
    if (free < minW) {
      scale = (W - padding * 2 - gap - minW) / STUDIO.width;
      free = minW;
    }
    if (scale >= minScale) {
      const w = Math.round(Math.min(maxW, free));
      const h = Math.round(w * ratio);
      if (h + gap * 2 <= H) {
        return { region: { x: rtl ? w + gap : 0, y: 0, w: W - w - gap, h: H }, inset: { w: w, h: h, top: gap, side: gap } };
      }
    }

    // Vignette au-dessus du plan (ecrans hauts).
    const minH = Math.round(minW * ratio);
    scale = sMax;
    free = H - (STUDIO.depth * scale + padding * 2) - gap;
    if (free < minH) {
      scale = (H - padding * 2 - gap - minH) / STUDIO.depth;
      free = minH;
    }
    if (scale >= minScale) {
      const h = Math.round(Math.min(maxW * ratio, free));
      const w = Math.round(h / ratio);
      if (w + gap * 2 <= W) {
        return { region: { x: 0, y: h + gap, w: W, h: H - h - gap }, inset: { w: w, h: h, top: gap, side: gap } };
      }
    }
    return null;
  }

  function setInsetGeometry(inset) {
    const wrap = refs.stageCanvasWrap;
    if (!wrap) return;
    if (!inset) {
      ["--inset-w", "--inset-h", "--inset-top", "--inset-right", "--inset-bottom"].forEach(function (name) {
        wrap.style.removeProperty(name);
      });
      return;
    }
    wrap.style.setProperty("--inset-w", `${inset.w}px`);
    wrap.style.setProperty("--inset-h", `${inset.h}px`);
    wrap.style.setProperty("--inset-top", `${inset.top}px`);
    wrap.style.setProperty("--inset-right", `${inset.side}px`);
    wrap.style.setProperty("--inset-bottom", "auto");
  }

  function computePlanRegionAvoidingInset() {
    const canvas = refs.planCanvas;
    const pane = refs.isoViewPane;
    if (!canvas || !pane || state.primaryView === "iso") {
      setInsetGeometry(null);
      return null;
    }

    const fullRect = canvas.getBoundingClientRect();
    if (fullRect.width && fullRect.height && !window.matchMedia("(max-width: 700px)").matches) {
      const fitted = fitInsetBesidePlan(fullRect.width, fullRect.height);
      if (fitted) {
        setInsetGeometry(fitted.inset);
        const k = canvas.width / fullRect.width;
        return {
          canvasWidth: canvas.width,
          canvasHeight: canvas.height,
          x: fitted.region.x * k,
          y: fitted.region.y * k,
          w: fitted.region.w * k,
          h: fitted.region.h * k
        };
      }
    }
    setInsetGeometry(null);

    const canvasRect = canvas.getBoundingClientRect();
    const paneRect = pane.getBoundingClientRect();
    if (!canvasRect.width || !canvasRect.height || !paneRect.width) return null;

    const ratio = canvas.width / canvasRect.width;
    const gap = 12;
    const W = canvasRect.width;
    const H = canvasRect.height;
    const left = paneRect.left - canvasRect.left;
    const right = paneRect.right - canvasRect.left;
    const top = paneRect.top - canvasRect.top;
    const bottom = paneRect.bottom - canvasRect.top;
    const candidates = [
      { x: 0, y: 0, w: left - gap, h: H },
      { x: right + gap, y: 0, w: W - right - gap, h: H },
      { x: 0, y: 0, w: W, h: top - gap },
      { x: 0, y: bottom + gap, w: W, h: H - bottom - gap }
    ].filter(function (region) {
      return region.w > 80 && region.h > 80;
    });
    if (!candidates.length) return null;

    function fitScale(region) {
      const padding = Math.max(36, Math.min(region.w, region.h) * 0.06);
      return Math.min((region.w - padding * 2) / STUDIO.width, (region.h - padding * 2) / STUDIO.depth);
    }

    let best = candidates[0];
    candidates.forEach(function (region) {
      if (fitScale(region) > fitScale(best)) best = region;
    });

    // Eviter la vignette ne doit pas reduire le plan de plus de 30 %.
    if (fitScale(best) < fitScale({ w: W, h: H }) * 0.7) return null;

    return {
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      x: best.x * ratio,
      y: best.y * ratio,
      w: best.w * ratio,
      h: best.h * ratio
    };
  }


  function getPlanRegion(width, height) {
    const region = state.planRegion;
    if (region && region.canvasWidth === width && region.canvasHeight === height) {
      return region;
    }
    return { x: 0, y: 0, w: width, h: height };
  }

  function getPlanBaseMetrics(width, height) {
    const region = getPlanRegion(width, height);
    // Marge minimale de 36 px ecran pour loger les cotes (6 m / 8 m) autour du plateau.
    const minPadding = 36 * getCanvasPixelRatio(refs.planCanvas, width, height);
    const padding = Math.max(minPadding, Math.min(region.w, region.h) * (region.w === width && region.h === height ? 0.075 : 0.06));
    const scale = Math.min((region.w - padding * 2) / STUDIO.width, (region.h - padding * 2) / STUDIO.depth);
    return {
      padding: padding,
      scale: scale,
      region: region,
      centerX: region.x + region.w / 2,
      centerY: region.y + region.h / 2,
      stageWidth: STUDIO.width * scale,
      stageHeight: STUDIO.depth * scale
    };
  }

  function getClampedPlanPan(width, height, zoom, panX, panY) {
    const base = getPlanBaseMetrics(width, height);
    const stageWidth = base.stageWidth * zoom;
    const stageHeight = base.stageHeight * zoom;
    const maxPanX = Math.max(0, (stageWidth - (base.region.w - base.padding * 2)) / 2);
    const maxPanY = Math.max(0, (stageHeight - (base.region.h - base.padding * 2)) / 2);
    return {
      x: clamp(panX, -maxPanX, maxPanX),
      y: clamp(panY, -maxPanY, maxPanY)
    };
  }

  function getPlanMetrics(width, height) {
    const base = getPlanBaseMetrics(width, height);
    const scale = base.scale * state.planZoom;
    const stageWidth = STUDIO.width * scale;
    const stageHeight = STUDIO.depth * scale;
    const pan = getClampedPlanPan(width, height, state.planZoom, state.planPanX, state.planPanY);
    return {
      left: base.centerX + pan.x - stageWidth / 2,
      top: base.centerY + pan.y - stageHeight / 2,
      scale: scale,
      padding: base.padding,
      panX: pan.x,
      panY: pan.y,
      stageWidth: stageWidth,
      stageHeight: stageHeight,
      px: getCanvasPixelRatio(refs.planCanvas, width, height),
      unit: Math.max(0.8, scale / 118)
    };
  }

  // Rapport pixels canvas / pixels CSS : le devicePixelRatio a l'ecran,
  // une valeur proportionnelle a la largeur pour les exports hors ecran.
  function getCanvasPixelRatio(canvas, width, height) {
    if (canvas && canvas.width === width && canvas.height === height && canvas.clientWidth) {
      return width / canvas.clientWidth;
    }
    return Math.max(1, width / 1400);
  }

  function getIsoMetrics(width, height) {
    // Emprise projetee du plateau : 14 m de large (8 + 6), et en hauteur
    // 3,36 m sous l'origine (sol avant) + 6,02 m au-dessus (haut du fond).
    const isoBelow = (STUDIO.width + STUDIO.depth) / 2 * 0.48;
    const isoAbove = (STUDIO.width + STUDIO.depth) / 2 * 0.48 + STUDIO.backdropHeight * 0.95;
    const fit = Math.min((width * 0.9) / (STUDIO.width + STUDIO.depth), (height * 0.86) / (isoBelow + isoAbove));
    const scale = fit * state.isoZoom;
    return {
      originX: width / 2,
      originY: height / 2 + ((isoAbove - isoBelow) / 2) * scale,
      scaleX: scale,
      scaleY: scale * 0.48,
      scaleZ: scale * 0.95,
      unit: Math.max(0.75, scale / 24)
    };
  }


  function studioToPlan(x, y, metrics) {
    return {
      x: metrics.left + x * metrics.scale,
      y: metrics.top + y * metrics.scale
    };
  }

  function planToStudio(x, y, metrics) {
    return {
      x: (x - metrics.left) / metrics.scale,
      y: (y - metrics.top) / metrics.scale
    };
  }

  function isoProject(x, y, z, metrics) {
    const centeredX = x - STUDIO.width / 2;
    const centeredY = y - STUDIO.depth / 2;
    return {
      x: metrics.originX + (centeredX - centeredY) * metrics.scaleX,
      y: metrics.originY + (centeredX + centeredY) * metrics.scaleY - z * metrics.scaleZ
    };
  }


  function getFloorColor() {
    return FLOOR_COLORS.find(function (entry) {
      return entry.id === state.floorId;
    }) || FLOOR_COLORS[0];
  }

  function getBackdropColor() {
    return BACKDROP_COLORS.find(function (entry) {
      return entry.id === state.backdropId;
    }) || BACKDROP_COLORS[0];
  }


  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function degreesToRadians(deg) {
    return (deg * Math.PI) / 180;
  }

  function radiansToDegrees(rad) {
    return (rad * 180) / Math.PI;
  }

  function normalizeDegrees(deg) {
    const value = deg % 360;
    return value < 0 ? value + 360 : value;
  }

  function roundRect(ctx, x, y, width, height, radius) {
    // Canvas masque (Labo photo ouvert au demarrage) : dimensions nulles ou negatives.
    const r = Math.max(0, Math.min(radius, width / 2, height / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  function roundTopRect(ctx, x, y, width, height, radius) {
    // Canvas masque (Labo photo ouvert au demarrage) : dimensions nulles ou negatives.
    const r = Math.max(0, Math.min(radius, width / 2, height / 2));
    ctx.beginPath();
    ctx.moveTo(x, y + height);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.lineTo(x + width - r, y);
    ctx.arcTo(x + width, y, x + width, y + r, r);
    ctx.lineTo(x + width, y + height);
    ctx.closePath();
  }

  function hexToRgb(hex) {
    const clean = hex.replace("#", "");
    const full = clean.length === 3 ? clean.split("").map(function (char) { return char + char; }).join("") : clean;
    const int = parseInt(full, 16);
    return {
      r: (int >> 16) & 255,
      g: (int >> 8) & 255,
      b: int & 255
    };
  }

  function mixHex(hexA, hexB, ratio) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    return rgbToHex(
      Math.round(a.r + (b.r - a.r) * ratio),
      Math.round(a.g + (b.g - a.g) * ratio),
      Math.round(a.b + (b.b - a.b) * ratio)
    );
  }

  function lightenHex(hex, ratio) {
    return mixHex(hex, "#ffffff", ratio);
  }

  function darkenHex(hex, ratio) {
    return mixHex(hex, "#000000", ratio);
  }

  function rgbToHex(r, g, b) {
    return "#" + [r, g, b].map(function (value) {
      return value.toString(16).padStart(2, "0");
    }).join("");
  }

  function rgbaFromHex(hex, alpha) {
    const rgb = hexToRgb(hex);
    return `rgba(${rgb.r},${rgb.g},${rgb.b},${alpha})`;
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Acces en lecture seule pour les scripts de construction du site (vignettes et
  // libelles de la galerie de presets) : rien ici ne modifie la scene.
  window.LiteStudio = Object.freeze({
    presetCatalog: function (language) {
      const previous = state.language;
      state.language = LANGUAGE_OPTIONS.some(function (option) { return option.id === language; }) ? language : previous;
      try {
        return STUDIO_PRESET_CATEGORIES.map(function (category) {
          const copy = getLocalizedPresetCategory(category);
          return {
            id: category.id,
            label: copy.label,
            description: copy.description,
            presets: category.presets.map(function (preset) {
              return { id: preset.id, name: getLocalizedPresetName(preset), summary: getLocalizedPresetSummary(preset), count: preset.items.length };
            })
          };
        });
      } finally {
        state.language = previous;
      }
    },
    // Catalogue complet dans une langue, pour l'application Android (scripts/generate-android-catalog.mjs).
    catalogExport: function (language) {
      const previous = state.language;
      state.language = LANGUAGE_OPTIONS.some(function (option) { return option.id === language; }) ? language : previous;
      try {
        const colors = function (list) {
          return list.map(function (entry) { return { id: entry.id, label: getLocalizedColorLabel(entry), color: entry.color }; });
        };
        const variants = {};
        Object.keys(ITEM_VARIANTS).forEach(function (variantId) {
          const variant = ITEM_VARIANTS[variantId];
          const copy = getLocalizedVariantCopy(variantId, variant);
          variants[variantId] = {
            family: variant.family,
            shape: variant.shape,
            width: variant.width,
            depth: variant.depth,
            height: variant.height,
            typeKey: variant.typeLabel,
            type: copy.type,
            short: copy.short,
            title: getLocalizedVariantTitle(variantId, variant),
            size: copy.size,
            heightLabel: copy.height,
            description: variant.description,
            // Pour le modèle de lumière de l'appli (même calcul que js/light-field.js).
            kind: getVariantVisualKind(variantId, variant.family) || "",
            emitter: isEmitterVisualKind(getVariantVisualKind(variantId, variant.family)),
            defaultPower: getDefaultPowerPercent(getVariantVisualKind(variantId, variant.family))
          };
        });
        return {
          format: "lite-studio-catalog",
          version: 1,
          language: state.language,
          studio: STUDIO,
          floors: colors(FLOOR_COLORS),
          backdrops: colors(BACKDROP_COLORS),
          variants: variants,
          palette: PALETTE_CATEGORIES.map(function (category) {
            return {
              id: category.id,
              label: getLocalizedPaletteCategoryLabel(category),
              groups: category.groups.map(function (group, index) {
                const copy = getLocalizedPaletteGroupCopy(category.id, index, group);
                return { title: copy.title, description: copy.description, variants: group.variants.slice() };
              })
            };
          }),
          presets: STUDIO_PRESET_CATEGORIES.map(function (category) {
            const copy = getLocalizedPresetCategory(category);
            return {
              id: category.id,
              label: copy.label,
              description: copy.description,
              presets: category.presets.map(function (preset) {
                return {
                  id: preset.id,
                  name: getLocalizedPresetName(preset),
                  summary: getLocalizedPresetSummary(preset),
                  floorId: preset.floorId,
                  backdropId: preset.backdropId,
                  items: preset.items.map(function (item) {
                    return { variantId: item.variantId, x: item.x, y: item.y, rotation: item.rotation, power: typeof item.power === "number" ? item.power : null };
                  })
                };
              })
            };
          })
        };
      } finally {
        state.language = previous;
      }
    },
    // Vue de dessus d'un element seul, sans sol ni fond, pour l'application Android.
    // Rend une image carree centree sur l'element (rotation 0) et sa taille en metres.
    spriteExport: function (variantId, pixelsPerMeter) {
      const variant = ITEM_VARIANTS[variantId];
      if (!variant) return null;
      const ppm = pixelsPerMeter || 160;
      const model = getVariantModel(variantId, variant);
      const meters = Math.max(model.width, model.depth, 0.3) * 1.25 + 0.4;
      const size = Math.round(meters * ppm);
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      const view = StudioModels.planView(function (p) {
        return [size / 2 + p[0] * ppm, size / 2 + p[1] * ppm];
      }, Math.max(0.6, ppm / 200));
      StudioModels.render(ctx, [{ model: model, x: 0, y: 0, rotation: 0 }], view);
      return { meters: meters, png: canvas.toDataURL("image/png") };
    },
    thumbnailExport: function (variantId) {
      const variant = ITEM_VARIANTS[variantId];
      if (!variant) return null;
      return StudioModels.thumbnail(getVariantVisualKind(variantId, variant.family), variantId, variant, 300, 184, 1);
    },
    gearList: function (language) {
      const previous = state.language;
      state.language = LANGUAGE_OPTIONS.some(function (option) { return option.id === language; }) ? language : previous;
      try {
        return computeGearList();
      } finally {
        state.language = previous;
      }
    },
    // Description du plateau telle que la vue Rendu la reçoit (tests et captures).
    renderScene: function () {
      return buildRenderScene(true);
    },
    renderView: function (view, width, height) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const selectedId = state.selectedId;
      state.selectedId = null;
      drawStageView(view === "plan" ? "plan" : "iso", canvas.getContext("2d"), width, height, { compact: false });
      state.selectedId = selectedId;
      return canvas;
    }
  });

  init();
})();

























