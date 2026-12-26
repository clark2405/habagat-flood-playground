/* ─────────────────────────────────────────────────────────────
   HABAGAT 3D — Barangay Cluster Catalog, Swatches & Schemas
   Shared data powering the Paralives Paramaker drawer, the
   3D parametric building factory, and the district manager.
   ───────────────────────────────────────────────────────────── */

import { W, H } from "./sim";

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

export const COLOR_PRESETS = [
  { id: "vigan", label: "Vigan", wallColor: "#F3E8D6", roofColor: "#C45C3B", accentColor: "#6B4423" },
  { id: "siargao", label: "Siargao", wallColor: "#F7F1E5", roofColor: "#5AA8A4", accentColor: "#E9B44C" },
  { id: "batanes", label: "Batanes", wallColor: "#CFC5B4", roofColor: "#3E434C", accentColor: "#74A878" },
  { id: "fiesta", label: "Fiesta", wallColor: "#E8B45A", roofColor: "#A94432", accentColor: "#3BA99C" },
];

export const COURT_SWATCHES = [
  { hex: "#C87A62", name: "Terracotta" },
  { hex: "#3B6FA0", name: "Barangay Blue" },
  { hex: "#3B8C78", name: "Teal Court" },
  { hex: "#4E5560", name: "Asphalt" },
];

export const ROOF_STYLES = [
  { id: "hipped", label: "Hipped" },
  { id: "gable", label: "Gable" },
  { id: "dutch", label: "Dutch Gable" },
  { id: "shed", label: "Shed" },
  { id: "flat", label: "Flat Deck" },
  { id: "terrace", label: "Roof Grdn" },
];

export const BALCONY_STYLES = [
  { id: "none", label: "None" },
  { id: "front", label: "Front" },
  { id: "wrap", label: "Wrap" },
  { id: "juliet", label: "Juliet" },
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
  { id: "parol", label: "Capiz Parol Lanterns", cost: 160, desc: "Glowing Filipino star lanterns on eaves (+3 morale)" },
  { id: "laundry", label: "Sampayan & Clay Pots", cost: 120, desc: "Cozy yard clothesline & bougainvillea pots (+2 morale)" },
  { id: "roof_sign", label: "Barangay Signboard", cost: 220, desc: "Painted timber fascia & rooftop crest (+3 morale)" },
];

