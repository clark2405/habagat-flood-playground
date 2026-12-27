/* ─────────────────────────────────────────────────────────────
   HABAGAT 3D — Procedural Parametric 3D Asset Factory
   Builds low-poly Filipino barangay architecture, flood-defense
   infrastructure, civic props, and animated residents at world
   scale (1 cell ≈ 4 m; 1-storey house ≈ 2.2–2.6u wide).
   ───────────────────────────────────────────────────────────── */

import * as THREE from "three";
import { applyPuffNormals, buildCurvedFrondGeo } from "./foliageFactory";

const TEX_MAP_CONFIG = {
  plaster: (lib) => (lib.plasterMap ? { map: lib.plasterMap } : null),
  tile: (lib) => (lib.tileRoofMap ? { map: lib.tileRoofMap, bumpMap: lib.tileRoofBump, bumpScale: 0.11 } : null),
  corrugated: (lib) => (lib.corrugatedMap ? { map: lib.corrugatedMap, bumpMap: lib.corrugatedBump, bumpScale: 0.05 } : null),
  thatch: (lib) => (lib.thatchMap ? { map: lib.thatchMap, bumpMap: lib.thatchBump, bumpScale: 0.08 } : null),
  sawali: (lib) => (lib.sawaliMap ? { map: lib.sawaliMap } : null),
  stone: (lib) => (lib.stoneQuayMap ? { map: lib.stoneQuayMap, bumpMap: lib.stoneQuayBump, bumpScale: 0.07 } : null),
  timber: (lib) => (lib.timberPlankMap ? { map: lib.timberPlankMap, bumpMap: lib.timberPlankBump, bumpScale: 0.05 } : null),
};

