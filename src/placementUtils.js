/* ─────────────────────────────────────────────────────────────
   HABAGAT 3D — Shared Placement Validation & Smart Orientation
   Single source of truth used by both the 3D ghost preview and
   the placement commit handler so visual feedback always matches.
   ───────────────────────────────────────────────────────────── */

import { W, H, SEA_LEVEL } from "./sim";
import {
  BUILDING_CATALOG,
  ELEMENT_CATALOG,
  computeRoadFacingAngle,
  computeHouseTotalCost,
  computeElementTotalCost,
} from "./barangayData";
import { getBridgeMetrics } from "./navGrid";

const BUILDING_RADII = {
  nipa: 1.55,
  house: 1.85,
  store: 1.85,
  panaderya: 1.85,
  chapel: 1.85,
  clinic: 1.85,
  apartment: 2.0,
  bahay_bato: 2.0,
  hall: 2.0,
  bahay_villa: 2.25,
  school: 2.25,
  palengke: 2.25,
  evac_gym: 2.45,
  lighthouse: 1.85,
  plaza_gazebo: 1.85,
  ferris_wheel: 2.3,
};

const ELEMENT_RADII = {
  court: 2.4,
  retention_pond: 2.3,
  shed: 1.6,
  jeepney_stop: 1.6,
  pumpstation: 1.6,
  siren: 0.9,
  parol_lamp: 0.9,
  footbridge: 1.7,
  seawall: 1.4,
  floodgate: 1.4,
  spillway: 1.4,
  sandbags: 1.25,
  rescue_dock: 1.55,
  boardwalk_pier: 1.8,
  fiesta_arch: 1.4,
  tree_cluster: 1.4,
  rain_garden: 1.35,
};

const STREET_FACING_ELEMENTS = new Set([
  "shed",
  "siren",
  "rescue_dock",
  "jeepney_stop",
  "parol_lamp",
  "court",
  "fiesta_arch",
]);

const SPAN_ALIGN_ELEMENTS = new Set(["footbridge", "floodgate", "spillway"]);
const SHORE_ALIGN_ELEMENTS = new Set(["seawall", "sandbags"]);
const HOUSE_BLOCKING_ELEMENTS = new Set([
  "court",
  "shed",
  "pumpstation",
  "footbridge",
  "retention_pond",
  "jeepney_stop",
]);

export function getBuildingFootprintRadius(style, widthScale = 1) {
  const base = BUILDING_RADII[style] ?? 1.85;
  return base * Math.max(0.75, Math.min(1.4, widthScale || 1));
}

export function getElementFootprintRadius(kind, lengthScale = 1) {
  const base = ELEMENT_RADII[kind] ?? 1.4;
  if (kind === "footbridge") return Math.max(1.7, 1.4 + (lengthScale || 1) * 0.45);
  return base;
}

function sampleElevClamped(elev, gx, gy) {
  const x = Math.max(0, Math.min(W - 1, Math.round(gx)));
  const y = Math.max(0, Math.min(H - 1, Math.round(gy)));
  return elev[y * W + x];
}

function scoreSpanAxis(elev, gx, gy, ux, uy, halfSpan) {
  const d1 = Math.max(3.5, halfSpan);
  const d2 = d1 + 2.0;
  const eA = Math.max(sampleElevClamped(elev, gx - ux * d1, gy - uy * d1), sampleElevClamped(elev, gx - ux * d2, gy - uy * d2));
  const eB = Math.max(sampleElevClamped(elev, gx + ux * d1, gy + uy * d1), sampleElevClamped(elev, gx + ux * d2, gy + uy * d2));
  const dryA = eA > SEA_LEVEL + 0.1;
  const dryB = eB > SEA_LEVEL + 0.1;
  const waterMid = sampleElevClamped(elev, gx, gy) <= SEA_LEVEL + 0.08;
  const crossLow =
    sampleElevClamped(elev, gx - uy * 3, gy + ux * 3) <= SEA_LEVEL + 0.08 ||
    sampleElevClamped(elev, gx + uy * 3, gy - ux * 3) <= SEA_LEVEL + 0.08;
  let score = 0;
  if (dryA && dryB) score += 100;
  else if (dryA || dryB) score += 25;
  if (waterMid && crossLow) score += 12;
  score += Math.min(2, Math.max(-1, eA)) + Math.min(2, Math.max(-1, eB));
  return { score, dryBoth: dryA && dryB, waterMid };
}

