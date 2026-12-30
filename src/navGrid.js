/* ─────────────────────────────────────────────────────────────
   HABAGAT 3D — Bridge-Aware Navigation Grids & Zero-GC A*
   Shared connectivity, bridge deck elevation/slope sampling,
   and fast typed-array pathfinding so residents and vehicles
   travel purposefully along streets and smoothly over bridges.
   ───────────────────────────────────────────────────────────── */

const SEA_LEVEL_DEFAULT = 0.0;

export function getBridgeMetrics(el) {
  const rad = ((el.rotation || 0) * Math.PI) / 180;
  const ux = Math.cos(rad);
  const uy = Math.sin(rad);
  const vx = -uy;
  const vy = ux;
  const lenScale = el.lengthScale || 1;
  const tier = el.tier || 1;
  const isArched = el.variant === "bamboo";
  const span = isArched ? 4.2 + lenScale * 2.2 : 3 + lenScale * 2;
  const halfSpan = span * 0.5;
  const halfReach = halfSpan + 1.85;
  const halfWidth = isArched ? 1.25 : 1.0;
  const baseDeckY = isArched ? 1.15 : 1.05 + (tier - 1) * 0.28;
  const archH = isArched ? 1.05 + (tier - 1) * 0.25 : 0;
  const endOffset = halfSpan + 1.2;
  return {
    el,
    rad,
    ux,
    uy,
    vx,
    vy,
    span,
    halfSpan,
    halfReach,
    halfWidth,
    baseDeckY,
    archH,
    isArched,
    endA: { x: el.x - ux * endOffset, y: el.y - uy * endOffset },
    endB: { x: el.x + ux * endOffset, y: el.y + uy * endOffset },
  };
}

/**
 * Computes exact walking/driving height & longitudinal pitch slope over any footbridge.
 * Returns terrain height cleanly when not on a bridge.
 */
export function sampleBridgeDeck(gx, gy, terrainElev, bridges, elevAtGridFn, seaLevel = SEA_LEVEL_DEFAULT) {
  const groundY = Math.max(seaLevel + 0.05, terrainElev);
  let best = null;
  for (let i = 0; i < bridges.length; i++) {
    const b = bridges[i];
    const dx = gx - b.el.x;
    const dy = gy - b.el.y;
    const along = dx * b.ux + dy * b.uy;
    const across = dx * b.vx + dy * b.vy;
    const absAlong = Math.abs(along);
    if (Math.abs(across) > b.halfWidth || absAlong > b.halfReach) continue;

    const baseEy = b.baseEy !== undefined ? b.baseEy : Math.max(seaLevel - 0.15, elevAtGridFn(b.el.x, b.el.y));
    const endDeckY = baseEy + b.baseDeckY + 0.14;
    let y = groundY;
    let slope = 0;

    if (absAlong <= b.halfSpan) {
      const s = along / b.span; // -0.5 .. +0.5
      const localY = b.isArched ? b.baseDeckY + 0.14 + b.archH * (1 - 4 * s * s) : b.baseDeckY + 0.14;
      y = baseEy + localY;
      slope = b.isArched ? (-8 * b.archH * s) / b.span : 0;
    } else {
      const rampLen = Math.max(0.25, b.halfReach - b.halfSpan);
      const t = (absAlong - b.halfSpan) / rampLen; // 0 at abutment -> 1 on ground
      y = endDeckY * (1 - t) + groundY * t;
      const sign = along >= 0 ? 1 : -1;
      slope = ((groundY - endDeckY) / rampLen) * sign;
    }

    if (!best || y > best.y) {
      best = { onBridge: true, bridge: b.el, metrics: b, y, slope, ux: b.ux, uy: b.uy };
    }
  }
  return best || { onBridge: false, bridge: null, metrics: null, y: groundY, slope: 0, ux: 1, uy: 0 };
}

function clampCoord(v, max) {
  return v < 0 ? 0 : v >= max ? max - 1 : v;
}

