/* ─────────────────────────────────────────────────────────────
   HABAGAT 3D — Procedural Parametric 3D Asset Factory
   Builds low-poly Filipino barangay architecture, flood-defense
   infrastructure, civic props, and animated residents at world
   scale (1 cell ≈ 4 m; 1-storey house ≈ 2.2–2.6u wide).
   ───────────────────────────────────────────────────────────── */

import * as THREE from "three";

export function createSwatchMaterialGetter(cache, defaults = {}) {
  return (hex, opts = {}) => {
    const rough = opts.roughness ?? defaults.roughness ?? 0.78;
    const metal = opts.metalness ?? defaults.metalness ?? 0.04;
    const key = `${hex}|r${rough}|m${metal}|ds${opts.doubleSide ? 1 : 0}`;
    if (!cache.has(key)) {
      cache.set(
        key,
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(hex),
          roughness: rough,
          metalness: metal,
          side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
        })
      );
    }
    return cache.get(key);
  };
}

function addBox(group, w, h, d, mat, x = 0, y = 0, z = 0, cast = true, receive = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  group.add(mesh);
  return mesh;
}

function addCyl(group, rt, rb, h, seg, mat, x = 0, y = 0, z = 0, cast = true) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  group.add(mesh);
  return mesh;
}

function buildRoof(group, roofStyle, W, D, roofBaseY, roofMat, trimMat, wallMat, mats, floors = 1) {
  const overhang = 0.24;
  const RW = W + overhang * 2;
  const RD = D + overhang * 2;

  if (roofStyle === "terrace") {
    // Cozy rooftop garden deck with parapet, timber pergola, string lights & planters
    addBox(group, RW * 0.98, 0.16, RD * 0.98, mats.concreteMat, 0, roofBaseY + 0.08, 0);
    const pt = 0.11;
    const ph = 0.34;
    addBox(group, RW * 0.98, ph, pt, trimMat, 0, roofBaseY + 0.16 + ph / 2, RD * 0.49 - pt / 2);
    addBox(group, RW * 0.98, ph, pt, trimMat, 0, roofBaseY + 0.16 + ph / 2, -RD * 0.49 + pt / 2);
    addBox(group, pt, ph, RD * 0.98, trimMat, RW * 0.49 - pt / 2, roofBaseY + 0.16 + ph / 2, 0);
    addBox(group, pt, ph, RD * 0.98, trimMat, -RW * 0.49 + pt / 2, roofBaseY + 0.16 + ph / 2, 0);
    // Warm timber pergola canopy
    const pW = RW * 0.68;
    const pD = RD * 0.64;
    const pH = 0.92;
    const baseDeck = roofBaseY + 0.16;
    for (const px of [-pW / 2, pW / 2]) {
      for (const pz of [-pD / 2, pD / 2]) {
        addBox(group, 0.09, pH, 0.09, mats.bambooMat, px, baseDeck + pH / 2, pz);
      }
    }
    for (let s = -2; s <= 2; s++) {
      addBox(group, pW + 0.18, 0.06, 0.08, mats.bambooMat, 0, baseDeck + pH + 0.03, (s / 2) * (pD * 0.44), false);
    }
    // Cozy overhead festoon bulbs
    for (const lx of [-pW * 0.3, 0, pW * 0.3]) {
      addBox(group, 0.13, 0.11, 0.13, mats.lampGlowMat, lx, baseDeck + pH - 0.08, 0, false, false);
    }
    // Twin rooftop herb & marigold planter beds
    for (const sgn of [-1, 1]) {
      addBox(group, 0.46, 0.24, RD * 0.56, mats.woodMat, sgn * (RW * 0.34), baseDeck + 0.12, 0, false, true);
      for (let b = -1; b <= 1; b++) {
        const bush = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.18 + (b === 0 ? 0.05 : 0), 0),
          b === 0 ? mats.leafLightMat : mats.leafMidMat
        );
        bush.position.set(sgn * (RW * 0.34), baseDeck + 0.34, b * 0.32);
        group.add(bush);
      }
    }
    return roofBaseY + pH + 0.22;
  }

  if (roofStyle === "flat") {
    addBox(group, RW * 0.98, 0.16, RD * 0.98, mats.concreteMat, 0, roofBaseY + 0.08, 0);
    // Parapet walls give flat Filipino concrete homes and apartments a real silhouette.
    const pt = 0.12;
    const ph = 0.28;
    addBox(group, RW * 0.98, ph, pt, trimMat, 0, roofBaseY + 0.16 + ph / 2, RD * 0.49 - pt / 2);
    addBox(group, RW * 0.98, ph, pt, trimMat, 0, roofBaseY + 0.16 + ph / 2, -RD * 0.49 + pt / 2);
    addBox(group, pt, ph, RD * 0.98, trimMat, RW * 0.49 - pt / 2, roofBaseY + 0.16 + ph / 2, 0);
    addBox(group, pt, ph, RD * 0.98, trimMat, -RW * 0.49 + pt / 2, roofBaseY + 0.16 + ph / 2, 0);
    // Decorative cap coping
    addBox(group, RW, 0.06, RD, roofMat, 0, roofBaseY + 0.14, 0, false, true);
    return roofBaseY + 0.44;
  }

  if (roofStyle === "shed") {
    addBox(group, RW, 0.12, RD, roofMat, 0, roofBaseY + 0.28, 0);
    const slab = group.children[group.children.length - 1];
    slab.rotation.x = 0.18;
    addBox(group, W * 0.99, 0.28, 0.14, wallMat, 0, roofBaseY + 0.22, -D / 2 + 0.07);
    addBox(group, RW + 0.04, 0.08, 0.12, trimMat, 0, roofBaseY + 0.08, RD / 2 - 0.04);
    return roofBaseY + 0.65;
  }

  if (roofStyle === "dutch") {
    // Classic Filipino Dutch Gable: flared lower hip skirt + raised ventilated upper gable
    const skirtH = 0.56;
    const fGeo = new THREE.CylinderGeometry(Math.hypot(RW * 0.62, RD * 0.55) * 0.52, Math.hypot(RW, RD) * 0.52, skirtH, 4);
    fGeo.rotateY(Math.PI / 4);
    const sx = RW / Math.max(RW, RD);
    const sz = RD / Math.max(RW, RD);
    fGeo.scale(sx > 0.99 ? 1 : sx / Math.max(sx, sz), 1, sz > 0.99 ? 1 : sz / Math.max(sx, sz));
    const skirt = new THREE.Mesh(fGeo, roofMat);
    skirt.position.y = roofBaseY + skirtH / 2 + 0.02;
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    group.add(skirt);
    addBox(group, RW, 0.09, RD, roofMat, 0, roofBaseY + 0.03, 0);

    const gW = W * 0.68;
    const gD = D * 0.58;
    const peakH = 0.72;
    const gBaseY = roofBaseY + skirtH - 0.04;
    const tri = new THREE.Shape();
    tri.moveTo(-gD / 2, 0);
    tri.lineTo(gD / 2, 0);
    tri.lineTo(0, peakH);
    tri.closePath();
    const gGeo = new THREE.ExtrudeGeometry(tri, { depth: gW, bevelEnabled: false });
    gGeo.rotateY(Math.PI / 2);
    gGeo.translate(-gW / 2, gBaseY, 0);
    const gableWall = new THREE.Mesh(gGeo, wallMat);
    gableWall.castShadow = true;
    group.add(gableWall);

    const slopeLen = Math.hypot(gD / 2 + 0.14, peakH);
    const ang = Math.atan2(peakH, gD / 2 + 0.14);
    addBox(group, gW + 0.24, 0.1, slopeLen + 0.06, roofMat, 0, gBaseY + peakH / 2, gD / 4 + 0.03).rotation.x = ang;
    addBox(group, gW + 0.24, 0.1, slopeLen + 0.06, roofMat, 0, gBaseY + peakH / 2, -gD / 4 - 0.03).rotation.x = -ang;
    addBox(group, gW + 0.3, 0.1, 0.12, trimMat, 0, gBaseY + peakH + 0.02, 0);
    // Tiny ventilated louver accent on gable ends
    for (const side of [-1, 1]) {
      addBox(group, 0.06, 0.24, 0.28, trimMat, side * (gW / 2 + 0.02), gBaseY + 0.24, 0, false, false);
    }
    return gBaseY + peakH + 0.1;
  }

  if (roofStyle === "gable") {
    const peakH = Math.min(1.35, Math.max(0.75, D * 0.45));
    const slopeLen = Math.hypot(RD / 2, peakH);
    const angle = Math.atan2(peakH, RD / 2);

    addBox(group, RW + 0.08, 0.11, slopeLen + 0.08, roofMat, 0, roofBaseY + peakH / 2, RD / 4);
    group.children[group.children.length - 1].rotation.x = angle;
    addBox(group, RW + 0.08, 0.11, slopeLen + 0.08, roofMat, 0, roofBaseY + peakH / 2, -RD / 4);
    group.children[group.children.length - 1].rotation.x = -angle;

    // Ridge beam
    addBox(group, RW + 0.12, 0.1, 0.12, trimMat, 0, roofBaseY + peakH + 0.02, 0);

    // Triangular gable end walls built from a clean ExtrudeGeometry or ShapeGeometry
    const tri = new THREE.Shape();
    tri.moveTo(-D / 2, 0);
    tri.lineTo(D / 2, 0);
    tri.lineTo(0, peakH);
    tri.closePath();
    const gGeo = new THREE.ExtrudeGeometry(tri, { depth: W, bevelEnabled: false });
    gGeo.rotateY(Math.PI / 2);
    gGeo.translate(-W / 2, roofBaseY, 0);
    const gableWall = new THREE.Mesh(gGeo, wallMat);
    gableWall.castShadow = true;
    gableWall.receiveShadow = true;
    group.add(gableWall);

    if (W >= 2.2 && floors >= 2) {
      addBox(group, 0.68, 0.48, 0.56, wallMat, 0, roofBaseY + peakH * 0.42, RD * 0.24);
      addBox(group, 0.4, 0.3, 0.08, mats.windowLitMat, 0, roofBaseY + peakH * 0.42, RD * 0.24 + 0.28, false, false);
      addBox(group, 0.82, 0.1, 0.68, roofMat, 0, roofBaseY + peakH * 0.42 + 0.27, RD * 0.24);
    }

    return roofBaseY + peakH + 0.08;
  }

  // Default: hipped pyramid roof with wide overhanging fascia (classic tropical roof)
  const peakH = Math.min(1.4, Math.max(0.85, Math.max(W, D) * 0.44));
  const rGeo = new THREE.ConeGeometry(Math.hypot(RW, RD) * 0.52, peakH, 4);
  rGeo.rotateY(Math.PI / 4);
  // Stretch cone footprint to match rectangular buildings cleanly
  const scaleX = RW / Math.max(RW, RD);
  const scaleZ = RD / Math.max(RW, RD);
  rGeo.scale(scaleX > 0.99 ? 1 : scaleX / Math.max(scaleX, scaleZ), 1, scaleZ > 0.99 ? 1 : scaleZ / Math.max(scaleX, scaleZ));
  const roof = new THREE.Mesh(rGeo, roofMat);
  roof.position.y = roofBaseY + peakH / 2 + 0.02;
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);
  addBox(group, RW, 0.1, RD, roofMat, 0, roofBaseY + 0.03, 0);
  addBox(group, RW * 0.25, 0.08, 0.1, trimMat, 0, roofBaseY + peakH + 0.02, 0, false, false);
  if (W >= 2.2 && floors >= 2) {
    addBox(group, 0.68, 0.46, 0.54, wallMat, 0, roofBaseY + peakH * 0.36, RD * 0.22);
    addBox(group, 0.4, 0.28, 0.08, mats.windowLitMat, 0, roofBaseY + peakH * 0.36, RD * 0.22 + 0.26, false, false);
    addBox(group, 0.82, 0.1, 0.66, roofMat, 0, roofBaseY + peakH * 0.36 + 0.26, RD * 0.22);
  }
  return roofBaseY + peakH + 0.08;
}