export function createSwatchMaterialGetter(cache, defaults = {}, texLib = null) {
  return (hex, opts = {}) => {
    const rough = opts.roughness ?? defaults.roughness ?? 0.78;
    const metal = opts.metalness ?? defaults.metalness ?? 0.04;
    const texKey = opts.tex && texLib && TEX_MAP_CONFIG[opts.tex] ? opts.tex : "";
    const key = `${hex}|r${rough}|m${metal}|ds${opts.doubleSide ? 1 : 0}|t${texKey}`;
    if (!cache.has(key)) {
      const matParams = {
        color: new THREE.Color(hex),
        roughness: rough,
        metalness: metal,
        side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      };
      if (texKey) {
        const mapped = TEX_MAP_CONFIG[texKey](texLib);
        if (mapped) Object.assign(matParams, mapped);
      }
      cache.set(key, new THREE.MeshStandardMaterial(matParams));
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

function addPuff(group, rad, mat, x, y, z, sy = 0.84, segs = 10, cast = false) {
  const geo = new THREE.SphereGeometry(rad, segs, Math.max(6, Math.round(segs * 0.8)));
  geo.scale(1, sy, 1);
  applyPuffNormals(geo, new THREE.Vector3(0, -rad * 0.25, 0), 0.78);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

/**
 * True ridge-capped 4-sided hipped roof geometry (never a sharp pyramid point).
 * Generates clean non-shared faces with planar UVs aligned down each roof slope.
 */
function buildTruncatedHipRoofGeo(RW, RD, peakH) {
  const hx = RW / 2;
  const hz = RD / 2;
  const alongX = RW >= RD;
  const ridgeHalf = alongX ? Math.max(0.18, (RW - RD) * 0.52 + 0.16) : Math.max(0.18, (RD - RW) * 0.52 + 0.16);
  const r0 = alongX ? [-ridgeHalf, peakH, 0] : [0, peakH, -ridgeHalf];
  const r1 = alongX ? [ridgeHalf, peakH, 0] : [0, peakH, ridgeHalf];
  const bl = [-hx, 0, -hz];
  const br = [hx, 0, -hz];
  const fr = [hx, 0, hz];
  const fl = [-hx, 0, hz];

  const pos = [];
  const uvs = [];
  const pushTri = (a, b, c, ua, ub, uc) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uvs.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  };

  if (alongX) {
    // Front (+Z) quad slope
    pushTri(fl, fr, r1, [0, 0], [RW * 0.42, 0], [RW * 0.34, RD * 0.38]);
    pushTri(fl, r1, r0, [0, 0], [RW * 0.34, RD * 0.38], [RW * 0.08, RD * 0.38]);
    // Back (-Z) quad slope
    pushTri(br, bl, r0, [0, 0], [RW * 0.42, 0], [RW * 0.34, RD * 0.38]);
    pushTri(br, r0, r1, [0, 0], [RW * 0.34, RD * 0.38], [RW * 0.08, RD * 0.38]);
    // Left (-X) triangle hip
    pushTri(bl, fl, r0, [0, 0], [RD * 0.42, 0], [RD * 0.21, RW * 0.3]);
    // Right (+X) triangle hip
    pushTri(fr, br, r1, [0, 0], [RD * 0.42, 0], [RD * 0.21, RW * 0.3]);
  } else {
    // Right (+X) quad slope
    pushTri(fr, br, r0, [0, 0], [RD * 0.42, 0], [RD * 0.34, RW * 0.38]);
    pushTri(fr, r0, r1, [0, 0], [RD * 0.34, RW * 0.38], [RD * 0.08, RW * 0.38]);
    // Left (-X) quad slope
    pushTri(bl, fl, r1, [0, 0], [RD * 0.42, 0], [RD * 0.34, RW * 0.38]);
    pushTri(bl, r1, r0, [0, 0], [RD * 0.34, RW * 0.38], [RD * 0.08, RW * 0.38]);
    // Front (+Z) triangle hip
    pushTri(fl, fr, r1, [0, 0], [RW * 0.42, 0], [RW * 0.21, RD * 0.3]);
    // Back (-Z) triangle hip
    pushTri(br, bl, r0, [0, 0], [RW * 0.42, 0], [RW * 0.21, RD * 0.3]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return { geo, alongX, ridgeLen: ridgeHalf * 2 };
}

function addChimney(group, W, D, roofBaseY, peakH, wallMat, stoneMat, trimMat) {
  const cx = -W * 0.28;
  const cz = -D * 0.18;
  const chH = peakH * 0.78 + 0.38;
  addBox(group, 0.36, chH, 0.36, stoneMat, cx, roofBaseY + chH / 2 + 0.08, cz);
  addBox(group, 0.46, 0.09, 0.46, trimMat, cx, roofBaseY + chH + 0.12, cz);
  addBox(group, 0.26, 0.08, 0.26, wallMat, cx, roofBaseY + chH + 0.18, cz, false, false);
}

function buildRoof(group, roofStyle, W, D, roofBaseY, roofMat, trimMat, wallMat, mats, floors = 1, buildingStyle = "house", ridgeMat = null, lv = 1, ws = 1.0) {
  const overhang = 0.40;
  const RW = W + overhang * 2;
  const RD = D + overhang * 2;
  const stoneMat = mats.getSwatch("#C8C0B2", { roughness: 0.9, tex: "stone" });

  if (roofStyle === "terrace") {
    addBox(group, RW * 0.98, 0.18, RD * 0.98, stoneMat, 0, roofBaseY + 0.09, 0);
    const pt = 0.12;
    const ph = 0.34;
    addBox(group, RW * 0.98, ph, pt, trimMat, 0, roofBaseY + 0.18 + ph / 2, RD * 0.49 - pt / 2);
    addBox(group, RW * 0.98, ph, pt, trimMat, 0, roofBaseY + 0.18 + ph / 2, -RD * 0.49 + pt / 2);
    addBox(group, pt, ph, RD * 0.98, trimMat, RW * 0.49 - pt / 2, roofBaseY + 0.18 + ph / 2, 0);
    addBox(group, pt, ph, RD * 0.98, trimMat, -RW * 0.49 + pt / 2, roofBaseY + 0.18 + ph / 2, 0);
    // Molded coping cap
    addBox(group, RW + 0.04, 0.06, 0.16, stoneMat, 0, roofBaseY + 0.54, RD * 0.49 - pt / 2, false);
    addBox(group, RW + 0.04, 0.06, 0.16, stoneMat, 0, roofBaseY + 0.54, -RD * 0.49 + pt / 2, false);
    const pW = RW * 0.68;
    const pD = RD * 0.64;
    const pH = 0.94;
    const baseDeck = roofBaseY + 0.18;
    for (const px of [-pW / 2, pW / 2]) {
      for (const pz of [-pD / 2, pD / 2]) {
        addBox(group, 0.09, pH, 0.09, mats.bambooMat, px, baseDeck + pH / 2, pz);
      }
    }
    for (let s = -2; s <= 2; s++) {
      addBox(group, pW + 0.18, 0.06, 0.08, mats.bambooMat, 0, baseDeck + pH + 0.03, (s / 2) * (pD * 0.44), false);
    }
    for (const lx of [-pW * 0.3, 0, pW * 0.3]) {
      addBox(group, 0.13, 0.11, 0.13, mats.lampGlowMat, lx, baseDeck + pH - 0.08, 0, false, false);
    }
    for (const sgn of [-1, 1]) {
      addBox(group, 0.46, 0.24, RD * 0.56, mats.woodMat, sgn * (RW * 0.34), baseDeck + 0.12, 0, false, true);
      for (let b = -1; b <= 1; b++) {
        addPuff(group, 0.19 + (b === 0 ? 0.04 : 0), b === 0 ? mats.leafLightMat : mats.leafMidMat, sgn * (RW * 0.34), baseDeck + 0.34, b * 0.34, 0.82, 8);
      }
    }
    return roofBaseY + pH + 0.22;
  }

  if (roofStyle === "flat") {
    addBox(group, RW * 0.98, 0.18, RD * 0.98, stoneMat, 0, roofBaseY + 0.09, 0);
    const pt = 0.14;
    const ph = 0.32;
    addBox(group, RW * 0.98, ph, pt, trimMat, 0, roofBaseY + 0.18 + ph / 2, RD * 0.49 - pt / 2);
    addBox(group, RW * 0.98, ph, pt, trimMat, 0, roofBaseY + 0.18 + ph / 2, -RD * 0.49 + pt / 2);
    addBox(group, pt, ph, RD * 0.98, trimMat, RW * 0.49 - pt / 2, roofBaseY + 0.18 + ph / 2, 0);
    addBox(group, pt, ph, RD * 0.98, trimMat, -RW * 0.49 + pt / 2, roofBaseY + 0.18 + ph / 2, 0);
    // Molded stone coping lip around entire parapet top
    const capY = roofBaseY + 0.18 + ph + 0.035;
    addBox(group, RW + 0.06, 0.07, pt + 0.08, stoneMat, 0, capY, RD * 0.49 - pt / 2, false);
    addBox(group, RW + 0.06, 0.07, pt + 0.08, stoneMat, 0, capY, -RD * 0.49 + pt / 2, false);
    addBox(group, pt + 0.08, 0.07, RD + 0.06, stoneMat, RW * 0.49 - pt / 2, capY, 0, false);
    addBox(group, pt + 0.08, 0.07, RD + 0.06, stoneMat, -RW * 0.49 + pt / 2, capY, 0, false);
    addBox(group, RW, 0.06, RD, roofMat, 0, roofBaseY + 0.15, 0, false, true);
    return capY + 0.04;
  }

  if (roofStyle === "shed") {
    const slab = addBox(group, RW, 0.13, RD, roofMat, 0, roofBaseY + 0.3, 0);
    slab.rotation.x = 0.19;
    addBox(group, W * 0.99, 0.34, 0.14, wallMat, 0, roofBaseY + 0.24, -D / 2 + 0.07);
    addBox(group, RW + 0.06, 0.11, 0.14, trimMat, 0, roofBaseY + 0.08, RD / 2 - 0.02);
    return roofBaseY + 0.68;
  }

  if (roofStyle === "dutch") {
    const skirtH = 0.56;
    const { geo: sGeo } = buildTruncatedHipRoofGeo(RW, RD, skirtH + 0.35);
    // Clip cleanly by using a flared hip skirt box base + upper ridge gable
    const skirtMesh = new THREE.Mesh(sGeo, roofMat);
    skirtMesh.scale.y = 0.62;
    skirtMesh.position.y = roofBaseY + 0.04;
    skirtMesh.castShadow = true;
    skirtMesh.receiveShadow = true;
    group.add(skirtMesh);
    addBox(group, RW + 0.04, 0.12, RD + 0.04, trimMat, 0, roofBaseY + 0.02, 0);

    const gW = W * 0.7;
    const gD = D * 0.62;
    const peakH = 0.76;
    const gBaseY = roofBaseY + skirtH * 0.88;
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

    const slopeLen = Math.hypot(gD / 2 + 0.18, peakH);
    const ang = Math.atan2(peakH, gD / 2 + 0.18);
    addBox(group, gW + 0.28, 0.11, slopeLen + 0.06, roofMat, 0, gBaseY + peakH / 2, gD / 4 + 0.04).rotation.x = ang;
    addBox(group, gW + 0.28, 0.11, slopeLen + 0.06, roofMat, 0, gBaseY + peakH / 2, -gD / 4 - 0.04).rotation.x = -ang;
    addBox(group, gW + 0.34, 0.12, 0.14, trimMat, 0, gBaseY + peakH + 0.03, 0);
    for (const side of [-1, 1]) {
      addBox(group, 0.07, 0.26, 0.3, trimMat, side * (gW / 2 + 0.03), gBaseY + 0.26, 0, false, false);
    }
    return gBaseY + peakH + 0.12;
  }

  if (roofStyle === "gable") {
    const peakH = Math.min(2.05, Math.max(1.22, D * 0.48));
    const slopeLen = Math.hypot(RD / 2, peakH);
    const angle = Math.atan2(peakH, RD / 2);

    addBox(group, RW + 0.1, 0.14, slopeLen + 0.12, roofMat, 0, roofBaseY + peakH / 2, RD / 4).rotation.x = angle;
    addBox(group, RW + 0.1, 0.14, slopeLen + 0.12, roofMat, 0, roofBaseY + peakH / 2, -RD / 4).rotation.x = -angle;
    // Roof-matched ceramic ridge cap tiles (no bright white stripe!)
    addBox(group, RW + 0.14, 0.16, 0.22, ridgeMat || roofMat, 0, roofBaseY + peakH + 0.04, 0);
    // Subtle cream under-eave fascia soffit visible from below
    addBox(group, RW - 0.06, 0.11, RD - 0.04, trimMat, 0, roofBaseY + 0.03, 0);

    // Slim roof-matched verge tile trims flush along both gable ends
    for (const sx of [-RW / 2 - 0.01, RW / 2 + 0.01]) {
      addBox(group, 0.07, 0.13, slopeLen + 0.12, ridgeMat || roofMat, sx, roofBaseY + peakH / 2, RD / 4, false).rotation.x = angle;
      addBox(group, 0.07, 0.13, slopeLen + 0.12, ridgeMat || roofMat, sx, roofBaseY + peakH / 2, -RD / 4, false).rotation.x = -angle;
    }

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

    if ((lv >= 3 || ws >= 1.24) && floors >= 2 && buildingStyle !== "chapel") {
      addBox(group, 0.88, 0.62, 0.68, wallMat, 0, roofBaseY + peakH * 0.4, RD * 0.25);
      addBox(group, 0.54, 0.38, 0.09, mats.windowLitMat, 0, roofBaseY + peakH * 0.4, RD * 0.25 + 0.33, false, false);
      addBox(group, 1.06, 0.12, 0.82, roofMat, 0, roofBaseY + peakH * 0.4 + 0.34, RD * 0.25);
    }
    if (buildingStyle === "house" || buildingStyle === "bahay_bato" || buildingStyle === "bahay_villa") {
      addChimney(group, W, D, roofBaseY, peakH, wallMat, stoneMat, trimMat);
    }
    return roofBaseY + peakH + 0.12;
  }

  // Nipa default: flared two-tier layered thatch roof + projecting bamboo ridge pole
  if (buildingStyle === "nipa") {
    const lowH = 0.62;
    const upperH = 0.78;
    const { geo: lowGeo } = buildTruncatedHipRoofGeo(RW + 0.18, RD + 0.18, lowH + 0.25);
    const lowerSkirt = new THREE.Mesh(lowGeo, roofMat);
    lowerSkirt.scale.y = 0.72;
    lowerSkirt.position.y = roofBaseY + 0.02;
    lowerSkirt.castShadow = true;
    lowerSkirt.receiveShadow = true;
    group.add(lowerSkirt);
    addBox(group, RW + 0.22, 0.1, RD + 0.22, mats.bambooMat, 0, roofBaseY + 0.02, 0);

    const { geo: topGeo, alongX, ridgeLen } = buildTruncatedHipRoofGeo(RW * 0.8, RD * 0.8, upperH);
    const topCap = new THREE.Mesh(topGeo, roofMat);
    topCap.position.y = roofBaseY + lowH * 0.74;
    topCap.castShadow = true;
    topCap.receiveShadow = true;
    group.add(topCap);

    const ridgeY = roofBaseY + lowH * 0.74 + upperH + 0.02;
    const poleW = alongX ? ridgeLen + 0.46 : 0.12;
    const poleD = alongX ? 0.12 : ridgeLen + 0.46;
    addBox(group, poleW, 0.12, poleD, mats.bambooMat, 0, ridgeY, 0, false, false);
    // Crossed bamboo finial ears at ridge ends
    const off = ridgeLen / 2 + 0.06;
    for (const sgn of [-1, 1]) {
      const ear = addBox(group, 0.06, 0.28, 0.06, mats.bambooMat, alongX ? sgn * off : 0, ridgeY + 0.1, alongX ? 0 : sgn * off, false, false);
      if (alongX) ear.rotation.x = sgn * 0.45;
      else ear.rotation.z = sgn * 0.45;
    }
    return ridgeY + 0.16;
  }

  // Default: TRUE ridge-capped hipped roof with roof-matched ceramic ridge & subtle soffit
  const peakH = Math.min(2.05, Math.max(1.22, Math.min(W, D) * 0.48));
  const { geo, alongX, ridgeLen } = buildTruncatedHipRoofGeo(RW, RD, peakH);
  const roof = new THREE.Mesh(geo, roofMat);
  roof.position.y = roofBaseY + 0.09;
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);
  // Subtle cream under-eave fascia eaves lip
  addBox(group, RW - 0.06, 0.11, RD - 0.04, trimMat, 0, roofBaseY + 0.03, 0);
  // Horizontal ceramic ridge beam cap
  addBox(group, alongX ? ridgeLen + 0.2 : 0.22, 0.16, alongX ? 0.22 : ridgeLen + 0.2, ridgeMat || roofMat, 0, roofBaseY + peakH + 0.11, 0, false, false);

  if (buildingStyle === "house" || buildingStyle === "bahay_bato" || buildingStyle === "bahay_villa") {
    addChimney(group, W, D, roofBaseY, peakH, wallMat, stoneMat, trimMat);
  }
  if ((lv >= 3 || ws >= 1.24) && floors >= 2 && buildingStyle !== "chapel") {
    addBox(group, 0.86, 0.58, 0.66, wallMat, 0.2, roofBaseY + peakH * 0.4, RD * 0.24);
    addBox(group, 0.52, 0.36, 0.09, mats.windowLitMat, 0.2, roofBaseY + peakH * 0.4, RD * 0.24 + 0.33, false, false);
    addBox(group, 1.04, 0.12, 0.8, roofMat, 0.2, roofBaseY + peakH * 0.4 + 0.32, RD * 0.24);
  }
  return roofBaseY + peakH + 0.16;
}

function addWindowRow(group, y, W, D, countX, winMat, frameMat, frontSkipCenter = false, shutterMat = null) {
  const stepX = (W - 0.68) / Math.max(1, countX);
  const startX = -((countX - 1) * stepX) / 2;
  const addWindowFrontBack = (wx, zSign) => {
    const zSurf = zSign * (D / 2);
    // Projecting lintel & side jambs framing a recessed dark-teal glass pane
    addBox(group, 0.58, 0.09, 0.12, frameMat, wx, y + 0.27, zSurf + zSign * 0.035, false, false); // lintel
    addBox(group, 0.08, 0.54, 0.09, frameMat, wx - 0.24, y, zSurf + zSign * 0.025, false, false); // left jamb
    addBox(group, 0.08, 0.54, 0.09, frameMat, wx + 0.24, y, zSurf + zSign * 0.025, false, false); // right jamb
    addBox(group, 0.4, 0.46, 0.04, winMat, wx, y, zSurf + zSign * 0.012, false, false); // recessed pane
    // Subtle 3D muntin cross-bars
    addBox(group, 0.028, 0.46, 0.05, frameMat, wx, y, zSurf + zSign * 0.026, false, false);
    addBox(group, 0.4, 0.028, 0.05, frameMat, wx, y + 0.02, zSurf + zSign * 0.026, false, false);
    // Deep projecting sill
    addBox(group, 0.64, 0.075, 0.14, frameMat, wx, y - 0.27, zSurf + zSign * 0.055, false, false);
    if (shutterMat) {
      addBox(group, 0.14, 0.52, 0.08, shutterMat, wx - 0.35, y, zSurf + zSign * 0.042, false, false);
      addBox(group, 0.14, 0.52, 0.08, shutterMat, wx + 0.35, y, zSurf + zSign * 0.042, false, false);
    }
  };
  for (let i = 0; i < countX; i++) {
    const wx = countX === 1 ? 0 : startX + i * stepX;
    if (!(frontSkipCenter && Math.abs(wx) < 0.52)) {
      addWindowFrontBack(wx, 1);
    }
    addWindowFrontBack(wx, -1);
  }
  // Side windows
  const sideCount = Math.max(1, Math.min(2, Math.round(D / 1.5)));
  const stepZ = sideCount === 1 ? 0 : D * 0.44;
  for (let s = 0; s < sideCount; s++) {
    const wz = sideCount === 1 ? 0 : (s === 0 ? -stepZ / 2 : stepZ / 2);
    for (const sgn of [-1, 1]) {
      const xSurf = sgn * (W / 2);
      addBox(group, 0.12, 0.09, 0.56, frameMat, xSurf + sgn * 0.035, y + 0.27, wz, false, false);
      addBox(group, 0.09, 0.54, 0.08, frameMat, xSurf + sgn * 0.025, y, wz - 0.23, false, false);
      addBox(group, 0.09, 0.54, 0.08, frameMat, xSurf + sgn * 0.025, y, wz + 0.23, false, false);
      addBox(group, 0.04, 0.46, 0.38, winMat, xSurf + sgn * 0.012, y, wz, false, false);
      addBox(group, 0.05, 0.46, 0.028, frameMat, xSurf + sgn * 0.026, y, wz, false, false);
      addBox(group, 0.05, 0.028, 0.38, frameMat, xSurf + sgn * 0.026, y + 0.02, wz, false, false);
      addBox(group, 0.14, 0.075, 0.62, frameMat, xSurf + sgn * 0.055, y - 0.27, wz, false, false);
      if (shutterMat) {
        addBox(group, 0.08, 0.52, 0.12, shutterMat, xSurf + sgn * 0.042, y, wz - 0.33, false, false);
        addBox(group, 0.08, 0.52, 0.12, shutterMat, xSurf + sgn * 0.042, y, wz + 0.33, false, false);
      }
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

  const roofTex = style === "nipa"
    ? "thatch"
    : (h.roofStyle === "shed" || style === "store" || style === "evac_gym")
      ? "corrugated"
      : "tile";
  const wallMat = getMat(h.wallColor || "#F3EAD8", {
    roughness: style === "nipa" ? 0.92 : 0.86,
    tex: style === "nipa" ? "sawali" : "plaster",
  });
  const roofMat = getMat(h.roofColor || "#D16A42", {
    roughness: style === "nipa" ? 0.94 : 0.72,
    metalness: style === "nipa" ? 0.02 : 0.04,
    tex: roofTex,
  });
  const ridgeMat =
    roofTex === "tile"
      ? getMat(
          "#" +
            new THREE.Color(h.roofColor || "#D16A42")
              .lerp(new THREE.Color("#F5E6D3"), 0.22)
              .getHexString(),
          { roughness: 0.76, tex: "plaster" }
        )
      : mats.trimMat;
  const accentMat = getMat(h.accentColor || "#4B9B96", { roughness: 0.85, tex: "plaster" });
  const stonePlinthMat = getMat("#D2CABD", { roughness: 0.92, tex: "stone" });
  const timberDeckMat = getMat("#9B724E", { roughness: 0.86, tex: "timber" });
  const winMat = mats.windowLitMat;
  const concrete = stonePlinthMat;
  const bamboo = mats.bambooMat;
  const trim = mats.trimMat;
  const wood = timberDeckMat;

  // Base footprint boosted (~1.42x) for chunky Option C Townscaper diorama presence on 96x64
  let baseW = 3.55;
  let baseD = 3.05;
  let floorH = 1.50;
  if (style === "nipa") { baseW = 3.00; baseD = 2.80; floorH = 1.38; }
  else if (style === "apartment") { baseW = 3.75; baseD = 3.25; floorH = 1.42; }
  else if (style === "store") { baseW = 3.65; baseD = 3.05; floorH = 1.52; }
  else if (style === "panaderya") { baseW = 3.75; baseD = 3.15; floorH = 1.50; }
  else if (style === "hall") { baseW = 4.65; baseD = 3.60; floorH = 1.58; }
  else if (style === "school") { baseW = 5.10; baseD = 3.45; floorH = 1.56; }
  else if (style === "clinic") { baseW = 3.95; baseD = 3.20; floorH = 1.52; }
  else if (style === "chapel") { baseW = 3.55; baseD = 4.35; floorH = 1.75; }
  else if (style === "bahay_bato") { baseW = 4.20; baseD = 3.45; floorH = 1.56; }
  else if (style === "evac_gym") { baseW = 5.60; baseD = 3.95; floorH = 1.78; }
  else if (style === "palengke") { baseW = 5.05; baseD = 3.70; floorH = 1.60; }
  else if (style === "bahay_villa") { baseW = 4.55; baseD = 3.60; floorH = 1.56; }
  else if (style === "lighthouse") { baseW = 3.10; baseD = 3.10; floorH = 1.60; }
  else if (style === "plaza_gazebo") { baseW = 4.30; baseD = 4.30; floorH = 1.52; }
  else if (style === "ferris_wheel") { baseW = 4.75; baseD = 3.35; floorH = 1.40; }

  const W = baseW * ws;
  const D = baseD * (0.9 + ws * 0.1);
  const lv = Math.max(1, Math.min(5, h.upgradeLevel || 1));
  const goldMat = getMat("#E9B44C", { roughness: 0.28, metalness: 0.58 });
  const floorClearanceY = 0.08 + stilts * 0.3 + ((h.addons || []).includes("boat") ? 0.25 : 0);

  // Bespoke Landmarks (exclude from rectangular box-wall/window/roof pipeline)
  if (style === "lighthouse") {
    const stoneMat = getMat("#C8BFB0", { roughness: 0.9, tex: "stone" });
    const stripeA = getMat(h.wallColor || "#FAF5EC", { roughness: 0.76, tex: "plaster" });
    const stripeB = getMat(h.roofColor || "#A94432", { roughness: 0.66, tex: "plaster" });
    const ironMat = getMat("#3B4046", { roughness: 0.45, metalness: 0.48 });
    const plinthH = 0.42 + stilts * 0.25;
    // Octagonal stone bastion foundation extended 0.30u below y=0 for slope grounding
    addCyl(g, 1.5, 1.7, plinthH + 0.3, 8, stoneMat, 0, (plinthH - 0.3) / 2, 0);
    addCyl(g, 1.58, 1.58, 0.12, 8, trim, 0, plinthH + 0.04, 0);
    addBox(g, 0.84, 0.44, 0.54, stoneMat, 0, 0.04, 1.66);
    // Tapered octagonal masonry tower with heritage cream/terracotta bands
    const towerBands = 5;
    const bandH = 0.88 + (floors - 1) * 0.22;
    let cy = plinthH + 0.08;
    for (let i = 0; i < towerBands; i++) {
      const rBot = 0.94 - i * 0.095;
      const rTop = 0.94 - (i + 1) * 0.095;
      addCyl(g, rTop, rBot, bandH, 8, i % 2 === 0 ? stripeA : stripeB, 0, cy + bandH / 2, 0);
      cy += bandH;
    }
    // Arched keeper doorway + porthole windows
    addBox(g, 0.52, 0.76, 0.22, wood, 0, plinthH + 0.42, 0.88, false);
    addBox(g, 0.64, 0.1, 0.28, accentMat, 0, plinthH + 0.82, 0.88, false);
    for (let w = 0; w < 2; w++) {
      addBox(g, 0.24, 0.32, 0.18, winMat, 0, plinthH + 1.52 + w * 1.44, 0.7 - w * 0.14, false, false);
    }
    // Gallery deck + circular dark railing
    addCyl(g, 0.88, 0.74, 0.22, 10, stoneMat, 0, cy + 0.11, 0);
    const rail = new THREE.Mesh(new THREE.TorusGeometry(0.81, 0.04, 5, 16), ironMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = cy + 0.52;
    g.add(rail);
    for (let p = 0; p < 8; p++) {
      const ang = (p / 8) * Math.PI * 2;
      addCyl(g, 0.028, 0.028, 0.36, 4, ironMat, Math.cos(ang) * 0.8, cy + 0.34, Math.sin(ang) * 0.8, false);
    }
    // Glowing glass lantern cupola + crimson dome cap
    const lanternY = cy + 0.6;
    addCyl(g, 0.42, 0.42, 0.72, 10, mats.lampGlowMat, 0, lanternY, 0, false);
    for (let m = 0; m < 4; m++) {
      const a = (m / 4) * Math.PI * 2;
      addBox(g, 0.05, 0.76, 0.05, ironMat, Math.cos(a) * 0.43, lanternY, Math.sin(a) * 0.43, false);
    }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), stripeB);
    dome.position.y = lanternY + 0.34;
    dome.castShadow = true;
    g.add(dome);
    addCyl(g, 0.03, 0.06, 0.52, 6, lv >= 5 ? goldMat : ironMat, 0, lanternY + 0.96, 0);
    if (lv >= 5) {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 6, 16), goldMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = lanternY - 0.36;
      g.add(halo);
    }
    return {
      proto: flattenProp(g),
      roofTopY: lanternY + 1.24,
      floorClearanceY,
      width: 2.75,
      depth: 2.75,
      hasBoat: false,
      hasLightBeam: true,
      beaconY: lanternY,
    };
  }

  if (style === "plaza_gazebo") {
    const plinthH = 0.28 + stilts * 0.2;
    const stoneMat = getMat("#DED5C6", { roughness: 0.88, tex: "stone" });
    const wallM = getMat(h.wallColor || "#F3E8D6", { roughness: 0.78, tex: "plaster" });
    const domeMat = getMat(h.roofColor || "#4A7048", { roughness: 0.62, metalness: 0.08, tex: "tile" });
    // Stepped octagonal heritage plaza plinth grounded 0.30u below y=0
    addCyl(g, 1.9, 2.08, 0.48, 8, stoneMat, 0, -0.06, 0, false);
    addCyl(g, 1.58, 1.68, plinthH, 8, wallM, 0, 0.18 + plinthH / 2, 0);
    const deckY = 0.18 + plinthH;
    // 8 heritage columns + circular balustrade segments
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const cx = Math.cos(ang) * 1.28;
      const cz = Math.sin(ang) * 1.28;
      addCyl(g, 0.085, 0.105, 1.72, 6, trim, cx, deckY + 0.86, cz);
      if (i % 2 === 0) {
        addBox(g, 0.14, 0.14, 0.14, mats.lampGlowMat, cx * 0.84, deckY + 1.56, cz * 0.84, false, false);
      }
      if (i !== 2) {
        const nextAng = ((i + 1) / 8) * Math.PI * 2 + Math.PI / 8;
        const mx = (cx + Math.cos(nextAng) * 1.28) / 2;
        const mz = (cz + Math.sin(nextAng) * 1.28) / 2;
        const seg = addBox(g, 0.94, 0.34, 0.1, wallM, mx, deckY + 0.22, mz, false);
        seg.rotation.y = -((ang + nextAng) / 2) + Math.PI / 2;
      }
    }
    addBox(g, 0.56, 0.65, 0.56, stoneMat, 0, deckY + 0.33, 0);
    addCyl(g, 0.06, 0.18, 1.12, 4, wallM, 0, deckY + 1.16, 0);
    const eavesY = deckY + 1.72;
    addCyl(g, 1.48, 1.62, 0.18, 8, trim, 0, eavesY + 0.09, 0);
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.72, 1.1, 8), domeMat);
    canopy.position.y = eavesY + 0.72;
    canopy.castShadow = true;
    g.add(canopy);
    addCyl(g, 0.24, 0.28, 0.34, 8, mats.lampGlowMat, 0, eavesY + 1.32, 0, false);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.42, 8), lv >= 5 ? goldMat : accentMat);
    cap.position.y = eavesY + 1.66;
    g.add(cap);
    for (const [bx, bz] of [[-1.65, 1.65], [1.65, 1.65], [-1.65, -1.65], [1.65, -1.65]]) {
      addCyl(g, 0.07, 0.09, 0.52, 6, stoneMat, bx, 0.26, bz, false);
      addBox(g, 0.16, 0.12, 0.16, mats.lampGlowMat, bx, 0.56, bz, false, false);
    }
    return {
      proto: flattenProp(g),
      roofTopY: eavesY + 1.9,
      floorClearanceY,
      width: 3.55,
      depth: 3.55,
      hasBoat: false,
    };
  }

  if (style === "ferris_wheel") {
    const deckMat = getMat("#E2D9C9", { roughness: 0.88, tex: "stone" });
    const legMat = getMat(h.roofColor || "#E06D53", { roughness: 0.56, metalness: 0.24, tex: "plaster" });
    const boothWall = getMat(h.wallColor || "#FAF5EC", { roughness: 0.76, tex: "plaster" });
    const wheelCenterY = 3.25;
    // Festive stone plaza base extended 0.28u below y=0
    addBox(g, 4.2, 0.52, 2.9, deckMat, 0, -0.02, 0, false, true);
    for (const side of [-0.62, 0.62]) {
      for (const tilt of [-1, 1]) {
        const leg = addBox(g, 0.16, 3.62, 0.18, legMat, side, 1.72, tilt * 0.72);
        leg.rotation.x = tilt * 0.4;
      }
      addBox(g, 0.18, 0.16, 1.35, accentMat, side, 1.85, 0, false);
    }
    const axle = addCyl(g, 0.22, 0.22, 1.56, 8, lv >= 5 ? goldMat : accentMat, 0, wheelCenterY, 0);
    axle.rotation.x = Math.PI / 2;
    addBox(g, 1.25, 1.05, 0.85, boothWall, -1.25, 0.72, 0.96);
    addBox(g, 1.44, 0.18, 1.04, legMat, -1.25, 1.32, 0.96);
    addBox(g, 0.72, 0.42, 0.08, winMat, -1.25, 0.82, 1.39, false, false);
    for (const px of [0.5, 1.65]) {
      addCyl(g, 0.06, 0.075, 1.65, 6, trim, px, 0.92, 1.15);
    }
    addBox(g, 1.35, 0.16, 0.14, accentMat, 1.075, 1.74, 1.15, false);
    for (const lx of [0.65, 1.075, 1.5]) {
      addBox(g, 0.12, 0.12, 0.12, mats.lampGlowMat, lx, 1.62, 1.15, false, false);
    }
    return {
      proto: flattenProp(g),
      roofTopY: wheelCenterY + 2.35,
      floorClearanceY,
      width: 4.2,
      depth: 2.9,
      hasBoat: false,
      hasFerrisRotor: true,
      wheelCenterY,
    };
  }

  // Foundation / Flood Stilt Clearance: matches sim.js `0.08 + stilts * 0.30`
  const stiltH = stilts === 0 ? 0.22 : 0.18 + stilts * 0.34;
  if (stilts === 0) {
    // Grounded stone plinth extending 0.50u below y=0 + beveled sandstone apron + front doorstep
    addBox(g, W + 0.42, stiltH + 0.50, D + 0.42, stonePlinthMat, 0, (stiltH - 0.50) / 2, 0, false, true);
    addBox(g, W + 0.64, 0.24, D + 0.64, getMat("#DED6C8", { roughness: 0.92, tex: "stone" }), 0, -0.10, 0, false, true);
    if (style !== "evac_gym" && style !== "palengke") {
      addBox(g, 0.98, 0.18, 0.48, stonePlinthMat, 0, stiltH * 0.45, D / 2 + 0.36, false, true);
    }
  } else {
    const colMat = style === "nipa" ? bamboo : stonePlinthMat;
    const colsX = W > 2.8 ? [-W * 0.42, 0, W * 0.42] : [-W * 0.39, W * 0.39];
    const colsZ = [-D * 0.38, D * 0.38];
    for (const sx of colsX) {
      for (const sz of colsZ) {
        if (style === "nipa") {
          addCyl(g, 0.09, 0.125, stiltH + 0.26, 6, colMat, sx, (stiltH - 0.26) / 2, sz);
        } else {
          addBox(g, 0.25, stiltH + 0.26, 0.25, colMat, sx, (stiltH - 0.26) / 2, sz);
        }
      }
    }
    addBox(g, W * 0.84, 0.07, 0.07, style === "nipa" ? bamboo : accentMat, 0, stiltH * 0.52, D * 0.38, false);
    addBox(g, W * 0.84, 0.07, 0.07, style === "nipa" ? bamboo : accentMat, 0, stiltH * 0.52, -D * 0.38, false);
    // Elevated deck slab
    addBox(g, W + 0.34, 0.14, D + 0.36, style === "nipa" ? timberDeckMat : stonePlinthMat, 0, stiltH + 0.05, 0);
    // Front access steps down to the yard
    const steps = Math.max(2, Math.round(stiltH / 0.24));
    for (let s = 0; s < steps; s++) {
      const t = (s + 0.5) / steps;
      const stepY = stiltH * (1 - t) + 0.04;
      const stepZ = D / 2 + 0.24 + t * 0.54;
      addBox(g, 0.72, 0.09, 0.19, style === "nipa" ? timberDeckMat : stonePlinthMat, 0, stepY, stepZ, true, true);
    }
    if (stilts >= 2) {
      for (const rx of [-0.36, 0.36]) {
        addBox(g, 0.06, 0.45, 0.06, accentMat, rx, stiltH + 0.32, D / 2 + 0.18, false);
      }
    }
  }

  const baseY = stiltH + (stilts > 0 ? 0.12 : 0);
  const bodyH = floors * floorH;
  if (style === "bahay_bato") {
    const stoneH = floorH;
    const stoneMat = getMat("#C2B9AA", { roughness: 0.92, tex: "stone" });
    const stoneTrim = getMat("#92897B", { roughness: 0.9, tex: "stone" });
    addBox(g, W, stoneH, D, stoneMat, 0, baseY + stoneH / 2, 0);
    addBox(g, W + 0.1, 0.14, D + 0.1, stoneTrim, 0, baseY + stoneH, 0, false, true);
    if (floors > 1) {
      const upperH = bodyH - stoneH;
      addBox(g, W + 0.34, upperH, D + 0.34, wallMat, 0, baseY + stoneH + upperH / 2, 0);
    }
    addBox(g, 0.96, 0.98, 0.1, accentMat, 0, baseY + 0.49, D / 2 + 0.03, false, false);
    addBox(g, 0.76, 0.88, 0.12, timberDeckMat, 0, baseY + 0.44, D / 2 + 0.04, false, false);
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
    addBox(g, W + 0.14, 0.14, D + 0.14, getMat("#DDD0BC", { roughness: 0.88, tex: "stone" }), 0, baseY + 0.07, 0, false, true);
    const backH = Math.min(bodyH, 0.95);
    addBox(g, W, backH, 0.18, wallMat, 0, baseY + backH / 2, -D / 2 + 0.1);
    for (const cx of [-W / 2 + 0.16, -W * 0.18, W * 0.18, W / 2 - 0.16]) {
      for (const cz of [-D / 2 + 0.16, D / 2 - 0.16]) {
        addBox(g, 0.16, bodyH, 0.16, concrete, cx, baseY + bodyH / 2, cz);
      }
    }
    const crateColors = ["#D9442B", "#E9B44C", "#5D8F54", "#E06D53"];
    const tableXs = [-W * 0.28, -W * 0.09, W * 0.09, W * 0.28];
    tableXs.forEach((tx, idx) => {
      const tz = idx % 2 === 0 ? D * 0.14 : -D * 0.16;
      addBox(g, 0.62, 0.38, 0.56, wood, tx, baseY + 0.33, tz);
      addBox(g, 0.26, 0.16, 0.26, getMat(crateColors[idx % crateColors.length]), tx - 0.13, baseY + 0.6, tz, false);
      addBox(g, 0.24, 0.14, 0.24, getMat(crateColors[(idx + 1) % crateColors.length]), tx + 0.14, baseY + 0.59, tz, false);
    });
    const flapStripes = 6;
    const stripeW = (W + 0.22) / flapStripes;
    for (let s = 0; s < flapStripes; s++) {
      const sx = -W / 2 - 0.11 + (s + 0.5) * stripeW;
      const flapMat = s % 2 === 0 ? accentMat : trim;
      const frontFlap = addBox(g, stripeW, 0.06, 0.52, flapMat, sx, baseY + bodyH - 0.08, D / 2 + 0.2, false);
      frontFlap.rotation.x = 0.28;
    }
    for (const lx of [-W * 0.28, 0, W * 0.28]) {
      addBox(g, 0.2, 0.16, 0.2, mats.lampGlowMat, lx, baseY + bodyH - 0.22, D * 0.08, false, false);
    }
  } else if (style === "bahay_villa") {
    const groundH = floorH;
    const stoneMat = getMat("#CFC5B4", { roughness: 0.9, tex: "stone" });
    addBox(g, W + 0.18, 0.2, D + 0.18, stoneMat, 0, baseY + 0.1, 0, false, true);
    addBox(g, W, groundH, D - 0.42, wallMat, 0, baseY + groundH / 2, -0.21);
    for (const px of [-W * 0.44, -W * 0.18, W * 0.18, W * 0.44]) {
      addCyl(g, 0.1, 0.12, groundH, 6, trim, px, baseY + groundH / 2, D / 2 - 0.1);
    }
    addBox(g, W + 0.14, 0.16, 0.26, accentMat, 0, baseY + groundH - 0.08, D / 2 - 0.1, false);
    for (const cx of [-W * 0.31, W * 0.31]) {
      addCyl(g, 0.14, 0.1, 0.24, 6, getMat("#D87A56", { roughness: 0.85 }), cx, baseY + 0.22, D / 2 + 0.08, false);
      addPuff(g, 0.2, mats.leafLightMat, cx, baseY + 0.44, D / 2 + 0.08, 0.85, 8);
    }
    if (floors > 1) {
      const upperH = bodyH - groundH;
      addBox(g, W + 0.26, upperH, D + 0.22, wallMat, 0, baseY + groundH + upperH / 2, 0);
      addBox(g, W + 0.32, 0.12, D + 0.28, trim, 0, baseY + groundH, 0, false, true);
    }
  } else {
    addBox(g, W, bodyH, D, wallMat, 0, baseY + bodyH / 2, 0);
  }

  if (style !== "evac_gym" && style !== "palengke") {
    const cornerMat = style === "nipa" ? bamboo : trim;
    for (const cx of [-W / 2 + 0.03, W / 2 - 0.03]) {
      for (const cz of [-D / 2 + 0.03, D / 2 - 0.03]) {
        addBox(g, 0.11, bodyH + 0.02, 0.11, cornerMat, cx, baseY + bodyH / 2, cz, false, true);
      }
    }
    addBox(g, W + 0.1, 0.18, D + 0.1, cornerMat, 0, baseY + 0.09, 0, false, true);

    const balconyStyle = h.balconyStyle || "none";
    const railMat = style === "nipa" ? bamboo : timberDeckMat;
    const addBalustrade = (bx, by, bz, len, alongX = true) => {
      if (alongX) {
        addBox(g, len, 0.08, 0.08, railMat, bx, by + 0.42, bz, false);
        const posts = Math.max(2, Math.round(len / 0.46));
        for (let p = 0; p <= posts; p++) {
          const px = bx - len / 2 + (p / posts) * len;
          addBox(g, 0.06, 0.42, 0.06, railMat, px, by + 0.21, bz, false);
        }
      } else {
        addBox(g, 0.08, 0.08, len, railMat, bx, by + 0.42, bz, false);
        const posts = Math.max(2, Math.round(len / 0.46));
        for (let p = 0; p <= posts; p++) {
          const pz = bz - len / 2 + (p / posts) * len;
          addBox(g, 0.06, 0.42, 0.06, railMat, bx, by + 0.21, pz, false);
        }
      }
    };

    if (floors === 1 && balconyStyle === "wrap") {
      const deckW = W + 0.44;
      addBox(g, deckW, 0.09, 0.62, style === "nipa" ? bamboo : wood, 0, baseY + 0.02, D / 2 + 0.3);
      addBalustrade(-deckW * 0.3, baseY + 0.05, D / 2 + 0.58, deckW * 0.32, true);
      addBalustrade(deckW * 0.3, baseY + 0.05, D / 2 + 0.58, deckW * 0.32, true);
      for (const sgn of [-1, 1]) {
        addBox(g, 0.08, floorH * 0.9, 0.08, railMat, sgn * (deckW / 2 - 0.06), baseY + floorH * 0.45, D / 2 + 0.56, false);
      }
    }

    for (let f = 1; f < floors; f++) {
      const fy = baseY + f * floorH;
      const fw = style === "bahay_bato" ? W + 0.34 : W;
      const fd = style === "bahay_bato" ? D + 0.34 : D;
      addBox(g, fw + 0.14, 0.12, fd + 0.14, trim, 0, fy, 0, false, true);

      if (balconyStyle === "front") {
        const bw = fw * 0.72;
        addBox(g, bw, 0.12, 0.66, wood, 0, fy + 0.02, fd / 2 + 0.32);
        addBalustrade(0, fy + 0.06, fd / 2 + 0.62, bw, true);
        addBalustrade(-bw / 2, fy + 0.06, fd / 2 + 0.32, 0.62, false);
        addBalustrade(bw / 2, fy + 0.06, fd / 2 + 0.32, 0.62, false);
        // Terracotta flower boxes tucked on warm cedar balcony
        addBox(g, 0.56, 0.18, 0.2, mats.getSwatch("#D16A42", { roughness: 0.88 }), bw * 0.26, fy + 0.16, fd / 2 + 0.58, false);
        addPuff(g, 0.15, mats.leafLightMat, bw * 0.26 - 0.1, fy + 0.34, fd / 2 + 0.58, 0.82, 7);
        addPuff(g, 0.13, mats.leafMidMat, bw * 0.26 + 0.12, fy + 0.32, fd / 2 + 0.58, 0.82, 7);
      } else if (balconyStyle === "wrap") {
        const ext = 0.60;
        addBox(g, fw + ext * 2, 0.12, ext, wood, 0, fy + 0.02, fd / 2 + ext / 2);
        addBox(g, ext, 0.12, fd + ext * 2, wood, -fw / 2 - ext / 2, fy + 0.02, 0);
        addBox(g, ext, 0.12, fd + ext * 2, wood, fw / 2 + ext / 2, fy + 0.02, 0);
        addBalustrade(0, fy + 0.06, fd / 2 + ext - 0.05, fw + ext * 2, true);
        addBalustrade(-fw / 2 - ext + 0.05, fy + 0.06, 0, fd + ext * 2, false);
        addBalustrade(fw / 2 + ext - 0.05, fy + 0.06, 0, fd + ext * 2, false);
        for (const px of [-fw / 2 - ext + 0.09, fw / 2 + ext - 0.09]) {
          addBox(g, 0.09, floorH * 0.96, 0.09, railMat, px, fy + floorH * 0.48, fd / 2 + ext - 0.09, false);
          addBox(g, 0.12, 0.12, 0.12, mats.lampGlowMat, px, fy + floorH - 0.16, fd / 2 + ext - 0.09, false, false);
        }
      } else if (balconyStyle === "juliet") {
        const jw = fw * 0.72;
        addBalustrade(0, fy + 0.12, fd / 2 + 0.18, jw, true);
        addBox(g, 0.56, 0.16, 0.16, mats.getSwatch("#D16A42", { roughness: 0.88 }), 0, fy + 0.16, fd / 2 + 0.16, false);
        addPuff(g, 0.14, mats.leafLightMat, 0, fy + 0.32, fd / 2 + 0.16, 0.82, 7);
      }
    }

    // Recessed paneled timber front door with jambs, lintel & doorstep canopy hood
    if (style !== "bahay_bato") {
      const zSurf = D / 2;
      addBox(g, 0.74, 0.09, 0.13, cornerMat, 0, baseY + 0.93, zSurf + 0.035, false, false);
      addBox(g, 0.09, 0.92, 0.11, cornerMat, -0.31, baseY + 0.46, zSurf + 0.03, false, false);
      addBox(g, 0.09, 0.92, 0.11, cornerMat, 0.31, baseY + 0.46, zSurf + 0.03, false, false);
      addBox(g, 0.54, 0.88, 0.06, timberDeckMat, 0, baseY + 0.44, zSurf + 0.015, false, false);
      // Raised door panel accent + brass knob
      addBox(g, 0.34, 0.32, 0.03, getMat("#7E5A3B", { roughness: 0.78 }), 0, baseY + 0.62, zSurf + 0.04, false, false);
      addBox(g, 0.06, 0.06, 0.06, mats.getSwatch("#F4B942"), 0.16, baseY + 0.43, zSurf + 0.065, false, false);
      // Charming overhanging doorstep canopy hood
      const hood = addBox(g, 0.88, 0.08, 0.38, accentMat, 0, baseY + 1.01, zSurf + 0.19, true, false);
      hood.rotation.x = 0.22;
    }
    if (W >= 2.0) {
      addCyl(g, 0.13, 0.1, 0.2, 7, mats.getSwatch("#D87A56", { roughness: 0.85 }), -0.64, baseY + 0.1, D / 2 + 0.24, false);
      addPuff(g, 0.17, mats.leafLightMat, -0.64, baseY + 0.29, D / 2 + 0.24, 0.86, 8);
    }

    const useShutters = style === "house" || style === "nipa" || style === "store" || style === "panaderya" || style === "chapel" || style === "school" || style === "bahay_bato" || style === "bahay_villa";
    const winCount = W >= 3.2 ? 4 : W >= 2.35 ? 3 : 2;
    for (let f = 0; f < floors; f++) {
      const wy = baseY + f * floorH + floorH * 0.54;
      const winW = style === "bahay_bato" && f >= 1 ? W + 0.34 : W;
      const winD = style === "bahay_bato" && f >= 1 ? D + 0.34 : D;
      addWindowRow(g, wy, winW, winD, winCount, winMat, style === "bahay_bato" && f >= 1 ? accentMat : cornerMat, f === 0, useShutters ? accentMat : null);
      if (style === "bahay_bato" && f >= 1) {
        addBox(g, winW * 0.9, 0.18, 0.08, accentMat, 0, wy - 0.34, winD / 2 + 0.02, false, false);
        addBox(g, winW * 0.9, 0.18, 0.08, accentMat, 0, wy - 0.34, -winD / 2 - 0.02, false, false);
      }
    }
  }

  // Architectural style signatures
  if (style === "store") {
    addBox(g, W * 0.8, 0.09, 0.36, wood, 0, baseY + 0.56, D / 2 + 0.2);
    addBox(g, W * 0.9, 0.24, 0.08, accentMat, 0, baseY + bodyH - 0.12, D / 2 + 0.12);
    addBox(g, 0.86, 0.28, 0.06, mats.getSwatch("#F4B942"), -W * 0.2, baseY + bodyH - 0.14, D / 2 + 0.17);
  } else if (style === "panaderya") {
    // Glowing bakery showcase window + wooden pastry counter + golden pandesal baskets
    addBox(g, W * 0.44, 0.72, 0.12, mats.lampGlowMat, -W * 0.18, baseY + 0.76, D / 2 + 0.05, false, false);
    addBox(g, W * 0.52, 0.11, 0.46, wood, -W * 0.18, baseY + 0.46, D / 2 + 0.24, true, true);
    const bunMat = mats.getSwatch("#D99B4E", { roughness: 0.86 });
    for (const bx of [-0.52, -0.18, 0.16]) {
      addBox(g, 0.24, 0.09, 0.22, getMat("#A8784C", { roughness: 0.88, tex: "timber" }), -W * 0.18 + bx * 0.7, baseY + 0.55, D / 2 + 0.26, false);
      addPuff(g, 0.09, bunMat, -W * 0.18 + bx * 0.7, baseY + 0.62, D / 2 + 0.26, 0.75, 6);
    }
    // Striped coral & cream bakery awning
    const awningZ = D / 2 + 0.44;
    const awnY = baseY + 1.24;
    for (let s = 0; s < 5; s++) {
      const sx = -W * 0.36 + s * (W * 0.18);
      const st = addBox(g, W * 0.185, 0.06, 0.72, getMat(s % 2 === 0 ? "#DF7447" : "#FAF5EC", { roughness: 0.78 }), sx, awnY, awningZ, true, false);
      st.rotation.x = 0.28;
    }
    // Timber PANADERYA fascia signboard above awning
    addBox(g, W * 0.68, 0.30, 0.09, wood, 0, baseY + 1.56, D / 2 + 0.11, true, false);
    addBox(g, W * 0.58, 0.18, 0.11, mats.getSwatch("#E9B44C"), 0, baseY + 1.56, D / 2 + 0.13, false, false);
    // Brick clay oven chimney rising above roofline on +X side
    const brickMat = getMat("#B85F42", { roughness: 0.9, tex: "stone" });
    const chimH = bodyH + 1.35;
    addBox(g, 0.52, chimH, 0.52, brickMat, W / 2 - 0.18, baseY + chimH / 2, -0.22, true, true);
    addBox(g, 0.64, 0.14, 0.64, stonePlinthMat, W / 2 - 0.18, baseY + chimH + 0.06, -0.22, true, true);
  } else if (style === "hall") {
    addBox(g, W * 0.64, 0.12, 0.72, accentMat, 0, baseY + Math.min(bodyH, 1.38), D / 2 + 0.34);
    for (const px of [-W * 0.26, W * 0.26]) {
      addCyl(g, 0.09, 0.11, Math.min(bodyH, 1.38), 6, trim, px, baseY + Math.min(bodyH, 1.38) / 2, D / 2 + 0.62);
    }
    addBox(g, W * 0.56, 0.24, 0.06, accentMat, 0, baseY + Math.min(bodyH, 1.38) + 0.16, D / 2 + 0.66);
    addCyl(g, 0.04, 0.05, 3.2, 5, trim, -W / 2 - 0.3, 1.6, D / 2 + 0.25);
    addBox(g, 0.72, 0.42, 0.04, mats.warningFlagMat, -W / 2 + 0.06, 2.95, D / 2 + 0.25, false);
  } else if (style === "school") {
    addBox(g, W + 0.06, 0.18, D + 0.06, accentMat, 0, baseY + 0.24, 0, false, false);
    addBox(g, W * 0.55, 0.26, 0.06, mats.getSwatch("#F4B942"), 0, baseY + bodyH - 0.16, D / 2 + 0.05, false);
    addCyl(g, 0.04, 0.05, 3.3, 5, trim, W / 2 + 0.35, 1.65, D / 2 + 0.2);
    addBox(g, 0.72, 0.4, 0.04, mats.getSwatch("#4A90E2"), W / 2 + 0.71, 3.05, D / 2 + 0.2, false);
  } else if (style === "clinic") {
    addBox(g, W + 0.08, 0.16, D + 0.08, accentMat, 0, baseY + bodyH - 0.12, 0, false, false);
    const crossMat = mats.getSwatch("#D9442B");
    addBox(g, 0.62, 0.62, 0.07, trim, 0, baseY + bodyH + 0.45, D / 2 + 0.02, false);
    addBox(g, 0.16, 0.46, 0.09, crossMat, 0, baseY + bodyH + 0.45, D / 2 + 0.04, false);
    addBox(g, 0.46, 0.16, 0.09, crossMat, 0, baseY + bodyH + 0.45, D / 2 + 0.04, false);
  } else if (style === "chapel") {
    const stoneTrim = mats.getSwatch("#CFC7B8", { roughness: 0.9, tex: "stone" });
    const goldCross = mats.getSwatch("#E5B34A", { roughness: 0.35, metalness: 0.55 });
    const zF = D / 2;
    // Arched stone-framed wooden front portal
    addBox(g, 1.32, 1.32, 0.22, stoneTrim, 0, baseY + 0.66, zF + 0.06, true, true);
    const archTop = addCyl(g, 0.66, 0.66, 0.24, 12, stoneTrim, 0, baseY + 1.32, zF + 0.06, true);
    archTop.rotation.x = Math.PI / 2;
    addBox(g, 0.92, 1.18, 0.26, timberDeckMat, 0, baseY + 0.59, zF + 0.07, false, false);
    const doorArch = addCyl(g, 0.46, 0.46, 0.27, 12, timberDeckMat, 0, baseY + 1.18, zF + 0.07, false);
    doorArch.rotation.x = Math.PI / 2;
    // Circular rose window above portal
    const roseFrame = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 6, 16), stoneTrim);
    roseFrame.position.set(0, baseY + bodyH + 0.35, zF + 0.09);
    g.add(roseFrame);
    const roseGlass = addCyl(g, 0.28, 0.28, 0.08, 12, winMat, 0, baseY + bodyH + 0.35, zF + 0.06, false);
    roseGlass.rotation.x = Math.PI / 2;
    // Tall whitewashed square bell tower rising above front gable
    const tW = 1.24;
    const tZ = zF - 0.52;
    const tBase = baseY + bodyH + 0.35;
    const tH = 2.65;
    addBox(g, tW, tH, tW, wallMat, 0, tBase + tH / 2, tZ);
    addBox(g, tW + 0.16, 0.14, tW + 0.16, trim, 0, tBase + tH - 0.06, tZ, false, true);
    // Arched belfry openings on all 4 sides
    addBox(g, 0.54, 0.72, tW + 0.08, mats.getSwatch("#2F3840", { roughness: 0.7 }), 0, tBase + tH * 0.62, tZ, false);
    addBox(g, tW + 0.08, 0.72, 0.54, mats.getSwatch("#2F3840", { roughness: 0.7 }), 0, tBase + tH * 0.62, tZ, false);
    addCyl(g, 0.08, 0.16, 0.26, 8, goldCross, 0, tBase + tH * 0.60, tZ, false);
    // Steep terracotta pyramidal belfry cap + gold cross finial
    const bCap = new THREE.Mesh(new THREE.ConeGeometry(tW * 0.84, 1.28, 4), roofMat);
    bCap.position.set(0, tBase + tH + 0.64, tZ);
    bCap.rotation.y = Math.PI / 4;
    bCap.castShadow = true;
    g.add(bCap);
    addBox(g, 0.1, 0.82, 0.1, goldCross, 0, tBase + tH + 1.56, tZ, false);
    addBox(g, 0.5, 0.1, 0.1, goldCross, 0, tBase + tH + 1.72, tZ, false);
  } else if (style === "evac_gym") {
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
    roofTopY = buildRoof(g, h.roofStyle || "hipped", roofW, roofD, roofBaseY, roofMat, trim, wallMat, mats, floors, style, ridgeMat, lv, ws);
  }

  const addons = h.addons || [];
  if (addons.includes("awning") && style !== "chapel") {
    // Option C striped cloth market awning (6 alternating cream & accent panels + hanging valence)
    const awningY = baseY + Math.min(1.18, floorH * 0.82);
    const awW = Math.min(W * 0.86, 3.15);
    const awD = 0.88;
    const stripes = 6;
    const sw = awW / stripes;
    const creamCloth = mats.getSwatch("#F8F3E8", { roughness: 0.92 });
    const stripeCloth = mats.getSwatch(h.accentColor || "#4B9B96", { roughness: 0.92 });
    for (let s = 0; s < stripes; s++) {
      const sx = -awW / 2 + (s + 0.5) * sw;
      const matS = s % 2 === 0 ? stripeCloth : creamCloth;
      const p = addBox(g, sw, 0.06, awD, matS, sx, awningY, D / 2 + awD * 0.48, true, true);
      p.rotation.x = 0.36;
      // Scalloped hanging front valence flap
      addBox(g, sw, 0.18, 0.05, matS, sx, awningY - 0.22, D / 2 + awD * 0.90, false, false);
    }
    // Slim wooden side brackets
    for (const bx of [-awW / 2 + 0.06, awW / 2 - 0.06]) {
      addBox(g, 0.06, 0.06, awD * 0.82, wood, bx, awningY - 0.12, D / 2 + awD * 0.38, false, false);
    }
    addBox(g, 0.16, 0.14, 0.16, mats.lampGlowMat, 0, awningY - 0.18, D / 2 + 0.56, false, false);
  }

  if (addons.includes("solar")) {
    const panelMat = mats.getSwatch("#1F3A52", { roughness: 0.2, metalness: 0.55 });
    const py = h.roofStyle === "flat" ? roofBaseY + 0.34 : roofBaseY + (roofTopY - roofBaseY) * 0.55;
    const pz = h.roofStyle === "flat" ? 0 : D * 0.22;
    const panel = addBox(g, Math.min(1.6, W * 0.62), 0.06, 0.82, panelMat, 0, py, pz);
    if (h.roofStyle !== "flat") panel.rotation.x = 0.45;
    else panel.rotation.x = 0.28;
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
    const gx = -W / 2 - 0.38;
    addBox(g, 0.46, 0.22, D * 0.72, bamboo, gx, 0.11, 0, false, true);
    for (let i = -1; i <= 1; i++) {
      addPuff(g, 0.25, i === 0 ? mats.leafLightMat : mats.leafMidMat, gx, 0.35, i * 0.46, 0.8, 9, true);
    }
    addPuff(g, 0.085, mats.getSwatch("#F4B942"), gx + 0.08, 0.52, 0.45, 0.9, 6);
    addPuff(g, 0.085, mats.getSwatch("#E85D4A"), gx - 0.06, 0.48, -0.42, 0.9, 6);
  }

  if (addons.includes("parol")) {
    const eaveY = baseY + bodyH - 0.08;
    const xs = W >= 2.6 ? [-W * 0.34, 0, W * 0.34] : [-W * 0.28, W * 0.28];
    xs.forEach((px, idx) => {
      const pCol = idx % 2 === 0 ? "#E06D53" : "#5AA8A4";
      const z = D / 2 + 0.34;
      addBox(g, 0.3, 0.3, 0.08, mats.lampGlowMat, px, eaveY - 0.22, z, false, false);
      const diam = addBox(g, 0.3, 0.3, 0.09, getMat(pCol, { roughness: 0.48 }), px, eaveY - 0.22, z, false, false);
      diam.rotation.z = Math.PI / 4;
      addBox(g, 0.04, 0.2, 0.04, getMat("#E9B44C"), px - 0.08, eaveY - 0.44, z, false, false);
      addBox(g, 0.04, 0.2, 0.04, getMat("#E06D53"), px + 0.08, eaveY - 0.44, z, false, false);
    });
  }

  if (addons.includes("laundry")) {
    const sx = W / 2 + 0.42;
    for (const pz of [-0.55, 0.55]) {
      addCyl(g, 0.035, 0.045, 1.15, 5, bamboo, sx, 0.57, pz, false);
      addCyl(g, 0.13, 0.1, 0.2, 6, getMat("#D87A56", { roughness: 0.85 }), sx, 0.1, pz * 1.32, false);
      addPuff(g, 0.15, getMat("#E8879C", { roughness: 0.8 }), sx, 0.29, pz * 1.32, 0.86, 7);
    }
    addBox(g, 0.025, 0.025, 1.15, mats.drainBoxMat, sx, 1.06, 0, false, false);
    const shirtCols = ["#FAF2E3", "#8BB8D6", "#F0A899", "#F5D78E"];
    shirtCols.forEach((hex, idx) => {
      addBox(g, 0.045, 0.34, 0.22, getMat(hex, { roughness: 0.88 }), sx, 0.86, -0.38 + idx * 0.25, false, false);
    });
  }

  if (addons.includes("roof_sign")) {
    const signY = Math.min(roofTopY - 0.05, roofBaseY + 0.65);
    const signW = Math.min(1.65, W * 0.68);
    addBox(g, 0.06, 0.42, 0.06, mats.drainBoxMat, -signW * 0.36, signY - 0.12, D * 0.36, false);
    addBox(g, 0.06, 0.42, 0.06, mats.drainBoxMat, signW * 0.36, signY - 0.12, D * 0.36, false);
    addBox(g, signW, 0.38, 0.09, accentMat, 0, signY + 0.14, D * 0.36, true, false);
    addBox(g, signW - 0.14, 0.24, 0.11, goldMat, 0, signY + 0.14, D * 0.36, false, false);
    addBox(g, 0.12, 0.08, 0.12, mats.lampGlowMat, -signW * 0.3, signY - 0.07, D * 0.36 + 0.12, false, false);
    addBox(g, 0.12, 0.08, 0.12, mats.lampGlowMat, signW * 0.3, signY - 0.07, D * 0.36 + 0.12, false, false);
  }

  // Handcrafted Townscaper House Variations (wing, timber shed, exterior stairs, archway arcade, stoop bench & barrel)
  if ((style === "house" || style === "store") && stilts === 0) {
    const vHash =
      ((Math.round((h.x || 0) * 13) * 73856093) ^
        (Math.round((h.y || 0) * 17) * 19349663) ^
        ((h.id || 1) * 83492791)) >>>
      0;
    const sideSgn = (vHash & 8) ? 1 : -1;
    const vKind = vHash % 5;
    const barrelMat = getMat("#4A89B8", { roughness: 0.56, metalness: 0.14 });
    const altRoofHex = (h.roofColor || "").toUpperCase() === "#4B9B96" ? "#D16A42" : "#4B9B96";
    const altRoofMat = getMat(altRoofHex, { roughness: 0.72, metalness: 0.04, tex: "tile" });

    if (vKind === 0) {
      // 1-Story Plastered Side Annex Wing
      const wingW = 1.18;
      const wingH = floorH * 0.88;
      const wingD = D * 0.72;
      const wx = sideSgn * (W / 2 + wingW / 2 - 0.06);
      const wz = -0.08;
      addBox(g, wingW + 0.24, stiltH + 0.48, wingD + 0.24, stonePlinthMat, wx, (stiltH - 0.48) / 2, wz, false, true);
      addBox(g, wingW, wingH, wingD, wallMat, wx, baseY + wingH / 2, wz);
      const wRoof = addBox(g, wingW + 0.44, 0.12, wingD + 0.36, altRoofMat, wx + sideSgn * 0.08, baseY + wingH + 0.12, wz);
      wRoof.rotation.z = sideSgn * -0.34;
      // Framed small side window
      addBox(g, 0.09, 0.42, 0.44, trim, wx + sideSgn * (wingW / 2 + 0.02), baseY + wingH * 0.56, wz, false, false);
      addBox(g, 0.11, 0.32, 0.32, winMat, wx + sideSgn * (wingW / 2 + 0.03), baseY + wingH * 0.56, wz, false, false);
    } else if (vKind === 1) {
      // Open Timber Lean-To Veranda & Work Porch with blue rainwater barrel
      const wingW = 1.08;
      const wingD = D * 0.74;
      const wx = sideSgn * (W / 2 + wingW / 2 - 0.04);
      addBox(g, wingW + 0.18, stiltH + 0.42, wingD + 0.2, stonePlinthMat, wx, (stiltH - 0.42) / 2, 0, false, true);
      const postX = wx + sideSgn * (wingW * 0.38);
      for (const pz of [-wingD * 0.38, wingD * 0.38]) {
        addBox(g, 0.1, floorH * 0.86, 0.1, timberDeckMat, postX, baseY + floorH * 0.43, pz);
      }
      const pRoof = addBox(g, wingW + 0.36, 0.1, wingD + 0.3, roofMat, wx + sideSgn * 0.06, baseY + floorH * 0.88, 0);
      pRoof.rotation.z = sideSgn * -0.32;
      addBox(g, 0.34, 0.08, 0.86, timberDeckMat, wx + sideSgn * 0.1, baseY + 0.32, -0.2);
      addCyl(g, 0.17, 0.17, 0.46, 8, barrelMat, wx + sideSgn * 0.08, baseY + 0.23, wingD * 0.24);
    } else if (vKind === 2 && floors >= 2) {
      // Exterior Masonry Side Stairway climbing to a 2nd-floor timber landing door
      const sx = sideSgn * (W / 2 + 0.30);
      const steps = 5;
      for (let s = 0; s < steps; s++) {
        const t = s / (steps - 1);
        const topY = baseY + 0.22 + t * (floorH - 0.16);
        const sz = D * 0.34 - t * (D * 0.56);
        const sh = topY - (-0.42);
        addBox(g, 0.56, sh, 0.42, stonePlinthMat, sx, -0.42 + sh / 2, sz, true, true);
      }
      // Solid plastered outer parapet wall alongside the staircase
      const par = addBox(g, 0.12, 0.52, D * 0.72, wallMat, sx + sideSgn * 0.28, baseY + floorH * 0.62, D * 0.04, true, true);
      par.rotation.x = 0.52;
      // Upper side landing door
      addBox(g, 0.09, 0.84, 0.48, trim, sideSgn * (W / 2 + 0.02), baseY + floorH + 0.42, -D * 0.2, false, false);
      addBox(g, 0.11, 0.78, 0.42, timberDeckMat, sideSgn * (W / 2 + 0.03), baseY + floorH + 0.39, -D * 0.2, false, false);
    } else if (vKind === 3 && style === "house" && floors >= 2) {
      // Ground-Floor Twin Plastered Archway Arcade across front facade
      const arcZ = D / 2 + 0.17;
      for (const px of [-W * 0.34, 0, W * 0.34]) {
        addBox(g, 0.24, floorH * 0.92, 0.34, wallMat, px, baseY + floorH * 0.46, arcZ);
      }
      addBox(g, W * 0.76, 0.24, 0.36, wallMat, 0, baseY + floorH * 0.84, arcZ);
      addBox(g, W * 0.82, 0.09, 0.42, trim, 0, baseY + floorH * 0.97, arcZ, false, true);
      for (const ax of [-W * 0.17, W * 0.17]) {
        for (const cx of [-0.26, 0.26]) {
          addBox(g, 0.18, 0.18, 0.32, wallMat, ax + cx, baseY + floorH * 0.66, arcZ, false, false).rotation.z = Math.PI / 4;
        }
      }
    } else {
      // Cozy Front Stoop Bench & Rain Barrel / terracotta pots
      addBox(g, 0.78, 0.08, 0.28, timberDeckMat, sideSgn * 0.72, baseY + 0.32, D / 2 + 0.26);
      for (const lx of [-0.28, 0.28]) {
        addBox(g, 0.08, 0.32, 0.22, timberDeckMat, sideSgn * 0.72 + lx, baseY + 0.16, D / 2 + 0.26, false);
      }
      addCyl(g, 0.17, 0.17, 0.46, 8, barrelMat, -sideSgn * (W * 0.38), baseY + 0.23, D / 2 + 0.26);
    }
  }

  // SimCity BuildIt-style Upgrade Level Visuals (Lv.2–5)
  if (lv >= 2 && style !== "evac_gym" && style !== "palengke") {
    const fxSpan = Math.min(W * 0.68, 1.8);
    for (const fx of [-fxSpan * 0.5, fxSpan * 0.5]) {
      const boxY = baseY + Math.min(floorH * 0.34, 0.42);
      addBox(g, 0.44, 0.14, 0.18, getMat("#D87A56", { roughness: 0.85 }), fx, boxY, D / 2 + 0.12, false);
      addPuff(g, 0.12, mats.leafLightMat, fx - 0.08, boxY + 0.15, D / 2 + 0.12, 0.84, 7);
      addPuff(g, 0.085, getMat(fx < 0 ? "#E06D53" : "#E9B44C"), fx + 0.08, boxY + 0.16, D / 2 + 0.12, 0.9, 6);
    }
  }

  if (lv >= 4) {
    // Warm architectural cornice uplights on all 4 upper corners
    const upY = baseY + bodyH - 0.18;
    for (const ux of [-W / 2 - 0.03, W / 2 + 0.03]) {
      for (const uz of [-D / 2 - 0.03, D / 2 + 0.03]) {
        addBox(g, 0.13, 0.16, 0.13, mats.lampGlowMat, ux, upY, uz, false, false);
      }
    }
  }

  if (lv >= 5) {
    // Epic Bayanihan Crown cupola + gilded eaves trim band
    addBox(g, W + 0.24, 0.08, D + 0.24, goldMat, 0, roofBaseY + 0.04, 0, false, false);
    const crownY = roofTopY + 0.02;
    addCyl(g, 0.3, 0.36, 0.22, 8, goldMat, 0, crownY + 0.11, 0, false);
    addCyl(g, 0.19, 0.22, 0.22, 8, mats.lampGlowMat, 0, crownY + 0.31, 0, false);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.34, 8), goldMat);
    spire.position.y = crownY + 0.56;
    g.add(spire);
    roofTopY = crownY + 0.72;
  }

  return {
    proto: flattenProp(g),
    roofTopY,
    floorClearanceY,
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
      const rockMat = mats.getSwatch("#9E988C", { roughness: 0.92, tex: "stone" });
      const wireMat = mats.getSwatch("#5C6770", { roughness: 0.5, metalness: 0.45 });
      for (let x = -span / 2 + 0.5; x <= span / 2 - 0.4; x += 1.0) {
        addBox(g, 0.94, h + 0.24, thick, rockMat, x, (h - 0.24) / 2, 0);
        addBox(g, 0.98, 0.06, thick + 0.04, wireMat, x, h * 0.5, 0, false);
        addBox(g, 0.98, 0.06, thick + 0.04, wireMat, x, h, 0, false);
      }
    } else {
      // Clean Townscaper stone seawall quay extending 0.30u below y=0 + dressed coping & bollards
      const stoneMat = getMat("#CCC4B6", { roughness: 0.88, tex: "stone" });
      const bollardMat = getMat("#464C52", { roughness: 0.55, metalness: 0.3 });
      addBox(g, span, h + 0.3, thick, stoneMat, 0, (h - 0.3) / 2, 0);
      addBox(g, span + 0.1, 0.18, thick + 0.26, mats.trimMat, 0, h + 0.05, 0);
      for (let x = -span / 2 + 0.7; x <= span / 2 - 0.5; x += 1.4) {
        addBox(g, 0.26, h * 0.82 + 0.26, thick + 0.34, stoneMat, x, (h * 0.82 - 0.26) / 2, 0.12);
        addCyl(g, 0.08, 0.1, 0.28, 7, bollardMat, x, h + 0.26, -thick * 0.18, false);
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
    const stoneMat = getMat("#CCC4B6", { roughness: 0.88, tex: "stone" });
    addBox(g, 2.25, 0.52, 2.0, stoneMat, 0, 0.0, 0, false, true);
    addBox(g, 1.55, h, 1.4, getMat(boxCol, { roughness: 0.58, metalness: 0.16, tex: "plaster" }), -0.15, 0.26 + h / 2, 0);
    addBox(g, 1.72, 0.14, 1.56, mats.drainBoxMat, -0.15, 0.26 + h + 0.06, 0);
    for (const pz of [-0.32, 0.32]) {
      const p = addCyl(g, 0.14, 0.14, 1.15, 8, mats.drainBoxMat, 0.85, 0.52 + tier * 0.1, pz);
      p.rotation.z = Math.PI / 2;
      addCyl(g, 0.18, 0.18, 0.12, 8, mats.trimMat, 1.38, 0.52 + tier * 0.1, pz, false).rotation.z = Math.PI / 2;
    }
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
    addCyl(g, 0.28, 0.34, 0.54, 6, getMat("#CCC4B6", { roughness: 0.88, tex: "stone" }), 0, 0.03, 0);
    addCyl(g, 0.08, 0.12, h, 6, mats.drainBoxMat, 0, h / 2, 0);
    for (const dir of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.46, 6), accentMat);
      horn.rotation.z = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      horn.position.set(dir * 0.26, h - 0.35, 0);
      g.add(horn);
    }
    const pv = addBox(g, 0.75, 0.05, 0.52, getMat("#1F3A52", { roughness: 0.2, metalness: 0.5 }), 0, h - 0.95, 0.28);
    pv.rotation.x = 0.45;
    addBox(g, 0.7, 0.07, 0.07, mats.drainBoxMat, 0.35, h + 0.02, 0);
    addBox(g, 0.32, 0.16, 0.24, mats.lampGlowMat, 0.68, h - 0.05, 0, false, false);
    return { proto: flattenProp(g), radius: 0.9, hasBeacon: true, beaconY: h + 0.22, hasLamp: true };
  }

  if (el.kind === "footbridge") {
    const stoneMat = getMat("#D2CABD", { roughness: 0.9, tex: "stone" });
    if (el.variant === "bamboo") {
      // Option C graceful 9-segment curved arched dark-oak pedestrian bridge
      const span = 4.2 + lenScale * 2.2;
      const bw = 2.35;
      const archH = 1.05 + (tier - 1) * 0.25;
      const baseDeckY = 1.15;
      const oakMat = getMat(el.color || "#A8784C", { roughness: 0.86, tex: "timber" });
      const railMat = getMat("#845834", { roughness: 0.88, tex: "timber" });
      const segs = 9;
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs - 0.5;
        const t1 = (i + 1) / segs - 0.5;
        const x0 = t0 * span;
        const x1 = t1 * span;
        const y0 = baseDeckY + archH * (1 - 4 * t0 * t0);
        const y1 = baseDeckY + archH * (1 - 4 * t1 * t1);
        const mx = (x0 + x1) / 2;
        const my = (y0 + y1) / 2;
        const len = Math.hypot(x1 - x0, y1 - y0) + 0.08;
        const ang = Math.atan2(y1 - y0, x1 - x0);
        const deckSeg = addBox(g, len, 0.24, bw, oakMat, mx, my, 0);
        deckSeg.rotation.z = ang;
        // Curved underside arch ribs & double side handrails
        for (const rz of [-bw / 2 + 0.1, bw / 2 - 0.1]) {
          const rib = addBox(g, len + 0.04, 0.22, 0.18, railMat, mx, my - 0.22, rz);
          rib.rotation.z = ang;
          const topRail = addBox(g, len + 0.04, 0.1, 0.1, railMat, mx, my + 0.72, rz, false);
          topRail.rotation.z = ang;
          const midRail = addBox(g, len + 0.04, 0.07, 0.07, oakMat, mx, my + 0.4, rz, false);
          midRail.rotation.z = ang;
          addBox(g, 0.1, 0.76, 0.1, railMat, x0, y0 + 0.36, rz, false);
        }
      }
      // End rail posts + dressed stone abutments reaching into banks/water
      for (const sgn of [-1, 1]) {
        const ax = sgn * (span / 2);
        addBox(g, 1.35, baseDeckY + 1.85, bw + 0.35, stoneMat, ax + sgn * 0.42, (baseDeckY - 1.85) / 2, 0);
        addBox(g, 1.5, 0.18, bw + 0.5, mats.trimMat, ax + sgn * 0.42, baseDeckY + 0.06, 0);
        for (const rz of [-bw / 2 + 0.1, bw / 2 - 0.1]) {
          addBox(g, 0.16, 0.96, 0.16, railMat, ax, baseDeckY + 0.46, rz);
          addBox(g, 0.22, 0.12, 0.22, mats.trimMat, ax, baseDeckY + 0.96, rz, false);
        }
      }
      return { proto: flattenProp(g), radius: span * 0.52, hasBeacon: false };
    }
    const span = 3 + lenScale * 2;
    const deckMat = stoneMat;
    const railMat = accentMat;
    const deckY = 1.05 + (tier - 1) * 0.28;
    addBox(g, span, 0.24, 1.85, deckMat, 0, deckY, 0);
    for (const rz of [-0.88, 0.88]) {
      addBox(g, span, 0.1, 0.1, railMat, 0, deckY + 0.56, rz, false);
      for (let x = -span / 2 + 0.3; x <= span / 2 - 0.2; x += 1.2) {
        addBox(g, 0.1, 0.58, 0.1, railMat, x, deckY + 0.29, rz, false);
      }
    }
    for (const sgn of [-1, 1]) {
      addBox(g, 0.45, deckY + 0.26, 1.6, stoneMat, sgn * (span / 2 - 0.3), (deckY - 0.26) / 2, 0);
      const ramp = addBox(g, 1.35, 0.18, 1.82, deckMat, sgn * (span / 2 + 0.5), deckY * 0.48, 0);
      ramp.rotation.z = sgn * -Math.atan2(deckY, 1.25);
    }
    return { proto: flattenProp(g), radius: span * 0.48, hasBeacon: false };
  }

  if (el.kind === "shed") {
    // Option C open-air 4-post wooden park / waterfront pavilion gazebo
    const stoneMat = getMat("#D2CABD", { roughness: 0.9, tex: "stone" });
    const timberMat = getMat("#8C623E", { roughness: 0.86, tex: "timber" });
    const roofMat = getMat(el.color || "#B58554", { roughness: 0.84, tex: "thatch" });
    const pw = 3.5;
    const pd = 3.5;
    const deckH = 0.24;
    addBox(g, pw, deckH + 0.42, pd, stoneMat, 0, (deckH - 0.42) / 2, 0, false, true);
    addBox(g, pw + 0.2, 0.12, pd + 0.2, mats.trimMat, 0, deckH - 0.04, 0, false, true);
    const postH = 2.05;
    for (const sx of [-pw / 2 + 0.32, pw / 2 - 0.32]) {
      for (const sz of [-pd / 2 + 0.32, pd / 2 - 0.32]) {
        addBox(g, 0.2, postH, 0.2, timberMat, sx, deckH + postH / 2, sz);
        addBox(g, 0.32, 0.18, 0.32, stoneMat, sx, deckH + 0.09, sz, false, true);
        // Angled timber knee braces
        const kx = sx < 0 ? 1 : -1;
        const brace = addBox(g, 0.56, 0.1, 0.1, timberMat, sx + kx * 0.22, deckH + postH - 0.28, sz, false);
        brace.rotation.z = kx * -0.78;
      }
    }
    // Overhanging 4-sided pitched hipped timber-shingle roof
    const eavesY = deckH + postH;
    addBox(g, pw + 0.72, 0.14, pd + 0.72, timberMat, 0, eavesY + 0.05, 0);
    const { geo: rGeo, alongX, ridgeLen } = buildTruncatedHipRoofGeo(pw + 0.86, pd + 0.86, 1.38);
    const roof = new THREE.Mesh(rGeo, roofMat);
    roof.position.y = eavesY + 0.1;
    roof.castShadow = true;
    roof.receiveShadow = true;
    g.add(roof);
    addBox(g, alongX ? ridgeLen + 0.2 : 0.16, 0.14, alongX ? 0.16 : ridgeLen + 0.2, timberMat, 0, eavesY + 1.5, 0, false);
    // Two inward-facing wooden park benches + warm hanging lantern
    for (const bz of [-0.92, 0.92]) {
      addBox(g, 1.75, 0.1, 0.44, timberMat, 0, deckH + 0.44, bz);
      for (const lx of [-0.68, 0.68]) {
        addBox(g, 0.12, 0.44, 0.36, timberMat, lx, deckH + 0.22, bz, false);
      }
    }
    addBox(g, 0.24, 0.22, 0.24, mats.lampGlowMat, 0, eavesY - 0.22, 0, false, false);
    return { proto: flattenProp(g), radius: 2.2, hasBeacon: false, hasLamp: true };
  }

  if (el.kind === "court") {
    const CW = 7.6;
    const CD = 4.6;
    const stoneMat = getMat("#D8D0C2", { roughness: 0.92, tex: "stone" });
    const courtMat = getMat(el.color || "#D2B28E", { roughness: 0.88, tex: "plaster" });
    const fenceMat = getMat("#9B724E", { roughness: 0.88, tex: "timber" });
    const lineMat = mats.trimMat;
    // Low stone curb base extending 0.40u below y=0 so court sits grounded
    addBox(g, CW + 0.42, 0.56, CD + 0.42, stoneMat, 0, -0.14, 0, false, true);
    addBox(g, CW, 0.14, CD, courtMat, 0, 0.15, 0, false, true);
    addBox(g, CW - 0.44, 0.03, 0.09, lineMat, 0, 0.23, -CD / 2 + 0.34, false, false);
    addBox(g, CW - 0.44, 0.03, 0.09, lineMat, 0, 0.23, CD / 2 - 0.34, false, false);
    addBox(g, 0.1, 0.03, CD - 0.68, lineMat, 0, 0.23, 0, false, false);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.05, 4, 20), lineMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.24, 0);
    g.add(ring);
    // Low wooden fence & corner posts along back edge
    addBox(g, CW + 0.18, 0.08, 0.08, fenceMat, 0, 0.72, -CD / 2 - 0.14, false);
    addBox(g, CW + 0.18, 0.07, 0.07, fenceMat, 0, 0.44, -CD / 2 - 0.14, false);
    for (let fx = -CW / 2; fx <= CW / 2 + 0.01; fx += CW / 6) {
      addBox(g, 0.12, 0.78, 0.12, fenceMat, fx, 0.52, -CD / 2 - 0.14, false);
    }
    for (const side of [-CW / 2 - 0.12, CW / 2 + 0.12]) {
      const inward = side > 0 ? -1 : 1;
      addCyl(g, 0.08, 0.11, 2.9, 6, mats.drainBoxMat, side, 1.45, 0);
      addBox(g, 0.1, 0.74, 1.05, lineMat, side + inward * 0.5, 2.52, 0);
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 4, 12), mats.warningFlagMat);
      hoop.rotation.x = -Math.PI / 2;
      hoop.position.set(side + inward * 0.78, 2.22, 0);
      g.add(hoop);
    }
    return { proto: flattenProp(g), radius: 3.9, hasBeacon: false };
  }

  if (el.kind === "floodgate") {
    const span = 1 + lenScale * 2;
    const gantryH = 2.6 + tier * 0.35;
    const gateH = 1.15 + tier * 0.35;
    const stoneMat = getMat("#CCC4B6", { roughness: 0.88, tex: "stone" });
    const gateMat = el.variant === "brass"
      ? getMat("#8A623F", { roughness: 0.45, metalness: 0.42 })
      : getMat(el.color || "#3B6FA0", { roughness: 0.48, metalness: 0.38 });
    const steelMat = mats.getSwatch("#6B747E", { roughness: 0.45, metalness: 0.45 });
    for (const px of [-span / 2, span / 2]) {
      addBox(g, 0.72, gantryH + 0.25, 0.96, stoneMat, px, (gantryH - 0.25) / 2, 0);
      addBox(g, 0.84, 0.16, 1.08, mats.trimMat, px, gantryH + 0.06, 0);
    }
    addBox(g, span + 0.8, 0.24, 0.72, steelMat, 0, gantryH + 0.18, 0);
    addBox(g, span, 0.12, 0.3, mats.getSwatch("#E9B44C"), 0, gantryH + 0.04, 0.24, false);
    for (const wx of [-span * 0.28, span * 0.28]) {
      addCyl(g, 0.12, 0.12, gantryH * 0.55, 6, steelMat, wx, gantryH * 0.72, 0, false);
    }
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
    const moundMat = mats.getSwatch("#7DB056", { roughness: 0.92 });
    const leafCol = el.variant === "flowering" ? getMat("#E07B63", { roughness: 0.78 }) : getMat(el.color || "#68A64A", { roughness: 0.78 });
    const leafLight = el.variant === "flowering" ? getMat("#F0A88A", { roughness: 0.78 }) : mats.leafLightMat;
    const mound = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.9, 0.34, 14), moundMat);
    mound.position.set(0, 0.01, 0);
    mound.receiveShadow = true;
    g.add(mound);
    // Smooth puff-normal cloud acacia tree
    addCyl(g, 0.14, 0.22, 1.6, 8, mats.woodMat, -0.58, 0.88, -0.2);
    addPuff(g, 0.92, leafCol, -0.58, 1.95, -0.2, 0.84, 12, true);
    addPuff(g, 0.66, leafCol, -1.1, 1.72, 0.08, 0.82, 10, true);
    addPuff(g, 0.7, leafLight, -0.06, 1.8, -0.36, 0.84, 10, true);
    addPuff(g, 0.54, leafLight, -0.42, 2.24, -0.1, 0.86, 10, true);
    // Graceful curved TubeGeometry palm + arched fronds
    const palmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.75, 0.05, 0.25),
      new THREE.Vector3(0.84, 1.0, 0.22),
      new THREE.Vector3(1.04, 2.0, 0.18),
      new THREE.Vector3(1.24, 2.95, 0.14),
    ]);
    const pTrunk = new THREE.Mesh(new THREE.TubeGeometry(palmCurve, 8, 0.095, 7, false), getMat("#9C7552", { roughness: 0.88 }));
    pTrunk.castShadow = true;
    g.add(pTrunk);
    const frondGeo = buildCurvedFrondGeo(1.55, 0.48, 0.68, 0.36, 6);
    const frondMat = getMat("#6FB34D", { roughness: 0.74, doubleSide: true });
    for (let f = 0; f < 6; f++) {
      const frond = new THREE.Mesh(frondGeo, frondMat);
      frond.position.set(1.24, 2.92, 0.14);
      frond.rotation.y = (f / 6) * Math.PI * 2;
      frond.rotation.z = -0.12 - (f % 2) * 0.12;
      frond.castShadow = true;
      g.add(frond);
    }
    const timberMat = getMat("#9B724E", { roughness: 0.82, tex: "timber" });
    addBox(g, 1.05, 0.08, 0.34, timberMat, 0.08, 0.42, 0.72);
    addBox(g, 1.05, 0.28, 0.06, accentMat, 0.08, 0.62, 0.56, false);
    for (const bx of [-0.42, 0.56]) {
      addBox(g, 0.08, 0.32, 0.28, mats.drainBoxMat, bx, 0.26, 0.72, false);
    }
    return { proto: flattenProp(g), radius: 1.9, hasBeacon: false };
  }

  if (el.kind === "rescue_dock") {
    const span = 4.0 + lenScale * 1.9;
    const dockW = 2.25;
    const stoneMat = getMat("#D2CABD", { roughness: 0.9, tex: "stone" });
    const timberDeck = getMat("#B88C5B", { roughness: 0.86, tex: "timber" });
    const postWood = getMat("#6E4B2E", { roughness: 0.9, tex: "timber" });
    const deckMat = el.variant === "concrete" ? stoneMat : timberDeck;
    const postMat = el.variant === "concrete" ? stoneMat : postWood;
    const deckY = 0.78 + (tier - 1) * 0.16;
    addBox(g, span, 0.22, dockW, deckMat, 0, deckY, 0);
    // Deep sturdy pilings extending -2.0u below origin into harbor seabed
    for (let px = -span / 2 + 0.45; px <= span / 2 - 0.35; px += 1.65) {
      for (const pz of [-dockW * 0.4, dockW * 0.4]) {
        addCyl(g, 0.13, 0.15, deckY + 2.35, 7, postMat, px, (deckY - 1.65) / 2, pz);
      }
    }
    // Mooring bollards & wooden cargo crates on deck
    for (const bx of [-span * 0.34, span * 0.36]) {
      addCyl(g, 0.12, 0.14, 0.56, 7, postWood, bx, deckY + 0.36, -dockW * 0.38);
      addCyl(g, 0.15, 0.15, 0.08, 7, mats.trimMat, bx, deckY + 0.64, -dockW * 0.38, false);
    }
    addBox(g, 0.56, 0.42, 0.52, getMat("#A87A4E", { roughness: 0.88, tex: "timber" }), -span * 0.12, deckY + 0.31, -dockW * 0.22);
    addBox(g, 0.44, 0.34, 0.44, getMat("#8C623E", { roughness: 0.88, tex: "timber" }), -span * 0.12 + 0.52, deckY + 0.27, -dockW * 0.24);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.065, 6, 14), getMat("#D16A42", { roughness: 0.65 }));
    ring.position.set(span / 2 - 0.6, deckY + 0.34, dockW / 2 + 0.05);
    g.add(ring);
    addCyl(g, 0.065, 0.085, 2.3, 6, postWood, -span / 2 + 0.5, deckY + 1.18, -dockW * 0.38);
    addBox(g, 0.28, 0.24, 0.28, mats.lampGlowMat, -span / 2 + 0.5, deckY + 2.36, -dockW * 0.38, false, false);
    // Painted white-and-coral/teal wooden outrigger bangka moored alongside
    const stripeMat = getMat(el.color || "#D16A42", { roughness: 0.65 });
    const whiteHull = getMat("#FAF7F2", { roughness: 0.68 });
    const bz = dockW * 0.5 + 1.25;
    addBox(g, 2.3, 0.32, 0.64, whiteHull, 0.35, 0.14, bz);
    addBox(g, 2.34, 0.12, 0.68, stripeMat, 0.35, 0.22, bz, false);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.88, 4), whiteHull);
    bow.rotation.z = -Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.position.set(1.86, 0.16, bz);
    g.add(bow);
    const canopy = addBox(g, 1.05, 0.06, 0.72, stripeMat, 0.25, 0.88, bz, true);
    canopy.rotation.x = 0.04;
    for (const cx of [-0.2, 0.7]) {
      for (const cz of [-0.28, 0.28]) {
        addCyl(g, 0.03, 0.03, 0.56, 4, mats.bambooMat, cx, 0.58, bz + cz, false);
      }
    }
    for (const sgn of [-0.88, 0.88]) {
      const fl = addCyl(g, 0.075, 0.075, 2.05, 6, mats.bambooMat, 0.35, 0.08, bz + sgn, false);
      fl.rotation.z = Math.PI / 2;
      for (const bx of [-0.35, 1.05]) {
        addBox(g, 0.08, 0.07, Math.abs(sgn) + 0.1, mats.bambooMat, bx, 0.34, bz + sgn / 2, false);
      }
    }
    return { proto: flattenProp(g), radius: span * 0.52, hasBeacon: false, hasLamp: true };
  }

  if (el.kind === "retention_pond") {
    const span = 2.6 + (lenScale - 1) * 0.55;
    const isPark = el.variant === "park" || tier >= 2;
    const rimMat = el.variant === "park"
      ? getMat("#9B724E", { roughness: 0.84, tex: "timber" })
      : getMat("#CCC4B6", { roughness: 0.88, tex: "stone" });
    const waterCol = el.color || "#4CB5B0";
    const pondMat = getMat(waterCol, { roughness: 0.16, metalness: 0.08 });
    addBox(g, span, 0.42, 0.28, rimMat, 0, 0.03, span / 2 - 0.14, false, true);
    addBox(g, span, 0.42, 0.28, rimMat, 0, 0.03, -span / 2 + 0.14, false, true);
    addBox(g, 0.28, 0.42, span - 0.56, rimMat, span / 2 - 0.14, 0.03, 0, false, true);
    addBox(g, 0.28, 0.42, span - 0.56, rimMat, -span / 2 + 0.14, 0.03, 0, false, true);
    addBox(g, span - 0.5, 0.12, span - 0.5, pondMat, 0, 0.08, 0, false, true);
    for (const [bx, bz, br] of [
      [-span * 0.36, -span * 0.34, 0.24],
      [span * 0.36, span * 0.34, 0.21],
      [span * 0.34, -span * 0.36, 0.19],
    ]) {
      const rockGeo = new THREE.IcosahedronGeometry(br, 2);
      rockGeo.scale(1.08, 0.62, 0.94);
      const rock = new THREE.Mesh(rockGeo, mats.getSwatch("#BEB5A5", { roughness: 0.9 }));
      rock.position.set(bx, 0.22, bz);
      rock.castShadow = true;
      rock.receiveShadow = true;
      g.add(rock);
    }
    const padMat = mats.getSwatch("#6BA65C", { roughness: 0.78 });
    const lotusColors = ["#F4B6C2", "#FAF2E3"];
    [
      [-0.45, 0.28, 0.24],
      [0.42, -0.32, 0.2],
      [0.12, 0.45, 0.18],
    ].forEach(([lx, lz, lr], idx) => {
      addCyl(g, lr, lr, 0.03, 10, padMat, lx, 0.16, lz, false);
      if (idx < 2) {
        addPuff(g, 0.09, getMat(lotusColors[idx % lotusColors.length], { roughness: 0.6 }), lx, 0.22, lz, 0.85, 7);
      }
    });
    if (isPark) {
      addBox(g, span * 0.68, 0.1, 0.78, getMat("#A87A50", { roughness: 0.84, tex: "timber" }), 0, 0.26, span * 0.26);
      addBox(g, span * 0.68, 0.06, 0.06, mats.bambooMat, 0, 0.56, span * 0.26 - 0.34, false);
      for (const rx of [-span * 0.3, 0, span * 0.3]) {
        addBox(g, 0.06, 0.34, 0.06, mats.bambooMat, rx, 0.41, span * 0.26 - 0.34, false);
      }
    }
    addCyl(g, 0.055, 0.075, 1.35, 6, mats.drainBoxMat, -span / 2 + 0.2, 0.8, span / 2 - 0.2);
    addBox(g, 0.22, 0.18, 0.22, mats.lampGlowMat, -span / 2 + 0.2, 1.52, span / 2 - 0.2, false, false);
    return { proto: flattenProp(g), radius: span * 0.68, hasBeacon: false, hasLamp: true };
  }

  if (el.kind === "spillway") {
    const span = 1 + lenScale * 2;
    const crestH = tier === 1 ? 0.52 : tier === 2 ? 0.96 : 1.5;
    const stoneMat = getMat("#CCC4B6", { roughness: 0.88, tex: "stone" });
    const lipMat = el.variant === "timber" ? getMat("#9B724E", { roughness: 0.84, tex: "timber" }) : mats.getSwatch("#5AA8A4", { roughness: 0.45 });
    addBox(g, span, crestH + 0.25, 0.46, lipMat, 0, (crestH - 0.25) / 2, -0.22);
    addBox(g, span, crestH * 0.58 + 0.25, 0.58, stoneMat, 0, (crestH * 0.58 - 0.25) / 2, 0.25);
    addBox(g, span + 0.16, crestH * 0.28 + 0.25, 0.65, stoneMat, 0, (crestH * 0.28 - 0.25) / 2, 0.72, false, true);
    for (const sx of [-span / 2 - 0.16, span / 2 + 0.16]) {
      addBox(g, 0.34, crestH + 0.59, 1.5, stoneMat, sx, (crestH + 0.34 - 0.25) / 2, 0.18);
    }
    addBox(g, span - 0.1, 0.08, 0.24, mats.getSwatch("#F5F9FA", { roughness: 0.35 }), 0, crestH + 0.03, -0.05, false, false);
    return { proto: flattenProp(g), radius: span * 0.56, hasBeacon: false };
  }

  if (el.kind === "parol_lamp") {
    if (el.variant === "gauge") {
      addBox(g, 0.46, 0.3, 0.46, getMat("#CCC4B6", { roughness: 0.88, tex: "stone" }), 0, -0.01, 0, false, true);
      const bands = ["#558B58", "#F4B942", "#E06D53", "#B54535"];
      for (let i = 0; i < 4; i++) {
        addCyl(g, 0.09, 0.09, 0.46, 6, getMat(bands[i], { roughness: 0.5 }), 0, 0.35 + i * 0.46, 0);
      }
      addBox(g, 0.26, 0.16, 0.26, mats.lampGlowMat, 0, 2.28, 0, false, false);
      return { proto: flattenProp(g), radius: 0.85, hasBeacon: false, hasLamp: true };
    }
    addBox(g, 0.38, 0.32, 0.38, getMat("#CCC4B6", { roughness: 0.88, tex: "stone" }), 0, 0.0, 0, false, true);
    addCyl(g, 0.06, 0.08, 2.35, 6, mats.drainBoxMat, 0, 1.25, 0);
    addBox(g, 0.72, 0.72, 0.16, mats.lampGlowMat, 0, 2.52, 0, false, false);
    const starB = addBox(g, 0.72, 0.72, 0.16, accentMat, 0, 2.52, 0, false, false);
    starB.rotation.z = Math.PI / 4;
    addBox(g, 0.3, 0.3, 0.22, getMat("#E06D53", { roughness: 0.45 }), 0, 2.52, 0, false, false);
    addBox(g, 0.07, 0.44, 0.07, getMat("#E06D53"), -0.22, 1.98, 0, false, false);
    addBox(g, 0.07, 0.44, 0.07, getMat("#5AA8A4"), 0.22, 1.98, 0, false, false);
    return { proto: flattenProp(g), radius: 1.0, hasBeacon: false, hasLamp: true };
  }

  if (el.kind === "boardwalk_pier") {
    const span = 4.2 + lenScale * 1.4;
    const deckY = 0.56 + (tier - 1) * 0.14;
    const timberDeck = getMat("#C89B64", { roughness: 0.82, tex: "timber" });
    addBox(g, span, 0.18, 2.3, timberDeck, 0, deckY, 0);
    for (let px = -span / 2 + 0.45; px <= span / 2 - 0.3; px += 1.65) {
      for (const pz of [-0.9, 0.9]) {
        addCyl(g, 0.1, 0.12, deckY + 0.5, 6, mats.woodMat, px, (deckY + 0.5) / 2 - 0.2, pz);
      }
    }
    addBox(g, span - 0.2, 0.07, 0.07, mats.trimMat, 0, deckY + 0.56, -1.04, false);
    if (el.variant !== "promenade") {
      [-span * 0.24, span * 0.24].forEach((cx, idx) => {
        const roofCol = idx === 0 ? el.color || "#E06D53" : "#5AA8A4";
        for (const ox of [-0.62, 0.62]) {
          for (const oz of [-0.52, 0.52]) {
            addBox(g, 0.08, 1.25, 0.08, mats.trimMat, cx + ox, deckY + 0.66, oz, false);
          }
        }
        const canopy = new THREE.Mesh(
          new THREE.ConeGeometry(1.12, 0.68, 4).rotateY(Math.PI / 4),
          getMat(roofCol, { roughness: 0.68, tex: "tile" })
        );
        canopy.position.set(cx, deckY + 1.56, 0);
        canopy.castShadow = true;
        g.add(canopy);
        addBox(g, 0.9, 0.12, 0.46, mats.trimMat, cx, deckY + 0.2, 0.28, false);
      });
    } else {
      [-span * 0.26, 0, span * 0.26].forEach((bx) => {
        addBox(g, 0.92, 0.09, 0.36, timberDeck, bx, deckY + 0.36, -0.45);
        addBox(g, 0.92, 0.24, 0.06, accentMat, bx, deckY + 0.52, -0.6, false);
      });
    }
    for (const lx of [-span / 2 + 0.36, span / 2 - 0.36]) {
      addCyl(g, 0.06, 0.075, 2.0, 6, mats.drainBoxMat, lx, deckY + 1.0, 0.85);
      addBox(g, 0.24, 0.2, 0.24, mats.lampGlowMat, lx, deckY + 2.06, 0.85, false, false);
    }
    return { proto: flattenProp(g), radius: span * 0.56, hasBeacon: false, hasLamp: true };
  }

  if (el.kind === "jeepney_stop") {
    const stoneMat = getMat("#D4CCC0", { roughness: 0.9, tex: "stone" });
    const postMat = getMat("#6E4B2E", { roughness: 0.88, tex: "timber" });
    const isFiesta = el.variant === "fiesta";
    const roofMat = getMat(isFiesta ? el.color || "#E06D53" : "#4B9B96", {
      roughness: 0.72,
      tex: isFiesta ? "corrugated" : "tile",
    });
    // Concrete commuter curb pad
    addBox(g, 4.6, 0.16, 2.6, stoneMat, 0, 0.02, 0, false, true);
    // Open-air waiting shelter bay (2.8 x 1.65)
    const sx = -0.65;
    const sz = -0.35;
    for (const px of [-1.2, 1.2]) {
      for (const pz of [-0.66, 0.66]) {
        addBox(g, 0.12, 1.75, 0.12, postMat, sx + px, 0.96, sz + pz, true, true);
      }
    }
    const canopy = addBox(g, 2.95, 0.14, 1.85, roofMat, sx, 1.88, sz, true, true);
    canopy.rotation.x = 0.1;
    if (isFiesta) {
      const bandCols = ["#E9B44C", "#FAF5EC", "#5AA8A4", "#E06D53", "#E9B44C"];
      bandCols.forEach((hex, idx) => {
        addBox(g, 0.42, 0.16, 0.06, getMat(hex, { roughness: 0.7 }), sx - 0.96 + idx * 0.48, 1.74, sz + 0.91, false, false);
      });
    }
    // Waiting bench
    addBox(g, 1.9, 0.08, 0.42, postMat, sx, 0.42, sz - 0.42, true, true);
    addBox(g, 1.9, 0.28, 0.06, accentMat, sx, 0.62, sz - 0.60, false, false);
    // Route sign pole with warm lamp
    addCyl(g, 0.055, 0.07, 2.25, 6, mats.drainBoxMat, 1.85, 1.2, -0.75);
    addBox(g, 0.56, 0.34, 0.08, getMat("#E9B44C", { roughness: 0.55 }), 1.85, 1.95, -0.75, true, false);
    addBox(g, 0.26, 0.20, 0.26, mats.lampGlowMat, 1.85, 2.38, -0.75, false, false);
    // Scaled parked miniature Filipino jeepney neatly beside curb
    const parked = buildJeepneyMesh(mats, el.color || "#E06D53", "#4B9B96");
    parked.scale.setScalar(0.85);
    parked.rotation.y = Math.PI / 2;
    parked.position.set(0.65, 0.08, 0.72);
    g.add(parked);
    return { proto: flattenProp(g), radius: 2.35, hasBeacon: false, hasLamp: true };
  }

  // rain_garden (Bioswale Rain Planter)
  const size = 1.9 + (lenScale - 1) * 0.4;
  addBox(g, size, 0.44, size, getMat("#CCC4B6", { roughness: 0.88, tex: "stone" }), 0, 0.06, 0, false, true);
  addBox(g, size - 0.32, 0.2, size - 0.32, getMat("#5B4636", { roughness: 0.98 }), 0, 0.19, 0, false, true);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rad = size * 0.24;
    addPuff(g, 0.28 + (i % 2) * 0.06, i % 2 === 0 ? mats.leafMidMat : accentMat, Math.cos(a) * rad, 0.42, Math.sin(a) * rad, 0.82, 9, true);
  }
  const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.065, 0.92, 6), mats.leafLightMat);
  reed.position.set(0, 0.64, 0);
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

