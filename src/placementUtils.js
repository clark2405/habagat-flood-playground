/* ─────────────────────────────────────────────────────────────
   HABAGAT 3D — Shared Placement Validation, OBB Fitting & Sizing
   Single source of truth used by the 3D footprint overlay, ghost
   preview, drag validator, catalog badges, and commit handlers so
   visual size indicators and actual fitting always match 1:1.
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

// Base footprint dimensions matching src/buildingFactory.js verbatim
const BUILDING_BASE_DIMS = {
  nipa: [3.0, 2.8],
  house: [3.55, 3.05],
  apartment: [3.75, 3.25],
  store: [3.65, 3.05],
  panaderya: [3.75, 3.15],
  hall: [4.65, 3.6],
  school: [5.1, 3.45],
  clinic: [3.95, 3.2],
  chapel: [3.55, 4.35],
  bahay_bato: [4.2, 3.45],
  evac_gym: [5.6, 3.95],
  palengke: [5.05, 3.7],
  bahay_villa: [4.55, 3.6],
};

const BESPOKE_LANDMARK_DIMS = {
  lighthouse: { width: 3.4, depth: 3.5, shape: "circle" },
  plaza_gazebo: { width: 4.16, depth: 4.16, shape: "circle" },
  ferris_wheel: { width: 4.3, depth: 3.1, shape: "rect" },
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
const ROAD_EXEMPT_ELEMENTS = new Set([
  "fiesta_arch",
  "footbridge",
  "seawall",
  "floodgate",
  "spillway",
  "sandbags",
  "rescue_dock",
  "boardwalk_pier",
  "siren",
  "parol_lamp",
]);
const LINEAR_DEFENSE_ELEMENTS = new Set(["seawall", "sandbags", "floodgate", "spillway"]);
const OVERHEAD_OR_POLE_ELEMENTS = new Set(["fiesta_arch", "siren", "parol_lamp"]);
const FLAT_PAD_ELEMENTS = new Set(["court", "shed", "jeepney_stop", "pumpstation", "retention_pond"]);
const NUDGEABLE_FAIL_KINDS = new Set(["edge", "water_edge", "road_edge", "overlap_edge"]);

const PROTECTED_PAINT_TOOLS = new Set(["road", "lower", "mangrove", "drain", "bioswale"]);

// Precomputed 0.5-cell gentle nudge offsets, preferring cardinals & shortest distance
function buildNudgeOffsets(maxDist) {
  const list = [];
  for (let dy = -maxDist; dy <= maxDist; dy += 0.5) {
    for (let dx = -maxDist; dx <= maxDist; dx += 0.5) {
      const dist = Math.hypot(dx, dy);
      if (dist <= 0 || dist > maxDist + 0.0001) continue;
      const isCardinal = dx === 0 || dy === 0;
      list.push({ dx, dy, dist, rank: dist + (isCardinal ? 0 : 0.01) });
    }
  }
  list.sort((a, b) => a.rank - b.rank || Math.abs(a.dx) - Math.abs(b.dx));
  return list;
}

const NUDGE_OFFSETS_15 = buildNudgeOffsets(1.5);
const NUDGE_OFFSETS_25 = buildNudgeOffsets(2.5);

/**
 * Returns the true 1:1 world-unit and rounded-tile footprint for any building or element.
 * Local +X corresponds to `width`, local +Z (front) corresponds to `depth`.
 */
export function getItemFootprint(kind, data = {}) {
  let width = 3.5;
  let depth = 3.0;
  let shape = "rect";

  if (kind === "house") {
    const style = data?.style || "house";
    const bespoke = BESPOKE_LANDMARK_DIMS[style];
    if (bespoke) {
      width = bespoke.width;
      depth = bespoke.depth;
      shape = bespoke.shape;
    } else {
      const spec = BUILDING_CATALOG[style];
      const rawWs = data?.widthScale ?? spec?.defaults?.widthScale ?? 1.0;
      const ws = Math.max(0.8, Math.min(1.35, rawWs || 1.0));
      const [baseW, baseD] = BUILDING_BASE_DIMS[style] || [3.55, 3.05];
      width = baseW * ws + 0.42;
      depth = baseD * (0.9 + ws * 0.1) + 0.42;
      shape = "rect";
    }
  } else {
    const elKind = data?.kind || "rain_garden";
    const spec = ELEMENT_CATALOG[elKind];
    const rawLen = data?.lengthScale ?? spec?.defaults?.lengthScale ?? 1;
    const lenScale = Math.max(1, Math.min(3, rawLen || 1));
    const variant = data?.variant || spec?.defaults?.variant;

    switch (elKind) {
      case "seawall":
        width = 1 + lenScale * 2;
        depth = 1.0;
        break;
      case "sandbags":
        width = 3.0;
        depth = 0.7;
        break;
      case "pumpstation":
        width = 2.65;
        depth = 2.05;
        break;
      case "siren":
        width = 1.0;
        depth = 1.0;
        shape = "circle";
        break;
      case "parol_lamp":
        width = 0.9;
        depth = 0.9;
        shape = "circle";
        break;
      case "footbridge":
        if (variant === "bamboo") {
          width = 4.2 + lenScale * 2.2 + 2.2;
          depth = 2.5;
        } else {
          width = 3 + lenScale * 2 + 2.0;
          depth = 1.9;
        }
        break;
      case "shed":
        width = 3.7;
        depth = 3.7;
        break;
      case "court":
        width = 8.02;
        depth = 5.02;
        break;
      case "rain_garden": {
        const s = 1.9 + (lenScale - 1) * 0.4;
        width = s;
        depth = s;
        break;
      }
      case "floodgate":
        width = 1 + lenScale * 2 + 0.8;
        depth = 1.1;
        break;
      case "fiesta_arch":
        width = 2.6 + lenScale * 1.4;
        depth = 0.7;
        break;
      case "tree_cluster":
        width = 3.6;
        depth = 3.6;
        shape = "circle";
        break;
      case "rescue_dock":
        width = 4.0 + lenScale * 1.9;
        depth = 2.5;
        break;
      case "retention_pond": {
        const s = 2.6 + (lenScale - 1) * 0.55;
        width = s;
        depth = s;
        break;
      }
      case "spillway":
        width = 1 + lenScale * 2 + 0.5;
        depth = 1.6;
        break;
      case "boardwalk_pier":
        width = 4.2 + lenScale * 1.4;
        depth = 2.3;
        break;
      case "jeepney_stop":
        width = 4.6;
        depth = 2.6;
        break;
      default:
        width = 2.4;
        depth = 2.4;
        break;
    }
  }

  const tilesW = Math.max(1, Math.round(width));
  const tilesD = Math.max(1, Math.round(depth));
  return {
    width,
    depth,
    tilesW,
    tilesD,
    shape,
    sizeLabel: `${tilesW}×${tilesD}`,
    radius: Math.hypot(width, depth) * 0.5,
  };
}