function addWindowRow(group, y, W, D, countX, winMat, frameMat, frontSkipCenter = false, shutterMat = null) {
  const stepX = (W - 0.6) / Math.max(1, countX);
  const startX = -((countX - 1) * stepX) / 2;
  const addWindowFrontBack = (wx, zSign) => {
    const zBase = zSign * (D / 2 + 0.015);
    addBox(group, 0.46, 0.48, 0.06, frameMat, wx, y, zBase, false, false);
    addBox(group, 0.36, 0.38, 0.07, winMat, wx, y, zSign * (D / 2 + 0.02), false, false);
    // Projecting sill catches warm sunlight & sepia ink crease lines
    addBox(group, 0.56, 0.06, 0.11, frameMat, wx, y - 0.25, zSign * (D / 2 + 0.045), false, false);
    if (shutterMat) {
      addBox(group, 0.11, 0.46, 0.05, shutterMat, wx - 0.29, y, zSign * (D / 2 + 0.028), false, false);
      addBox(group, 0.11, 0.46, 0.05, shutterMat, wx + 0.29, y, zSign * (D / 2 + 0.028), false, false);
    }
  };
  for (let i = 0; i < countX; i++) {
    const wx = countX === 1 ? 0 : startX + i * stepX;
    if (!(frontSkipCenter && Math.abs(wx) < 0.42)) {
      addWindowFrontBack(wx, 1);
    }
    addWindowFrontBack(wx, -1);
  }
  // Side windows
  const sideCount = Math.max(1, Math.min(2, Math.round(D / 1.4)));
  const stepZ = sideCount === 1 ? 0 : D * 0.42;
  for (let s = 0; s < sideCount; s++) {
    const wz = sideCount === 1 ? 0 : (s === 0 ? -stepZ / 2 : stepZ / 2);
    for (const sgn of [-1, 1]) {
      addBox(group, 0.06, 0.48, 0.44, frameMat, sgn * (W / 2 + 0.015), y, wz, false, false);
      addBox(group, 0.07, 0.38, 0.34, winMat, sgn * (W / 2 + 0.02), y, wz, false, false);
      addBox(group, 0.11, 0.06, 0.54, frameMat, sgn * (W / 2 + 0.045), y - 0.25, wz, false, false);
    }
  }
}