function findNearestPassable(costGrid, W, H, gx, gy, maxR = 4, compGrid = null, targetComp = 0) {
  const cx = clampCoord(Math.round(gx), W);
  const cy = clampCoord(Math.round(gy), H);
  const cIdx = cy * W + cx;
  if (costGrid[cIdx] > 0 && (!compGrid || targetComp === 0 || compGrid[cIdx] === targetComp)) {
    return { x: cx, y: cy, idx: cIdx };
  }
  let best = null;
  let bestD = Infinity;
  for (let r = 1; r <= maxR; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || x >= W || y < 0 || y >= H) continue;
        const i = y * W + x;
        if (costGrid[i] === 0) continue;
        if (compGrid && targetComp > 0 && compGrid[i] !== targetComp) continue;
        const d = dx * dx + dy * dy;
        if (d < bestD) {
          bestD = d;
          best = { x, y, idx: i };
        }
      }
    }
    if (best) return best;
  }
  return null;
}

export function findNearestCell(costGrid, compGrid, targetCompId, W, H, x, y, maxR = 8) {
  return findNearestPassable(costGrid, W, H, x, y, maxR, compGrid, targetCompId);
}

// Reusable typed arrays for zero-GC grid builds & component labeling
let _navSize = 0;
let _pedCostBuf = null;
let _roadCostBuf = null;
let _bridgeMaskBuf = null;
let _pedCompBuf = null;
let _roadCompBuf = null;
let _bfsQueueBuf = null;

function ensureNavBuffers(size) {
  if (_navSize === size && _pedCostBuf) return;
  _navSize = size;
  _pedCostBuf = new Uint8Array(size);
  _roadCostBuf = new Uint8Array(size);
  _bridgeMaskBuf = new Uint8Array(size);
  _pedCompBuf = new Int32Array(size);
  _roadCompBuf = new Int32Array(size);
  _bfsQueueBuf = new Int32Array(size);
}

function computeComponents(costGrid, comp, queue, W, H, allowDiag) {
  const size = W * H;
  comp.fill(0);
  const sizes = [0];
  let compId = 0;

  for (let start = 0; start < size; start++) {
    if (costGrid[start] === 0 || comp[start] !== 0) continue;
    compId++;
    let head = 0;
    let tail = 0;
    queue[tail++] = start;
    comp[start] = compId;
    while (head < tail) {
      const idx = queue[head++];
      const x = idx % W;
      const y = (idx / W) | 0;
      const tryPush = (nx, ny) => {
        if (nx < 0 || nx >= W || ny < 0 || ny >= H) return;
        const ni = ny * W + nx;
        if (costGrid[ni] > 0 && comp[ni] === 0) {
          comp[ni] = compId;
          queue[tail++] = ni;
        }
      };
      tryPush(x + 1, y);
      tryPush(x - 1, y);
      tryPush(x, y + 1);
      tryPush(x, y - 1);
      if (allowDiag) {
        if (x + 1 < W && y + 1 < H && costGrid[y * W + (x + 1)] > 0 && costGrid[(y + 1) * W + x] > 0) tryPush(x + 1, y + 1);
        if (x - 1 >= 0 && y + 1 < H && costGrid[y * W + (x - 1)] > 0 && costGrid[(y + 1) * W + x] > 0) tryPush(x - 1, y + 1);
        if (x + 1 < W && y - 1 >= 0 && costGrid[y * W + (x + 1)] > 0 && costGrid[(y - 1) * W + x] > 0) tryPush(x + 1, y - 1);
        if (x - 1 >= 0 && y - 1 >= 0 && costGrid[y * W + (x - 1)] > 0 && costGrid[(y - 1) * W + x] > 0) tryPush(x - 1, y - 1);
      }
    }
    sizes.push(tail);
  }
  return { comp, sizes };
}

