/* ─────────────────────────────────────────────────────────────
   HABAGAT 3D — Sculptural Toycraft Foliage Factory (Option C)
   Smooth puff-normal cloud trees, curved CatmullRom coconut palms
   with arched leafy fronds, sculpted mangroves, pillowy bushes,
   broad banana groves, smooth limestone boulders & grass ribbons.
   ───────────────────────────────────────────────────────────── */

import * as THREE from "three";

/**
 * Blends geometry vertex normals outward from a canopy centroid so
 * overlapping rounded spheres shade as one pillowy sunlit cloud volume.
 */
export function applyPuffNormals(geometry, center = new THREE.Vector3(0, 0, 0), blend = 0.78) {
  geometry.computeVertexNormals();
  const pos = geometry.attributes.position;
  const nrm = geometry.attributes.normal;
  const v = new THREE.Vector3();
  const out = new THREE.Vector3();
  const base = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    out.subVectors(v, center);
    if (out.lengthSq() > 1e-6) out.normalize();
    else out.set(0, 1, 0);
    // Gentle upward bias gives cozy sunlit top crowns & clean olive under-shadows
    out.y = out.y * 0.85 + 0.32;
    out.normalize();
    base.fromBufferAttribute(nrm, i);
    base.lerp(out, blend).normalize();
    nrm.setXYZ(i, base.x, base.y, base.z);
  }
  nrm.needsUpdate = true;
  return geometry;
}

/**
 * Lightweight onBeforeCompile foliage lift keeping shadows warm & velvety
 * yellow-green instead of muddy dark grey/black.
 */
export function applySculptedFoliageShader(mat, cacheKey = "habagat-sculpt-foliage-v1") {
  mat.customProgramCacheKey = () => cacheKey;
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <dithering_fragment>",
      `vec3 viewDirF = normalize(vViewPosition);
float rimF = pow(1.0 - clamp(abs(dot(normalize(vNormal), viewDirF)), 0.0, 1.0), 2.6);
gl_FragColor.rgb += vec3(0.05, 0.08, 0.025) * rimF;
gl_FragColor.rgb = max(gl_FragColor.rgb, diffuseColor.rgb * vec3(0.32, 0.40, 0.24));
#include <dithering_fragment>`
    );
  };
  return mat;
}

/**
 * Smooth multi-segment curved & V-creased tapered frond ribbon geometry.
 * Runs along +X from origin, arches slightly up, then droops cleanly down.
 */