export function buildParametricBuilding(h, mats, flattenProp) {
  const g = new THREE.Group();
  const getMat = mats.getSwatch;
  const style = h.style || "house";
  const floors = Math.max(1, Math.min(4, h.floors || 1));
  const stilts = Math.max(0, Math.min(3, h.stilts || 0));
  const ws = Math.max(0.8, Math.min(1.35, h.widthScale || 1));

  const wallMat = getMat(h.wallColor || "#F3E8D6", { roughness: style === "nipa" ? 0.92 : 0.74 });
  const roofMat = getMat(h.roofColor || "#A94432", { roughness: style === "nipa" ? 0.95 : 0.56, metalness: style === "nipa" ? 0.02 : 0.14 });
  const accentMat = getMat(h.accentColor || "#3BA99C", { roughness: 0.65 });
  const winMat = mats.windowLitMat;
  const concrete = mats.concreteMat;
  const bamboo = mats.bambooMat;
  const trim = mats.trimMat;
  const wood = mats.woodMat;

  // Base footprint tuned to world scale (1 cell ≈ 4m)
  let baseW = 2.15;
  let baseD = 2.1;
  let floorH = 1.12;
  if (style === "nipa") { baseW = 1.95; baseD = 1.9; floorH = 1.05; }
  else if (style === "apartment") { baseW = 2.4; baseD = 2.15; floorH = 1.02; }
  else if (style === "store") { baseW = 2.3; baseD = 1.95; floorH = 1.15; }
  else if (style === "hall") { baseW = 3.1; baseD = 2.45; floorH = 1.25; }
  else if (style === "school") { baseW = 3.6; baseD = 2.35; floorH = 1.22; }
  else if (style === "clinic") { baseW = 2.65; baseD = 2.15; floorH = 1.18; }
  else if (style === "chapel") { baseW = 2.25; baseD = 2.85; floorH = 1.38; }
  else if (style === "bahay_bato") { baseW = 2.75; baseD = 2.35; floorH = 1.24; }
  else if (style === "evac_gym") { baseW = 4.1; baseD = 2.95; floorH = 1.48; }
  else if (style === "palengke") { baseW = 3.55; baseD = 2.65; floorH = 1.28; }

  const W = baseW * ws;
  const D = baseD * (0.9 + ws * 0.1);

  // Foundation / Flood Stilt Clearance: matches sim.js `0.08 + stilts * 0.30`
  const stiltH = stilts === 0 ? 0.18 : 0.18 + stilts * 0.34;
  if (stilts === 0) {
    addBox(g, W + 0.28, stiltH, D + 0.28, concrete, 0, stiltH / 2, 0, false, true);
  } else {
    const colMat = style === "nipa" ? bamboo : concrete;
    const colsX = W > 2.8 ? [-W * 0.42, 0, W * 0.42] : [-W * 0.39, W * 0.39];
    const colsZ = [-D * 0.38, D * 0.38];
    for (const sx of colsX) {
      for (const sz of colsZ) {
        if (style === "nipa") {
          addCyl(g, 0.09, 0.12, stiltH, 6, colMat, sx, stiltH / 2, sz);
        } else {
          addBox(g, 0.24, stiltH, 0.24, colMat, sx, stiltH / 2, sz);
        }
      }
    }
    // Cross-bracing under stilted houses so floodwater visibly reads running through
    addBox(g, W * 0.84, 0.07, 0.07, style === "nipa" ? bamboo : accentMat, 0, stiltH * 0.52, D * 0.38, false);
    addBox(g, W * 0.84, 0.07, 0.07, style === "nipa" ? bamboo : accentMat, 0, stiltH * 0.52, -D * 0.38, false);
    // Elevated deck slab
    addBox(g, W + 0.32, 0.14, D + 0.34, style === "nipa" ? bamboo : concrete, 0, stiltH + 0.05, 0);
    // Front access steps down to the yard
    const steps = Math.max(2, Math.round(stiltH / 0.24));
    for (let s = 0; s < steps; s++) {
      const t = (s + 0.5) / steps;
      const stepY = stiltH * (1 - t) + 0.04;
      const stepZ = D / 2 + 0.22 + t * 0.52;
      addBox(g, 0.68, 0.09, 0.18, style === "nipa" ? bamboo : concrete, 0, stepY, stepZ, true, true);
    }
    // Handrail posts for elevated stairs
    if (stilts >= 2) {
      for (const rx of [-0.34, 0.34]) {
        addBox(g, 0.06, 0.45, 0.06, accentMat, rx, stiltH + 0.32, D / 2 + 0.16, false);
      }
    }
  }

  const baseY = stiltH + (stilts > 0 ? 0.12 : 0);
  const bodyH = floors * floorH;
  if (style === "bahay_bato") {
    // Stone masonry ground floor + cantilevered wooden upper gallery (volada)
    const stoneH = floorH;
    const stoneMat = mats.getSwatch("#B8B0A3", { roughness: 0.92 });
    const stoneTrim = mats.getSwatch("#8E8577", { roughness: 0.9 });
    addBox(g, W, stoneH, D, stoneMat, 0, baseY + stoneH / 2, 0);
    addBox(g, W + 0.08, 0.14, D + 0.08, stoneTrim, 0, baseY + stoneH, 0, false, true);
    if (floors > 1) {
      const upperH = bodyH - stoneH;
      addBox(g, W + 0.34, upperH, D + 0.34, wallMat, 0, baseY + stoneH + upperH / 2, 0);
    }
    // Dark hardwood carriage gate arch motif
    addBox(g, 0.92, 0.96, 0.1, accentMat, 0, baseY + 0.48, D / 2 + 0.03, false, false);
    addBox(g, 0.72, 0.86, 0.12, wood, 0, baseY + 0.43, D / 2 + 0.04, false, false);
    addBox(g, W + 0.38, 0.09, D + 0.38, accentMat, 0, baseY + stoneH + 0.05, 0, false, false);
  } else if (style === "evac_gym") {
    // Open half-wall evacuation pavilion with painted court floor stripe & tall columns
    addBox(g, W, 0.12, D, accentMat, 0, baseY + 0.06, 0, false, true);
    addBox(g, W * 0.9, 0.04, 0.14, trim, 0, baseY + 0.13, 0, false, false);
    const halfWallH = 0.65;
    addBox(g, W, halfWallH, 0.18, wallMat, 0, baseY + halfWallH / 2, -D / 2 + 0.09);
    addBox(g, 0.18, halfWallH, D, wallMat, -W / 2 + 0.09, baseY + halfWallH / 2, 0);
    addBox(g, 0.18, halfWallH, D, wallMat, W / 2 - 0.09, baseY + halfWallH / 2, 0);
    const colH = bodyH + 0.45;
    for (const cx of [-W / 2 + 0.16, -W * 0.17, W * 0.17, W / 2 - 0.16]) {
      for (const cz of [-D / 2 + 0.16, D / 2 - 0.16]) {
        addBox(g, 0.2, colH, 0.2, concrete, cx, baseY + colH / 2, cz);
      }
    }
    // Warm overhead floodlights inside the gym canopy
    for (const lx of [-W * 0.24, 0, W * 0.24]) {
      addBox(g, 0.36, 0.12, 0.22, mats.lampGlowMat, lx, baseY + colH - 0.06, 0, false, false);
    }
  } else if (style === "palengke") {
    // Open-air Filipino Barangay Palengke with produce stalls, striped canopies & warm lamps
    addBox(g, W + 0.12, 0.14, D + 0.12, mats.getSwatch("#DDD0BC", { roughness: 0.85 }), 0, baseY + 0.07, 0, false, true);
    // Low rear market backdrop wall
    const backH = Math.min(bodyH, 0.95);
    addBox(g, W, backH, 0.18, wallMat, 0, baseY + backH / 2, -D / 2 + 0.1);
    // Corner & mid structural columns
    for (const cx of [-W / 2 + 0.16, -W * 0.18, W * 0.18, W / 2 - 0.16]) {
      for (const cz of [-D / 2 + 0.16, D / 2 - 0.16]) {
        addBox(g, 0.16, bodyH, 0.16, concrete, cx, baseY + bodyH / 2, cz);
      }
    }
    // 4 wooden market tables topped with colorful produce crates
    const crateColors = ["#D9442B", "#E9B44C", "#5D8F54", "#E06D53"];
    const tableXs = [-W * 0.28, -W * 0.09, W * 0.09, W * 0.28];
    tableXs.forEach((tx, idx) => {
      const tz = idx % 2 === 0 ? D * 0.14 : -D * 0.16;
      addBox(g, 0.62, 0.38, 0.56, wood, tx, baseY + 0.33, tz);
      addBox(g, 0.26, 0.16, 0.26, getMat(crateColors[idx % crateColors.length]), tx - 0.13, baseY + 0.6, tz, false);
      addBox(g, 0.24, 0.14, 0.24, getMat(crateColors[(idx + 1) % crateColors.length]), tx + 0.14, baseY + 0.59, tz, false);
    });
    // Striped front & side market canopy flaps
    const flapStripes = 6;
    const stripeW = (W + 0.22) / flapStripes;
    for (let s = 0; s < flapStripes; s++) {
      const sx = -W / 2 - 0.11 + (s + 0.5) * stripeW;
      const flapMat = s % 2 === 0 ? accentMat : trim;
      const frontFlap = addBox(g, stripeW, 0.06, 0.52, flapMat, sx, baseY + bodyH - 0.08, D / 2 + 0.2, false);
      frontFlap.rotation.x = 0.28;
    }
    // Hanging warm market lamps
    for (const lx of [-W * 0.28, 0, W * 0.28]) {
      addBox(g, 0.2, 0.16, 0.2, mats.lampGlowMat, lx, baseY + bodyH - 0.22, D * 0.08, false, false);
    }
  } else {
    addBox(g, W, bodyH, D, wallMat, 0, baseY + bodyH / 2, 0);
  }

  if (style !== "evac_gym" && style !== "palengke") {
    // Corner trim pilasters & soft baseboard skirt separate cozy houses from plain boxes
    const cornerMat = style === "nipa" ? bamboo : trim;
    for (const cx of [-W / 2 + 0.03, W / 2 - 0.03]) {
      for (const cz of [-D / 2 + 0.03, D / 2 - 0.03]) {
        addBox(g, 0.1, bodyH + 0.02, 0.1, cornerMat, cx, baseY + bodyH / 2, cz, false, true);
      }
    }
    addBox(g, W + 0.08, 0.16, D + 0.08, cornerMat, 0, baseY + 0.08, 0, false, true);

    // Subtle floor ledge bands + selectable multi-story balconies & verandas
    const balconyStyle = h.balconyStyle || "none";
    const addBalustrade = (bx, by, bz, len, alongX = true) => {
      if (alongX) {
        addBox(g, len, 0.06, 0.06, accentMat, bx, by + 0.34, bz, false);
        const posts = Math.max(2, Math.round(len / 0.48));
        for (let p = 0; p <= posts; p++) {
          const px = bx - len / 2 + (p / posts) * len;
          addBox(g, 0.045, 0.34, 0.045, accentMat, px, by + 0.17, bz, false);
        }
      } else {
        addBox(g, 0.06, 0.06, len, accentMat, bx, by + 0.34, bz, false);
        const posts = Math.max(2, Math.round(len / 0.48));
        for (let p = 0; p <= posts; p++) {
          const pz = bz - len / 2 + (p / posts) * len;
          addBox(g, 0.045, 0.34, 0.045, accentMat, bx, by + 0.17, pz, false);
        }
      }
    };

    if (floors === 1 && balconyStyle === "wrap") {
      // Cozy raised front porch veranda railing on 1-story homes
      const deckW = W + 0.44;
      addBox(g, deckW, 0.09, 0.62, style === "nipa" ? bamboo : wood, 0, baseY + 0.02, D / 2 + 0.3);
      addBalustrade(-deckW * 0.3, baseY + 0.05, D / 2 + 0.58, deckW * 0.32, true);
      addBalustrade(deckW * 0.3, baseY + 0.05, D / 2 + 0.58, deckW * 0.32, true);
      for (const sgn of [-1, 1]) {
        addBox(g, 0.07, floorH * 0.9, 0.07, trim, sgn * (deckW / 2 - 0.06), baseY + floorH * 0.45, D / 2 + 0.56, false);
      }
    }

    for (let f = 1; f < floors; f++) {
      const fy = baseY + f * floorH;
      const fw = style === "bahay_bato" ? W + 0.34 : W;
      const fd = style === "bahay_bato" ? D + 0.34 : D;
      addBox(g, fw + 0.12, 0.1, fd + 0.12, trim, 0, fy, 0, false, true);

      if (balconyStyle === "front") {
        const bw = fw * 0.88;
        addBox(g, bw, 0.09, 0.5, concrete, 0, fy + 0.02, fd / 2 + 0.25);
        addBalustrade(0, fy + 0.05, fd / 2 + 0.47, bw, true);
        addBalustrade(-bw / 2, fy + 0.05, fd / 2 + 0.25, 0.46, false);
        addBalustrade(bw / 2, fy + 0.05, fd / 2 + 0.25, 0.46, false);
        // Tiny terracotta balcony flower box
        addBox(g, 0.46, 0.14, 0.16, mats.getSwatch("#D87A56", { roughness: 0.85 }), bw * 0.28, fy + 0.14, fd / 2 + 0.46, false);
        const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), mats.leafLightMat);
        leaf.position.set(bw * 0.28, fy + 0.26, fd / 2 + 0.46);
        g.add(leaf);
      } else if (balconyStyle === "wrap") {
        const ext = 0.52;
        addBox(g, fw + ext * 2, 0.09, ext, concrete, 0, fy + 0.02, fd / 2 + ext / 2);
        addBox(g, ext, 0.09, fd + ext * 2, concrete, -fw / 2 - ext / 2, fy + 0.02, 0);
        addBox(g, ext, 0.09, fd + ext * 2, concrete, fw / 2 + ext / 2, fy + 0.02, 0);
        addBalustrade(0, fy + 0.05, fd / 2 + ext - 0.04, fw + ext * 2, true);
        addBalustrade(-fw / 2 - ext + 0.04, fy + 0.05, 0, fd + ext * 2, false);
        addBalustrade(fw / 2 + ext - 0.04, fy + 0.05, 0, fd + ext * 2, false);
        // Cozy corner gallery posts + warm eaves bulbs
        for (const px of [-fw / 2 - ext + 0.08, fw / 2 + ext - 0.08]) {
          addBox(g, 0.075, floorH * 0.96, 0.075, accentMat, px, fy + floorH * 0.48, fd / 2 + ext - 0.08, false);
          addBox(g, 0.11, 0.11, 0.11, mats.lampGlowMat, px, fy + floorH - 0.14, fd / 2 + ext - 0.08, false, false);
        }
      } else if (balconyStyle === "juliet") {
        const jw = fw * 0.72;
        addBalustrade(0, fy + 0.12, fd / 2 + 0.16, jw, true);
        addBox(g, 0.52, 0.12, 0.14, mats.getSwatch("#D87A56", { roughness: 0.85 }), 0, fy + 0.14, fd / 2 + 0.14, false);
        const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), mats.leafLightMat);
        leaf.position.set(0, fy + 0.26, fd / 2 + 0.14);
        g.add(leaf);
      }
    }

    // Front door with frame + cozy potted doorstep plant (bahay_bato renders its own carriage gate)
    if (style !== "bahay_bato") {
      addBox(g, 0.62, 0.92, 0.06, cornerMat, 0, baseY + 0.46, D / 2 + 0.015, false, false);
      addBox(g, 0.48, 0.84, 0.08, wood, 0, baseY + 0.43, D / 2 + 0.02, false, false);
      addBox(g, 0.06, 0.06, 0.06, mats.getSwatch("#F4B942"), 0.14, baseY + 0.42, D / 2 + 0.07, false, false);
    }
    // Terracotta doorstep pot + small round plant
    if (W >= 1.9) {
      addCyl(g, 0.12, 0.09, 0.18, 6, mats.getSwatch("#D87A56", { roughness: 0.85 }), -0.58, baseY + 0.09, D / 2 + 0.22, false);
      const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 0), mats.leafLightMat);
      shrub.position.set(-0.58, baseY + 0.27, D / 2 + 0.22);
      g.add(shrub);
    }

    // Windows per floor (pastel shutters on residential/cozy civic styles)
    const useShutters = style === "house" || style === "nipa" || style === "store" || style === "chapel" || style === "school" || style === "bahay_bato";
    const winCount = W >= 3.0 ? 4 : W >= 2.25 ? 3 : 2;
    for (let f = 0; f < floors; f++) {
      const wy = baseY + f * floorH + floorH * 0.54;
      const winW = style === "bahay_bato" && f >= 1 ? W + 0.34 : W;
      const winD = style === "bahay_bato" && f >= 1 ? D + 0.34 : D;
      addWindowRow(g, wy, winW, winD, winCount, winMat, style === "bahay_bato" && f >= 1 ? accentMat : cornerMat, f === 0, useShutters ? accentMat : null);
      if (style === "bahay_bato" && f >= 1) {
        // Ventanilla louver balustrade strip beneath upper capiz windows
        addBox(g, winW * 0.9, 0.18, 0.08, accentMat, 0, wy - 0.34, winD / 2 + 0.02, false, false);
        addBox(g, winW * 0.9, 0.18, 0.08, accentMat, 0, wy - 0.34, -winD / 2 - 0.02, false, false);
      }
    }
  }

  // Architectural style signatures
  if (style === "store") {
    // Sari-sari counter shelf + colorful signage strip + window grilles
    addBox(g, W * 0.8, 0.09, 0.36, wood, 0, baseY + 0.56, D / 2 + 0.2);
    addBox(g, W * 0.9, 0.24, 0.08, accentMat, 0, baseY + bodyH - 0.12, D / 2 + 0.12);
    // Small hanging wooden signboard
    addBox(g, 0.86, 0.28, 0.06, mats.getSwatch("#F4B942"), -W * 0.2, baseY + bodyH - 0.14, D / 2 + 0.17);
  } else if (style === "hall") {
    // Civic entrance portico + twin columns + Philippine flagpole
    addBox(g, W * 0.64, 0.12, 0.72, accentMat, 0, baseY + Math.min(bodyH, 1.38), D / 2 + 0.34);
    for (const px of [-W * 0.26, W * 0.26]) {
      addCyl(g, 0.09, 0.11, Math.min(bodyH, 1.38), 6, trim, px, baseY + Math.min(bodyH, 1.38) / 2, D / 2 + 0.62);
    }
    addBox(g, W * 0.56, 0.24, 0.06, accentMat, 0, baseY + Math.min(bodyH, 1.38) + 0.16, D / 2 + 0.66);
    addCyl(g, 0.04, 0.05, 3.2, 5, trim, -W / 2 - 0.3, 1.6, D / 2 + 0.25);
    addBox(g, 0.72, 0.42, 0.04, mats.warningFlagMat, -W / 2 + 0.06, 2.95, D / 2 + 0.25, false);
  } else if (style === "school") {
    // Covered walkway banner + bright civic stripe
    addBox(g, W + 0.06, 0.18, D + 0.06, accentMat, 0, baseY + 0.24, 0, false, false);
    addBox(g, W * 0.55, 0.26, 0.06, mats.getSwatch("#F4B942"), 0, baseY + bodyH - 0.16, D / 2 + 0.05, false);
    addCyl(g, 0.04, 0.05, 3.3, 5, trim, W / 2 + 0.35, 1.65, D / 2 + 0.2);
    addBox(g, 0.72, 0.4, 0.04, mats.getSwatch("#4A90E2"), W / 2 + 0.71, 3.05, D / 2 + 0.2, false);
  } else if (style === "clinic") {
    // Crisp teal fascia stripe + iconic red medical cross emblem on front
    addBox(g, W + 0.08, 0.16, D + 0.08, accentMat, 0, baseY + bodyH - 0.12, 0, false, false);
    const crossMat = mats.getSwatch("#D9442B");
    addBox(g, 0.62, 0.62, 0.07, trim, 0, baseY + bodyH + 0.45, D / 2 + 0.02, false);
    addBox(g, 0.16, 0.46, 0.09, crossMat, 0, baseY + bodyH + 0.45, D / 2 + 0.04, false);
    addBox(g, 0.46, 0.16, 0.09, crossMat, 0, baseY + bodyH + 0.45, D / 2 + 0.04, false);
  } else if (style === "chapel") {
    // Belfry steeple + gold cross above the front gable
    addBox(g, 0.68, 0.95, 0.68, wallMat, 0, baseY + bodyH + 0.85, D * 0.24);
    addBox(g, 0.42, 0.42, 0.72, winMat, 0, baseY + bodyH + 0.85, D * 0.24, false);
    addBox(g, 0.1, 0.65, 0.08, accentMat, 0, baseY + bodyH + 1.6, D * 0.24, false);
    addBox(g, 0.42, 0.1, 0.08, accentMat, 0, baseY + bodyH + 1.72, D * 0.24, false);
  } else if (style === "evac_gym") {
    // Bright civic signboard on front fascia
    addBox(g, W * 0.48, 0.28, 0.1, mats.getSwatch("#E9B44C"), 0, baseY + bodyH + 0.56, D / 2 + 0.08, false);
  }

  // Roof silhouette (curved arched steel truss for evac_gym)
  const roofBaseY = baseY + bodyH + (style === "evac_gym" ? 0.45 : 0);
  let roofTopY;
  if (style === "evac_gym") {
    const segs = 5;
    const archH = 1.05;
    const spanZ = D + 0.6;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs - 0.5;
      const t1 = (i + 1) / segs - 0.5;
      const z0 = t0 * spanZ;
      const z1 = t1 * spanZ;
      const y0 = archH * (1 - 4 * t0 * t0);
      const y1 = archH * (1 - 4 * t1 * t1);
      const midZ = (z0 + z1) / 2;
      const midY = roofBaseY + (y0 + y1) / 2;
      const len = Math.hypot(z1 - z0, y1 - y0) + 0.08;
      const ang = -Math.atan2(y1 - y0, z1 - z0);
      const panel = addBox(g, W + 0.52, 0.12, len, roofMat, 0, midY, midZ);
      panel.rotation.x = ang;
    }
    roofTopY = roofBaseY + archH + 0.1;
  } else {
    const roofW = style === "bahay_bato" && floors > 1 ? W + 0.34 : W;
    const roofD = style === "bahay_bato" && floors > 1 ? D + 0.34 : D;
    roofTopY = buildRoof(g, h.roofStyle || "hipped", roofW, roofD, roofBaseY, roofMat, trim, wallMat, mats, floors);
  }

  // Add-ons (boat is kept separate so it can float dynamically!)
  const addons = h.addons || [];
  if (addons.includes("awning")) {
    const awningY = baseY + Math.min(0.98, floorH * 0.92);
    const aw = addBox(g, W * 0.84, 0.07, 0.66, accentMat, 0, awningY, D / 2 + 0.34);
    aw.rotation.x = 0.24;
    // Porch lantern bulb (emissive at sunset/night/storm!)
    addBox(g, 0.18, 0.14, 0.18, mats.lampGlowMat, 0, awningY - 0.12, D / 2 + 0.48, false, false);
  }

  if (addons.includes("solar")) {
    const panelMat = mats.getSwatch("#1F3A52", { roughness: 0.2, metalness: 0.55 });
    const py = h.roofStyle === "flat" ? roofBaseY + 0.34 : roofBaseY + (roofTopY - roofBaseY) * 0.55;
    const pz = h.roofStyle === "flat" ? 0 : D * 0.22;
    const panel = addBox(g, Math.min(1.6, W * 0.62), 0.06, 0.82, panelMat, 0, py, pz);
    if (h.roofStyle !== "flat") panel.rotation.x = 0.45;
    else panel.rotation.x = 0.28;
    // Bright cell dividers
    addBox(g, Math.min(1.56, W * 0.6), 0.07, 0.04, trim, 0, py + 0.01, pz, false, false);
  }

  if (addons.includes("tank")) {
    const tx = W * 0.32;
    const tz = -D * 0.24;
    const standY = h.roofStyle === "flat" ? roofBaseY + 0.22 : roofBaseY + 0.35;
    addCyl(g, 0.26, 0.26, 0.58, 8, mats.getSwatch("#2F7FB5", { roughness: 0.4 }), tx, standY + 0.42, tz);
    addCyl(g, 0.28, 0.28, 0.08, 8, mats.getSwatch("#235D85", { roughness: 0.5 }), tx, standY + 0.72, tz);
    for (const [lx, lz] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) {
      addBox(g, 0.05, 0.45, 0.05, mats.drainBoxMat, tx + lx, standY - 0.05, tz + lz, false);
    }
  }

  if (addons.includes("garden")) {
    // Low raised timber planter beds with tropical shrubs & marigold blooms along side/front
    const gx = -W / 2 - 0.38;
    addBox(g, 0.46, 0.22, D * 0.72, bamboo, gx, 0.11, 0, false, true);
    for (let i = -1; i <= 1; i++) {
      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.24, 0),
        i === 0 ? mats.leafLightMat : mats.leafMidMat
      );
      bush.position.set(gx, 0.34, i * 0.45);
      bush.scale.y = 0.8;
      bush.castShadow = true;
      g.add(bush);
    }
    const flower = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 0), mats.getSwatch("#F4B942"));
    flower.position.set(gx + 0.08, 0.52, 0.45);
    g.add(flower);
    const flower2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 0), mats.getSwatch("#E85D4A"));
    flower2.position.set(gx - 0.06, 0.48, -0.42);
    g.add(flower2);
  }

  return {
    proto: flattenProp(g),
    roofTopY,
    floorClearanceY: 0.08 + stilts * 0.3 + (addons.includes("boat") ? 0.25 : 0),
    width: W,
    depth: D,
    hasBoat: addons.includes("boat"),
  };
}