export const BUILDING_CATALOG = {
  nipa: {
    id: "nipa",
    category: "homes",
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
    category: "homes",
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
    category: "homes",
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
    category: "homes",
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
    category: "civic",
    label: "Barangay Hall",
    short: "Hall",
    cost: 2600,
    residents: 0,
    shelterCapacity: 30,
    happiness: 8,
    isShelter: true,
    boostRadius: 12,
    boostPct: 10,
    specCategory: "civic",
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
    category: "civic",
    label: "Elevated Evac School",
    short: "School",
    cost: 3200,
    residents: 0,
    shelterCapacity: 55,
    happiness: 10,
    isShelter: true,
    boostRadius: 14,
    boostPct: 12,
    specCategory: "civic",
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
    category: "civic",
    label: "Health & Rescue Post",
    short: "Clinic",
    cost: 2000,
    residents: 0,
    shelterCapacity: 18,
    happiness: 8,
    isShelter: true,
    boostRadius: 12,
    boostPct: 10,
    specCategory: "civic",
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
    category: "civic",
    label: "Barangay Kapilya",
    short: "Kapilya",
    cost: 1600,
    residents: 0,
    shelterCapacity: 20,
    happiness: 10,
    isShelter: true,
    boostRadius: 12,
    boostPct: 10,
    specCategory: "civic",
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
  bahay_bato: {
    id: "bahay_bato",
    category: "homes",
    label: "Bahay na Bato",
    short: "Heritage",
    cost: 1900,
    residents: 6,
    shelterCapacity: 0,
    happiness: 7,
    isShelter: false,
    defaults: {
      stilts: 1,
      floors: 2,
      widthScale: 1.12,
      roofStyle: "hipped",
      wallColor: "#F3E8D6",
      roofColor: "#C45C3B",
      accentColor: "#6B4423",
      addons: ["awning"],
    },
  },
  evac_gym: {
    id: "evac_gym",
    category: "civic",
    label: "Covered Evac Gym",
    short: "Evac Gym",
    cost: 3800,
    residents: 0,
    shelterCapacity: 75,
    happiness: 11,
    isShelter: true,
    boostRadius: 14,
    boostPct: 12,
    specCategory: "civic",
    defaults: {
      stilts: 1,
      floors: 1,
      widthScale: 1.3,
      roofStyle: "gable",
      wallColor: "#E8DFD0",
      roofColor: "#3B6FA0",
      accentColor: "#E06D53",
      addons: ["solar"],
    },
  },
  palengke: {
    id: "palengke",
    category: "civic",
    label: "Barangay Palengke",
    short: "Palengke",
    cost: 1750,
    residents: 0,
    shelterCapacity: 15,
    happiness: 10,
    isShelter: false,
    boostRadius: 13,
    boostPct: 15,
    specCategory: "civic",
    defaults: {
      stilts: 1,
      floors: 1,
      widthScale: 1.25,
      roofStyle: "gable",
      wallColor: "#FAF2E3",
      roofColor: "#3BA99C",
      accentColor: "#E06D53",
      addons: ["awning"],
    },
  },
  bahay_villa: {
    id: "bahay_villa",
    category: "homes",
    label: "Capiz Courtyard Villa",
    short: "Villa",
    cost: 2400,
    residents: 8,
    shelterCapacity: 0,
    happiness: 9,
    isShelter: false,
    defaults: {
      stilts: 1,
      floors: 2,
      widthScale: 1.2,
      roofStyle: "dutch",
      balconyStyle: "wrap",
      wallColor: "#F3E8D6",
      roofColor: "#C45C3B",
      accentColor: "#3BA99C",
      addons: ["garden", "parol"],
    },
  },
  lighthouse: {
    id: "lighthouse",
    category: "landmarks",
    label: "Cape Bojeador Lighthouse",
    short: "Lighthouse",
    cost: 3600,
    residents: 0,
    shelterCapacity: 20,
    happiness: 18,
    isShelter: true,
    boostRadius: 16,
    boostPct: 25,
    specCategory: "coastal",
    defaults: {
      stilts: 1,
      floors: 2,
      widthScale: 1.05,
      roofStyle: "flat",
      wallColor: "#FAF5EC",
      roofColor: "#A94432",
      accentColor: "#E9B44C",
      addons: ["solar"],
    },
  },
  plaza_gazebo: {
    id: "plaza_gazebo",
    category: "landmarks",
    label: "Rizal Kiosko & Monument",
    short: "Kiosko",
    cost: 2800,
    residents: 0,
    shelterCapacity: 10,
    happiness: 16,
    isShelter: false,
    boostRadius: 14,
    boostPct: 20,
    specCategory: "landmarks",
    defaults: {
      stilts: 1,
      floors: 1,
      widthScale: 1.15,
      roofStyle: "hipped",
      wallColor: "#F3E8D6",
      roofColor: "#4A7048",
      accentColor: "#E9B44C",
      addons: ["parol"],
    },
  },
  ferris_wheel: {
    id: "ferris_wheel",
    category: "landmarks",
    label: "Perya Fiesta Wheel",
    short: "Perya",
    cost: 4200,
    residents: 0,
    shelterCapacity: 0,
    happiness: 22,
    isShelter: false,
    boostRadius: 16,
    boostPct: 30,
    specCategory: "landmarks",
    defaults: {
      stilts: 0,
      floors: 1,
      widthScale: 1.2,
      roofStyle: "flat",
      wallColor: "#FAF5EC",
      roofColor: "#E06D53",
      accentColor: "#E9B44C",
      addons: ["parol"],
    },
  },
};

export const ELEMENT_CATALOG = {
  seawall: {
    id: "seawall",
    category: "flood",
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
    category: "flood",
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
    category: "flood",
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
    category: "flood",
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
    category: "coastal",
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
    category: "parks",
    label: "Waiting Shed & Trike",
    short: "Wait Shed",
    cost: 500,
    allowWater: false,
    happiness: 5,
    boostRadius: 9,
    boostPct: 8,
    specCategory: "parks",
    variants: [{ id: "concrete", label: "Classic" }],
    defaults: { tier: 1, lengthScale: 1, variant: "concrete", color: "#3BA99C" },
    readout: () => `Community stop · +5 morale · +8% parks boost`,
  },
  court: {
    id: "court",
    category: "parks",
    label: "Basketball Court",
    short: "Court",
    cost: 900,
    allowWater: false,
    happiness: 9,
    boostRadius: 11,
    boostPct: 12,
    specCategory: "parks",
    variants: [{ id: "concrete", label: "Half/Full" }],
    defaults: { tier: 1, lengthScale: 1, variant: "concrete", color: "#C87A62" },
    readout: () => `Barangay social hub · +9 morale · +12% parks boost`,
  },
  rain_garden: {
    id: "rain_garden",
    category: "parks",
    label: "Bioswale Rain Planter",
    short: "Rain Grdn",
    cost: 400,
    allowWater: false,
    happiness: 4,
    boostRadius: 8,
    boostPct: 8,
    specCategory: "parks",
    variants: [{ id: "concrete", label: "Stone" }],
    defaults: { tier: 1, lengthScale: 1, variant: "concrete", color: "#4B6E3B" },
    readout: (el) => {
      const rate = (0.022 + ((el.tier || 1) - 1) * 0.012).toFixed(3);
      return `3×3 sponge absorption (${rate}/tick) · +8% boost`;
    },
  },
  floodgate: {
    id: "floodgate",
    category: "flood",
    label: "Canal Sluice Gate",
    short: "Floodgate",
    cost: 1100,
    allowWater: true,
    happiness: 1,
    variants: [
      { id: "steel", label: "Steel Gate" },
      { id: "brass", label: "Heritage" },
    ],
    defaults: { tier: 1, lengthScale: 2, variant: "steel", color: "#3B6FA0", gateOpen: false },
    readout: (el) =>
      el.gateOpen
        ? "OPEN · Free canal outflow"
        : `CLOSED · Blocks +${(1.0 + (el.tier || 1) * 0.5).toFixed(2)}m surge`,
  },
  fiesta_arch: {
    id: "fiesta_arch",
    category: "parks",
    label: "Fiesta Banderitas",
    short: "Fiesta",
    cost: 350,
    allowWater: false,
    happiness: 8,
    boostRadius: 10,
    boostPct: 10,
    specCategory: "parks",
    variants: [
      { id: "fiesta", label: "Bright" },
      { id: "pastel", label: "Pastel" },
    ],
    defaults: { tier: 1, lengthScale: 2, variant: "fiesta", color: "#E06D53" },
    readout: () => "Festive bunting · +10% parks boost · Night lights",
  },
  tree_cluster: {
    id: "tree_cluster",
    category: "parks",
    label: "Acacia & Palm Grove",
    short: "Grove",
    cost: 300,
    allowWater: false,
    happiness: 5,
    boostRadius: 9,
    boostPct: 8,
    specCategory: "parks",
    variants: [
      { id: "tropical", label: "Acacia & Palm" },
      { id: "flowering", label: "Fire Tree" },
    ],
    defaults: { tier: 1, lengthScale: 1, variant: "tropical", color: "#5D8F54" },
    readout: (el) => {
      const rate = (0.014 + ((el.tier || 1) - 1) * 0.008).toFixed(3);
      return `3×3 shade sponge (${rate}/tick) · +8% boost`;
    },
  },
  rescue_dock: {
    id: "rescue_dock",
    category: "coastal",
    label: "Rescue Bangka Pier",
    short: "Pier",
    cost: 850,
    allowWater: true,
    happiness: 4,
    shelterBonus: 12,
    boostRadius: 11,
    boostPct: 10,
    specCategory: "coastal",
    variants: [
      { id: "timber", label: "Timber Pier" },
      { id: "concrete", label: "Concrete" },
    ],
    defaults: { tier: 1, lengthScale: 2, variant: "timber", color: "#D9442B" },
    readout: (el) => `Boat evac (+${12 * (el.tier || 1)} shelter) · +10% coastal boost`,
  },
  retention_pond: {
    id: "retention_pond",
    category: "parks",
    label: "Retention Basin",
    short: "Basin",
    cost: 1200,
    allowWater: false,
    happiness: 6,
    boostRadius: 12,
    boostPct: 12,
    specCategory: "parks",
    variants: [
      { id: "stone", label: "Stone Pond" },
      { id: "park", label: "Timber Deck" },
    ],
    defaults: { tier: 1, lengthScale: 2, variant: "stone", color: "#5AA8A4" },
    readout: (el) => {
      const rate = (0.03 + ((el.tier || 1) - 1) * 0.015).toFixed(3);
      return `5×5 catch basin (${rate}/tick) · +12% parks boost`;
    },
  },
  spillway: {
    id: "spillway",
    category: "flood",
    label: "Spillway Weir",
    short: "Spillway",
    cost: 950,
    allowWater: true,
    happiness: 1,
    variants: [
      { id: "concrete", label: "Stepped" },
      { id: "timber", label: "Timber Lip" },
    ],
    defaults: { tier: 1, lengthScale: 2, variant: "concrete", color: "#5AA8A4" },
    readout: (el) => {
      const t = el.tier || 1;
      const h = t === 1 ? 0.45 : t === 2 ? 0.9 : 1.45;
      return `Crest ${h.toFixed(2)}m · Holds canals, spills excess surge`;
    },
  },
  parol_lamp: {
    id: "parol_lamp",
    category: "parks",
    label: "Parol Lamp & Gauge",
    short: "Parol Lamp",
    cost: 220,
    allowWater: false,
    happiness: 4,
    boostRadius: 7,
    boostPct: 5,
    specCategory: "parks",
    variants: [
      { id: "parol", label: "Parol Star" },
      { id: "gauge", label: "Flood Gauge" },
    ],
    defaults: { tier: 1, lengthScale: 1, variant: "parol", color: "#E9B44C" },
    readout: () => "Night street glow · +5% boost · PAGASA gauge option",
  },
  boardwalk_pier: {
    id: "boardwalk_pier",
    category: "coastal",
    label: "Seaside Boardwalk",
    short: "Boardwalk",
    cost: 1350,
    allowWater: true,
    happiness: 12,
    boostRadius: 13,
    boostPct: 20,
    specCategory: "coastal",
    variants: [
      { id: "cabana", label: "Cabanas" },
      { id: "promenade", label: "Promenade" },
    ],
    defaults: { tier: 1, lengthScale: 2, variant: "cabana", color: "#E06D53" },
    readout: () => "Coastal +20% pop boost · Striped beach cabanas",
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
      : style === "bahay_bato"
      ? "Casa Heritage"
      : style === "evac_gym"
      ? "Barangay Covered Gym"
      : style === "palengke"
      ? "Barangay Palengke"
      : style === "bahay_villa"
      ? "Villa Sampaguita"
      : style === "lighthouse"
      ? "Cape Bojeador Lighthouse"
      : style === "plaza_gazebo"
      ? "Plaza Rizal Kiosko"
      : style === "ferris_wheel"
      ? "Barangay Perya Wheel"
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
    balconyStyle:
      h.balconyStyle ||
      (style === "bahay_bato" || style === "bahay_villa"
        ? "wrap"
        : style === "apartment" || style === "house" || style === "school"
        ? "front"
        : "none"),
    wallColor: h.wallColor || (style === "hall" || style === "clinic" || style === "chapel" ? d.wallColor : wallPick),
    roofColor: h.roofColor || (style === "nipa" || style === "hall" || style === "school" ? d.roofColor : roofPick),
    accentColor: h.accentColor || (style === "clinic" || style === "chapel" ? d.accentColor : accentPick),
    addons: Array.isArray(h.addons) ? [...h.addons] : [...d.addons],
    upgradeLevel: typeof h.upgradeLevel === "number" ? Math.max(1, Math.min(5, Math.round(h.upgradeLevel))) : 1,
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
    gateOpen: typeof base.gateOpen === "boolean" ? base.gateOpen : Boolean(spec.defaults.gateOpen ?? false),
  };
}

export function houseSignature(h) {
  const addons = (h.addons || []).filter((a) => a !== "boat").slice().sort().join(",");
  return `${h.style}|f${h.floors}|s${h.stilts}|w${Number(h.widthScale || 1).toFixed(2)}|r${h.roofStyle}|b${h.balconyStyle || "none"}|wc${h.wallColor}|rc${h.roofColor}|ac${h.accentColor}|a${addons}|u${h.upgradeLevel || 1}`;
}

export function elementSignature(el) {
  return `${el.kind}|t${el.tier || 1}|l${el.lengthScale || 1}|v${el.variant || "concrete"}|c${el.color || ""}|g${el.gateOpen ? 1 : 0}`;
}

/**
 * Stamps extended defense/nature elements (`floodgate`, `tree_cluster`) onto
 * the sim's auxiliary `wall` and `elemAbsorb` buffers without altering `sim.js`.
 * Must be called immediately after `syncElementsToSim(sim, elements, houses)`.
 */
export function applyExtendedElementsToSim(sim, elements = []) {
  if (!sim || !elements.length) return;
  if (!sim.wall) sim.wall = new Float32Array(W * H);
  if (!sim.elemAbsorb) sim.elemAbsorb = new Float32Array(W * H);

  for (let eIdx = 0; eIdx < elements.length; eIdx++) {
    const el = elements[eIdx];
    const tier = Math.max(1, Math.min(3, el.tier || 1));
    const lenScale = Math.max(1, Math.min(3, el.lengthScale || 1));

    if (el.kind === "floodgate" && !el.gateOpen) {
      const height = 1.0 + tier * 0.5;
      const totalCells = 1 + lenScale * 2;
      const halfSpan = (totalCells - 1) * 0.5;
      const rad = ((el.rotation || 0) * Math.PI) / 180;
      const cosR = Math.cos(rad);
      const sinR = Math.sin(rad);
      for (let t = -halfSpan; t <= halfSpan + 0.001; t += 0.4) {
        const px = Math.round(el.x + cosR * t);
        const py = Math.round(el.y + sinR * t);
        if (px < 0 || px >= W || py < 0 || py >= H) continue;
        const i = py * W + px;
        if (height > sim.wall[i]) sim.wall[i] = height;
        if (tier >= 2) {
          const ox = Math.round(el.x + cosR * t - sinR * 0.6);
          const oy = Math.round(el.y + sinR * t + cosR * 0.6);
          if (ox >= 0 && ox < W && oy >= 0 && oy < H) {
            const oi = oy * W + ox;
            if (height * 0.9 > sim.wall[oi]) sim.wall[oi] = height * 0.9;
          }
        }
      }
    } else if (el.kind === "tree_cluster") {
      const rate = 0.014 + (tier - 1) * 0.008;
      const cx = Math.floor(el.x);
      const cy = Math.floor(el.y);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const px = cx + dx;
          const py = cy + dy;
          if (px < 0 || px >= W || py < 0 || py >= H) continue;
          sim.elemAbsorb[py * W + px] += rate;
        }
      }
    } else if (el.kind === "retention_pond") {
      const rate = 0.03 + (tier - 1) * 0.015;
      const cx = Math.floor(el.x);
      const cy = Math.floor(el.y);
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const px = cx + dx;
          const py = cy + dy;
          if (px < 0 || px >= W || py < 0 || py >= H) continue;
          sim.elemAbsorb[py * W + px] += rate;
        }
      }
    } else if (el.kind === "spillway") {
      // Calibrated weir crest holds normal canal flow & lets excess typhoon surge spill over
      const crestH = tier === 1 ? 0.45 : tier === 2 ? 0.9 : 1.45;
      const totalCells = 1 + lenScale * 2;
      const halfSpan = (totalCells - 1) * 0.5;
      const rad = ((el.rotation || 0) * Math.PI) / 180;
      const cosR = Math.cos(rad);
      const sinR = Math.sin(rad);
      for (let t = -halfSpan; t <= halfSpan + 0.001; t += 0.4) {
        const px = Math.round(el.x + cosR * t);
        const py = Math.round(el.y + sinR * t);
        if (px < 0 || px >= W || py < 0 || py >= H) continue;
        const i = py * W + px;
        if (crestH > sim.wall[i]) sim.wall[i] = crestH;
      }
    }
  }
}