export function buildJeepneyMesh(mats, bodyHex = "#E06D53", stripeHex = "#4B9B96") {
  const g = new THREE.Group();
  const bodyMat = mats.getSwatch(bodyHex, { roughness: 0.48, metalness: 0.18 });
  const stripeMat = mats.getSwatch(stripeHex, { roughness: 0.52, metalness: 0.14 });
  const chromeMat = mats.getSwatch("#EAE6DC", { roughness: 0.28, metalness: 0.55 });
  const goldMat = mats.getSwatch("#E9B44C", { roughness: 0.3, metalness: 0.58 });
  const glassMat = mats.getSwatch("#355866", { roughness: 0.22, metalness: 0.25 });
  const tireMat = mats.getSwatch("#34312E", { roughness: 0.92 });
  const roofMat = mats.trimMat;

  // Elongated classic jeepney body (+Z forward so atan2(dx, dy) aligns cleanly)
  addBox(g, 0.78, 0.52, 1.32, bodyMat, 0, 0.46, -0.22, true, true);
  addBox(g, 0.81, 0.12, 1.34, stripeMat, 0, 0.36, -0.22, false, false);
  // Recessed side passenger window openings
  for (const sx of [-0.4, 0.4]) {
    addBox(g, 0.04, 0.24, 1.06, glassMat, sx, 0.60, -0.24, false, false);
  }
  // Lengthened painted hood, chrome bumper, grille, headlights & tiny gold hood ornament
  addBox(g, 0.68, 0.34, 0.56, bodyMat, 0, 0.38, 0.70, true, true);
  addBox(g, 0.66, 0.10, 0.10, chromeMat, 0, 0.22, 1.01, false, false);
  addBox(g, 0.44, 0.18, 0.05, chromeMat, 0, 0.38, 0.99, false, false);
  addBox(g, 0.06, 0.10, 0.08, goldMat, 0, 0.58, 0.88, false, false);
  for (const hx of [-0.24, 0.24]) {
    addBox(g, 0.12, 0.11, 0.06, mats.lampGlowMat, hx, 0.40, 0.99, false, false);
  }
  // Slanted cab windshield
  const ws = addBox(g, 0.68, 0.26, 0.06, glassMat, 0, 0.66, 0.44, false, false);
  ws.rotation.x = -0.22;
  // Overhanging cream roof + slim luggage rack rails
  addBox(g, 0.84, 0.08, 1.48, roofMat, 0, 0.78, -0.18, true, true);
  for (const rx of [-0.34, 0.34]) {
    addBox(g, 0.035, 0.07, 1.08, chromeMat, rx, 0.85, -0.24, false, false);
  }
  // Rear step bumper
  addBox(g, 0.72, 0.08, 0.14, chromeMat, 0, 0.20, -0.92, false, false);
  // 4 rubber wheels
  for (const [wx, wz] of [[-0.41, 0.60], [0.41, 0.60], [-0.41, -0.50], [0.41, -0.50]]) {
    const wh = addCyl(g, 0.16, 0.16, 0.10, 8, tireMat, wx, 0.16, wz, false);
    wh.rotation.z = Math.PI / 2;
  }
  return g;
}