export function buildRescueBoatProto(mats, flattenProp) {
  const g = new THREE.Group();
  const hullMat = mats.getSwatch("#D9442B", { roughness: 0.55 });
  const trim = mats.sawaliMat;
  const bamboo = mats.bambooMat;
  addBox(g, 1.35, 0.22, 0.42, hullMat, 0, 0.11, 0);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.45, 4), hullMat);
  bow.rotation.z = -Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.position.set(0.85, 0.11, 0);
  g.add(bow);
  addBox(g, 1.3, 0.06, 0.48, trim, 0, 0.22, 0, false);
  for (const side of [-0.52, 0.52]) {
    const fl = addCyl(g, 0.05, 0.05, 1.25, 5, bamboo, 0, 0.08, side, false);
    fl.rotation.z = Math.PI / 2;
    addBox(g, 0.06, 0.05, 0.55, bamboo, -0.35, 0.22, side / 2, false);
    addBox(g, 0.06, 0.05, 0.55, bamboo, 0.35, 0.22, side / 2, false);
  }
  return flattenProp(g);
}

export function buildPlaceableElement(el, mats, flattenProp) {
  const g = new THREE.Group();
  const getMat = mats.getSwatch;
  const tier = Math.max(1, Math.min(3, el.tier || 1));
  const lenScale = Math.max(1, Math.min(3, el.lengthScale || 1));
  const accentMat = getMat(el.color || "#3BA99C", { roughness: 0.65 });

  if (el.kind === "seawall") {
    const span = 1 + lenScale * 2;
    const h = tier === 1 ? 0.85 : tier === 2 ? 1.45 : 2.15;
    const thick = tier === 3 ? 0.95 : 0.72;
    if (el.variant === "sandbag") {
      const bagMat = mats.getSwatch("#D9C5A0", { roughness: 0.95 });
      const rows = Math.max(3, Math.round(h / 0.22));
      for (let r = 0; r < rows; r++) {
        const y = 0.11 + r * 0.21;
        const off = r % 2 === 0 ? 0 : 0.22;
        for (let x = -span / 2 + 0.28; x <= span / 2 - 0.18; x += 0.48) {
          addBox(g, 0.44, 0.2, thick * (1 - r * 0.05), bagMat, x + off * 0.25, y, 0);
        }
      }
      addBox(g, span, 0.08, thick * 0.65, mats.getSwatch("#2F7FB5"), 0, rows * 0.21 + 0.04, 0, false);
    } else if (el.variant === "gabion") {
      const rockMat = mats.getSwatch("#8E8C84", { roughness: 0.98 });
      const wireMat = mats.getSwatch("#5C6770", { roughness: 0.5, metalness: 0.45 });
      for (let x = -span / 2 + 0.5; x <= span / 2 - 0.4; x += 1.0) {
        addBox(g, 0.94, h, thick, rockMat, x, h / 2, 0);
        addBox(g, 0.98, 0.06, thick + 0.04, wireMat, x, h * 0.5, 0, false);
        addBox(g, 0.98, 0.06, thick + 0.04, wireMat, x, h, 0, false);
      }
    } else {
      // Concrete seawall with sloped wave-breaker face, coping cap & hazard stripe
      addBox(g, span, h, thick, mats.concreteMat, 0, h / 2, 0);
      addBox(g, span + 0.08, 0.16, thick + 0.24, mats.trimMat, 0, h + 0.04, 0);
      addBox(g, span, 0.14, thick + 0.06, mats.getSwatch("#F4B942"), 0, h - 0.18, 0, false);
      for (let x = -span / 2 + 0.7; x <= span / 2 - 0.5; x += 1.4) {
        addBox(g, 0.22, h * 0.78, thick + 0.34, mats.concreteMat, x, h * 0.39, 0.14);
      }
    }
    return { proto: flattenProp(g), radius: span * 0.52, hasBeacon: false };
  }

  if (el.kind === "sandbags") {
    const bagMat = mats.getSwatch("#D9C5A0", { roughness: 0.95 });
    const rows = 2 + tier;
    for (let r = 0; r < rows; r++) {
      const y = 0.1 + r * 0.19;
      for (let x = -1.25; x <= 1.25; x += 0.48) {
        addBox(g, 0.44, 0.18, 0.48 - r * 0.04, bagMat, x + (r % 2 ? 0.14 : 0), y, 0);
      }
    }
    return { proto: flattenProp(g), radius: 1.6, hasBeacon: false };
  }

  if (el.kind === "pumpstation") {
    const boxCol = el.variant === "solar" ? "#3BA99C" : el.color || "#4A90E2";
    const h = 1.1 + tier * 0.32;
    addBox(g, 2.25, 0.26, 2.0, mats.concreteMat, 0, 0.13, 0, false, true);
    addBox(g, 1.55, h, 1.4, getMat(boxCol, { roughness: 0.55, metalness: 0.2 }), -0.15, 0.26 + h / 2, 0);
    addBox(g, 1.72, 0.14, 1.56, mats.drainBoxMat, -0.15, 0.26 + h + 0.06, 0);
    // Twin discharge pipes
    for (const pz of [-0.32, 0.32]) {
      const p = addCyl(g, 0.14, 0.14, 1.15, 8, mats.drainBoxMat, 0.85, 0.52 + tier * 0.1, pz);
      p.rotation.z = Math.PI / 2;
      addCyl(g, 0.18, 0.18, 0.12, 8, mats.trimMat, 1.38, 0.52 + tier * 0.1, pz, false).rotation.z = Math.PI / 2;
    }
    // Control panel & warning grate
    addBox(g, 0.42, 0.52, 0.08, mats.trimMat, -0.15, 0.72, 0.72, false);
    addBox(g, 0.16, 0.16, 0.16, mats.lampGlowMat, -0.15, 0.26 + h + 0.22, 0, false, false);
    if (el.variant === "solar") {
      const pv = addBox(g, 1.3, 0.06, 0.9, getMat("#1F3A52", { metalness: 0.5, roughness: 0.2 }), -0.15, 0.26 + h + 0.28, 0);
      pv.rotation.x = 0.22;
    }
    return { proto: flattenProp(g), radius: 1.5, hasBeacon: true, beaconY: 0.26 + h + 0.32 };
  }

  if (el.kind === "siren") {
    const h = 3.2 + tier * 0.45;
    addCyl(g, 0.28, 0.34, 0.3, 6, mats.concreteMat, 0, 0.15, 0);
    addCyl(g, 0.08, 0.12, h, 6, mats.drainBoxMat, 0, h / 2, 0);
    // Dual megaphone warning horns
    for (const dir of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.46, 6), accentMat);
      horn.rotation.z = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      horn.position.set(dir * 0.26, h - 0.35, 0);
      g.add(horn);
    }
    // Solar wing
    const pv = addBox(g, 0.75, 0.05, 0.52, getMat("#1F3A52", { roughness: 0.2, metalness: 0.5 }), 0, h - 0.95, 0.28);
    pv.rotation.x = 0.45;
    // Warm streetlamp arm & glowing luminaire
    addBox(g, 0.7, 0.07, 0.07, mats.drainBoxMat, 0.35, h + 0.02, 0);
    addBox(g, 0.32, 0.16, 0.24, mats.lampGlowMat, 0.68, h - 0.05, 0, false, false);
    return { proto: flattenProp(g), radius: 0.9, hasBeacon: true, beaconY: h + 0.22, hasLamp: true };
  }

  if (el.kind === "footbridge") {
    const span = 3 + lenScale * 2;
    const deckMat = el.variant === "bamboo" ? mats.bambooMat : mats.concreteMat;
    const railMat = el.variant === "bamboo" ? mats.sawaliMat : accentMat;
    const deckY = 1.05 + (tier - 1) * 0.28;
    addBox(g, span, 0.24, 1.85, deckMat, 0, deckY, 0);
    for (const rz of [-0.88, 0.88]) {
      addBox(g, span, 0.1, 0.1, railMat, 0, deckY + 0.56, rz, false);
      for (let x = -span / 2 + 0.3; x <= span / 2 - 0.2; x += 1.2) {
        addBox(g, 0.1, 0.58, 0.1, railMat, x, deckY + 0.29, rz, false);
      }
    }
    // Piers & sloped entry ramps on both ends
    for (const sgn of [-1, 1]) {
      addBox(g, 0.45, deckY, 1.6, mats.concreteMat, sgn * (span / 2 - 0.3), deckY / 2, 0);
      const ramp = addBox(g, 1.35, 0.18, 1.82, deckMat, sgn * (span / 2 + 0.5), deckY * 0.48, 0);
      ramp.rotation.z = sgn * -Math.atan2(deckY, 1.25);
    }
    return { proto: flattenProp(g), radius: span * 0.48, hasBeacon: false };
  }

  if (el.kind === "shed") {
    addBox(g, 2.8, 0.18, 1.9, mats.concreteMat, 0, 0.09, 0, false, true);
    for (const sx of [-1.18, 1.18]) {
      for (const sz of [-0.72, 0.72]) {
        addCyl(g, 0.06, 0.07, 1.65, 6, mats.trimMat, sx, 0.9, sz);
      }
    }
    const roof = addBox(g, 3.2, 0.12, 2.25, accentMat, 0, 1.78, 0);
    roof.rotation.x = 0.08;
    addBox(g, 2.0, 0.12, 0.36, mats.woodMat, 0, 0.48, -0.45);
    addBox(g, 2.0, 0.4, 0.08, accentMat, 0, 0.72, -0.62, false);
    addBox(g, 0.18, 0.12, 0.18, mats.lampGlowMat, 0, 1.66, 0, false, false);
    // Tiny parked tricycle silhouette beside the waiting shed
    addBox(g, 0.65, 0.48, 0.52, getMat("#D9442B"), 0.85, 0.4, 0.55);
    addBox(g, 0.74, 0.06, 0.62, mats.rustMat, 0.85, 0.68, 0.55);
    return { proto: flattenProp(g), radius: 1.7, hasBeacon: false, hasLamp: true };
  }

  if (el.kind === "court") {
    const CW = 6.6;
    const CD = 4.0;
    const courtMat = getMat(el.color || "#C23D27", { roughness: 0.85 });
    const lineMat = mats.trimMat;
    addBox(g, CW, 0.22, CD, courtMat, 0, 0.08, 0, false, true);
    addBox(g, CW - 0.4, 0.03, 0.08, lineMat, 0, 0.2, -CD / 2 + 0.3, false, false);
    addBox(g, CW - 0.4, 0.03, 0.08, lineMat, 0, 0.2, CD / 2 - 0.3, false, false);
    addBox(g, 0.09, 0.03, CD - 0.6, lineMat, 0, 0.2, 0, false, false);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.045, 4, 18), lineMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.21, 0);
    g.add(ring);
    for (const side of [-CW / 2 - 0.1, CW / 2 + 0.1]) {
      const inward = side > 0 ? -1 : 1;
      addCyl(g, 0.08, 0.11, 2.7, 6, mats.drainBoxMat, side, 1.35, 0);
      addBox(g, 0.09, 0.68, 0.96, lineMat, side + inward * 0.45, 2.35, 0);
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 4, 12), mats.warningFlagMat);
      hoop.rotation.x = -Math.PI / 2;
      hoop.position.set(side + inward * 0.72, 2.08, 0);
      g.add(hoop);
    }
    return { proto: flattenProp(g), radius: 3.4, hasBeacon: false };
  }

  if (el.kind === "floodgate") {
    const span = 1 + lenScale * 2;
    const gantryH = 2.6 + tier * 0.35;
    const gateH = 1.15 + tier * 0.35;
    const gateMat = el.variant === "brass"
      ? getMat("#8A623F", { roughness: 0.45, metalness: 0.42 })
      : getMat(el.color || "#3B6FA0", { roughness: 0.48, metalness: 0.38 });
    const steelMat = mats.getSwatch("#6B747E", { roughness: 0.45, metalness: 0.45 });
    // Twin concrete piers
    for (const px of [-span / 2, span / 2]) {
      addBox(g, 0.72, gantryH, 0.96, mats.concreteMat, px, gantryH / 2, 0);
      addBox(g, 0.84, 0.16, 1.08, mats.trimMat, px, gantryH + 0.06, 0);
    }
    // Overhead hoist beam & winch cylinders
    addBox(g, span + 0.8, 0.24, 0.72, steelMat, 0, gantryH + 0.18, 0);
    addBox(g, span, 0.12, 0.3, mats.getSwatch("#E9B44C"), 0, gantryH + 0.04, 0.24, false);
    for (const wx of [-span * 0.28, span * 0.28]) {
      addCyl(g, 0.12, 0.12, gantryH * 0.55, 6, steelMat, wx, gantryH * 0.72, 0, false);
    }
    // Heavy sluice gate leaf — drops down to seal channel or hoists up when open
    const gateY = el.gateOpen ? 1.65 + gateH * 0.3 : gateH * 0.5 + 0.04;
    addBox(g, span - 0.5, gateH, 0.22, gateMat, 0, gateY, 0);
    addBox(g, span - 0.46, 0.12, 0.28, mats.getSwatch("#E9B44C"), 0, gateY, 0, false);
    addBox(g, span - 0.46, 0.09, 0.26, steelMat, 0, gateY - gateH * 0.28, 0, false);
    addBox(g, span - 0.46, 0.09, 0.26, steelMat, 0, gateY + gateH * 0.28, 0, false);
    return { proto: flattenProp(g), radius: span * 0.54, hasBeacon: true, beaconY: gantryH + 0.45 };
  }

  if (el.kind === "fiesta_arch") {
    const span = 2.6 + lenScale * 1.4;
    const poleH = 3.1 + tier * 0.25;
    const poleMat = el.variant === "pastel" ? mats.trimMat : mats.bambooMat;
    for (const px of [-span / 2, span / 2]) {
      addCyl(g, 0.08, 0.11, poleH, 6, poleMat, px, poleH / 2, 0);
      addBox(g, 0.28, 0.14, 0.28, mats.concreteMat, px, 0.07, 0, false, true);
    }
    const colors = el.variant === "pastel"
      ? ["#F0A899", "#F5D78E", "#99CEC9", "#A8CE9F", "#9CC2DE"]
      : ["#E06D53", "#E9B44C", "#5AA8A4", "#74A878", "#4A90E2"];
    const flags = 7 + lenScale * 2;
    for (let i = 0; i < flags; i++) {
      const t = (i + 0.5) / flags;
      const x = -span / 2 + t * span;
      const sag = Math.sin(t * Math.PI) * 0.58;
      const fy = poleH - 0.18 - sag;
      const pen = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.3, 3),
        getMat(colors[i % colors.length], { roughness: 0.7, doubleSide: true })
      );
      pen.rotation.x = Math.PI;
      pen.position.set(x, fy - 0.14, 0);
      g.add(pen);
      if (i % 2 === 1) {
        addBox(g, 0.14, 0.14, 0.14, mats.lampGlowMat, x, fy + 0.02, 0, false, false);
      }
    }
    // Thin catenary cord segments
    for (let i = 0; i < 6; i++) {
      const t0 = i / 6;
      const t1 = (i + 1) / 6;
      const x0 = -span / 2 + t0 * span;
      const x1 = -span / 2 + t1 * span;
      const y0 = poleH - 0.18 - Math.sin(t0 * Math.PI) * 0.58;
      const y1 = poleH - 0.18 - Math.sin(t1 * Math.PI) * 0.58;
      const seg = addBox(g, Math.hypot(x1 - x0, y1 - y0), 0.035, 0.035, mats.drainBoxMat, (x0 + x1) / 2, (y0 + y1) / 2, 0, false, false);
      seg.rotation.z = Math.atan2(y1 - y0, x1 - x0);
    }
    return { proto: flattenProp(g), radius: span * 0.52, hasBeacon: false, hasLamp: true };
  }

  if (el.kind === "tree_cluster") {
    const moundMat = mats.getSwatch("#8BB074", { roughness: 0.94 });
    const leafCol = el.variant === "flowering" ? getMat("#E06D53", { roughness: 0.85 }) : getMat(el.color || "#5D8F54", { roughness: 0.86 });
    const mound = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.85, 0.24, 9), moundMat);
    mound.position.set(0, 0.1, 0);
    mound.receiveShadow = true;
    g.add(mound);
    // Broad acacia / fire-tree canopy
    addCyl(g, 0.16, 0.24, 1.55, 6, mats.woodMat, -0.58, 0.86, -0.2);
    for (const [ox, oy, oz, rad] of [
      [-0.58, 1.85, -0.2, 0.92],
      [-1.08, 1.66, 0.05, 0.62],
      [-0.08, 1.72, -0.38, 0.68],
    ]) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 0), leafCol);
      puff.position.set(ox, oy, oz);
      puff.scale.y = 0.62;
      puff.castShadow = true;
      g.add(puff);
    }
    // Tall curved coconut palm
    const palmBase = new THREE.Vector3(0.75, 0.15, 0.25);
    const segs = 5;
    let px = palmBase.x;
    let py = palmBase.y;
    for (let s = 0; s < segs; s++) {
      const tr = addCyl(g, 0.09 - s * 0.01, 0.11 - s * 0.01, 0.56, 6, mats.bambooMat, px, py + 0.26, palmBase.z);
      tr.rotation.z = -0.14;
      px += 0.08;
      py += 0.52;
    }
    for (let f = 0; f < 5; f++) {
      const ang = (f / 5) * Math.PI * 2;
      const frond = addBox(g, 1.25, 0.08, 0.34, mats.leafLightMat, px + Math.cos(ang) * 0.52, py + 0.06, palmBase.z + Math.sin(ang) * 0.52);
      frond.rotation.y = -ang;
      frond.rotation.z = -0.32;
    }
    // Cozy wooden park bench
    addBox(g, 1.05, 0.08, 0.34, mats.woodMat, 0.08, 0.42, 0.72);
    addBox(g, 1.05, 0.28, 0.06, accentMat, 0.08, 0.62, 0.56, false);
    for (const bx of [-0.42, 0.56]) {
      addBox(g, 0.08, 0.32, 0.28, mats.drainBoxMat, bx, 0.26, 0.72, false);
    }
    return { proto: flattenProp(g), radius: 1.9, hasBeacon: false };
  }

  if (el.kind === "rescue_dock") {
    const span = 3 + lenScale * 1.6;
    const deckMat = el.variant === "concrete" ? mats.concreteMat : mats.getSwatch("#B88C5B", { roughness: 0.88 });
    const postMat = el.variant === "concrete" ? mats.concreteMat : mats.woodMat;
    const deckY = 0.62 + (tier - 1) * 0.16;
    addBox(g, span, 0.18, 1.85, deckMat, 0, deckY, 0);
    for (let px = -span / 2 + 0.35; px <= span / 2 - 0.25; px += 1.45) {
      for (const pz of [-0.72, 0.72]) {
        addCyl(g, 0.1, 0.12, deckY + 0.55, 6, postMat, px, (deckY + 0.55) / 2 - 0.2, pz);
      }
    }
    // Mooring bollard + red life ring torus
    addCyl(g, 0.13, 0.14, 0.56, 6, mats.drainBoxMat, -span / 2 + 0.45, deckY + 0.32, 0.65);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.065, 6, 14), getMat("#D9442B", { roughness: 0.5 }));
    ring.position.set(span / 2 - 0.55, deckY + 0.34, 0.92);
    g.add(ring);
    // Warm pier lamp post
    addCyl(g, 0.06, 0.08, 2.25, 6, mats.drainBoxMat, -span / 2 + 0.4, deckY + 1.15, -0.65);
    addBox(g, 0.28, 0.22, 0.28, mats.lampGlowMat, -span / 2 + 0.4, deckY + 2.3, -0.65, false, false);
    // Moored rescue bangka hull tucked beside the pier
    const hullMat = getMat(el.color || "#D9442B", { roughness: 0.55 });
    addBox(g, 1.65, 0.24, 0.48, hullMat, 0.15, 0.12, 1.38);
    addBox(g, 1.55, 0.06, 0.54, mats.sawaliMat, 0.15, 0.24, 1.38, false);
    for (const sgn of [-0.55, 0.55]) {
      const fl = addCyl(g, 0.05, 0.05, 1.5, 5, mats.bambooMat, 0.15, 0.08, 1.38 + sgn, false);
      fl.rotation.z = Math.PI / 2;
    }
    return { proto: flattenProp(g), radius: span * 0.52, hasBeacon: false, hasLamp: true };
  }

  if (el.kind === "retention_pond") {
    const span = 2.6 + (lenScale - 1) * 0.55;
    const isPark = el.variant === "park" || tier >= 2;
    const rimMat = el.variant === "park" ? mats.woodMat : mats.concreteMat;
    const waterCol = el.color || "#5AA8A4";
    const pondMat = getMat(waterCol, { roughness: 0.18, metalness: 0.1 });
    // Outer stone or timber rim
    addBox(g, span, 0.24, 0.28, rimMat, 0, 0.12, span / 2 - 0.14, false, true);
    addBox(g, span, 0.24, 0.28, rimMat, 0, 0.12, -span / 2 + 0.14, false, true);
    addBox(g, 0.28, 0.24, span - 0.56, rimMat, span / 2 - 0.14, 0.12, 0, false, true);
    addBox(g, 0.28, 0.24, span - 0.56, rimMat, -span / 2 + 0.14, 0.12, 0, false, true);
    // Recessed turquoise catch-basin water surface
    addBox(g, span - 0.5, 0.12, span - 0.5, pondMat, 0, 0.08, 0, false, true);
    // Corner boulders & reeds
    for (const [bx, bz, br] of [
      [-span * 0.36, -span * 0.34, 0.24],
      [span * 0.36, span * 0.34, 0.21],
      [span * 0.34, -span * 0.36, 0.19],
    ]) {
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(br, 0),
        mats.getSwatch("#9E988D", { roughness: 0.94 })
      );
      rock.position.set(bx, 0.22, bz);
      rock.scale.y = 0.65;
      rock.castShadow = true;
      g.add(rock);
    }
    // Floating lily pads & pastel lotus buds
    const padMat = mats.getSwatch("#639B62", { roughness: 0.78 });
    const lotusColors = ["#F4B6C2", "#FAF2E3"];
    [
      [-0.45, 0.28, 0.24],
      [0.42, -0.32, 0.2],
      [0.12, 0.45, 0.18],
    ].forEach(([lx, lz, lr], idx) => {
      addCyl(g, lr, lr, 0.03, 7, padMat, lx, 0.16, lz, false);
      if (idx < 2) {
        const bud = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.085, 0),
          getMat(lotusColors[idx % lotusColors.length], { roughness: 0.6 })
        );
        bud.position.set(lx, 0.22, lz);
        g.add(bud);
      }
    });
    // Optional timber viewing deck & railing
    if (isPark) {
      addBox(g, span * 0.68, 0.1, 0.78, mats.woodMat, 0, 0.26, span * 0.26);
      addBox(g, span * 0.68, 0.06, 0.06, mats.bambooMat, 0, 0.56, span * 0.26 - 0.34, false);
      for (const rx of [-span * 0.3, 0, span * 0.3]) {
        addBox(g, 0.06, 0.34, 0.06, mats.bambooMat, rx, 0.41, span * 0.26 - 0.34, false);
      }
    }
    // Warm low park lantern post for night glow
    addCyl(g, 0.055, 0.075, 1.35, 6, mats.drainBoxMat, -span / 2 + 0.2, 0.8, span / 2 - 0.2);
    addBox(g, 0.22, 0.18, 0.22, mats.lampGlowMat, -span / 2 + 0.2, 1.52, span / 2 - 0.2, false, false);
    return { proto: flattenProp(g), radius: span * 0.68, hasBeacon: false, hasLamp: true };
  }

  // rain_garden (Bioswale Rain Planter)
  const size = 1.9 + (lenScale - 1) * 0.4;
  addBox(g, size, 0.28, size, mats.concreteMat, 0, 0.14, 0, false, true);
  addBox(g, size - 0.32, 0.2, size - 0.32, getMat("#5B4636", { roughness: 0.98 }), 0, 0.19, 0, false, true);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rad = size * 0.24;
    const shrub = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.28 + (i % 2) * 0.08, 0),
      i % 2 === 0 ? mats.leafMidMat : accentMat
    );
    shrub.position.set(Math.cos(a) * rad, 0.42, Math.sin(a) * rad);
    shrub.scale.y = 0.85;
    shrub.castShadow = true;
    g.add(shrub);
  }
  const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.07, 0.95, 4), mats.leafLightMat);
  reed.position.set(0, 0.65, 0);
  g.add(reed);
  return { proto: flattenProp(g), radius: size * 0.65, hasBeacon: false };
}