/**
 * Returns the smartest auto-rotation in degrees for buildings, bridges, floodgates, or seawalls.
 */
export function computeSmartPlacementAngle(sim, kind, data, gx, gy, fallback = 0) {
  if (!sim || !sim.elev) return { angle: fallback, autoFaced: false, spansDryBanks: false };
  const subType = kind === "house" ? data?.style : data?.kind;

  if (kind === "house" || STREET_FACING_ELEMENTS.has(subType)) {
    const roadRot = computeRoadFacingAngle(sim, gx, gy, null);
    if (roadRot !== null) return { angle: roadRot, autoFaced: true, spansDryBanks: false };
    return { angle: fallback, autoFaced: false, spansDryBanks: false };
  }

  if (SPAN_ALIGN_ELEMENTS.has(subType)) {
    const isBridge = subType === "footbridge";
    const halfSpan = isBridge ? getBridgeMetrics({ ...data, x: gx, y: gy, rotation: 0 }).halfSpan + 0.6 : 3.5;
    const ew = scoreSpanAxis(sim.elev, gx, gy, 1, 0, halfSpan);
    const ns = scoreSpanAxis(sim.elev, gx, gy, 0, 1, halfSpan);
    const bestIsEW = ew.score >= ns.score;
    return {
      angle: bestIsEW ? 0 : 90,
      autoFaced: true,
      spansDryBanks: bestIsEW ? ew.dryBoth : ns.dryBoth,
    };
  }

  if (SHORE_ALIGN_ELEMENTS.has(subType)) {
    const eL = sampleElevClamped(sim.elev, gx - 2, gy);
    const eR = sampleElevClamped(sim.elev, gx + 2, gy);
    const eU = sampleElevClamped(sim.elev, gx, gy - 2);
    const eD = sampleElevClamped(sim.elev, gx, gy + 2);
    const gradX = eR - eL;
    const gradY = eD - eU;
    if (Math.hypot(gradX, gradY) > 0.25) {
      // Align seawall parallel to the shoreline (perpendicular to elevation gradient)
      const deg = ((Math.atan2(gradY, gradX) * 180) / Math.PI + 90 + 360) % 360;
      const snapped = (Math.round(deg / 15) * 15) % 360;
      return { angle: snapped, autoFaced: true, spansDryBanks: false };
    }
  }

  return { angle: fallback, autoFaced: false, spansDryBanks: false };
}

