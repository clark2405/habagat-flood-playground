/* ─────────────────────────────────────────────────────────────
   HABAGAT 3D — Terrain-Driven Watershed Hydrology Solver

   Layers soil-aware rainfall infiltration, 8-neighbor
   gravity-driven overland & street-gutter runoff, upstream
   river/canal headwaters, calibrated coastal storm surges, and
   tidal sea-outlet drainage cleanly around locked src/sim.js.

   Because src/sim.js is invoked with rain = 0 and storm = false,
   the deterministic C# parity engine remains 100% untouched while
   interactive rainfall actually follows slopes, gullies, streets,
   channels, basins, and flood defenses.
   ───────────────────────────────────────────────────────────── */

import { W, H, SEA_LEVEL, step as simStep } from "./sim";

const N_DX = [-1, 1, 0, 0, -1, 1, -1, 1];
const N_DY = [0, 0, -1, 1, -1, -1, 1, 1];
const N_DIST = [1, 1, 1, 1, 1.41421356, 1.41421356, 1.41421356, 1.41421356];

const NB_IDX = new Int32Array(8);
const NB_DH = new Float32Array(8);
const NB_WT = new Float32Array(8);

function computeHydroBuffers(S) {
  const len = W * H;
  if (!S._soilSat || S._soilSat.length !== len) S._soilSat = new Float32Array(len);
  if (!S._delta || S._delta.length !== len) S._delta = new Float32Array(len);
  if (!S._slope || S._slope.length !== len) S._slope = new Float32Array(len);
  if (!S._seaBorder || S._seaBorder.length !== len) S._seaBorder = new Uint8Array(len);
  if (!S._nearSea || S._nearSea.length !== len) S._nearSea = new Uint8Array(len);
  if (!S._headwater || S._headwater.length !== len) S._headwater = new Uint8Array(len);

  const elev = S.elev;
  // Stride-sampled hash detects terrain sculpting quickly with minimal per-tick cost.
  let h = len;
  for (let i = 0; i < len; i += 3) {
    h = (Math.imul(h, 31) + ((elev[i] * 200) | 0)) | 0;
  }
  if (h === S._hydroElevHash) return;
  S._hydroElevHash = h;

  const slope = S._slope;
  const seaBorder = S._seaBorder;
  const nearSea = S._nearSea;
  const headwater = S._headwater;
  seaBorder.fill(0);
  nearSea.fill(0);
  headwater.fill(0);

  for (let y = 0; y < H; y++) {
    const ym = y > 0 ? y - 1 : y;
    const yp = y < H - 1 ? y + 1 : y;
    const dySpan = yp - ym || 1;
    const rowOff = y * W;
    for (let x = 0; x < W; x++) {
      const xm = x > 0 ? x - 1 : x;
      const xp = x < W - 1 ? x + 1 : x;
      const dxSpan = xp - xm || 1;
      const gx = (elev[rowOff + xp] - elev[rowOff + xm]) / dxSpan;
      const gz = (elev[yp * W + x] - elev[ym * W + x]) / dySpan;
      slope[rowOff + x] = Math.hypot(gx, gz);
    }
  }

  let northSeaCount = 0;
  for (let x = 0; x < W; x++) {
    if (elev[x] <= SEA_LEVEL) northSeaCount++;
  }
  const isIsland = northSeaCount > W * 0.45;
  S._isIslandTopology = isIsland;

  for (let y = 0; y < H; y++) {
    const rowOff = y * W;
    for (let x = 0; x < W; x++) {
      const isPerim = x === 0 || x === W - 1 || y === 0 || y === H - 1;
      if (!isPerim) continue;
      const i = rowOff + x;
      if (elev[i] > SEA_LEVEL) continue;

      if (isIsland) {
        seaBorder[i] = 1;
      } else if (y === H - 1 || ((x === 0 || x === W - 1) && y >= 42)) {
        seaBorder[i] = 1;
      } else if (elev[i] < -0.45 && (y === 0 || ((x === 0 || x === W - 1) && y < 40))) {
        headwater[i] = 1;
      }
    }
  }

  // Precompute open-ocean margin mask (within 2 cells of seaBorder) for fast tidal drainage.
  for (let y = 0; y < H; y++) {
    const rowOff = y * W;
    for (let x = 0; x < W; x++) {
      if (!seaBorder[rowOff + x]) continue;
      for (let oy = -2; oy <= 2; oy++) {
        const ny = y + oy;
        if (ny < 0 || ny >= H) continue;
        const nOff = ny * W;
        for (let ox = -2; ox <= 2; ox++) {
          const nx = x + ox;
          if (nx < 0 || nx >= W) continue;
          if (elev[nOff + nx] <= SEA_LEVEL) nearSea[nOff + nx] = 1;
        }
      }
    }
  }
}