export function buildResidentMesh(mats, profileOrColor, umbrellaHexArg) {
  const isProfile = profileOrColor && typeof profileOrColor === "object";
  const colorHex = isProfile ? profileOrColor.shirtColor : profileOrColor;
  const pantsHex = isProfile ? profileOrColor.pantsColor : "#4A403A";
  const skinHex = isProfile ? profileOrColor.skinTone : "#D9A57C";
  const hairHex = isProfile ? profileOrColor.hairColor : "#3A2B24";
  const umbrellaHex = isProfile ? profileOrColor.umbrellaColor : umbrellaHexArg || "#E06D53";
  const hasHat = isProfile ? profileOrColor.hasHat !== false : true;

  const g = new THREE.Group();
  const shirtMat = mats.getSwatch(colorHex || "#5AA8A4", { roughness: 0.78 });
  const pantMat = mats.getSwatch(pantsHex || "#4A403A", { roughness: 0.85 });
  const skinMat = mats.getSwatch(skinHex || "#D9A57C", { roughness: 0.75 });
  const hairMat = mats.getSwatch(hairHex || "#3A2B24", { roughness: 0.88 });
  const hatMat = mats.getSwatch("#E7C682", { roughness: 0.84 });

  // Legs / shorts base
  for (const lx of [-0.06, 0.06]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.16, 5), pantMat);
    leg.position.set(lx, 0.08, 0);
    g.add(leg);
  }

  // Soft pastel shirt torso + shoulders
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.135, 0.28, 7), shirtMat);
  body.position.y = 0.28;
  body.castShadow = true;
  g.add(body);

  // Arms
  for (const ax of [-0.145, 0.145]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.2, 5), shirtMat);
    arm.position.set(ax, 0.28, 0);
    arm.rotation.z = ax > 0 ? -0.18 : 0.18;
    g.add(arm);
  }

  // Head + cozy dark/silver hair cap
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.125, 1), skinMat);
  head.position.y = 0.52;
  head.castShadow = true;
  g.add(head);

  const hair = new THREE.Mesh(new THREE.DodecahedronGeometry(0.128, 0), hairMat);
  hair.position.set(0, 0.56, -0.025);
  hair.scale.set(1, 0.74, 1);
  g.add(hair);

  // Optional woven salakot hat; others wear a cozy stylized hair bun
  if (hasHat) {
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.095, 7), hatMat);
    hat.position.y = 0.64;
    g.add(hat);
  } else {
    const bun = new THREE.Mesh(new THREE.DodecahedronGeometry(0.068, 0), hairMat);
    bun.position.set(0, 0.61, -0.11);
    g.add(bun);
  }

  // Subtle overhead status diamond (coral when evacuating, gold near fiesta/court)
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xe9b44c });
  const statusDot = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), dotMat);
  statusDot.name = "statusDot";
  statusDot.position.y = 1.08;
  statusDot.visible = false;
  g.add(statusDot);

  // Rain umbrella (toggled visible in rain / storm)
  const umb = new THREE.Group();
  umb.name = "umbrella";
  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(0.35, 0.17, 8),
    mats.getSwatch(umbrellaHex, { roughness: 0.55, doubleSide: true })
  );
  canopy.position.y = 0.87;
  umb.add(canopy);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 4), mats.woodMat);
  handle.position.y = 0.67;
  umb.add(handle);
  umb.visible = false;
  g.add(umb);

  return g;
}