function carveLine(costGrid, bridgeMask, elev, W, H, x0, y0, x1, y1, val, seaLevel, markBridge = false) {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(dist * 2));
  let prevX = -1;
  let prevY = -1;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const x = clampCoord(Math.round(x0 + (x1 - x0) * t), W);
    const y = clampCoord(Math.round(y0 + (y1 - y0) * t), H);
    // Stamp cardinal elbow cell when stepping diagonally so 4-connected vehicle A* stays unbroken
    if (prevX >= 0 && x !== prevX && y !== prevY) {
      const ei1 = prevY * W + x;
      const ei2 = y * W + prevX;
      if (markBridge || elev[ei1] > seaLevel + 0.08) {
        costGrid[ei1] = val;
        if (markBridge && bridgeMask) bridgeMask[ei1] = 1;
      } else if (elev[ei2] > seaLevel + 0.08) {
        costGrid[ei2] = val;
      }
    }
    const i = y * W + x;
    if (markBridge || elev[i] > seaLevel + 0.08) {
      costGrid[i] = val;
      if (markBridge && bridgeMask) bridgeMask[i] = 1;
    }
    prevX = x;
    prevY = y;
  }
}

export function buildNavGrids(sim, houses, elements, W, H, seaLevel = SEA_LEVEL_DEFAULT) {
  const size = W * H;
  ensureNavBuffers(size);
  const pedCost = _pedCostBuf;
  const roadCost = _roadCostBuf;
  const bridgeMask = _bridgeMaskBuf;
  pedCost.fill(0);
  roadCost.fill(0);
  bridgeMask.fill(0);
  const elev = sim?.elev;
  const water = sim?.water;
  const pave = sim?.pave;

  if (!elev) {
    _pedCompBuf.fill(0);
    _roadCompBuf.fill(0);
    return {
      pedCost,
      roadCost,
      bridgeMask,
      pedComp: _pedCompBuf,
      roadComp: _roadCompBuf,
      pedCompSizes: [0],
      roadCompSizes: [0],
      mainRoadCompId: 0,
      bridges: [],
      roadCells: [],
      elevAtGrid: () => 0,
    };
  }

  const elevAtGrid = (gx, gy) => {
    const x = clampCoord(Math.floor(gx), W);
    const y = clampCoord(Math.floor(gy), H);
    return elev[y * W + x];
  };

  // 1. Base pedestrian & road walkability from terrain + paving
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      const e = elev[i];
      const w = water ? water[i] : 0;
      const pv = pave ? pave[i] : 0;
      if (e > seaLevel + 0.18) {
        let c = pv === 1 || pv === 3 ? 1 : 6;
        if (w > 0.08) c = Math.min(20, c + 10);
        pedCost[i] = c;
      }
      if ((pv === 1 || pv === 3) && e > seaLevel + 0.25 && w < 0.18) {
        roadCost[i] = 1;
      }
    }
  }

  // 2. Soft/hard footprint carving for houses (tight core so roads beside doors stay drivable!)
  const liveHouses = houses || [];
  for (let hIdx = 0; hIdx < liveHouses.length; hIdx++) {
    const h = liveHouses[hIdx];
    const cx = Math.round(h.x);
    const cy = Math.round(h.y);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x <= 0 || x >= W - 1 || y <= 0 || y >= H - 1) continue;
        const d = Math.hypot(x - h.x, y - h.y);
        const i = y * W + x;
        if (d < 1.25 && pedCost[i] > 0) {
          pedCost[i] = 24;
        }
        if (d < 1.35) {
          roadCost[i] = 0;
        }
      }
    }
  }

  // 3. Elements: blockers, boardwalk/pier decks, and footbridges
  const liveElems = elements || [];
  const bridges = [];
  for (let eIdx = 0; eIdx < liveElems.length; eIdx++) {
    const el = liveElems[eIdx];
    if (el.kind === "footbridge") {
      const m = getBridgeMetrics(el);
      m.baseEy = Math.max(seaLevel - 0.15, elevAtGrid(el.x, el.y));
      bridges.push(m);
      continue;
    }
    if (el.kind === "boardwalk_pier" || el.kind === "rescue_dock") {
      const rad = ((el.rotation || 0) * Math.PI) / 180;
      const ux = Math.cos(rad);
      const uy = Math.sin(rad);
      const vx = -uy;
      const vy = ux;
      const halfLen = 2.0 + (el.lengthScale || 1) * 1.1;
      for (let along = -halfLen; along <= halfLen; along += 0.5) {
        for (let across = -0.9; across <= 0.9; across += 0.5) {
          const x = clampCoord(Math.round(el.x + ux * along + vx * across), W);
          const y = clampCoord(Math.round(el.y + uy * along + vy * across), H);
          const i = y * W + x;
          if (pedCost[i] === 0 || pedCost[i] > 2) pedCost[i] = 2;
        }
      }
      continue;
    }
    if (
      el.kind === "seawall" ||
      (el.kind === "floodgate" && !el.gateOpen) ||
      el.kind === "spillway"
    ) {
      const lenScale = Math.max(1, Math.min(3, el.lengthScale || 1));
      const totalCells = 1 + lenScale * 2;
      const halfSpan = (totalCells - 1) * 0.5;
      const rad = ((el.rotation || 0) * Math.PI) / 180;
      const cosR = Math.cos(rad);
      const sinR = Math.sin(rad);
      for (let t = -halfSpan; t <= halfSpan + 0.001; t += 0.45) {
        for (let o = -0.5; o <= 0.5; o += 0.5) {
          const x = Math.round(el.x + cosR * t - sinR * o);
          const y = Math.round(el.y + sinR * t + cosR * o);
          if (x <= 0 || x >= W - 1 || y <= 0 || y >= H - 1) continue;
          const i = y * W + x;
          if (pedCost[i] > 0) pedCost[i] = 24;
          roadCost[i] = 0;
        }
      }
      continue;
    }
    if (
      el.kind === "pumpstation" ||
      el.kind === "retention_pond" ||
      el.kind === "court" ||
      el.kind === "shed"
    ) {
      const isRoadOnlyBlock = el.kind === "court" || el.kind === "shed";
      const r = el.kind === "retention_pond" ? 2.0 : el.kind === "court" ? 1.8 : 1.15;
      const ri = Math.ceil(r);
      const cx = Math.round(el.x);
      const cy = Math.round(el.y);
      for (let dy = -ri; dy <= ri; dy++) {
        for (let dx = -ri; dx <= ri; dx++) {
          const x = cx + dx;
          const y = cy + dy;
          if (x <= 0 || x >= W - 1 || y <= 0 || y >= H - 1) continue;
          if (Math.hypot(x - el.x, y - el.y) > r) continue;
          const i = y * W + x;
          if (!isRoadOnlyBlock && pedCost[i] > 0) pedCost[i] = 24;
          roadCost[i] = 0;
        }
      }
    }
  }

  // Snapshot pure paved road cells BEFORE stamping bridges so bridge connectors snap to real roads
  const findNearestPavedRoad = (tx, ty, maxR = 5) => {
    const cx = clampCoord(Math.round(tx), W);
    const cy = clampCoord(Math.round(ty), H);
    let best = null;
    let bestD = Infinity;
    for (let dy = -maxR; dy <= maxR; dy++) {
      for (let dx = -maxR; dx <= maxR; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x <= 0 || x >= W - 1 || y <= 0 || y >= H - 1) continue;
        const i = y * W + x;
        if (roadCost[i] === 0 || bridgeMask[i] === 1) continue;
        const d = dx * dx + dy * dy;
        if (d < bestD) {
          bestD = d;
          best = { x, y };
        }
      }
    }
    return best;
  };

  // 4. Stamp every footbridge onto both pedestrian & road networks and connect bridge landings to roads
  for (let bIdx = 0; bIdx < bridges.length; bIdx++) {
    const b = bridges[bIdx];
    const el = b.el;
    const pedHalfW = Math.max(0.85, b.halfWidth - 0.15);

    for (let along = -b.halfReach; along <= b.halfReach; along += 0.5) {
      for (let across = -pedHalfW; across <= pedHalfW; across += 0.5) {
        const x = clampCoord(Math.round(el.x + b.ux * along + b.vx * across), W);
        const y = clampCoord(Math.round(el.y + b.uy * along + b.vy * across), H);
        const i = y * W + x;
        pedCost[i] = 1;
        bridgeMask[i] = 1;
      }
      // Single clean drivable centerline across the bridge span
      for (let across = -0.65; across <= 0.65; across += 0.65) {
        const rx = clampCoord(Math.round(el.x + b.ux * along + b.vx * across), W);
        const ry = clampCoord(Math.round(el.y + b.uy * along + b.vy * across), H);
        const ri = ry * W + rx;
        roadCost[ri] = 1;
        bridgeMask[ri] = 1;
      }
    }

    // 2-cell landing aprons + road connectors on both banks
    for (const end of [b.endA, b.endB]) {
      const ex = clampCoord(Math.round(end.x), W);
      const ey = clampCoord(Math.round(end.y), H);
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const px = ex + dx;
          const py = ey + dy;
          if (px <= 0 || px >= W - 1 || py <= 0 || py >= H - 1) continue;
          const pi = py * W + px;
          if (elev[pi] > seaLevel + 0.1) {
            pedCost[pi] = 1;
          }
        }
      }
      const nearRoad = findNearestPavedRoad(end.x, end.y, 6);
      if (nearRoad) {
        carveLine(roadCost, bridgeMask, elev, W, H, end.x, end.y, nearRoad.x, nearRoad.y, 1, seaLevel, false);
        const ei = ey * W + ex;
        if (elev[ei] > seaLevel + 0.08 || bridgeMask[ei] === 1) {
          roadCost[ei] = 1;
        }
      }
    }
  }

  const pedRes = computeComponents(pedCost, _pedCompBuf, _bfsQueueBuf, W, H, true);
  const roadRes = computeComponents(roadCost, _roadCompBuf, _bfsQueueBuf, W, H, false);

  let mainRoadCompId = 0;
  let mainSize = 0;
  for (let cid = 1; cid < roadRes.sizes.length; cid++) {
    if (roadRes.sizes[cid] > mainSize) {
      mainSize = roadRes.sizes[cid];
      mainRoadCompId = cid;
    }
  }

  const roadCells = [];
  for (let y = 2; y < H - 2; y++) {
    for (let x = 2; x < W - 2; x++) {
      const i = y * W + x;
      if (roadCost[i] > 0 && roadRes.comp[i] === mainRoadCompId) {
        roadCells.push({ x, y, onBridge: bridgeMask[i] === 1 });
      }
    }
  }

  return {
    pedCost,
    roadCost,
    bridgeMask,
    pedComp: pedRes.comp,
    roadComp: roadRes.comp,
    pedCompSizes: pedRes.sizes,
    roadCompSizes: roadRes.sizes,
    mainRoadCompId,
    bridges,
    roadCells,
    elevAtGrid,
  };
}