export function getBuildingFootprintRadius(style, widthScale = 1) {
  return getItemFootprint("house", { style, widthScale }).radius;
}

export function getElementFootprintRadius(kind, lengthScale = 1, variant = undefined) {
  return getItemFootprint("element", { kind, lengthScale, variant }).radius;
}

function getRotationBasis(deg = 0) {
  // Matches Three.js group.rotation.y = -(deg * Math.PI) / 180
  const rad = ((deg || 0) * Math.PI) / 180;
  const ux = Math.cos(rad);
  const uy = Math.sin(rad);
  return { ux, uy, vx: -uy, vy: ux };
}

export function obbSignedPenetration(ax, ay, aw, ad, aDeg, bx, by, bw, bd, bDeg) {
  const aB = getRotationBasis(aDeg);
  const bB = getRotationBasis(bDeg);
  const ahw = aw * 0.5;
  const ahd = ad * 0.5;
  const bhw = bw * 0.5;
  const bhd = bd * 0.5;
  const dx = bx - ax;
  const dy = by - ay;
  const axes = [
    [aB.ux, aB.uy],
    [aB.vx, aB.vy],
    [bB.ux, bB.uy],
    [bB.vx, bB.vy],
  ];
  let minPen = Infinity;
  for (let i = 0; i < 4; i++) {
    const nx = axes[i][0];
    const ny = axes[i][1];
    const dist = Math.abs(dx * nx + dy * ny);
    const pA = ahw * Math.abs(aB.ux * nx + aB.uy * ny) + ahd * Math.abs(aB.vx * nx + aB.vy * ny);
    const pB = bhw * Math.abs(bB.ux * nx + bB.uy * ny) + bhd * Math.abs(bB.vx * nx + bB.vy * ny);
    const pen = pA + pB - dist;
    if (pen < minPen) minPen = pen;
  }
  return minPen;
}

export function pointInObb(px, py, cx, cy, w, d, deg = 0, pad = 0) {
  const { ux, uy, vx, vy } = getRotationBasis(deg);
  const dx = px - cx;
  const dy = py - cy;
  const alongU = dx * ux + dy * uy;
  const alongV = dx * vx + dy * vy;
  return Math.abs(alongU) <= w * 0.5 + pad && Math.abs(alongV) <= d * 0.5 + pad;
}

function getCollisionBox(itemKind, itemData, otherKind, otherData) {
  const fp = getItemFootprint(itemKind, itemData);
  let w = fp.width;
  let d = fp.depth;
  if (itemKind === "element") {
    const k = itemData?.kind;
    if (k === "footbridge" && otherKind === "house") {
      w = Math.max(1.2, fp.width - 2.4);
    } else if (k === "fiesta_arch") {
      w = Math.min(1.2, fp.width);
      d = 0.6;
    } else if (k === "siren" || k === "parol_lamp") {
      w = 0.75;
      d = 0.75;
    }
  }
  return { w, d };
}