export function buildFerrisWheelRotor(mats) {
  const g = new THREE.Group();
  const rimMat = mats.getSwatch("#FAF5EC", { roughness: 0.45, metalness: 0.25 });
  const spokeMat = mats.getSwatch("#8C7E74", { roughness: 0.6, metalness: 0.3 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.085, 8, 28), rimMat);
  rim.castShadow = true;
  g.add(rim);
  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.05, 6, 20), mats.getSwatch("#E9B44C", { roughness: 0.45, metalness: 0.35 }));
  g.add(innerRim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.42, 10).rotateX(Math.PI / 2), mats.lampGlowMat);
  g.add(hub);
  const gondolaCols = ["#E06D53", "#5AA8A4", "#E9B44C", "#74A878", "#6BA5CE", "#E8879C", "#F4B942", "#9BC19B"];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const spoke = addBox(g, 0.06, 4.3, 0.06, spokeMat, 0, 0, 0, false);
    if (i < 4) spoke.rotation.z = ang;
    else spoke.visible = false;
    const gx = Math.cos(ang) * 2.15;
    const gy = Math.sin(ang) * 2.15;
    const cab = addBox(g, 0.44, 0.36, 0.44, mats.getSwatch(gondolaCols[i], { roughness: 0.52 }), gx, gy, 0, true, false);
    cab.userData.isGondola = true;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 6), mats.lampGlowMat);
    bulb.position.set(gx * 0.92, gy * 0.92, 0.14);
    g.add(bulb);
  }
  return g;
}