export function buildCurvedFrondGeo(length = 2.0, width = 0.56, droop = 0.82, archUp = 0.42, segs = 6) {
  const positions = [];
  const indices = [];
  const uvs = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = t * length;
    const y = Math.sin(t * Math.PI * 0.78) * archUp - t * t * droop;
    // Graceful leaf silhouette: narrow stem -> full mid blade -> pointed tip
    const profile = Math.sin(Math.pow(t, 0.65) * Math.PI);
    const hw = Math.max(0.015, width * 0.5 * profile);
    const fold = hw * 0.26;
    // Left wing, spine center, right wing (gives subtle 3D V-crease catching sunlight)
    positions.push(x, y - fold, -hw);
    positions.push(x, y + fold * 0.45, 0);
    positions.push(x, y - fold, hw);
    uvs.push(t, 0, t, 0.5, t, 1);
  }
  for (let i = 0; i < segs; i++) {
    const r0 = i * 3;
    const r1 = (i + 1) * 3;
    indices.push(r0, r1, r0 + 1, r0 + 1, r1, r1 + 1);
    indices.push(r0 + 1, r1 + 1, r0 + 2, r0 + 2, r1 + 1, r1 + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Smooth tapered curving tube built along a 3D curve (base wider -> slim crown).
 */
function buildTaperedCurveTube(curve, rBase, rTop, tubularSegs = 9, radialSegs = 7) {
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const pos = [];
  const uvs = [];
  const idx = [];
  const pt = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, pt);
    // Gentle root flare at bottom
    const flare = Math.pow(1 - t, 3) * 0.045;
    const rad = rBase + (rTop - rBase) * t + flare;
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2;
      const cs = Math.cos(a);
      const sn = Math.sin(a);
      n.set(
        cs * N.x + sn * B.x,
        cs * N.y + sn * B.y,
        cs * N.z + sn * B.z
      );
      pos.push(pt.x + n.x * rad, pt.y + n.y * rad, pt.z + n.z * rad);
      uvs.push(j / radialSegs, t * 2);
    }
  }
  const row = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + j + 1;
      const d = i * row + j + 1;
      idx.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function createSculptedPalm(rnd, mats) {
  const g = new THREE.Group();
  const h = 5.4 + rnd() * 1.1;
  const leanX = 0.58 + rnd() * 0.62;
  const leanZ = (rnd() - 0.5) * 0.45;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.25, 0),
    new THREE.Vector3(leanX * 0.12, h * 0.25, leanZ * 0.15),
    new THREE.Vector3(leanX * 0.38, h * 0.52, leanZ * 0.45),
    new THREE.Vector3(leanX * 0.72, h * 0.78, leanZ * 0.78),
    new THREE.Vector3(leanX, h, leanZ),
  ]);
  const trunkMat = mats.palmBarkMat || mats.woodMat;
  const trunk = new THREE.Mesh(buildTaperedCurveTube(curve, 0.27, 0.115, 9, 8), trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const crownPos = new THREE.Vector3(leanX, h - 0.02, leanZ);
  const crown = new THREE.Group();
  crown.position.copy(crownPos);

  const outerFrondGeo = buildCurvedFrondGeo(2.65, 0.80, 1.0, 0.56, 6);
  const innerFrondGeo = buildCurvedFrondGeo(1.85, 0.62, 0.42, 0.78, 5);
  const outerMat = mats.palmFrondMat || mats.leafMidMat;
  const innerMat = mats.leafTopMat || mats.leafLightMat;

  for (let i = 0; i < 7; i++) {
    const yaw = (i / 7) * Math.PI * 2 + (rnd() - 0.5) * 0.18;
    const f = new THREE.Mesh(outerFrondGeo, outerMat);
    f.rotation.y = yaw;
    f.rotation.z = -0.10 - rnd() * 0.1;
    f.castShadow = true;
    crown.add(f);
  }
  for (let i = 0; i < 3; i++) {
    const yaw = (i / 3) * Math.PI * 2 + 0.5 + (rnd() - 0.5) * 0.24;
    const f = new THREE.Mesh(innerFrondGeo, innerMat);
    f.rotation.y = yaw;
    f.rotation.z = 0.22 + rnd() * 0.08;
    f.position.y = 0.1;
    f.castShadow = true;
    crown.add(f);
  }

  // Three smooth coconuts tucked beneath crown
  const nutMat = mats.coconutMat || trunkMat;
  for (let c = 0; c < 3; c++) {
    const a = (c / 3) * Math.PI * 2;
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), nutMat);
    nut.position.set(Math.cos(a) * 0.2, -0.16, Math.sin(a) * 0.2);
    crown.add(nut);
  }
  g.add(crown);
  const aoDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.05, 14).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x2f4d1c, transparent: true, opacity: 0.18, depthWrite: false })
  );
  aoDisc.position.y = 0.04;
  g.add(aoDisc);
  g.rotation.y = rnd() * Math.PI * 2;
  return g;
}

export function createCloudTree(rnd, mats, opts = {}) {
  const g = new THREE.Group();
  const compact = Boolean(opts.compact);
  const trunkH = compact ? 1.25 + rnd() * 0.3 : 1.95 + rnd() * 0.45;
  const trunkMat = mats.palmBarkMat || mats.woodMat;

  // Smooth tapered light-tan trunk with gentle lean
  const lean = (rnd() - 0.5) * 0.24;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.25, 0),
    new THREE.Vector3(lean * 0.35, trunkH * 0.5, lean * 0.25),
    new THREE.Vector3(lean, trunkH, 0),
  ]);
  const trunk = new THREE.Mesh(
    buildTaperedCurveTube(curve, compact ? 0.2 : 0.28, compact ? 0.12 : 0.17, 6, 8),
    trunkMat
  );
  trunk.castShadow = !compact;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Subtle side branch fork on full-size hero trees
  if (!compact) {
    const fork = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.125, 1.05, 6),
      trunkMat
    );
    fork.position.set(lean + 0.34, trunkH * 0.84, 0.16);
    fork.rotation.z = -0.56;
    fork.rotation.x = 0.22;
    g.add(fork);
  }

  // Overlapping pillowy puff-normal cloud lobes (Iconic matte Option C silhouette)
  const canopyBase = new THREE.Vector3(lean, trunkH + (compact ? 0.72 : 1.05), 0);
  const lobes = compact
    ? [
        [0, 0.2, 0, 1.18, 0.90, mats.leafMidMat],
        [0.65, -0.05, 0.28, 0.88, 0.84, mats.leafBaseMat || mats.leafMidMat],
        [-0.62, 0.04, -0.28, 0.84, 0.86, mats.leafTopMat || mats.leafLightMat],
      ]
    : [
        [0, 0.55, 0, 1.45, 0.90, mats.leafTopMat || mats.leafLightMat],
        [1.02, -0.02, 0.36, 1.15, 0.86, mats.leafMidMat],
        [-0.98, 0.06, 0.32, 1.08, 0.86, mats.leafMidMat],
        [0.18, -0.02, -0.92, 1.12, 0.84, mats.leafBaseMat || mats.leafMidMat],
        [-0.32, -0.10, 0.88, 0.98, 0.82, mats.leafBaseMat || mats.leafMidMat],
        [0.44, 0.88, -0.22, 0.86, 0.90, mats.leafTopMat || mats.leafLightMat],
      ];

  for (const [ox, oy, oz, rad, sy, mat] of lobes) {
    const geo = new THREE.SphereGeometry(rad, compact ? 10 : 14, compact ? 8 : 11);
    geo.scale(1, sy, 1);
    const localCenter = new THREE.Vector3(-ox * 0.45, -oy * 0.45 - 0.18, -oz * 0.45);
    applyPuffNormals(geo, localCenter, 0.8);
    const puff = new THREE.Mesh(geo, mat);
    puff.position.set(canopyBase.x + ox, canopyBase.y + oy, canopyBase.z + oz);
    puff.castShadow = !compact;
    puff.receiveShadow = true;
    g.add(puff);
  }
  const treeAo = new THREE.Mesh(
    new THREE.CircleGeometry(compact ? 1.15 : 1.65, 16).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x2f4d1c, transparent: true, opacity: 0.21, depthWrite: false })
  );
  treeAo.position.y = 0.04;
  g.add(treeAo);
  return g;
}