export function gradeTyphoonRun({
  floodedHouses = 0,
  totalHouses = 1,
  stiltProtected = 0,
  population = 0,
  shelterCapacity = 0,
  morale = 70,
  peakWater = 0,
}) {
  const safeTotal = Math.max(1, totalHouses);
  const floodRatio = floodedHouses / safeTotal;
  const shelterRatio = population > 0 ? Math.min(1, shelterCapacity / population) : 1;
  let score = 100 - floodRatio * 75 + Math.min(8, stiltProtected * 2) + shelterRatio * 10 + (morale - 60) * 0.15;
  score = Math.max(0, Math.min(100, score));

  let grade = "D";
  let title = "Overwhelmed — Time to Fortify";
  if (floodRatio === 0 && score >= 94) {
    grade = "S";
    title = "Bayanihan Champion";
  } else if (floodRatio <= 0.1 && score >= 82) {
    grade = "A";
    title = "Resilient Barangay";
  } else if (floodRatio <= 0.25 && score >= 68) {
    grade = "B";
    title = "Weathered the Storm";
  } else if (floodRatio <= 0.45 && score >= 48) {
    grade = "C";
    title = "Needs Drainage Upgrades";
  }

  const tips = [];
  if (floodedHouses > 0) {
    tips.push("Inspect the Elevation Lens to spot low-lying homes and raise their stilts or place a seawall.");
  }
  if (shelterRatio < 0.7) {
    tips.push("Add an Elevated Evac School, Covered Evac Gym, or Rescue Bangka Pier to cover every resident.");
  }
  if (peakWater > 180) {
    tips.push("Pair Heavy Pump Stations with closed Canal Sluice Gates during surges, then open gates afterward to drain.");
  }
  if (tips.length === 0) {
    tips.push("Your defenses kept the barangay high and dry! Try stepping up to the next Typhoon Signal.");
  }

  return { grade, title, tips: tips.slice(0, 2) };
}