export function stepWatershed(S, rain, storm, houses = []) {
  if (!S) return null;
  computeHydroBuffers(S);

  const { elev, water, pave, mang, wall, elemAbsorb } = S;
  const soilSat = S._soilSat;
  const delta = S._delta;
  const slope = S._slope;
  const seaBorder = S._seaBorder;
  const nearSea = S._nearSea;
  const headwater = S._headwater;
  const len = W * H;

  const r = Math.max(0, Number(rain) || 0);
  const isStorm = Boolean(storm);
  // Calibrated so heavy typhoons deliver realistic storm depth rather than multi-meter sheet floods.
  const rawRain = r * 0.00024 + (isStorm ? 0.00085 : 0);

  // Stage 1: Soil/canopy infiltration, net overland runoff & upstream river inflow
  if (rawRain > 0) {
    for (let i = 0; i < len; i++) {
      const e = elev[i];
      if (e > SEA_LEVEL) {
        const pv = pave ? pave[i] : 0;
        let perm =
          pv === 1 ? 0.08 :
          pv === 3 ? 0.35 :
          (pv === 2 || mang[i]) ? 1.85 :
          0.95;
        if (elemAbsorb && elemAbsorb[i] > 0) {
          perm += Math.min(1.4, elemAbsorb[i] * 35);
        }
        const sat = soilSat[i];
        // Permeable soil retains steady percolation even once saturated; low flat swales puddle sooner while paved lanes shed rapidly.
        const isLowFlat = slope[i] < 0.02 && e < 1.55;
        const baseFrac =
          pv === 1 ? 0.04 :
          pv === 3 ? 0.18 :
          (pv === 2 || mang[i]) ? 0.90 :
          isLowFlat ? 0.34 : 0.58;
        const capFrac = Math.max(baseFrac, (0.95 - 0.55 * sat) * perm);
        const infil = Math.min(rawRain, Math.max(0, rawRain * capFrac));
        soilSat[i] = Math.min(1, sat + infil * 12.0);
        const netRain = rawRain - infil;
        if (netRain > 0) {
          water[i] = Math.min(3.0, water[i] + netRain);
        }
      } else {
        const baseCol = SEA_LEVEL - e;
        if (water[i] < baseCol) water[i] = baseCol;
        if (!seaBorder[i]) {
          water[i] = Math.min(3.2, water[i] + rawRain * 0.45);
          if (headwater[i] && rawRain > 0.0009) {
            const maxStage = isStorm
              ? 1.50 + Math.min(0.24, r * 0.016)
              : 0.42 + r * 0.07;
            const curStage = e + water[i];
            if (curStage < maxStage) {
              water[i] = Math.min(
                3.4,
                water[i] + (rawRain - 0.00075) * (isStorm ? 12.0 : 5.0)
              );
            }
          }
        }
      }
    }
  } else {
    for (let i = 0; i < len; i++) {
      if (soilSat[i] > 0) soilSat[i] = Math.max(0, soilSat[i] - 0.004);
    }
  }

  // Stage 2: 4 fast substeps of 8-neighbor gravity-driven overland & channel runoff
  for (let sub = 0; sub < 4; sub++) {
    delta.fill(0);
    for (let y = 0; y < H; y++) {
      const rowOff = y * W;
      for (let x = 0; x < W; x++) {
        const i = rowOff + x;
        const e = elev[i];
        const w = water[i];
        if (e > SEA_LEVEL) {
          if (w <= 0.0002) continue;
        } else if (e + w <= SEA_LEVEL + 0.001) {
          continue;
        }

        const wi = wall && wall[i] > 0 ? wall[i] : 0;
        const Hi = (wi > 0 ? e + wi : e) + w;

        let pv = 0;
        let avail = 0;
        if (e > SEA_LEVEL) {
          pv = pave ? pave[i] : 0;
          const dep =
            wi > 0 ? 0 :
            pv === 1 ? 0.00018 :
            pv === 3 ? 0.00035 :
            slope[i] > 0.025 ? 0.00025 :
            0.0014;
          avail = w - dep;
          if (avail <= 0.00008) continue;
        } else {
          const excess = Hi - SEA_LEVEL;
          if (excess <= 0.001) continue;
          avail = Math.min(w, excess * 0.92);
        }

        let cnt = 0;
        let sumWt = 0;
        let maxDh = 0;
        let maxGrad = 0;

        for (let k = 0; k < 8; k++) {
          const dx = N_DX[k];
          const dy = N_DY[k];
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
          const n = ny * W + nx;

          // Respect 4-connected diagonal wall corners so water cannot slip diagonally through sealed walls
          if (dx !== 0 && dy !== 0 && wall) {
            const a1 = rowOff + nx;
            const a2 = ny * W + x;
            if (wall[a1] > 0 && wall[a2] > 0) {
              const c1 = elev[a1] + wall[a1] + water[a1];
              const c2 = elev[a2] + wall[a2] + water[a2];
              const cornerCrest = c1 < c2 ? c1 : c2;
              if (cornerCrest >= Hi - 0.0004) continue;
            }
          }

          const en = elev[n];
          const wn = wall && wall[n] > 0 ? wall[n] : 0;
          const Hn = (wn > 0 ? en + wn : en) + water[n];
          const dh = Hi - Hn;
          if (dh <= 0.0002) continue;

          const grad = dh / N_DIST[k];
          const pvn = pave ? pave[n] : 0;
          const conv =
            e > SEA_LEVEL && pv === 1 && pvn === 1 ? 1.85 :
            en <= SEA_LEVEL ? 1.45 :
            (pvn === 2 || mang[n]) ? 1.25 :
            1.0;
          // Strongly favor steepest downslope path (grad^2 * conv) without expensive Math.pow
          const wt = grad * grad * conv;
          NB_IDX[cnt] = n;
          NB_DH[cnt] = dh;
          NB_WT[cnt] = wt;
          cnt++;
          sumWt += wt;
          if (dh > maxDh) maxDh = dh;
          if (grad > maxGrad) maxGrad = grad;
        }

        if (cnt > 0 && sumWt > 0) {
          const speed =
            e > SEA_LEVEL
              ? Math.min(0.92, (0.46 + Math.min(0.42, maxGrad * 3.0)) * (pv === 1 ? 1.28 : 1.0))
              : 0.42;
          const totalOut = Math.min(avail * speed, maxDh * 0.46);
          const invSum = 1 / sumWt;
          for (let k = 0; k < cnt; k++) {
            const share = totalOut * (NB_WT[k] * invSum);
            const cap = NB_DH[k] * 0.38;
            const outK = share < cap ? share : cap;
            delta[i] -= outK;
            delta[NB_IDX[k]] += outK;
          }
        }
      }
    }

    for (let i = 0; i < len; i++) {
      const nw = water[i] + delta[i];
      water[i] = nw <= 0.00004 ? 0 : nw > 3.4 ? 3.4 : nw;
    }
  }

  // Stage 2b: Gentle natural topsoil/turf percolation (stronger on slopes/meadows than deep pooled basins)
  for (let i = 0; i < len; i++) {
    const e = elev[i];
    const w = water[i];
    if (e <= SEA_LEVEL || w <= 0) continue;
    const pv = pave ? pave[i] : 0;
    const basePerc =
      pv === 1 ? 0.00008 :
      pv === 3 ? 0.00028 :
      (pv === 2 || mang[i]) ? 0.0024 :
      slope[i] < 0.02 ? 0.00032 : 0.00105;
    // Saturated deep floodwater in low basins percolates much slower so standing floods persist until drained
    const depthScale = w > 0.14 ? 0.42 : 1.0;
    const nw = w - basePerc * depthScale;
    water[i] = nw > 0.00004 ? nw : 0;
  }

  // Stage 3: Calibrated storm surge or tidal sea-outlet relaxation
  let surgeOpts;
  if (S.surgeTicks > 0) {
    const surgeCrest = r >= 13 ? 1.72 : 1.56;
    surgeOpts = { surgeDepthOverride: surgeCrest };
    if (S._isIslandTopology) {
      for (let y = 0; y < H; y++) {
        const rowOff = y * W;
        for (let x = 0; x < W; x++) {
          if (x >= 3 && x < W - 3 && y >= 3) continue;
          const i = rowOff + x;
          if (elev[i] <= SEA_LEVEL) {
            const target = Math.min(3.0, surgeCrest + (SEA_LEVEL - elev[i]));
            if (water[i] < target) water[i] = target;
          }
        }
      }
    }
  } else {
    for (let i = 0; i < len; i++) {
      if (!nearSea[i] || (wall && wall[i] > 0)) continue;
      const baseSea = SEA_LEVEL - elev[i];
      if (water[i] > baseSea) {
        water[i] = baseSea + (water[i] - baseSea) * 0.72;
      }
    }
  }

  // Stage 4: Final hydrostatic leveling, drains/pumps/seepage, tick & stats via locked sim.js
  return simStep(S, 0, false, houses, surgeOpts);
}