function checkPairOverlap(aKind, aData, ax, ay, aDeg, bKind, bData, bx, by, bDeg) {
  const aSub = aKind === "house" ? aData?.style : aData?.kind;
  const bSub = bKind === "house" ? bData?.style : bData?.kind;
  if (
    (aSub === "fiesta_arch" && bSub === "footbridge") ||
    (bSub === "fiesta_arch" && aSub === "footbridge")
  ) {
    return false;
  }
  const aBox = getCollisionBox(aKind, aData, bKind, bData);
  const bBox = getCollisionBox(bKind, bData, aKind, aData);

  let pad = -0.15;
  if (aKind === "house" && bKind === "house") {
    pad = -0.14;
  } else if (
    aKind === "element" &&
    bKind === "element" &&
    LINEAR_DEFENSE_ELEMENTS.has(aSub) &&
    LINEAR_DEFENSE_ELEMENTS.has(bSub)
  ) {
    // Allow seawalls/sandbags/floodgates/spillways to chain snugly end-to-end
    return (
      obbSignedPenetration(
        ax,
        ay,
        Math.max(0.4, aBox.w - 0.7),
        aBox.d,
        aDeg,
        bx,
        by,
        Math.max(0.4, bBox.w - 0.7),
        bBox.d,
        bDeg
      ) > 0
    );
  }
  const pen = obbSignedPenetration(ax, ay, aBox.w, aBox.d, aDeg, bx, by, bBox.w, bBox.d, bDeg);
  return pen > -pad;
}

function sampleElevClamped(elev, gx, gy) {
  const x = Math.max(0, Math.min(W - 1, Math.round(gx)));
  const y = Math.max(0, Math.min(H - 1, Math.round(gy)));
  return elev[y * W + x];
}