export function buildTricycleMesh(mats, colorHex = "#E06D53") {
  const g = new THREE.Group();
  const bodyMat = mats.getSwatch(colorHex, { roughness: 0.55, metalness: 0.15 });
  const tireMat = mats.getSwatch("#34312E", { roughness: 0.92 });
  const trimMat = mats.trimMat;

  // Main motorcycle chassis (aligned facing +Z so atan2(dx, dy) points forward!)
  addBox(g, 0.22, 0.26, 0.78, mats.drainBoxMat, -0.22, 0.26, 0, true, false);
  // Handlebars & warm glowing headlight
  addBox(g, 0.36, 0.05, 0.06, trimMat, -0.22, 0.48, 0.22, false, false);
  addBox(g, 0.13, 0.11, 0.08, mats.lampGlowMat, -0.22, 0.38, 0.4, false, false);

  // Cute covered sidecar cabin on the right side
  addBox(g, 0.46, 0.36, 0.68, bodyMat, 0.18, 0.3, -0.02, true, true);
  // Sidecar slanted roof canopy + twin slender corner posts
  for (const pz of [-0.3, 0.26]) {
    addBox(g, 0.04, 0.36, 0.04, trimMat, 0.36, 0.62, pz, false, false);
    addBox(g, 0.04, 0.36, 0.04, trimMat, -0.18, 0.62, pz, false, false);
  }
  const roof = addBox(g, 0.68, 0.06, 0.78, trimMat, 0.08, 0.8, -0.02, true, false);
  roof.rotation.x = 0.05;

  // 3 dark rubber wheels
  for (const [wx, wz] of [[-0.22, 0.3], [-0.22, -0.28], [0.39, -0.02]]) {
    const wh = addCyl(g, 0.13, 0.13, 0.08, 8, tireMat, wx, 0.13, wz, false);
    wh.rotation.z = Math.PI / 2;
  }

  return g;
}