/**
 * Computes SimCity BuildIt-style stacked specialization boosts around a building
 * from nearby Civic, Parks, Coastal, and Landmark boosters within their boostRadius.
 */
export function computeHouseBoost(house, houses = [], elements = []) {
  const byCategory = { parks: 0, civic: 0, coastal: 0, landmarks: 0 };
  if (!house) return { totalPct: 0, byCategory };
  for (const other of houses) {
    if (other.id === house.id) continue;
    const spec = BUILDING_CATALOG[other.style];
    if (!spec?.boostRadius || !spec?.boostPct || !spec?.specCategory) continue;
    if (Math.hypot(other.x - house.x, other.y - house.y) <= spec.boostRadius) {
      byCategory[spec.specCategory] = Math.min(40, (byCategory[spec.specCategory] || 0) + spec.boostPct);
    }
  }
  for (const el of elements) {
    const spec = ELEMENT_CATALOG[el.kind];
    if (!spec?.boostRadius || !spec?.boostPct || !spec?.specCategory) continue;
    if (Math.hypot(el.x - house.x, el.y - house.y) <= spec.boostRadius) {
      byCategory[spec.specCategory] = Math.min(40, (byCategory[spec.specCategory] || 0) + spec.boostPct);
    }
  }
  const totalPct = Math.min(
    120,
    byCategory.parks + byCategory.civic + byCategory.coastal + byCategory.landmarks
  );
  return { totalPct, byCategory };
}

