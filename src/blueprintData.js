/* ─────────────────────────────────────────────────────────────
   HABAGAT 3D — Reusable Architectural Blueprints Library
   Lets players save custom Design Studio homes and stamp them across
   all 4 barangays with consistent colors, stilts, and roofs.
   ───────────────────────────────────────────────────────────── */

export const BLUEPRINTS_STORAGE_KEY = "habagat_blueprints_v1";

export const STARTER_BLUEPRINTS = [
  {
    id: "bp_siargao_cottage",
    name: "Siargao Stilt Cottage",
    builtin: true,
    recipe: {
      style: "nipa",
      floors: 1,
      stilts: 3,
      widthScale: 1.0,
      roofStyle: "dutch",
      balconyStyle: "wrap",
      wallColor: "#F7F1E5",
      roofColor: "#5AA8A4",
      accentColor: "#E9B44C",
      addons: ["boat", "garden"],
    },
  },
  {
    id: "bp_vigan_casa",
    name: "Vigan Heritage Casa",
    builtin: true,
    recipe: {
      style: "bahay_bato",
      floors: 2,
      stilts: 1,
      widthScale: 1.15,
      roofStyle: "hipped",
      balconyStyle: "wrap",
      wallColor: "#F3E8D6",
      roofColor: "#C45C3B",
      accentColor: "#6B4423",
      addons: ["awning", "garden"],
    },
  },
  {
    id: "bp_evac_tower",
    name: "Typhoon Evac Tower",
    builtin: true,
    recipe: {
      style: "school",
      floors: 3,
      stilts: 3,
      widthScale: 1.25,
      roofStyle: "terrace",
      balconyStyle: "front",
      wallColor: "#CFC5B4",
      roofColor: "#3E434C",
      accentColor: "#5AA8A4",
      addons: ["solar", "tank"],
    },
  },
  {
    id: "bp_fiesta_carinderia",
    name: "Fiesta Carinderia",
    builtin: true,
    recipe: {
      style: "store",
      floors: 2,
      stilts: 1,
      widthScale: 1.05,
      roofStyle: "gable",
      balconyStyle: "front",
      wallColor: "#E8B45A",
      roofColor: "#A94432",
      accentColor: "#3BA99C",
      addons: ["awning", "solar"],
    },
  },
];

export function loadUserBlueprints() {
  try {
    const raw = window.localStorage.getItem(BLUEPRINTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((bp) => bp && typeof bp === "object" && bp.recipe && bp.recipe.style)
      .slice(0, 24);
  } catch {
    return [];
  }
}

export function saveUserBlueprints(list) {
  try {
    const safe = Array.isArray(list) ? list.slice(0, 24) : [];
    window.localStorage.setItem(BLUEPRINTS_STORAGE_KEY, JSON.stringify(safe));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function createBlueprintFromHouse(house) {
  const safeName = String(house.name || "Custom Home").trim().slice(0, 22) || "Custom Home";
  return {
    id: `bp_u_${Date.now()}`,
    name: safeName,
    builtin: false,
    recipe: {
      style: house.style || "house",
      floors: Math.max(1, Math.min(4, house.floors || 1)),
      stilts: Math.max(0, Math.min(3, house.stilts || 0)),
      widthScale: Math.max(0.8, Math.min(1.35, Number(house.widthScale || 1))),
      roofStyle: house.roofStyle || "hipped",
      balconyStyle: house.balconyStyle || "none",
      wallColor: house.wallColor || "#F3E8D6",
      roofColor: house.roofColor || "#A94432",
      accentColor: house.accentColor || "#3BA99C",
      addons: Array.isArray(house.addons) ? [...house.addons] : [],
      upgradeLevel: Math.max(1, Math.min(5, Math.round(house.upgradeLevel || 1))),
    },
  };
}