export function buildLighthouseBeam(mats) {
  const g = new THREE.Group();
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0xffeaa2) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        // vUv.y = 1 at lighthouse lantern tip, 0 at wide far end
        float fade = smoothstep(0.0, 0.92, vUv.y) * 0.22;
        gl_FragColor = vec4(uColor, fade);
      }
    `,
  });
  const coneA = new THREE.Mesh(new THREE.ConeGeometry(2.1, 10.5, 16, 1, true), beamMat);
  coneA.rotation.z = Math.PI / 2;
  coneA.position.x = 5.25;
  g.add(coneA);
  const coneB = coneA.clone();
  coneB.rotation.z = -Math.PI / 2;
  coneB.position.x = -5.25;
  g.add(coneB);
  void mats;
  return g;
}

export function buildDogMesh(mats, coatHex = "#C8955C") {
  const g = new THREE.Group();
  const coat = mats.getSwatch(coatHex, { roughness: 0.9 });
  const snout = mats.getSwatch("#3A2B24", { roughness: 0.85 });
  // Body & legs
  addBox(g, 0.28, 0.22, 0.52, coat, 0, 0.24, 0, true, false);
  for (const [lx, lz] of [[-0.09, 0.16], [0.09, 0.16], [-0.09, -0.16], [0.09, -0.16]]) {
    addBox(g, 0.075, 0.16, 0.075, coat, lx, 0.08, lz, false, false);
  }
  // Head, muzzle, floppy ears
  addBox(g, 0.24, 0.22, 0.24, coat, 0, 0.39, 0.28, true, false);
  addBox(g, 0.12, 0.1, 0.12, mats.getSwatch("#F3E5CF", { roughness: 0.88 }), 0, 0.34, 0.42, false, false);
  addBox(g, 0.06, 0.05, 0.04, snout, 0, 0.36, 0.49, false, false);
  for (const ex of [-0.11, 0.11]) {
    addBox(g, 0.06, 0.12, 0.08, snout, ex, 0.44, 0.24, false, false);
  }
  // Wagging tail
  const tail = addBox(g, 0.06, 0.24, 0.06, coat, 0, 0.39, -0.28, false, false);
  tail.rotation.x = -0.55;
  g.userData.tailMesh = tail;
  return g;
}

export function buildDuckMesh(mats) {
  const g = new THREE.Group();
  const body = mats.getSwatch("#F7F1E5", { roughness: 0.88 });
  const beak = mats.getSwatch("#E9963A", { roughness: 0.65 });
  const wing = mats.getSwatch("#D8CEBE", { roughness: 0.9 });
  addBox(g, 0.24, 0.18, 0.34, body, 0, 0.12, 0, true, false);
  addBox(g, 0.05, 0.11, 0.22, wing, -0.13, 0.14, -0.02, false, false);
  addBox(g, 0.05, 0.11, 0.22, wing, 0.13, 0.14, -0.02, false, false);
  addBox(g, 0.15, 0.16, 0.15, body, 0, 0.26, 0.16, true, false);
  addBox(g, 0.09, 0.05, 0.12, beak, 0, 0.24, 0.27, false, false);
  return g;
}

export function buildCarabaoMesh(mats) {
  const g = new THREE.Group();
  const hide = mats.getSwatch("#4F5258", { roughness: 0.92 });
  const horn = mats.getSwatch("#CFC5B4", { roughness: 0.65 });
  addBox(g, 0.68, 0.56, 1.2, hide, 0, 0.62, 0, true, true);
  for (const [lx, lz] of [[-0.22, 0.38], [0.22, 0.38], [-0.22, -0.38], [0.22, -0.38]]) {
    addBox(g, 0.16, 0.38, 0.16, hide, lx, 0.19, lz, true, false);
  }
  addBox(g, 0.44, 0.4, 0.44, hide, 0, 0.78, 0.72, true, false);
  // Iconic wide curved carabao horns
  for (const sgn of [-1, 1]) {
    const h = addBox(g, 0.36, 0.08, 0.09, horn, sgn * 0.3, 0.96, 0.68, false, false);
    h.rotation.z = sgn * 0.38;
    h.rotation.y = -sgn * 0.25;
  }
  const tail = addBox(g, 0.08, 0.38, 0.08, hide, 0, 0.55, -0.64, false, false);
  tail.rotation.x = 0.22;
  g.userData.tailMesh = tail;
  return g;
}