export function computeBarangayMetrics(houses, elements, stats) {
  let population = 0;
  let shelterCapacity = 0;
  let happinessPoints = 62;
  let boostSum = 0;
  let epicCount = 0;
  let landmarkCount = 0;

  for (const h of houses) {
    const spec = BUILDING_CATALOG[h.style] || BUILDING_CATALOG.house;
    const lv = Math.max(1, Math.min(5, h.upgradeLevel || 1));
    const lvMult = 1 + (lv - 1) * 0.22 + (lv >= 5 ? 0.15 : 0);
    const boost = computeHouseBoost(h, houses, elements);
    boostSum += boost.totalPct;
    if (lv >= 5) epicCount++;
    if (spec.category === "landmarks") landmarkCount++;
    const boostMult = 1 + boost.totalPct / 100;
    const floorBonus = h.style === "apartment" ? Math.max(1, h.floors || 1) / 3 : 1 + ((h.floors || 1) - 1) * 0.35;
    population += Math.round((spec.residents || 0) * floorBonus * lvMult * boostMult);
    shelterCapacity += Math.round((spec.shelterCapacity || 0) * (1 + ((h.floors || 1) - 1) * 0.25) * lvMult);
    happinessPoints += (spec.happiness || 0) + (lv - 1);
    if (h.addons?.includes("garden")) happinessPoints += 2;
    if (h.addons?.includes("tank")) happinessPoints += 2;
    if (h.addons?.includes("solar")) happinessPoints += 1;
    if (h.addons?.includes("boat")) happinessPoints += 1;
    if (h.addons?.includes("parol")) happinessPoints += 3;
    if (h.addons?.includes("laundry")) happinessPoints += 2;
    if (h.addons?.includes("roof_sign")) happinessPoints += 3;
    if ((h.stilts || 0) >= 2) happinessPoints += 1;
  }

  for (const el of elements) {
    const spec = ELEMENT_CATALOG[el.kind];
    if (spec) {
      happinessPoints += spec.happiness || 0;
      if (spec.shelterBonus) shelterCapacity += spec.shelterBonus * (el.tier || 1);
    }
  }

  happinessPoints += Math.min(8, Math.floor((stats?.mangroveCount || 0) / 8));
  happinessPoints -= (stats?.floodedHouses || 0) * 9;
  happinessPoints += (stats?.stiltProtectedHouses || 0) * 2;
  const morale = Math.max(10, Math.min(100, Math.round(happinessPoints)));
  const avgBoostPct = houses.length ? Math.round(boostSum / houses.length) : 0;

  return { population, shelterCapacity, morale, avgBoostPct, epicCount, landmarkCount };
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

/**
 * Finds the nearest paved street (1) or plaza (3) cell within 5 tiles and returns
 * the clockwise rotation in degrees (rounded to 15°) so a building's local +Z front
 * faces the road (`rotation.y = -(deg * Math.PI) / 180`).
 */
export function computeRoadFacingAngle(sim, gx, gy, fallback = null) {
  if (!sim || !sim.pave) return fallback;
  const cx = Math.round(gx);
  const cy = Math.round(gy);
  let bestDist = Infinity;
  let bestDx = 0;
  let bestDz = 0;
  const r = 5;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const px = cx + dx;
      const py = cy + dy;
      if (px < 0 || px >= W || py < 0 || py >= H) continue;
      const pv = sim.pave[py * W + px];
      if (pv !== 1 && pv !== 3) continue;
      const d = Math.hypot(dx, dy);
      if (d < 0.5 || d >= bestDist) continue;
      bestDist = d;
      bestDx = dx;
      bestDz = dy;
    }
  }
  if (!Number.isFinite(bestDist)) return fallback;
  const deg = (-(Math.atan2(bestDx, bestDz) * 180) / Math.PI + 360) % 360;
  return (Math.round(deg / 15) * 15) % 360;
}