function scoreSpanAxis(elev, gx, gy, ux, uy, halfSpan) {
  const d1 = Math.max(3.5, halfSpan);
  const d2 = d1 + 2.0;
  const eA = Math.max(
    sampleElevClamped(elev, gx - ux * d1, gy - uy * d1),
    sampleElevClamped(elev, gx - ux * d2, gy - uy * d2)
  );
  const eB = Math.max(
    sampleElevClamped(elev, gx + ux * d1, gy + uy * d1),
    sampleElevClamped(elev, gx + ux * d2, gy + uy * d2)
  );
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

function sampleObbPoints(cx, cy, w, d, deg, inset, tilesW, tilesD) {
  const { ux, uy, vx, vy } = getRotationBasis(deg);
  const inW = Math.max(0.2, w * 0.5 - inset);
  const inD = Math.max(0.2, d * 0.5 - inset);
  const nx = Math.max(2, Math.min(7, tilesW));
  const nz = Math.max(2, Math.min(7, tilesD));
  const pts = [{ x: cx, y: cy }];
  for (let iz = 0; iz < nz; iz++) {
    const tz = nz === 1 ? 0 : (iz / (nz - 1)) * 2 - 1;
    const lz = tz * inD;
    for (let ix = 0; ix < nx; ix++) {
      const tx = nx === 1 ? 0 : (ix / (nx - 1)) * 2 - 1;
      const lx = tx * inW;
      pts.push({ x: cx + lx * ux + lz * vx, y: cy + lx * uy + lz * vy });
    }
  }
  return pts;
}

function computeTileStatus(cx, cy, effRot, fp, sim, allowWater, checkRoad, conflicts, overallValid) {
  const count = fp.tilesW * fp.tilesD;
  const status = new Array(count).fill(1);
  if (overallValid) return status;

  const { ux, uy, vx, vy } = getRotationBasis(effRot);
  let anyBad = false;
  for (let iz = 0; iz < fp.tilesD; iz++) {
    const lz = -fp.depth * 0.5 + ((iz + 0.5) / fp.tilesD) * fp.depth;
    for (let ix = 0; ix < fp.tilesW; ix++) {
      const lx = -fp.width * 0.5 + ((ix + 0.5) / fp.tilesW) * fp.width;
      const tx = cx + lx * ux + lz * vx;
      const ty = cy + lx * uy + lz * vy;
      let ok = true;
      if (tx < 1 || tx > W - 2 || ty < 1 || ty > H - 2) {
        ok = false;
      } else if (!allowWater && sampleElevClamped(sim.elev, tx, ty) <= SEA_LEVEL + 0.05) {
        ok = false;
      } else if (checkRoad && sim.pave) {
        const rx = Math.max(0, Math.min(W - 1, Math.round(tx)));
        const ry = Math.max(0, Math.min(H - 1, Math.round(ty)));
        if (sim.pave[ry * W + rx] === 1) ok = false;
      }
      if (ok && conflicts.length > 0) {
        for (let c = 0; c < conflicts.length; c++) {
          const cf = conflicts[c];
          if (pointInObb(tx, ty, cf.x, cf.y, cf.w, cf.d, cf.rotation, 0.25)) {
            ok = false;
            break;
          }
        }
      }
      if (!ok) {
        status[iz * fp.tilesW + ix] = 0;
        anyBad = true;
      }
    }
  }
  if (!anyBad) {
    status.fill(0);
  }
  return status;
}

function evaluateAtPoint({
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
  const subType = isHouse ? data?.style : data?.kind;
  const spec = isHouse ? BUILDING_CATALOG[subType] : ELEMENT_CATALOG[subType];
  const cost = isHouse
    ? computeHouseTotalCost(data, { includeUpgrade: false })
    : computeElementTotalCost(data);
  const allowWater = !isHouse && Boolean(spec?.allowWater);
  const checkRoad = isHouse || !ROAD_EXEMPT_ELEMENTS.has(subType);
  const footprint = getItemFootprint(kind, data);

  const fallbackRot = data?.rotation || 0;
  const smart = autoFace
    ? computeSmartPlacementAngle(sim, kind, data, gx, gy, fallbackRot)
    : { angle: fallbackRot, autoFaced: false, spansDryBanks: false };
  const effRot = smart.angle;
  const { ux, uy, vx, vy } = getRotationBasis(effRot);

  let bridgesWater = false;
  if (!isHouse && subType === "footbridge" && sim?.elev) {
    const bm = getBridgeMetrics({ ...data, x: gx, y: gy, rotation: effRot });
    const eA = sampleElevClamped(sim.elev, bm.endA.x, bm.endA.y);
    const eB = sampleElevClamped(sim.elev, bm.endB.x, bm.endB.y);
    const eMid = sampleElevClamped(sim.elev, gx, gy);
    bridgesWater = eMid <= SEA_LEVEL + 0.08 && eA > SEA_LEVEL + 0.1 && eB > SEA_LEVEL + 0.1;
  }

  const baseResult = {
    valid: true,
    failKind: "",
    reason: "",
    hint: "",
    effRot,
    allowWater,
    footprint,
    footprintRadius: footprint.radius,
    tileStatus: new Array(footprint.tilesW * footprint.tilesD).fill(1),
    conflicts: [],
    bridgesWater,
    autoFaced: smart.autoFaced,
    cost,
    label: spec?.short || spec?.label || "Item",
  };

  if (!sim?.elev) {
    return {
      ...baseResult,
      valid: false,
      failKind: "loading",
      reason: "Map loading…",
      tileStatus: new Array(footprint.tilesW * footprint.tilesD).fill(0),
    };
  }

  const finalizeFail = (failKind, reason, conflicts = []) => ({
    ...baseResult,
    valid: false,
    failKind,
    reason,
    conflicts: conflicts.map(({ kind: ck, id: cid }) => ({ kind: ck, id: cid })),
    tileStatus: computeTileStatus(gx, gy, effRot, footprint, sim, allowWater, checkRoad, conflicts, false),
  });

  // 1. Rotated map edge check
  const extX = footprint.width * 0.5 * Math.abs(ux) + footprint.depth * 0.5 * Math.abs(vx);
  const extY = footprint.width * 0.5 * Math.abs(uy) + footprint.depth * 0.5 * Math.abs(vy);
  if (gx - extX < 1.0 || gx + extX > W - 2.0 || gy - extY < 1.0 || gy + extY > H - 2.0) {
    return finalizeFail("edge", "Extends past map edge");
  }

  // 2. Budget check (only when placing new items)
  if (ignoreId == null && !sandboxMode && budget < cost) {
    return finalizeFail("budget", `Need ₱${cost.toLocaleString()}`);
  }

  const rx = Math.max(0, Math.min(W - 1, Math.round(gx)));
  const ry = Math.max(0, Math.min(H - 1, Math.round(gy)));
  const cellElev = sim.elev[ry * W + rx];

  const sampledPts = sampleObbPoints(
    gx,
    gy,
    footprint.width,
    footprint.depth,
    effRot,
    0.38,
    footprint.tilesW,
    footprint.tilesD
  );

  // 3. Dry ground check across full footprint
  if (!allowWater) {
    if (cellElev <= SEA_LEVEL + 0.05) {
      return finalizeFail("water_center", "Needs dry ground (raise terrain first)");
    }
    for (let i = 1; i < sampledPts.length; i++) {
      if (sampleElevClamped(sim.elev, sampledPts[i].x, sampledPts[i].y) <= SEA_LEVEL + 0.05) {
        return finalizeFail("water_edge", "Footprint hangs over water");
      }
    }
  }

  // 4. Slope tolerance across full footprint
  if (isHouse || FLAT_PAD_ELEMENTS.has(subType)) {
    let minE = cellElev;
    let maxE = cellElev;
    for (let i = 1; i < sampledPts.length; i++) {
      const se = sampleElevClamped(sim.elev, sampledPts[i].x, sampledPts[i].y);
      if (se < minE) minE = se;
      if (se > maxE) maxE = se;
    }
    const maxDim = Math.max(footprint.width, footprint.depth);
    const maxSlope = Math.min(
      2.0,
      1.45 + Math.max(0, maxDim - 4.0) * 0.12 + (isHouse && (data?.stilts || 0) >= 2 ? 0.35 : 0)
    );
    if (maxE - minE > maxSlope) {
      return finalizeFail("slope", "Slope too steep — flatten land first");
    }
  }

  // 5. Asphalt road check (never blocks cobblestone plazas pave === 3)
  if (checkRoad && sim.pave) {
    if (sim.pave[ry * W + rx] === 1) {
      return finalizeFail("road_center", "Clear of road — place beside the street");
    }
    const roadPts = sampleObbPoints(
      gx,
      gy,
      footprint.width,
      footprint.depth,
      effRot,
      0.45,
      footprint.tilesW,
      footprint.tilesD
    );
    for (let i = 1; i < roadPts.length; i++) {
      const prx = Math.max(0, Math.min(W - 1, Math.round(roadPts[i].x)));
      const pry = Math.max(0, Math.min(H - 1, Math.round(roadPts[i].y)));
      if (sim.pave[pry * W + prx] === 1) {
        return finalizeFail("road_edge", "Footprint overlaps asphalt road");
      }
    }
  }

  // 6. Bidirectional 2D OBB SAT collision checks (collect every conflict for red outlines)
  const conflicts = [];
  let hasHouseConflict = false;
  let centerInsideHouseCore = false;

  for (let i = 0; i < houses.length; i++) {
    const h = houses[i];
    if (isHouse && ignoreId != null && h.id === ignoreId) continue;
    if (checkPairOverlap(kind, data, gx, gy, effRot, "house", h, h.x, h.y, h.rotation || 0)) {
      const hfp = getItemFootprint("house", h);
      conflicts.push({ kind: "house", id: h.id, x: h.x, y: h.y, w: hfp.width, d: hfp.depth, rotation: h.rotation || 0 });
      hasHouseConflict = true;
      if (pointInObb(gx, gy, h.x, h.y, hfp.width * 0.65, hfp.depth * 0.65, h.rotation || 0)) {
        centerInsideHouseCore = true;
      }
    }
  }

  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    if (!isHouse && ignoreId != null && el.id === ignoreId) continue;
    if (checkPairOverlap(kind, data, gx, gy, effRot, "element", el, el.x, el.y, el.rotation || 0)) {
      const efp = getItemFootprint("element", el);
      const col = getCollisionBox("element", el, kind, data);
      conflicts.push({
        kind: "element",
        id: el.id,
        x: el.x,
        y: el.y,
        w: OVERHEAD_OR_POLE_ELEMENTS.has(el.kind) ? col.w : efp.width,
        d: OVERHEAD_OR_POLE_ELEMENTS.has(el.kind) ? col.d : efp.depth,
        rotation: el.rotation || 0,
      });
    }
  }

  if (conflicts.length > 0) {
    return finalizeFail(
      centerInsideHouseCore ? "overlap_core" : "overlap_edge",
      hasHouseConflict ? "Overlaps existing building" : "Overlaps existing structure",
      conflicts
    );
  }

  // Helpful positive hints
  if (!isHouse && subType === "footbridge") {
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

function findLinearDefenseChainSnap(params) {
  if (
    params.allowChain === false ||
    params.kind !== "element" ||
    !LINEAR_DEFENSE_ELEMENTS.has(params.data?.kind)
  ) {
    return null;
  }
  const elements = params.elements || [];
  if (!elements.length) return null;

  const thisFp = getItemFootprint("element", params.data);
  const jointReach = Math.max(0.4, thisFp.width * 0.5 - 0.14);
  let best = null;

  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    if (params.ignoreId != null && el.id === params.ignoreId) continue;
    if (!LINEAR_DEFENSE_ELEMENTS.has(el.kind)) continue;

    const efp = getItemFootprint("element", el);
    const otherRot = el.rotation || 0;
    const { ux: oux, uy: ouy } = getRotationBasis(otherRot);

    for (let sIdx = 0; sIdx < 2; sIdx++) {
      const sign = sIdx === 0 ? -1 : 1;
      const endX = el.x + sign * oux * (efp.width * 0.5);
      const endY = el.y + sign * ouy * (efp.width * 0.5);
      const candRot = params.autoFace ? otherRot : (params.data?.rotation ?? 0);
      const angDiff = Math.abs((((candRot - otherRot) + 540) % 360) - 180);

      let cx;
      let cy;
      if (angDiff <= 2) {
        cx = endX + sign * oux * jointReach;
        cy = endY + sign * ouy * jointReach;
      } else {
        const { ux: nux, uy: nuy } = getRotationBasis(candRot);
        const proj = (params.gx - endX) * nux + (params.gy - endY) * nuy;
        const tieSign = sign * (oux * nux + ouy * nuy) >= -0.01 ? 1 : -1;
        const dirSign = Math.abs(proj) > 0.2 ? (proj >= 0 ? 1 : -1) : tieSign;
        const angRad = (angDiff * Math.PI) / 180;
        const sinDiff = Math.abs(Math.sin(angRad));
        const cosDiff = Math.abs(Math.cos(angRad));
        const inset = efp.depth * 0.5 * sinDiff;
        const miterReach = Math.max(0.4, thisFp.width * 0.5 - 0.14 * cosDiff + 0.36 * sinDiff);
        cx = endX - sign * oux * inset + dirSign * nux * miterReach;
        cy = endY - sign * ouy * inset + dirSign * nuy * miterReach;
      }

      const distCenter = Math.hypot(params.gx - cx, params.gy - cy);
      const distEnd = Math.hypot(params.gx - endX, params.gy - endY);
      const alongOther = Math.abs((params.gx - el.x) * oux + (params.gy - el.y) * ouy);
      if (!(distCenter <= 2.15 || (distEnd <= 1.75 && alongOther >= efp.width * 0.35))) {
        continue;
      }
      if (best && distCenter >= best.distCenter) continue;

      const cand = evaluateAtPoint({
        ...params,
        data: { ...params.data, rotation: candRot },
        gx: cx,
        gy: cy,
        autoFace: false,
      });
      if (!cand.valid) continue;

      best = { cand, cx, cy, candRot, endX, endY, targetId: el.id, distCenter };
    }
  }

  if (!best) return null;
  return {
    ...best.cand,
    fitX: best.cx,
    fitY: best.cy,
    effRot: best.candRot,
    snapped: true,
    chained: true,
    rowAligned: false,
    chainAnchor: { x: best.endX, y: best.endY, targetId: best.targetId },
    hint: "Chained end-to-end · Watertight seal",
  };
}

function findNeighborRowSnap(params, base) {
  const isRowEligible =
    params.kind === "house" ||
    (params.kind === "element" &&
      (params.data?.kind === "shed" || params.data?.kind === "jeepney_stop"));
  if (params.allowRowAlign === false || !params.autoFace || !base.valid || !isRowEligible) {
    return null;
  }

  const houses = params.houses || [];
  if (!houses.length) return null;

  const { ux, uy, vx, vy } = getRotationBasis(base.effRot);
  const thisFront = base.footprint.depth * 0.5;
  let best = null;

  for (let i = 0; i < houses.length; i++) {
    const h = houses[i];
    if (params.kind === "house" && params.ignoreId != null && h.id === params.ignoreId) continue;

    const d = Math.hypot(h.x - params.gx, h.y - params.gy);
    if (d > 8.5) continue;
    if (best && d >= best.d) continue;

    const facingDiff = Math.abs((((h.rotation || 0) - base.effRot + 540) % 360) - 180);
    if (facingDiff > 2) continue;

    const hfp = getItemFootprint("house", h);
    const dx = params.gx - h.x;
    const dy = params.gy - h.y;
    const alongU = dx * ux + dy * uy;
    const alongV = dx * vx + dy * vy;
    const targetV = hfp.depth * 0.5 - thisFront;
    const errV = alongV - targetV;

    if (
      Math.abs(errV) > 0.85 ||
      Math.abs(alongU) > 8.2 ||
      Math.abs(alongU) < (hfp.width + base.footprint.width) * 0.42
    ) {
      continue;
    }

    const roundU = Math.round(alongU * 2) / 2;
    const useU = Math.abs(roundU - alongU) <= 0.32 ? roundU : alongU;
    const cx = h.x + useU * ux + targetV * vx;
    const cy = h.y + useU * uy + targetV * vy;

    const cand = evaluateAtPoint({
      ...params,
      data: { ...params.data, rotation: base.effRot },
      gx: cx,
      gy: cy,
      autoFace: false,
    });
    if (!cand.valid) continue;

    best = { cand, h, hfp, cx, cy, d };
  }

  if (!best) return null;
  return {
    ...best.cand,
    fitX: best.cx,
    fitY: best.cy,
    effRot: base.effRot,
    autoFaced: base.autoFaced,
    snapped: false,
    chained: false,
    rowAligned: true,
    rowNeighbor: {
      id: best.h.id,
      x: best.h.x,
      y: best.h.y,
      width: best.hfp.width,
      depth: best.hfp.depth,
      rotation: best.h.rotation || 0,
    },
    hint: "Aligned with neighbor row · Click to place",
  };
}

export function evaluatePlacement(params) {
  const {
    gx,
    gy,
    allowNudge = true,
    inPlaceResize = false,
    allowQuarterTurn = false,
    maxNudgeDist = 1.5,
  } = params;

  const chainRes = findLinearDefenseChainSnap(params);
  if (chainRes) return chainRes;

  const base = evaluateAtPoint(params);
  if (base.valid) {
    const rowRes = findNeighborRowSnap(params, base);
    if (rowRes) return rowRes;
    return { ...base, fitX: gx, fitY: gy, snapped: false, chained: false, rowAligned: false };
  }

  const canNudge =
    allowNudge &&
    (NUDGEABLE_FAIL_KINDS.has(base.failKind) ||
      (inPlaceResize && base.failKind !== "budget" && base.failKind !== "loading"));
  if (!canNudge) {
    return { ...base, fitX: gx, fitY: gy, snapped: false, chained: false, rowAligned: false };
  }

  const offsets = maxNudgeDist > 1.5 ? NUDGE_OFFSETS_25 : NUDGE_OFFSETS_15;
  for (let i = 0; i < offsets.length; i++) {
    const off = offsets[i];
    const cx = gx + off.dx;
    const cy = gy + off.dy;
    const cand = evaluateAtPoint({ ...params, gx: cx, gy: cy });
    if (cand.valid) {
      return {
        ...cand,
        fitX: cx,
        fitY: cy,
        snapped: true,
        chained: false,
        rowAligned: false,
        hint: cand.autoFaced
          ? "Auto-aligned & snapped · Click to place"
          : "Snapped to fit · Click to place",
      };
    }
  }

  if (inPlaceResize && allowQuarterTurn) {
    const baseRot = params.data?.rotation || 0;
    let bestAlt = null;
    for (const delta of [90, 270]) {
      const altRot = (baseRot + delta) % 360;
      const altData = { ...params.data, rotation: altRot };
      const zeroCand = evaluateAtPoint({ ...params, data: altData, gx, gy, autoFace: false });
      if (zeroCand.valid) {
        bestAlt = { cand: zeroCand, cx: gx, cy: gy, dist: 0 };
        break;
      }
      for (let i = 0; i < offsets.length; i++) {
        const off = offsets[i];
        if (bestAlt && off.dist >= bestAlt.dist) break;
        const cx = gx + off.dx;
        const cy = gy + off.dy;
        const cand = evaluateAtPoint({ ...params, data: altData, gx: cx, gy: cy, autoFace: false });
        if (cand.valid) {
          bestAlt = { cand, cx, cy, dist: off.dist };
          break;
        }
      }
    }
    if (bestAlt) {
      return {
        ...bestAlt.cand,
        fitX: bestAlt.cx,
        fitY: bestAlt.cy,
        snapped: true,
        chained: false,
        rowAligned: false,
        hint: "Rotated 90° & snapped to fit lot",
      };
    }
  }

  return { ...base, fitX: gx, fitY: gy, snapped: false, chained: false, rowAligned: false };
}

/**
 * Smoothly levels dry terrain beneath a newly placed building or flat-pad element
 * while preserving water cells (<= SEA_LEVEL + 0.08) and asphalt roads (pave === 1).
 * Skips stilted houses (stilts >= 2) and non-flat-pad elements.
 */
export function gradeBuildingPad(sim, kind, data, cx, cy, rotDeg = 0) {
  if (!sim?.elev) return false;
  if (kind === "house" && (data?.stilts || 0) >= 2) return false;
  if (kind === "element" && !FLAT_PAD_ELEMENTS.has(data?.kind)) return false;

  const fp = getItemFootprint(kind, data);
  const { ux, uy, vx, vy } = getRotationBasis(rotDeg);
  const corePts = sampleObbPoints(
    cx,
    cy,
    fp.width * 0.75,
    fp.depth * 0.75,
    rotDeg,
    0.25,
    fp.tilesW,
    fp.tilesD
  );

  let sumE = 0;
  let countE = 0;
  for (let i = 0; i < corePts.length; i++) {
    const e = sampleElevClamped(sim.elev, corePts[i].x, corePts[i].y);
    if (e > SEA_LEVEL + 0.08) {
      sumE += e;
      countE++;
    }
  }
  const fallbackE = sampleElevClamped(sim.elev, cx, cy);
  const avgElev = countE > 0 ? sumE / countE : fallbackE;
  const targetElev = Math.max(SEA_LEVEL + 0.35, Math.min(3.6, avgElev));

  const hw = fp.width * 0.5;
  const hd = fp.depth * 0.5;
  const padOuter = 2.15;
  const extX = (hw + padOuter) * Math.abs(ux) + (hd + padOuter) * Math.abs(vx);
  const extY = (hw + padOuter) * Math.abs(uy) + (hd + padOuter) * Math.abs(vy);

  const minX = Math.max(2, Math.floor(cx - extX));
  const maxX = Math.min(W - 3, Math.ceil(cx + extX));
  const minY = Math.max(2, Math.floor(cy - extY));
  const maxY = Math.min(H - 3, Math.ceil(cy + extY));

  let changed = false;
  for (let gy = minY; gy <= maxY; gy++) {
    for (let gx = minX; gx <= maxX; gx++) {
      const idx = gy * W + gx;
      const curE = sim.elev[idx];
      if (curE <= SEA_LEVEL + 0.08) continue;
      if (sim.pave && sim.pave[idx] === 1) continue;

      const dx = gx - cx;
      const dy = gy - cy;
      const alongU = dx * ux + dy * uy;
      const alongV = dx * vx + dy * vy;
      const du = Math.max(0, Math.abs(alongU) - (hw + 0.25));
      const dv = Math.max(0, Math.abs(alongV) - (hd + 0.25));
      const edgeDist = Math.hypot(du, dv);

      let nextE;
      if (edgeDist <= 0.001) {
        nextE = targetElev;
      } else if (edgeDist < 1.85) {
        const t = edgeDist / 1.85;
        const s = t * t * (3 - 2 * t);
        nextE = targetElev * (1 - s) + curE * s;
      } else {
        continue;
      }

      if (Math.abs(nextE - curE) > 0.005) {
        sim.elev[idx] = nextE;
        changed = true;
      }
    }
  }
  return changed;
}

/**
 * Snapshots only the small rectangular brush patch before simPaint runs for
 * tools that must not overwrite standing buildings or lot pads.
 */
export function capturePaintPatch(sim, tool, x, y, r = 3) {
  if (!sim || !PROTECTED_PAINT_TOOLS.has(tool)) return null;
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  const rCeil = Math.ceil(r) + 1;
  const minX = Math.max(0, cx - rCeil);
  const maxX = Math.min(W - 1, cx + rCeil);
  const minY = Math.max(0, cy - rCeil);
  const maxY = Math.min(H - 1, cy + rCeil);
  const pw = maxX - minX + 1;
  const ph = maxY - minY + 1;
  if (pw <= 0 || ph <= 0) return null;

  const size = pw * ph;
  const elev = sim.elev ? new Float32Array(size) : null;
  const pave = sim.pave ? new Uint8Array(size) : null;
  const mang = sim.mang ? new Uint8Array(size) : null;
  const drn = sim.drn ? new Uint8Array(size) : null;
  const absorb = sim.absorb ? new Float32Array(size) : null;
  const drain = sim.drain ? new Float32Array(size) : null;

  for (let py = 0; py < ph; py++) {
    const rowBase = (minY + py) * W + minX;
    const pRow = py * pw;
    for (let px = 0; px < pw; px++) {
      const idx = rowBase + px;
      const pIdx = pRow + px;
      if (elev) elev[pIdx] = sim.elev[idx];
      if (pave) pave[pIdx] = sim.pave[idx];
      if (mang) mang[pIdx] = sim.mang[idx];
      if (drn) drn[pIdx] = sim.drn[idx];
      if (absorb) absorb[pIdx] = sim.absorb[idx];
      if (drain) drain[pIdx] = sim.drain[idx];
    }
  }

  return { minX, maxX, minY, maxY, pw, ph, elev, pave, mang, drn, absorb, drain };
}

/**
 * Restores protected cells beneath standing structures after road, mangrove,
 * drain, bioswale, or canal-dig painting so brushes hug lot lines cleanly.
 */
export function protectStructuresAfterPaint(sim, tool, patch, houses = [], elements = []) {
  if (!sim || !patch || !PROTECTED_PAINT_TOOLS.has(tool)) return false;

  const pad = tool === "road" ? -0.08 : tool === "lower" ? 0.35 : 0.05;
  const blockers = [];

  for (let i = 0; i < houses.length; i++) {
    const h = houses[i];
    const fp = getItemFootprint("house", h);
    const maxR = fp.radius + Math.max(0, pad) + 0.5;
    if (
      h.x + maxR < patch.minX ||
      h.x - maxR > patch.maxX ||
      h.y + maxR < patch.minY ||
      h.y - maxR > patch.maxY
    ) {
      continue;
    }
    blockers.push({ x: h.x, y: h.y, w: fp.width, d: fp.depth, rot: h.rotation || 0, pad });
  }

  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    const spec = ELEMENT_CATALOG[el.kind];
    if (tool === "road" && ROAD_EXEMPT_ELEMENTS.has(el.kind)) continue;
    if (
      (tool === "mangrove" || tool === "drain" || tool === "bioswale") &&
      !FLAT_PAD_ELEMENTS.has(el.kind)
    ) {
      continue;
    }
    if (tool === "lower" && spec?.allowWater) continue;

    const fp = getItemFootprint("element", el);
    const maxR = fp.radius + Math.max(0, pad) + 0.5;
    if (
      el.x + maxR < patch.minX ||
      el.x - maxR > patch.maxX ||
      el.y + maxR < patch.minY ||
      el.y - maxR > patch.maxY
    ) {
      continue;
    }
    blockers.push({ x: el.x, y: el.y, w: fp.width, d: fp.depth, rot: el.rotation || 0, pad });
  }

  if (!blockers.length) return false;

  let restored = false;
  for (let gy = patch.minY; gy <= patch.maxY; gy++) {
    const pRow = (gy - patch.minY) * patch.pw;
    for (let gx = patch.minX; gx <= patch.maxX; gx++) {
      let inside = false;
      for (let b = 0; b < blockers.length; b++) {
        const bl = blockers[b];
        if (pointInObb(gx, gy, bl.x, bl.y, bl.w, bl.d, bl.rot, bl.pad)) {
          inside = true;
          break;
        }
      }
      if (!inside) continue;

      const idx = gy * W + gx;
      const pIdx = pRow + (gx - patch.minX);
      if (tool === "road") {
        if (sim.pave && patch.pave && sim.pave[idx] !== patch.pave[pIdx]) {
          sim.pave[idx] = patch.pave[pIdx];
          restored = true;
        }
        if (sim.absorb && patch.absorb && sim.absorb[idx] !== patch.absorb[pIdx]) {
          sim.absorb[idx] = patch.absorb[pIdx];
          restored = true;
        }
      } else if (tool === "mangrove" || tool === "drain" || tool === "bioswale") {
        if (sim.mang && patch.mang && sim.mang[idx] !== patch.mang[pIdx]) {
          sim.mang[idx] = patch.mang[pIdx];
          restored = true;
        }
        if (sim.drn && patch.drn && sim.drn[idx] !== patch.drn[pIdx]) {
          sim.drn[idx] = patch.drn[pIdx];
          restored = true;
        }
        if (sim.pave && patch.pave && sim.pave[idx] !== patch.pave[pIdx]) {
          sim.pave[idx] = patch.pave[pIdx];
          restored = true;
        }
        if (sim.absorb && patch.absorb && sim.absorb[idx] !== patch.absorb[pIdx]) {
          sim.absorb[idx] = patch.absorb[pIdx];
          restored = true;
        }
        if (sim.drain && patch.drain && sim.drain[idx] !== patch.drain[pIdx]) {
          sim.drain[idx] = patch.drain[pIdx];
          restored = true;
        }
      } else if (tool === "lower") {
        if (sim.elev && patch.elev && patch.elev[pIdx] > SEA_LEVEL + 0.08) {
          const minSafe = Math.min(patch.elev[pIdx], SEA_LEVEL + 0.25);
          if (sim.elev[idx] < minSafe) {
            sim.elev[idx] = minSafe;
            restored = true;
          }
        }
        if (sim.pave && patch.pave && sim.elev && sim.elev[idx] > SEA_LEVEL + 0.05) {
          if (sim.pave[idx] !== patch.pave[pIdx]) {
            sim.pave[idx] = patch.pave[pIdx];
            restored = true;
          }
        }
      }
    }
  }
  return restored;
}