export function evaluatePlacement({
  sim,
  kind,
  data,
  gx,
  gy,
  houses = [],
  elements = [],
  autoFace = true,
  budget = 0,
  sandboxMode = true,
  ignoreId = null,
}) {
  const isHouse = kind === "house";
  const spec = isHouse ? BUILDING_CATALOG[data?.style] : ELEMENT_CATALOG[data?.kind];
  const cost = isHouse
    ? computeHouseTotalCost(data, { includeUpgrade: false })
    : computeElementTotalCost(data);
  const allowWater = !isHouse && Boolean(spec?.allowWater);
  const footprintRadius = isHouse
    ? getBuildingFootprintRadius(data?.style, data?.widthScale)
    : getElementFootprintRadius(data?.kind, data?.lengthScale);

  const fallbackRot = data?.rotation || 0;
  const smart = autoFace
    ? computeSmartPlacementAngle(sim, kind, data, gx, gy, fallbackRot)
    : { angle: fallbackRot, autoFaced: false, spansDryBanks: false };
  const effRot = smart.angle;

  let bridgesWater = false;
  if (!isHouse && data?.kind === "footbridge" && sim?.elev) {
    const bm = getBridgeMetrics({ ...data, x: gx, y: gy, rotation: effRot });
    const eA = sampleElevClamped(sim.elev, bm.endA.x, bm.endA.y);
    const eB = sampleElevClamped(sim.elev, bm.endB.x, bm.endB.y);
    const eMid = sampleElevClamped(sim.elev, gx, gy);
    bridgesWater = eMid <= SEA_LEVEL + 0.08 && eA > SEA_LEVEL + 0.1 && eB > SEA_LEVEL + 0.1;
  }

  const baseResult = {
    valid: true,
    reason: "",
    hint: "",
    effRot,
    allowWater,
    footprintRadius,
    bridgesWater,
    autoFaced: smart.autoFaced,
    cost,
    label: spec?.short || spec?.label || "Item",
  };

  if (!sim?.elev) return { ...baseResult, valid: false, reason: "Map loading…" };

  if (gx < 2 || gx > W - 3 || gy < 2 || gy > H - 3) {
    return { ...baseResult, valid: false, reason: "Too close to map edge" };
  }

  if (ignoreId == null && !sandboxMode && budget < cost) {
    return { ...baseResult, valid: false, reason: `Need ₱${cost.toLocaleString()}` };
  }

  const rx = Math.max(0, Math.min(W - 1, Math.round(gx)));
  const ry = Math.max(0, Math.min(H - 1, Math.round(gy)));
  const idx = ry * W + rx;
  const cellElev = sim.elev[idx];

  if (!allowWater && cellElev <= SEA_LEVEL + 0.05) {
    return { ...baseResult, valid: false, reason: "Needs dry ground (raise terrain first)" };
  }

  if (isHouse) {
    const samples = [
      sampleElevClamped(sim.elev, gx - 1.5, gy),
      sampleElevClamped(sim.elev, gx + 1.5, gy),
      sampleElevClamped(sim.elev, gx, gy - 1.5),
      sampleElevClamped(sim.elev, gx, gy + 1.5),
    ];
    const minE = Math.min(...samples, cellElev);
    const maxE = Math.max(...samples, cellElev);
    if (maxE - minE > 1.45) {
      return { ...baseResult, valid: false, reason: "Slope too steep — flatten land first" };
    }
    if (sim.pave && sim.pave[idx] === 1) {
      return { ...baseResult, valid: false, reason: "Clear of road — place beside the street" };
    }
  }

  // Overlap with existing buildings
  for (let i = 0; i < houses.length; i++) {
    const h = houses[i];
    if (isHouse && ignoreId != null && h.id === ignoreId) continue;
    const hr = getBuildingFootprintRadius(h.style, h.widthScale);
    if (isHouse) {
      if (Math.hypot(h.x - gx, h.y - gy) < (footprintRadius + hr) * 0.72) {
        return { ...baseResult, valid: false, reason: "Overlaps existing building" };
      }
    } else if (HOUSE_BLOCKING_ELEMENTS.has(data?.kind)) {
      if (Math.hypot(h.x - gx, h.y - gy) < Math.max(1.85, hr * 0.9)) {
        return { ...baseResult, valid: false, reason: "Space occupied by building" };
      }
    }
  }

  // Overlap with existing elements
  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    if (!isHouse && ignoreId != null && el.id === ignoreId) continue;
    const dist = Math.hypot(el.x - gx, el.y - gy);
    if (isHouse && HOUSE_BLOCKING_ELEMENTS.has(el.kind)) {
      const er = getElementFootprintRadius(el.kind, el.lengthScale);
      if (dist < (footprintRadius + er) * 0.65) {
        return { ...baseResult, valid: false, reason: "Space occupied by existing structure" };
      }
    } else if (!isHouse && el.kind === data?.kind && dist < 1.5) {
      return { ...baseResult, valid: false, reason: "Space occupied by existing structure" };
    } else if (
      !isHouse &&
      HOUSE_BLOCKING_ELEMENTS.has(data?.kind) &&
      HOUSE_BLOCKING_ELEMENTS.has(el.kind) &&
      dist < 2.2
    ) {
      return { ...baseResult, valid: false, reason: "Too close to another structure" };
    }
  }

  // Helpful positive hints
  if (!isHouse && data?.kind === "footbridge") {
    if (bridgesWater) {
      return { ...baseResult, hint: "Spans canal cleanly — both ends reach land!" };
    }
    return { ...baseResult, hint: "Press R to rotate or extend length in Style" };
  }
  if (smart.autoFaced && isHouse) {
    return { ...baseResult, hint: "Aligned to street · Click to place" };
  }
  if (smart.autoFaced) {
    return { ...baseResult, hint: "Auto-aligned · Click to place" };
  }
  return { ...baseResult, hint: "Ready to place · R to rotate" };
}