// Reusable typed arrays for zero-GC A* (allocated per grid size)
let _wsSize = 0;
let _gScore = null;
let _cameFrom = null;
let _seen = null;
let _closed = null;
let _stamp = 1;
let _heapIdx = null;
let _heapF = null;

function ensureWorkspace(size) {
  if (_wsSize === size && _gScore) return;
  _wsSize = size;
  _gScore = new Float32Array(size);
  _cameFrom = new Int32Array(size);
  _seen = new Uint32Array(size);
  _closed = new Uint32Array(size);
  _heapIdx = new Int32Array(size * 2);
  _heapF = new Float32Array(size * 2);
  _stamp = 1;
}

function simplifyPath(rawPts) {
  if (rawPts.length <= 2) return rawPts;
  const out = [rawPts[0]];
  for (let i = 1; i < rawPts.length - 1; i++) {
    const prev = rawPts[i - 1];
    const cur = rawPts[i];
    const next = rawPts[i + 1];
    // Preserve every bridge transition & bridge interior waypoint so curves match the arch
    if (cur.onBridge || prev.onBridge !== cur.onBridge || next.onBridge !== cur.onBridge) {
      out.push(cur);
      continue;
    }
    const dx1 = cur.x - prev.x;
    const dy1 = cur.y - prev.y;
    const dx2 = next.x - cur.x;
    const dy2 = next.y - cur.y;
    if (dx1 * dy2 - dy1 * dx2 !== 0) {
      out.push(cur);
    }
  }
  out.push(rawPts[rawPts.length - 1]);
  return out;
}