export function findMostAtRiskHouse(houses = [], sim = null) {
  if (!houses || !houses.length) return null;
  let best = null;
  let bestScore = -Infinity;
  for (const h of houses) {
    const gx = Math.max(0, Math.min(W - 1, Math.floor(h.x)));
    const gy = Math.max(0, Math.min(H - 1, Math.floor(h.y)));
    const idx = gy * W + gx;
    const elev = sim?.elev ? sim.elev[idx] : 1;
    const water = sim?.water ? sim.water[idx] : 0;
    const clearance = 0.08 + (h.stilts || 0) * 0.3 + (h.addons?.includes("boat") ? 0.25 : 0);
    const isFlooded = water > clearance;
    const isLowSlab = elev < 0.75 && (h.stilts || 0) === 0;
    const score = isFlooded ? 1000 + (water - clearance) * 100 : 100 - (elev + clearance) * 25;
    if (score > bestScore) {
      bestScore = score;
      best = { house: h, water, elev, clearance, isFlooded, isLowSlab };
    }
  }
  return best;
}

export function computeFloodReadiness({
  houses = [],
  elements = [],
  sim = null,
  stats = {},
  metrics = {},
}) {
  let floodedCount = 0;
  let lowSlabs = 0;
  for (const h of houses) {
    const gx = Math.max(0, Math.min(W - 1, Math.floor(h.x)));
    const gy = Math.max(0, Math.min(H - 1, Math.floor(h.y)));
    const idx = gy * W + gx;
    const elev = sim?.elev ? sim.elev[idx] : 1;
    const water = sim?.water ? sim.water[idx] : 0;
    const clearance = 0.08 + (h.stilts || 0) * 0.3 + (h.addons?.includes("boat") ? 0.25 : 0);
    if (water > clearance) floodedCount++;
    else if (elev < 0.75 && (h.stilts || 0) === 0) lowSlabs++;
  }

  let fStatus = "good";
  let fScore = 100;
  let fMsg = "Every home is dry and elevated above low surge basins.";
  if (floodedCount > 0) {
    fStatus = "risk";
    fScore = Math.max(15, 65 - floodedCount * 15);
    fMsg = `${floodedCount} home(s) flooded right now — raise stilts or add a seawall/pump.`;
  } else if (lowSlabs > 0) {
    fStatus = "warn";
    fScore = Math.max(55, 90 - lowSlabs * 10);
    fMsg = `${lowSlabs} slab home(s) sit below 0.75m — consider Stilts (2) before a storm.`;
  }

  const pop = metrics?.population || 0;
  const shelterCap = metrics?.shelterCapacity || 0;
  const shelterRatio = pop > 0 ? shelterCap / pop : 1;
  const sStatus = shelterRatio >= 1 ? "good" : shelterRatio >= 0.65 ? "warn" : "risk";
  const sScore = Math.min(100, Math.round(shelterRatio * 100));
  const sMsg =
    shelterRatio >= 1
      ? `Covers ${shelterCap}/${pop} citizens in safe evacuation shelters.`
      : `Short by ${Math.max(0, pop - shelterCap)} spots — add an Evac School, Gym, or Rescue Pier.`;

  const pumps = elements.filter((el) => el.kind === "pumpstation").length;
  const planters = elements.filter((el) => el.kind === "rain_garden").length;
  const groves = elements.filter((el) => el.kind === "tree_cluster").length;
  const basins = elements.filter((el) => el.kind === "retention_pond").length;
  let bioCells = 0;
  if (sim?.pave) {
    for (let i = 0; i < sim.pave.length; i++) if (sim.pave[i] === 2) bioCells++;
  }
  const greenCells = (stats?.mangroveCount || 0) + bioCells;
  const spongePower = pumps * 2 + basins * 3 + planters + groves + Math.floor(greenCells / 8);
  const spStatus = spongePower >= 5 ? "good" : spongePower >= 2 ? "warn" : "risk";
  const spScore = Math.min(100, Math.round((spongePower / 5) * 100));
  const spMsg = `${pumps} pump(s), ${basins} basin(s), ${planters + groves} green prop(s), ${greenCells} mangrove/bioswale cells.`;

  const seawalls = elements.filter((el) => el.kind === "seawall").length;
  const gates = elements.filter((el) => el.kind === "floodgate");
  const closedGates = gates.filter((g) => !g.gateOpen).length;
  const openGates = gates.length - closedGates;
  const barrierCount = seawalls + gates.length;
  const bStatus = barrierCount >= 2 ? "good" : barrierCount >= 1 ? "warn" : "risk";
  const bScore = Math.min(100, barrierCount * 50);
  const bMsg =
    gates.length > 0
      ? `${seawalls} seawall(s), ${gates.length} floodgate(s) (${closedGates} closed, ${openGates} open).`
      : seawalls > 0
      ? `${seawalls} seawall(s) built — add a Canal Sluice Gate to manage outflow.`
      : "No surge barriers placed yet — add a Seawall or Sluice Gate along low coasts.";

  const overallScore = Math.round((fScore + sScore + spScore + bScore) / 4);
  return {
    overallScore,
    checks: [
      { id: "foundations", title: "Home Foundations", status: fStatus, score: fScore, detail: fMsg },
      { id: "shelter", title: "Shelter Coverage", status: sStatus, score: sScore, detail: sMsg },
      { id: "sponge", title: "Sponge & Drainage", status: spStatus, score: spScore, detail: spMsg },
      { id: "barriers", title: "Surge Barriers & Gates", status: bStatus, score: bScore, detail: bMsg },
    ],
  };
}

