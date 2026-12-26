/* ─────────────────────────────────────────────────────────────
   HABAGAT 3D — Procedural Tactile Texture Library (Option C)
   Generates crisp, cached tileable <canvas> albedo & bump maps
   for Townscaper-inspired architectural plaster, barrel roof tiles,
   corrugated GI ribs, layered thatch, sawali weave, coastal stone
   quays, timber planks, and sky-tinted reflective window glass.
   ───────────────────────────────────────────────────────────── */

import * as THREE from "three";

let cachedLib = null;

function hash2D(x, y, seed = 1) {
  let n = Math.imul(x * 374761393 + y * 668265263 + seed * 1442695041, 1274126177);
  n = (n ^ (n >>> 13)) >>> 0;
  return (Math.imul(n, 1274126177) >>> 0) / 4294967295;
}

function makeCanvas(size = 256) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  return c;
}

function toTex(canvas, isColor = true, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildPlaster() {
  const size = 256;
  const c = makeCanvas(size);
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    // Soft bottom ambient grounding shade so walls seat crisply on stone plinths
    const ao = v > 0.8 ? 1 - ((v - 0.8) / 0.2) * 0.095 : 1.0;
    for (let x = 0; x < size; x++) {
      const fine = (hash2D(x, y, 7) - 0.5) * 0.045;
      const mid = (hash2D(x >> 2, y >> 2, 19) - 0.5) * 0.032;
      const val = Math.max(0.8, Math.min(1.0, (0.98 + fine + mid) * ao));
      const i = (y * size + x) * 4;
      d[i] = Math.round(val * 255);
      d[i + 1] = Math.round(Math.max(0, val - 0.006) * 255);
      d[i + 2] = Math.round(Math.max(0, val - 0.015) * 255);
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { map: toTex(c, true, 1, 1) };
}

function buildTileRoof() {
  const size = 256;
  const c = makeCanvas(size);
  const bc = makeCanvas(size);
  const ctx = c.getContext("2d");
  const bctx = bc.getContext("2d");
  const rows = 8;
  const cols = 10;
  const rh = size / rows;
  const cw = size / cols;

  ctx.fillStyle = "#DDD6CE";
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = "#666666";
  bctx.fillRect(0, 0, size, size);

  for (let r = 0; r < rows; r++) {
    const y0 = r * rh;
    const offset = r % 2 === 0 ? 0 : cw * 0.5;
    for (let k = -1; k <= cols; k++) {
      const x0 = k * cw + offset;
      const tone = 0.90 + (hash2D(k + 5, r + 3, 41) - 0.5) * 0.16;
      const grad = ctx.createLinearGradient(x0, y0, x0 + cw, y0);
      const l = Math.round(Math.min(255, tone * 176));
      const h = Math.round(Math.min(255, tone * 255));
      const s = Math.round(Math.min(255, tone * 162));
      grad.addColorStop(0, `rgb(${l},${l},${l})`);
      grad.addColorStop(0.42, `rgb(${h},${h},${h})`);
      grad.addColorStop(0.86, `rgb(${s},${s},${s})`);
      grad.addColorStop(1, "rgb(118,112,106)");
      ctx.fillStyle = grad;
      ctx.fillRect(x0, y0, cw, rh - 2);

      // Crisper scalloped course overlap shadow along bottom edge of each tile row
      ctx.fillStyle = "rgba(48,34,26,0.34)";
      ctx.fillRect(x0, y0 + rh - 4, cw, 4);

      // Deeper matching bump gradient
      const bg = bctx.createLinearGradient(x0, y0, x0 + cw, y0);
      bg.addColorStop(0, "#242424");
      bg.addColorStop(0.44, "#FFFFFF");
      bg.addColorStop(0.9, "#2A2A2A");
      bg.addColorStop(1, "#0A0A0A");
      bctx.fillStyle = bg;
      bctx.fillRect(x0, y0, cw, rh - 2);
      bctx.fillStyle = "#080808";
      bctx.fillRect(x0, y0 + rh - 4, cw, 4);
    }
  }
  return {
    map: toTex(c, true, 2.0, 1.8),
    bumpMap: toTex(bc, false, 2.0, 1.8),
  };
}

function buildCorrugated() {
  const size = 256;
  const c = makeCanvas(size);
  const bc = makeCanvas(size);
  const ctx = c.getContext("2d");
  const bctx = bc.getContext("2d");
  const img = ctx.createImageData(size, size);
  const bimg = bctx.createImageData(size, size);
  const ribs = 18;
  for (let y = 0; y < size; y++) {
    const seam = y % 128 < 3 ? 0.87 : 1.0;
    for (let x = 0; x < size; x++) {
      const wave = Math.sin((x / size) * Math.PI * 2 * ribs);
      const streak = (hash2D(x >> 1, 1, 73) - 0.5) * 0.03;
      const val = Math.max(0.75, Math.min(1.0, (0.93 + wave * 0.08 + streak) * seam));
      const bval = Math.round((wave * 0.45 + 0.5) * seam * 255);
      const i = (y * size + x) * 4;
      img.data[i] = Math.round(val * 255);
      img.data[i + 1] = Math.round(val * 255);
      img.data[i + 2] = Math.round(val * 255);
      img.data[i + 3] = 255;
      bimg.data[i] = bval;
      bimg.data[i + 1] = bval;
      bimg.data[i + 2] = bval;
      bimg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bctx.putImageData(bimg, 0, 0);
  return {
    map: toTex(c, true, 1.2, 1.2),
    bumpMap: toTex(bc, false, 1.2, 1.2),
  };
}

function buildThatch() {
  const size = 256;
  const c = makeCanvas(size);
  const bc = makeCanvas(size);
  const ctx = c.getContext("2d");
  const bctx = bc.getContext("2d");
  const rows = 8;
  const rh = size / rows;

  ctx.fillStyle = "#EAE2CF";
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = "#707070";
  bctx.fillRect(0, 0, size, size);

  for (let r = 0; r < rows; r++) {
    const y0 = r * rh;
    for (let x = 0; x < size; x += 2) {
      const n = hash2D(x, r, 101);
      const shade = Math.round((0.83 + n * 0.17) * 255);
      ctx.fillStyle = `rgb(${shade},${Math.round(shade * 0.96)},${Math.round(shade * 0.88)})`;
      ctx.fillRect(x, y0, 2, rh - 2);
      const b = Math.round(120 + n * 125);
      bctx.fillStyle = `rgb(${b},${b},${b})`;
      bctx.fillRect(x, y0, 2, rh - 2);
    }
    ctx.fillStyle = "rgba(85,62,32,0.22)";
    ctx.fillRect(0, y0 + rh - 3, size, 3);
    bctx.fillStyle = "#222222";
    bctx.fillRect(0, y0 + rh - 3, size, 3);
  }
  return {
    map: toTex(c, true, 1.4, 1.2),
    bumpMap: toTex(bc, false, 1.4, 1.2),
  };
}

function buildSawali() {
  const size = 256;
  const c = makeCanvas(size);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#EDE6D8";
  ctx.fillRect(0, 0, size, size);
  const step = 16;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const odd = ((x / step + y / step) & 1) === 0;
      const tone = 0.89 + (hash2D(x, y, 211) - 0.5) * 0.1;
      const v = Math.round(tone * 255);
      ctx.fillStyle = `rgb(${v},${Math.round(v * 0.96)},${Math.round(v * 0.89)})`;
      if (odd) {
        ctx.fillRect(x + 1, y, step - 2, step);
        ctx.fillStyle = "rgba(95,72,44,0.12)";
        ctx.fillRect(x, y, 2, step);
      } else {
        ctx.fillRect(x, y + 1, step, step - 2);
        ctx.fillStyle = "rgba(95,72,44,0.12)";
        ctx.fillRect(x, y, step, 2);
      }
    }
  }
  return { map: toTex(c, true, 1.5, 1.2) };
}

function buildStoneQuay() {
  const size = 256;
  const c = makeCanvas(size);
  const bc = makeCanvas(size);
  const ctx = c.getContext("2d");
  const bctx = bc.getContext("2d");
  const rows = 8;
  const rh = size / rows;

  ctx.fillStyle = "rgba(82,76,68,0.85)";
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = "#1E1E1E";
  bctx.fillRect(0, 0, size, size);

  for (let r = 0; r < rows; r++) {
    const y0 = r * rh;
    let x = r % 2 === 0 ? 0 : -22;
    let k = 0;
    while (x < size) {
      const w = 36 + Math.floor(hash2D(k, r, 307) * 28);
      // Warm limestone variation (#D8D2C6–#EFEAE0) with crisp recessed mortar joints
      const mix = hash2D(k + 11, r, 313);
      const rr = Math.round(216 + mix * (239 - 216));
      const gg = Math.round(210 + mix * (234 - 210));
      const bb = Math.round(198 + mix * (224 - 198));
      ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      ctx.fillRect(x + 2, y0 + 2, w - 4, rh - 4);
      ctx.strokeStyle = "rgba(82,76,68,0.34)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y0 + 1, w - 2, rh - 2);
      const bv = Math.round(165 + hash2D(k, r + 9, 317) * 78);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x + 2, y0 + 2, w - 4, rh - 4);
      x += w;
      k++;
    }
  }
  return {
    map: toTex(c, true, 1.8, 1.2),
    bumpMap: toTex(bc, false, 1.8, 1.2),
  };
}

function buildTimberPlanks() {
  const size = 256;
  const c = makeCanvas(size);
  const bc = makeCanvas(size);
  const ctx = c.getContext("2d");
  const bctx = bc.getContext("2d");
  const planks = 8;
  const ph = size / planks;

  ctx.fillStyle = "#8C6842";
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = "#222222";
  bctx.fillRect(0, 0, size, size);

  for (let p = 0; p < planks; p++) {
    const y0 = p * ph;
    const tone = 0.88 + (hash2D(3, p, 409) - 0.5) * 0.18;
    const rr = Math.round(Math.min(255, tone * 250));
    const gg = Math.round(Math.min(255, tone * 226));
    const bb = Math.round(Math.min(255, tone * 192));
    ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
    ctx.fillRect(0, y0 + 1.5, size, ph - 3);
    // Warm golden-oak grain streaks & subtle plank seam shade
    ctx.fillStyle = "rgba(86,52,22,0.16)";
    for (let g = 0; g < 4; g++) {
      const gy = y0 + 5 + g * (ph / 4.5);
      ctx.fillRect(0, gy, size, 1.8);
    }
    ctx.fillStyle = "rgba(62,38,18,0.28)";
    ctx.fillRect(0, y0 + ph - 2, size, 2);
    const bv = Math.round(170 + hash2D(9, p, 419) * 65);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(0, y0 + 1.5, size, ph - 3);
  }
  return {
    map: toTex(c, true, 1.4, 1.2),
    bumpMap: toTex(bc, false, 1.4, 1.2),
  };
}

function buildWindowGlass() {
  const size = 128;
  const c = makeCanvas(size);
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, "#4F7D96");
  g.addColorStop(0.55, "#2B4A60");
  g.addColorStop(1, "#1D3244");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Subtle diagonal sky specular reflection band
  ctx.fillStyle = "rgba(218,242,252,0.22)";
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(44, 0);
  ctx.lineTo(0, 74);
  ctx.lineTo(0, 38);
  ctx.closePath();
  ctx.fill();

  // Crisp muntin cross-bars
  ctx.fillStyle = "rgba(244,238,224,0.88)";
  ctx.fillRect(size / 2 - 4, 0, 8, size);
  ctx.fillRect(0, size / 2 - 4, size, 8);
  return { map: toTex(c, true, 1, 1) };
}

export function getTextureLibrary() {
  if (cachedLib) return cachedLib;
  if (typeof document === "undefined") return null;
  const plaster = buildPlaster();
  const tile = buildTileRoof();
  const corrugated = buildCorrugated();
  const thatch = buildThatch();
  const sawali = buildSawali();
  const stone = buildStoneQuay();
  const timber = buildTimberPlanks();
  const windowGlass = buildWindowGlass();
  cachedLib = {
    plasterMap: plaster.map,
    tileRoofMap: tile.map,
    tileRoofBump: tile.bumpMap,
    corrugatedMap: corrugated.map,
    corrugatedBump: corrugated.bumpMap,
    thatchMap: thatch.map,
    thatchBump: thatch.bumpMap,
    sawaliMap: sawali.map,
    stoneQuayMap: stone.map,
    stoneQuayBump: stone.bumpMap,
    timberPlankMap: timber.map,
    timberPlankBump: timber.bumpMap,
    windowGlassMap: windowGlass.map,
  };
  return cachedLib;
}