export function findGridPath(costGrid, bridgeMask, W, H, sx, sy, gx, gy, options = {}) {
  const { allowDiag = false, maxExpansions = 2600, snapRadius = 4, simplify = true } = options;
  const size = W * H;
  ensureWorkspace(size);

  const start = findNearestPassable(costGrid, W, H, sx, sy, snapRadius);
  const goal = findNearestPassable(costGrid, W, H, gx, gy, snapRadius);
  if (!start || !goal) return null;
  if (start.idx === goal.idx) {
    return {
      path: [{ x: start.x, y: start.y, onBridge: bridgeMask[start.idx] === 1 }],
      crossesBridge: bridgeMask[start.idx] === 1,
    };
  }

  _stamp = (_stamp + 1) >>> 0;
  if (_stamp === 0) {
    _seen.fill(0);
    _closed.fill(0);
    _stamp = 1;
  }
  const stamp = _stamp;

  let heapSize = 0;
  const heapPush = (idx, f) => {
    let i = heapSize++;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (_heapF[p] <= f) break;
      _heapIdx[i] = _heapIdx[p];
      _heapF[i] = _heapF[p];
      i = p;
    }
    _heapIdx[i] = idx;
    _heapF[i] = f;
  };
  const heapPop = () => {
    const top = _heapIdx[0];
    heapSize--;
    if (heapSize > 0) {
      const lastIdx = _heapIdx[heapSize];
      const lastF = _heapF[heapSize];
      let i = 0;
      while (true) {
        const l = i * 2 + 1;
        const r = l + 1;
        if (l >= heapSize) break;
        const c = r < heapSize && _heapF[r] < _heapF[l] ? r : l;
        if (lastF <= _heapF[c]) break;
        _heapIdx[i] = _heapIdx[c];
        _heapF[i] = _heapF[c];
        i = c;
      }
      _heapIdx[i] = lastIdx;
      _heapF[i] = lastF;
    }
    return top;
  };

  const heuristic = (x, y) => {
    const dx = Math.abs(goal.x - x);
    const dy = Math.abs(goal.y - y);
    return allowDiag ? Math.max(dx, dy) + 0.4142 * Math.min(dx, dy) : dx + dy;
  };

  _seen[start.idx] = stamp;
  _gScore[start.idx] = 0;
  _cameFrom[start.idx] = -1;
  heapPush(start.idx, heuristic(start.x, start.y));

  const dirs4 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1]];
  const dirs8 = [...dirs4, [1, 1, 1.4142], [-1, 1, 1.4142], [1, -1, 1.4142], [-1, -1, 1.4142]];
  const dirs = allowDiag ? dirs8 : dirs4;

  let expanded = 0;
  let found = false;
  while (heapSize > 0 && expanded < maxExpansions) {
    const cur = heapPop();
    if (_closed[cur] === stamp) continue;
    if (cur === goal.idx) {
      found = true;
      break;
    }
    _closed[cur] = stamp;
    expanded++;

    const cx = cur % W;
    const cy = (cur / W) | 0;
    const curG = _gScore[cur];

    for (let d = 0; d < dirs.length; d++) {
      const dx = dirs[d][0];
      const dy = dirs[d][1];
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      const ni = ny * W + nx;
      if (_closed[ni] === stamp) continue;
      const stepCost = costGrid[ni];
      if (stepCost === 0) continue;
      if (allowDiag && dx !== 0 && dy !== 0) {
        if (costGrid[cy * W + nx] === 0 || costGrid[ny * W + cx] === 0) continue;
      }
      const ng = curG + stepCost * dirs[d][2];
      if (_seen[ni] !== stamp || ng < _gScore[ni]) {
        _seen[ni] = stamp;
        _gScore[ni] = ng;
        _cameFrom[ni] = cur;
        heapPush(ni, ng + heuristic(nx, ny));
      }
    }
  }

  if (!found) return null;

  const rev = [];
  let crossesBridge = false;
  let cur = goal.idx;
  while (cur !== -1) {
    const x = cur % W;
    const y = (cur / W) | 0;
    const onBridge = bridgeMask[cur] === 1;
    if (onBridge) crossesBridge = true;
    rev.push({ x, y, onBridge });
    cur = _cameFrom[cur];
  }
  rev.reverse();
  const path = simplify ? simplifyPath(rev) : rev;
  return { path, crossesBridge };
}