export function createSculptedMangrove(mats) {
  const g = new THREE.Group();
  const rootMat = mats.palmBarkMat || mats.woodMat;
  // 5 broader arched prop roots anchoring visibly into coastal sand & water
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const rc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.1, 0.92, Math.sin(a) * 0.1),
      new THREE.Vector3(Math.cos(a) * 0.44, 0.52, Math.sin(a) * 0.44),
      new THREE.Vector3(Math.cos(a) * 0.62, -0.22, Math.sin(a) * 0.62),
    ]);
    const root = new THREE.Mesh(buildTaperedCurveTube(rc, 0.08, 0.048, 5, 5), rootMat);
    g.add(root);
  }
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.95, 7), rootMat);
  trunk.position.y = 0.88;
  trunk.castShadow = true;
  g.add(trunk);

  const canopy = [
    [0, 1.54, 0, 1.02, mats.leafMidMat],
    [0.58, 1.32, 0.34, 0.68, mats.leafBaseMat || mats.leafMidMat],
    [-0.54, 1.38, -0.34, 0.66, mats.leafTopMat || mats.leafLightMat],
    [0.2, 1.78, -0.18, 0.58, mats.leafTopMat || mats.leafLightMat],
    [-0.22, 1.28, 0.48, 0.56, mats.leafBaseMat || mats.leafMidMat],
  ];
  for (const [ox, oy, oz, rad, mat] of canopy) {
    const geo = new THREE.SphereGeometry(rad, 11, 9);
    geo.scale(1.06, 0.74, 1.06);
    applyPuffNormals(geo, new THREE.Vector3(-ox * 0.4, -0.22, -oz * 0.4), 0.78);
    const puff = new THREE.Mesh(geo, mat);
    puff.position.set(ox, oy, oz);
    puff.castShadow = true;
    puff.receiveShadow = true;
    g.add(puff);
  }
  return g;
}

export function createSculptedBush(rnd, mats, withFlowers = false) {
  const g = new THREE.Group();
  const lobes = [
    [0, 0.34, 0, 0.52, mats.leafMidMat],
    [0.40, 0.24, 0.18, 0.35, mats.leafBaseMat || mats.leafMidMat],
    [-0.34, 0.26, -0.20, 0.37, mats.leafTopMat || mats.leafLightMat],
  ];
  if (rnd() > 0.35) {
    lobes.push([0.10, 0.24, -0.32, 0.30, mats.leafTopMat || mats.leafLightMat]);
  }
  for (const [ox, oy, oz, rad, mat] of lobes) {
    const geo = new THREE.SphereGeometry(rad, 11, 9);
    geo.scale(1.08, 0.78, 1.06);
    applyPuffNormals(geo, new THREE.Vector3(-ox * 0.35, -0.18, -oz * 0.35), 0.8);
    const puff = new THREE.Mesh(geo, mat);
    puff.position.set(ox, oy, oz);
    puff.receiveShadow = true;
    g.add(puff);
  }
  if (withFlowers && mats.flowerMats?.length) {
    const fMat = mats.flowerMats[Math.floor(rnd() * mats.flowerMats.length)];
    for (let f = 0; f < 3; f++) {
      const a = rnd() * Math.PI * 2;
      const rr = 0.14 + rnd() * 0.22;
      const bud = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), fMat);
      bud.position.set(Math.cos(a) * rr, 0.38 + rnd() * 0.14, Math.sin(a) * rr);
      g.add(bud);
    }
  }
  return g;
}

