/* ─────────────────────────────────────────────────────────────
   HABAGAT 3D — Barangay Cluster Catalog, Swatches & Schemas
   Shared data powering the Paralives Paramaker drawer, the
   3D parametric building factory, and the district manager.
   ───────────────────────────────────────────────────────────── */

export const BARANGAYS = {
  coastal: {
    id: "coastal",
    name: "Brgy. Dalampasigan",
    shortName: "Dalampasigan",
    subtitle: "Coastal fishing sitio · Surge front",
    startBudget: 18000,
    starterElements: [
      { id: 1001, kind: "siren", x: 40, y: 39, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#3BA99C" },
      { id: 1002, kind: "sandbags", x: 48, y: 49, rotation: 0, tier: 1, lengthScale: 1, variant: "sandbag", color: "#D9C5A0" },
    ],
  },
  river: {
    id: "river",
    name: "Brgy. Ilog Luntian",
    shortName: "Ilog Luntian",
    subtitle: "Highland river valley · Flash swell",
    startBudget: 18000,
    starterElements: [
      { id: 2001, kind: "footbridge", x: 48, y: 32, rotation: 0, tier: 1, lengthScale: 2, variant: "concrete", color: "#A94432" },
      { id: 2002, kind: "siren", x: 34, y: 42, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#3BA99C" },
    ],
  },
  urban: {
    id: "urban",
    name: "Brgy. Kalye Siete",
    shortName: "Kalye Siete",
    subtitle: "Lowland estero grid · Dense district",
    startBudget: 22000,
    starterElements: [
      { id: 3001, kind: "pumpstation", x: 43, y: 31, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#4A90E2" },
      { id: 3002, kind: "siren", x: 41, y: 22, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#D9442B" },
      { id: 3003, kind: "shed", x: 35, y: 27, rotation: 90, tier: 1, lengthScale: 1, variant: "concrete", color: "#3BA99C" },
    ],
  },
  island: {
    id: "island",
    name: "Brgy. Pulo Amihan",
    shortName: "Pulo Amihan",
    subtitle: "Exposed reef island · 360° surge",
    startBudget: 20000,
    starterElements: [
      { id: 4001, kind: "seawall", x: 48, y: 49, rotation: 0, tier: 1, lengthScale: 2, variant: "gabion", color: "#9DA6AE" },
      { id: 4002, kind: "siren", x: 49, y: 30, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#F4B942" },
    ],
  },
};

export const WALL_SWATCHES = [
  { hex: "#F3E8D6", name: "Capiz Cream" },
  { hex: "#D87A56", name: "Terracotta" },
  { hex: "#9BC19B", name: "Pandan Sage" },
  { hex: "#8BB8D6", name: "Bahay Sky" },
  { hex: "#E8B45A", name: "Mango Ochre" },
  { hex: "#E28877", name: "Coral Plaster" },
  { hex: "#CFC5B4", name: "Riverstone" },
  { hex: "#9E6B43", name: "Narra Wood" },
];

export const ROOF_SWATCHES = [
  { hex: "#A94432", name: "Rust GI" },
  { hex: "#C45C3B", name: "Heritage Clay" },
  { hex: "#4A7048", name: "Moss GI" },
  { hex: "#9DA6AE", name: "Zinc Sheet" },
  { hex: "#B58E52", name: "Nipa Thatch" },
  { hex: "#3E434C", name: "Slate" },
];

export const ACCENT_SWATCHES = [
  { hex: "#3BA99C", name: "Coastal Teal" },
  { hex: "#F4B942", name: "Sunshine" },
  { hex: "#D9442B", name: "Fiesta Red" },
  { hex: "#F5F2EB", name: "White Trim" },
  { hex: "#2D4A68", name: "Deep Navy" },
  { hex: "#4B6E3B", name: "Palm Forest" },
];

export const COURT_SWATCHES = [
  { hex: "#C23D27", name: "Fiesta Red" },
  { hex: "#3B6FA0", name: "Barangay Blue" },
  { hex: "#3B8C78", name: "Teal Court" },
  { hex: "#4E5560", name: "Asphalt" },
];

export const ROOF_STYLES = [
  { id: "hipped", label: "Hipped" },
  { id: "gable", label: "Gable" },
  { id: "shed", label: "Shed" },
  { id: "flat", label: "Flat Deck" },
];

export const STILT_OPTIONS = [
  { value: 0, label: "Slab", sub: "0m" },
  { value: 1, label: "Plinth", sub: "+0.3m" },
  { value: 2, label: "Stilts", sub: "+0.6m" },
  { value: 3, label: "High Piers", sub: "+0.9m" },
];

export const BUILDING_ADDONS = [
  { id: "solar", label: "Solar Roof", cost: 350, desc: "Glows at night & boosts nearby pumps +20%" },
  { id: "tank", label: "Water Tank", cost: 200, desc: "Rooftop reserve tank (+2 morale)" },
  { id: "awning", label: "Veranda Awning", cost: 180, desc: "Shade canopy & warm porch lantern" },
  { id: "garden", label: "Yard Garden", cost: 150, desc: "Absorbs local puddles & +2 morale" },
  { id: "boat", label: "Rescue Bangka", cost: 300, desc: "Floats in floods (+0.25m household safety)" },
];

export const BUILDING_CATALOG = {
  nipa: {
    id: "nipa",
    label: "Bahay Kubo",
    short: "Kubo",
    cost: 600,
    residents: 4,
    shelterCapacity: 0,
    happiness: 3,
    isShelter: false,
    defaults: {
      stilts: 2,
      floors: 1,
      widthScale: 0.95,
      roofStyle: "hipped",
      wallColor: "#9E6B43",
      roofColor: "#B58E52",
      accentColor: "#F5F2EB",
      addons: [],
    },
  },
  house: {
    id: "house",
    label: "Townhouse",
    short: "House",
    cost: 1100,
    residents: 5,
    shelterCapacity: 0,
    happiness: 3,
    isShelter: false,
    defaults: {
      stilts: 0,
      floors: 1,
      widthScale: 1.0,
      roofStyle: "hipped",
      wallColor: "#F3E8D6",
      roofColor: "#A94432",
      accentColor: "#3BA99C",
      addons: ["awning"],
    },
  },
  apartment: {
    id: "apartment",
    label: "Barangay Apartment",
    short: "Apt",
    cost: 2200,
    residents: 14,
    shelterCapacity: 0,
    happiness: 2,
    isShelter: false,
    defaults: {
      stilts: 0,
      floors: 3,
      widthScale: 1.05,
      roofStyle: "flat",
      wallColor: "#CFC5B4",
      roofColor: "#3E434C",
      accentColor: "#2D4A68",
      addons: ["tank"],
    },
  },
  store: {
    id: "store",
    label: "Sari-Sari & Carinderia",
    short: "Sari-Sari",
    cost: 950,
    residents: 3,
    shelterCapacity: 0,
    happiness: 6,
    isShelter: false,
    defaults: {
      stilts: 0,
      floors: 1,
      widthScale: 1.0,
      roofStyle: "shed",
      wallColor: "#E8B45A",
      roofColor: "#9DA6AE",
      accentColor: "#D9442B",
      addons: ["awning"],
    },
  },
  hall: {
    id: "hall",
    label: "Barangay Hall",
    short: "Hall",
    cost: 2600,
    residents: 0,
    shelterCapacity: 30,
    happiness: 8,
    isShelter: true,
    defaults: {
      stilts: 1,
      floors: 2,
      widthScale: 1.18,
      roofStyle: "hipped",
      wallColor: "#F3E8D6",
      roofColor: "#C45C3B",
      accentColor: "#2D4A68",
      addons: ["solar"],
    },
  },
  school: {
    id: "school",
    label: "Elevated Evac School",
    short: "School",
    cost: 3200,
    residents: 0,
    shelterCapacity: 55,
    happiness: 10,
    isShelter: true,
    defaults: {
      stilts: 2,
      floors: 2,
      widthScale: 1.25,
      roofStyle: "gable",
      wallColor: "#8BB8D6",
      roofColor: "#4A7048",
      accentColor: "#F5F2EB",
      addons: ["solar", "tank"],
    },
  },
  clinic: {
    id: "clinic",
    label: "Health & Rescue Post",
    short: "Clinic",
    cost: 2000,
    residents: 0,
    shelterCapacity: 18,
    happiness: 8,
    isShelter: true,
    defaults: {
      stilts: 1,
      floors: 1,
      widthScale: 1.08,
      roofStyle: "flat",
      wallColor: "#F3E8D6",
      roofColor: "#9DA6AE",
      accentColor: "#3BA99C",
      addons: ["solar"],
    },
  },
  chapel: {
    id: "chapel",
    label: "Barangay Kapilya",
    short: "Kapilya",
    cost: 1600,
    residents: 0,
    shelterCapacity: 20,
    happiness: 10,
    isShelter: true,
    defaults: {
      stilts: 1,
      floors: 1,
      widthScale: 1.02,
      roofStyle: "gable",
      wallColor: "#F3E8D6",
      roofColor: "#A94432",
      accentColor: "#F4B942",
      addons: ["garden"],
    },
  },
};

export const ELEMENT_CATALOG = {
  seawall: {
    id: "seawall",
    label: "Seawall / Levee",
    short: "Seawall",
    cost: 750,
    allowWater: true,
    happiness: 0,
    variants: [
      { id: "concrete", label: "Concrete" },
      { id: "gabion", label: "Gabion" },
      { id: "sandbag", label: "Sandbag" },
    ],
    defaults: { tier: 1, lengthScale: 2, variant: "concrete", color: "#9DA6AE" },
    readout: (el) => {
      const t = el.tier || 1;
      let h = t === 1 ? 0.75 : t === 2 ? 1.35 : 2.1;
      if (el.variant === "sandbag") h *= 0.85;
      else if (el.variant === "gabion") h *= 0.95;
      const cells = 1 + (el.lengthScale || 1) * 2;
      return `Blocks +${h.toFixed(2)}m surge · ${cells} cells wide`;
    },
  },
  sandbags: {
    id: "sandbags",
    label: "Sandbag Barricade",
    short: "Sandbags",
    cost: 250,
    allowWater: true,
    happiness: 0,
    variants: [{ id: "sandbag", label: "Burlap" }],
    defaults: { tier: 1, lengthScale: 1, variant: "sandbag", color: "#D9C5A0" },
    readout: (el) => {
      const h = 0.6 + ((el.tier || 1) - 1) * 0.25;
      return `Blocks +${h.toFixed(2)}m water · 3 cells wide`;
    },
  },
  pumpstation: {
    id: "pumpstation",
    label: "Heavy Pump Station",
    short: "Pump Stn",
    cost: 1400,
    allowWater: false,
    happiness: 0,
    variants: [
      { id: "concrete", label: "Industrial" },
      { id: "solar", label: "Eco Teal" },
    ],
    defaults: { tier: 1, lengthScale: 1, variant: "concrete", color: "#4A90E2" },
    readout: (el) => {
      const t = el.tier || 1;
      const rad = t >= 3 ? "5×5" : "3×3";
      const rate = (0.04 + (t - 1) * 0.025).toFixed(3);
      return `${rad} active drain (${rate}/tick) · +20% near solar`;
    },
  },
  siren: {
    id: "siren",
    label: "Warning Siren & Lamp",
    short: "Siren",
    cost: 650,
    allowWater: false,
    happiness: 2,
    variants: [{ id: "concrete", label: "Solar Pole" }],
    defaults: { tier: 1, lengthScale: 1, variant: "concrete", color: "#3BA99C" },
    readout: (el) => `18-cell early evacuation · Warm night lamp · Tier ${el.tier || 1}`,
  },
  footbridge: {
    id: "footbridge",
    label: "Canal Footbridge",
    short: "Bridge",
    cost: 550,
    allowWater: true,
    happiness: 4,
    variants: [
      { id: "concrete", label: "Concrete" },
      { id: "bamboo", label: "Bamboo" },
    ],
    defaults: { tier: 1, lengthScale: 2, variant: "concrete", color: "#A94432" },
    readout: (el) => `Elevated crossing · ${3 + (el.lengthScale || 1) * 2}u span`,
  },
  shed: {
    id: "shed",
    label: "Waiting Shed & Trike",
    short: "Wait Shed",
    cost: 500,
    allowWater: false,
    happiness: 5,
    variants: [{ id: "concrete", label: "Classic" }],
    defaults: { tier: 1, lengthScale: 1, variant: "concrete", color: "#3BA99C" },
    readout: () => `Community stop · +5 morale · Lights up at night`,
  },
  court: {
    id: "court",
    label: "Basketball Court",
    short: "Court",
    cost: 900,
    allowWater: false,
    happiness: 9,
    variants: [{ id: "concrete", label: "Half/Full" }],
    defaults: { tier: 1, lengthScale: 1, variant: "concrete", color: "#C23D27" },
    readout: () => `Barangay social hub · +9 morale`,
  },
  rain_garden: {
    id: "rain_garden",
    label: "Bioswale Rain Planter",
    short: "Rain Grdn",
    cost: 400,
    allowWater: false,
    happiness: 4,
    variants: [{ id: "concrete", label: "Stone" }],
    defaults: { tier: 1, lengthScale: 1, variant: "concrete", color: "#4B6E3B" },
    readout: (el) => {
      const rate = (0.022 + ((el.tier || 1) - 1) * 0.012).toFixed(3);
      return `3×3 sponge absorption (${rate}/tick) · +4 morale`;
    },
  },
};

export const TYPHOON_SIGNALS = [
  { id: "calm", label: "Calm", short: "Calm", rain: 0, storm: false, surge: 0, reward: 0, duration: 0, desc: "Clear tropical weather" },
  { id: "sig1", label: "Signal #1", short: "Sig 1", rain: 4, storm: false, surge: 0, reward: 1500, duration: 360, desc: "Monsoon Drizzle · Grant ₱1,500" },
  { id: "sig2", label: "Signal #2", short: "Sig 2", rain: 8, storm: true, surge: 0, reward: 3000, duration: 420, desc: "Habagat Downpour · Grant ₱3,000" },
  { id: "sig3", label: "Signal #3", short: "Sig 3", rain: 10, storm: true, surge: 200, reward: 5000, duration: 460, desc: "Storm Surge · Grant ₱5,000" },
  { id: "sig4", label: "Signal #4", short: "Sig 4", rain: 14, storm: true, surge: 340, reward: 8000, duration: 520, desc: "Super Typhoon · Grant ₱8,000" },
];

const HOUSE_NAMES = [
  "Tahanan ni Lola",
  "Cruz Residence",
  "Santos Kubo",
  "Reyes House",
  "Bayanihan Home",
  "Mabuhay Apt",
  "Mang Ben's Corner",
  "Aling Nena's Store",
  "Diaz Compound",
  "Sampaguita Flat",
  "Poblacion Villa",
  "Tondo Terrace",
  "Isla Vista",
  "Amihan Residence",
];

function quickHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function normalizeHouse(h, idx = 0) {
  const style = BUILDING_CATALOG[h.style] ? h.style : "house";
  const spec = BUILDING_CATALOG[style];
  const d = spec.defaults;
  const seed = quickHash(`${h.id ?? idx}:${h.x}:${h.y}:${style}`);
  const wallPick = style === "nipa" ? "#9E6B43" : WALL_SWATCHES[seed % WALL_SWATCHES.length].hex;
  const roofPick = style === "nipa" ? "#B58E52" : ROOF_SWATCHES[(seed >>> 3) % (ROOF_SWATCHES.length - 1)].hex;
  const accentPick = ACCENT_SWATCHES[(seed >>> 6) % ACCENT_SWATCHES.length].hex;
  const deterministicYaw = Math.round((((seed % 1000) / 1000 - 0.5) * 28) / 5) * 5;

  const defaultName =
    style === "hall"
      ? "Barangay Hall"
      : style === "school"
      ? "Evacuation School"
      : style === "clinic"
      ? "Barangay Health Center"
      : style === "chapel"
      ? "Kapilya ng Sitio"
      : style === "store"
      ? idx % 2 === 0
        ? "Aling Nena's Sari-Sari"
        : "Kuya Jun's Carinderia"
      : style === "apartment"
      ? `Barangay Flats #${(idx % 9) + 1}`
      : HOUSE_NAMES[seed % HOUSE_NAMES.length];

  return {
    id: h.id ?? idx + 1,
    x: h.x,
    y: h.y,
    style,
    name: h.name || defaultName,
    rotation: typeof h.rotation === "number" ? h.rotation : deterministicYaw,
    floors: typeof h.floors === "number" ? Math.max(1, Math.min(4, h.floors)) : d.floors,
    stilts: typeof h.stilts === "number" ? Math.max(0, Math.min(3, h.stilts)) : d.stilts,
    widthScale: typeof h.widthScale === "number" ? Math.max(0.8, Math.min(1.35, h.widthScale)) : d.widthScale,
    roofStyle: h.roofStyle || d.roofStyle,
    wallColor: h.wallColor || (style === "hall" || style === "clinic" || style === "chapel" ? d.wallColor : wallPick),
    roofColor: h.roofColor || (style === "nipa" || style === "hall" || style === "school" ? d.roofColor : roofPick),
    accentColor: h.accentColor || (style === "clinic" || style === "chapel" ? d.accentColor : accentPick),
    addons: Array.isArray(h.addons) ? [...h.addons] : [...d.addons],
  };
}

export function createDefaultHouse(style, x, y, id, template) {
  const spec = BUILDING_CATALOG[style] || BUILDING_CATALOG.house;
  const base = template
    ? {
        ...template,
        id,
        x,
        y,
        style,
        name: template.name || spec.label,
        addons: [...(template.addons || [])],
      }
    : {
        id,
        x,
        y,
        style,
        ...spec.defaults,
        addons: [...spec.defaults.addons],
      };
  return normalizeHouse(base, id);
}

export function createDefaultElement(kind, x, y, id, template) {
  const spec = ELEMENT_CATALOG[kind] || ELEMENT_CATALOG.seawall;
  const base = template && template.kind === kind ? template : spec.defaults;
  return {
    id,
    kind,
    x,
    y,
    rotation: typeof base.rotation === "number" ? base.rotation : 0,
    tier: Math.max(1, Math.min(3, base.tier || spec.defaults.tier || 1)),
    lengthScale: Math.max(1, Math.min(3, base.lengthScale || spec.defaults.lengthScale || 1)),
    variant: base.variant || spec.defaults.variant || "concrete",
    color: base.color || spec.defaults.color || "#3BA99C",
  };
}

export function houseSignature(h) {
  const addons = (h.addons || []).filter((a) => a !== "boat").slice().sort().join(",");
  return `${h.style}|f${h.floors}|s${h.stilts}|w${Number(h.widthScale || 1).toFixed(2)}|r${h.roofStyle}|wc${h.wallColor}|rc${h.roofColor}|ac${h.accentColor}|a${addons}`;
}

export function elementSignature(el) {
  return `${el.kind}|t${el.tier || 1}|l${el.lengthScale || 1}|v${el.variant || "concrete"}|c${el.color || ""}`;
}

export function computeBarangayMetrics(houses, elements, stats) {
  let population = 0;
  let shelterCapacity = 0;
  let happinessPoints = 62;

  for (const h of houses) {
    const spec = BUILDING_CATALOG[h.style] || BUILDING_CATALOG.house;
    const floorBonus = h.style === "apartment" ? Math.max(1, h.floors || 1) / 3 : 1 + ((h.floors || 1) - 1) * 0.35;
    population += Math.round((spec.residents || 0) * floorBonus);
    shelterCapacity += Math.round((spec.shelterCapacity || 0) * (1 + ((h.floors || 1) - 1) * 0.25));
    happinessPoints += spec.happiness || 0;
    if (h.addons?.includes("garden")) happinessPoints += 2;
    if (h.addons?.includes("tank")) happinessPoints += 2;
    if (h.addons?.includes("solar")) happinessPoints += 1;
    if (h.addons?.includes("boat")) happinessPoints += 1;
    if ((h.stilts || 0) >= 2) happinessPoints += 1;
  }

  for (const el of elements) {
    const spec = ELEMENT_CATALOG[el.kind];
    if (spec) happinessPoints += spec.happiness || 0;
  }

  happinessPoints += Math.min(8, Math.floor((stats?.mangroveCount || 0) / 8));
  happinessPoints -= (stats?.floodedHouses || 0) * 9;
  happinessPoints += (stats?.stiltProtectedHouses || 0) * 2;
  const morale = Math.max(10, Math.min(100, Math.round(happinessPoints)));

  return { population, shelterCapacity, morale };
}

export function encodeTypedArray(arr) {
  const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function decodeFloat32Array(b64, expectedLen) {
  try {
    const bin = atob(b64);
    if (bin.length !== expectedLen * 4) return null;
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Float32Array(bytes.buffer);
  } catch {
    return null;
  }
}

export function decodeUint8Array(b64, expectedLen) {
  try {
    const bin = atob(b64);
    if (bin.length !== expectedLen) return null;
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}