export function createSculptedBanana(rnd, mats) {
  const g = new THREE.Group();
  const stemMat = mats.bananaStemMat || mats.leafBaseMat || mats.leafMidMat;
  const leafMat = mats.leafTopMat || mats.leafLightMat;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 1.05, 6), stemMat);
  stem.position.y = 0.5;
  stem.castShadow = true;
  g.add(stem);

  const broadLeafGeo = buildCurvedFrondGeo(1.48, 0.58, 0.62, 0.48, 5);
  for (let i = 0; i < 6; i++) {
    const yaw = (i / 6) * Math.PI * 2 + (rnd() - 0.5) * 0.3;
    const leaf = new THREE.Mesh(broadLeafGeo, i % 2 === 0 ? leafMat : mats.leafMidMat);
    leaf.position.y = 0.92 + (i % 2) * 0.12;
    leaf.rotation.y = yaw;
    leaf.rotation.z = -0.08 + (i % 3) * 0.14;
    leaf.castShadow = true;
    g.add(leaf);
  }
  return g;
}

export function createSmoothCoastalRock(rnd, mats) {
  const g = new THREE.Group();
  const r = 0.36 + rnd() * 0.28;
  const geo = new THREE.IcosahedronGeometry(r, 2);
  // Gently squash & soften into smooth limestone coastal boulder
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const n = 0.92 + Math.sin(px * 4.5 + 1.2) * 0.06 + Math.cos(pz * 3.8 - 0.7) * 0.05;
    pos.setXYZ(i, px * n * 1.12, py * 0.62 * n, pz * n * 0.92);
  }
  geo.computeVertexNormals();
  const rock = new THREE.Mesh(geo, mats.coastalRockMat || mats.rockMat);
  rock.position.y = r * 0.26;
  rock.rotation.y = rnd() * Math.PI * 2;
  rock.receiveShadow = true;
  g.add(rock);

  if (rnd() > 0.45) {
    const chipGeo = new THREE.IcosahedronGeometry(r * 0.46, 2);
    chipGeo.scale(1.1, 0.58, 0.9);
    const chip = new THREE.Mesh(chipGeo, mats.coastalRockMat || mats.rockMat);
    chip.position.set(r * 0.92, r * 0.12, r * 0.4);
    chip.receiveShadow = true;
    g.add(chip);
  }
  return g;
}

/**
 * Sleek arched curved grass ribbon clump for calm terrain-blended lawn accents.
 */
export function createCurvedGrassClumpGeo() {
  const positions = [];
  const indices = [];
  const blades = [
    { ox: -0.1, oz: 0.04, h: 0.34, w: 0.075, lean: 0.14, yaw: 0.3 },
    { ox: 0.06, oz: -0.06, h: 0.4, w: 0.08, lean: 0.18, yaw: 2.1 },
    { ox: 0.08, oz: 0.1, h: 0.28, w: 0.07, lean: 0.12, yaw: 4.1 },
    { ox: -0.05, oz: -0.09, h: 0.31, w: 0.065, lean: 0.15, yaw: 5.3 },
  ];
  let baseVert = 0;
  for (const b of blades) {
    const cs = Math.cos(b.yaw);
    const sn = Math.sin(b.yaw);
    const segs = 3;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const y = b.h * t;
      const bend = b.lean * t * t;
      const hw = b.w * 0.5 * (1 - t * 0.92);
      const pxL = -hw * sn + bend * cs + b.ox;
      const pzL = hw * cs + bend * sn + b.oz;
      const pxR = hw * sn + bend * cs + b.ox;
      const pzR = -hw * cs + bend * sn + b.oz;
      positions.push(pxL, y, pzL, pxR, y, pzR);
    }
    for (let s = 0; s < segs; s++) {
      const r0 = baseVert + s * 2;
      const r1 = baseVert + (s + 1) * 2;
      indices.push(r0, r1, r0 + 1, r0 + 1, r1, r1 + 1);
    }
    baseVert += (segs + 1) * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
