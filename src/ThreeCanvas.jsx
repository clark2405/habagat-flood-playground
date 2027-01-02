import React, { useRef, useEffect } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { SMAAPass } from "three/addons/postprocessing/SMAAPass.js";
import {
  BUILDING_CATALOG,
  ELEMENT_CATALOG,
  houseSignature,
  elementSignature,
  computeHouseTotalCost,
  computeElementTotalCost,
} from "./barangayData";
import {
  buildNavGrids,
  sampleBridgeDeck,
  getBridgeMetrics,
  findGridPath,
  findNearestCell,
} from "./navGrid";
import { evaluatePlacement, getItemFootprint } from "./placementUtils";
import {
  createSwatchMaterialGetter,
  buildParametricBuilding,
  buildRescueBoatProto,
  buildPlaceableElement,
  buildResidentMesh,
  buildTricycleMesh,
  buildJeepneyMesh,
  buildFerrisWheelRotor,
  buildLighthouseBeam,
  buildDogMesh,
  buildDuckMesh,
  buildCarabaoMesh,
} from "./buildingFactory";
import { getTextureLibrary } from "./proceduralTextures";
import {
  createSculptedPalm,
  createCloudTree,
  createSculptedMangrove,
  createSculptedBush,
  createSculptedBanana,
  createSmoothCoastalRock,
  createCurvedGrassClumpGeo,
  applySculptedFoliageShader,
} from "./foliageFactory";

// ── Paralives Colored-Pencil Outline & Warm Storybook Shader ─────────────────
// Uses the second derivative of linear view-depth so flat & sloped terrain/water
// get zero false bands, paired with normal-crease lines for crisp architecture,
// tinted in color-adaptive warm sepia ink rather than harsh digital black.
const ParalivesStylizeShader = {
  uniforms: {
    tDiffuse: { value: null },
    tDepth: { value: null },
    tNormal: { value: null },
    resolution: { value: new THREE.Vector2(1280, 720) },
    cameraNear: { value: 0.5 },
    cameraFar: { value: 1000.0 },
    uInkStrength: { value: 0.0 },
    uWarmth: { value: 0.12 },
    uTiltShift: { value: 0.0 },
    uVignette: { value: 0.10 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform sampler2D tDepth;
    uniform sampler2D tNormal;
    uniform vec2 resolution;
    uniform float cameraNear;
    uniform float cameraFar;
    uniform float uInkStrength;
    uniform float uWarmth;
    uniform float uTiltShift;
    uniform float uVignette;
    varying vec2 vUv;

    float linearizeDepth(float d) {
      float zNdc = d * 2.0 - 1.0;
      return (2.0 * cameraNear * cameraFar) / (cameraFar + cameraNear - zNdc * (cameraFar - cameraNear));
    }

    float viewZAt(vec2 uv) {
      return linearizeDepth(texture2D(tDepth, clamp(uv, 0.001, 0.999)).x);
    }

    void main() {
      vec2 texel = 1.0 / max(resolution, vec2(1.0));
      vec4 baseCol = texture2D(tDiffuse, vUv);

      // Tiny Glade-inspired diorama tilt-shift focus band blur near top & bottom
      if (uTiltShift > 0.01) {
        float blurBand = smoothstep(0.16, 0.50, abs(vUv.y - 0.50)) * uTiltShift;
        if (blurBand > 0.01) {
          float rad = blurBand * 5.2;
          vec3 acc = baseCol.rgb * 0.28;
          acc += texture2D(tDiffuse, clamp(vUv + vec2(0.0, texel.y * rad), 0.001, 0.999)).rgb * 0.20;
          acc += texture2D(tDiffuse, clamp(vUv - vec2(0.0, texel.y * rad), 0.001, 0.999)).rgb * 0.20;
          acc += texture2D(tDiffuse, clamp(vUv + vec2(texel.x * rad * 0.7, texel.y * rad * 0.7), 0.001, 0.999)).rgb * 0.16;
          acc += texture2D(tDiffuse, clamp(vUv - vec2(texel.x * rad * 0.7, texel.y * rad * 0.7), 0.001, 0.999)).rgb * 0.16;
          baseCol.rgb = acc;
        }
      }

      float dC = texture2D(tDepth, vUv).x;

      // Sky dome untouched except gentle vignette
      if (dC >= 0.9994) {
        float vigSky = 1.0 - smoothstep(0.45, 0.92, length(vUv - 0.5) * 1.38) * uVignette * 0.55;
        gl_FragColor = vec4(baseCol.rgb * mix(vec3(0.95, 0.90, 0.84), vec3(1.0), vigSky), baseCol.a);
        return;
      }

      float zC = linearizeDepth(dC);
      float zL = viewZAt(vUv - vec2(texel.x, 0.0));
      float zR = viewZAt(vUv + vec2(texel.x, 0.0));
      float zU = viewZAt(vUv + vec2(0.0, texel.y));
      float zD = viewZAt(vUv - vec2(0.0, texel.y));

      // Second-derivative silhouette edge (zero false stripes on sloped hills/waves)
      float lapZ = abs(zL + zR - 2.0 * zC) + abs(zU + zD - 2.0 * zC);
      float depthEdge = smoothstep(0.022, 0.075, lapZ / max(zC, 1.0));

      // Architectural crease edges from view-space normals
      vec3 nC = texture2D(tNormal, vUv).xyz * 2.0 - 1.0;
      vec3 nR = texture2D(tNormal, clamp(vUv + vec2(texel.x, 0.0), 0.001, 0.999)).xyz * 2.0 - 1.0;
      vec3 nU = texture2D(tNormal, clamp(vUv + vec2(0.0, texel.y), 0.001, 0.999)).xyz * 2.0 - 1.0;
      float normDiff = max(length(nC - nR), length(nC - nU));
      float normEdge = smoothstep(0.32, 0.72, normDiff);

      // Fade ink softly before horizon fog so distant world stays airy and painterly
      float distFade = 1.0 - smoothstep(42.0, 130.0, zC);
      float edge = max(depthEdge, normEdge * 0.72) * distFade * uInkStrength;

      // Color-adaptive warm sepia / cocoa pencil ink
      vec3 inkCol = baseCol.rgb * vec3(0.40, 0.31, 0.27) + vec3(0.026, 0.018, 0.014);
      vec3 col = mix(baseCol.rgb, inkCol, clamp(edge, 0.0, 0.80));

      // Soft warm storybook lift & subtle pastel cream shadows
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 warmTint = vec3(1.03, 1.00, 0.955);
      col = mix(col, col * warmTint + vec3(0.014, 0.010, 0.006) * (1.0 - smoothstep(0.0, 0.55, luma)), uWarmth);
      // Slight gentle pastel desaturation only in deep harsh hues
      col = mix(vec3(luma), col, 1.04 - uWarmth * 0.14);

      // Subtle warm oat-sepia corner framing vignette
      float vig = 1.0 - smoothstep(0.42, 0.94, length(vUv - 0.5) * 1.38) * uVignette;
      col *= mix(vec3(0.92, 0.86, 0.79), vec3(1.0), vig);

      gl_FragColor = vec4(max(col, vec3(0.0)), baseCol.a);
    }
  `,
};

const W = 96;
const H = 64;
const SEA_LEVEL = 0.0;
const SKY_R = 450;   // sky dome radius — anything past it is hidden behind the sky
const DX = W / (W - 1); // world-space spacing between heightmap columns…
const DZ = H / (H - 1); // …and rows, used for analytic terrain normals

// ── Per-Preset World / Backdrop ──────────────────────────────────────────────
// Each preset gets a distinct surrounding "world". The horizon band of the sky
// dome is painted with the EXACT fog colour, so land that fades into fog meets
// a sky of the same colour — the sandbox has no visible end. Storm mode is a
// shared dark override layered on top of these clear-weather palettes.
const STORM_ENV = {
  zenith: 0x18202b,
  mid: 0x27333f,
  fog: 0x3d4a58,
  fogNear: 30,
  fogFar: 300,
};

const TIME_ENV = {
  sunset: {
    zenith: 0x2c436b,
    mid: 0xc27762,
    fog: 0xefae7e,
    ambientColor: 0xffd0ad,
    ambientIntensity: 0.72,
    dirColor: 0xffa64d,
    dirIntensity: 1.65,
    sunPos: [190, 52, -165],
    sunColor: 0xff9f45,
    winEmissive: 1.55,
    lampEmissive: 2.1,
  },
  night: {
    zenith: 0x0b1220,
    mid: 0x16233c,
    fog: 0x1d293e,
    ambientColor: 0x5c729b,
    ambientIntensity: 0.62,
    dirColor: 0x84a0d6,
    dirIntensity: 0.78,
    sunPos: [130, 170, -155],
    sunColor: 0xdce8ff,
    winEmissive: 2.65,
    lampEmissive: 3.3,
  },
};

// Deterministic RNG — the surrounding world must NOT reshuffle every time the
// scene is rebuilt (placing a single house re-runs the whole effect).
function seededRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function strSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// ── Tiny value-noise for organic surrounding terrain ─────────────────────────
function _hash2(ix, iz) {
  let h = (ix * 374761393 + iz * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function _vnoise(x, z) {
  const x0 = Math.floor(x), z0 = Math.floor(z);
  const fx = x - x0, fz = z - z0;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const n00 = _hash2(x0, z0), n10 = _hash2(x0 + 1, z0);
  const n01 = _hash2(x0, z0 + 1), n11 = _hash2(x0 + 1, z0 + 1);
  const a = n00 + (n10 - n00) * sx;
  const b = n01 + (n11 - n01) * sx;
  return a + (b - a) * sz;
}
function _fbm(x, z) {
  return _vnoise(x, z) * 0.6 + _vnoise(x * 2.13 + 11.3, z * 2.13 + 5.7) * 0.3 + _vnoise(x * 4.31 + 27.1, z * 4.31 + 17.9) * 0.1;
}
const _smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

// Shared world swell. The sandbox's water sheet and the open water outside it are
// two separate meshes, so they must be displaced by the SAME function of world
// position — anything else steps them apart at the border. Amplitude rises with
// the weather, which is what makes the whole seascape react to a storm at once.
const swellAt = (wx, wz, t) =>
  Math.sin(wx * 0.085 + t * 1.25) * 0.55 +
  Math.sin(wz * 0.061 - t * 0.92) * 0.36 +
  Math.sin((wx + wz) * 0.155 + t * 2.05) * 0.2;

const _lin = (a, b, x) => Math.min(Math.max((x - a) / (b - a), 0), 1);
const _mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// Fine ground variegation, sampled in WORLD space so the sandbox and the land
// around it share one continuous pattern. It doubles as dither: the colour ramp
// changes so gradually across a slope that 8-bit output quantises it into
// contour bands, which the grid's diagonal split serrates into scallops.
// The low-frequency term is the important one: without a broad patchiness the
// ground is a single flat colour over enormous stretches, which is most of what
// made the landscape read as dry and bland. Big soft patches of lighter and
// darker growth give the eye something to follow across an empty field.
const groundTint = (wx, wz) =>
  ((_fbm(wx * 0.055 + 13.7, wz * 0.055 + 31.1) - 0.5) * 0.048 +
    (_fbm(wx * 0.34 + 71.3, wz * 0.34 + 19.7) - 0.5) * 0.030 +
    (_fbm(wx * 1.13 + 3.9, wz * 1.13 + 47.1) - 0.5) * 0.015) *
  0.35;

// Terrain color ramp, shared by the sandbox AND the surrounding land so the two
// are literally the same material response. Underwater ground darkens with
// depth (a bright sand shelf that stops at the map border is the single most
// obvious "this is a square tile" tell), and a narrow wet-sand beach band sits
// just above the waterline so shorelines read as shorelines.
const _cScratch = [0, 0, 0];
function _mix3Into(out, a, b, k) {
  out[0] = a[0] + (b[0] - a[0]) * k;
  out[1] = a[1] + (b[1] - a[1]) * k;
  out[2] = a[2] + (b[2] - a[2]) * k;
  return out;
}
function colorForInto(e, c, out = _cScratch) {
  if (e <= SEA_LEVEL) return _mix3Into(out, c.sea, c.deep, _lin(0, -2.6, e));
  if (e < c.beach) return _mix3Into(out, c.sea, c.low, _lin(0, c.beach, e));
  const t = Math.min(Math.max((e - c.beach) / (3.4 - c.beach), 0), 1);
  if (t < 0.5) return _mix3Into(out, c.low, c.mid, t / 0.5);
  return _mix3Into(out, c.mid, c.high, (t - 0.5) / 0.5);
}
function colorFor(e, c) {
  return colorForInto(e, c, [0, 0, 0]);
}

const ENABLE_OUTER_WORLD = false;

const ENV = {
  // Option C Townscaper diorama → velvety apple-olive meadow, golden pocket sand & crystal turquoise bay
  coastal: {
    sky: { zenith: 0x4ca2dc, mid: 0xb2e1f5 },
    fog: 0xfbf5ea,
    fogNear: 112,
    fogFar: 430,
    ambient: { color: 0xfbf6ee, intensity: 0.34 },
    dir: { color: 0xfff5e0, intensity: 1.48 },
    sun: true,
    colors: {
      sea: [0.76, 0.64, 0.40], deep: [0.32, 0.44, 0.42], beach: 0.36,
      low: [0.25, 0.46, 0.085], mid: [0.21, 0.40, 0.065], high: [0.30, 0.51, 0.11],
    },
    water: { shallow: [0.15, 0.78, 0.83], deep: [0.03, 0.41, 0.56] },
    outer: { sea: true, reach: 430, rings: 64, step0: 1.0, amp: 2.4, rise: 3.4, seabed: -6.0, freq: 0.019 },
    backdrop: { kind: "mountains", color: 0x6f969a, count: 34, behindOnly: true, radius: 300, height: [20, 50], spread: 95 },
  },
  // Lush highland basin → emerald meadow valley with crystal teal river
  river: {
    sky: { zenith: 0x58aed8, mid: 0xbfe4ea },
    fog: 0xfbf5ea,
    fogNear: 112,
    fogFar: 425,
    ambient: { color: 0xfbf6ee, intensity: 0.34 },
    dir: { color: 0xfff5e0, intensity: 1.48 },
    sun: true,
    colors: {
      sea: [0.36, 0.30, 0.18], deep: [0.20, 0.34, 0.32], beach: 0.60,
      low: [0.22, 0.44, 0.075], mid: [0.16, 0.35, 0.055], high: [0.27, 0.46, 0.10],
    },
    water: { shallow: [0.16, 0.58, 0.56], deep: [0.05, 0.34, 0.42] },
    outer: { sea: false, reach: 430, rings: 64, step0: 1.0, amp: 3.2, rise: 3.0, freq: 0.016 },
    backdrop: { kind: "mountains", color: 0x5d846c, count: 42, behindOnly: false, radius: 292, height: [26, 66], spread: 96 },
  },
  // Metro Manila barangay → warm sunlit stone & park with crisp teal canal
  urban: {
    sky: { zenith: 0x89abc4, mid: 0xc8d8e2 },
    fog: 0xfbf5ea,
    fogNear: 82,
    fogFar: 360,
    ambient: { color: 0xfbf6ee, intensity: 0.34 },
    dir: { color: 0xfff5e0, intensity: 1.46 },
    sun: false,
    colors: {
      sea: [0.34, 0.34, 0.28], deep: [0.14, 0.28, 0.30], beach: 0.34,
      low: [0.24, 0.45, 0.085], mid: [0.20, 0.39, 0.065], high: [0.28, 0.49, 0.11],
    },
    water: { shallow: [0.16, 0.68, 0.72], deep: [0.04, 0.35, 0.48] },
    outer: { sea: false, reach: 430, rings: 64, step0: 1.0, amp: 0.6, rise: 0.8, freq: 0.02 },
    backdrop: { kind: "city", color: 0x626c74, count: 190, radius: 200, spread: 150 },
  },
  // Sunlit coral reef island → warm golden sand & crystal turquoise coves
  island: {
    sky: { zenith: 0x469ed8, mid: 0xa6ddf4 },
    fog: 0xfbf5ea,
    fogNear: 112,
    fogFar: 430,
    ambient: { color: 0xfbf6ee, intensity: 0.34 },
    dir: { color: 0xfff5e0, intensity: 1.48 },
    sun: true,
    colors: {
      sea: [0.78, 0.66, 0.42], deep: [0.30, 0.45, 0.44], beach: 0.45,
      low: [0.24, 0.45, 0.08], mid: [0.19, 0.38, 0.06], high: [0.29, 0.49, 0.105],
    },
    water: { shallow: [0.18, 0.80, 0.79], deep: [0.04, 0.45, 0.58] },
    outer: { sea: true, reach: 430, rings: 64, step0: 1.0, amp: 2.0, rise: 1.2, seabed: -6.0, freq: 0.024 },
    backdrop: { kind: "mountains", color: 0x608f9a, count: 22, behindOnly: false, radius: 300, height: [12, 30], spread: 95 },
  },
};
ENV.basin = ENV.urban;

export default React.memo(function ThreeCanvas({
  simRef,
  tool,
  storm,
  rain = 0,
  timeOfDay = "day",
  visualStyle = "toycraft",
  overlayMode = "none",
  sunAzimuth = 122,
  cameraFov = 27,
  tiltShift = false,
  brushRadius = 3,
  brushMode = "freehand",
  autoFaceStreet = true,
  cameraPreset,
  onPaint,
  onCommitPath,
  onHoverCell,
  onSelect,
  onMoveSelected,
  onPlaceItem,
  onPlacementPreview,
  pendingTouchPlacement = null,
  onTouchPreview,
  onVehicleClick,
  sandboxMode = true,
  budget = 0,
  onResidentStats,
  onResidentInspect,
  onPetFauna,
  onStrokeStart,
  onDragStart,
  onDragEnd,
  onWallChainEnd,
  onStopFollow,
  onDemolishItem,
  pendingTouchDemolish = null,
  onTouchDemolishPreview,
  selectedItem = null,
  ghostSpec = null,
  houses = [],
  elements = [],
  residentProfiles = [],
  followResidentId = null,
  focusTarget = null,
  snapshotRef = null,
  presetType = "coastal",
  mapEpoch = 0,
  fiestaActive = false,
}) {
  const containerRef = useRef(null);
  const raycasterRef = useRef(new THREE.Raycaster());
  const mouseRef = useRef(new THREE.Vector2(-999, -999));
  const isMouseDownRef = useRef(false);
  const stormRef = useRef(storm);
  const rainRef = useRef(rain);
  const timeOfDayRef = useRef(timeOfDay);
  const visualStyleRef = useRef(visualStyle);
  const overlayModeRef = useRef(overlayMode);
  const sunAzimuthRef = useRef(sunAzimuth);
  const cameraFovRef = useRef(cameraFov);
  const tiltShiftRef = useRef(tiltShift);
  const brushRadiusRef = useRef(brushRadius);
  const brushModeRef = useRef(brushMode);
  const autoFaceStreetRef = useRef(autoFaceStreet);
  const toolRef = useRef(tool);
  const cameraPresetRef = useRef(cameraPreset);
  const housesRef = useRef(houses);
  const elementsRef = useRef(elements);
  const residentProfilesRef = useRef(residentProfiles);
  const followResidentIdRef = useRef(followResidentId);
  const focusTargetRef = useRef(focusTarget);
  const selectedRef = useRef(selectedItem);
  const ghostSpecRef = useRef(ghostSpec);
  const pendingTouchPlacementRef = useRef(pendingTouchPlacement);
  const sandboxModeRef = useRef(sandboxMode);
  const budgetRef = useRef(budget);
  const fiestaActiveRef = useRef(fiestaActive);
  const onPaintRef = useRef(onPaint);
  const onCommitPathRef = useRef(onCommitPath);
  const onHoverCellRef = useRef(onHoverCell);
  const onSelectRef = useRef(onSelect);
  const onMoveSelectedRef = useRef(onMoveSelected);
  const onPlaceItemRef = useRef(onPlaceItem);
  const onPlacementPreviewRef = useRef(onPlacementPreview);
  const onTouchPreviewRef = useRef(onTouchPreview);
  const onVehicleClickRef = useRef(onVehicleClick);
  const onResidentStatsRef = useRef(onResidentStats);
  const onResidentInspectRef = useRef(onResidentInspect);
  const onPetFaunaRef = useRef(onPetFauna);
  const onStrokeStartRef = useRef(onStrokeStart);
  const onDragStartRef = useRef(onDragStart);
  const onDragEndRef = useRef(onDragEnd);
  const onWallChainEndRef = useRef(onWallChainEnd);
  const onStopFollowRef = useRef(onStopFollow);
  const onDemolishItemRef = useRef(onDemolishItem);
  const pendingTouchDemolishTargetRef = useRef(pendingTouchDemolish);
  const onTouchDemolishPreviewRef = useRef(onTouchDemolishPreview);

  // Refs shared between React pointer handlers and the animation loop
  const controlsRef = useRef(null);
  const scenePickRef = useRef(null);
  const draggingItemRef = useRef(null);
  const downScreenRef = useRef({ x: 0, y: 0, moved: false });
  const flattenTargetRef = useRef(null);
  const hoverCellRef = useRef(null);
  const splineDragRef = useRef(null);
  const wallChainDragRef = useRef(null);
  const activePointersRef = useRef(new Set());
  const multiTouchRef = useRef(false);
  const pendingTouchPlaceRef = useRef(false);
  const pendingTouchDemolishRef = useRef(false);
  const dragMovedRef = useRef(false);
  const dragTargetRef = useRef(null);

  stormRef.current = storm;
  rainRef.current = rain;
  timeOfDayRef.current = timeOfDay;
  visualStyleRef.current = visualStyle;
  overlayModeRef.current = overlayMode;
  sunAzimuthRef.current = sunAzimuth;
  cameraFovRef.current = cameraFov;
  tiltShiftRef.current = tiltShift;
  brushRadiusRef.current = brushRadius;
  brushModeRef.current = brushMode;
  autoFaceStreetRef.current = autoFaceStreet;
  toolRef.current = tool;
  cameraPresetRef.current = cameraPreset;
  housesRef.current = houses;
  elementsRef.current = elements;
  residentProfilesRef.current = residentProfiles;
  followResidentIdRef.current = followResidentId;
  focusTargetRef.current = focusTarget;
  selectedRef.current = selectedItem;
  ghostSpecRef.current = ghostSpec;
  pendingTouchPlacementRef.current = pendingTouchPlacement;
  sandboxModeRef.current = sandboxMode;
  budgetRef.current = budget;
  fiestaActiveRef.current = fiestaActive;
  onPaintRef.current = onPaint;
  onCommitPathRef.current = onCommitPath;
  onHoverCellRef.current = onHoverCell;
  onSelectRef.current = onSelect;
  onMoveSelectedRef.current = onMoveSelected;
  onPlaceItemRef.current = onPlaceItem;
  onPlacementPreviewRef.current = onPlacementPreview;
  onTouchPreviewRef.current = onTouchPreview;
  onVehicleClickRef.current = onVehicleClick;
  onResidentStatsRef.current = onResidentStats;
  onResidentInspectRef.current = onResidentInspect;
  onPetFaunaRef.current = onPetFauna;
  onStrokeStartRef.current = onStrokeStart;
  onDragStartRef.current = onDragStart;
  onDragEndRef.current = onDragEnd;
  onWallChainEndRef.current = onWallChainEnd;
  onStopFollowRef.current = onStopFollow;
  onDemolishItemRef.current = onDemolishItem;
  pendingTouchDemolishTargetRef.current = pendingTouchDemolish;
  onTouchDemolishPreviewRef.current = onTouchDemolishPreview;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;

    // 1. Scene & Fog Setup (driven by the selected preset's world palette)
    //    Linear fog with an explicit near/far: the sandbox itself stays crisp,
    //    while everything past ~350u is 100% fog colour — and the sky's horizon
    //    band is painted that same colour, so land dissolves into sky with no
    //    seam and no discernible end to the world.
    const scene = new THREE.Scene();
    const env = ENV[presetType] || ENV.coastal;
    const isInitialStorm = stormRef.current;

    scene.fog = null;
    scene.background = new THREE.Color(isInitialStorm ? 0xcbd2d8 : 0xfbf5ea);

    // Near plane at 0.5 rather than 0.1 for clean depth-buffer precision.
    const camera = new THREE.PerspectiveCamera(cameraFovRef.current || 27, width / height, 0.5, 1000);
    camera.position.set(140, 102, 120);

    // 2. WebGL Renderer (adaptive quality when running on software WebGL like SwiftShader)
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    let isSoftwareGL = false;
    try {
      const gl = renderer.getContext();
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      const renStr = String(
        dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || ""
      );
      isSoftwareGL = /swiftshader|llvmpipe|software|angle.*swift/i.test(renStr);
    } catch {
      isSoftwareGL = false;
    }
    const isMobileViewport = Math.min(window.innerWidth, window.innerHeight) <= 768;
    const pixelRatio = isSoftwareGL ? 1 : Math.min(window.devicePixelRatio, isMobileViewport ? 1.5 : 2);
    const bufW = Math.max(1, Math.floor(width * pixelRatio));
    const bufH = Math.max(1, Math.floor(height * pixelRatio));

    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // 2b. Post-processing — GTAO → Optional Outline/Grading → Subtle Bloom → SMAA → Output
    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
    composer.addPass(new RenderPass(scene, camera));

    const gtao = new GTAOPass(scene, camera, bufW, bufH);
    gtao.updateGtaoMaterial({
      radius: 2.6,
      thickness: 2.8,
      distanceExponent: 1.0,
      scale: 1.0,
      samples: (isSoftwareGL || isMobileViewport) ? 8 : 16,
      screenSpaceRadius: false,
    });
    gtao.blendIntensity = 0.42;
    composer.addPass(gtao);

    const stylizePass = new ShaderPass(ParalivesStylizeShader);
    stylizePass.uniforms.tDepth.value = gtao.depthTexture;
    stylizePass.uniforms.tNormal.value = gtao.normalTexture;
    stylizePass.uniforms.resolution.value.set(bufW, bufH);
    stylizePass.uniforms.cameraNear.value = camera.near;
    stylizePass.uniforms.cameraFar.value = camera.far;
    composer.addPass(stylizePass);

    const bloomPass = new UnrealBloomPass(new THREE.Vector2(bufW, bufH), 0.03, 0.38, 0.88);
    composer.addPass(bloomPass);

    // Three.js 0.185.1 SMAAPass operates in linear-srgb, so it runs BEFORE OutputPass.
    const smaaPass = new SMAAPass();
    if (!isSoftwareGL) composer.addPass(smaaPass);

    // OutputPass applies ACESFilmic tone mapping + sRGB conversion at the very end.
    composer.addPass(new OutputPass());

    // 3. OrbitControls (full 96x64 tabletop diorama framing limits)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 18;
    controls.maxDistance = 420;
    controls.minPolarAngle = Math.PI / 12;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.target.set(1, -12.8, -1);
    controlsRef.current = controls;

    const getCameraGoal = (preset) => {
      const asp = (containerRef.current?.clientWidth || width) / Math.max(1, containerRef.current?.clientHeight || height);
      const isPortrait = asp < 1.05;
      const portraitScale = isPortrait ? Math.min(1.88, Math.max(1.0, 1.04 / Math.max(0.45, asp))) : 1.0;
      if (preset === "top") return { pos: [0, 128 * portraitScale, 0.1], target: [0, 0, 0] };
      if (preset === "close") return { pos: [28, 22, 36], target: [2, 1, 4] };
      if (preset === "street") return { pos: [-16, 11, 26], target: [4, 1.5, 0] };
      if (isPortrait) {
        const tgt = [1, -3.5, -1];
        return {
          pos: [
            tgt[0] + (132 - 1) * portraitScale,
            tgt[1] + (96 - -12.8) * portraitScale,
            tgt[2] + (113 - -1) * portraitScale,
          ],
          target: tgt,
        };
      }
      return { pos: [132, 96, 113], target: [1, -12.8, -1] };
    };

    let lastPortrait = width / Math.max(1, height) < 1.05;
    const initGoal = getCameraGoal(cameraPresetRef.current);
    camera.position.set(...initGoal.pos);
    controls.target.set(...initGoal.target);
    controls.update();

    let lastCameraPreset = cameraPresetRef.current;
    let camLerpActive = false;
    let lastFocusNonce = null;
    const camGoalPos = new THREE.Vector3(...initGoal.pos);
    const camGoalTarget = new THREE.Vector3(...initGoal.target);
    const navKeys = new Set();
    const onNavKeyDown = (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      const k = e.key.toLowerCase();
      if (k === "escape" && splineDragRef.current?.active) {
        splineDragRef.current = null;
        isMouseDownRef.current = false;
        if (controlsRef.current) controlsRef.current.enabled = true;
        return;
      }
      if (["w", "a", "s", "d", "q", "e", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        navKeys.add(k);
        camLerpActive = false;
        onStopFollowRef.current?.();
      }
    };
    const onNavKeyUp = (e) => {
      navKeys.delete(e.key.toLowerCase());
    };
    window.addEventListener("keydown", onNavKeyDown);
    window.addEventListener("keyup", onNavKeyUp);
    controls.addEventListener("start", () => {
      camLerpActive = false;
      onStopFollowRef.current?.();
    });

    // 4. Sky Dome kept hidden in Option C tabletop studio diorama mode
    const skyGeo = new THREE.SphereGeometry(SKY_R, 32, 24);
    const skyCount = skyGeo.attributes.position.count;
    const skyColArr = new Float32Array(skyCount * 3);
    skyGeo.setAttribute("color", new THREE.BufferAttribute(skyColArr, 3));
    const skyMat = new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      vertexColors: true,
      fog: false,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    skyMesh.visible = false;
    scene.add(skyMesh);

    const skyY = skyGeo.attributes.position.array;
    const _skyTmp = new THREE.Color();
    const paintSky = (horizon, midC, zenith) => {
      for (let i = 0; i < skyCount; i++) {
        const yn = skyY[i * 3 + 1] / SKY_R; // -1 (nadir) .. 1 (zenith)
        _skyTmp.copy(horizon).lerp(midC, _smooth(0.10, 0.58, yn));
        _skyTmp.lerp(zenith, _smooth(0.42, 0.96, yn));
        skyColArr[i * 3] = _skyTmp.r;
        skyColArr[i * 3 + 1] = _skyTmp.g;
        skyColArr[i * 3 + 2] = _skyTmp.b;
      }
      skyGeo.attributes.color.needsUpdate = true;
    };

    const skyHorizon = new THREE.Color(isInitialStorm ? STORM_ENV.fog : env.fog);
    const skyMid = new THREE.Color(isInitialStorm ? STORM_ENV.mid : env.sky.mid);
    const skyZenith = new THREE.Color(isInitialStorm ? STORM_ENV.zenith : env.sky.zenith);
    if (ENABLE_OUTER_WORLD) paintSky(skyHorizon, skyMid, skyZenith);

    const sunGeo = new THREE.SphereGeometry(9, 16, 16);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xffd166, fog: false });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    sunMesh.position.set(150, 200, -170);
    sunMesh.visible = false;
    scene.add(sunMesh);

    // 5. Option C Studio Daylight Lighting: soft warm bounce + crisp sun key + cool opposite fill
    const hemiLight = new THREE.HemisphereLight(
      isInitialStorm ? 0x6c8094 : 0xfff9f0,
      isInitialStorm ? 0x3b3d42 : 0xc9b9a0,
      isInitialStorm ? 0.55 : 0.82
    );
    scene.add(hemiLight);

    const ambientLight = new THREE.AmbientLight(
      isInitialStorm ? 0x3d4b5c : 0xfbf6ee,
      isInitialStorm ? 0.56 : 0.34
    );
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(
      isInitialStorm ? 0x889bb0 : 0xfff5e0,
      isInitialStorm ? 1.0 : 1.48
    );
    const initAz = ((sunAzimuthRef.current ?? 122) * Math.PI) / 180;
    dirLight.position.set(Math.sin(initAz) * 56.6, 62, Math.cos(initAz) * 56.6);
    dirLight.castShadow = true;
    const shadowSize = 2048;
    dirLight.shadow.mapSize.width = shadowSize;
    dirLight.shadow.mapSize.height = shadowSize;
    dirLight.shadow.camera.near = 10;
    dirLight.shadow.camera.far = 220;
    dirLight.shadow.bias = -0.00035;
    dirLight.shadow.normalBias = 0.035;
    dirLight.shadow.camera.left = -64;
    dirLight.shadow.camera.right = 64;
    dirLight.shadow.camera.top = 54;
    dirLight.shadow.camera.bottom = -54;
    scene.add(dirLight);

    // Subtle shadowless opposite fill light lifts shadow walls into creamy pastel tones
    const fillLight = new THREE.DirectionalLight(0xe3f0fa, 0.30);
    fillLight.position.set(-55, 36, 35);
    scene.add(fillLight);

    // 6. (The water surface outside the sandbox is built further down, on the
    //    same ring mesh as the surrounding land — see 9c — so that its depth
    //    shading is generated by exactly the same rule as the play area's.)

    // 7. Distant Backdrop Silhouettes — mountains, forested peaks, or a city
    //    skyline depending on the preset. They sit far enough out (240u+) to be
    //    ~80% dissolved by fog, which is what sells them as distance rather than
    //    as props parked around the edge of a tile.
    const backdropGroup = new THREE.Group();
    const backdropMats = [];
    const buildBackdrop = (group, cfg) => {
      const rnd = seededRng(strSeed("backdrop:" + presetType));
      // The backdrop never moves, so each layer is baked into a single geometry —
      // 190 separate building meshes is 190 draw calls for scenery nobody touches.
      // Every layer is pre-hazed toward the fog colour by its own amount, so even
      // the un-fogged parts read as being at their own distance.
      // Depth comes from LAYERS, not from one ring. A single band of silhouettes
      // at one distance and one haze level reads as a painted wall standing
      // around the map; three bands at different distances, each hazed harder
      // than the one in front, is what actually makes a horizon recede.
      const layers = [
        { dr: 0.0, haze: 0.34, hs: 1.0 },
        { dr: 0.42, haze: 0.58, hs: 1.35 },
        { dr: 0.95, haze: 0.78, hs: 1.75 },
      ];

      if (cfg.kind === "city") {
        for (let L = 0; L < layers.length; L++) {
          const lay = layers[L];
          const bucket = [];
          const push = (geo, x, y, z) => { geo.translate(x, y, z); bucket.push(geo); };
          const tone = new THREE.Color(cfg.color).lerp(new THREE.Color(env.fog), lay.haze);
          const mat = new THREE.MeshStandardMaterial({ color: tone, roughness: 0.9, flatShading: true });
          backdropMats.push({ mat, base: new THREE.Color(cfg.color), haze: lay.haze });
          const n = Math.round(cfg.count * (L === 0 ? 0.5 : L === 1 ? 0.32 : 0.28));
          for (let i = 0; i < n; i++) {
            const angle = rnd() * Math.PI * 2;
            const radius = cfg.radius * (1 + lay.dr) + rnd() * cfg.spread;
            // Front layer is low-rise sprawl, back layers are towers. Reading a
            // skyline depends on that gradient of heights, not on random boxes.
            const bh = (L === 0 ? 8 + rnd() * 22 : 24 + rnd() * 78) * lay.hs;
            const bw = (L === 0 ? 9 + rnd() * 14 : 12 + rnd() * 22);
            const cx = Math.cos(angle) * radius, cz = Math.sin(angle) * radius;
            push(new THREE.BoxGeometry(bw, bh, bw), cx, bh / 2 - 6, cz);
            // A setback block on the taller towers so the skyline is not a bar chart.
            if (L > 0 && rnd() > 0.55) {
              const th = bh * (0.2 + rnd() * 0.3);
              push(new THREE.BoxGeometry(bw * 0.55, th, bw * 0.55), cx, bh - 6 + th / 2, cz);
            }
          }
          if (bucket.length) group.add(new THREE.Mesh(mergeGeometries(bucket, false), mat));
        }
        return;
      }

      // mountains / forested peaks, in the same three receding bands
      for (let L = 0; L < layers.length; L++) {
        const lay = layers[L];
        const bucket = [];
        const push = (geo, x, y, z) => { geo.translate(x, y, z); bucket.push(geo); };
        const tone = new THREE.Color(cfg.color).lerp(new THREE.Color(env.fog), lay.haze);
        const mat = new THREE.MeshStandardMaterial({ color: tone, roughness: 0.95, flatShading: true });
        backdropMats.push({ mat, base: new THREE.Color(cfg.color), haze: lay.haze });
        const n = Math.round(cfg.count * (L === 0 ? 0.45 : L === 1 ? 0.32 : 0.3));
        for (let m = 0; m < n; m++) {
          const angle = (m / n) * Math.PI * 2 + rnd() * 0.55;
          const radius = cfg.radius * (1 + lay.dr * 0.55) + rnd() * cfg.spread;
          const mtx = Math.cos(angle) * radius;
          const mtz = Math.sin(angle) * radius;
          if (cfg.behindOnly && L === 0 && mtz > -40) continue; // keep the bay open
          const height = (cfg.height[0] + rnd() * (cfg.height[1] - cfg.height[0])) * lay.hs;
          const widthM = 40 + rnd() * 34;
          push(new THREE.ConeGeometry(widthM, height, 5), mtx, height / 2 - 8, mtz);
          // A subsidiary shoulder off each peak. A ridge of lone cones looks like
          // a row of traffic bollards; overlapping masses look like mountains.
          if (rnd() > 0.35) {
            const sh = height * (0.45 + rnd() * 0.3);
            const off = widthM * (0.55 + rnd() * 0.4) * (rnd() > 0.5 ? 1 : -1);
            push(
              new THREE.ConeGeometry(widthM * 0.7, sh, 5),
              mtx + Math.cos(angle + Math.PI / 2) * off, sh / 2 - 8,
              mtz + Math.sin(angle + Math.PI / 2) * off
            );
          }
        }
        if (bucket.length) group.add(new THREE.Mesh(mergeGeometries(bucket, false), mat));
      }
    };
    if (ENABLE_OUTER_WORLD) buildBackdrop(backdropGroup, env.backdrop);
    backdropGroup.visible = false;
    scene.add(backdropGroup);

    // 8. (Option C floating diorama cutaway slab is constructed right after terrainGeo below.)

    // 9. Main Heightmap Terrain Mesh
    const terrainGeo = new THREE.PlaneGeometry(W, H, W - 1, H - 1);
    terrainGeo.rotateX(-Math.PI / 2);

    const terrainTint = new Float32Array(W * H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        terrainTint[y * W + x] = groundTint(-W / 2 + x * DX, -H / 2 + y * DZ);
      }
    }

    const terrainColors = new Float32Array(W * H * 3);
    terrainGeo.setAttribute("color", new THREE.BufferAttribute(terrainColors, 3));

    const waterShaderUniforms = {
      uTime: { value: 0 },
      uStorm: { value: 0 },
      uNight: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.55, 0.72, -0.45).normalize() },
    };
    const applyTerrainGrainShader = (mat) => {
      mat.customProgramCacheKey = () => "habagat-terr-grain-v2";
      mat.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
          .replace("void main() {", "varying vec3 vTerrWorldPos;\nvoid main() {")
          .replace(
            "#include <worldpos_vertex>",
            "#include <worldpos_vertex>\nvTerrWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;"
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "void main() {",
            `varying vec3 vTerrWorldPos;
float terrHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float terrVNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(terrHash(i + vec2(0.0, 0.0)), terrHash(i + vec2(1.0, 0.0)), u.x),
    mix(terrHash(i + vec2(0.0, 1.0)), terrHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
void main() {`
          )
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
float gFine = terrVNoise(vTerrWorldPos.xz * 1.1) - 0.5;
float gBroad = terrVNoise(vTerrWorldPos.xz * 0.22 + vec2(17.3, 9.1)) - 0.5;
diffuseColor.rgb *= (1.0 + gFine * 0.012 + gBroad * 0.010);`
          );
      };
    };
    const applyStylizedWaterShader = (mat) => {
      mat.customProgramCacheKey = () => "habagat-water-stylized-v2";
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = waterShaderUniforms.uTime;
        shader.uniforms.uStorm = waterShaderUniforms.uStorm;
        shader.uniforms.uNight = waterShaderUniforms.uNight;
        shader.uniforms.uSunDir = waterShaderUniforms.uSunDir;
        shader.vertexShader = shader.vertexShader
          .replace("void main() {", "varying vec3 vWaterWorldPos;\nvoid main() {")
          .replace(
            "#include <worldpos_vertex>",
            "#include <worldpos_vertex>\nvWaterWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;"
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "void main() {",
            `uniform float uTime;
uniform float uStorm;
uniform float uNight;
uniform vec3 uSunDir;
varying vec3 vWaterWorldPos;
float watHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float watNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(watHash(i + vec2(0.0, 0.0)), watHash(i + vec2(1.0, 0.0)), u.x),
    mix(watHash(i + vec2(0.0, 1.0)), watHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
void main() {`
          )
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
// Clean smooth feathery white surf curl ONLY along shallow beach rim (zero blotchy mid-bay noise)
float rimSurf = smoothstep(0.03, 0.26, diffuseColor.a) * (1.0 - smoothstep(0.38, 0.60, diffuseColor.a));
float surfWave = sin(uTime * 1.6 + vWaterWorldPos.x * 0.42 + vWaterWorldPos.z * 0.36) * 0.5 + 0.5;
float softBreak = watNoise(vWaterWorldPos.xz * 0.9 + vec2(uTime * 0.22, -uTime * 0.14));
float foamLace = rimSurf * smoothstep(0.34, 0.76, softBreak * 0.65 + surfWave * 0.35) * (0.68 + uStorm * 0.22);

// Soft luminous sea-glass caustics shimmer in shallow turquoise water
float shallowMask = smoothstep(0.18, 0.42, diffuseColor.a) * (1.0 - smoothstep(0.68, 0.88, diffuseColor.a));
float caust1 = watNoise(vWaterWorldPos.xz * 0.72 + vec2(uTime * 0.28, uTime * 0.18));
float caust2 = watNoise(vWaterWorldPos.xz * 0.92 - vec2(uTime * 0.22, -uTime * 0.25));
float caustics = pow(max(0.0, 1.0 - abs(caust1 - caust2) * 2.8), 3.0) * shallowMask * (0.18 * (1.0 - uNight * 0.6));

// Subtle sky fresnel sheen & gentle sunlit sparkle
vec3 viewDirW = normalize(cameraPosition - vWaterWorldPos);
float fresnel = pow(1.0 - clamp(viewDirW.y, 0.0, 1.0), 3.0);
vec3 skyTint = mix(vec3(0.66, 0.90, 0.94), vec3(0.22, 0.32, 0.46), uNight);
skyTint = mix(skyTint, vec3(0.56, 0.64, 0.70), uStorm * 0.7);
vec3 halfDir = normalize(uSunDir + viewDirW);
float specSpark = pow(max(0.0, halfDir.y), 110.0) * 0.42 * (1.0 - uStorm * 0.65);

diffuseColor.rgb = mix(diffuseColor.rgb, skyTint, fresnel * 0.20 * step(0.08, diffuseColor.a));
diffuseColor.rgb += vec3(0.32, 0.68, 0.66) * caustics;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.97, 0.96), clamp(foamLace, 0.0, 0.80));
diffuseColor.rgb += mix(vec3(1.0, 0.98, 0.90), vec3(0.75, 0.86, 1.0), uNight) * specSpark * smoothstep(0.14, 0.34, diffuseColor.a);
diffuseColor.a = clamp(diffuseColor.a + foamLace * 0.22, 0.0, 0.92);`
          );
      };
    };

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
    });
    applyTerrainGrainShader(terrainMat);
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    terrainMesh.castShadow = true;
    scene.add(terrainMesh);

    // 9b. Continuous Outerland — the world does not end at the sandbox; the
    //     border is offset OUTWARD as a rounded rectangle in 40 rings that grow
    //     geometrically (first ring exactly one cell wide, so the tessellation
    //     matches the sandbox's, then coarser as it recedes past the fog).
    //
    //     Two things matter for the seam being invisible:
    //       • ring 0 sits on the sandbox's own border vertices at their exact
    //         heights, and every displacement term is multiplied by a ramp that
    //         is 0 at t=0 — so the join is smooth, not a welded crease;
    //       • it uses the identical material + colour ramp as the sandbox.
    //
    //     Offsetting along the border's *outward normal* (rather than radially
    //     from the centre, as before) is what removes the big straight-edged
    //     diamond silhouette: rings stay parallel to the edge they came from,
    //     corners round off, and a low-frequency warp makes the outline organic.
    const oc = env.outer;
    const OR = oc.rings;
    const CORNER_FAN = 7;
    const vx = (col) => -W / 2 + col * (W / (W - 1));
    const vz = (row) => -H / 2 + row * (H / (H - 1));

    const border = [];
    const addPt = (col, row, nx, nz) =>
      border.push({ x: vx(col), z: vz(row), nx, nz, i: row * W + col });
    const addCorner = (col, row, ax, az, bx, bz) => {
      for (let k = 1; k <= CORNER_FAN; k++) {
        const a = k / (CORNER_FAN + 1);
        const nx = ax + (bx - ax) * a, nz = az + (bz - az) * a;
        const l = Math.hypot(nx, nz) || 1;
        addPt(col, row, nx / l, nz / l);
      }
    };
    for (let col = 0; col < W; col++) addPt(col, 0, 0, -1);            // north edge
    addCorner(W - 1, 0, 0, -1, 1, 0);
    for (let row = 1; row < H; row++) addPt(W - 1, row, 1, 0);         // east edge
    addCorner(W - 1, H - 1, 1, 0, 0, 1);
    for (let col = W - 2; col >= 0; col--) addPt(col, H - 1, 0, 1);    // south edge
    addCorner(0, H - 1, 0, 1, -1, 0);
    for (let row = H - 2; row >= 1; row--) addPt(0, row, -1, 0);       // west edge
    addCorner(0, 0, -1, 0, 0, -1);
    const P = border.length;

    // Geometric ring spacing: step0 units at the border, reaching `reach` total.
    const ringD = new Float32Array(OR + 1);
    {
      let lo = 1.0001, hi = 2.0;
      for (let it = 0; it < 80; it++) {
        const r = (lo + hi) / 2;
        const s = (oc.step0 * (Math.pow(r, OR) - 1)) / (r - 1);
        if (s < oc.reach) lo = r; else hi = r;
      }
      const r = (lo + hi) / 2;
      let d = 0;
      for (let j = 0; j <= OR; j++) { ringD[j] = d; d += oc.step0 * Math.pow(r, j); }
    }
    // How strongly each ring follows a live edit of the sandbox border.
    const ringFollow = new Float32Array(OR + 1);
    for (let j = 0; j <= OR; j++) ringFollow[j] = 1 - _smooth(0, 10, ringD[j]);

    const outPos = new Float32Array((OR + 1) * P * 3);
    const outCol = new Float32Array((OR + 1) * P * 3);
    const outBaseY = new Float32Array((OR + 1) * P); // pristine heights (pre-edit)
    const outBaseCol = new Float32Array((OR + 1) * P * 3); // dry colours, pre-wetness
    const outerBorderSurf = new Float32Array(P); // sim water level along the border
    const baseE0 = new Float32Array(P);

    const buildOuter = () => {
      const elev0 = simRef.current ? simRef.current.elev : null;
      for (let p = 0; p < P; p++) {
        const b = border[p];
        const e0 = elev0 ? elev0[b.i] : 0;
        baseE0[p] = e0;
        // Is this stretch of border dry land or already water? Decides whether the
        // world continues as coast+ocean or as inland country.
        const landiness = _smooth(-0.15, 1.5, e0);
        // Low-frequency warp of the offset distance → organic outline, no rectangle.
        const warp =
          1 +
          (_fbm(b.x * 0.007 + 3.3, b.z * 0.007 + 7.7) - 0.5) * 0.6 +
          (_fbm(b.x * 0.021 + 19.1, b.z * 0.021 + 4.3) - 0.5) * 0.24;

        for (let j = 0; j <= OR; j++) {
          const t = j / OR;
          // Warp fades out far away so distant rings can never fold over each other.
          const dEff = ringD[j] * (1 + (warp - 1) * (1 - _smooth(0.3, 0.95, t)));
          const wx = b.x + b.nx * dEff;
          const wz = b.z + b.nz * dEff;

          let far;
          if (oc.sea) {
            const landFar = Math.max(e0 * 0.55, 0.7) + oc.rise * 0.45;
            far = oc.seabed + (landFar - oc.seabed) * landiness;
          } else {
            // Inland maps open DOWNWARD into lower country, so the surrounding
            // land can never rise up and occlude the play area — and so a river
            // leaving the map keeps its channel instead of being filled in.
            far = e0 * 0.45;
          }

          let h = e0 + (far - e0) * _smooth(0, 1, t);
          const nr = _smooth(0, 0.16, t); // every wrinkle starts at zero on the seam
          h += (_fbm(wx * oc.freq, wz * oc.freq) - 0.5) * oc.amp * nr;
          h += (_fbm(wx * oc.freq * 3.1 + 31.7, wz * oc.freq * 3.1 + 13.3) - 0.5) * oc.amp * 0.3 * nr;
          h += (_fbm(wx * oc.freq * 0.33 + 5.1, wz * oc.freq * 0.33 + 9.3) - 0.5) * oc.rise * _smooth(0.04, 0.6, t);
          // Extra relief concentrated in the band where the land crosses sea
          // level: without it the coast tracks the border's own elevation and so
          // runs in long straight lines parallel to the map edge. This is what
          // turns it into bays, spits and offshore sandbars.
          h += (_fbm(wx * oc.freq * 1.7 + 61.3, wz * oc.freq * 1.7 + 45.9) - 0.5) *
            oc.amp * 1.5 * _smooth(0.02, 0.14, t) * (1 - _smooth(0.34, 0.8, t));

          const vi = (j * P + p) * 3;
          outPos[vi] = wx; outPos[vi + 1] = h; outPos[vi + 2] = wz;
          outBaseY[j * P + p] = h;
          const cc = colorFor(h, env.colors);
          const tn = groundTint(wx, wz);
          outBaseCol[vi] = cc[0] + tn;
          outBaseCol[vi + 1] = cc[1] + tn * 0.92;
          outBaseCol[vi + 2] = cc[2] + tn * 0.78;
          outCol[vi] = outBaseCol[vi]; outCol[vi + 1] = outBaseCol[vi + 1]; outCol[vi + 2] = outBaseCol[vi + 2];
        }
      }
    };
    if (ENABLE_OUTER_WORLD) buildOuter();

    const outIdx = [];
    if (ENABLE_OUTER_WORLD) {
      for (let j = 0; j < OR; j++) {
        for (let p = 0; p < P; p++) {
          const pn = (p + 1) % P;
          const a = j * P + p, b = j * P + pn, c = (j + 1) * P + p, d = (j + 1) * P + pn;
          outIdx.push(a, c, b, b, c, d);
        }
      }
    }
    const outGeo = new THREE.BufferGeometry();
    outGeo.setAttribute("position", new THREE.BufferAttribute(outPos, 3));
    outGeo.setAttribute("color", new THREE.BufferAttribute(outCol, 3));
    if (outIdx.length) outGeo.setIndex(outIdx);
    if (ENABLE_OUTER_WORLD) outGeo.computeVertexNormals();
    const outMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    if (ENABLE_OUTER_WORLD) applyTerrainGrainShader(outMat);
    const outerMesh = new THREE.Mesh(outGeo, outMat);
    outerMesh.receiveShadow = false;
    outerMesh.visible = false;
    scene.add(outerMesh);

    // 9c. Open-Water Sheet (hidden in Option C tabletop diorama mode)
    const owCol = new Float32Array(ENABLE_OUTER_WORLD ? (OR + 1) * P * 4 : 0);
    const owPos = new Float32Array(ENABLE_OUTER_WORLD ? (OR + 1) * P * 3 : 0);
    if (ENABLE_OUTER_WORLD) {
      for (let k = 0; k < (OR + 1) * P; k++) {
        owPos[k * 3] = outPos[k * 3];
        owPos[k * 3 + 1] = SEA_LEVEL;
        owPos[k * 3 + 2] = outPos[k * 3 + 2];
        const depth = SEA_LEVEL - outBaseY[k];
        const kk = _smooth(0.02, 1.7, depth);
        const wS = env.water.shallow, wD = env.water.deep;
        owCol[k * 4] = wS[0] + (wD[0] - wS[0]) * kk;
        owCol[k * 4 + 1] = wS[1] + (wD[1] - wS[1]) * kk;
        owCol[k * 4 + 2] = wS[2] + (wD[2] - wS[2]) * kk;
        owCol[k * 4 + 3] = depth <= 0 ? 0 : 0.25 + 0.7 * kk;
      }
    }
    const owGeo = new THREE.BufferGeometry();
    owGeo.setAttribute("position", new THREE.BufferAttribute(owPos, 3));
    owGeo.setAttribute("color", new THREE.BufferAttribute(owCol, 4));
    if (outIdx.length) owGeo.setIndex(outIdx);
    if (ENABLE_OUTER_WORLD) owGeo.computeVertexNormals();
    const owMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      transparent: true,
      roughness: 0.18,
      metalness: 0.04,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    if (ENABLE_OUTER_WORLD) applyStylizedWaterShader(owMat);
    const outerWater = new THREE.Mesh(owGeo, owMat);
    outerWater.renderOrder = 1;
    outerWater.visible = false;
    scene.add(outerWater);

    // 9d. Option C Floating Cutaway Diorama Slab + Translucent Turquoise Water Walls + Studio Drop Shadow
    const SLAB_BOTTOM = -6.0;
    const slabEdges = [
      // South (+Z) left -> right
      { nx: 0, nz: 1, segs: W - 1, at: (s) => ({ x: vx(s), z: vz(H - 1), i: (H - 1) * W + s }) },
      // East (+X) front -> back
      { nx: 1, nz: 0, segs: H - 1, at: (s) => ({ x: vx(W - 1), z: vz(H - 1 - s), i: (H - 1 - s) * W + (W - 1) }) },
      // North (-Z) right -> left
      { nx: 0, nz: -1, segs: W - 1, at: (s) => ({ x: vx(W - 1 - s), z: vz(0), i: W - 1 - s }) },
      // West (-X) back -> front
      { nx: -1, nz: 0, segs: H - 1, at: (s) => ({ x: vx(0), z: vz(s), i: s * W }) },
    ];
    let totalEdgeSegs = 0;
    for (const ed of slabEdges) totalEdgeSegs += ed.segs;

    // Earth cutaway wall: 2 vertical bands (thin grass/sand lip + warm sandstone-tan strata) = 4 tris = 12 verts/seg
    const slabVertCount = totalEdgeSegs * 12;
    const slabPos = new Float32Array(slabVertCount * 3);
    const slabNrm = new Float32Array(slabVertCount * 3);
    const slabCol = new Float32Array(slabVertCount * 3);
    const slabGeo = new THREE.BufferGeometry();
    slabGeo.setAttribute("position", new THREE.BufferAttribute(slabPos, 3));
    slabGeo.setAttribute("normal", new THREE.BufferAttribute(slabNrm, 3));
    slabGeo.setAttribute("color", new THREE.BufferAttribute(slabCol, 3));
    const slabMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
    });
    const slabSkirtMesh = new THREE.Mesh(slabGeo, slabMat);
    slabSkirtMesh.castShadow = true;
    slabSkirtMesh.receiveShadow = true;
    scene.add(slabSkirtMesh);

    const slabBottomGeo = new THREE.PlaneGeometry(W, H);
    slabBottomGeo.rotateX(Math.PI / 2);
    const slabBottomMat = new THREE.MeshStandardMaterial({ color: 0x806e54, roughness: 0.96, metalness: 0.0 });
    const slabBottomMesh = new THREE.Mesh(slabBottomGeo, slabBottomMat);
    slabBottomMesh.position.y = SLAB_BOTTOM;
    slabBottomMesh.castShadow = true;
    scene.add(slabBottomMesh);

    // Translucent turquoise glass water cutaway wall (2 vertical bands: body + bright aqua meniscus) = 12 verts/seg
    const waterWallPos = new Float32Array(slabVertCount * 3);
    const waterWallNrm = new Float32Array(slabVertCount * 3);
    const waterWallCol = new Float32Array(slabVertCount * 4);
    const waterWallGeo = new THREE.BufferGeometry();
    waterWallGeo.setAttribute("position", new THREE.BufferAttribute(waterWallPos, 3));
    waterWallGeo.setAttribute("normal", new THREE.BufferAttribute(waterWallNrm, 3));
    waterWallGeo.setAttribute("color", new THREE.BufferAttribute(waterWallCol, 4));
    const waterWallMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      transparent: true,
      roughness: 0.08,
      metalness: 0.05,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    const slabWaterWallMesh = new THREE.Mesh(waterWallGeo, waterWallMat);
    slabWaterWallMesh.renderOrder = 3;
    scene.add(slabWaterWallMesh);

    const updateDioramaSlab = (elevArr, surfArr, wPosArr, rebuildEarth = true) => {
      let ptr = 0;
      let wPtr = 0;
      const writeTri = (arr, p, ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz, nArr) => {
        arr[p * 3] = ax; arr[p * 3 + 1] = ay; arr[p * 3 + 2] = az;
        arr[(p + 1) * 3] = bx; arr[(p + 1) * 3 + 1] = by; arr[(p + 1) * 3 + 2] = bz;
        arr[(p + 2) * 3] = cx; arr[(p + 2) * 3 + 1] = cy; arr[(p + 2) * 3 + 2] = cz;
        for (let k = 0; k < 3; k++) {
          nArr[(p + k) * 3] = nx; nArr[(p + k) * 3 + 1] = ny; nArr[(p + k) * 3 + 2] = nz;
        }
      };
      const writeCol3 = (arr, p, c0, c1, c2) => {
        arr[p * 3] = c0[0]; arr[p * 3 + 1] = c0[1]; arr[p * 3 + 2] = c0[2];
        arr[(p + 1) * 3] = c1[0]; arr[(p + 1) * 3 + 1] = c1[1]; arr[(p + 1) * 3 + 2] = c1[2];
        arr[(p + 2) * 3] = c2[0]; arr[(p + 2) * 3 + 1] = c2[1]; arr[(p + 2) * 3 + 2] = c2[2];
      };
      const writeCol4 = (arr, p, c0, c1, c2) => {
        arr[p * 4] = c0[0]; arr[p * 4 + 1] = c0[1]; arr[p * 4 + 2] = c0[2]; arr[p * 4 + 3] = c0[3];
        arr[(p + 1) * 4] = c1[0]; arr[(p + 1) * 4 + 1] = c1[1]; arr[(p + 1) * 4 + 2] = c1[2]; arr[(p + 1) * 4 + 3] = c1[3];
        arr[(p + 2) * 4] = c2[0]; arr[(p + 2) * 4 + 1] = c2[1]; arr[(p + 2) * 4 + 2] = c2[2]; arr[(p + 2) * 4 + 3] = c2[3];
      };
      const grassLip = [0.24, 0.44, 0.08];
      const sandLip = [0.76, 0.64, 0.40];
      const strataTop = [0.56, 0.45, 0.29];
      const strataMid = [0.58, 0.46, 0.31];
      const strataBot = [0.43, 0.33, 0.21];
      const wTopC = [0.06, 0.62, 0.76, 0.76];
      const wBotC = [0.03, 0.34, 0.54, 0.84];
      const menC = [0.58, 0.94, 0.96, 0.96];
      const menBotC = [0.18, 0.74, 0.82, 0.88];

      for (const ed of slabEdges) {
        const { nx, nz } = ed;
        for (let s = 0; s < ed.segs; s++) {
          const A = ed.at(s);
          const B = ed.at(s + 1);
          const ea = elevArr[A.i];
          const eb = elevArr[B.i];

          if (rebuildEarth) {
            const lipA = Math.max(SLAB_BOTTOM + 0.2, ea - 0.30);
            const lipB = Math.max(SLAB_BOTTOM + 0.2, eb - 0.30);
            const cLipA = ea > 0.12 ? grassLip : sandLip;
            const cLipB = eb > 0.12 ? grassLip : sandLip;
            const cTopA = ea > 0.12 ? strataTop : sandLip;
            const cTopB = eb > 0.12 ? strataTop : sandLip;

            // Band 1: Thin turf / sand lip
            writeTri(slabPos, ptr, A.x, ea, A.z, A.x, lipA, A.z, B.x, eb, B.z, nx, 0, nz, slabNrm);
            writeCol3(slabCol, ptr, cLipA, cLipA, cLipB);
            ptr += 3;
            writeTri(slabPos, ptr, B.x, eb, B.z, A.x, lipA, A.z, B.x, lipB, B.z, nx, 0, nz, slabNrm);
            writeCol3(slabCol, ptr, cLipB, cLipA, cLipB);
            ptr += 3;

            // Band 2: Matte sandstone earth cutaway wall down to SLAB_BOTTOM
            writeTri(slabPos, ptr, A.x, lipA, A.z, A.x, SLAB_BOTTOM, A.z, B.x, lipB, B.z, nx, 0, nz, slabNrm);
            writeCol3(slabCol, ptr, ea > 0.12 ? strataMid : cTopA, strataBot, eb > 0.12 ? strataMid : cTopB);
            ptr += 3;
            writeTri(slabPos, ptr, B.x, lipB, B.z, A.x, SLAB_BOTTOM, A.z, B.x, SLAB_BOTTOM, B.z, nx, 0, nz, slabNrm);
            writeCol3(slabCol, ptr, eb > 0.12 ? strataMid : cTopB, strataBot, strataBot);
            ptr += 3;
          }

          // Translucent turquoise glass water wall where water meets border
          const sa = surfArr[A.i];
          const sb = surfArr[B.i];
          const wa = sa > -1e30 ? (wPosArr ? wPosArr[A.i * 3 + 1] : sa) : -999;
          const wb = sb > -1e30 ? (wPosArr ? wPosArr[B.i * 3 + 1] : sb) : -999;
          const hasA = wa > ea + 0.03;
          const hasB = wb > eb + 0.03;
          if (hasA || hasB) {
            const topA = Math.max(ea, hasA ? wa : eb);
            const topB = Math.max(eb, hasB ? wb : ea);
            const menA = Math.max(ea, topA - 0.14);
            const menB = Math.max(eb, topB - 0.14);
            const ox = nx * 0.04;
            const oz = nz * 0.04;
            const ax = A.x + ox, az = A.z + oz;
            const bx = B.x + ox, bz = B.z + oz;
            // Water meniscus rim band
            writeTri(waterWallPos, wPtr, ax, topA, az, ax, menA, az, bx, topB, bz, nx, 0, nz, waterWallNrm);
            writeCol4(waterWallCol, wPtr, menC, menBotC, menC);
            wPtr += 3;
            writeTri(waterWallPos, wPtr, bx, topB, bz, ax, menA, az, bx, menB, bz, nx, 0, nz, waterWallNrm);
            writeCol4(waterWallCol, wPtr, menC, menBotC, menBotC);
            wPtr += 3;
            // Translucent turquoise glass water body
            writeTri(waterWallPos, wPtr, ax, menA, az, ax, ea, az, bx, menB, bz, nx, 0, nz, waterWallNrm);
            writeCol4(waterWallCol, wPtr, wTopC, wBotC, wTopC);
            wPtr += 3;
            writeTri(waterWallPos, wPtr, bx, menB, bz, ax, ea, az, bx, eb, bz, nx, 0, nz, waterWallNrm);
            writeCol4(waterWallCol, wPtr, wTopC, wBotC, wBotC);
            wPtr += 3;
          }
        }
      }
      if (rebuildEarth) {
        slabGeo.attributes.position.needsUpdate = true;
        slabGeo.attributes.normal.needsUpdate = true;
        slabGeo.attributes.color.needsUpdate = true;
      }
      waterWallGeo.setDrawRange(0, wPtr);
      waterWallGeo.attributes.position.needsUpdate = true;
      waterWallGeo.attributes.normal.needsUpdate = true;
      waterWallGeo.attributes.color.needsUpdate = true;
    };

    // Soft studio ambient drop shadow + real sun shadow catcher beneath floating slab
    const makeSoftShadowTex = () => {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext("2d");
      ctx.clearRect(0, 0, 256, 256);
      ctx.filter = "blur(16px)";
      ctx.fillStyle = "rgba(64, 48, 34, 0.44)";
      ctx.beginPath();
      ctx.roundRect(34, 34, 188, 188, 22);
      ctx.fill();
      const tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    };
    const studioDropShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(136, 104).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: makeSoftShadowTex(), transparent: true, depthWrite: false })
    );
    studioDropShadow.position.set(-6.8, SLAB_BOTTOM - 0.06, 4.2);
    studioDropShadow.renderOrder = 0;
    scene.add(studioDropShadow);

    const studioShadowCatcher = new THREE.Mesh(
      new THREE.PlaneGeometry(190, 190).rotateX(-Math.PI / 2),
      new THREE.ShadowMaterial({ color: 0x5c4c38, opacity: 0.24 })
    );
    studioShadowCatcher.position.set(0, SLAB_BOTTOM - 0.02, 0);
    studioShadowCatcher.receiveShadow = true;
    scene.add(studioShadowCatcher);

    // The swell is a sum of three plane waves, so each term splits into
    // sin(kx)cos(wt) +/- cos(kx)sin(wt). Baking the per-vertex sin/cos of the spatial
    // part once means the per-frame cost is six multiply-adds instead of three
    // sin() calls across ~20k vertices.
    // A smoothed copy of the surrounding ground, used ONLY as the base for rain
    // lying on it. Draping the flood straight over the real heightfield makes the
    // water surface as bumpy as the land, and the ring mesh coarsens with distance,
    // so that showed up as concentric terraces. Blur is faded in from ring 0 so the
    // border still matches the play area's own water level exactly.
    const outSmoothY = new Float32Array(ENABLE_OUTER_WORLD ? (OR + 1) * P : 0);
    const smoothOuter = () => {
      if (!ENABLE_OUTER_WORLD) return;
      outSmoothY.set(outBaseY);
      const tmp = new Float32Array((OR + 1) * P);
      for (let pass = 0; pass < 5; pass++) {
        tmp.set(outSmoothY);
        for (let j = 0; j <= OR; j++) {
          const w = _smooth(0, 6, j); // ring 0 stays untouched
          if (w <= 0) continue;
          for (let p = 0; p < P; p++) {
            const k = j * P + p;
            const avg =
              (tmp[k] +
                tmp[j * P + ((p + 1) % P)] +
                tmp[j * P + ((p - 1 + P) % P)] +
                tmp[Math.max(j - 1, 0) * P + p] +
                tmp[Math.min(j + 1, OR) * P + p]) / 5;
            outSmoothY[k] = tmp[k] + (avg - tmp[k]) * w;
          }
        }
      }
    };
    if (ENABLE_OUTER_WORLD) smoothOuter();

    const owTint = new Float32Array(ENABLE_OUTER_WORLD ? (OR + 1) * P : 0);
    if (ENABLE_OUTER_WORLD) {
      for (let k = 0; k < (OR + 1) * P; k++) owTint[k] = groundTint(owPos[k * 3], owPos[k * 3 + 2]);
    }

    const owBasis = new Float32Array(ENABLE_OUTER_WORLD ? (OR + 1) * P * 6 : 0);
    let owSwellRings = OR;
    if (ENABLE_OUTER_WORLD) {
      for (let j = 0; j <= OR; j++) if (ringD[j] <= 120) owSwellRings = j;
      for (let k = 0; k < (OR + 1) * P; k++) {
        const wx = owPos[k * 3], wz = owPos[k * 3 + 2];
        owBasis[k * 6] = Math.sin(wx * 0.085);
        owBasis[k * 6 + 1] = Math.cos(wx * 0.085);
        owBasis[k * 6 + 2] = Math.sin(wz * 0.061);
        owBasis[k * 6 + 3] = Math.cos(wz * 0.061);
        owBasis[k * 6 + 4] = Math.sin((wx + wz) * 0.155);
        owBasis[k * 6 + 5] = Math.cos((wx + wz) * 0.155);
      }
    }

    // ── Weather state shared by the sandbox and the world around it ──────────
    // `wetness` drives how dark/slick every ground surface looks; `swellAmp`
    // drives the one water displacement both sheets use. The surrounding world is
    // purely presentational — it is never raycast, so it stays non-interactive.
    let wetness = 0;
    let lastWetness = -1;
    let swellAmp = 0;
    let owWasAnimating = false;
    let owColDirty = true;
    let lastActive = 0;
    // Scratch for the water-sheet dilation, and how deep the play area's rainwater
    // is on average — the figure the surrounding world floods to.
    const wSurf = new Float32Array(W * H);
    const wSurfTmp = new Float32Array(W * H);
    let bgDepth = 0;
    const boatAnchors = [];
    // How quickly the open water relaxes from the sandbox's own water level (ring 0)
    // out to the global sea level — this is what carries a storm surge offshore.
    const waterRelax = new Float32Array(OR + 1);
    for (let j = 0; j <= OR; j++) waterRelax[j] = _smooth(0, 0.22, j / OR);

    // Terraforming a border cell must drag the surrounding world with it, or the
    // seam tears open. Cheap: shift the first ~10 units of rings by the delta.
    let lastPerimSum = NaN;
    const reweldOuter = (elev) => {
      for (let p = 0; p < P; p++) {
        const de = elev[border[p].i] - baseE0[p];
        for (let j = 0; j <= OR; j++) {
          const f = ringFollow[j];
          if (f <= 0) break;
          const k = j * P + p;
          const h = outBaseY[k] + de * f;
          outPos[k * 3 + 1] = h;
          const cc = colorFor(h, env.colors);
          const tn = groundTint(outPos[k * 3], outPos[k * 3 + 2]);
          outBaseCol[k * 3] = cc[0] + tn;
          outBaseCol[k * 3 + 1] = cc[1] + tn * 0.92;
          outBaseCol[k * 3 + 2] = cc[2] + tn * 0.78;
          outCol[k * 3] = outBaseCol[k * 3];
          outCol[k * 3 + 1] = outBaseCol[k * 3 + 1];
          outCol[k * 3 + 2] = outBaseCol[k * 3 + 2];
        }
      }
      outGeo.attributes.position.needsUpdate = true;
      outGeo.attributes.color.needsUpdate = true;
      outGeo.computeVertexNormals();
      lastWetness = -1; // colours were just reset to dry — re-apply the wet tint
      owColDirty = true; // the seabed moved, so open-water depths did too
      smoothOuter();
    };

    // 10. Water Surface Mesh Setup — a 4-component colour attribute gives every
    //     vertex its own alpha, so puddles stay glassy while deep water turns
    //     opaque and matches the open-water sheet exactly at the border.
    const waterGeo = new THREE.PlaneGeometry(W, H, W - 1, H - 1);
    waterGeo.rotateX(-Math.PI / 2);

    const waterColors = new Float32Array(W * H * 4);
    waterGeo.setAttribute("color", new THREE.BufferAttribute(waterColors, 4));

    const waterMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      transparent: true,
      roughness: 0.12,
      metalness: 0.2,
      depthWrite: false,
    });
    applyStylizedWaterShader(waterMat);
    {
      const wn = waterGeo.attributes.normal.array;
      for (let k = 0; k < wn.length; k += 3) { wn[k] = 0; wn[k + 1] = 1; wn[k + 2] = 0; }
    }
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.renderOrder = 2;
    scene.add(waterMesh);

    // 11. Dynamic 3D Rain Particles System
    // Rain has to fall on the WHOLE world. Confining it to a box around the play
    // area meant that during a downpour the rain itself outlined the sandbox.
    const RAIN_SPAN = 300;
    const RAIN_TOP = 70;
    const rainCount = 9000;
    const rainGeo = new THREE.BufferGeometry();
    const rainPositions = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * RAIN_SPAN;
      const ry = Math.random() * RAIN_TOP;
      const rz = (Math.random() - 0.5) * RAIN_SPAN;

      rainPositions[i * 6] = rx;
      rainPositions[i * 6 + 1] = ry;
      rainPositions[i * 6 + 2] = rz;
      rainPositions[i * 6 + 3] = rx - 0.4;
      rainPositions[i * 6 + 4] = ry - 1.6;
      rainPositions[i * 6 + 5] = rz;
    }
    rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
    const rainLinesMat = new THREE.LineBasicMaterial({
      color: 0xa8d0f5,
      transparent: true,
      opacity: 0.65,
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainLinesMat);
    rainLines.renderOrder = 3;
    scene.add(rainLines);

    // 13. Interactive Terrain-Draped Brush Cursor Ring (concentric circles + center cross)
    const ringMat = new THREE.LineBasicMaterial({
      color: 0xd9442b,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const brushRing = new THREE.LineSegments(new THREE.BufferGeometry(), ringMat);
    brushRing.visible = false;
    brushRing.renderOrder = 7;
    scene.add(brushRing);

    // 13b. Selection Gizmo (oriented gold footprint frame + heading chevron + stilt clearance plane)
    const selectionGroup = new THREE.Group();
    selectionGroup.visible = false;
    const selOuterMat = new THREE.MeshBasicMaterial({
      color: 0xf4b942,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const selFrameLineMat = new THREE.LineBasicMaterial({
      color: 0xf4b942,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
    const selFrameLines = new THREE.LineSegments(new THREE.BufferGeometry(), selFrameLineMat);
    selFrameLines.renderOrder = 6;
    selectionGroup.add(selFrameLines);
    const selChevron = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.72, 4).rotateX(Math.PI / 2),
      selOuterMat
    );
    selChevron.position.set(0, 0.14, 1.85);
    selChevron.renderOrder = 6;
    selectionGroup.add(selChevron);
    const clearanceMat = new THREE.MeshBasicMaterial({
      color: 0x3ba99c,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const clearanceDisc = new THREE.Mesh(
      new THREE.BufferGeometry(),
      clearanceMat
    );
    clearanceDisc.renderOrder = 4;
    clearanceDisc.visible = false;
    selectionGroup.add(clearanceDisc);
    scene.add(selectionGroup);

    // 13c. Ghost Placement Preview Group (+ specialization ring + terrain-draped footprint & size badge)
    const ghostGroup = new THREE.Group();
    ghostGroup.visible = false;
    scene.add(ghostGroup);

    const ghostBoostRingMat = new THREE.MeshBasicMaterial({
      color: 0xe9b44c,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ghostBoostRing = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 1.0, 48).rotateX(-Math.PI / 2),
      ghostBoostRingMat
    );
    ghostBoostRing.visible = false;
    ghostBoostRing.renderOrder = 4;
    scene.add(ghostBoostRing);

    const ghostPadGroup = new THREE.Group();
    ghostPadGroup.visible = false;
    scene.add(ghostPadGroup);

    const ghostFootprintFillMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const ghostFootprintFill = new THREE.Mesh(new THREE.BufferGeometry(), ghostFootprintFillMat);
    ghostFootprintFill.renderOrder = 5;
    ghostPadGroup.add(ghostFootprintFill);

    const ghostFootprintLineMat = new THREE.LineBasicMaterial({
      color: 0x1f9d8b,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
    const ghostFootprintLines = new THREE.LineSegments(new THREE.BufferGeometry(), ghostFootprintLineMat);
    ghostFootprintLines.renderOrder = 7;
    ghostPadGroup.add(ghostFootprintLines);

    const ghostArrowPivot = new THREE.Group();
    ghostPadGroup.add(ghostArrowPivot);
    const ghostFrontArrowMat = new THREE.MeshBasicMaterial({
      color: 0x1f9d8b,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ghostArrowShape = new THREE.Shape();
    ghostArrowShape.moveTo(0, 0.58);
    ghostArrowShape.lineTo(-0.4, -0.18);
    ghostArrowShape.lineTo(0, -0.02);
    ghostArrowShape.lineTo(0.4, -0.18);
    ghostArrowShape.closePath();
    const ghostFrontArrow = new THREE.Mesh(
      new THREE.ShapeGeometry(ghostArrowShape).rotateX(Math.PI / 2),
      ghostFrontArrowMat
    );
    ghostFrontArrow.position.set(0, 0.05, 2.2);
    ghostFrontArrow.renderOrder = 8;
    ghostArrowPivot.add(ghostFrontArrow);

    const ghostBridgePivot = new THREE.Group();
    ghostPadGroup.add(ghostBridgePivot);
    const ghostBridgePadGeo = new THREE.RingGeometry(0.55, 0.95, 24).rotateX(-Math.PI / 2);
    const ghostBridgeEndAMat = new THREE.MeshBasicMaterial({
      color: 0x1f9d8b,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ghostBridgeEndBMat = new THREE.MeshBasicMaterial({
      color: 0x1f9d8b,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ghostBridgeEndA = new THREE.Mesh(ghostBridgePadGeo, ghostBridgeEndAMat);
    ghostBridgeEndA.visible = false;
    ghostBridgeEndA.renderOrder = 8;
    ghostBridgePivot.add(ghostBridgeEndA);
    const ghostBridgeEndB = new THREE.Mesh(ghostBridgePadGeo, ghostBridgeEndBMat);
    ghostBridgeEndB.visible = false;
    ghostBridgeEndB.renderOrder = 8;
    ghostBridgePivot.add(ghostBridgeEndB);

    // World-space floating tile-size pill sprite
    const ghostSizeCanvas = document.createElement("canvas");
    ghostSizeCanvas.width = 320;
    ghostSizeCanvas.height = 88;
    const ghostSizeCtx = ghostSizeCanvas.getContext("2d");
    const ghostSizeTexture = new THREE.CanvasTexture(ghostSizeCanvas);
    ghostSizeTexture.colorSpace = THREE.SRGBColorSpace;
    ghostSizeTexture.minFilter = THREE.LinearFilter;
    ghostSizeTexture.magFilter = THREE.LinearFilter;
    const ghostSizeMat = new THREE.SpriteMaterial({
      map: ghostSizeTexture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const ghostSizeSprite = new THREE.Sprite(ghostSizeMat);
    ghostSizeSprite.visible = false;
    ghostSizeSprite.renderOrder = 14;
    scene.add(ghostSizeSprite);

    // Local terrain-draped context grid, nearby occupied footprints & red conflict highlights
    const contextGridMat = new THREE.LineBasicMaterial({
      color: 0x5b4f42,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });
    const contextGridLines = new THREE.LineSegments(new THREE.BufferGeometry(), contextGridMat);
    contextGridLines.visible = false;
    contextGridLines.renderOrder = 4;
    scene.add(contextGridLines);

    const neighborOutlineMat = new THREE.LineBasicMaterial({
      color: 0x8c6d46,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    const neighborOutlines = new THREE.LineSegments(new THREE.BufferGeometry(), neighborOutlineMat);
    neighborOutlines.visible = false;
    neighborOutlines.renderOrder = 6;
    scene.add(neighborOutlines);

    const conflictOutlineMat = new THREE.LineBasicMaterial({
      color: 0xe03a26,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
    const conflictOutlines = new THREE.LineSegments(new THREE.BufferGeometry(), conflictOutlineMat);
    conflictOutlines.visible = false;
    conflictOutlines.renderOrder = 8;
    scene.add(conflictOutlines);

    const snapGuideMat = new THREE.LineBasicMaterial({
      color: 0xf4b942,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
    const snapGuideLines = new THREE.LineSegments(new THREE.BufferGeometry(), snapGuideMat);
    snapGuideLines.visible = false;
    snapGuideLines.renderOrder = 9;
    scene.add(snapGuideLines);

    // 13d. Data Lens Overlay & Selected Resident Ring & Build Puff Pool
    const overlayGroup = new THREE.Group();
    overlayGroup.visible = false;
    scene.add(overlayGroup);

    const residentRingMat = new THREE.MeshBasicMaterial({
      color: 0xe9b44c,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const residentRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.58, 24).rotateX(-Math.PI / 2),
      residentRingMat
    );
    residentRing.visible = false;
    residentRing.renderOrder = 5;
    scene.add(residentRing);

    const puffGroup = new THREE.Group();
    scene.add(puffGroup);

    const splineGroup = new THREE.Group();
    splineGroup.visible = false;
    scene.add(splineGroup);

    const cloudGroup = new THREE.Group();
    cloudGroup.visible = false;
    scene.add(cloudGroup);

    const birdGroup = new THREE.Group();
    scene.add(birdGroup);

    const fireflyGroup = new THREE.Group();
    scene.add(fireflyGroup);

    const vehicleGroup = new THREE.Group();
    scene.add(vehicleGroup);

    const flowGroup = new THREE.Group();
    flowGroup.visible = false;
    scene.add(flowGroup);

    const rescueFleetGroup = new THREE.Group();
    scene.add(rescueFleetGroup);

    const meadowGroup = new THREE.Group();
    scene.add(meadowGroup);

    const faunaGroup = new THREE.Group();
    scene.add(faunaGroup);

    // Hide translucent gizmos, meadow tufts, glass water walls & studio shadow planes during GTAO
    const hideForGBuffer = [
      brushRing,
      selectionGroup,
      ghostGroup,
      ghostBoostRing,
      ghostPadGroup,
      ghostSizeSprite,
      contextGridLines,
      neighborOutlines,
      conflictOutlines,
      overlayGroup,
      residentRing,
      puffGroup,
      splineGroup,
      cloudGroup,
      birdGroup,
      fireflyGroup,
      flowGroup,
      meadowGroup,
      waterMesh,
      outerWater,
      slabWaterWallMesh,
      studioDropShadow,
      studioShadowCatcher,
    ];
    const origGtaoRender = gtao.render.bind(gtao);
    gtao.render = (r, wb, rb, dt, ma) => {
      const vis = hideForGBuffer.map((o) => o.visible);
      for (let i = 0; i < hideForGBuffer.length; i++) hideForGBuffer[i].visible = false;
      const savedBeams = [];
      for (const entry of houseEntries.values()) {
        if (entry.lightBeam && entry.lightBeam.visible) {
          savedBeams.push(entry.lightBeam);
          entry.lightBeam.visible = false;
        }
      }
      origGtaoRender(r, wb, rb, dt, ma);
      for (let i = 0; i < hideForGBuffer.length; i++) hideForGBuffer[i].visible = vis[i];
      for (let i = 0; i < savedBeams.length; i++) savedBeams[i].visible = true;
    };

    // 14. Low-Poly Props Groups (quayGroup stays VISIBLE in GBuffer for crisp AO!)
    const mangGroup = new THREE.Group();
    const drnGroup = new THREE.Group();
    const hseGroup = new THREE.Group();
    const elemGroup = new THREE.Group();
    const residentGroup = new THREE.Group();
    const propsGroup = new THREE.Group();
    const quayGroup = new THREE.Group();

    scene.add(mangGroup);
    scene.add(drnGroup);
    scene.add(hseGroup);
    scene.add(elemGroup);
    scene.add(residentGroup);
    scene.add(propsGroup);
    scene.add(quayGroup);
    hideForGBuffer.push(mangGroup, propsGroup);

    // Pooled warm amber night/sunset accent lights (zero shadow cost)
    const warmLightA = new THREE.PointLight(0xffc275, 0, 28, 1.4);
    const warmLightB = new THREE.PointLight(0xffc275, 0, 28, 1.4);
    scene.add(warmLightA);
    scene.add(warmLightB);

    // ── Reusable Materials ───────────────────────────────────────────────────
    // Every surface the barangay is built from gets its own material rather than
    // being folded into a generic "wood" or "wall": thatch, sawali matting,
    // painted hollow-block and corrugated GI sheet are what make a Filipino
    // village legible as one, and at this scale the eye reads material before
    // it reads shape.
    const texLib = getTextureLibrary();
    const bambooMat = new THREE.MeshStandardMaterial({ color: 0x9a6b45, roughness: 0.88, map: texLib?.timberPlankMap || null });
    const nipaMat = new THREE.MeshStandardMaterial({
      color: 0xc89f4e, roughness: 0.94,
      map: texLib?.thatchMap || null, bumpMap: texLib?.thatchBump || null, bumpScale: 0.08,
    });
    const nipaDarkMat = new THREE.MeshStandardMaterial({ color: 0x9d7530, roughness: 0.94 });
    const sawaliMat = new THREE.MeshStandardMaterial({ color: 0xe6cd9c, roughness: 0.84, map: texLib?.sawaliMap || null });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x2c3f4d, roughness: 0.25, metalness: 0.1, emissive: 0x16242e, emissiveIntensity: 0.6,
    });
    // Sky-reflected window glass with painted muntins; crisp slate-blue in daylight, warm amber at dusk/night
    const windowLitMat = new THREE.MeshStandardMaterial({
      color: 0xd0e2ee, map: texLib?.windowGlassMap || null,
      roughness: 0.24, metalness: 0.08, emissive: 0xffb85c, emissiveIntensity: 0.06,
    });
    const lampGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfff0c4, roughness: 0.3, emissive: 0xffcb66, emissiveIntensity: 0.25,
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xf8f3ea, roughness: 0.86 });
    const concreteMat = new THREE.MeshStandardMaterial({
      color: 0xd4cdc0, roughness: 0.90,
      map: texLib?.stoneQuayMap || null, bumpMap: texLib?.stoneQuayBump || null, bumpScale: 0.07,
    });
    const rustMat = new THREE.MeshStandardMaterial({ color: 0x9c5b3c, roughness: 0.92 });
    const tarpMat = new THREE.MeshStandardMaterial({ color: 0x2f7fb5, roughness: 0.7 });

    const houseRoofColors = [0xd16a42, 0x4b9b96, 0xc45c3b, 0xb59862, 0x6f8f6a, 0x8ea39b];
    const houseWallColors = [0xf3ead8, 0xe9b85c, 0x88b899, 0xdf7e6b, 0xf1dfac];

    const drainBoxMat = new THREE.MeshStandardMaterial({ color: 0x5c6770 });
    const drainGrateMat = new THREE.MeshBasicMaterial({ color: 0x3ba99c, side: THREE.DoubleSide });
    const warningFlagMat = new THREE.MeshBasicMaterial({ color: 0xd9442b });

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x8c623e, roughness: 0.86,
      map: texLib?.timberPlankMap || null, bumpMap: texLib?.timberPlankBump || null, bumpScale: 0.05,
    });
    const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x76b049, roughness: 0.88, side: THREE.DoubleSide });
    const leafMidMat = new THREE.MeshStandardMaterial({ color: 0x6ea442, roughness: 0.88, side: THREE.DoubleSide });
    const leafLightMat = new THREE.MeshStandardMaterial({ color: 0x86bc52, roughness: 0.88, side: THREE.DoubleSide });
    const bananaMat = new THREE.MeshStandardMaterial({ color: 0x6ea442, roughness: 0.88, side: THREE.DoubleSide });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0xc8c0b0, roughness: 0.92 });

    // Sculptural Option C matte clay foliage material kit with warm olive shadow floor
    const foliageMats = {
      palmBarkMat: new THREE.MeshStandardMaterial({
        color: 0xa6805c, roughness: 0.90, map: texLib?.timberPlankMap || null,
      }),
      palmFrondMat: applySculptedFoliageShader(
        new THREE.MeshStandardMaterial({ color: 0x76b049, roughness: 0.88, side: THREE.DoubleSide }),
        "habagat-sculpt-palm-v2"
      ),
      leafTopMat: applySculptedFoliageShader(
        new THREE.MeshStandardMaterial({ color: 0x86bc52, roughness: 0.88, side: THREE.DoubleSide }),
        "habagat-sculpt-top-v2"
      ),
      leafMidMat: applySculptedFoliageShader(
        new THREE.MeshStandardMaterial({ color: 0x6ea442, roughness: 0.89, side: THREE.DoubleSide }),
        "habagat-sculpt-mid-v2"
      ),
      leafBaseMat: applySculptedFoliageShader(
        new THREE.MeshStandardMaterial({ color: 0x528232, roughness: 0.90 }),
        "habagat-sculpt-base-v2"
      ),
      bananaStemMat: new THREE.MeshStandardMaterial({ color: 0x6ea442, roughness: 0.88 }),
      coastalRockMat: new THREE.MeshStandardMaterial({ color: 0xc8c0b0, roughness: 0.92 }),
      coconutMat: new THREE.MeshStandardMaterial({ color: 0x8c643c, roughness: 0.88 }),
      flowerMats: [
        new THREE.MeshStandardMaterial({ color: 0xe27e68, roughness: 0.86 }),
        new THREE.MeshStandardMaterial({ color: 0xf2d476, roughness: 0.86 }),
        new THREE.MeshStandardMaterial({ color: 0xfaf3e6, roughness: 0.86 }),
      ],
    };

    const swatchCache = new Map();
    const factoryMats = {
      getSwatch: createSwatchMaterialGetter(swatchCache, {}, texLib),
      texLib,
      windowLitMat,
      lampGlowMat,
      bambooMat,
      sawaliMat,
      trimMat,
      concreteMat,
      rustMat,
      drainBoxMat,
      warningFlagMat,
      woodMat,
      leafMidMat: foliageMats.leafMidMat,
      leafLightMat: foliageMats.leafTopMat,
    };

    const lampGroundGlowMat = new THREE.MeshBasicMaterial({
      color: 0xffc66e,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const lampGroundGeo = new THREE.CircleGeometry(3.8, 18).rotateX(-Math.PI / 2);

    // ── World scale ──────────────────────────────────────────────────────────
    // One terrain cell is one world unit, and the map is 96×64 cells. The props
    // used to be built at ~0.75u — SMALLER than the cell they stand on — so from
    // the isometric camera (~72u out) a house covered about a dozen pixels and
    // the whole barangay read as confetti sprinkled on a bedsheet. Treating a
    // cell as roughly 4 m puts a 10 m house at ~2.5u, which is the proportion
    // everything below is now built to.

    // ── Barangay Building Creators ───────────────────────────────────────────
    const createNipaHut = (variant = 0) => {
      const g = new THREE.Group();
      const thatch = variant % 2 ? nipaDarkMat : nipaMat;

      // Stilts, with the cross-bracing that actually keeps a bahay kubo standing.
      // Flood water running *under* a house is the whole point of the building
      // type, so the gap beneath the floor has to be visible.
      for (const sx of [-0.72, 0.72]) {
        for (const sz of [-0.72, 0.72]) {
          const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 1.0, 6), bambooMat);
          stilt.position.set(sx, 0.5, sz);
          stilt.castShadow = true;
          g.add(stilt);
        }
      }
      for (const sz of [-0.72, 0.72]) {
        const brace = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 0.07), bambooMat);
        brace.position.set(0, 0.72, sz);
        g.add(brace);
      }

      // Floor platform, deliberately wider than the walls so it reads as a deck.
      const floor = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.12, 1.95), bambooMat);
      floor.position.y = 1.03;
      floor.castShadow = true;
      g.add(floor);

      // Sawali-walled body with corner posts.
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.15, 1.65), sawaliMat);
      body.position.y = 1.68;
      body.castShadow = true;
      g.add(body);
      for (const sx of [-0.8, 0.8]) {
        for (const sz of [-0.8, 0.8]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.2, 0.11), bambooMat);
          post.position.set(sx, 1.68, sz);
          g.add(post);
        }
      }

      // Shuttered window on two sides, propped open the way a real kubo's is.
      for (const [wx, wz, ry] of [[0, 0.84, 0], [0.84, 0, Math.PI / 2]]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.06), glassMat);
        win.position.set(wx, 1.78, wz);
        win.rotation.y = ry;
        g.add(win);
        const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, 0.42), bambooMat);
        shutter.position.set(wx * 1.22, 2.06, wz * 1.22);
        shutter.rotation.y = ry;
        shutter.rotation.x = ry ? 0 : -0.5;
        shutter.rotation.z = ry ? -0.5 : 0;
        g.add(shutter);
      }

      // Two stacked cones: a steep thatch cap over a shallower flared eave. One
      // cone alone reads as a party hat; the break in the slope is what makes it
      // look like layered nipa shingles.
      const eave = new THREE.Mesh(new THREE.ConeGeometry(1.62, 0.5, 4), thatch);
      eave.position.y = 2.44;
      eave.rotation.y = Math.PI / 4;
      eave.castShadow = true;
      g.add(eave);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.0, 4), thatch);
      cap.position.y = 2.95;
      cap.rotation.y = Math.PI / 4;
      cap.castShadow = true;
      g.add(cap);
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), bambooMat);
      ridge.position.y = 3.45;
      g.add(ridge);

      // Ladder up to the deck — the detail that sells the height of the stilts.
      const ladderX = 0;
      for (const lx of [-0.22, 0.22]) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 5), bambooMat);
        rail.position.set(ladderX + lx, 0.55, 1.28);
        rail.rotation.x = 0.28;
        g.add(rail);
      }
      for (let r = 0; r < 3; r++) {
        const rung = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.05, 0.05), bambooMat);
        rung.position.set(ladderX, 0.25 + r * 0.34, 1.4 - r * 0.1);
        g.add(rung);
      }

      return g;
    };

    const createTownhouse = (id) => {
      const g = new THREE.Group();
      const wallColor = houseWallColors[id % houseWallColors.length];
      const roofColor = houseRoofColors[id % houseRoofColors.length];

      const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.7 });
      const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.6 });

      // Low plinth: concrete houses here sit on a raised slab, and it gives the
      // silhouette a base instead of a box floating on the grass.
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.22, 2.35), concreteMat);
      plinth.position.y = 0.11;
      plinth.receiveShadow = true;
      g.add(plinth);

      const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.5, 2.1), wallMat);
      body.position.y = 0.97;
      body.castShadow = true;
      g.add(body);

      // Roof with a real overhang, plus a ridge cap. The overhang is what makes
      // a hipped roof read as a roof rather than as a cone stuck on a cube.
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.85, 0.95, 4), roofMat);
      roof.position.y = 2.18;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      g.add(roof);
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 2.3), roofMat);
      fascia.position.y = 1.75;
      g.add(fascia);

      // Door with frame and a step down to the ground.
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.08), woodMat);
      door.position.set(0, 0.67, 1.06);
      g.add(door);
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.02, 0.05), trimMat);
      jamb.position.set(0, 0.7, 1.03);
      g.add(jamb);
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.3), concreteMat);
      step.position.set(0, 0.16, 1.28);
      g.add(step);

      // Windows on three faces, each with a sill — three lit rectangles is the
      // cheapest thing that turns a blank cube into an inhabited house.
      const winSpots = [
        [-0.62, 1.06, 0], [0.62, 1.06, 0],
        [1.06, 0, Math.PI / 2], [-1.06, 0, Math.PI / 2],
      ];
      for (const [a, b, ry] of winSpots) {
        const x = ry ? a : a, z = ry ? b : b;
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.5, 0.06), glassMat);
        win.position.set(x, 1.15, z);
        win.rotation.y = ry;
        g.add(win);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.12), trimMat);
        sill.position.set(x, 0.87, z);
        sill.rotation.y = ry;
        g.add(sill);
      }

      // Rooftop water drum — near-universal on Philippine houses and a great
      // little silhouette-breaker against the sky.
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.36, 8), tarpMat);
      tank.position.set(0.62, 2.0, -0.55);
      g.add(tank);

      return g;
    };

    const createUrbanApartment = (variant = 0) => {
      const g = new THREE.Group();
      const wallTones = [0x8d97a1, 0xa8a294, 0x9fb0ad, 0xb0a6a0];
      const wallMat = new THREE.MeshStandardMaterial({
        color: wallTones[variant % wallTones.length], roughness: 0.75,
      });
      const shopMat = new THREE.MeshStandardMaterial({ color: 0xd9663a, roughness: 0.7 });

      // Three storeys instead of one cube. The old apartment was a 0.9u box with
      // a near-black roof slab, which at map scale rendered as a black speck —
      // height and banded floors are what make it read as a building at all.
      const storeys = 3 + (variant % 2);
      const sh = 1.05;

      // Ground floor is a shopfront: the mixed-use ground level is what a Metro
      // Manila street actually looks like, and the warm colour lifts the whole
      // grey palette off the grey ground.
      const shop = new THREE.Mesh(new THREE.BoxGeometry(2.4, sh, 2.4), shopMat);
      shop.position.y = sh / 2;
      shop.castShadow = true;
      g.add(shop);
      const shopGlass = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.6, 0.06), glassMat);
      shopGlass.position.set(0, 0.55, 1.22);
      g.add(shopGlass);
      const shopAwn = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 0.55), tarpMat);
      shopAwn.position.set(0, 1.0, 1.35);
      shopAwn.rotation.x = 0.22;
      g.add(shopAwn);

      for (let s = 1; s < storeys; s++) {
        const y = sh * s + sh / 2;
        const floor = new THREE.Mesh(new THREE.BoxGeometry(2.4, sh, 2.4), wallMat);
        floor.position.y = y;
        floor.castShadow = true;
        g.add(floor);
        // Slab edge between floors — a horizontal line per storey is the single
        // clearest cue for "this is a multi-storey building".
        const band = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.1, 2.56), concreteMat);
        band.position.y = sh * s;
        g.add(band);
        // Two windows per visible face.
        for (const [ox, oz, ry] of [[0, 1.22, 0], [1.22, 0, Math.PI / 2], [-1.22, 0, Math.PI / 2], [0, -1.22, 0]]) {
          for (const off of [-0.52, 0.52]) {
            const win = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.55, 0.06), glassMat);
            win.position.set(ox || off, y + 0.06, oz || off);
            win.rotation.y = ry;
            g.add(win);
          }
        }
        // Balcony rail on the street face.
        const rail = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.32, 0.08), concreteMat);
        rail.position.set(0, y - 0.32, 1.26);
        g.add(rail);
      }

      // Roof: parapet, water tanks and an aerial. Rooftop clutter is what stops
      // a stack of boxes from ending in a dead flat plane.
      const roofTop = sh * storeys;
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.26, 2.56), concreteMat);
      parapet.position.y = roofTop + 0.13;
      parapet.castShadow = true;
      g.add(parapet);
      for (const tx of [-0.6, 0.1]) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.5, 8), tarpMat);
        tank.position.set(tx, roofTop + 0.5, -0.5);
        g.add(tank);
      }
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 4), drainBoxMat);
      mast.position.set(0.8, roofTop + 0.8, 0.7);
      g.add(mast);

      return g;
    };

    const createSariSariStore = () => {
      const g = new THREE.Group();
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.7 });
      const awningMat = new THREE.MeshStandardMaterial({ color: 0xe76f51, roughness: 0.5 });

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.18, 2.3), concreteMat);
      plinth.position.y = 0.09;
      g.add(plinth);

      const body = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.5, 2.05), wallMat);
      body.position.y = 0.93;
      body.castShadow = true;
      g.add(body);

      // Corrugated GI roof, slightly pitched — the flat-topped version read as an
      // unfinished box.
      const roof = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 2.4), rustMat);
      roof.position.y = 1.72;
      roof.rotation.z = 0.09;
      roof.castShadow = true;
      g.add(roof);

      // The counter grille: a sari-sari store IS its serving window, so it gets
      // the biggest single detail on the building.
      const counterHole = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.72, 0.08), glassMat);
      counterHole.position.set(0, 1.1, 1.04);
      g.add(counterHole);
      const counter = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.36), woodMat);
      counter.position.set(0, 0.72, 1.14);
      g.add(counter);
      for (let b = 0; b < 5; b++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.05), drainBoxMat);
        bar.position.set(-0.52 + b * 0.26, 1.1, 1.09);
        g.add(bar);
      }

      // Deep awning on posts + hanging sachet strips, the signature of the shop.
      const awning = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.09, 1.15), awningMat);
      awning.position.set(0, 1.66, 1.62);
      awning.rotation.x = 0.2;
      awning.castShadow = true;
      g.add(awning);
      for (const px of [-1.1, 1.1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 5), bambooMat);
        post.position.set(px, 0.75, 2.08);
        g.add(post);
      }
      for (let s = 0; s < 6; s++) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.03), trimMat);
        strip.position.set(-0.85 + s * 0.34, 1.32, 1.12);
        g.add(strip);
      }

      // Signboard across the top.
      const sign = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.4, 0.07), trimMat);
      sign.position.set(0, 1.58, 1.06);
      g.add(sign);

      // Crates and a cooler out front.
      for (let c = 0; c < 3; c++) {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.34), woodMat);
        crate.position.set(-0.9 + c * 0.36, 0.24 + (c === 1 ? 0.3 : 0), 1.75);
        g.add(crate);
      }
      const cooler = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.62, 0.4), tarpMat);
      cooler.position.set(0.85, 0.4, 1.72);
      g.add(cooler);

      return g;
    };

    const createBarangayHall = () => {
      const g = new THREE.Group();
      const hallWallMat = new THREE.MeshStandardMaterial({ color: 0x4a90e2, roughness: 0.6 });
      const hallRoofMat = new THREE.MeshStandardMaterial({ color: 0x2b3a4b, roughness: 0.5 });

      // The civic building should be the landmark of the barangay: widest
      // footprint, a portico, and a flag. If everything is the same size there is
      // nothing for the eye to anchor on.
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.3, 3.0), concreteMat);
      plinth.position.y = 0.15;
      plinth.receiveShadow = true;
      g.add(plinth);

      const body = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.7, 2.6), hallWallMat);
      body.position.y = 1.15;
      body.castShadow = true;
      g.add(body);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.75, 1.05, 4), hallRoofMat);
      roof.position.y = 2.5;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      g.add(roof);
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.12, 3.0), hallRoofMat);
      fascia.position.y = 2.02;
      g.add(fascia);

      // Portico: four columns and a canopy over the entrance.
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 1.1), trimMat);
      canopy.position.set(0, 1.75, 1.75);
      g.add(canopy);
      for (const cx of [-1.0, -0.34, 0.34, 1.0]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.6, 8), trimMat);
        col.position.set(cx, 0.95, 2.15);
        col.castShadow = true;
        g.add(col);
      }
      const doors = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.15, 0.08), glassMat);
      doors.position.set(0, 0.9, 1.32);
      g.add(doors);
      for (let s = 0; s < 2; s++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.3 + s * 0.2), concreteMat);
        step.position.set(0, 0.06 + s * 0.0, 2.5 + s * 0.28);
        step.position.y = 0.24 - s * 0.12;
        g.add(step);
      }

      // Windows down both long faces.
      for (const wx of [-1.2, -0.4, 0.4, 1.2]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.06), glassMat);
        win.position.set(wx, 1.3, 1.32);
        g.add(win);
      }
      for (const wz of [-0.7, 0.4]) {
        for (const sx of [-1.77, 1.77]) {
          const win = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.06), glassMat);
          win.position.set(sx, 1.3, wz);
          win.rotation.y = Math.PI / 2;
          g.add(win);
        }
      }

      // Flagpole with a flag — the one vertical accent in the whole village.
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 3.4, 6), trimMat);
      pole.position.set(-2.35, 1.7, 1.9);
      g.add(pole);
      const flagCloth = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.45, 0.03), warningFlagMat);
      flagCloth.position.set(-1.95, 3.15, 1.9);
      g.add(flagCloth);

      // Sandbag line across the front — the flood-defence read, kept from before
      // but now at a size where the individual bags are visible.
      const sandbagMat = new THREE.MeshStandardMaterial({ color: 0xd9c5a0, roughness: 0.95 });
      for (let row = 0; row < 2; row++) {
        for (let bx = -1.6; bx <= 1.6; bx += 0.42) {
          const bag = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.17, 0.22), sandbagMat);
          bag.position.set(bx + (row ? 0.2 : 0), 0.09 + row * 0.17, 2.95);
          g.add(bag);
        }
      }

      return g;
    };

    // The flood warning flag is a shared prop rather than a per-house cone: one
    // pole plus a cloth reads far better than a floating triangle, and building
    // it once keeps the per-house mesh count down.
    const createWarningFlag = () => {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 5), trimMat);
      pole.position.y = 0.75;
      g.add(pole);
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.03), warningFlagMat);
      cloth.position.set(0.31, 1.3, 0);
      g.add(cloth);
      return g;
    };

    // Collapse a multi-part prop into ONE mesh with a material group per material.
    // A palm built from ten little meshes costs ten draw calls, and thirty of them
    // was enough to push the frame budget over on the busier presets.
    const flattenProp = (group) => {
      group.updateMatrixWorld(true);
      const byMat = new Map();
      group.traverse((o) => {
        if (!o.isMesh) return;
        // Normalise to non-indexed: the primitives here are a mix of indexed
        // (Box/Cylinder/Torus) and non-indexed (Dodecahedron) geometry, and
        // mergeGeometries refuses a list that mixes the two.
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        for (const name of Object.keys(g.attributes)) {
          if (name !== "position" && name !== "normal" && name !== "uv") g.deleteAttribute(name);
        }
        g.applyMatrix4(o.matrixWorld);
        if (!byMat.has(o.material)) byMat.set(o.material, []);
        byMat.get(o.material).push(g);
      });
      const mats = [...byMat.keys()];
      const perMat = mats.map((m) => mergeGeometries(byMat.get(m), false));
      return { geometry: mergeGeometries(perMat, true), material: mats };
    };

    // Scatter a flattened prop across many placements as ONE InstancedMesh.
    // Filling the map with the hundreds of small objects it was missing is only
    // affordable if they cost a draw call per *kind*, not per object — a few
    // hundred bushes as individual meshes would have cost more than the entire
    // rest of the scene.
    const _sm = new THREE.Matrix4();
    const _sq = new THREE.Quaternion();
    const _sp = new THREE.Vector3();
    const _ss = new THREE.Vector3();
    const _se = new THREE.Euler();
    const scatterInstanced = (proto, placements, { shadow = true } = {}) => {
      if (!placements.length) return null;
      const inst = new THREE.InstancedMesh(proto.geometry, proto.material, placements.length);
      placements.forEach((p, i) => {
        _sp.set(p.x, p.y, p.z);
        _se.set(0, p.ry || 0, 0);
        _sq.setFromEuler(_se);
        const s = p.s ?? 1;
        _ss.set(s, p.sy ?? s, s);
        _sm.compose(_sp, _sq, _ss);
        inst.setMatrixAt(i, _sm);
      });
      inst.instanceMatrix.needsUpdate = true;
      inst.castShadow = shadow;
      inst.receiveShadow = false;
      // The scatter is decorative only; skipping the frustum test avoids
      // recomputing a bounding sphere for it every frame.
      inst.frustumCulled = false;
      return inst;
    };

    // Flattened prototypes are cached by key: a preset switch rebuilds the whole
    // scatter, and re-merging identical geometry each time was pure waste.
    const protoCache = new Map();
    const getProto = (key, build) => {
      if (!protoCache.has(key)) protoCache.set(key, flattenProp(build()));
      return protoCache.get(key);
    };
    const getRawProto = (key, build) => {
      if (!protoCache.has(key)) protoCache.set(key, build());
      return protoCache.get(key);
    };

    // ── Props ────────────────────────────────────────────────────────────────
    const createCoconutPalm = (rnd) => {
      const g = new THREE.Group();
      const lean = (rnd() - 0.5) * 0.34;
      const TH = 4.4; // a coconut palm towers over a one-storey hut — it should here too
      // Segmented trunk: a single tapered cylinder is a stick, whereas a stack of
      // slightly offset segments curves the way a palm actually leans.
      const segs = 5;
      for (let s = 0; s < segs; s++) {
        const t0 = s / segs, t1 = (s + 1) / segs;
        const h = TH / segs;
        const seg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15 - t1 * 0.07, 0.15 - t0 * 0.07, h * 1.04, 6), woodMat
        );
        seg.position.set(Math.sin(lean * t0) * TH * t0 * 0.55, h * (s + 0.5), 0);
        seg.rotation.z = lean * (0.4 + t0);
        seg.castShadow = true;
        g.add(seg);
      }

      const crownX = Math.sin(lean) * TH * 0.5;
      // Crown of drooping fronds: three rings of tapered blades rather than one
      // ring of flat slabs, which from any distance just read as an asterisk.
      const crown = new THREE.Group();
      crown.position.set(crownX, TH, 0);
      for (let ring = 0; ring < 3; ring++) {
        const n = ring === 0 ? 6 : ring === 1 ? 5 : 4;
        for (let a = 0; a < n; a++) {
          const angle = (a / n) * Math.PI * 2 + ring * 0.55 + rnd() * 0.25;
          const len = ring === 0 ? 2.0 : ring === 1 ? 1.55 : 1.05;
          const mat = ring === 2 ? leafLightMat : palmLeafMat;
          const frond = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.03, len, 3), mat);
          frond.scale.set(1, 1, 0.3);
          frond.position.set(
            Math.cos(angle) * len * 0.42,
            ring === 0 ? -0.16 : ring === 1 ? 0.12 : 0.34,
            Math.sin(angle) * len * 0.42
          );
          frond.rotation.set(Math.PI / 2, -angle, ring === 0 ? 0.62 : ring === 1 ? 0.95 : 1.25);
          frond.castShadow = true;
          crown.add(frond);
        }
      }
      // Coconuts clustered at the crown base.
      for (let c = 0; c < 4; c++) {
        const a = (c / 4) * Math.PI * 2;
        const nut = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), bananaMat);
        nut.position.set(Math.cos(a) * 0.2, -0.2, Math.sin(a) * 0.2);
        crown.add(nut);
      }
      g.add(crown);
      g.rotation.y = rnd() * Math.PI * 2;
      return g;
    };

    // ── Set-dressing library ─────────────────────────────────────────────────
    // The map was 6144 cells carrying 30 palms and a dozen huts, so most of the
    // frame was unbroken flat colour. These are the small, cheap, repeatable
    // things that fill the space between the landform and the buildings — the
    // layer that was missing entirely.
    const createBush = (rnd) => {
      const g = new THREE.Group();
      const n = 2 + Math.floor(rnd() * 2);
      for (let i = 0; i < n; i++) {
        const r = 0.32 + rnd() * 0.24;
        const blob = new THREE.Mesh(
          new THREE.DodecahedronGeometry(r, 0),
          rnd() > 0.5 ? leafMidMat : leafLightMat
        );
        blob.position.set((rnd() - 0.5) * 0.5, r * 0.75, (rnd() - 0.5) * 0.5);
        blob.scale.y = 0.78;
        blob.castShadow = true;
        g.add(blob);
      }
      return g;
    };

    const createBananaPlant = (rnd) => {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 1.0, 5), bananaMat);
      trunk.position.y = 0.5;
      g.add(trunk);
      for (let l = 0; l < 6; l++) {
        const a = (l / 6) * Math.PI * 2 + rnd() * 0.4;
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.05, 0.42), l % 2 ? bananaMat : leafMidMat);
        leaf.position.set(Math.cos(a) * 0.55, 1.05 + rnd() * 0.2, Math.sin(a) * 0.55);
        leaf.rotation.set(0, -a, -0.45 - rnd() * 0.25);
        leaf.castShadow = true;
        g.add(leaf);
      }
      return g;
    };

    const createRock = (rnd) => {
      const g = new THREE.Group();
      const r = 0.28 + rnd() * 0.3;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
      rock.position.y = r * 0.55;
      rock.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      rock.scale.set(1, 0.7, 0.85);
      rock.castShadow = true;
      g.add(rock);
      if (rnd() > 0.5) {
        const chip = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.45, 0), rockMat);
        chip.position.set(r * 1.1, r * 0.25, r * 0.5);
        g.add(chip);
      }
      return g;
    };

    // Reed/grass clump. Kept as a handful of thin tapered blades: they catch the
    // light at grazing angles and break up the big empty greens without costing
    // anything, which is exactly what "barren" was asking for.
    const createGrassTuft = (rnd) => {
      const g = new THREE.Group();
      const n = 5 + Math.floor(rnd() * 4);
      for (let i = 0; i < n; i++) {
        const h = 0.35 + rnd() * 0.4;
        const blade = new THREE.Mesh(
          new THREE.CylinderGeometry(0.012, 0.05, h, 3),
          rnd() > 0.4 ? leafLightMat : leafMidMat
        );
        blade.position.set((rnd() - 0.5) * 0.38, h * 0.5, (rnd() - 0.5) * 0.38);
        blade.rotation.set((rnd() - 0.5) * 0.5, rnd() * 3, (rnd() - 0.5) * 0.5);
        g.add(blade);
      }
      return g;
    };

    // A short run of bamboo fence — placed in lines, these are what turn loose
    // scattered houses into something that reads as plots and yards.
    const createFence = () => {
      const g = new THREE.Group();
      for (let p = 0; p < 4; p++) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.75, 4), bambooMat);
        post.position.set(-0.75 + p * 0.5, 0.37, 0);
        g.add(post);
      }
      for (const y of [0.28, 0.58]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.05, 0.05), bambooMat);
        rail.position.set(-0.05, y, 0);
        g.add(rail);
      }
      return g;
    };

    // Laundry strung between two poles — pure cozy-village texture, and the
    // brightest small colour accents on the map.
    const createLaundryLine = (rnd) => {
      const g = new THREE.Group();
      const clothCols = [0xe8556d, 0x49a6e0, 0xf2c14e, 0xf7f3e8, 0x6cc070];
      for (const px of [-1.1, 1.1]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.7, 5), bambooMat);
        pole.position.set(px, 0.85, 0);
        g.add(pole);
      }
      const line = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.02, 0.02), trimMat);
      line.position.y = 1.6;
      g.add(line);
      for (let c = 0; c < 5; c++) {
        const mat = new THREE.MeshStandardMaterial({
          color: clothCols[Math.floor(rnd() * clothCols.length)], roughness: 0.85,
          side: THREE.DoubleSide,
        });
        const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.45, 0.03), mat);
        cloth.position.set(-0.85 + c * 0.42, 1.35, 0);
        g.add(cloth);
      }
      return g;
    };

    // Street lamp + power pole. Verticals are what a flat urban map is missing —
    // without them the city preset is a grey plane with specks on it.
    const createStreetLamp = () => {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.2, 6), drainBoxMat);
      pole.position.y = 1.6;
      pole.castShadow = true;
      g.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.07), drainBoxMat);
      arm.position.set(0.33, 3.15, 0);
      g.add(arm);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.2), trimMat);
      head.position.set(0.66, 3.06, 0);
      g.add(head);
      // Crossarm + insulators: the tangle of overhead wiring is a Manila signature.
      const cross = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.06), woodMat);
      cross.position.set(0, 2.6, 0);
      g.add(cross);
      for (const ix of [-0.45, 0, 0.45]) {
        const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 5), tarpMat);
        ins.position.set(ix, 2.72, 0);
        g.add(ins);
      }
      return g;
    };

    // Roadside market stall under a tarp.
    const createMarketStall = (rnd) => {
      const g = new THREE.Group();
      const tarpCols = [0x3f8f86, 0xd9663a, 0x4a90e2, 0xe8a33d];
      const tMat = new THREE.MeshStandardMaterial({
        color: tarpCols[Math.floor(rnd() * tarpCols.length)], roughness: 0.8,
      });
      for (const px of [-0.7, 0.7]) {
        for (const pz of [-0.55, 0.55]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.5, 4), bambooMat);
          post.position.set(px, 0.75, pz);
          g.add(post);
        }
      }
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 1.5), tMat);
      canopy.position.y = 1.5;
      canopy.rotation.x = 0.1;
      canopy.castShadow = true;
      g.add(canopy);
      const table = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.7), woodMat);
      table.position.set(0, 0.72, 0.2);
      g.add(table);
      for (let c = 0; c < 3; c++) {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.28), rnd() > 0.5 ? bananaMat : rustMat);
        crate.position.set(-0.45 + c * 0.45, 0.88, 0.2);
        g.add(crate);
      }
      return g;
    };

    // Parked tricycle — the single most recognisable object on a barangay street.
    const createTricycle = (rnd) => {
      const g = new THREE.Group();
      const bodyCols = [0xd9442b, 0x3f8f86, 0x4a90e2, 0xe8a33d];
      const bMat = new THREE.MeshStandardMaterial({
        color: bodyCols[Math.floor(rnd() * bodyCols.length)], roughness: 0.55, metalness: 0.2,
      });
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.62), bMat);
      cab.position.set(0.1, 0.42, 0.3);
      cab.castShadow = true;
      g.add(cab);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.07, 0.72), rustMat);
      roof.position.set(0.1, 0.74, 0.3);
      g.add(roof);
      const bike = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.22, 0.2), drainBoxMat);
      bike.position.set(-0.05, 0.33, -0.22);
      g.add(bike);
      for (const [wx, wz] of [[-0.42, -0.22], [0.42, -0.22], [0.3, 0.55]]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.09, 8), woodMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.19, wz);
        g.add(wheel);
      }
      return g;
    };

    // Beached / moored outrigger and driftwood for the shorelines.
    const createDriftwood = (rnd) => {
      const g = new THREE.Group();
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.1 + rnd() * 0.6, 5), woodMat);
      log.rotation.set(0, rnd() * 3, Math.PI / 2 + (rnd() - 0.5) * 0.3);
      log.position.y = 0.12;
      g.add(log);
      return g;
    };

    // A slab, not a plane: a flat PlaneGeometry laid on a heightmap gets sliced by
    // any slope, which is why the court used to read as a red rag half-buried in
    // the ground. The slab has skirts, and the caller sits it on the HIGHEST point
    // of its footprint so nothing can poke through it.
    const createBasketballCourt = () => {
      const g = new THREE.Group();
      const courtMat = new THREE.MeshStandardMaterial({ color: 0xc87a62, roughness: 0.84, map: texLib?.plasterMap || null });
      const lineMat = new THREE.MeshStandardMaterial({ color: 0xfaf5ec, roughness: 0.8 });
      const CW = 7.6, CD = 4.6;
      const curb = new THREE.Mesh(new THREE.BoxGeometry(CW + 0.36, 0.34, CD + 0.36), concreteMat);
      curb.position.y = -0.15;
      curb.receiveShadow = true;
      g.add(curb);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(CW, 0.14, CD), courtMat);
      slab.position.y = 0.01;
      slab.receiveShadow = true;
      g.add(slab);
      // Painted border + halfway line + centre circle.
      for (const [w, d, z] of [[CW - 0.5, 0.09, -CD / 2 + 0.35], [CW - 0.5, 0.09, CD / 2 - 0.35]]) {
        const ln = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, d), lineMat);
        ln.position.set(0, 0.09, z);
        g.add(ln);
      }
      const halfway = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, CD - 0.7), lineMat);
      halfway.position.y = 0.09;
      g.add(halfway);
      const circle = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.05, 4, 20), lineMat);
      circle.rotation.x = -Math.PI / 2;
      circle.position.y = 0.09;
      g.add(circle);
      for (const kx of [-CW / 2 + 1.15, CW / 2 - 1.15]) {
        const key = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.045, 4, 16), lineMat);
        key.rotation.x = -Math.PI / 2;
        key.position.set(kx, 0.09, 0);
        g.add(key);
      }

      for (const side of [-CW / 2 - 0.15, CW / 2 + 0.15]) {
        const inward = side > 0 ? -1 : 1;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 2.9, 6), drainBoxMat);
        pole.position.set(side, 1.45, 0);
        pole.castShadow = true;
        g.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.09, 0.09), drainBoxMat);
        arm.position.set(side + inward * 0.25, 2.55, 0);
        g.add(arm);
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.72, 1.05), trimMat);
        board.position.set(side + inward * 0.5, 2.5, 0);
        board.castShadow = true;
        g.add(board);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 4, 12), warningFlagMat);
        rim.rotation.x = -Math.PI / 2;
        rim.position.set(side + inward * 0.78, 2.2, 0);
        g.add(rim);
      }

      // Perimeter benches: cheap, and they stop the slab from reading as a bare
      // red rectangle dropped on the grass.
      for (const bz of [-CD / 2 - 0.5, CD / 2 + 0.5]) {
        for (const bx of [-1.8, 1.8]) {
          const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.32), woodMat);
          seat.position.set(bx, 0.34, bz);
          g.add(seat);
          for (const lx of [-0.6, 0.6]) {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.09), drainBoxMat);
            leg.position.set(bx + lx, 0.17, bz);
            g.add(leg);
          }
        }
      }
      return g;
    };

    const createBangkaBoat = (rnd = Math.random) => {
      const g = new THREE.Group();
      const stripeCols = [0xd46b42, 0x4b9b96, 0xe5af4e];
      const stripeMat = new THREE.MeshStandardMaterial({
        color: stripeCols[Math.floor(rnd() * stripeCols.length)], roughness: 0.72,
      });
      const whiteHull = new THREE.MeshStandardMaterial({ color: 0xfaf7f2, roughness: 0.72 });
      const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.44, 0.78), whiteHull);
      hull.position.y = 0.16;
      hull.castShadow = true;
      g.add(hull);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.24, 0.14, 0.82), stripeMat);
      stripe.position.y = 0.28;
      g.add(stripe);
      const bow = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.18, 4), whiteHull);
      bow.rotation.z = -Math.PI / 2;
      bow.rotation.y = Math.PI / 4;
      bow.position.set(2.12, 0.18, 0);
      g.add(bow);
      const stern = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.68, 4), whiteHull);
      stern.rotation.z = Math.PI / 2;
      stern.rotation.y = Math.PI / 4;
      stern.position.set(-1.86, 0.18, 0);
      g.add(stern);
      const gunwale = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.88), woodMat);
      gunwale.position.y = 0.42;
      g.add(gunwale);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 0.94), stripeMat);
      canopy.position.set(-0.18, 1.18, 0);
      canopy.castShadow = true;
      g.add(canopy);
      for (const px of [-0.72, 0.36]) {
        for (const pz of [-0.38, 0.38]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.76, 5), bambooMat);
          post.position.set(px, 0.8, pz);
          g.add(post);
        }
      }
      for (const side of [-1.28, 1.28]) {
        const float = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 2.75, 6), bambooMat);
        float.rotation.z = Math.PI / 2;
        float.position.set(0, 0.12, side);
        g.add(float);
        for (const bx of [-0.92, 0.92]) {
          const boom = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, Math.abs(side) + 0.14), bambooMat);
          boom.position.set(bx, 0.42, side / 2);
          g.add(boom);
        }
      }
      return g;
    };

    const createFishingLaunch = (rnd = Math.random) => {
      const g = new THREE.Group();
      const whiteHull = new THREE.MeshStandardMaterial({ color: 0xfaf7f2, roughness: 0.7 });
      const stripeCols = [0x2f546e, 0x4b9b96];
      const stripeMat = new THREE.MeshStandardMaterial({
        color: stripeCols[Math.floor(rnd() * stripeCols.length)], roughness: 0.68,
      });
      const deckMat = new THREE.MeshStandardMaterial({ color: 0xb58a5e, roughness: 0.86 });
      const glassMat = new THREE.MeshStandardMaterial({ color: 0x355866, roughness: 0.25, metalness: 0.2 });
      const ringMat = new THREE.MeshStandardMaterial({ color: 0xd96643, roughness: 0.65 });
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.56, 1.08), whiteHull);
      hull.position.y = 0.22;
      hull.castShadow = true;
      g.add(hull);
      const bow = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.96, 4), whiteHull);
      bow.rotation.z = -Math.PI / 2;
      bow.rotation.y = Math.PI / 4;
      bow.position.set(1.66, 0.24, 0);
      g.add(bow);
      const sheer = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.16, 1.14), stripeMat);
      sheer.position.y = 0.36;
      g.add(sheer);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.08, 0.98), deckMat);
      deck.position.y = 0.52;
      g.add(deck);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.78, 0.86), whiteHull);
      cabin.position.set(-0.22, 0.94, 0);
      cabin.castShadow = true;
      g.add(cabin);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.1, 0.98), stripeMat);
      roof.position.set(-0.22, 1.36, 0);
      roof.castShadow = true;
      g.add(roof);
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.64), glassMat);
      windshield.position.set(0.31, 1.04, 0);
      g.add(windshield);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 1.45, 6), woodMat);
      mast.position.set(0.42, 1.24, 0);
      g.add(mast);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 5, 12), ringMat);
      ring.position.set(-0.22, 0.92, 0.46);
      g.add(ring);
      g.scale.setScalar(1.22);
      return g;
    };

    const createRowSkiff = (rnd = Math.random) => {
      const g = new THREE.Group();
      const bodyCols = [0xd46b42, 0x5a9ec4, 0xe9b85c];
      const hullMat = new THREE.MeshStandardMaterial({
        color: bodyCols[Math.floor(rnd() * bodyCols.length)], roughness: 0.72,
      });
      const gunMat = new THREE.MeshStandardMaterial({ color: 0xfaf5ec, roughness: 0.78 });
      const soleMat = new THREE.MeshStandardMaterial({ color: 0x8b6239, roughness: 0.92 });
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.3, 0.74), hullMat);
      hull.position.y = 0.12;
      hull.castShadow = true;
      g.add(hull);
      const bow = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.62, 4), hullMat);
      bow.rotation.z = -Math.PI / 2;
      bow.rotation.y = Math.PI / 4;
      bow.position.set(1.06, 0.14, 0);
      g.add(bow);
      const stern = new THREE.Mesh(new THREE.ConeGeometry(0.37, 0.48, 4), hullMat);
      stern.rotation.z = Math.PI / 2;
      stern.rotation.y = Math.PI / 4;
      stern.position.set(-0.98, 0.14, 0);
      g.add(stern);
      // Inner wood sole and slim side gunwales so the painted hull reads from above
      const sole = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.05, 0.56), soleMat);
      sole.position.y = 0.255;
      g.add(sole);
      for (const gz of [-0.35, 0.35]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 0.09), gunMat);
        rail.position.set(0, 0.3, gz);
        g.add(rail);
      }
      for (const tx of [-0.35, 0.35]) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.66), woodMat);
        seat.position.set(tx, 0.3, 0);
        g.add(seat);
      }
      g.scale.setScalar(1.28);
      return g;
    };

    const createMangroveTree = () => createSculptedMangrove(foliageMats);

    const createDrain = () => {
      const g = new THREE.Group();
      // Kerb inlet + pump housing. Scaled to match the new buildings, and given a
      // visible outfall pipe so it reads as drainage infrastructure.
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.42, 1.35), drainBoxMat);
      box.position.y = 0.21;
      box.castShadow = true;
      g.add(box);
      const kerb = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 1.55), concreteMat);
      kerb.position.y = 0.07;
      g.add(kerb);

      const grate = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), drainGrateMat);
      grate.rotation.x = -Math.PI / 2;
      grate.position.y = 0.43;
      g.add(grate);
      for (let b = 0; b < 4; b++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.07), drainBoxMat);
        bar.position.set(0, 0.45, -0.34 + b * 0.23);
        g.add(bar);
      }
      // Pump housing + discharge pipe.
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.5), rustMat);
      housing.position.set(0.75, 0.5, -0.5);
      housing.castShadow = true;
      g.add(housing);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.0, 6), drainBoxMat);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(1.2, 0.62, -0.5);
      g.add(pipe);
      return g;
    };

    // ── 14b. Dressing the world OUTSIDE the sandbox ──────────────────────────
    // The surrounding land was geometrically continuous with the play area but
    // completely empty — a smooth wash of one colour running to the fog. That is
    // what made the background read as "dry and bland" and, worse, as a separate
    // thing from the sandbox: inside the border there were trees and houses,
    // outside there was nothing at all. The fix is to keep scattering the SAME
    // kinds of objects past the border, thinning with distance and letting the
    // scene fog do the blending, so the eye finds no line where detail stops.
    const worldDressGroup = new THREE.Group();
    worldDressGroup.visible = false;
    scene.add(worldDressGroup);
    hideForGBuffer.push(worldDressGroup);
    if (ENABLE_OUTER_WORLD) {
      const wrnd = seededRng(strSeed("worlddress:" + presetType));
      const isCity = presetType === "urban" || presetType === "basin";

      const createDistantTree = (r) => createCloudTree(r, foliageMats, { compact: true });
      const farRoofColors = [0xc97a60, 0x5f9e9a, 0xb59862, 0x7e9a74];
      const createFarHouse = (r) => {
        const g = new THREE.Group();
        const wall = new THREE.MeshStandardMaterial({ color: 0xf2ece0, roughness: 0.84 });
        const roof = new THREE.MeshStandardMaterial({
          color: farRoofColors[Math.floor(r() * farRoofColors.length)], roughness: 0.78,
        });
        const body = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.25, 1.85), wall);
        body.position.y = 0.62;
        g.add(body);
        const top = new THREE.Mesh(new THREE.ConeGeometry(1.62, 0.72, 4), roof);
        top.position.y = 1.6; top.rotation.y = Math.PI / 4;
        g.add(top);
        return g;
      };
      const createFarBlock = (r) => {
        const g = new THREE.Group();
        const tones = [0x8d97a1, 0xa8a294, 0x9fb0ad, 0xb0a6a0, 0xc0b6a8, 0xb9a48f];
        const mat = new THREE.MeshStandardMaterial({
          color: tones[Math.floor(r() * tones.length)], roughness: 0.9,
        });
        const st = 2 + Math.floor(r() * 3);
        const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, st * 1.0, 2.1), mat);
        body.position.y = (st * 1.0) / 2;
        g.add(body);
        const roofs = [0xa4523a, 0x8a6f4e, 0x3f7f7a, 0x4a6b93, 0x9c5b3c, 0x6b6a66, 0x7c8a6a];
        const roofMat = new THREE.MeshStandardMaterial({
          color: roofs[Math.floor(r() * roofs.length)], roughness: 0.9,
        });
        if (r() > 0.45) {
          const cap = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.8, 4), roofMat);
          cap.position.y = st * 1.0 + 0.4;
          cap.rotation.y = Math.PI / 4;
          g.add(cap);
        } else {
          const cap = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.2, 2.3), roofMat);
          cap.position.y = st * 1.0;
          g.add(cap);
          const tank = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.5), mat);
          tank.position.set(r() - 0.5, st * 1.0 + 0.3, r() - 0.5);
          g.add(tank);
        }
        return g;
      };

      const treeSpots = [], houseSpots = [], blockSpots = [], scrubSpots = [];
      const sampleOuter = () => {
        const j = 2 + Math.floor(wrnd() * (OR - 3));
        const p = Math.floor(wrnd() * P);
        const d = ringD[j];
        if (d < 7.0 || d > 215) return null;
        if (d < 18 && wrnd() > (d - 7) / 11) return null;
        const k = j * P + p;
        const h = outBaseY[k];
        if (h < 0.6) return null;
        return { k, d, h, x: outPos[k * 3], z: outPos[k * 3 + 2] };
      };

      for (let a = 0; a < 9000; a++) {
        const s = sampleOuter();
        if (!s) continue;
        const grow = 0.78 + Math.min(s.d, 160) * 0.005;
        const base = { x: s.x, y: s.h - 0.1, z: s.z, ry: wrnd() * Math.PI * 2 };

        if (isCity) {
          if (s.d < 130 && wrnd() < 0.62) {
            if (blockSpots.length < 320) blockSpots.push({ ...base, s: grow * (0.85 + wrnd() * 0.4) });
          } else if (wrnd() < 0.6) {
            if (treeSpots.length < 220) treeSpots.push({ ...base, s: grow * (0.78 + wrnd() * 0.45) });
          } else if (scrubSpots.length < 60) {
            scrubSpots.push({ ...base, s: grow * (0.85 + wrnd() * 0.5) });
          }
        } else {
          const rr = wrnd();
          if (rr < 0.60) {
            if (treeSpots.length < 360) {
              treeSpots.push({ ...base, s: grow * (0.78 + wrnd() * 0.45) });
              const mates = Math.floor(wrnd() * 2);
              for (let m = 0; m < mates && treeSpots.length < 360; m++) {
                const rad = (2.0 + wrnd() * 3.8) * grow;
                const ang = wrnd() * Math.PI * 2;
                treeSpots.push({
                  x: s.x + Math.cos(ang) * rad, y: s.h - 0.1, z: s.z + Math.sin(ang) * rad,
                  ry: wrnd() * Math.PI * 2, s: grow * (0.74 + wrnd() * 0.42),
                });
              }
            }
          } else if (rr < 0.69 && s.d > 28 && s.d < 150) {
            if (houseSpots.length < 85) {
              const cluster = 2 + Math.floor(wrnd() * 3);
              for (let m = 0; m < cluster && houseSpots.length < 85; m++) {
                const rad = (m === 0 ? 0 : 2.8 + wrnd() * 4.5) * grow;
                const ang = wrnd() * Math.PI * 2;
                houseSpots.push({
                  x: s.x + Math.cos(ang) * rad, y: s.h - 0.1, z: s.z + Math.sin(ang) * rad,
                  ry: wrnd() * Math.PI * 2, s: 0.56 + wrnd() * 0.18,
                });
              }
            }
          } else if (scrubSpots.length < 70) {
            scrubSpots.push({ ...base, s: grow * (0.8 + wrnd() * 0.5) });
          }
        }
      }

      const dress = (key, build, spots) => {
        const inst = scatterInstanced(getProto(key, build), spots, { shadow: false });
        if (inst) worldDressGroup.add(inst);
      };
      dress("wtree", () => createDistantTree(wrnd), treeSpots);
      dress("wscrub", () => createSculptedBush(wrnd, foliageMats, false), scrubSpots);
      if (houseSpots.length) dress("whouse", () => createFarHouse(wrnd), houseSpots);
      if (blockSpots.length) dress("wblock", () => createFarBlock(wrnd), blockSpots);
    }

    let mangProto = null;
    let drainProto = null;
    let rescueBoatProto = null;
    const beaconSphereGeo = new THREE.SphereGeometry(0.18, 8, 8);
    let lastMangDrnHash = -1;
    let lastTerrStateHash = -1;
    let lastPresetType = "";

    // Incremental caches so dragging/rotating houses or tweaking one swatch stays 60fps
    const houseEntries = new Map(); // id -> { group, sig, spec, boatMesh, ferrisRotor, lightBeam, flagMesh, popAge }
    const elemEntries = new Map();  // id -> { group, sig, spec, beaconMesh, glowMesh, popAge }
    let lastGhostKey = "";
    let ghostValidMat = null;
    let lastOverlaySig = "";
    let lastResidentInspect = 0;
    let lastRayKey = "";
    let cachedTerrainHits = [];

    // Cached state for terrain-draped footprint pad, size sprite, context grid & selection frame
    let lastPadKey = "";
    let lastSizeBadgeKey = "";
    let lastContextGridKey = "";
    let lastNeighborKey = "";
    let lastConflictKey = "";
    let lastSnapGuideKey = "";
    let lastSelFrameKey = "";
    let lastBrushRingKey = "";
    let lastSplineRibbonKey = "";
    let lastDemolishRayKey = "";
    let cachedDemolishPick = null;

    const sampleOverlayY = (elevAtWFn, wx, wz, lift) =>
      Math.max(SEA_LEVEL + lift, elevAtWFn(wx, wz) + lift);

    const pushDrapedSeg = (arr, elevAtWFn, x0, z0, x1, z1, lift, maxSegLen = 1.0) => {
      const dist = Math.hypot(x1 - x0, z1 - z0);
      const steps = Math.max(1, Math.ceil(dist / maxSegLen));
      let px = x0;
      let pz = z0;
      let py = sampleOverlayY(elevAtWFn, px, pz, lift);
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const nx = x0 + (x1 - x0) * t;
        const nz = z0 + (z1 - z0) * t;
        const ny = sampleOverlayY(elevAtWFn, nx, nz, lift);
        arr.push(px, py, pz, nx, ny, nz);
        px = nx;
        pz = nz;
        py = ny;
      }
    };

    const pushDrapedObb = (arr, elevAtWFn, cx, cy, w, d, deg, pad, lift) => {
      const rad = ((deg || 0) * Math.PI) / 180;
      const ux = Math.cos(rad);
      const uy = Math.sin(rad);
      const vx = -uy;
      const vy = ux;
      const hw = w * 0.5 + pad;
      const hd = d * 0.5 + pad;
      const cwx = cx - W / 2 + 0.5;
      const cwz = cy - H / 2 + 0.5;
      const p0x = cwx - hw * ux - hd * vx;
      const p0z = cwz - hw * uy - hd * vy;
      const p1x = cwx + hw * ux - hd * vx;
      const p1z = cwz + hw * uy - hd * vy;
      const p2x = cwx + hw * ux + hd * vx;
      const p2z = cwz + hw * uy + hd * vy;
      const p3x = cwx - hw * ux + hd * vx;
      const p3z = cwz - hw * uy + hd * vy;
      pushDrapedSeg(arr, elevAtWFn, p0x, p0z, p1x, p1z, lift);
      pushDrapedSeg(arr, elevAtWFn, p1x, p1z, p2x, p2z, lift);
      pushDrapedSeg(arr, elevAtWFn, p2x, p2z, p3x, p3z, lift);
      pushDrapedSeg(arr, elevAtWFn, p3x, p3z, p0x, p0z, lift);
    };

    const pushDrapedCircle = (arr, elevAtWFn, cwx, cwz, radiusX, radiusZ, deg, lift, segs = 28) => {
      const rad = ((deg || 0) * Math.PI) / 180;
      const ux = Math.cos(rad);
      const uy = Math.sin(rad);
      const vx = -uy;
      const vy = ux;
      let px = cwx + radiusX * ux;
      let pz = cwz + radiusX * uy;
      let py = sampleOverlayY(elevAtWFn, px, pz, lift);
      for (let i = 1; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const lx = Math.cos(a) * radiusX;
        const lz = Math.sin(a) * radiusZ;
        const nx = cwx + lx * ux + lz * vx;
        const nz = cwz + lx * uy + lz * vy;
        const ny = sampleOverlayY(elevAtWFn, nx, nz, lift);
        arr.push(px, py, pz, nx, ny, nz);
        px = nx;
        pz = nz;
        py = ny;
      }
    };

    const updateGhostSizeBadge = (text, isValid) => {
      const badgeKey = `${text}|${isValid ? 1 : 0}`;
      if (badgeKey === lastSizeBadgeKey || !ghostSizeCtx) return;
      lastSizeBadgeKey = badgeKey;
      const cw = ghostSizeCanvas.width;
      const ch = ghostSizeCanvas.height;
      ghostSizeCtx.clearRect(0, 0, cw, ch);
      const pad = 6;
      const r = 34;
      ghostSizeCtx.beginPath();
      ghostSizeCtx.moveTo(pad + r, pad);
      ghostSizeCtx.lineTo(cw - pad - r, pad);
      ghostSizeCtx.quadraticCurveTo(cw - pad, pad, cw - pad, pad + r);
      ghostSizeCtx.lineTo(cw - pad, ch - pad - r);
      ghostSizeCtx.quadraticCurveTo(cw - pad, ch - pad, cw - pad - r, ch - pad);
      ghostSizeCtx.lineTo(pad + r, ch - pad);
      ghostSizeCtx.quadraticCurveTo(pad, ch - pad, pad, ch - pad - r);
      ghostSizeCtx.lineTo(pad, pad + r);
      ghostSizeCtx.quadraticCurveTo(pad, pad, pad + r, pad);
      ghostSizeCtx.closePath();
      ghostSizeCtx.fillStyle = isValid ? "rgba(250, 245, 236, 0.98)" : "rgba(255, 240, 237, 0.98)";
      ghostSizeCtx.fill();
      ghostSizeCtx.lineWidth = 5;
      ghostSizeCtx.strokeStyle = isValid ? "#1F9D8B" : "#D9442B";
      ghostSizeCtx.stroke();
      let fontPx = 34;
      const maxTextW = cw - 44;
      ghostSizeCtx.font = `bold ${fontPx}px system-ui, -apple-system, sans-serif`;
      while (fontPx > 20 && ghostSizeCtx.measureText(text).width > maxTextW) {
        fontPx -= 2;
        ghostSizeCtx.font = `bold ${fontPx}px system-ui, -apple-system, sans-serif`;
      }
      ghostSizeCtx.textAlign = "center";
      ghostSizeCtx.textBaseline = "middle";
      ghostSizeCtx.fillStyle = isValid ? "#155A50" : "#B03420";
      ghostSizeCtx.fillText(text, cw / 2, ch / 2 + 1, maxTextW);
      ghostSizeTexture.needsUpdate = true;
    };

    const failKindToShortTag = (fk) => {
      if (fk === "water_center" || fk === "water_edge") return "Water";
      if (fk === "road_center" || fk === "road_edge") return "Road";
      if (fk === "overlap_core" || fk === "overlap_edge") return "Overlap";
      if (fk === "slope") return "Slope";
      if (fk === "edge") return "Edge";
      if (fk === "budget") return "Budget";
      return "Blocked";
    };

    const hideFootprintOverlay = () => {
      ghostPadGroup.visible = false;
      ghostSizeSprite.visible = false;
      contextGridLines.visible = false;
      neighborOutlines.visible = false;
      conflictOutlines.visible = false;
      snapGuideLines.visible = false;
      lastSnapGuideKey = "";
    };

    const renderFootprintOverlay = (cx, cy, evalRes, kind, data, ignoreId, elevAtWFn, liveHousesArr, liveElemsArr) => {
      const fp = evalRes.footprint;
      const effRot = evalRes.effRot || 0;
      const rad = (effRot * Math.PI) / 180;
      const ux = Math.cos(rad);
      const uy = Math.sin(rad);
      const vx = -uy;
      const vy = ux;
      const wx = cx - W / 2 + 0.5;
      const wz = cy - H / 2 + 0.5;
      const hex = evalRes.valid ? 0x1f9d8b : 0xd9442b;

      ghostPadGroup.visible = true;
      ghostPadGroup.position.set(0, 0, 0);
      ghostPadGroup.rotation.set(0, 0, 0);
      ghostFootprintLineMat.color.setHex(hex);
      ghostFrontArrowMat.color.setHex(hex);

      const tileSig = evalRes.tileStatus ? evalRes.tileStatus.join("") : "";
      const padKey = `${cx.toFixed(2)},${cy.toFixed(2)},${effRot.toFixed(1)},${fp.width.toFixed(2)},${fp.depth.toFixed(2)},${fp.shape},${tileSig},${evalRes.valid ? 1 : 0},${lastTerrStateHash}`;
      if (padKey !== lastPadKey) {
        lastPadKey = padKey;
        const fillPos = [];
        const fillCol = [];
        const hw = fp.width * 0.5;
        const hd = fp.depth * 0.5;
        const tw = fp.tilesW;
        const td = fp.tilesD;
        const stepX = fp.width / tw;
        const stepZ = fp.depth / td;
        const fillLift = 0.16;

        for (let iz = 0; iz < td; iz++) {
          const z0 = -hd + iz * stepZ;
          const z1 = z0 + stepZ;
          for (let ix = 0; ix < tw; ix++) {
            const x0 = -hw + ix * stepX;
            const x1 = x0 + stepX;
            const ok = !evalRes.tileStatus || evalRes.tileStatus[iz * tw + ix] !== 0;
            const cr = ok ? 0.122 : 0.878;
            const cg = ok ? 0.616 : 0.227;
            const cb = ok ? 0.545 : 0.149;
            const ax = wx + x0 * ux + z0 * vx;
            const az = wz + x0 * uy + z0 * vy;
            const bx = wx + x1 * ux + z0 * vx;
            const bz = wz + x1 * uy + z0 * vy;
            const cxp = wx + x1 * ux + z1 * vx;
            const czp = wz + x1 * uy + z1 * vy;
            const dx = wx + x0 * ux + z1 * vx;
            const dz = wz + x0 * uy + z1 * vy;
            const ay = sampleOverlayY(elevAtWFn, ax, az, fillLift);
            const by = sampleOverlayY(elevAtWFn, bx, bz, fillLift);
            const cyp = sampleOverlayY(elevAtWFn, cxp, czp, fillLift);
            const dy = sampleOverlayY(elevAtWFn, dx, dz, fillLift);
            fillPos.push(ax, ay, az, bx, by, bz, cxp, cyp, czp, ax, ay, az, cxp, cyp, czp, dx, dy, dz);
            for (let k = 0; k < 6; k++) fillCol.push(cr, cg, cb);
          }
        }
        const nextFillGeo = new THREE.BufferGeometry();
        nextFillGeo.setAttribute("position", new THREE.Float32BufferAttribute(fillPos, 3));
        nextFillGeo.setAttribute("color", new THREE.Float32BufferAttribute(fillCol, 3));
        ghostFootprintFill.geometry.dispose();
        ghostFootprintFill.geometry = nextFillGeo;

        const linePos = [];
        const lineLift = 0.21;
        // Internal 1×1 tile grid
        for (let ix = 1; ix < tw; ix++) {
          const lx = -hw + ix * stepX;
          pushDrapedSeg(
            linePos,
            elevAtWFn,
            wx + lx * ux - hd * vx,
            wz + lx * uy - hd * vy,
            wx + lx * ux + hd * vx,
            wz + lx * uy + hd * vy,
            lineLift
          );
        }
        for (let iz = 1; iz < td; iz++) {
          const lz = -hd + iz * stepZ;
          pushDrapedSeg(
            linePos,
            elevAtWFn,
            wx - hw * ux + lz * vx,
            wz - hw * uy + lz * vy,
            wx + hw * ux + lz * vx,
            wz + hw * uy + lz * vy,
            lineLift
          );
        }
        // Outer border + double rim
        pushDrapedObb(linePos, elevAtWFn, cx, cy, fp.width, fp.depth, effRot, 0.0, lineLift);
        pushDrapedObb(linePos, elevAtWFn, cx, cy, fp.width, fp.depth, effRot, 0.16, lineLift);
        // Bold lifted corner L-brackets
        const arm = Math.min(0.65, fp.width * 0.22, fp.depth * 0.22);
        const brLift = 0.26;
        const bhw = hw + 0.22;
        const bhd = hd + 0.22;
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const kxx = sx * bhw;
            const kzz = sz * bhd;
            const kx0 = wx + kxx * ux + kzz * vx;
            const kz0 = wz + kxx * uy + kzz * vy;
            pushDrapedSeg(
              linePos,
              elevAtWFn,
              kx0,
              kz0,
              wx + (kxx - sx * arm) * ux + kzz * vx,
              wz + (kxx - sx * arm) * uy + kzz * vy,
              brLift,
              arm
            );
            pushDrapedSeg(
              linePos,
              elevAtWFn,
              kx0,
              kz0,
              wx + kxx * ux + (kzz - sz * arm) * vx,
              wz + kxx * uy + (kzz - sz * arm) * vy,
              brLift,
              arm
            );
          }
        }
        if (fp.shape === "circle") {
          pushDrapedCircle(linePos, elevAtWFn, wx, wz, hw, hd, effRot, lineLift + 0.02, 28);
        }
        const nextLineGeo = new THREE.BufferGeometry();
        nextLineGeo.setAttribute("position", new THREE.Float32BufferAttribute(linePos, 3));
        ghostFootprintLines.geometry.dispose();
        ghostFootprintLines.geometry = nextLineGeo;
      }

      // Front heading chevron positioned outside front edge
      const isFootbridge = kind === "element" && data?.kind === "footbridge";
      ghostArrowPivot.visible = !isFootbridge;
      if (!isFootbridge) {
        const fx = wx + vx * (fp.depth * 0.5 + 0.65);
        const fz = wz + vy * (fp.depth * 0.5 + 0.65);
        ghostArrowPivot.position.set(fx, sampleOverlayY(elevAtWFn, fx, fz, 0.22), fz);
        ghostArrowPivot.rotation.y = -rad;
        ghostFrontArrow.position.set(0, 0, 0);
      }

      // Bridge landing bank rings
      if (isFootbridge) {
        const bm = getBridgeMetrics({ ...data, x: cx, y: cy, rotation: effRot });
        const endOffset = bm.halfSpan + 1.2;
        const eA = elev[Math.max(0, Math.min(H - 1, Math.round(bm.endA.y))) * W + Math.max(0, Math.min(W - 1, Math.round(bm.endA.x)))];
        const eB = elev[Math.max(0, Math.min(H - 1, Math.round(bm.endB.y))) * W + Math.max(0, Math.min(W - 1, Math.round(bm.endB.x)))];
        const baseY = sampleOverlayY(elevAtWFn, wx, wz, 0.14);
        ghostBridgePivot.position.set(wx, baseY, wz);
        ghostBridgePivot.rotation.y = -rad;
        ghostBridgeEndA.visible = true;
        ghostBridgeEndB.visible = true;
        ghostBridgeEndA.position.set(-endOffset, Math.max(0.05, eA - baseY + 0.22), 0);
        ghostBridgeEndB.position.set(endOffset, Math.max(0.05, eB - baseY + 0.22), 0);
        ghostBridgeEndAMat.color.setHex(eA > SEA_LEVEL + 0.1 ? 0x1f9d8b : 0xe9b44c);
        ghostBridgeEndBMat.color.setHex(eB > SEA_LEVEL + 0.1 ? 0x1f9d8b : 0xe9b44c);
      } else {
        ghostBridgeEndA.visible = false;
        ghostBridgeEndB.visible = false;
      }

      // Floating world-space size badge sprite
      const badgeLabel = evalRes.valid
        ? evalRes.chained
          ? `${fp.sizeLabel} · Chained`
          : evalRes.rowAligned
          ? `${fp.sizeLabel} · Row Fit`
          : evalRes.snapped
          ? `${fp.sizeLabel} · Fits`
          : `${fp.sizeLabel} tiles`
        : `${fp.sizeLabel} · ${failKindToShortTag(evalRes.failKind)}`;
      updateGhostSizeBadge(badgeLabel, evalRes.valid);
      const sx = wx + vx * (fp.depth * 0.5 + 1.35);
      const sz = wz + vy * (fp.depth * 0.5 + 1.35);
      ghostSizeSprite.visible = true;
      ghostSizeSprite.position.set(sx, sampleOverlayY(elevAtWFn, sx, sz, 2.65), sz);
      const camDist = camera.position.distanceTo(ghostSizeSprite.position);
      const spScale = Math.max(3.8, Math.min(7.8, camDist * 0.125));
      ghostSizeSprite.scale.set(spScale, spScale * (88 / 320), 1);

      // Local 14×14 terrain-draped context grid
      const rcx = Math.round(cx);
      const rcy = Math.round(cy);
      const cgKey = `${rcx},${rcy},${lastTerrStateHash}`;
      contextGridLines.visible = true;
      if (cgKey !== lastContextGridKey) {
        lastContextGridKey = cgKey;
        const cgPos = [];
        const half = 7;
        const gx0 = Math.max(0, rcx - half);
        const gx1 = Math.min(W - 1, rcx + half);
        const gy0 = Math.max(0, rcy - half);
        const gy1 = Math.min(H - 1, rcy + half);
        const lift = 0.14;
        for (let gx = gx0; gx <= gx1; gx++) {
          const lx = gx - W / 2 + 0.5;
          pushDrapedSeg(cgPos, elevAtWFn, lx, gy0 - H / 2 + 0.5, lx, gy1 - H / 2 + 0.5, lift, 1.0);
        }
        for (let gy = gy0; gy <= gy1; gy++) {
          const lz = gy - H / 2 + 0.5;
          pushDrapedSeg(cgPos, elevAtWFn, gx0 - W / 2 + 0.5, lz, gx1 - W / 2 + 0.5, lz, lift, 1.0);
        }
        const nextCg = new THREE.BufferGeometry();
        nextCg.setAttribute("position", new THREE.Float32BufferAttribute(cgPos, 3));
        contextGridLines.geometry.dispose();
        contextGridLines.geometry = nextCg;
      }

      // Nearby occupied footprint outlines (within 16 cells)
      const nbKey = `${rcx},${rcy},${ignoreId ?? ""},${liveHousesArr.length},${liveElemsArr.length},${lastTerrStateHash}`;
      neighborOutlines.visible = true;
      if (nbKey !== lastNeighborKey) {
        lastNeighborKey = nbKey;
        const nbPos = [];
        for (let i = 0; i < liveHousesArr.length; i++) {
          const h = liveHousesArr[i];
          if (kind === "house" && ignoreId != null && h.id === ignoreId) continue;
          if (Math.hypot(h.x - cx, h.y - cy) > 16) continue;
          const hfp = getItemFootprint("house", h);
          pushDrapedObb(nbPos, elevAtWFn, h.x, h.y, hfp.width, hfp.depth, h.rotation || 0, 0.0, 0.17);
        }
        for (let i = 0; i < liveElemsArr.length; i++) {
          const el = liveElemsArr[i];
          if (kind === "element" && ignoreId != null && el.id === ignoreId) continue;
          if (Math.hypot(el.x - cx, el.y - cy) > 16) continue;
          const efp = getItemFootprint("element", el);
          pushDrapedObb(nbPos, elevAtWFn, el.x, el.y, efp.width, efp.depth, el.rotation || 0, 0.0, 0.17);
        }
        const nextNb = new THREE.BufferGeometry();
        nextNb.setAttribute("position", new THREE.Float32BufferAttribute(nbPos, 3));
        neighborOutlines.geometry.dispose();
        neighborOutlines.geometry = nextNb;
      }

      // Bright red double-rim conflict outlines
      const conflicts = evalRes.conflicts || [];
      if (conflicts.length > 0) {
        const cfKey = `${conflicts.map((c) => `${c.kind[0]}${c.id}`).join(",")},${lastTerrStateHash}`;
        conflictOutlines.visible = true;
        if (cfKey !== lastConflictKey) {
          lastConflictKey = cfKey;
          const cfPos = [];
          for (let i = 0; i < conflicts.length; i++) {
            const c = conflicts[i];
            const obj =
              c.kind === "house"
                ? liveHousesArr.find((h) => h.id === c.id)
                : liveElemsArr.find((el) => el.id === c.id);
            if (!obj) continue;
            const cfp = getItemFootprint(c.kind, obj);
            pushDrapedObb(cfPos, elevAtWFn, obj.x, obj.y, cfp.width, cfp.depth, obj.rotation || 0, 0.08, 0.27);
            pushDrapedObb(cfPos, elevAtWFn, obj.x, obj.y, cfp.width, cfp.depth, obj.rotation || 0, 0.22, 0.27);
          }
          const nextCf = new THREE.BufferGeometry();
          nextCf.setAttribute("position", new THREE.Float32BufferAttribute(cfPos, 3));
          conflictOutlines.geometry.dispose();
          conflictOutlines.geometry = nextCf;
        }
      } else {
        conflictOutlines.visible = false;
        lastConflictKey = "";
      }

      // Gold snap guides: concentric joint rings for chained walls, shared front-edge line for street rows
      if (evalRes.valid && evalRes.chained && evalRes.chainAnchor) {
        const ax = evalRes.chainAnchor.x;
        const ay = evalRes.chainAnchor.y;
        const sgKey = `chain|${ax.toFixed(2)},${ay.toFixed(2)},${lastTerrStateHash}`;
        snapGuideLines.visible = true;
        if (sgKey !== lastSnapGuideKey) {
          lastSnapGuideKey = sgKey;
          const sgPos = [];
          const jwx = ax - W / 2 + 0.5;
          const jwz = ay - H / 2 + 0.5;
          pushDrapedCircle(sgPos, elevAtWFn, jwx, jwz, 0.48, 0.48, 0, 0.28, 24);
          pushDrapedCircle(sgPos, elevAtWFn, jwx, jwz, 0.72, 0.72, 0, 0.28, 24);
          pushDrapedSeg(sgPos, elevAtWFn, jwx - 0.35, jwz, jwx + 0.35, jwz, 0.3, 0.35);
          pushDrapedSeg(sgPos, elevAtWFn, jwx, jwz - 0.35, jwx, jwz + 0.35, 0.3, 0.35);
          const nextSg = new THREE.BufferGeometry();
          nextSg.setAttribute("position", new THREE.Float32BufferAttribute(sgPos, 3));
          snapGuideLines.geometry.dispose();
          snapGuideLines.geometry = nextSg;
        }
      } else if (evalRes.valid && evalRes.rowAligned && evalRes.rowNeighbor) {
        const nb = evalRes.rowNeighbor;
        const sgKey = `row|${cx.toFixed(2)},${cy.toFixed(2)},${effRot.toFixed(1)},${nb.id},${nb.x.toFixed(2)},${nb.y.toFixed(2)},${lastTerrStateHash}`;
        snapGuideLines.visible = true;
        if (sgKey !== lastSnapGuideKey) {
          lastSnapGuideKey = sgKey;
          const sgPos = [];
          const hw = fp.width * 0.5;
          const hd = fp.depth * 0.5;
          const nhw = nb.width * 0.5;
          const nhd = nb.depth * 0.5;
          const nwx = nb.x - W / 2 + 0.5;
          const nwz = nb.y - H / 2 + 0.5;
          const cfx = wx + vx * hd;
          const cfz = wz + vy * hd;
          const nfx = nwx + vx * nhd;
          const nfz = nwz + vy * nhd;
          const alongs = [
            (cfx - hw * ux - wx) * ux + (cfz - hw * uy - wz) * uy,
            (cfx + hw * ux - wx) * ux + (cfz + hw * uy - wz) * uy,
            (nfx - nhw * ux - wx) * ux + (nfz - nhw * uy - wz) * uy,
            (nfx + nhw * ux - wx) * ux + (nfz + nhw * uy - wz) * uy,
          ];
          const minU = Math.min(...alongs) - 0.35;
          const maxU = Math.max(...alongs) + 0.35;
          pushDrapedSeg(sgPos, elevAtWFn, cfx + minU * ux, cfz + minU * uy, cfx + maxU * ux, cfz + maxU * uy, 0.26, 0.8);
          for (const [fx, fz, half] of [[cfx, cfz, hw], [nfx, nfz, nhw]]) {
            for (const s of [-1, 1]) {
              const tx = fx + s * half * ux;
              const tz = fz + s * half * uy;
              pushDrapedSeg(sgPos, elevAtWFn, tx - vx * 0.35, tz - vy * 0.35, tx + vx * 0.35, tz + vy * 0.35, 0.27, 0.35);
            }
          }
          const nextSg = new THREE.BufferGeometry();
          nextSg.setAttribute("position", new THREE.Float32BufferAttribute(sgPos, 3));
          snapGuideLines.geometry.dispose();
          snapGuideLines.geometry = nextSg;
        }
      } else {
        snapGuideLines.visible = false;
        lastSnapGuideKey = "";
      }
    };

    // Pooled pastel build/demolish dust puffs (zero GC churn)
    const puffGeo = new THREE.DodecahedronGeometry(0.28, 0);
    const puffs = [];
    for (let p = 0; p < 24; p++) {
      const pMat = new THREE.MeshBasicMaterial({ color: 0xfaf5ec, transparent: true, opacity: 0, depthWrite: false });
      const pm = new THREE.Mesh(puffGeo, pMat);
      pm.visible = false;
      puffGroup.add(pm);
      puffs.push({ mesh: pm, mat: pMat, life: 0, maxLife: 0.45, vx: 0, vy: 0, vz: 0 });
    }
    let puffCursor = 0;
    const spawnPuffBurst = (wx, wy, wz, colorHex = 0xfaf5ec) => {
      for (let i = 0; i < 6; i++) {
        const pf = puffs[puffCursor % puffs.length];
        puffCursor++;
        const ang = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 1.6 + Math.random() * 1.4;
        pf.mesh.position.set(wx + Math.cos(ang) * 0.5, wy + 0.35, wz + Math.sin(ang) * 0.5);
        pf.mesh.scale.setScalar(0.85);
        pf.mat.color.setHex(colorHex);
        pf.mat.opacity = 0.85;
        pf.mesh.visible = true;
        pf.vx = Math.cos(ang) * spd;
        pf.vy = 1.4 + Math.random() * 1.1;
        pf.vz = Math.sin(ang) * spd;
        pf.life = pf.maxLife;
      }
    };

    // ── Spline Preview Pool (64 beads + start/end rings) ──────────────────────
    const splineBeadMat = new THREE.MeshBasicMaterial({ color: 0xe9b44c, transparent: true, opacity: 0.72, depthWrite: false });
    const splineBeadGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.14, 12);
    const splineBeads = [];
    for (let i = 0; i < 64; i++) {
      const m = new THREE.Mesh(splineBeadGeo, splineBeadMat);
      m.visible = false;
      m.renderOrder = 6;
      splineGroup.add(m);
      splineBeads.push(m);
    }
    const splineRingGeo = new THREE.RingGeometry(0.65, 0.92, 24).rotateX(-Math.PI / 2);
    const splineStartRing = new THREE.Mesh(splineRingGeo, splineBeadMat);
    const splineEndRing = new THREE.Mesh(splineRingGeo, splineBeadMat);
    splineStartRing.renderOrder = 6;
    splineEndRing.renderOrder = 6;
    splineGroup.add(splineStartRing);
    splineGroup.add(splineEndRing);
    const splineRibbonMat = new THREE.LineBasicMaterial({
      color: 0xe9b44c,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    });
    const splineRibbonLines = new THREE.LineSegments(new THREE.BufferGeometry(), splineRibbonMat);
    splineRibbonLines.renderOrder = 7;
    splineGroup.add(splineRibbonLines);

    const sampleSpline = (sd, maxDistStep = 0.85) => {
      const { startX, startY, endX, endY, midX, midY, maxDev } = sd;
      const straight = maxDev < 1.8;
      const cx = straight ? (startX + endX) / 2 : midX;
      const cy = straight ? (startY + endY) / 2 : midY;
      const approxLen = Math.hypot(cx - startX, cy - startY) + Math.hypot(endX - cx, endY - cy);
      const steps = Math.max(2, Math.min(80, Math.ceil(approxLen / maxDistStep)));
      const pts = [];
      const seen = new Set();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const u = 1 - t;
        const x = u * u * startX + 2 * u * t * cx + t * t * endX;
        const y = u * u * startY + 2 * u * t * cy + t * t * endY;
        const gx = Math.max(0, Math.min(W - 1, Math.round(x)));
        const gy = Math.max(0, Math.min(H - 1, Math.round(y)));
        const key = gy * W + gx;
        if (!seen.has(key)) {
          seen.add(key);
          pts.push({ x: gx, y: gy, fx: x, fy: y });
        }
      }
      return pts;
    };

    // ── Living Atmosphere: Clouds, Birds, Fireflies & Tricycles ──────────────
    const atmoRng = seededRng(strSeed("atmosphere:" + presetType));
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xfaf5ec, transparent: true, opacity: 0.72, depthWrite: false });
    const cloudPuffGeo = new THREE.DodecahedronGeometry(1, 1);
    const clouds = [];
    if (ENABLE_OUTER_WORLD) {
      for (let c = 0; c < 14; c++) {
        const cg = new THREE.Group();
        const puffsN = 3 + Math.floor(atmoRng() * 3);
        for (let k = 0; k < puffsN; k++) {
          const pm = new THREE.Mesh(cloudPuffGeo, cloudMat);
          const s = 2.6 + atmoRng() * 2.8;
          pm.scale.set(s * 1.45, s * 0.52, s);
          pm.position.set((k - puffsN / 2) * 3.1, (atmoRng() - 0.3) * 0.9, (atmoRng() - 0.5) * 1.6);
          cg.add(pm);
        }
        cg.position.set(-140 + atmoRng() * 280, 34 + atmoRng() * 12, -110 + atmoRng() * 220);
        cloudGroup.add(cg);
        clouds.push({ group: cg, speed: 0.7 + atmoRng() * 0.55 });
      }
    }

    const birdMat = new THREE.MeshBasicMaterial({ color: 0x3e322b, side: THREE.DoubleSide });
    const wingGeo = new THREE.PlaneGeometry(0.45, 0.22);
    const birds = [];
    for (let b = 0; b < 10; b++) {
      const bg = new THREE.Group();
      const leftWing = new THREE.Mesh(wingGeo, birdMat);
      leftWing.position.x = -0.22;
      leftWing.rotation.x = -Math.PI / 2;
      const rightWing = new THREE.Mesh(wingGeo, birdMat);
      rightWing.position.x = 0.22;
      rightWing.rotation.x = -Math.PI / 2;
      bg.add(leftWing);
      bg.add(rightWing);
      birdGroup.add(bg);
      const flock = b % 3;
      birds.push({
        group: bg,
        leftWing,
        rightWing,
        cx: (flock - 1) * 26,
        cz: flock === 1 ? -10 : 12,
        rad: 14 + atmoRng() * 14,
        y: 14 + atmoRng() * 9,
        ang: atmoRng() * Math.PI * 2,
        spd: 0.22 + atmoRng() * 0.14,
        phase: atmoRng() * Math.PI * 2,
      });
    }

    const fireflyMat = new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0, depthWrite: false });
    const fireflyGeo = new THREE.OctahedronGeometry(0.11, 0);
    const fireflies = [];
    for (let f = 0; f < 22; f++) {
      const fm = new THREE.Mesh(fireflyGeo, fireflyMat);
      fm.visible = false;
      fireflyGroup.add(fm);
      fireflies.push({
        mesh: fm,
        bx: 10 + atmoRng() * (W - 20),
        bz: 10 + atmoRng() * (H - 20),
        phase: atmoRng() * Math.PI * 2,
        lift: 0.65 + atmoRng() * 1.4,
      });
    }

    const vehicles = [];
    const vehicleSpecs = presetType === "island"
      ? [
          { kind: "jeepney", label: "Bay Jeepney #1", body: "#E06D53", stripe: "#4B9B96", speed: 2.8, stormSpeed: 1.35 },
          { kind: "trike", label: "Tricycle #1", body: "#E06D53", speed: 3.3, stormSpeed: 1.5 },
          { kind: "trike", label: "Tricycle #2", body: "#E9B44C", speed: 3.1, stormSpeed: 1.45 },
          { kind: "trike", label: "Tricycle #3", body: "#5AA8A4", speed: 3.2, stormSpeed: 1.45 },
        ]
      : [
          { kind: "jeepney", label: "Barangay Jeepney #1", body: "#E06D53", stripe: "#4B9B96", speed: 2.8, stormSpeed: 1.35 },
          { kind: "jeepney", label: "Barangay Jeepney #2", body: "#4B9B96", stripe: "#E9B44C", speed: 2.6, stormSpeed: 1.25 },
          { kind: "trike", label: "Tricycle #1", body: "#E06D53", speed: 3.4, stormSpeed: 1.55 },
          { kind: "trike", label: "Tricycle #2", body: "#E9B44C", speed: 3.2, stormSpeed: 1.45 },
          { kind: "trike", label: "Tricycle #3", body: "#5AA8A4", speed: 3.1, stormSpeed: 1.4 },
        ];
    for (let v = 0; v < vehicleSpecs.length; v++) {
      const sp = vehicleSpecs[v];
      const vm =
        sp.kind === "jeepney"
          ? buildJeepneyMesh(factoryMats, sp.body, sp.stripe)
          : buildTricycleMesh(factoryMats, sp.body);
      vm.userData = { pickKind: "vehicle", pickId: v };
      vm.traverse((child) => {
        if (child.isMesh) {
          child.userData = { pickKind: "vehicle", pickId: v };
        }
      });
      vm.visible = false;
      vehicleGroup.add(vm);
      vehicles.push({
        id: v,
        label: sp.label,
        mesh: vm,
        kind: sp.kind,
        speed: sp.speed,
        stormSpeed: sp.stormSpeed,
        x: -1,
        y: -1,
        path: null,
        pathIdx: 0,
        stopWait: v * 0.35,
        destName: "",
        originName: "",
        routeLabel: "",
        onBridge: false,
        inBridgeTrip: false,
        tripCrossesBridge: false,
        crossedBridges: 0,
        curYaw: 0,
        curPitch: 0,
        init: false,
      });
    }
    let lastNavRefresh = -10;
    let lastNavSig = "";
    let navState = null;
    let lastNavDebugReport = -1;
    let lastPlacementPreviewReport = -1;
    let lastPlacementPreviewKey = "";
    const _tgtCloud = new THREE.Color();

    // Pooled 3D Hydro Flow chevrons (flat V-arrow pointing along +Z local)
    const flowChevronGeo = new THREE.BufferGeometry();
    flowChevronGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(
        new Float32Array([
          0, 0, 0.55,
          -0.46, 0, -0.28,
          0, 0, -0.02,
          0, 0, 0.55,
          0, 0, -0.02,
          0.46, 0, -0.28,
        ]),
        3
      )
    );
    flowChevronGeo.computeVertexNormals();
    const flowChevrons = [];
    for (let c = 0; c < 48; c++) {
      const fMat = new THREE.MeshBasicMaterial({
        color: 0x3ba99c,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const fm = new THREE.Mesh(flowChevronGeo, fMat);
      fm.visible = false;
      fm.renderOrder = 6;
      flowGroup.add(fm);
      flowChevrons.push({ mesh: fm, mat: fMat, data: null });
    }
    let lastFlowRefresh = -5;
    let activeFlowCount = 0;

    // Patrol rescue bangka fleet state (lazily built when needed)
    let rescueFleetReady = false;
    const rescueBoats = [];
    let lastRescueRefresh = -5;
    let cachedFloodNav = [];
    let cachedDockNav = [];

    // Animated named barangay residents ("Kapitbahay")
    const residentColors = ["#D9442B", "#3BA99C", "#F4B942", "#4A90E2", "#E07A5F", "#6C9A48", "#8B5E83", "#E8EEF3"];
    const umbColors = ["#D9442B", "#F4B942", "#3BA99C", "#4A90E2", "#E8879C"];
    const residents = [];
    const residentRng = seededRng(strSeed("residents:" + presetType));
    const initialProfiles = residentProfilesRef.current || [];
    const totalResCount = Math.max(24, initialProfiles.length);
    for (let r = 0; r < totalResCount; r++) {
      const profile = initialProfiles[r] || {
        id: `res-${presetType}-${r + 1}`,
        name: `Neighbor ${r + 1}`,
        shirtColor: residentColors[r % residentColors.length],
        umbrellaColor: umbColors[r % umbColors.length],
        hasHat: r % 2 === 0,
      };
      const mesh = buildResidentMesh(factoryMats, profile);
      mesh.userData = { pickKind: "resident", pickId: profile.id };
      mesh.traverse((child) => {
        if (child.isMesh) {
          child.userData = { pickKind: "resident", pickId: profile.id };
        }
      });
      residentGroup.add(mesh);
      const dryHomes = (housesRef.current || []).filter((hh) => {
        const hx = Math.max(0, Math.min(W - 1, Math.floor(hh.x)));
        const hy = Math.max(0, Math.min(H - 1, Math.floor(hh.y)));
        return (simRef.current?.elev?.[hy * W + hx] ?? 1.0) > 0.45;
      });
      const homePick =
        (profile.homeId && (housesRef.current || []).find((hh) => hh.id === profile.homeId)) ||
        (dryHomes.length ? dryHomes[r % dryHomes.length] : { x: 30, y: 26 });
      const sx = Math.max(4, Math.min(W - 5, homePick.x + (residentRng() - 0.5) * 1.8));
      const sy = Math.max(4, Math.min(H - 5, homePick.y + (residentRng() - 0.5) * 1.8));
      residents.push({
        id: profile.id,
        profile,
        homeId: homePick.id || profile.homeId || null,
        mesh,
        umb: mesh.getObjectByName("umbrella"),
        dot: mesh.getObjectByName("statusDot"),
        x: sx,
        y: sy,
        tx: sx,
        ty: sy,
        path: null,
        pathIdx: 0,
        destName: "",
        destKind: "",
        activity: "At Home",
        legIdx: r % 3,
        wait: residentRng() * 0.9,
        phase: residentRng() * Math.PI * 2,
        laneOffset: ((r % 2 === 0 ? 1 : -1) * (0.22 + (r % 3) * 0.12)),
        evacuating: false,
        sheltered: false,
        onBridge: false,
        inBridgeTrip: false,
        crossedBridges: 0,
        nearLandmark: null,
      });
    }
    let lastResidentReport = 0;
    let lastFiestaBurst = 0;
    let lastBakePuff = 0;
    let lastFrameTime = 0;

    // ── Calm Velvety Meadow (Curved grass ribbons + yard-edge blooms) ────────
    const meadowGrassCount = 160;
    const meadowFlowerCount = 36;
    const meadowUniforms = { uTime: { value: 0 }, uWind: { value: 1.0 } };
    const meadowGrassGeo = createCurvedGrassClumpGeo();
    const meadowGrassMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    meadowGrassMat.customProgramCacheKey = () => "habagat-meadow-sway-v1";
    meadowGrassMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = meadowUniforms.uTime;
      shader.uniforms.uWind = meadowUniforms.uWind;
      shader.vertexShader = shader.vertexShader
        .replace("void main() {", "uniform float uTime;\nuniform float uWind;\nvoid main() {")
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
float mPhase = instanceMatrix[3].x * 0.45 + instanceMatrix[3].z * 0.38;
float mBend = max(0.0, position.y) * sin(uTime * (1.8 + uWind * 1.4) + mPhase) * (0.09 + uWind * 0.12);
transformed.x += mBend;`
        );
    };
    const meadowGrassInst = new THREE.InstancedMesh(meadowGrassGeo, meadowGrassMat, meadowGrassCount);
    meadowGrassInst.count = 0;
    meadowGrassInst.frustumCulled = false;
    meadowGrassInst.receiveShadow = true;
    meadowGroup.add(meadowGrassInst);

    const meadowFlowerGeo = new THREE.SphereGeometry(0.08, 6, 5);
    meadowFlowerGeo.translate(0, 0.18, 0);
    const meadowFlowerMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.0,
    });
    meadowFlowerMat.customProgramCacheKey = () => "habagat-meadow-sway-v1";
    meadowFlowerMat.onBeforeCompile = meadowGrassMat.onBeforeCompile;
    const meadowFlowerInst = new THREE.InstancedMesh(meadowFlowerGeo, meadowFlowerMat, meadowFlowerCount);
    meadowFlowerInst.count = 0;
    meadowFlowerInst.frustumCulled = false;
    meadowGroup.add(meadowFlowerInst);
    const meadowBloomPalette = [0xe06d53, 0xfaf2e3, 0xe9b44c];
    let lastMeadowRefresh = -10;
    const meadowRng = seededRng(strSeed("meadow:" + presetType));
    const meadowSeeds = [];
    for (let m = 0; m < 1800; m++) {
      meadowSeeds.push({
        gx: 2 + Math.floor(meadowRng() * (W - 4)),
        gy: 2 + Math.floor(meadowRng() * (H - 4)),
        jx: (meadowRng() - 0.5) * 0.72,
        jz: (meadowRng() - 0.5) * 0.72,
        ry: meadowRng() * Math.PI * 2,
        s: 0.72 + meadowRng() * 0.65,
        col: meadowBloomPalette[m % meadowBloomPalette.length],
        isFlower: m % 3 === 0,
      });
    }
    const _mDummy = new THREE.Object3D();
    const _mColor = new THREE.Color();
    const refreshMeadow = (simObj) => {
      if (!simObj) return;
      const hs = housesRef.current;
      let fIdx = 0;
      for (let i = 0; i < meadowSeeds.length && fIdx < meadowFlowerCount; i++) {
        const sd = meadowSeeds[i];
        if (!sd.isFlower) continue;
        const idx = sd.gy * W + sd.gx;
        const e = simObj.elev[idx];
        const w = simObj.water[idx];
        const pv = simObj.pave ? simObj.pave[idx] : 0;
        if (e <= 0.38 || pv !== 0 || simObj.mang[idx] || w >= 0.03) continue;
        let minHD = Infinity;
        for (let hi = 0; hi < hs.length; hi++) {
          const d = Math.hypot(hs[hi].x - sd.gx, hs[hi].y - sd.gy);
          if (d < minHD) minHD = d;
        }
        if (minHD < 2.4 || minHD > 5.2) continue;
        const wx = sd.gx - W / 2 + 0.5 + sd.jx;
        const wz = sd.gy - H / 2 + 0.5 + sd.jz;
        _mDummy.position.set(wx, e - 0.02, wz);
        _mDummy.rotation.set(0, sd.ry, 0);
        _mDummy.scale.set(sd.s, sd.s * (0.88 + (i % 5) * 0.06), sd.s);
        _mDummy.updateMatrix();
        meadowFlowerInst.setMatrixAt(fIdx, _mDummy.matrix);
        _mColor.setHex(sd.col);
        meadowFlowerInst.setColorAt(fIdx, _mColor);
        fIdx++;
      }
      meadowFlowerInst.count = fIdx;
      meadowFlowerInst.instanceMatrix.needsUpdate = true;
      if (meadowFlowerInst.instanceColor) meadowFlowerInst.instanceColor.needsUpdate = true;
    };

    // ── Living Interactive Barangay Fauna (Pettable Askal, Itik & Carabao) ───
    const fauna = [];
    const faunaSpecs = [
      { id: "dog-1", species: "dog", name: "Bantay", coat: "#C8955C" },
      { id: "dog-2", species: "dog", name: "Brownie", coat: "#8D5B3C" },
      { id: "dog-3", species: "dog", name: "Tagpi", coat: "#E6DAC8" },
      { id: "dog-4", species: "dog", name: "Choco", coat: "#5C3D2E" },
      { id: "duck-1", species: "duck", name: "Itik Puti" },
      { id: "duck-2", species: "duck", name: "Itik Pula" },
      { id: "duck-3", species: "duck", name: "Sisiw" },
      { id: "carabao-1", species: "carabao", name: "Kalabaw" },
      { id: "carabao-2", species: "carabao", name: "Karding" },
    ];
    const faunaRng = seededRng(strSeed("fauna:" + presetType));
    for (let f = 0; f < faunaSpecs.length; f++) {
      const sp = faunaSpecs[f];
      const fMesh =
        sp.species === "dog"
          ? buildDogMesh(factoryMats, sp.coat)
          : sp.species === "duck"
          ? buildDuckMesh(factoryMats)
          : buildCarabaoMesh(factoryMats);
      fMesh.userData = { pickKind: "fauna", pickId: sp.id, faunaName: sp.name, species: sp.species };
      fMesh.traverse((ch) => {
        if (ch.isMesh) ch.userData = { pickKind: "fauna", pickId: sp.id, faunaName: sp.name, species: sp.species };
      });
      faunaGroup.add(fMesh);
      const sx = 24 + faunaRng() * 48;
      const sy = 16 + faunaRng() * 32;
      fauna.push({
        ...sp,
        mesh: fMesh,
        x: sx,
        y: sy,
        tx: sx,
        ty: sy,
        wait: faunaRng() * 2,
        phase: faunaRng() * Math.PI * 2,
        hopAge: 0,
      });
    }
    const triggerFaunaPet = (id) => {
      const fn = fauna.find((it) => it.id === id);
      if (!fn) return;
      fn.hopAge = 0.55;
      const fwx = fn.x - W / 2 + 0.5;
      const fwz = fn.y - H / 2 + 0.5;
      spawnPuffBurst(fwx, fn.mesh.position.y + 0.4, fwz, 0xf29f96);
      onPetFaunaRef.current?.({ id: fn.id, name: fn.name, species: fn.species });
    };

    // 15. Main Animation Render Loop
    let animId;
    let clock = new THREE.Clock();
    const _tgtFog = new THREE.Color();
    const _tgtMid = new THREE.Color();
    const _tgtZen = new THREE.Color();
    const _tgtAmb = new THREE.Color();
    const _tgtDir = new THREE.Color();
    const _tgtSun = new THREE.Color();
    const _tgtSunPos = new THREE.Vector3();

    let lastRenderWall = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (isSoftwareGL) {
        const nowWall = performance.now();
        if (nowWall - lastRenderWall < 150) return;
        lastRenderWall = nowWall;
      }
      const time = clock.getElapsedTime();
      const dt = Math.min(0.05, Math.max(0.001, time - lastFrameTime));
      lastFrameTime = time;
      const sim = simRef.current;

      if (!sim) return;

      const isStorm = stormRef.current;
      const currentRainVal = rainRef.current;
      const hasRain = currentRainVal > 0 || isStorm;
      const mood = timeOfDayRef.current || "day";
      const tEnv = mood === "sunset" ? TIME_ENV.sunset : mood === "night" ? TIME_ENV.night : null;

      // Smooth camera transition when switching Iso / Top / Cozy / Street views
      if (cameraPresetRef.current !== lastCameraPreset) {
        lastCameraPreset = cameraPresetRef.current;
        const goal = getCameraGoal(lastCameraPreset);
        camGoalPos.set(...goal.pos);
        camGoalTarget.set(...goal.target);
        camLerpActive = true;
      }
      if (camLerpActive) {
        camera.position.lerp(camGoalPos, 0.08);
        controls.target.lerp(camGoalTarget, 0.08);
        if (camera.position.distanceTo(camGoalPos) < 0.25 && controls.target.distanceTo(camGoalTarget) < 0.15) {
          camLerpActive = false;
        }
      }

      // Focus glide requested by UI (e.g. Focus Home button)
      const ft = focusTargetRef.current;
      if (ft && ft.nonce !== lastFocusNonce) {
        lastFocusNonce = ft.nonce;
        const fwx = ft.x - W / 2 + 0.5;
        const fwz = ft.y - H / 2 + 0.5;
        const fx = Math.max(0, Math.min(W - 1, Math.floor(ft.x)));
        const fy = Math.max(0, Math.min(H - 1, Math.floor(ft.y)));
        const fe = sim.elev[fy * W + fx] || 0;
        camGoalTarget.set(fwx, fe + 0.6, fwz);
        camGoalPos.set(fwx + 18, fe + 18, fwz + 20);
        camLerpActive = true;
      }

      // Smooth WASD / Arrow panning & Q/E orbiting
      if (navKeys.size > 0) {
        const panSpeed = 32 * dt;
        const fwd = new THREE.Vector3();
        camera.getWorldDirection(fwd);
        fwd.y = 0;
        if (fwd.lengthSq() > 1e-4) fwd.normalize();
        const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
        const delta = new THREE.Vector3();
        if (navKeys.has("w") || navKeys.has("arrowup")) delta.add(fwd);
        if (navKeys.has("s") || navKeys.has("arrowdown")) delta.sub(fwd);
        if (navKeys.has("d") || navKeys.has("arrowright")) delta.add(right);
        if (navKeys.has("a") || navKeys.has("arrowleft")) delta.sub(right);
        if (delta.lengthSq() > 0) {
          delta.normalize().multiplyScalar(panSpeed);
          const nextTx = Math.max(-58, Math.min(58, controls.target.x + delta.x));
          const nextTz = Math.max(-58, Math.min(58, controls.target.z + delta.z));
          const appliedX = nextTx - controls.target.x;
          const appliedZ = nextTz - controls.target.z;
          controls.target.x = nextTx;
          controls.target.z = nextTz;
          camera.position.x += appliedX;
          camera.position.z += appliedZ;
        }
        const orbitAng = (navKeys.has("q") ? 1 : 0) - (navKeys.has("e") ? 1 : 0);
        if (orbitAng !== 0) {
          const offset = camera.position.clone().sub(controls.target);
          offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), orbitAng * 1.45 * dt);
          camera.position.copy(controls.target).add(offset);
        }
      }

      // ── Weather, applied to the whole world rather than just the play area ───
      // The background is scenery, not simulation, so it can't compute its own
      // flooding — but it can share every visual consequence of the weather:
      // wet ground, rougher darker water, and a swell that grows with the storm.
      const rainNorm = Math.min(1, currentRainVal / 10);
      const targetWet = isStorm ? 1 : rainNorm * 0.85;
      wetness += (targetWet - wetness) * 0.025;
      swellAmp = 0.035 + wetness * 0.5;

      // Wet ground reads as darker and slicker — one shared value so the sandbox
      // and the surrounding land always soak through together.
      const rough = 0.85 - 0.3 * wetness;
      terrainMat.roughness = rough;
      outMat.roughness = rough;
      const waterRough = 0.12 + 0.45 * wetness;
      waterMat.roughness = waterRough;
      owMat.roughness = waterRough;

      // Dynamic Studio Tabletop Backdrop Shifting (Day / Sunset / Night + Storm)
      const baseFog = tEnv ? tEnv.fog : env.fog;
      const baseMid = tEnv ? tEnv.mid : env.sky.mid;
      const baseZen = tEnv ? tEnv.zenith : env.sky.zenith;
      const bgHex = isStorm
        ? (mood === "night" ? 0x161f2d : 0xcbd2d8)
        : mood === "night"
        ? 0x1b2538
        : mood === "sunset"
        ? 0xf0d2bc
        : 0xfbf5ea;
      if (isStorm && tEnv && mood === "night") {
        _tgtFog.setHex(0x16202e);
        _tgtMid.setHex(0x1c2838);
        _tgtZen.setHex(0x0d1522);
      } else {
        _tgtFog.setHex(isStorm ? STORM_ENV.fog : baseFog);
        _tgtMid.setHex(isStorm ? STORM_ENV.mid : baseMid);
        _tgtZen.setHex(isStorm ? STORM_ENV.zenith : baseZen);
      }
      skyHorizon.lerp(_tgtFog, 0.05);
      skyMid.lerp(_tgtMid, 0.05);
      skyZenith.lerp(_tgtZen, 0.05);
      if (scene.background && scene.background.isColor) {
        _tgtSun.setHex(bgHex);
        scene.background.lerp(_tgtSun, 0.08);
      }
      if (scene.fog) {
        scene.fog.color.copy(skyHorizon);
        scene.fog.near = THREE.MathUtils.lerp(scene.fog.near, isStorm ? STORM_ENV.fogNear : env.fogNear, 0.05);
        scene.fog.far = THREE.MathUtils.lerp(scene.fog.far, isStorm ? STORM_ENV.fogFar : env.fogFar, 0.05);
      }
      if (skyMesh.visible) paintSky(skyHorizon, skyMid, skyZenith);

      // Ambient, Hemisphere bounce, Directional & Fill light mood blending
      const tgtAmbCol = isStorm ? (mood === "night" ? 0x263244 : 0x3d4b5c) : (tEnv ? tEnv.ambientColor : 0xfbf6ee);
      const tgtAmbInt = isStorm ? (mood === "night" ? 0.42 : 0.56) : (tEnv ? tEnv.ambientIntensity * 0.62 : 0.34);
      _tgtAmb.setHex(tgtAmbCol);
      ambientLight.color.lerp(_tgtAmb, 0.05);
      ambientLight.intensity = THREE.MathUtils.lerp(ambientLight.intensity, tgtAmbInt, 0.05);

      const tgtHemiSky = isStorm ? 0x627890 : mood === "night" ? 0x38507d : mood === "sunset" ? 0xffc396 : 0xfff9f0;
      const tgtHemiGnd = isStorm ? 0x32373e : mood === "night" ? 0x2d2a33 : mood === "sunset" ? 0xc88a68 : 0xc9b9a0;
      const tgtHemiInt = isStorm ? 0.52 : mood === "night" ? 0.48 : mood === "sunset" ? 0.72 : 0.82;
      _tgtFog.setHex(tgtHemiSky);
      hemiLight.color.lerp(_tgtFog, 0.05);
      _tgtMid.setHex(tgtHemiGnd);
      hemiLight.groundColor.lerp(_tgtMid, 0.05);
      hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, tgtHemiInt, 0.05);

      fillLight.intensity = THREE.MathUtils.lerp(
        fillLight.intensity,
        isStorm ? 0.24 : mood === "night" ? 0.28 : 0.30,
        0.05
      );

      const tgtDirCol = isStorm ? 0x889bb0 : (tEnv ? tEnv.dirColor : 0xfff5e0);
      const tgtDirInt = isStorm ? (mood === "night" ? 0.72 : 1.05) : (tEnv ? tEnv.dirIntensity : 1.48);
      _tgtDir.setHex(tgtDirCol);
      dirLight.color.lerp(_tgtDir, 0.05);

      // Smooth Photo Studio FOV lens zoom (default 27° orthographic-feel diorama lens)
      const tgtFov = Math.max(20, Math.min(62, cameraFovRef.current || 27));
      if (Math.abs(camera.fov - tgtFov) > 0.08) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, tgtFov, 0.14);
        camera.updateProjectionMatrix();
      }

      // Update Option C / alternate visual style pass (Townscaper Crisp / Diorama Tilt / Paralives Ink / Soft Pastel)
      const vStyle = visualStyleRef.current || "toycraft";
      const tgtInk = vStyle === "ink" ? 0.36 : vStyle === "pastel" ? 0.08 : 0.0;
      const tgtWarm = vStyle === "pastel" ? 0.22 : (vStyle === "diorama" || vStyle === "ink") ? 0.14 : 0.06;
      const tgtTilt = tiltShiftRef.current || vStyle === "diorama" ? 0.88 : 0.0;
      stylizePass.uniforms.uInkStrength.value = THREE.MathUtils.lerp(stylizePass.uniforms.uInkStrength.value, tgtInk, 0.12);
      stylizePass.uniforms.uWarmth.value = THREE.MathUtils.lerp(
        stylizePass.uniforms.uWarmth.value,
        mood === "night" ? tgtWarm * 0.45 : isStorm ? tgtWarm * 0.35 : tgtWarm,
        0.08
      );
      stylizePass.uniforms.uTiltShift.value = THREE.MathUtils.lerp(stylizePass.uniforms.uTiltShift.value, tgtTilt, 0.12);
      stylizePass.uniforms.uVignette.value = THREE.MathUtils.lerp(
        stylizePass.uniforms.uVignette.value,
        vStyle === "diorama" ? 0.16 : vStyle === "toycraft" ? 0.07 : 0.12,
        0.08
      );
      const tgtBloom = (mood === "night" ? 0.24 : mood === "sunset" ? 0.14 : isStorm ? 0.10 : 0.03) + (vStyle === "pastel" ? 0.03 : 0);
      bloomPass.strength = THREE.MathUtils.lerp(bloomPass.strength, tgtBloom, 0.08);

      // Update shared stylized water & swaying meadow shader uniforms
      waterShaderUniforms.uTime.value = time;
      waterShaderUniforms.uStorm.value = THREE.MathUtils.lerp(waterShaderUniforms.uStorm.value, isStorm ? 1 : wetness * 0.55, 0.06);
      waterShaderUniforms.uNight.value = THREE.MathUtils.lerp(waterShaderUniforms.uNight.value, mood === "night" ? 1 : mood === "sunset" ? 0.35 : 0, 0.05);
      meadowUniforms.uTime.value = time;
      meadowUniforms.uWind.value = THREE.MathUtils.lerp(meadowUniforms.uWind.value, isStorm ? 1.8 : hasRain ? 0.95 : 0.35, 0.04);
      if (time - lastMeadowRefresh > 2.5) {
        lastMeadowRefresh = time;
        refreshMeadow(sim);
      }

      // Crisp dark-slate architectural glass in daylight; cozy amber glow at sunset, night, and storm
      const tgtWinGlow = mood === "night" ? TIME_ENV.night.winEmissive : mood === "sunset" ? TIME_ENV.sunset.winEmissive : isStorm ? 1.25 : 0.06;
      const tgtLampGlow = mood === "night" ? TIME_ENV.night.lampEmissive : mood === "sunset" ? TIME_ENV.sunset.lampEmissive : isStorm ? 1.8 : 0.20;
      windowLitMat.emissiveIntensity = THREE.MathUtils.lerp(windowLitMat.emissiveIntensity, tgtWinGlow, 0.06);
      lampGlowMat.emissiveIntensity = THREE.MathUtils.lerp(lampGlowMat.emissiveIntensity, tgtLampGlow, 0.06);
      const tgtGroundGlowOp = mood === "night" ? 0.34 : mood === "sunset" ? 0.2 : isStorm ? 0.16 : 0.0;
      lampGroundGlowMat.opacity = THREE.MathUtils.lerp(lampGroundGlowMat.opacity, tgtGroundGlowOp, 0.06);

      // Keep the distant silhouettes hazed toward whatever the sky is doing.
      for (const bd of backdropMats) bd.mat.color.copy(bd.base).lerp(skyHorizon, bd.haze);

      // Random Sheet Lightning Flashes in Storm Mode
      if (isStorm && Math.random() < 0.018) {
        dirLight.intensity = 3.5;
        skyZenith.setHex(0x507090);
        skyMid.setHex(0x6f8ba6);
      } else {
        dirLight.intensity = THREE.MathUtils.lerp(dirLight.intensity, tgtDirInt, 0.1);
      }

      // Rotate directional key sun by live sunAzimuth (default 122° → upper-right-front)
      const azRad = ((sunAzimuthRef.current ?? 122) * Math.PI) / 180;
      const dDist = 56.6;
      const dElev = mood === "sunset" ? 26 : 62;
      dirLight.position.set(Math.sin(azRad) * dDist, dElev, Math.cos(azRad) * dDist);
      waterShaderUniforms.uSunDir.value.copy(dirLight.position).normalize();

      if (tEnv) {
        const sDist = Math.hypot(tEnv.sunPos[0], tEnv.sunPos[2]);
        _tgtSunPos.set(Math.sin(azRad) * sDist, tEnv.sunPos[1], -Math.cos(azRad) * sDist);
        sunMesh.position.lerp(_tgtSunPos, 0.08);
        _tgtSun.setHex(tEnv.sunColor);
        sunMat.color.lerp(_tgtSun, 0.05);
      } else {
        _tgtSunPos.set(Math.sin(azRad) * 226, 200, -Math.cos(azRad) * 226);
        sunMesh.position.lerp(_tgtSunPos, 0.08);
        _tgtSun.setHex(0xffd166);
        sunMat.color.lerp(_tgtSun, 0.05);
      }
      sunMesh.visible = false;

      // Dynamic 3D Rain Particles Animation
      rainLines.visible = hasRain;
      if (hasRain) {
        const fallSpeed = isStorm ? 1.9 : 0.9 + (currentRainVal / 10) * 1.1;
        const streak = isStorm ? 2.6 : 1.2 + (currentRainVal / 10) * 1.0;
        const slant = isStorm ? 1.1 : 0.3;
        const pos = rainGeo.attributes.position.array;
        // Only as many drops as the intensity calls for; the rest park below ground.
        const active = Math.ceil(rainCount * (isStorm ? 1 : 0.15 + 0.85 * (currentRainVal / 10)));
        for (let i = 0; i < rainCount; i++) {
          if (i >= active) { pos[i * 6 + 1] = -999; pos[i * 6 + 4] = -999; continue; }
          pos[i * 6 + 1] -= fallSpeed;
          pos[i * 6 + 4] -= fallSpeed;
          if (pos[i * 6 + 1] < -8 || pos[i * 6 + 1] < -900) {
            const rx = (Math.random() - 0.5) * RAIN_SPAN;
            const ry = RAIN_TOP * (0.55 + Math.random() * 0.45);
            const rz = (Math.random() - 0.5) * RAIN_SPAN;
            pos[i * 6] = rx;
            pos[i * 6 + 1] = ry;
            pos[i * 6 + 2] = rz;
            pos[i * 6 + 3] = rx - slant;
            pos[i * 6 + 4] = ry - streak;
            pos[i * 6 + 5] = rz;
          }
        }
        rainLinesMat.opacity = isStorm ? 0.7 : 0.35 + 0.3 * (currentRainVal / 10);
        // Upload only the drops in play rather than the whole 9k buffer every frame.
        const rp = rainGeo.attributes.position;
        rp.clearUpdateRanges();
        rp.addUpdateRange(0, Math.max(active, lastActive) * 6);
        lastActive = active;
        rp.needsUpdate = true;
      }

      // Terrain Colors & Water Height
      const { elev, water } = sim;
      const tPos = terrainGeo.attributes.position.array;
      const tCol = terrainGeo.attributes.color.array;
      const tNrm = terrainGeo.attributes.normal.array;

      const wPos = waterGeo.attributes.position.array;
      const wCol = waterGeo.attributes.color.array;

      const terrCols = env.colors; // shared with the surrounding outerland
      const wetMul = 1 - 0.15 * wetness;   // rain-darkened ground
      const wetCool = 1 + 0.07 * wetness;  // and very slightly cooler
      // Water-surface height of a cell, or -Infinity if it holds no water.
      const surfaceAt = (n) => {
        const en = elev[n], wn = water[n];
        // A submerged cell normally sits exactly at SEA_LEVEL, but it must be
        // allowed to RISE when flood water or a surge is piled on it — pinning it
        // meant rain standing on the shore had nowhere to spill, so the flooded
        // land ended in a cell-high wall of water against a flat sea.
        if (en <= SEA_LEVEL) return Math.max(SEA_LEVEL, en + wn);
        // Cap only as a guard against a runaway column; the sim already clamps rain
        // to 3.0. The old 2.2 cap sat BELOW that clamp, so deep flood water was
        // pulled down toward the ground and the surface traced the terrain in
        // terraces instead of lying level the way the flow solver intends.
        return wn > 0.015 ? Math.min(en + wn, en + 3.2) : -Infinity;
      };
      const wcS = env.water.shallow;
      const wcD = env.water.deep;

      let currentMangCount = 0;
      let currentDrnCount = 0;
      let perimSum = 0;
      let landCells = 0;
      let landWaterSum = 0;

      // Pass 1: the true water surface of every cell (-Infinity where there is none).
      for (let i = 0; i < W * H; i++) wSurf[i] = surfaceAt(i);
      // Passes 2-3: push that surface a couple of cells INTO the surrounding dry
      // land. The sheet then reaches under the bank and the opaque terrain decides
      // where the waterline falls, instead of the water mesh's own cell boundary —
      // which is what made flood edges look like stair-stepped blocks.
      for (let pass = 0; pass < 2; pass++) {
        wSurfTmp.set(wSurf);
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const i = y * W + x;
            if (wSurfTmp[i] > -1e30) continue;
            if (sim.wall && sim.wall[i] > 0 && water[i] <= 0.015) continue;
            let m = -Infinity;
            if (x > 0) m = Math.max(m, wSurfTmp[i - 1]);
            if (x < W - 1) m = Math.max(m, wSurfTmp[i + 1]);
            if (y > 0) m = Math.max(m, wSurfTmp[i - W]);
            if (y < H - 1) m = Math.max(m, wSurfTmp[i + W]);
            wSurf[i] = m;
          }
        }
      }
      // Passes 4-6: relax the LAND flood surface toward level. The sim happily
      // holds rain on a hillside, so e+w traces the terrain and renders as a
      // staircase of blocky terraces. Averaging with wet land neighbours settles
      // it into something that reads as standing water. Sea cells are excluded so
      // the open sea stays pinned at exactly SEA_LEVEL.
      // ...then relax it toward level with an EDGE-PRESERVING average: neighbours
      // only count if their surface is within 0.7 of this one. Adjacent cells of
      // one pool settle into a single sheet (the sim leaves a cell-wide staircase
      // that renders as blocky terraces), while a genuine step — water held behind
      // a dike, say — is left standing, because that is gameplay, not noise.
      // The threshold scales with how flooded things are: in a deep flood the sim
      // saturates every cell at its rain cap, so the surface drapes over the terrain
      // in plateaus and needs levelling hard; a shallow puddle keeps its detail.
      const relaxThresh = 0.5 + 1.7 * Math.min(1, bgDepth);
      for (let pass = 0; pass < 8; pass++) {
        wSurfTmp.set(wSurf);
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const i = y * W + x;
            const c = wSurfTmp[i];
            if (c <= -1e30) continue;
            let sum = c, n = 1;
            const take = (m) => {
              if (sim.wall && sim.wall[m] > 0) return;
              const v = wSurfTmp[m];
              if (v > -1e30 && Math.abs(v - c) < relaxThresh) { sum += v; n++; }
            };
            if (x > 0) take(i - 1);
            if (x < W - 1) take(i + 1);
            if (y > 0) take(i - W);
            if (y < H - 1) take(i + W);
            // Open water may be lifted by a flood spilling into it, never dragged below.
            wSurf[i] = Math.max(sum / n, elev[i] <= SEA_LEVEL ? SEA_LEVEL : -Infinity);
          }
        }
      }

      const activeOverlay = overlayModeRef.current;
      const overlayCode = activeOverlay === "elevation" ? 1 : activeOverlay === "defense" ? 2 : activeOverlay === "flow" ? 3 : 0;
      let terrStateHash = ((Math.round(wetMul * 500) * 31 + Math.round(wetCool * 500)) * 7 + overlayCode) | 0;
      let mangDrnHash = 0;
      const paveArr = sim.pave;
      const mangArr = sim.mang;
      const drnArr = sim.drn;
      const wallArr = sim.wall;
      const elemDrnArr = activeOverlay === "defense" ? sim.elemDrain : null;
      const elemAbsArr = activeOverlay === "defense" ? sim.elemAbsorb : null;

      for (let i = 0; i < W * H; i++) {
        const ei = Math.round(elev[i] * 100);
        const m = mangArr[i] ? 1 : 0;
        const d = drnArr[i] ? 1 : 0;
        const pv = paveArr ? paveArr[i] : 0;
        let h = ((ei * 3 + pv) * 4 + (m << 1) + d) | 0;
        if (activeOverlay === "defense") {
          if (wallArr && wallArr[i] > 0) h += 17;
          if (elemDrnArr && elemDrnArr[i] > 0) h += 31;
          if (elemAbsArr && elemAbsArr[i] > 0) h += 53;
        } else if (activeOverlay === "flow") {
          const wv = water[i];
          if (wv > 0.015) h += (wv > 0.45 ? 19 : wv > 0.15 ? 37 : 61);
        }
        terrStateHash = (Math.imul(terrStateHash, 31) + h) | 0;
        if (m || d) {
          mangDrnHash = (Math.imul(mangDrnHash, 31) + i * 7 + ei * 3 + (m ? 1 : 2)) | 0;
        }
      }
      const terrainDirty = terrStateHash !== lastTerrStateHash;
      if (terrainDirty) lastTerrStateHash = terrStateHash;

      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const idx = i * 3;
          const idx4 = i * 4;
          const e = elev[i];
          const w = water[i];

          if (x === 0 || y === 0 || x === W - 1 || y === H - 1) perimSum += e;
          if (e > SEA_LEVEL) { landCells++; landWaterSum += w; }

          if (terrainDirty) {
            tPos[idx + 1] = e;
            const cOut = colorForInto(e, terrCols);
            let r = cOut[0], g = cOut[1], b = cOut[2];
            const tn = terrainTint[i];
            const pv = paveArr ? paveArr[i] : 0;
            if (e > SEA_LEVEL && pv > 0) {
              if (pv === 1) {
                r = 0.28 + tn * 0.4;
                g = 0.29 + tn * 0.4;
                b = 0.31 + tn * 0.4;
              } else if (pv === 2) {
                r = 0.28 + tn * 0.7;
                g = 0.54 + tn * 0.7;
                b = 0.36 + tn * 0.6;
              } else if (pv === 3) {
                r = 0.63 + tn * 0.25;
                g = 0.52 + tn * 0.22;
                b = 0.35 + tn * 0.18;
              }
              r *= wetMul;
              g *= wetMul;
              b *= wetMul * wetCool;
            } else {
              r = (r + tn) * wetMul;
              g = (g + tn * 0.92) * wetMul;
              b = (b + tn * 0.78) * wetMul * wetCool;
            }

            if (e > SEA_LEVEL && activeOverlay === "elevation") {
              let hr = 0.35, hg = 0.66, hb = 0.64;
              if (e < 0.5) {
                hr = 0.88; hg = 0.43; hb = 0.33;
              } else if (e < 1.3) {
                hr = 0.91; hg = 0.71; hb = 0.30;
              } else if (e < 2.5) {
                hr = 0.45; hg = 0.66; hb = 0.47;
              }
              const contour = Math.abs(e * 2 - Math.round(e * 2)) < 0.06 ? 0.66 : 1.0;
              r = (r * 0.3 + hr * 0.7) * contour;
              g = (g * 0.3 + hg * 0.7) * contour;
              b = (b * 0.3 + hb * 0.7) * contour;
            } else if (e > SEA_LEVEL && activeOverlay === "defense") {
              const hasWall = wallArr && wallArr[i] > 0;
              const hasDrain = drnArr[i] || (elemDrnArr && elemDrnArr[i] > 0);
              const hasAbsorb = mangArr[i] || (elemAbsArr && elemAbsArr[i] > 0);
              if (hasWall) {
                r = r * 0.35 + 0.95 * 0.65;
                g = g * 0.35 + 0.76 * 0.65;
                b = b * 0.35 + 0.25 * 0.65;
              } else if (hasDrain) {
                r = r * 0.4 + 0.22 * 0.6;
                g = g * 0.4 + 0.72 * 0.6;
                b = b * 0.4 + 0.74 * 0.6;
              } else if (hasAbsorb) {
                r = r * 0.42 + 0.36 * 0.58;
                g = g * 0.42 + 0.76 * 0.58;
                b = b * 0.42 + 0.44 * 0.58;
              }
            } else if (e > SEA_LEVEL && activeOverlay === "flow") {
              if (w > 0.015) {
                const dr = w > 0.45 ? 0.85 : w > 0.15 ? 0.91 : 0.36;
                const dg = w > 0.45 ? 0.33 : w > 0.15 ? 0.71 : 0.78;
                const db = w > 0.45 ? 0.24 : w > 0.15 ? 0.30 : 0.75;
                r = r * 0.22 + dr * 0.78;
                g = g * 0.22 + dg * 0.78;
                b = b * 0.22 + db * 0.78;
              } else if (e < 0.65) {
                r = r * 0.55 + 0.4;
                g = g * 0.55 + 0.29;
                b = b * 0.55 + 0.24;
              } else {
                r = r * 0.52 + 0.35;
                g = g * 0.52 + 0.35;
                b = b * 0.52 + 0.31;
              }
            }
            tCol[idx] = r;
            tCol[idx + 1] = g;
            tCol[idx + 2] = b;
          }

          const surf = wSurf[i];
          if (surf <= -1e30) {
            wPos[idx + 1] = e - 0.04;
            wCol[idx4 + 3] = 0;
          } else {
            const depth = surf - e;
            const wx = -W / 2 + x * DX, wz = -H / 2 + y * DZ;
            const shal = Math.min(1, Math.max(depth, 0) / 0.8);
            wPos[idx + 1] = surf + swellAt(wx, wz, time) * swellAmp * shal;

            const k = Math.min(1, Math.max(0, _smooth(0.04, 2.2, depth) + terrainTint[i] * 0.5));
            const foamBand = (1 - _smooth(0.02, 0.18, depth)) * _smooth(0.005, 0.025, depth);
            const foamWave = 0.6 + 0.4 * Math.sin(time * 1.6 + wx * 0.42 + wz * 0.36);
            const foam = foamBand * foamWave * 0.38;
            wCol[idx4] = (wcS[0] + (wcD[0] - wcS[0]) * k) * (1 - foam) + 0.96 * foam;
            wCol[idx4 + 1] = (wcS[1] + (wcD[1] - wcS[1]) * k) * (1 - foam) + 0.97 * foam;
            wCol[idx4 + 2] = (wcS[2] + (wcD[2] - wcS[2]) * k) * (1 - foam) + 0.96 * foam;
            wCol[idx4 + 3] = Math.min(0.84, 0.42 + 0.42 * k + foam * 0.22);
          }
        }
      }

      if (terrainDirty) {
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const idx = (y * W + x) * 3;
            const xm = x > 0 ? x - 1 : x, xp = x < W - 1 ? x + 1 : x;
            const ym = y > 0 ? y - 1 : y, yp = y < H - 1 ? y + 1 : y;
            const gx = -(elev[y * W + xp] - elev[y * W + xm]) / ((xp - xm) * DX);
            const gz = -(elev[yp * W + x] - elev[ym * W + x]) / ((yp - ym) * DZ);
            const inv = 1 / Math.hypot(gx, 1, gz);
            tNrm[idx] = gx * inv;
            tNrm[idx + 1] = inv;
            tNrm[idx + 2] = gz * inv;
          }
        }

        terrainGeo.attributes.position.needsUpdate = true;
        terrainGeo.attributes.color.needsUpdate = true;
        terrainGeo.attributes.normal.needsUpdate = true;
      }

      // Border terraformed? Drag the surrounding world along if visible.
      if (perimSum !== lastPerimSum) {
        if (ENABLE_OUTER_WORLD && outerMesh.visible && !Number.isNaN(lastPerimSum)) reweldOuter(elev);
        lastPerimSum = perimSum;
      }

      waterGeo.attributes.position.needsUpdate = true;
      waterGeo.attributes.color.needsUpdate = true;

      // Update floating Option C cutaway earth skirt (only when dirty) & translucent turquoise water wall
      updateDioramaSlab(elev, wSurf, wPos, terrainDirty);

      const targetDepth = landCells ? landWaterSum / landCells : 0;
      const prevDepth = bgDepth;
      bgDepth += (targetDepth - bgDepth) * 0.08;

      if (ENABLE_OUTER_WORLD && outerMesh.visible) {
        let levelsChanged = Math.abs(bgDepth - prevDepth) > 0.0015;
        for (let p = 0; p < P; p++) {
          const bi = border[p].i;
          const bs = wSurf[bi];
          const lvl =
            bs > SEA_LEVEL && bs > -1e30 && elev[bi] <= SEA_LEVEL + 0.8
              ? Math.min(bs, SEA_LEVEL + 2.0)
              : SEA_LEVEL;
          if (Math.abs(lvl - outerBorderSurf[p]) > 0.002) levelsChanged = true;
          outerBorderSurf[p] = lvl;
        }
        const owAnimating = swellAmp > 0.09;
        if (levelsChanged || owAnimating || owWasAnimating) {
          owWasAnimating = owAnimating;
          const ct1 = Math.cos(time * 1.25), st1 = Math.sin(time * 1.25);
          const ct2 = Math.cos(time * 0.92), st2 = Math.sin(time * 0.92);
          const ct3 = Math.cos(time * 2.05), st3 = Math.sin(time * 2.05);
          const jMax = owAnimating ? owSwellRings : 0;
          for (let p = 0; p < P; p++) {
            const sw = outerBorderSurf[p];
            for (let j = 0; j <= OR; j++) {
              const k = j * P + p;
              const h = outBaseY[k];
              const sm = outSmoothY[k];
              const sea = sw + (SEA_LEVEL - sw) * waterRelax[j];
              const level = Math.max(sea, sea + (sm + bgDepth - sea) * _smooth(-0.2, 0.9, sm));
              const depth = level - h;
              if (depth <= 0) { owPos[k * 3 + 1] = level; continue; }
              if (j > jMax) { owPos[k * 3 + 1] = level; continue; }
              const b6 = k * 6;
              const sw3 =
                (owBasis[b6] * ct1 + owBasis[b6 + 1] * st1) * 0.55 +
                (owBasis[b6 + 2] * ct2 - owBasis[b6 + 3] * st2) * 0.36 +
                (owBasis[b6 + 4] * ct3 + owBasis[b6 + 5] * st3) * 0.2;
              owPos[k * 3 + 1] = level + sw3 * swellAmp * Math.min(1, depth / 0.8);
            }
          }
          owGeo.attributes.position.needsUpdate = true;
        }
        if (levelsChanged || owColDirty) {
          owColDirty = false;
          for (let p = 0; p < P; p++) {
            const sw = outerBorderSurf[p];
            for (let j = 0; j <= OR; j++) {
              const k = j * P + p;
              const sm = outSmoothY[k];
              const sea = sw + (SEA_LEVEL - sw) * waterRelax[j];
              const depth =
                Math.max(sea, sea + (sm + bgDepth - sea) * _smooth(-0.2, 0.9, sm)) - outBaseY[k];
              if (depth <= 0) { owCol[k * 4 + 3] = 0; continue; }
              const kk = Math.min(1, Math.max(0, _smooth(0.02, 1.7, depth) + owTint[k] * 1.1));
              owCol[k * 4] = wcS[0] + (wcD[0] - wcS[0]) * kk;
              owCol[k * 4 + 1] = wcS[1] + (wcD[1] - wcS[1]) * kk;
              owCol[k * 4 + 2] = wcS[2] + (wcD[2] - wcS[2]) * kk;
              owCol[k * 4 + 3] = 0.25 + 0.7 * kk;
            }
          }
          owGeo.attributes.color.needsUpdate = true;
        }
        if (Math.abs(wetness - lastWetness) > 0.004) {
          lastWetness = wetness;
          for (let k = 0; k < (OR + 1) * P; k++) {
            const base = outBaseCol[k * 3], baseG = outBaseCol[k * 3 + 1], baseB = outBaseCol[k * 3 + 2];
            outCol[k * 3] = base * wetMul;
            outCol[k * 3 + 1] = baseG * wetMul;
            outCol[k * 3 + 2] = baseB * wetMul * wetCool;
          }
          outGeo.attributes.color.needsUpdate = true;
        }
      }

      // Boats ride the surface they're floating on, swell and all.
      for (const b of boatAnchors) {
        b.obj.position.y = SEA_LEVEL + 0.05 + swellAt(b.x, b.z, time) * swellAmp;
        b.obj.rotation.z = swellAt(b.x + 1.2, b.z, time) * swellAmp * 0.35;
        if (b.ripple) {
          const s = (Math.sin(time * 1.9 + b.phase) + 1) * 0.5;
          b.ripple.scale.setScalar(1.0 + 0.16 * s);
          b.ripple.material.opacity = 0.20 + 0.20 * (1 - s);
        }
      }

      // Sync Mangroves & Drains (keyed by position + elevation hash, not just count)
      if (mangDrnHash !== lastMangDrnHash) {
        lastMangDrnHash = mangDrnHash;

        mangGroup.clear();
        drnGroup.clear();
        if (!mangProto) mangProto = flattenProp(createMangroveTree());
        if (!drainProto) drainProto = flattenProp(createDrain());

        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const i = y * W + x;
            const gx = x - W / 2 + 0.5;
            const gz = y - H / 2 + 0.5;
            const e = elev[i];

            if (mangArr[i]) {
              const tree = new THREE.Mesh(mangProto.geometry, mangProto.material);
              tree.position.set(gx, e, gz);
              mangGroup.add(tree);
            }
            if (drnArr[i]) {
              const drain = new THREE.Mesh(drainProto.geometry, drainProto.material);
              drain.position.set(gx, e, gz);
              drnGroup.add(drain);
            }
          }
        }
      }

      // Populate Props & Architectural Stone Quays
      if (lastPresetType !== presetType) {
        lastPresetType = presetType;
        propsGroup.clear();
        quayGroup.clear();
        boatAnchors.length = 0;

        // Seeded: props must land in the same spots every rebuild
        const prnd = seededRng(strSeed("props:" + presetType));

        // ── Automatic Cut-Stone Harbor Quays, Coping Caps, Connected Oak Railings & Grand Stairs ──
        {
          const qStoneGeos = [];
          const qCapGeos = [];
          const qWoodGeos = [];
          const pushBox = (arr, w, h, d, x, y, z) => {
            const g = new THREE.BoxGeometry(w, h, d);
            g.translate(x, y, z);
            arr.push(g);
          };
          const liveElemsNow = elementsRef.current || [];
          const nearBridgeOrPier = (gx, gy) =>
            liveElemsNow.some((el) => {
              if (el.kind === "footbridge") return Math.hypot(el.x - gx, el.y - gy) < 6.0;
              if (el.kind === "rescue_dock" || el.kind === "boardwalk_pier") return Math.hypot(el.x - gx, el.y - gy) < 4.5;
              return false;
            });
          const sceneStairs =
            presetType === "coastal"
              ? [
                  { gx: 59.5, gy: 36.2, steps: 6, width: 4.4, dir: [0, 1] },
                  { gx: 36.5, gy: 42.2, steps: 4, width: 2.6, dir: [0, 1] },
                ]
              : presetType === "river"
              ? [{ gx: 45.2, gy: 34.5, steps: 5, width: 3.2, dir: [1, 0] }]
              : presetType === "urban"
              ? [
                  { gx: 37.5, gy: 48.2, steps: 5, width: 3.8, dir: [0, 1] },
                  { gx: 63.5, gy: 47.8, steps: 5, width: 3.8, dir: [0, 1] },
                ]
              : [{ gx: 40.0, gy: 34.8, steps: 5, width: 3.4, dir: [0, 1] }];
          const nearStair = (gx, gy) =>
            sceneStairs.some((st) => {
              const alongX = st.dir[0] !== 0;
              const rx = alongX ? 1.8 : st.width * 0.48 + 0.35;
              const ry = alongX ? st.width * 0.48 + 0.35 : 1.8;
              return Math.abs(st.gx - gx) < rx && Math.abs(st.gy - gy) < ry;
            });

          const paveBuf = sim.pave;
          const quayMap = new Map();
          if (paveBuf) {
            const dirs = [[0, 1], [1, 0], [-1, 0], [0, -1]];
            for (let gy = 1; gy < H - 1; gy++) {
              for (let gx = 1; gx < W - 1; gx++) {
                const idx = gy * W + gx;
                const e = elev[idx];
                if (e < 0.40 || (paveBuf[idx] !== 3 && paveBuf[idx] !== 1) || nearStair(gx, gy)) continue;
                const waterDirs = [];
                for (const [dx, dy] of dirs) {
                  const nx1 = gx + dx, ny1 = gy + dy;
                  const nx2 = gx + 2 * dx, ny2 = gy + 2 * dy;
                  const nearDrop = elev[ny1 * W + nx1] < 0.35;
                  const bankDrop =
                    nx2 >= 0 && nx2 < W && ny2 >= 0 && ny2 < H &&
                    elev[ny2 * W + nx2] < 0.15 && paveBuf[ny1 * W + nx1] === 0;
                  if (nearDrop || bankDrop) waterDirs.push([dx, dy]);
                }
                if (!waterDirs.length) continue;
                quayMap.set(idx, {
                  gx,
                  gy,
                  wx: gx - W / 2 + 0.5,
                  wz: gy - H / 2 + 0.5,
                  e,
                  waterDirs,
                });
              }
            }
            for (const q of quayMap.values()) {
              const { gx, gy, wx, wz, e, waterDirs } = q;
              const [dx, dy] = waterDirs[0];
              const qx = wx + dx * 0.18;
              const qz = wz + dy * 0.18;
              const wallH = Math.max(1.2, e + 0.12 - (-1.45));
              pushBox(qStoneGeos, 1.22, wallH, 1.22, qx, -1.45 + wallH / 2, qz);
              pushBox(qCapGeos, 1.28, 0.14, 1.28, qx, e + 0.15, qz);
              if (!nearBridgeOrPier(gx, gy)) {
                const px = qx + dx * 0.46;
                const pz = qz + dy * 0.46;
                pushBox(qWoodGeos, 0.13, 0.62, 0.13, px, e + 0.46, pz);
                const nk = (gy + (dx !== 0 ? 1 : 0)) * W + (gx + (dy !== 0 ? 1 : 0));
                const nq = quayMap.get(nk);
                if (nq && !nearBridgeOrPier(nq.gx, nq.gy) && nq.waterDirs[0][0] === dx && nq.waterDirs[0][1] === dy) {
                  const alongX = dy !== 0;
                  const mx = px + (alongX ? 0.5 : 0);
                  const mz = pz + (alongX ? 0 : 0.5);
                  const my = (e + nq.e) * 0.5;
                  pushBox(qWoodGeos, alongX ? 1.08 : 0.08, 0.08, alongX ? 0.08 : 1.08, mx, my + 0.72, mz);
                  pushBox(qWoodGeos, alongX ? 1.08 : 0.06, 0.06, alongX ? 0.06 : 1.08, mx, my + 0.44, mz);
                }
              }
            }
          }

          // Grand recessed cut-stone waterfront stairways hugging the shore edge flush
          const addStoneStairs = (st) => {
            const { gx, gy, steps = 5, width = 3.2, dir = [0, 1] } = st;
            const alongX = dir[0] !== 0;
            const baseE = Math.max(1.15, elev[Math.floor(gy) * W + Math.floor(gx)] || 1.42);
            const wx = gx - W / 2 + 0.5;
            const wz = gy - H / 2 + 0.5;
            const pitch = 0.42;
            for (let s = 0; s < steps; s++) {
              const t = steps > 1 ? s / (steps - 1) : 0;
              const topY = baseE + 0.08 - t * (baseE + 0.20);
              const sh = topY - (-1.45);
              const sx = wx + (alongX ? s * pitch * dir[0] : 0);
              const sz = wz + (alongX ? 0 : s * pitch * dir[1]);
              pushBox(qStoneGeos, alongX ? 0.48 : width, sh, alongX ? width : 0.48, sx, -1.45 + sh / 2, sz);
              pushBox(qCapGeos, alongX ? 0.50 : width + 0.06, 0.08, alongX ? width + 0.06 : 0.50, sx, topY + 0.01, sz);
            }
            const totalLen = (steps - 1) * pitch + 0.48;
            const midOff = ((steps - 1) * pitch) / 2;
            const offSide = width / 2 + 0.14;
            for (const sgn of [-1, 1]) {
              const ch = baseE * 0.65 + 1.45;
              const cx = wx + (alongX ? midOff * dir[0] : sgn * offSide);
              const cz = wz + (alongX ? sgn * offSide : midOff * dir[1]);
              pushBox(qStoneGeos, alongX ? totalLen : 0.24, ch, alongX ? 0.24 : totalLen, cx, -1.45 + ch / 2, cz);
              pushBox(qCapGeos, alongX ? totalLen + 0.04 : 0.28, 0.10, alongX ? 0.28 : totalLen + 0.04, cx, -1.45 + ch + 0.03, cz);
            }
          };
          for (const st of sceneStairs) addStoneStairs(st);

          if (presetType === "coastal") {
            // Low stone garden retaining wall beside the East pocket beach
            for (let gx = 83; gx <= 88; gx += 1.0) {
              const e = elev[35 * W + Math.floor(gx)] || 1.35;
              pushBox(qStoneGeos, 1.06, 1.15, 0.52, gx - W / 2 + 0.5, e - 0.18, 35.8 - H / 2 + 0.5);
              pushBox(qCapGeos, 1.12, 0.12, 0.62, gx - W / 2 + 0.5, e + 0.42, 35.8 - H / 2 + 0.5);
            }
            // Matching low stone garden wall beside the West pocket beach
            for (let gx = 15; gx <= 20; gx += 1.0) {
              const e = elev[43 * W + Math.floor(gx)] || 1.35;
              pushBox(qStoneGeos, 1.06, 1.15, 0.52, gx - W / 2 + 0.5, e - 0.18, 43.4 - H / 2 + 0.5);
              pushBox(qCapGeos, 1.12, 0.12, 0.62, gx - W / 2 + 0.5, e + 0.42, 43.4 - H / 2 + 0.5);
            }
          }

          if (qStoneGeos.length) {
            const sm = new THREE.Mesh(
              mergeGeometries(qStoneGeos, false),
              new THREE.MeshStandardMaterial({
                color: 0xc8c2b6, roughness: 0.90,
                map: texLib?.stoneQuayMap || null, bumpMap: texLib?.stoneQuayBump || null, bumpScale: 0.09,
              })
            );
            sm.castShadow = true;
            sm.receiveShadow = true;
            quayGroup.add(sm);
          }
          if (qCapGeos.length) {
            const cm = new THREE.Mesh(
              mergeGeometries(qCapGeos, false),
              new THREE.MeshStandardMaterial({ color: 0xdad3c6, roughness: 0.90 })
            );
            cm.castShadow = true;
            cm.receiveShadow = true;
            quayGroup.add(cm);
          }
          if (qWoodGeos.length) {
            const wm = new THREE.Mesh(
              mergeGeometries(qWoodGeos, false),
              new THREE.MeshStandardMaterial({
                color: 0x8a6340, roughness: 0.86,
                map: texLib?.timberPlankMap || null, bumpMap: texLib?.timberPlankBump || null, bumpScale: 0.04,
              })
            );
            wm.castShadow = true;
            wm.receiveShadow = true;
            quayGroup.add(wm);
          }
        }

        // Only auto-spawn decorative court if the barangay doesn't already place an interactive court element
        const hasCourtElement = (elementsRef.current || []).some((el) => el.kind === "court");
        if (!hasCourtElement) {
          let best = null;
          for (let gy = 6; gy < H - 6; gy++) {
            for (let gx = 6; gx < W - 6; gx++) {
              let lo = Infinity, hi = -Infinity;
              for (let dy = -2; dy <= 2; dy++) {
                for (let dx = -2; dx <= 2; dx++) {
                  const e = elev[(gy + dy) * W + gx + dx];
                  if (e < lo) lo = e;
                  if (e > hi) hi = e;
                }
              }
              if (lo < 0.45) continue;
              const score = (hi - lo) + Math.hypot(gx - W * 0.5, gy - H * 0.5) * 0.012;
              if (!best || score < best.score) best = { gx, gy, hi, score };
            }
          }
          if (best) {
            const cproto = flattenProp(createBasketballCourt());
            const bball = new THREE.Mesh(cproto.geometry, cproto.material);
            bball.receiveShadow = true;
            bball.position.set(best.gx - W / 2, best.hi + 0.08, best.gy - H / 2);
            propsGroup.add(bball);
          }
        }

        // Bilinear height lookup in world space
        const elevAt = (wx, wz) => {
          const fx = Math.min(Math.max(wx + W / 2, 0), W - 1.001);
          const fz = Math.min(Math.max(wz + H / 2, 0), H - 1.001);
          const x0 = Math.floor(fx), z0 = Math.floor(fz);
          const tx = fx - x0, tz = fz - z0;
          const e00 = elev[z0 * W + x0], e10 = elev[z0 * W + x0 + 1];
          const e01 = elev[(z0 + 1) * W + x0], e11 = elev[(z0 + 1) * W + x0 + 1];
          return (e00 * (1 - tx) + e10 * tx) * (1 - tz) + (e01 * (1 - tx) + e11 * tx) * tz;
        };

        // Keep cobblestone streets, plazas, houses & elements 100% clear of trees/bushes
        const occupied = new Set();
        const reserve = (cx, cy, r) => {
          for (let dy = -r; dy <= r; dy++) {
            for (let dx = -r; dx <= r; dx++) occupied.add((cy + dy) * W + (cx + dx));
          }
        };
        housesRef.current.forEach((h) => reserve(Math.floor(h.x), Math.floor(h.y), 3));
        (elementsRef.current || []).forEach((el) => reserve(Math.floor(el.x), Math.floor(el.y), el.kind === "court" ? 4 : 3));

        const gather = (want, ok, opts = {}) => {
          const out = [];
          const tries = want * 36;
          const { minS = 0.85, maxS = 1.2, jitter = 0.42, reserveR = 0, yOff = 0 } = opts;
          for (let a = 0; a < tries && out.length < want; a++) {
            const px = 3 + Math.floor(prnd() * (W - 6));
            const py = 3 + Math.floor(prnd() * (H - 6));
            const i = py * W + px;
            if (occupied.has(i)) continue;
            if (sim.pave && sim.pave[i] > 0) continue;
            if (!ok(elev[i], px, py)) continue;
            if (reserveR) reserve(px, py, reserveR);
            out.push({
              x: px - W / 2 + 0.5 + (prnd() - 0.5) * jitter,
              y: elev[i] + yOff,
              z: py - H / 2 + 0.5 + (prnd() - 0.5) * jitter,
              ry: prnd() * Math.PI * 2,
              s: minS + prnd() * (maxS - minS),
            });
          }
          return out;
        };

        const addScatter = (key, build, placements, opts) => {
          const inst = scatterInstanced(getProto(key, build), placements, opts);
          if (inst) propsGroup.add(inst);
        };

        const isVillage = presetType !== "urban" && presetType !== "basin";
        const dryLand = (e) => e > 0.35 && e < 3.4;

        if (isVillage) {
          let palmSpots = [];
          let cloudSpots = [];
          if (presetType === "coastal") {
            // Curated Option C perimeter groves: framing north ridge, west park, east garden & pocket beaches
            const toSpot = (gx, gy, s = 1.0) => ({
              x: gx - W / 2 + 0.5,
              y: elevAt(gx - W / 2 + 0.5, gy - H / 2 + 0.5) - 0.04,
              z: gy - H / 2 + 0.5,
              ry: prnd() * Math.PI * 2,
              s,
            });
            const curatedClouds = [
              // North upland ridge cluster
              [8, 8, 1.05], [14, 6, 1.15], [22, 5, 0.96], [31, 4, 1.12],
              [48, 4, 1.06], [59, 6, 1.10], [67, 5, 1.0], [76, 6, 1.15], [84, 7, 1.04],
              [90, 7, 1.08],
              // West park corner
              [5, 18, 1.02], [4, 28, 1.10], [5, 36, 0.95], [6, 44, 1.05],
              // East garden border
              [91, 12, 1.08], [89, 16, 1.02], [92, 20, 0.98], [91, 29, 1.02],
            ];
            cloudSpots = curatedClouds
              .filter(([gx, gy]) => elevAt(gx - W / 2 + 0.5, gy - H / 2 + 0.5) > 0.45)
              .map(([gx, gy, s]) => {
                reserve(Math.round(gx), Math.round(gy), 2);
                return toSpot(gx, gy, s);
              });
            const curatedPalms = [
              // West beach & park framing
              [10, 46, 1.06], [19, 44, 0.96], [26, 46, 0.98], [18, 30, 0.94], [4, 41, 0.98],
              // North ridge accents
              [18, 9, 1.0], [37, 4, 1.02], [55, 8, 1.05], [70, 9, 0.98], [85, 11, 0.96], [88, 9, 1.04],
              // Iconic central headland palm overlooking lower bridge & bay
              [55, 33, 0.96],
              // East pocket beach framing & seaside corner
              [84, 32, 1.02], [89, 36, 0.96], [90, 26, 0.98], [6, 51, 0.95],
              // Framing basketball court & west street
              [28, 38, 0.92], [11, 13, 0.98],
            ];
            palmSpots = curatedPalms
              .filter(([gx, gy]) => elevAt(gx - W / 2 + 0.5, gy - H / 2 + 0.5) > 0.35)
              .map(([gx, gy, s]) => {
                reserve(Math.round(gx), Math.round(gy), 1);
                return toSpot(gx, gy, s);
              });
          } else {
            palmSpots = gather(24, (e) => e > 0.42 && e < 3.0, { minS: 0.86, maxS: 1.12, reserveR: 2 });
            cloudSpots = gather(20, (e) => e > 0.48 && e < 3.2, { minS: 0.85, maxS: 1.12, reserveR: 2 });
          }

          addScatter("palm", () => createSculptedPalm(prnd, foliageMats), palmSpots);
          addScatter("ctree", () => createCloudTree(prnd, foliageMats), cloudSpots);

          // Soft pillowy matte bushes tucked cleanly near tree trunks, house corners & stone walls
          const bushPlain = [];
          const bushFlower = [];
          const anchors = [
            ...cloudSpots.map((t) => ({ x: t.x, z: t.z })),
            ...housesRef.current.map((h) => ({ x: h.x - W / 2 + 0.5, z: h.y - H / 2 + 0.5 })),
          ];
          for (let bi = 0; bi < 26 && anchors.length > 0; bi++) {
            const a = anchors[bi % anchors.length];
            const ang = prnd() * Math.PI * 2;
            const r = 1.9 + prnd() * 1.1;
            const wx = Math.min(Math.max(a.x + Math.cos(ang) * r, -W / 2 + 2.5), W / 2 - 2.5);
            const wz = Math.min(Math.max(a.z + Math.sin(ang) * r, -H / 2 + 2.5), H / 2 - 2.5);
            const gx = Math.max(0, Math.min(W - 1, Math.floor(wx + W / 2)));
            const gy = Math.max(0, Math.min(H - 1, Math.floor(wz + H / 2)));
            if (sim.pave && sim.pave[gy * W + gx] > 0) continue;
            const wy = elevAt(wx, wz);
            if (wy <= 0.35 || wy >= 3.4) continue;
            const spot = { x: wx, y: wy - 0.04, z: wz, ry: prnd() * Math.PI * 2, s: 0.86 + prnd() * 0.32 };
            if (bi % 3 === 0) bushFlower.push(spot);
            else bushPlain.push(spot);
          }
          addScatter("bush", () => createSculptedBush(prnd, foliageMats, false), bushPlain, { shadow: false });
          addScatter("bushF", () => createSculptedBush(prnd, foliageMats, true), bushFlower, { shadow: false });

          // Smooth limestone boulders strictly along the shoreline
          addScatter("rock", () => createSmoothCoastalRock(prnd, foliageMats),
            gather(10, (e) => e > -0.15 && e < 0.55, { minS: 0.8, maxS: 1.25 }), { shadow: false });

          // Curated waterfront market stalls on dry paved plazas
          const villageStalls =
            presetType === "coastal"
              ? [[35.2, 41.2, 0.2], [63.5, 33.8, -0.35]]
              : presetType === "river"
              ? [[64.5, 25.0, Math.PI * 0.5], [40.5, 22.0, 0.15]]
              : [[43.0, 34.5, -0.25]];
          const stallSpots = villageStalls
            .filter(([gx, gy]) => elevAt(gx - W / 2 + 0.5, gy - H / 2 + 0.5) > 0.35)
            .map(([gx, gy, ry]) => ({
              x: gx - W / 2 + 0.5,
              y: elevAt(gx - W / 2 + 0.5, gy - H / 2 + 0.5),
              z: gy - H / 2 + 0.5,
              ry,
              s: 1.0,
            }));
          addScatter("stall", () => createMarketStall(prnd), stallSpots);
        } else {
          // ── Urban (Kalye Siete): pave-aligned lamps, parked tricycles, market stalls & manicured trees ──
          const lampSpots = [];
          const trikeSpots = [];
          const paveBuf = sim.pave;
          if (paveBuf) {
            for (let gy = 10; gy < H - 10; gy += 8) {
              for (let gx = 10; gx < W - 10; gx += 11) {
                const idx = gy * W + gx;
                if (paveBuf[idx] !== 1 || elev[idx] < 0.8) continue;
                if (housesRef.current.some((h) => Math.hypot(h.x - gx, h.y - gy) < 3.6)) continue;
                const wx = gx - W / 2 + 0.5;
                const wz = gy - H / 2 + 0.5;
                lampSpots.push({ x: wx + 1.1, y: elevAt(wx + 1.1, wz), z: wz + 1.1, ry: (gx + gy) % 2 === 0 ? 0 : Math.PI, s: 0.96 });
                if (trikeSpots.length < 6 && prnd() > 0.35) {
                  trikeSpots.push({ x: wx - 0.6, y: elevAt(wx - 0.6, wz), z: wz - 0.6, ry: prnd() * Math.PI * 2, s: 1.0 });
                }
              }
            }
          }
          addScatter("lamp", () => createStreetLamp(), lampSpots);
          addScatter("trike", () => createTricycle(prnd), trikeSpots);

          const urbanStalls = [[63.0, 23.0, 0.1], [70.0, 23.0, -0.15], [35.0, 22.0, 0.25]];
          const stallSpots = urbanStalls
            .filter(([gx, gy]) => elevAt(gx - W / 2 + 0.5, gy - H / 2 + 0.5) > 0.35)
            .map(([gx, gy, ry]) => ({
              x: gx - W / 2 + 0.5,
              y: elevAt(gx - W / 2 + 0.5, gy - H / 2 + 0.5),
              z: gy - H / 2 + 0.5,
              ry,
              s: 1.0,
            }));
          addScatter("stall", () => createMarketStall(prnd), stallSpots);

          // Clean manicured park/perimeter greenery respecting paved avenues & buildings
          addScatter("bush", () => createSculptedBush(prnd, foliageMats, false),
            gather(22, dryLand, { minS: 0.80, maxS: 1.12 }), { shadow: false });
          addScatter("ctree", () => createCloudTree(prnd, foliageMats),
            gather(16, dryLand, { minS: 0.86, maxS: 1.14, reserveR: 2 }));
          addScatter("palm", () => createSculptedPalm(prnd, foliageMats),
            gather(16, (e) => e > 0.5 && e < 2.6, { minS: 0.86, maxS: 1.12, reserveR: 2 }));
        }

        // Boats (3 distinct classes: bangka, fishing launch, wooden row skiff) in clear deep water
        {
          const liveElemsNow = elementsRef.current || [];
          const clearOfDocks = (px, py) =>
            liveElemsNow.every((el) => {
              if (el.kind === "rescue_dock" || el.kind === "boardwalk_pier" || el.kind === "footbridge") {
                return Math.hypot(el.x - px, el.y - py) > 5.5;
              }
              return true;
            });
          const taken = [];
          const spawnBoatAt = (px, py, yaw = null, kind = "bangka") => {
            taken.push({ x: px, y: py });
            const key = `${kind}${taken.length % 3}`;
            const bproto = getProto(key, () =>
              kind === "launch"
                ? createFishingLaunch(prnd)
                : kind === "skiff"
                ? createRowSkiff(prnd)
                : createBangkaBoat(prnd)
            );
            const boat = new THREE.Mesh(bproto.geometry, bproto.material);
            boat.rotation.y = yaw !== null ? yaw : prnd() * Math.PI * 2;
            boat.castShadow = true;
            boat.position.set(px - W / 2, SEA_LEVEL + 0.05, py - H / 2);
            propsGroup.add(boat);
            const rippleMat = new THREE.MeshBasicMaterial({
              color: 0xf4fbfc,
              transparent: true,
              opacity: 0.34,
              depthWrite: false,
            });
            const ripple = new THREE.Mesh(
              new THREE.RingGeometry(0.95, 1.18, 18).rotateX(-Math.PI / 2),
              rippleMat
            );
            ripple.position.set(px - W / 2, SEA_LEVEL + 0.045, py - H / 2);
            propsGroup.add(ripple);
            boatAnchors.push({ obj: boat, x: px - W / 2, z: py - H / 2, ripple, phase: taken.length * 1.3 });
          };
          const fleets = {
            coastal: [
              [49, 28, Math.PI * 0.48, "skiff"],
              [45, 45, -0.55, "launch"],
              [55, 50, -0.30, "bangka"],
              [32, 55, 0.50, "bangka"],
              [73, 47, -0.65, "skiff"],
              [81, 56, 0.18, "bangka"],
            ],
            river: [
              [54, 27, Math.PI * 0.42, "skiff"],
              [52, 39, -0.25, "bangka"],
              [43, 55, 0.35, "launch"],
              [47, 60, -0.45, "skiff"],
            ],
            urban: [
              [47, 34, Math.PI * 0.5, "skiff"],
              [47, 56, 0.2, "launch"],
              [62, 56, -0.35, "bangka"],
              [76, 55, 0.4, "skiff"],
              [34, 57, -0.15, "bangka"],
            ],
            island: [
              [40, 46, -0.3, "launch"],
              [31, 52, 0.45, "bangka"],
              [52, 50, -0.45, "bangka"],
              [63.5, 38, Math.PI * 0.5, "skiff"],
              [78, 49, 0.25, "skiff"],
              [86, 46, -0.55, "bangka"],
            ],
          };
          const curatedBoats = fleets[presetType];
          if (curatedBoats) {
            for (const [bx, by, yaw, kind] of curatedBoats) {
              const e = elev[Math.floor(by) * W + Math.floor(bx)];
              if (e < -0.6) spawnBoatAt(bx, by, yaw, kind);
            }
          } else {
            const want = isVillage ? 6 : 3;
            for (let attempt = 0; attempt < 900 && taken.length < want; attempt++) {
              const px = 6 + Math.floor(prnd() * (W - 12));
              const py = 6 + Math.floor(prnd() * (H - 12));
              const e = elev[py * W + px];
              const clear = taken.every((t) => Math.hypot(t.x - px, t.y - py) > 8) && clearOfDocks(px, py);
              if (e > -2.8 && e < -0.9 && clear) {
                spawnBoatAt(px, py, null, attempt % 3 === 0 ? "skiff" : "bangka");
              }
            }
          }
        }
      }

      // Bilinear elevation lookup in world coords so buildings, defenses, and
      // residents smoothly follow live terraforming without snapping.
      const elevAtW = (wx, wz) => {
        const fx = Math.min(Math.max(wx + W / 2, 0), W - 1.001);
        const fz = Math.min(Math.max(wz + H / 2, 0), H - 1.001);
        const x0 = Math.floor(fx), z0 = Math.floor(fz);
        const tx = fx - x0, tz = fz - z0;
        const e00 = elev[z0 * W + x0], e10 = elev[z0 * W + x0 + 1];
        const e01 = elev[(z0 + 1) * W + x0], e11 = elev[(z0 + 1) * W + x0 + 1];
        return (e00 * (1 - tx) + e10 * tx) * (1 - tz) + (e01 * (1 - tx) + e11 * tx) * tz;
      };
      const waterAtGrid = (gx, gy) => {
        const cx = Math.max(0, Math.min(W - 1, Math.floor(gx)));
        const cy = Math.max(0, Math.min(H - 1, Math.floor(gy)));
        return water[cy * W + cx] || 0;
      };

      const disposeHouseEntryExtras = (entry) => {
        if (!entry) return;
        if (entry.ferrisRotor) {
          entry.ferrisRotor.traverse((ch) => {
            if (ch.isMesh) ch.geometry?.dispose();
          });
        }
        if (entry.lightBeam) {
          entry.lightBeam.traverse((ch) => {
            if (ch.isMesh) {
              ch.geometry?.dispose();
              if (Array.isArray(ch.material)) ch.material.forEach((m) => m?.dispose());
              else ch.material?.dispose();
            }
          });
        }
      };
      const disposeElemEntryExtras = (entry) => {
        if (entry?.beaconMesh?.material) {
          entry.beaconMesh.material.dispose();
        }
      };

      // Sync Parametric 3D Barangay Houses incrementally (keyed by id + signature)
      const liveHouses = housesRef.current;
      const seenHouseIds = new Set();
      const lightCandidates = [];
      for (let idx = 0; idx < liveHouses.length; idx++) {
        const h = liveHouses[idx];
        seenHouseIds.add(h.id);
        const sig = houseSignature(h);
        let entry = houseEntries.get(h.id);

        if (!entry || entry.sig !== sig) {
          const isRebuild = Boolean(entry);
          if (entry) {
            disposeHouseEntryExtras(entry);
            hseGroup.remove(entry.group);
          }
          const buildInfo = getRawProto("pb:" + sig, () => buildParametricBuilding(h, factoryMats, flattenProp));
          const house = new THREE.Group();
          house.userData = { pickKind: "house", pickId: h.id };

          const shell = new THREE.Mesh(buildInfo.proto.geometry, buildInfo.proto.material);
          shell.castShadow = true;
          shell.receiveShadow = true;
          shell.userData = { pickKind: "house", pickId: h.id };
          house.add(shell);

          // Flood-warning flag riding above the roof peak
          const fproto = getProto("flag", createWarningFlag);
          const flag = new THREE.Mesh(fproto.geometry, fproto.material);
          flag.name = "warningFlag";
          flag.position.y = buildInfo.roofTopY + 0.05;
          flag.visible = false;
          house.add(flag);

          // Optional floating Rescue Bangka mounted separately so it rises with floodwater
          let boatMesh = null;
          if (buildInfo.hasBoat) {
            if (!rescueBoatProto) rescueBoatProto = buildRescueBoatProto(factoryMats, flattenProp);
            boatMesh = new THREE.Mesh(rescueBoatProto.geometry, rescueBoatProto.material);
            boatMesh.position.set(buildInfo.width * 0.5 + 0.72, 0.02, 0.2);
            boatMesh.rotation.y = Math.PI * 0.42;
            boatMesh.castShadow = true;
            boatMesh.userData = { pickKind: "house", pickId: h.id };
            house.add(boatMesh);
          }

          // Animated Perya Fiesta Wheel rotor
          let ferrisRotor = null;
          if (buildInfo.hasFerrisRotor) {
            ferrisRotor = buildFerrisWheelRotor(factoryMats);
            ferrisRotor.position.set(0, buildInfo.wheelCenterY || 3.25, 0);
            ferrisRotor.traverse((ch) => {
              if (ch.isMesh) ch.userData = { ...ch.userData, pickKind: "house", pickId: h.id };
            });
            house.add(ferrisRotor);
          }

          // Rotating Cape Bojeador Lighthouse beam
          let lightBeam = null;
          if (buildInfo.hasLightBeam) {
            lightBeam = buildLighthouseBeam(factoryMats);
            lightBeam.position.set(0, buildInfo.beaconY || 4.8, 0);
            lightBeam.visible = false;
            house.add(lightBeam);
          }

          hseGroup.add(house);
          entry = { group: house, sig, spec: buildInfo, boatMesh, ferrisRotor, lightBeam, flagMesh: flag, popAge: 0 };
          houseEntries.set(h.id, entry);
          const pwx = h.x - W / 2 + 0.5;
          const pwz = h.y - H / 2 + 0.5;
          if (time > 0.4) spawnPuffBurst(pwx, elevAtW(pwx, pwz), pwz, isRebuild ? 0xf3ecdf : 0xfaf5ec);
        }

        const wx = h.x - W / 2 + 0.5;
        const wz = h.y - H / 2 + 0.5;
        const hy = elevAtW(wx, wz);
        entry.group.position.set(wx, hy, wz);
        entry.group.rotation.y = -((h.rotation || 0) * Math.PI) / 180;

        if (entry.popAge < 0.28) {
          entry.popAge += dt;
          const p = Math.min(1, entry.popAge / 0.28);
          const bounce = 1 + Math.sin(p * Math.PI) * 0.14 * (1 - p);
          const sy = 0.78 + p * 0.22 + Math.sin(p * Math.PI) * 0.12 * (1 - p);
          entry.group.scale.set(bounce, sy, bounce);
        } else if (entry.group.scale.x !== 1 || entry.group.scale.y !== 1) {
          entry.group.scale.set(1, 1, 1);
        }

        const wDepth = waterAtGrid(h.x, h.y);
        const clearance = 0.08 + (h.stilts || 0) * 0.3 + (h.addons?.includes("boat") ? 0.25 : 0);
        entry.flagMesh.visible = wDepth > clearance;

        if (entry.boatMesh) {
          const floatOffset = wDepth > 0.04 ? wDepth + swellAt(wx, wz, time) * swellAmp * 0.45 : 0.02;
          entry.boatMesh.position.y = floatOffset;
          entry.boatMesh.rotation.z = wDepth > 0.04 ? swellAt(wx + 0.8, wz, time) * swellAmp * 0.3 : 0;
        }
        if (entry.ferrisRotor) {
          const rotZ = time * (isStorm ? 0.14 : 0.42);
          entry.ferrisRotor.rotation.z = rotZ;
          for (const ch of entry.ferrisRotor.children) {
            if (ch.userData?.isGondola) ch.rotation.z = -rotZ;
          }
        }
        if (entry.lightBeam) {
          entry.lightBeam.visible = mood === "sunset" || mood === "night" || isStorm;
          entry.lightBeam.rotation.y = time * 0.65;
        }

        if (
          h.style === "hall" ||
          h.style === "school" ||
          h.style === "clinic" ||
          h.style === "evac_gym" ||
          h.style === "palengke" ||
          h.style === "lighthouse" ||
          h.style === "plaza_gazebo" ||
          h.style === "ferris_wheel"
        ) {
          lightCandidates.push([wx, hy + 3.2, wz]);
        }
      }
      for (const [id, entry] of houseEntries.entries()) {
        if (!seenHouseIds.has(id)) {
          if (time > 0.4) {
            spawnPuffBurst(entry.group.position.x, entry.group.position.y, entry.group.position.z, 0xe8dcd0);
          }
          disposeHouseEntryExtras(entry);
          hseGroup.remove(entry.group);
          houseEntries.delete(id);
        }
      }

      // Sync Movable Flood-Defense & Civic Elements incrementally
      const liveElems = elementsRef.current;
      const seenElemIds = new Set();
      for (let idx = 0; idx < liveElems.length; idx++) {
        const el = liveElems[idx];
        seenElemIds.add(el.id);
        const sig = elementSignature(el);
        let entry = elemEntries.get(el.id);

        if (!entry || entry.sig !== sig) {
          if (entry) {
            disposeElemEntryExtras(entry);
            elemGroup.remove(entry.group);
          }
          const eInfo = getRawProto("el:" + sig, () => buildPlaceableElement(el, factoryMats, flattenProp));
          const grp = new THREE.Group();
          grp.userData = { pickKind: "element", pickId: el.id };

          const shell = new THREE.Mesh(eInfo.proto.geometry, eInfo.proto.material);
          shell.castShadow = true;
          shell.receiveShadow = true;
          shell.userData = { pickKind: "element", pickId: el.id };
          grp.add(shell);

          let beaconMesh = null;
          if (eInfo.hasBeacon) {
            const bMat = new THREE.MeshBasicMaterial({ color: 0x3ba99c });
            beaconMesh = new THREE.Mesh(beaconSphereGeo, bMat);
            beaconMesh.position.set(el.kind === "pumpstation" ? -0.15 : 0, eInfo.beaconY || 3.4, 0);
            grp.add(beaconMesh);
          }

          let glowMesh = null;
          if (eInfo.hasLamp) {
            glowMesh = new THREE.Mesh(lampGroundGeo, lampGroundGlowMat);
            glowMesh.position.set(0.35, 0.08, 0);
            grp.add(glowMesh);
          }

          elemGroup.add(grp);
          entry = { group: grp, sig, spec: eInfo, beaconMesh, glowMesh, popAge: 0 };
          elemEntries.set(el.id, entry);
          if (time > 0.4) {
            const pwx = el.x - W / 2 + 0.5;
            const pwz = el.y - H / 2 + 0.5;
            spawnPuffBurst(pwx, Math.max(SEA_LEVEL, elevAtW(pwx, pwz)), pwz, 0xeef5f4);
          }
        }

        const wx = el.x - W / 2 + 0.5;
        const wz = el.y - H / 2 + 0.5;
        const allowLow =
          el.kind === "seawall" ||
          el.kind === "footbridge" ||
          el.kind === "sandbags" ||
          el.kind === "floodgate" ||
          el.kind === "rescue_dock" ||
          el.kind === "spillway" ||
          el.kind === "boardwalk_pier";
        const ey = Math.max(allowLow ? SEA_LEVEL - 0.15 : -99, elevAtW(wx, wz));
        entry.group.position.set(wx, ey, wz);
        entry.group.rotation.y = -((el.rotation || 0) * Math.PI) / 180;
        if (el.kind === "tree_cluster" || el.kind === "fiesta_arch") {
          entry.group.rotation.z =
            isStorm || currentRainVal >= 4
              ? Math.sin(time * (isStorm ? 4.4 : 2.1) + el.id) * (isStorm ? 0.075 : 0.03)
              : 0;
        } else if (entry.group.rotation.z !== 0) {
          entry.group.rotation.z = 0;
        }

        if (entry.popAge < 0.28) {
          entry.popAge += dt;
          const p = Math.min(1, entry.popAge / 0.28);
          const bounce = 1 + Math.sin(p * Math.PI) * 0.12 * (1 - p);
          const sy = 0.8 + p * 0.2 + Math.sin(p * Math.PI) * 0.1 * (1 - p);
          entry.group.scale.set(bounce, sy, bounce);
        } else if (entry.group.scale.x !== 1 || entry.group.scale.y !== 1) {
          entry.group.scale.set(1, 1, 1);
        }

        if (entry.glowMesh) {
          entry.glowMesh.visible = lampGroundGlowMat.opacity > 0.02;
        }
        if (entry.beaconMesh) {
          if (isStorm) {
            const pulse = Math.sin(time * 8 + el.id) > 0;
            entry.beaconMesh.material.color.setHex(pulse ? 0xff4c38 : 0x551812);
          } else if (el.kind === "floodgate") {
            entry.beaconMesh.material.color.setHex(el.gateOpen ? 0x5aa8a4 : 0xe06d53);
          } else {
            entry.beaconMesh.material.color.setHex(el.kind === "pumpstation" ? 0x3ba99c : 0xf4b942);
          }
        }
        if (
          el.kind === "siren" ||
          el.kind === "shed" ||
          el.kind === "fiesta_arch" ||
          el.kind === "rescue_dock" ||
          el.kind === "retention_pond" ||
          el.kind === "parol_lamp" ||
          el.kind === "boardwalk_pier"
        ) {
          lightCandidates.push([wx, ey + 3.0, wz]);
        }
      }
      for (const [id, entry] of elemEntries.entries()) {
        if (!seenElemIds.has(id)) {
          if (time > 0.4) {
            spawnPuffBurst(entry.group.position.x, entry.group.position.y, entry.group.position.z, 0xe8dcd0);
          }
          disposeElemEntryExtras(entry);
          elemGroup.remove(entry.group);
          elemEntries.delete(id);
        }
      }

      // Evict stale parametric prototypes when idle so color-wheel drags never grow GPU memory unbounded
      if (!isMouseDownRef.current && protoCache.size > 180) {
        const activeProtoKeys = new Set();
        for (const entry of houseEntries.values()) activeProtoKeys.add("pb:" + entry.sig);
        for (const entry of elemEntries.values()) activeProtoKeys.add("el:" + entry.sig);
        for (const [k, val] of protoCache.entries()) {
          if (protoCache.size <= 140) break;
          if (!k.startsWith("pb:") && !k.startsWith("el:")) continue;
          if (activeProtoKeys.has(k)) continue;
          val?.proto?.geometry?.dispose();
          protoCache.delete(k);
        }
      }

      // Festive Barangay Fiesta gold & coral sparkles over village plazas
      if (fiestaActiveRef.current && time - lastFiestaBurst > 0.45) {
        lastFiestaBurst = time;
        const pool = housesRef.current || [];
        if (pool.length) {
          const hp = pool[Math.floor(Math.random() * pool.length)];
          const fwx = hp.x - W / 2 + 0.5;
          const fwz = hp.y - H / 2 + 0.5;
          const fwy = Math.max(SEA_LEVEL + 0.5, elevAtW(fwx, fwz)) + 2.6;
          spawnPuffBurst(fwx, fwy, fwz, Math.random() > 0.45 ? 0xf6cf69 : 0xf0a899);
        }
      }

      // Gentle warm-white baking steam puffs from Pandesal Panaderya chimneys
      if (time - lastBakePuff > 2.6) {
        lastBakePuff = time;
        const bakeries = (housesRef.current || []).filter((h) => h.style === "panaderya");
        if (bakeries.length) {
          const bk = bakeries[Math.floor(time) % bakeries.length];
          const bwx = bk.x - W / 2 + 0.5;
          const bwz = bk.y - H / 2 + 0.5;
          const bwy = Math.max(SEA_LEVEL + 0.5, elevAtW(bwx, bwz)) + 1.5 * (bk.floors || 2) + 1.55;
          spawnPuffBurst(bwx + 1.1, bwy, bwz, 0xfaf5ec);
        }
      }

      // Advance pooled pastel build/demolish dust puffs
      for (let i = 0; i < puffs.length; i++) {
        const pf = puffs[i];
        if (pf.life <= 0) continue;
        pf.life -= dt;
        if (pf.life <= 0) {
          pf.mesh.visible = false;
          continue;
        }
        const tNorm = 1 - pf.life / pf.maxLife;
        pf.mesh.position.x += pf.vx * dt;
        pf.mesh.position.y += pf.vy * dt;
        pf.mesh.position.z += pf.vz * dt;
        pf.vy -= 2.2 * dt;
        pf.mesh.scale.setScalar(0.85 + tNorm * 1.15);
        pf.mat.opacity = (1 - tNorm) * 0.78;
      }

      // Defense / Flow Lens Overlay Rings & Barrier Strips (hidden during GBuffer/AO pass)
      const clearOverlayGroup = () => {
        for (const child of overlayGroup.children) {
          child.geometry?.dispose?.();
          child.material?.dispose?.();
        }
        overlayGroup.clear();
      };
      const SPEC_COLORS = { parks: 0x74a878, civic: 0x5aa8a4, coastal: 0x6ba5ce, landmarks: 0xe9b44c };
      const lensMode = overlayModeRef.current;
      if (lensMode === "defense") {
        const oSig =
          liveElems
            .map((el) => `${el.id}:${el.kind}:${el.x}:${el.y}:${el.rotation || 0}:${el.tier || 1}:${el.lengthScale || 1}:${el.gateOpen ? 1 : 0}`)
            .join("|") +
          "#" +
          liveHouses
            .filter((h) => BUILDING_CATALOG[h.style]?.boostRadius)
            .map((h) => `${h.id}:${h.style}:${Math.round(h.x)}:${Math.round(h.y)}`)
            .join("|");
        if (oSig !== lastOverlaySig) {
          lastOverlaySig = oSig;
          clearOverlayGroup();
          for (const el of liveElems) {
            const wx = el.x - W / 2 + 0.5;
            const wz = el.y - H / 2 + 0.5;
            const ey = Math.max(SEA_LEVEL + 0.14, elevAtW(wx, wz) + 0.18);
            const tier = el.tier || 1;
            const eSpec = ELEMENT_CATALOG[el.kind];
            if (el.kind === "pumpstation" || el.kind === "siren" || el.kind === "rain_garden" || el.kind === "tree_cluster" || el.kind === "retention_pond") {
              const rad =
                el.kind === "siren"
                  ? 18
                  : el.kind === "retention_pond"
                  ? 2.6
                  : el.kind === "pumpstation"
                  ? tier >= 3
                    ? 2.6
                    : 1.7
                  : 1.8;
              const col =
                el.kind === "siren"
                  ? 0xe9b44c
                  : el.kind === "pumpstation"
                  ? 0x3ba99c
                  : el.kind === "retention_pond"
                  ? 0x4ca68a
                  : 0x74a878;
              const ring = new THREE.Mesh(
                new THREE.RingGeometry(Math.max(0.4, rad - 0.24), rad, el.kind === "siren" ? 48 : 28).rotateX(-Math.PI / 2),
                new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
              );
              ring.position.set(wx, ey, wz);
              overlayGroup.add(ring);
            } else if (el.kind === "seawall" || el.kind === "floodgate" || el.kind === "spillway") {
              const span = 1 + (el.lengthScale || 1) * 2;
              const col = el.kind === "spillway" ? 0x5aa8a4 : el.kind === "floodgate" ? (el.gateOpen ? 0x6ba5ce : 0x3ba99c) : 0xe9b44c;
              const bar = new THREE.Mesh(
                new THREE.PlaneGeometry(span + 0.4, 0.75).rotateX(-Math.PI / 2),
                new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.58, side: THREE.DoubleSide, depthWrite: false })
              );
              bar.position.set(wx, ey + 0.08, wz);
              bar.rotation.y = -((el.rotation || 0) * Math.PI) / 180;
              overlayGroup.add(bar);
            }
            if (eSpec?.boostRadius && eSpec?.specCategory) {
              const bRad = eSpec.boostRadius;
              const bRing = new THREE.Mesh(
                new THREE.RingGeometry(Math.max(0.5, bRad - 0.25), bRad, 44).rotateX(-Math.PI / 2),
                new THREE.MeshBasicMaterial({
                  color: SPEC_COLORS[eSpec.specCategory] || 0xe9b44c,
                  transparent: true,
                  opacity: 0.4,
                  side: THREE.DoubleSide,
                  depthWrite: false,
                })
              );
              bRing.position.set(wx, ey + 0.03, wz);
              overlayGroup.add(bRing);
            }
          }
          for (const h of liveHouses) {
            const bSpec = BUILDING_CATALOG[h.style];
            if (!bSpec?.boostRadius || !bSpec?.specCategory) continue;
            const wx = h.x - W / 2 + 0.5;
            const wz = h.y - H / 2 + 0.5;
            const hy = Math.max(SEA_LEVEL + 0.16, elevAtW(wx, wz) + 0.2);
            const bRad = bSpec.boostRadius;
            const bRing = new THREE.Mesh(
              new THREE.RingGeometry(Math.max(0.5, bRad - 0.25), bRad, 44).rotateX(-Math.PI / 2),
              new THREE.MeshBasicMaterial({
                color: SPEC_COLORS[bSpec.specCategory] || 0xe9b44c,
                transparent: true,
                opacity: 0.46,
                side: THREE.DoubleSide,
                depthWrite: false,
              })
            );
            bRing.position.set(wx, hy, wz);
            overlayGroup.add(bRing);
          }
        }
        overlayGroup.visible = true;
      } else if (lensMode === "flow") {
        const houseRiskList = liveHouses.map((h) => {
          const wx = h.x - W / 2 + 0.5;
          const wz = h.y - H / 2 + 0.5;
          const hElev = elevAtW(wx, wz);
          const wDepth = waterAtGrid(h.x, h.y);
          const clearance = 0.08 + (h.stilts || 0) * 0.3 + (h.addons?.includes("boat") ? 0.25 : 0);
          const tier =
            wDepth > clearance || (hElev < 0.75 && (h.stilts || 0) === 0)
              ? 2
              : wDepth > 0.08 || (hElev < 1.3 && (h.stilts || 0) <= 1)
              ? 1
              : 0;
          return { h, wx, wz, hElev, tier };
        });
        const hSig =
          "flow:" +
          houseRiskList
            .map((it) => `${it.h.id}:${Math.round(it.h.x)}:${Math.round(it.h.y)}:${Math.round(it.hElev * 5)}:${it.h.widthScale || 1}:${it.tier}`)
            .join("|");
        if (hSig !== lastOverlaySig) {
          lastOverlaySig = hSig;
          clearOverlayGroup();
          for (const it of houseRiskList) {
            const col = it.tier === 2 ? 0xd9533d : it.tier === 1 ? 0xe9b44c : 0x5aa8a4;
            const rad = 2.05 * Math.max(0.85, Math.min(1.3, it.h.widthScale || 1));
            const ring = new THREE.Mesh(
              new THREE.RingGeometry(Math.max(0.5, rad - 0.26), rad, 28).rotateX(-Math.PI / 2),
              new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false })
            );
            ring.position.set(it.wx, Math.max(SEA_LEVEL + 0.14, it.hElev + 0.18), it.wz);
            overlayGroup.add(ring);
          }
        }
        overlayGroup.visible = true;
      } else {
        overlayGroup.visible = false;
        if (lastOverlaySig) lastOverlaySig = "";
      }

      // Warm night/sunset pooled PointLights follow the 2 closest glowing landmarks
      const targetPtInt = mood === "night" ? 18 : mood === "sunset" ? 8 : isStorm ? 7 : 0;
      lightCandidates.sort((a, b) => {
        const da = (a[0] - controls.target.x) ** 2 + (a[2] - controls.target.z) ** 2;
        const db = (b[0] - controls.target.x) ** 2 + (b[2] - controls.target.z) ** 2;
        return da - db;
      });
      if (lightCandidates[0]) {
        warmLightA.position.set(...lightCandidates[0]);
        warmLightA.intensity = THREE.MathUtils.lerp(warmLightA.intensity, targetPtInt, 0.06);
      } else {
        warmLightA.intensity = THREE.MathUtils.lerp(warmLightA.intensity, 0, 0.08);
      }
      if (lightCandidates[1]) {
        warmLightB.position.set(...lightCandidates[1]);
        warmLightB.intensity = THREE.MathUtils.lerp(warmLightB.intensity, targetPtInt * 0.85, 0.06);
      } else {
        warmLightB.intensity = THREE.MathUtils.lerp(warmLightB.intensity, 0, 0.08);
      }

      // Refresh connected pedestrian & road navigation grids when layout or paved/water nav state changes
      let navSig = `${liveHouses.length}:${liveElems.length}`;
      for (let hi = 0; hi < liveHouses.length; hi++) {
        const hh = liveHouses[hi];
        navSig += `|h${hh.id}@${Math.round(hh.x * 2)},${Math.round(hh.y * 2)}`;
      }
      for (let ei = 0; ei < liveElems.length; ei++) {
        const e = liveElems[ei];
        if (
          e.kind === "footbridge" ||
          e.kind === "floodgate" ||
          e.kind === "seawall" ||
          e.kind === "spillway" ||
          e.kind === "pumpstation" ||
          e.kind === "retention_pond" ||
          e.kind === "court" ||
          e.kind === "shed" ||
          e.kind === "boardwalk_pier" ||
          e.kind === "rescue_dock"
        ) {
          navSig += `|e${e.id}:${e.kind}@${Math.round(e.x * 2)},${Math.round(e.y * 2)},${e.rotation || 0},${e.lengthScale || 1},${e.variant || ""},${e.gateOpen ? 1 : 0}`;
        }
      }
      const needNavHash = !navState || !lastNavSig.startsWith(navSig + "#") || time - lastNavRefresh >= 0.25;
      if (needNavHash) {
        let navWorldHash = 0;
        for (let i = 0; i < W * H; i++) {
          const pv = paveArr ? paveArr[i] : 0;
          const dry = elev[i] > SEA_LEVEL + 0.18 ? 1 : 0;
          const roadWet = (pv === 1 || pv === 3) && water[i] >= 0.18 ? 1 : 0;
          navWorldHash = (Math.imul(navWorldHash, 31) + ((pv << 2) | (dry << 1) | roadWet)) | 0;
        }
        const combinedSig = `${navSig}#${navWorldHash}`;
        lastNavRefresh = time;
        if (!navState || combinedSig !== lastNavSig) {
          lastNavSig = combinedSig;
          navState = buildNavGrids(sim, liveHouses, liveElems, W, H, SEA_LEVEL);
        }
      }
      let astarBudget = 4;

      // Helper: readable short label for any house or element destination
      const labelForHouse = (h) => h?.name || BUILDING_CATALOG[h?.style]?.short || "Neighborhood Home";
      const labelForElem = (el) => ELEMENT_CATALOG[el?.kind]?.label || el?.kind || "Plaza";
      const elevAtGridFast = (gx, gy) => {
        const ix = Math.max(0, Math.min(W - 1, Math.floor(gx)));
        const iy = Math.max(0, Math.min(H - 1, Math.floor(gy)));
        return elev[iy * W + ix];
      };
      const isNearAnyBridge = (gx, gy) => {
        for (let bi = 0; bi < navState.bridges.length; bi++) {
          const b = navState.bridges[bi];
          if (Math.hypot(gx - b.el.x, gy - b.el.y) < b.halfReach + 2.5) return true;
        }
        return false;
      };

      // Animate Named Barangay Residents ("Kapitbahay") with A* bridge-aware routines
      const shelters = [];
      const destPool = [];
      for (const h of liveHouses) {
        const spec = BUILDING_CATALOG[h.style];
        const hw = waterAtGrid(h.x, h.y);
        if (spec?.isShelter && hw <= 0.08 + (h.stilts || 0) * 0.3) {
          shelters.push({ x: h.x, y: h.y, kind: h.style, name: labelForHouse(h) });
        }
        if (hw <= 0.04 && elevAtGridFast(h.x, h.y) > SEA_LEVEL + 0.18) {
          destPool.push({
            id: `h-${h.id}`,
            x: h.x,
            y: h.y,
            kind: h.style,
            name: labelForHouse(h),
            roleMatch:
              h.style === "palengke"
                ? "Market|Vendor|Cook"
                : h.style === "panaderya"
                ? "Baker|Coffee"
                : h.style === "clinic"
                ? "Health|Nurse"
                : h.style === "school"
                ? "Teacher"
                : h.style === "hall"
                ? "Kagawad|Tanod|Engineer"
                : h.style === "chapel"
                ? "Choir|Teacher"
                : "",
            weight: h.style === "palengke" || h.style === "panaderya" || h.style === "store" ? 2.5 : 1.5,
          });
        }
      }
      const sirens = [];
      for (const el of liveElems) {
        if (el.kind === "siren") sirens.push(el);
        else if (el.kind === "rescue_dock") {
          shelters.push({ x: el.x, y: el.y, kind: "rescue_dock", name: "Rescue Bangka Pier" });
          destPool.push({ id: `e-${el.id}`, x: el.x, y: el.y, kind: "rescue_dock", name: "Rescue Pier", roleMatch: "Fisher|Carpenter", weight: 2 });
        } else if (
          (el.kind === "shed" ||
            el.kind === "court" ||
            el.kind === "fiesta_arch" ||
            el.kind === "retention_pond" ||
            el.kind === "boardwalk_pier" ||
            el.kind === "jeepney_stop") &&
          waterAtGrid(el.x, el.y) <= 0.04
        ) {
          destPool.push({
            id: `e-${el.id}`,
            x: el.x,
            y: el.y,
            kind: el.kind,
            name: labelForElem(el),
            roleMatch:
              el.kind === "court"
                ? "Basketball"
                : el.kind === "jeepney_stop" || el.kind === "shed"
                ? "Driver|Commut"
                : el.kind === "retention_pond"
                ? "Mangrove|Florist|Engineer"
                : "",
            weight: el.kind === "jeepney_stop" || el.kind === "court" || el.kind === "boardwalk_pier" ? 3 : 2,
          });
        }
      }

      const sel = selectedRef.current;
      let evacCount = 0;
      let shelteredCount = 0;
      let selectedResObj = null;

      const pickResidentGoal = (r, idx) => {
        const myCell = findNearestCell(navState.pedCost, navState.pedComp, 0, W, H, r.x, r.y, 6);
        const myComp = myCell ? navState.pedComp[myCell.idx] : 0;
        const reachable = destPool.filter((d) => {
          if (Math.hypot(d.x - r.x, d.y - r.y) < 3.0) return false;
          if (!myComp) return true;
          const dc = findNearestCell(navState.pedCost, navState.pedComp, myComp, W, H, d.x, d.y, 5);
          return Boolean(dc);
        });
        if (!reachable.length) return null;

        const leg = r.legIdx % 3;
        r.legIdx = (r.legIdx + 1) % 3;
        const home = r.homeId ? liveHouses.find((h) => h.id === r.homeId) : null;
        if (leg === 2 && home && Math.hypot(home.x - r.x, home.y - r.y) >= 4.0) {
          return { x: home.x, y: home.y, kind: "home", name: labelForHouse(home), activity: "Heading Home" };
        }
        if (leg === 0 && r.profile?.role) {
          const roleMatches = reachable.filter((d) => d.roleMatch && new RegExp(d.roleMatch, "i").test(r.profile.role));
          if (roleMatches.length) {
            const pick = roleMatches[(idx + Math.floor(time * 0.25)) % roleMatches.length];
            return { ...pick, activity: "Going to Work" };
          }
        }
        // Favor destinations on the opposite side of any bridge so residents visibly cross canals & rivers!
        const crossBridgeCands = navState.bridges.length
          ? reachable.filter((d) => {
              const dist = Math.hypot(d.x - r.x, d.y - r.y);
              if (dist < 11) return false;
              const midX = (d.x + r.x) * 0.5;
              const midY = (d.y + r.y) * 0.5;
              return elevAtGridFast(midX, midY) <= SEA_LEVEL + 0.05;
            })
          : [];
        if (crossBridgeCands.length && (idx + Math.floor(time * 0.3 + r.legIdx)) % 2 === 0) {
          const pick = crossBridgeCands[(idx * 3 + Math.floor(time * 0.4)) % crossBridgeCands.length];
          return { ...pick, activity: "Visiting" };
        }
        const farCands = reachable.filter((d) => Math.hypot(d.x - r.x, d.y - r.y) >= 10);
        const pool = farCands.length ? farCands : reachable;
        const pick = pool[(idx * 7 + Math.floor(time * 0.55) + r.legIdx * 3) % pool.length];
        const act =
          pick.kind === "palengke" || pick.kind === "store"
            ? "Shopping"
            : pick.kind === "panaderya"
            ? "Bakery Run"
            : pick.kind === "court"
            ? "Playing Ball"
            : pick.kind === "jeepney_stop" || pick.kind === "shed"
            ? "Catching a Ride"
            : pick.kind === "boardwalk_pier" || pick.kind === "plaza_gazebo"
            ? "Strolling"
            : "Visiting";
        return { ...pick, activity: act };
      };

      for (let i = 0; i < residents.length; i++) {
        const r = residents[i];
        const groundCheck = sampleBridgeDeck(r.x, r.y, elevAtGridFast(r.x, r.y), navState.bridges, elevAtGridFast, SEA_LEVEL);
        if (!groundCheck.onBridge && elevAtGridFast(r.x, r.y) <= SEA_LEVEL + 0.05 && liveHouses.length) {
          const fallbackH = liveHouses.find((h) => elevAtGridFast(h.x, h.y) > SEA_LEVEL + 0.2) || liveHouses[0];
          r.x = fallbackH.x;
          r.y = fallbackH.y;
          r.path = null;
          r.pathIdx = 0;
        }
        const localW = groundCheck.onBridge ? 0 : waterAtGrid(r.x, r.y);
        const nearSiren = sirens.some((s) => Math.hypot(s.x - r.x, s.y - r.y) <= 18);
        const wantEvac = isStorm || currentRainVal >= 6 || localW > 0.03 || (nearSiren && (currentRainVal >= 3 || localW > 0.01));

        let nearLandmark = null;
        for (const ho of destPool) {
          if (
            Math.hypot(ho.x - r.x, ho.y - r.y) <= 4.5 &&
            [
              "fiesta_arch",
              "court",
              "store",
              "panaderya",
              "shed",
              "jeepney_stop",
              "palengke",
              "retention_pond",
              "plaza_gazebo",
              "ferris_wheel",
              "lighthouse",
              "boardwalk_pier",
            ].includes(ho.kind)
          ) {
            nearLandmark = ho.kind;
            break;
          }
        }
        r.nearLandmark = nearLandmark;
        r.umb.visible = hasRain;

        if (wantEvac) {
          const wasEvac = r.evacuating;
          r.evacuating = true;
          evacCount++;
          let best = null;
          let bestDist = Infinity;
          for (const sh of shelters) {
            const d = Math.hypot(sh.x - r.x, sh.y - r.y);
            if (d < bestDist) { bestDist = d; best = sh; }
          }
          if (best) {
            r.sheltered = bestDist < 2.6;
            if (r.sheltered) shelteredCount++;
            r.activity = r.sheltered ? "Sheltered" : "Evacuating";
            r.destName = best.name;
            if (!r.sheltered && astarBudget > 0 && (!wasEvac || !r.path || r.pathIdx >= r.path.length)) {
              astarBudget--;
              const resPath = findGridPath(navState.pedCost, navState.bridgeMask, W, H, r.x, r.y, best.x, best.y, {
                allowDiag: true,
                snapRadius: 5,
                maxExpansions: 2800,
              });
              r.path = resPath?.path || null;
              r.pathIdx = resPath?.path?.length > 1 ? 1 : 0;
              r.tx = best.x;
              r.ty = best.y;
            }
          } else {
            r.sheltered = false;
            r.activity = "Seeking High Ground";
            r.destName = "High Ground";
          }
        } else {
          if (r.evacuating) {
            r.evacuating = false;
            r.sheltered = false;
            r.path = null;
            r.pathIdx = 0;
            r.wait = 0.2;
          }
          const hasPath = r.path && r.pathIdx < r.path.length;
          if (!hasPath) {
            if (r.wait > 0) {
              r.wait -= dt;
              if (r.wait <= 0 && !r.destName) r.activity = "At Home";
            } else if (astarBudget > 0 && destPool.length) {
              const goal = pickResidentGoal(r, i);
              if (goal) {
                astarBudget--;
                const resPath = findGridPath(navState.pedCost, navState.bridgeMask, W, H, r.x, r.y, goal.x, goal.y, {
                  allowDiag: true,
                  snapRadius: 5,
                  maxExpansions: 2600,
                });
                if (resPath && resPath.path.length > 1) {
                  r.path = resPath.path;
                  r.pathIdx = 1;
                  r.tx = goal.x;
                  r.ty = goal.y;
                  r.destName = goal.name;
                  r.destKind = goal.kind;
                  r.activity = goal.activity;
                  r.tripCrossesBridge = resPath.crossesBridge;
                } else {
                  r.wait = 1.2 + (i % 4) * 0.4;
                }
              } else {
                r.wait = 1.5;
              }
            }
          }
        }

        // Advance along A* waypoints (or gentle direct evac fallback if isolated)
        let moving = false;
        const speed = r.evacuating ? 4.4 : 2.15;
        if (!r.sheltered && r.path && r.pathIdx < r.path.length) {
          const wp = r.path[r.pathIdx];
          let targetX = wp.x;
          let targetY = wp.y;
          // Apply tiny personal lane offset on streets, tapering to 0 on bridges
          if (!wp.onBridge && !isNearAnyBridge(wp.x, wp.y)) {
            const pdx = wp.x - r.x;
            const pdy = wp.y - r.y;
            const plen = Math.hypot(pdx, pdy);
            if (plen > 0.2) {
              targetX += (-pdy / plen) * r.laneOffset;
              targetY += (pdx / plen) * r.laneOffset;
            }
          }
          const dx = targetX - r.x;
          const dy = targetY - r.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 0.48) {
            r.pathIdx++;
            if (r.pathIdx >= r.path.length) {
              r.wait = 2.0 + (i % 5) * 0.65;
              r.inBridgeTrip = false;
              r.activity = r.destKind === "home" ? "At Home" : r.destKind ? `At ${r.destName}` : "Resting";
            }
          } else {
            moving = true;
            const stepLen = Math.min(dist, speed * dt);
            r.x += (dx / dist) * stepLen;
            r.y += (dy / dist) * stepLen;
            r.mesh.rotation.y = Math.atan2(dx, dy);
          }
        } else if (r.evacuating && !r.sheltered) {
          const dx = r.tx - r.x;
          const dy = r.ty - r.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.35) {
            moving = true;
            const stepLen = Math.min(dist, speed * dt);
            r.x += (dx / dist) * stepLen;
            r.y += (dy / dist) * stepLen;
            r.mesh.rotation.y = Math.atan2(dx, dy);
          }
        }

        const wx = r.x - W / 2 + 0.5;
        const wz = r.y - H / 2 + 0.5;
        const deck = sampleBridgeDeck(r.x, r.y, elevAtW(wx, wz), navState.bridges, elevAtGridFast, SEA_LEVEL);
        if (deck.onBridge && !r.onBridge) {
          r.crossedBridges++;
        }
        r.onBridge = deck.onBridge;
        const ry = deck.y;
        const bob = moving ? Math.abs(Math.sin(time * (r.evacuating ? 11 : 6.5) + r.phase)) * 0.12 : 0;
        r.mesh.position.set(wx, ry + bob, wz);
        r.mesh.visible = !r.sheltered || !wantEvac;

        if (r.dot) {
          if (r.evacuating && !r.sheltered) {
            r.dot.visible = true;
            r.dot.material.color.setHex(0xe06d53);
            r.dot.position.y = 1.12 + Math.sin(time * 8 + r.phase) * 0.08;
          } else if (fiestaActiveRef.current || nearLandmark === "fiesta_arch" || nearLandmark === "court") {
            r.dot.visible = true;
            r.dot.material.color.setHex(0xe9b44c);
            r.dot.position.y = 1.06 + Math.sin(time * 4 + r.phase) * 0.06;
          } else {
            r.dot.visible = false;
          }
        }

        if (sel?.kind === "resident" && sel.id === r.id) {
          selectedResObj = { r, wx, ry, wz, localW: deck.onBridge ? 0 : localW };
        }
      }

      if (time - lastResidentReport > 0.6 && onResidentStatsRef.current) {
        lastResidentReport = time;
        onResidentStatsRef.current({ evacuating: evacCount, sheltered: shelteredCount, total: residents.length });
      }
      if (selectedResObj && time - lastResidentInspect > 0.35 && onResidentInspectRef.current) {
        lastResidentInspect = time;
        onResidentInspectRef.current({
          id: selectedResObj.r.id,
          waterDepth: selectedResObj.localW,
          evacuating: selectedResObj.r.evacuating,
          sheltered: selectedResObj.r.sheltered,
          nearLandmark: selectedResObj.r.nearLandmark,
          destinationName: selectedResObj.r.destName,
          activity: selectedResObj.r.activity,
          onBridge: selectedResObj.r.onBridge,
          x: selectedResObj.r.x,
          y: selectedResObj.r.y,
        });
      }

      // Follow Camera tracking selected resident
      const followId = followResidentIdRef.current;
      if (followId) {
        const fRes = residents.find((res) => res.id === followId);
        if (fRes) {
          const offset = camera.position.clone().sub(controls.target);
          const fwx = fRes.x - W / 2 + 0.5;
          const fwz = fRes.y - H / 2 + 0.5;
          const fwy = Math.max(SEA_LEVEL + 0.2, elevAtW(fwx, fwz) + 0.4);
          controls.target.lerp(new THREE.Vector3(fwx, fwy, fwz), 0.12);
          camera.position.copy(controls.target).add(offset);
        }
      }

      // Highlight selected resident with golden ring
      if (selectedResObj && selectedResObj.r.mesh.visible) {
        residentRing.visible = true;
        residentRing.position.set(selectedResObj.wx, selectedResObj.ry + 0.08, selectedResObj.wz);
        const sPulse = 1 + Math.sin(time * 5) * 0.08;
        residentRing.scale.set(sPulse, 1, sPulse);
      } else {
        residentRing.visible = false;
      }

      // Update Selection Gizmo (oriented gold footprint frame + heading arrow + Flood Clearance Plane!)
      if (sel && sel.kind !== "resident") {
        const entry = sel.kind === "house" ? houseEntries.get(sel.id) : elemEntries.get(sel.id);
        const item = sel.kind === "house"
          ? liveHouses.find((h) => h.id === sel.id)
          : liveElems.find((e) => e.id === sel.id);
        if (entry && item) {
          selectionGroup.visible = true;
          const wx = item.x - W / 2 + 0.5;
          const wz = item.y - H / 2 + 0.5;
          const gy = elevAtW(wx, wz);
          const sfp = getItemFootprint(sel.kind, item);
          const selKey = `${sfp.width.toFixed(2)},${sfp.depth.toFixed(2)},${sfp.shape}`;
          if (selKey !== lastSelFrameKey) {
            lastSelFrameKey = selKey;
            const hw = sfp.width * 0.5;
            const hd = sfp.depth * 0.5;
            const slPos = [];
            const addLocalRect = (pad, y) => {
              const rx = hw + pad;
              const rz = hd + pad;
              slPos.push(
                -rx, y, -rz, rx, y, -rz,
                rx, y, -rz, rx, y, rz,
                rx, y, rz, -rx, y, rz,
                -rx, y, rz, -rx, y, -rz
              );
            };
            addLocalRect(0.06, 0.14);
            addLocalRect(0.2, 0.14);
            const arm = Math.min(0.6, sfp.width * 0.22, sfp.depth * 0.22);
            const bx = hw + 0.26;
            const bz = hd + 0.26;
            for (const sx of [-1, 1]) {
              for (const sz of [-1, 1]) {
                slPos.push(
                  sx * bx, 0.18, sz * bz, sx * (bx - arm), 0.18, sz * bz,
                  sx * bx, 0.18, sz * bz, sx * bx, 0.18, sz * (bz - arm)
                );
              }
            }
            if (sfp.shape === "circle") {
              const segs = 28;
              for (let i = 0; i < segs; i++) {
                const a0 = (i / segs) * Math.PI * 2;
                const a1 = ((i + 1) / segs) * Math.PI * 2;
                slPos.push(
                  Math.cos(a0) * hw, 0.15, Math.sin(a0) * hd,
                  Math.cos(a1) * hw, 0.15, Math.sin(a1) * hd
                );
              }
            }
            const nextSelGeo = new THREE.BufferGeometry();
            nextSelGeo.setAttribute("position", new THREE.Float32BufferAttribute(slPos, 3));
            selFrameLines.geometry.dispose();
            selFrameLines.geometry = nextSelGeo;

            const nextClearGeo =
              sfp.shape === "circle"
                ? new THREE.CircleGeometry(hw, 28).rotateX(-Math.PI / 2)
                : new THREE.PlaneGeometry(sfp.width, sfp.depth).rotateX(-Math.PI / 2);
            clearanceDisc.geometry.dispose();
            clearanceDisc.geometry = nextClearGeo;
          }
          selectionGroup.position.set(wx, gy + 0.1, wz);
          selectionGroup.rotation.y = -((item.rotation || 0) * Math.PI) / 180;
          selChevron.position.set(0, 0.14, sfp.depth * 0.5 + 0.55);
          if (sel.kind === "house") {
            const cY = entry.spec.floorClearanceY || 0.08;
            clearanceDisc.visible = true;
            clearanceDisc.position.y = cY;
            const curW = waterAtGrid(item.x, item.y);
            clearanceMat.color.setHex(curW > cY ? 0xd9442b : curW > 0.08 ? 0xf4b942 : 0x3ba99c);
          } else {
            clearanceDisc.visible = false;
          }
        } else {
          selectionGroup.visible = false;
        }
      } else {
        selectionGroup.visible = false;
      }

      // ── Living Atmosphere: Clouds, Birds, Fireflies & Cruising Tricycles ─────
      if (ENABLE_OUTER_WORLD && clouds.length) {
        const cloudWind = isStorm ? 3.8 : 0.9;
        if (isStorm) _tgtCloud.setHex(0x6d7782);
        else if (mood === "sunset") _tgtCloud.setHex(0xffd0b0);
        else if (mood === "night") _tgtCloud.setHex(0x4b5772);
        else _tgtCloud.setHex(0xfaf5ec);
        cloudMat.color.lerp(_tgtCloud, 0.04);
        cloudMat.opacity = THREE.MathUtils.lerp(cloudMat.opacity, mood === "night" ? 0.36 : isStorm ? 0.86 : 0.72, 0.04);
        for (let c = 0; c < clouds.length; c++) {
          const cl = clouds[c];
          cl.group.position.x += cl.speed * cloudWind * dt;
          if (cl.group.position.x > 160) cl.group.position.x = -160;
        }
      }

      birdGroup.visible = !isStorm && mood !== "night";
      if (birdGroup.visible) {
        for (let b = 0; b < birds.length; b++) {
          const bd = birds[b];
          bd.ang += bd.spd * dt;
          const nx = bd.cx + Math.cos(bd.ang) * bd.rad;
          const nz = bd.cz + Math.sin(bd.ang) * bd.rad * 0.72;
          const tx = -Math.sin(bd.ang);
          const tz = Math.cos(bd.ang) * 0.72;
          bd.group.position.set(nx, bd.y + Math.sin(time * 1.4 + bd.phase) * 0.9, nz);
          bd.group.rotation.y = Math.atan2(tx, tz);
          const flap = Math.sin(time * 9.5 + bd.phase) * 0.52;
          bd.leftWing.rotation.y = flap;
          bd.rightWing.rotation.y = -flap;
        }
      }

      const targetFfOp = !isStorm && mood === "night" ? 0.85 : !isStorm && mood === "sunset" ? 0.45 : 0;
      fireflyMat.opacity = THREE.MathUtils.lerp(fireflyMat.opacity, targetFfOp, 0.05);
      const showFf = fireflyMat.opacity > 0.04;
      fireflyGroup.visible = showFf;
      if (showFf) {
        for (let f = 0; f < fireflies.length; f++) {
          const ff = fireflies[f];
          const gx = ff.bx + Math.sin(time * 0.7 + ff.phase) * 2.2;
          const gz = ff.bz + Math.cos(time * 0.55 + ff.phase) * 2.2;
          const wx = gx - W / 2 + 0.5;
          const wz = gz - H / 2 + 0.5;
          const fe = elevAtW(wx, wz);
          ff.mesh.visible = fe > SEA_LEVEL + 0.15;
          if (ff.mesh.visible) {
            ff.mesh.position.set(wx, fe + ff.lift + Math.sin(time * 2.4 + ff.phase) * 0.25, wz);
          }
        }
      }

      // Purposeful Jeepney & Tricycle routes along connected roads & arched bridges
      const roadsReady = navState && navState.roadCells.length >= 6;
      const vehicleStops = [];
      if (roadsReady) {
        const stopKinds = new Set([
          "jeepney_stop",
          "palengke",
          "panaderya",
          "hall",
          "school",
          "clinic",
          "chapel",
          "store",
          "evac_gym",
          "plaza_gazebo",
          "ferris_wheel",
        ]);
        for (const h of liveHouses) {
          if (!stopKinds.has(h.style)) continue;
          const cell = findNearestCell(navState.roadCost, navState.roadComp, navState.mainRoadCompId, W, H, h.x, h.y, 7);
          if (cell) vehicleStops.push({ x: cell.x, y: cell.y, name: labelForHouse(h), kind: h.style });
        }
        for (const el of liveElems) {
          if (el.kind === "jeepney_stop" || el.kind === "shed" || el.kind === "court") {
            const cell = findNearestCell(navState.roadCost, navState.roadComp, navState.mainRoadCompId, W, H, el.x, el.y, 7);
            if (cell) vehicleStops.push({ x: cell.x, y: cell.y, name: labelForElem(el), kind: el.kind });
          } else if (el.kind === "footbridge") {
            const bm = getBridgeMetrics(el);
            for (const end of [bm.endA, bm.endB]) {
              const cell = findNearestCell(navState.roadCost, navState.roadComp, navState.mainRoadCompId, W, H, end.x, end.y, 5);
              if (cell) vehicleStops.push({ x: cell.x, y: cell.y, name: "Bridge Approach", kind: "bridge_end" });
            }
          }
        }
      }

      const pickVehicleRoute = (vh, vIdx) => {
        if (!vehicleStops.length) return null;
        // Prefer far stops, especially across water/bridges, so bridges get active traffic!
        const far = vehicleStops.filter((st) => Math.hypot(st.x - vh.x, st.y - vh.y) >= 14);
        const cands = far.length ? far : vehicleStops.filter((st) => Math.hypot(st.x - vh.x, st.y - vh.y) >= 5);
        if (!cands.length) return null;
        const crossCands = navState.bridges.length
          ? cands.filter((st) => elevAtGridFast((st.x + vh.x) * 0.5, (st.y + vh.y) * 0.5) <= SEA_LEVEL + 0.08)
          : [];
        const bridgePool = crossCands.length && (vIdx + vh.crossedBridges + Math.floor(time * 0.25)) % 3 !== 0 ? crossCands : cands;
        const startIdx = (vIdx * 3 + vh.crossedBridges + Math.floor(Math.random() * bridgePool.length)) % bridgePool.length;
        for (let attempt = 0; attempt < Math.min(4, bridgePool.length); attempt++) {
          const st = bridgePool[(startIdx + attempt) % bridgePool.length];
          const route = findGridPath(navState.roadCost, navState.bridgeMask, W, H, vh.x, vh.y, st.x, st.y, {
            allowDiag: false,
            snapRadius: 4,
            maxExpansions: 2800,
            simplify: false,
          });
          if (route && route.path.length > 1) {
            return { ...route, stop: st };
          }
        }
        return null;
      };

      const angleLerp = (a, b, t) => {
        let diff = b - a;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        return a + diff * t;
      };

      for (let v = 0; v < vehicles.length; v++) {
        const vh = vehicles[v];
        if (!roadsReady) {
          vh.mesh.visible = false;
          continue;
        }
        vh.mesh.visible = true;
        vh.mesh.rotation.order = "YXZ";
        const curCellIdx = Math.max(0, Math.min(H - 1, Math.round(vh.y))) * W + Math.max(0, Math.min(W - 1, Math.round(vh.x)));
        const offRoad = !vh.init || (!vh.onBridge && navState.roadCost[curCellIdx] === 0);
        if (offRoad) {
          const spawnPool = navState.roadCells;
          const spawn = spawnPool[(v * Math.max(1, Math.floor(spawnPool.length / vehicles.length))) % spawnPool.length];
          vh.x = spawn.x;
          vh.y = spawn.y;
          vh.path = null;
          vh.pathIdx = 0;
          vh.originName = "Main Plaza";
          vh.destName = "";
          vh.init = true;
        }

        const hasPath = vh.path && vh.pathIdx < vh.path.length;
        if (!hasPath) {
          if (vh.stopWait > 0) {
            vh.stopWait -= dt;
          } else if (astarBudget > 0) {
            astarBudget--;
            const next = pickVehicleRoute(vh, v);
            if (next) {
              vh.originName = vh.destName || vh.originName || "Main Plaza";
              vh.destName = next.stop.name;
              vh.path = next.path;
              vh.pathIdx = 1;
              vh.tripCrossesBridge = next.crossesBridge;
              vh.routeLabel = `${vh.originName} → ${vh.destName}`;
            } else {
              vh.stopWait = 0.8;
            }
          }
        }

        let travelSlope = 0;
        let moving = false;
        let speedScale = 1.0;
        // Smooth queueing slowdown if another vehicle is right ahead in the same heading
        const fwxDir = Math.sin(vh.curYaw);
        const fwzDir = Math.cos(vh.curYaw);
        for (let ov = 0; ov < vehicles.length; ov++) {
          if (ov === v || !vehicles[ov].mesh.visible) continue;
          const other = vehicles[ov];
          const odx = other.x - vh.x;
          const ody = other.y - vh.y;
          const od = Math.hypot(odx, ody);
          if (od < 2.6 && (odx * fwxDir + ody * fwzDir) / Math.max(0.01, od) > 0.55) {
            speedScale = od < 1.5 ? 0.05 : 0.35;
            break;
          }
        }

        if (vh.path && vh.pathIdx < vh.path.length) {
          const wp = vh.path[vh.pathIdx];
          const onBrWp = wp.onBridge || isNearAnyBridge(wp.x, wp.y);
          let targetX = wp.x;
          let targetY = wp.y;
          const baseDx = wp.x - vh.x;
          const baseDy = wp.y - vh.y;
          const baseLen = Math.hypot(baseDx, baseDy);
          // Subtle right-hand lane offset on roads, tapering to 0 on bridges
          if (!onBrWp && baseLen > 0.25) {
            targetX += (-baseDy / baseLen) * 0.32;
            targetY += (baseDx / baseLen) * 0.32;
          }
          const dx = targetX - vh.x;
          const dy = targetY - vh.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 0.35) {
            vh.pathIdx++;
            if (vh.pathIdx >= vh.path.length) {
              vh.stopWait = 1.3 + (v % 3) * 0.5;
              vh.tripCrossesBridge = false;
            }
          } else {
            moving = true;
            const spd = (isStorm ? vh.stormSpeed : vh.speed) * speedScale;
            const stepLen = Math.min(dist, spd * dt);
            vh.x += (dx / dist) * stepLen;
            vh.y += (dy / dist) * stepLen;
            const targetYaw = Math.atan2(dx, dy);
            vh.curYaw = angleLerp(vh.curYaw, targetYaw, Math.min(1, dt * 8.5));
          }
        }

        const wx = vh.x - W / 2 + 0.5;
        const wz = vh.y - H / 2 + 0.5;
        const deck = sampleBridgeDeck(vh.x, vh.y, elevAtW(wx, wz), navState.bridges, elevAtGridFast, SEA_LEVEL);
        if (deck.onBridge && !vh.onBridge) {
          vh.crossedBridges++;
        }
        vh.onBridge = deck.onBridge;
        if (deck.onBridge) {
          const travelSign = Math.sin(vh.curYaw) * deck.ux + Math.cos(vh.curYaw) * deck.uy >= 0 ? 1 : -1;
          travelSlope = deck.slope * travelSign;
        }
        const targetPitch = moving || deck.onBridge ? -Math.atan(Math.max(-0.55, Math.min(0.55, travelSlope))) : 0;
        vh.curPitch = THREE.MathUtils.lerp(vh.curPitch, targetPitch, Math.min(1, dt * 8.0));

        vh.mesh.position.set(wx, deck.onBridge ? deck.y : Math.max(SEA_LEVEL + 0.08, deck.y), wz);
        vh.mesh.rotation.y = vh.curYaw;
        vh.mesh.rotation.x = vh.curPitch;
      }

      // Lightweight read-only navigation telemetry for inspection & verification
      if (typeof window !== "undefined" && time - lastNavDebugReport > 0.45) {
        lastNavDebugReport = time;
        let vehBridgeCrossings = 0;
        let vehOnPath = 0;
        for (const vh of vehicles) {
          vehBridgeCrossings += vh.crossedBridges;
          if (vh.path && vh.pathIdx < vh.path.length) vehOnPath++;
        }
        let resBridgeCrossings = 0;
        let resOnPath = 0;
        for (const rr of residents) {
          resBridgeCrossings += rr.crossedBridges;
          if (rr.path && rr.pathIdx < rr.path.length) resOnPath++;
        }
        window.__habagatNavDebug = {
          preset: presetType,
          bridgesCount: navState?.bridges?.length || 0,
          roadCells: navState?.roadCells?.length || 0,
          vehicleCount: vehicles.length,
          vehiclesOnPath: vehOnPath,
          vehicleBridgeCrossings: vehBridgeCrossings,
          residentCount: residents.length,
          residentsOnPath: resOnPath,
          residentBridgeCrossings: resBridgeCrossings,
          sampleVehicles: vehicles.slice(0, 3).map((vh) => ({
            label: vh.label,
            route: vh.routeLabel,
            onBridge: vh.onBridge,
            crossedBridges: vh.crossedBridges,
            x: +vh.x.toFixed(1),
            y: +vh.y.toFixed(1),
          })),
          sampleResidents: residents.slice(0, 5).map((rr) => ({
            name: rr.profile?.name,
            activity: rr.activity,
            dest: rr.destName,
            onBridge: rr.onBridge,
            crossedBridges: rr.crossedBridges,
          })),
        };
      }

      // Patrol Rescue Bangkas — float onto flooded streets or around Rescue Piers
      if (time - lastRescueRefresh > 1.5) {
        lastRescueRefresh = time;
        cachedFloodNav = [];
        cachedDockNav = [];
        const dockEls = elementsRef.current.filter((el) => el.kind === "rescue_dock");
        for (let ry = 2; ry < H - 2; ry += 2) {
          for (let rx = 2; rx < W - 2; rx += 2) {
            const i = ry * W + rx;
            if (elev[i] > SEA_LEVEL && water[i] > 0.22) {
              cachedFloodNav.push({ x: rx, y: ry });
            } else if (dockEls.length && elev[i] <= SEA_LEVEL) {
              if (dockEls.some((d) => Math.hypot(d.x - rx, d.y - ry) <= 14)) {
                cachedDockNav.push({ x: rx, y: ry });
              }
            }
          }
        }
      }
      const hasRescueDock = elementsRef.current.some((el) => el.kind === "rescue_dock");
      const activeNavPool = cachedFloodNav.length >= 6 ? cachedFloodNav : hasRescueDock ? cachedDockNav : [];
      const showRescueFleet = hasRescueDock || (hasRain && cachedFloodNav.length >= 6);
      rescueFleetGroup.visible = showRescueFleet && activeNavPool.length > 0;
      if (rescueFleetGroup.visible) {
        if (!rescueFleetReady) {
          rescueFleetReady = true;
          const proto = rescueBoatProto || (rescueBoatProto = buildRescueBoatProto(factoryMats, flattenProp));
          for (let rb = 0; rb < 3; rb++) {
            const grp = new THREE.Group();
            const hull = new THREE.Mesh(proto.geometry, proto.material);
            hull.castShadow = true;
            grp.add(hull);
            const bowLamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), lampGlowMat);
            bowLamp.position.set(0.75, 0.32, 0);
            grp.add(bowLamp);
            grp.visible = false;
            rescueFleetGroup.add(grp);
            rescueBoats.push({ mesh: grp, x: 0, y: 0, tx: 0, ty: 0, init: false });
          }
        }
        const boatSpd = isStorm ? 2.4 : 1.75;
        for (let b = 0; b < rescueBoats.length; b++) {
          const rb = rescueBoats[b];
          const useBoat = activeNavPool.length >= 2 || b === 0;
          rb.mesh.visible = useBoat;
          if (!useBoat) continue;
          if (!rb.init) {
            const pick = activeNavPool[(b * Math.floor(activeNavPool.length / 3)) % activeNavPool.length];
            rb.x = pick.x; rb.y = pick.y; rb.tx = pick.x; rb.ty = pick.y; rb.init = true;
          }
          const dx = rb.tx - rb.x;
          const dy = rb.ty - rb.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 0.8) {
            const nextPick = activeNavPool[Math.floor(Math.random() * activeNavPool.length)];
            rb.tx = nextPick.x;
            rb.ty = nextPick.y;
          } else {
            const step = Math.min(dist, boatSpd * dt);
            rb.x += (dx / dist) * step;
            rb.y += (dy / dist) * step;
            rb.mesh.rotation.y = Math.atan2(-dy, dx);
          }
          const bwx = rb.x - W / 2 + 0.5;
          const bwz = rb.y - H / 2 + 0.5;
          const surfY = Math.max(SEA_LEVEL, elevAtW(bwx, bwz) + waterAtGrid(rb.x, rb.y));
          rb.mesh.position.set(bwx, surfY + 0.04 + swellAt(bwx, bwz, time) * swellAmp * 0.45, bwz);
          rb.mesh.rotation.z = Math.sin(time * 2.2 + b) * (isStorm ? 0.1 : 0.04);
        }
      }

      // Hydro Flow & Runoff Direction Chevrons (visible only in `flow` Data Lens)
      const isFlowLens = overlayModeRef.current === "flow";
      flowGroup.visible = isFlowLens;
      if (isFlowLens) {
        if (time - lastFlowRefresh > 0.35) {
          lastFlowRefresh = time;
          const cands = [];
          for (let fy = 2; fy < H - 2; fy += 4) {
            for (let fx = 2; fx < W - 2; fx += 4) {
              const i = fy * W + fx;
              const fe = elev[i];
              if (fe <= SEA_LEVEL) continue;
              const fw = water[i];
              const hL = elev[i - 1] + water[i - 1];
              const hR = elev[i + 1] + water[i + 1];
              const hU = elev[i - W] + water[i - W];
              const hD = elev[i + W] + water[i + W];
              const vx = hL - hR;
              const vz = hU - hD;
              const mag = Math.hypot(vx, vz);
              if (fw > 0.02 && mag > 0.004) {
                cands.push({
                  wx: fx - W / 2 + 0.5,
                  wz: fy - H / 2 + 0.5,
                  dirX: vx / mag,
                  dirZ: vz / mag,
                  angle: Math.atan2(vx, vz),
                  baseY: fe + fw + 0.24,
                  colorHex: fw > 0.35 ? 0xd9533d : fw > 0.12 ? 0xe9b44c : 0x2d7a73,
                  score: 100 + fw * 80 + mag * 15,
                });
              } else if (fe < 1.85 && mag > 0.08) {
                cands.push({
                  wx: fx - W / 2 + 0.5,
                  wz: fy - H / 2 + 0.5,
                  dirX: vx / mag,
                  dirZ: vz / mag,
                  angle: Math.atan2(vx, vz),
                  baseY: fe + 0.22,
                  colorHex: 0x3ba99c,
                  score: mag * 18,
                });
              }
            }
          }
          cands.sort((a, b) => b.score - a.score);
          activeFlowCount = Math.min(flowChevrons.length, cands.length);
          for (let c = 0; c < flowChevrons.length; c++) {
            const fc = flowChevrons[c];
            if (c < activeFlowCount) {
              fc.data = cands[c];
              fc.mat.color.setHex(cands[c].colorHex);
              fc.mesh.rotation.y = cands[c].angle;
              fc.mesh.visible = true;
            } else {
              fc.data = null;
              fc.mesh.visible = false;
            }
          }
        }
        for (let c = 0; c < activeFlowCount; c++) {
          const fc = flowChevrons[c];
          if (!fc.data) continue;
          const cyc = (time * 0.95 + c * 0.17) % 1;
          const slide = (cyc - 0.5) * 0.55;
          fc.mesh.position.set(
            fc.data.wx + fc.data.dirX * slide,
            fc.data.baseY,
            fc.data.wz + fc.data.dirZ * slide
          );
          fc.mat.opacity = Math.sin(cyc * Math.PI) * 0.88;
        }
      }

      // Raycaster tracking: Brush Ring, Spline Preview & Ghost Placement Preview
      const activeTool = toolRef.current;
      const isSelectOrPan = activeTool === "select" || activeTool === "view" || activeTool === "pan";
      const isPlaceTool = activeTool.startsWith("build:") || activeTool.startsWith("elem:");
      const isSpline = brushModeRef.current === "spline";
      raycasterRef.current.setFromCamera(mouseRef.current, camera);

      const pendingTP = pendingTouchPlacementRef.current;
      const emitPreview = (payload) => {
        const key = payload
          ? `${payload.valid ? 1 : 0}|${payload.reason || ""}|${payload.hint || ""}|${payload.effRot ?? 0}|${payload.gx ?? ""},${payload.gy ?? ""}|${payload.fitX ?? ""},${payload.fitY ?? ""}|${payload.isTouchPending ? 1 : 0}|${payload.label || ""}|${payload.cost ?? 0}|${payload.sizeLabel || ""}|${payload.snapped ? 1 : 0}|${payload.chained ? 1 : 0}|${payload.rowAligned ? 1 : 0}|${payload.isDragging ? 1 : 0}|${payload.isDemolish ? 1 : 0}|${payload.isTerrain ? 1 : 0}|${payload.isIdle ? 1 : 0}|${payload.refund ?? 0}`
          : "none";
        if (key !== lastPlacementPreviewKey || time - lastPlacementPreviewReport > 0.25) {
          lastPlacementPreviewKey = key;
          lastPlacementPreviewReport = time;
          onPlacementPreviewRef.current?.(payload);
        }
      };

      const renderDragOverlay = () => {
        const dItem = draggingItemRef.current;
        const dtg = dragTargetRef.current;
        if (!dItem || !dtg) return false;
        const itemObj =
          dItem.kind === "house"
            ? liveHouses.find((h) => h.id === dItem.id)
            : liveElems.find((el) => el.id === dItem.id);
        if (!itemObj) return false;
        const evalRes = evaluatePlacement({
          sim,
          kind: dItem.kind,
          data: itemObj,
          gx: dtg.x,
          gy: dtg.y,
          houses: liveHouses,
          elements: liveElems,
          autoFace: autoFaceStreetRef.current,
          budget: budgetRef.current,
          sandboxMode: true,
          ignoreId: dItem.id,
          allowNudge: true,
        });
        ghostGroup.visible = false;
        ghostBoostRing.visible = false;
        renderFootprintOverlay(
          evalRes.fitX,
          evalRes.fitY,
          evalRes,
          dItem.kind,
          itemObj,
          dItem.id,
          elevAtW,
          liveHouses,
          liveElems
        );
        emitPreview({
          valid: evalRes.valid,
          reason: evalRes.reason,
          hint: evalRes.hint,
          gx: dtg.x,
          gy: dtg.y,
          fitX: evalRes.fitX,
          fitY: evalRes.fitY,
          effRot: evalRes.effRot,
          autoFaced: evalRes.autoFaced,
          bridgesWater: evalRes.bridgesWater,
          label: evalRes.label,
          cost: evalRes.cost,
          sizeLabel: evalRes.footprint.sizeLabel,
          tilesW: evalRes.footprint.tilesW,
          tilesD: evalRes.footprint.tilesD,
          snapped: evalRes.snapped,
          chained: Boolean(evalRes.chained),
          rowAligned: Boolean(evalRes.rowAligned),
          isTouchPending: false,
          isDragging: true,
        });
        return true;
      };

      const renderGhostAt = (gx, gy, isTouchPending) => {
        const gs = ghostSpecRef.current;
        if (!isPlaceTool || !gs) {
          ghostGroup.visible = false;
          ghostBoostRing.visible = false;
          if (!renderDragOverlay()) {
            hideFootprintOverlay();
            emitPreview(null);
          }
          return;
        }
        const gKey = gs.kind === "house" ? "gh:" + houseSignature(gs.data) : "ge:" + elementSignature(gs.data);
        if (gKey !== lastGhostKey) {
          lastGhostKey = gKey;
          for (const ch of ghostGroup.children) {
            if (ch.isMesh) ch.geometry?.dispose();
          }
          ghostGroup.clear();
          const built = gs.kind === "house"
            ? buildParametricBuilding(gs.data, factoryMats, flattenProp)
            : buildPlaceableElement(gs.data, factoryMats, flattenProp);
          if (!ghostValidMat) {
            ghostValidMat = new THREE.MeshBasicMaterial({
              color: 0x3ba99c,
              transparent: true,
              opacity: 0.5,
              depthWrite: false,
            });
          }
          const gm = new THREE.Mesh(built.proto.geometry, ghostValidMat);
          ghostGroup.add(gm);
        }
        const evalRes = evaluatePlacement({
          sim,
          kind: gs.kind,
          data: gs.data,
          gx,
          gy,
          houses: liveHouses,
          elements: liveElems,
          autoFace: autoFaceStreetRef.current,
          budget: budgetRef.current,
          sandboxMode: sandboxModeRef.current,
          allowNudge: true,
        });
        const fitX = evalRes.fitX;
        const fitY = evalRes.fitY;
        const hex = evalRes.valid ? 0x3ba99c : 0xd9442b;
        const rx = Math.max(0, Math.min(W - 1, Math.round(fitX)));
        const ry = Math.max(0, Math.min(H - 1, Math.round(fitY)));
        const cellElev = elev[ry * W + rx];
        const gyWorld = evalRes.allowWater ? Math.max(SEA_LEVEL - 0.1, cellElev) : cellElev;
        const wx = fitX - W / 2 + 0.5;
        const wz = fitY - H / 2 + 0.5;
        if (ghostValidMat) ghostValidMat.color.setHex(hex);
        ghostGroup.visible = true;
        ghostGroup.position.set(wx, gyWorld, wz);
        ghostGroup.rotation.y = -(evalRes.effRot * Math.PI) / 180;

        renderFootprintOverlay(
          fitX,
          fitY,
          evalRes,
          gs.kind,
          gs.data,
          null,
          elevAtW,
          liveHouses,
          liveElems
        );

        const bSpec = gs.kind === "house" ? BUILDING_CATALOG[gs.data.style] : ELEMENT_CATALOG[gs.data.kind];
        if (bSpec?.boostRadius) {
          ghostBoostRing.visible = true;
          ghostBoostRing.position.set(wx, Math.max(SEA_LEVEL + 0.18, gyWorld + 0.18), wz);
          ghostBoostRing.scale.set(bSpec.boostRadius, 1, bSpec.boostRadius);
          ghostBoostRingMat.color.setHex(SPEC_COLORS[bSpec.specCategory] || 0xe9b44c);
        } else {
          ghostBoostRing.visible = false;
        }
        emitPreview({
          valid: evalRes.valid,
          reason: evalRes.reason,
          hint: evalRes.hint,
          gx,
          gy,
          fitX,
          fitY,
          effRot: evalRes.effRot,
          autoFaced: evalRes.autoFaced,
          bridgesWater: evalRes.bridgesWater,
          label: evalRes.label,
          cost: evalRes.cost,
          sizeLabel: evalRes.footprint.sizeLabel,
          tilesW: evalRes.footprint.tilesW,
          tilesD: evalRes.footprint.tilesD,
          snapped: evalRes.snapped,
          chained: Boolean(evalRes.chained),
          rowAligned: Boolean(evalRes.rowAligned),
          isTouchPending,
          isDragging: false,
        });
      };

      const isDemolishTool = activeTool === "demolish";
      const isSplineDragging = Boolean(
        splineDragRef.current?.active && isSpline && !isSelectOrPan && !isPlaceTool && !isDemolishTool
      );

      const renderDemolishHover = (rKey) => {
        brushRing.visible = false;
        ghostGroup.visible = false;
        ghostBoostRing.visible = false;
        const armedTouch = pendingTouchDemolishTargetRef.current;
        let picked = armedTouch;
        if (!picked) {
          if (rKey !== lastDemolishRayKey || isMouseDownRef.current) {
            lastDemolishRayKey = rKey;
            cachedDemolishPick = scenePickRef.current?.pickStructure?.() || null;
          }
          picked = cachedDemolishPick;
        }
        if (!picked) {
          hideFootprintOverlay();
          emitPreview({
            isDemolish: true,
            isIdle: true,
            valid: true,
            label: "Bulldoze",
            sizeLabel: "",
            reason: "",
            hint: "Click any building or defense to remove",
          });
          return;
        }
        const itemObj =
          picked.kind === "house"
            ? liveHouses.find((h) => h.id === picked.id)
            : liveElems.find((el) => el.id === picked.id);
        if (!itemObj) {
          hideFootprintOverlay();
          emitPreview({
            isDemolish: true,
            isIdle: true,
            valid: true,
            label: "Bulldoze",
            sizeLabel: "",
            reason: "",
            hint: "Click any building or defense to remove",
          });
          return;
        }
        const fp = getItemFootprint(picked.kind, itemObj);
        const totalCost =
          picked.kind === "house"
            ? computeHouseTotalCost(itemObj)
            : computeElementTotalCost(itemObj);
        const refund = Math.round(totalCost * 0.5);
        const itemLabel =
          picked.kind === "house"
            ? itemObj.name || BUILDING_CATALOG[itemObj.style]?.short || "Building"
            : ELEMENT_CATALOG[itemObj.kind]?.short || ELEMENT_CATALOG[itemObj.kind]?.label || "Structure";
        const demolishEval = {
          valid: false,
          failKind: "overlap_core",
          footprint: fp,
          effRot: itemObj.rotation || 0,
          tileStatus: new Array(fp.tilesW * fp.tilesD).fill(0),
          conflicts: [{ kind: picked.kind, id: picked.id }],
        };
        renderFootprintOverlay(
          itemObj.x,
          itemObj.y,
          demolishEval,
          picked.kind,
          itemObj,
          null,
          elevAtW,
          liveHouses,
          liveElems
        );
        contextGridLines.visible = false;
        neighborOutlines.visible = false;
        ghostArrowPivot.visible = false;
        ghostBridgeEndA.visible = false;
        ghostBridgeEndB.visible = false;
        const badgeText =
          !sandboxModeRef.current && refund > 0
            ? `Demolish · +₱${refund.toLocaleString()}`
            : `Demolish · ${fp.sizeLabel}`;
        updateGhostSizeBadge(badgeText, false);
        emitPreview({
          isDemolish: true,
          isIdle: false,
          valid: false,
          label: itemLabel,
          sizeLabel: fp.sizeLabel,
          refund,
          reason:
            !sandboxModeRef.current && refund > 0
              ? `Click to demolish (+₱${refund.toLocaleString()})`
              : "Click to demolish",
          gx: itemObj.x,
          gy: itemObj.y,
          fitX: itemObj.x,
          fitY: itemObj.y,
          effRot: itemObj.rotation || 0,
        });
      };

      const rayKey = `${mouseRef.current.x.toFixed(4)},${mouseRef.current.y.toFixed(4)}|${camera.position.x.toFixed(3)},${camera.position.y.toFixed(3)},${camera.position.z.toFixed(3)}|${camera.quaternion.x.toFixed(4)},${camera.quaternion.y.toFixed(4)},${camera.quaternion.z.toFixed(4)},${camera.quaternion.w.toFixed(4)}|${camera.fov.toFixed(2)}|${lastTerrStateHash}`;
      let terrainHits = cachedTerrainHits;
      if (isMouseDownRef.current || rayKey !== lastRayKey) {
        lastRayKey = rayKey;
        terrainHits = raycasterRef.current.intersectObject(terrainMesh);
        cachedTerrainHits = terrainHits;
      }
      if (isDemolishTool) {
        hoverCellRef.current =
          terrainHits.length > 0
            ? {
                gridX: Math.max(0, Math.min(W - 1, Math.floor(terrainHits[0].point.x + W / 2))),
                gridY: Math.max(0, Math.min(H - 1, Math.floor(terrainHits[0].point.z + H / 2))),
                x: terrainHits[0].point.x + W / 2 - 0.5,
                y: terrainHits[0].point.z + H / 2 - 0.5,
                pt: terrainHits[0].point,
              }
            : null;
        renderDemolishHover(rayKey);
      } else if (isPlaceTool && pendingTP) {
        brushRing.visible = false;
        renderGhostAt(pendingTP.gx, pendingTP.gy, true);
      } else if (terrainHits.length > 0) {
        const pt = terrainHits[0].point;
        const gridX = Math.max(0, Math.min(W - 1, Math.floor(pt.x + W / 2)));
        const gridY = Math.max(0, Math.min(H - 1, Math.floor(pt.z + H / 2)));
        hoverCellRef.current = { gridX, gridY, x: pt.x + W / 2 - 0.5, y: pt.z + H / 2 - 0.5, pt };

        if (onHoverCellRef.current) onHoverCellRef.current(gridX, gridY);

        // Terrain-Draped Concentric Brush Ring for terrain/street/nature/clear tools
        if (!isSelectOrPan && !isPlaceTool) {
          const R = Math.max(1, brushRadiusRef.current || 3);
          brushRing.visible = true;
          if (activeTool === "road" || activeTool === "plaza") ringMat.color.setHex(0xf4b942);
          else if (activeTool === "mangrove" || activeTool === "bioswale") ringMat.color.setHex(0x5b8c3a);
          else if (activeTool === "water" || activeTool === "drain") ringMat.color.setHex(0x3ba99c);
          else if (activeTool === "clear") ringMat.color.setHex(0xe05252);
          else ringMat.color.setHex(0xd9442b);

          const brKey = `${gridX},${gridY},${R},${lastTerrStateHash}`;
          if (brKey !== lastBrushRingKey) {
            lastBrushRingKey = brKey;
            const brPos = [];
            const cwx = gridX - W / 2 + 0.5;
            const cwz = gridY - H / 2 + 0.5;
            pushDrapedCircle(brPos, elevAtW, cwx, cwz, R, R, 0, 0.22, 32);
            pushDrapedCircle(brPos, elevAtW, cwx, cwz, Math.max(0.45, R - 0.14), Math.max(0.45, R - 0.14), 0, 0.22, 32);
            pushDrapedSeg(brPos, elevAtW, cwx - 0.45, cwz, cwx + 0.45, cwz, 0.24, 0.5);
            pushDrapedSeg(brPos, elevAtW, cwx, cwz - 0.45, cwx, cwz + 0.45, 0.24, 0.5);
            const nextBr = new THREE.BufferGeometry();
            nextBr.setAttribute("position", new THREE.Float32BufferAttribute(brPos, 3));
            brushRing.geometry.dispose();
            brushRing.geometry = nextBr;
          }

          if (!isSpline && isMouseDownRef.current && onPaintRef.current && !draggingItemRef.current) {
            onPaintRef.current(gridX, gridY, { targetElev: flattenTargetRef.current });
          }
        } else {
          brushRing.visible = false;
        }

        // Ghost Preview for Building & Element placement tools (or live drag overlay)
        if (!isSplineDragging) {
          renderGhostAt(gridX, gridY, false);
        } else {
          ghostGroup.visible = false;
          ghostBoostRing.visible = false;
          ghostPadGroup.visible = false;
          contextGridLines.visible = false;
          neighborOutlines.visible = false;
          conflictOutlines.visible = false;
        }
      } else {
        hoverCellRef.current = null;
        brushRing.visible = false;
        ghostGroup.visible = false;
        ghostBoostRing.visible = false;
        if (!isSplineDragging && !renderDragOverlay()) {
          hideFootprintOverlay();
          emitPreview(null);
        }
      }

      // Animate Interactive Barangay Fauna (Askal dogs, Itik ducks, Carabao)
      for (let f = 0; f < fauna.length; f++) {
        const fn = fauna[f];
        const isDuck = fn.species === "duck";
        const speed = isDuck ? 1.1 : fn.species === "dog" ? 1.8 : 0.65;
        const dx = fn.tx - fn.x;
        const dy = fn.ty - fn.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.35 || fn.wait <= 0) {
          if (fn.wait > 0 && dist < 0.35) {
            fn.wait -= dt;
          } else {
            let found = false;
            for (let att = 0; att < 14; att++) {
              const cx = Math.max(4, Math.min(W - 5, fn.x + (Math.random() - 0.5) * 16));
              const cy = Math.max(4, Math.min(H - 5, fn.y + (Math.random() - 0.5) * 16));
              const ci = Math.floor(cy) * W + Math.floor(cx);
              const ce = elev[ci];
              const cw = water[ci];
              if (isDuck ? ce > -0.8 && ce < 0.8 : ce > 0.35 && cw < 0.08) {
                fn.tx = cx;
                fn.ty = cy;
                fn.wait = 1.4 + Math.random() * 2.5;
                found = true;
                break;
              }
            }
            if (!found) fn.wait = 1.5;
          }
        } else {
          const step = Math.min(dist, speed * dt);
          fn.x += (dx / dist) * step;
          fn.y += (dy / dist) * step;
          fn.mesh.rotation.y = Math.atan2(dx, dy);
        }
        const fwx = fn.x - W / 2 + 0.5;
        const fwz = fn.y - H / 2 + 0.5;
        const fe = elevAtW(fwx, fwz);
        const fw = waterAtGrid(fn.x, fn.y);
        const baseY = isDuck ? Math.max(SEA_LEVEL - 0.02, fe + fw) : Math.max(SEA_LEVEL + 0.05, fe);
        let hopY = 0;
        if (fn.hopAge > 0) {
          fn.hopAge = Math.max(0, fn.hopAge - dt);
          hopY = Math.sin((fn.hopAge / 0.55) * Math.PI) * 0.72;
        }
        const walkBob = dist >= 0.35 ? Math.abs(Math.sin(time * (isDuck ? 5 : 8) + fn.phase)) * 0.055 : 0;
        fn.mesh.position.set(fwx, baseY + walkBob + hopY, fwz);
        if (fn.mesh.userData?.tailMesh) {
          const wagRate = fn.hopAge > 0 ? 18 : 5;
          fn.mesh.userData.tailMesh.rotation.z = Math.sin(time * wagRate + fn.phase) * (fn.hopAge > 0 ? 0.55 : 0.24);
        }
      }

      // Live Spline Preview Beads, Terrain-Draped Ribbon & Length Sprite
      const sd = splineDragRef.current;
      if (sd && sd.active && isSpline && !isSelectOrPan && !isPlaceTool && !isDemolishTool) {
        const hexCol =
          activeTool === "road" || activeTool === "plaza" ? 0xe9b44c :
          activeTool === "mangrove" || activeTool === "bioswale" ? 0x74a878 :
          activeTool === "water" || activeTool === "lower" || activeTool === "drain" ? 0x5aa8a4 :
          activeTool === "clear" ? 0xd9533d : 0xe06d53;
        splineBeadMat.color.setHex(hexCol);
        splineRibbonMat.color.setHex(hexCol);
        const R = Math.max(1, brushRadiusRef.current || 3);
        const pts = sampleSpline(sd, 1.05);
        const brScale = Math.max(0.55, Math.min(2.2, R * 0.38));
        let splineLen = 0;
        for (let i = 0; i < splineBeads.length; i++) {
          const bm = splineBeads[i];
          if (i < pts.length) {
            const wx = pts[i].x - W / 2 + 0.5;
            const wz = pts[i].y - H / 2 + 0.5;
            bm.position.set(wx, Math.max(SEA_LEVEL + 0.16, elevAtW(wx, wz) + 0.16), wz);
            bm.scale.set(brScale, 1, brScale);
            bm.visible = true;
          } else {
            bm.visible = false;
          }
        }
        for (let i = 1; i < pts.length; i++) {
          splineLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
        }
        splineLen = Math.max(1, Math.round(splineLen));
        const widthCells = R * 2 + 1;
        const sizeTxt = `${splineLen}t × ${widthCells}w`;
        const srKey = `${sd.startX},${sd.startY},${sd.endX},${sd.endY},${Math.round(sd.midX)},${Math.round(sd.midY)},${R},${lastTerrStateHash}`;
        if (srKey !== lastSplineRibbonKey && pts.length > 1) {
          lastSplineRibbonKey = srKey;
          const srPos = [];
          const halfW = Math.max(0.6, R * 0.75);
          for (let i = 1; i < pts.length; i++) {
            const p0 = pts[i - 1];
            const p1 = pts[i];
            const x0 = p0.x - W / 2 + 0.5;
            const z0 = p0.y - H / 2 + 0.5;
            const x1 = p1.x - W / 2 + 0.5;
            const z1 = p1.y - H / 2 + 0.5;
            const dx = x1 - x0;
            const dz = z1 - z0;
            const dl = Math.hypot(dx, dz) || 1;
            const nx = -dz / dl;
            const nz = dx / dl;
            pushDrapedSeg(srPos, elevAtW, x0, z0, x1, z1, 0.24, 1.0);
            pushDrapedSeg(srPos, elevAtW, x0 + nx * halfW, z0 + nz * halfW, x1 + nx * halfW, z1 + nz * halfW, 0.22, 1.0);
            pushDrapedSeg(srPos, elevAtW, x0 - nx * halfW, z0 - nz * halfW, x1 - nx * halfW, z1 - nz * halfW, 0.22, 1.0);
          }
          const nextSr = new THREE.BufferGeometry();
          nextSr.setAttribute("position", new THREE.Float32BufferAttribute(srPos, 3));
          splineRibbonLines.geometry.dispose();
          splineRibbonLines.geometry = nextSr;
        }
        const swx = sd.startX - W / 2 + 0.5;
        const swz = sd.startY - H / 2 + 0.5;
        const ewx = sd.endX - W / 2 + 0.5;
        const ewz = sd.endY - H / 2 + 0.5;
        splineStartRing.position.set(swx, Math.max(SEA_LEVEL + 0.2, elevAtW(swx, swz) + 0.2), swz);
        splineEndRing.position.set(ewx, Math.max(SEA_LEVEL + 0.2, elevAtW(ewx, ewz) + 0.2), ewz);
        splineGroup.visible = true;
        const midPt = pts[Math.floor(pts.length / 2)] || { x: sd.endX, y: sd.endY };
        const mwx = midPt.x - W / 2 + 0.5;
        const mwz = midPt.y - H / 2 + 0.5;
        updateGhostSizeBadge(sizeTxt, true);
        ghostSizeSprite.visible = true;
        ghostSizeSprite.position.set(mwx, sampleOverlayY(elevAtW, mwx, mwz, 2.4), mwz);
        const camDist = camera.position.distanceTo(ghostSizeSprite.position);
        const spScale = Math.max(3.8, Math.min(7.8, camDist * 0.125));
        ghostSizeSprite.scale.set(spScale, spScale * (88 / 320), 1);
        emitPreview({
          isTerrain: true,
          isSplineActive: true,
          valid: true,
          label: activeTool,
          sizeLabel: sizeTxt,
          reason: "",
          hint: "Release to apply · Right-click cancels",
        });
      } else {
        splineGroup.visible = false;
      }

      controls.update();
      composer.render();
    };

    // Expose pick helpers to React pointer event handlers
    scenePickRef.current = {
      pickStructure: () => {
        raycasterRef.current.setFromCamera(mouseRef.current, camera);
        const targets = [...hseGroup.children, ...elemGroup.children];
        const hits = raycasterRef.current.intersectObjects(targets, true);
        for (const hit of hits) {
          let obj = hit.object;
          while (obj) {
            if (obj.userData && (obj.userData.pickKind === "house" || obj.userData.pickKind === "element")) {
              return { kind: obj.userData.pickKind, id: obj.userData.pickId };
            }
            obj = obj.parent;
          }
        }
        return null;
      },
      pickObject: () => {
        raycasterRef.current.setFromCamera(mouseRef.current, camera);
        const targets = [...faunaGroup.children, ...residentGroup.children, ...vehicleGroup.children, ...hseGroup.children, ...elemGroup.children];
        const hits = raycasterRef.current.intersectObjects(targets, true);
        for (const hit of hits) {
          let obj = hit.object;
          while (obj) {
            if (obj.userData && obj.userData.pickKind) {
              return { kind: obj.userData.pickKind, id: obj.userData.pickId };
            }
            obj = obj.parent;
          }
        }
        return null;
      },
      petFauna: (id) => triggerFaunaPet(id),
      getVehicleInfo: (id) => {
        const vh = vehicles[id];
        if (!vh) return null;
        return {
          id: vh.id,
          label: vh.label,
          kind: vh.kind,
          route: vh.routeLabel,
          destName: vh.destName,
          onBridge: vh.onBridge,
        };
      },
      raycastTerrain: () => {
        raycasterRef.current.setFromCamera(mouseRef.current, camera);
        const hits = raycasterRef.current.intersectObject(terrainMesh);
        if (!hits.length) return null;
        const pt = hits[0].point;
        return {
          x: Math.max(2, Math.min(W - 3, Math.round((pt.x + W / 2 - 0.5) * 2) / 2)),
          y: Math.max(2, Math.min(H - 3, Math.round((pt.z + H / 2 - 0.5) * 2) / 2)),
          rawX: pt.x + W / 2 - 0.5,
          rawY: pt.z + H / 2 - 0.5,
          gridX: Math.max(0, Math.min(W - 1, Math.floor(pt.x + W / 2))),
          gridY: Math.max(0, Math.min(H - 1, Math.floor(pt.z + H / 2))),
        };
      },
      getElevAt: (gx, gy) => {
        const s = simRef.current;
        if (!s) return 0;
        return s.elev[Math.max(0, Math.min(H - 1, gy)) * W + Math.max(0, Math.min(W - 1, gx))];
      },
      commitSpline: (sd) => {
        const pts = sampleSpline(sd, 0.75);
        const s = simRef.current;
        for (let k = 0; k < pts.length; k += Math.max(1, Math.floor(pts.length / 4))) {
          const pwx = pts[k].x - W / 2 + 0.5;
          const pwz = pts[k].y - H / 2 + 0.5;
          const pe = s ? s.elev[pts[k].y * W + pts[k].x] : 0;
          spawnPuffBurst(pwx, Math.max(SEA_LEVEL, pe), pwz, 0xfaf5ec);
        }
        if (onCommitPathRef.current) onCommitPathRef.current(pts, { targetElev: sd.targetElev });
      },
    };

    if (snapshotRef) {
      snapshotRef.current = () => {
        composer.render();
        return renderer.domElement.toDataURL("image/png");
      };
    }

    animate();

    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth || window.innerWidth;
      const h = containerRef.current.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const nowPortrait = w / Math.max(1, h) < 1.05;
      if (nowPortrait !== lastPortrait) {
        lastPortrait = nowPortrait;
        const goal = getCameraGoal(cameraPresetRef.current);
        camGoalPos.set(...goal.pos);
        camGoalTarget.set(...goal.target);
        camLerpActive = true;
      }
      renderer.setSize(w, h);
      // The composer owns its own render targets, so it has to be resized too —
      // otherwise the AO buffer keeps the old dimensions and the effect drifts
      // out of alignment with the image.
      composer.setSize(w, h);
      const rw = Math.max(1, Math.floor(w * pixelRatio));
      const rh = Math.max(1, Math.floor(h * pixelRatio));
      gtao.setSize(rw, rh);
      stylizePass.uniforms.resolution.value.set(rw, rh);
      bloomPass.setSize(rw, rh);
      if (!isSoftwareGL) smaaPass.setSize(rw, rh);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("keydown", onNavKeyDown);
      window.removeEventListener("keyup", onNavKeyUp);
      if (typeof window !== "undefined") delete window.__habagatNavDebug;
      if (snapshotRef) snapshotRef.current = null;
      controlsRef.current = null;
      scenePickRef.current = null;
      controls.dispose();
      gtao.dispose?.();
      stylizePass.dispose?.();
      bloomPass.dispose?.();
      smaaPass.dispose?.();
      composer.dispose();
      studioDropShadow.material?.map?.dispose();
      ghostValidMat?.dispose();
      ghostSizeTexture?.dispose();
      const geos = new Set();
      const mats = new Set();
      const collectMat = (m) => {
        if (!m) return;
        if (Array.isArray(m)) m.forEach((x) => x && mats.add(x));
        else mats.add(m);
      };
      scene.traverse((obj) => {
        if (obj.geometry) geos.add(obj.geometry);
        if (obj.material) collectMat(obj.material);
      });
      for (const v of protoCache.values()) {
        if (v?.geometry) geos.add(v.geometry);
        if (v?.material) collectMat(v.material);
        if (v?.proto?.geometry) geos.add(v.proto.geometry);
        if (v?.proto?.material) collectMat(v.proto.material);
      }
      if (mangProto?.geometry) geos.add(mangProto.geometry);
      if (mangProto?.material) collectMat(mangProto.material);
      if (drainProto?.geometry) geos.add(drainProto.geometry);
      if (drainProto?.material) collectMat(drainProto.material);
      if (rescueBoatProto?.geometry) geos.add(rescueBoatProto.geometry);
      if (rescueBoatProto?.material) collectMat(rescueBoatProto.material);
      geos.add(beaconSphereGeo);
      for (const m of swatchCache.values()) collectMat(m);
      geos.forEach((g) => g.dispose?.());
      mats.forEach((m) => m.dispose?.());
      protoCache.clear();
      swatchCache.clear();
      renderer.dispose();
      container.innerHTML = "";
    };
  }, [presetType, mapEpoch]);

  const updateMouseNDC = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    mouseRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouseRef.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  };

  const handlePointerMove = (e) => {
    if (multiTouchRef.current || activePointersRef.current.size >= 2) return;
    updateMouseNDC(e);
    if (isMouseDownRef.current) {
      const dist = Math.hypot(e.clientX - downScreenRef.current.x, e.clientY - downScreenRef.current.y);
      const moveThresh = e.pointerType === "touch" ? 10 : 5;
      if (dist > moveThresh) downScreenRef.current.moved = true;
    }
    if (splineDragRef.current?.active && scenePickRef.current) {
      const hit = scenePickRef.current.raycastTerrain();
      if (hit) {
        const sd = splineDragRef.current;
        sd.endX = hit.gridX;
        sd.endY = hit.gridY;
        const lastPt = sd.trail[sd.trail.length - 1];
        if (!lastPt || lastPt.x !== hit.gridX || lastPt.y !== hit.gridY) {
          sd.trail.push({ x: hit.gridX, y: hit.gridY });
          if (sd.trail.length > 200) {
            sd.trail = sd.trail.filter((_, idx) => idx === 0 || idx === sd.trail.length - 1 || idx % 2 === 0);
          }
        }
        const chordX = sd.endX - sd.startX;
        const chordY = sd.endY - sd.startY;
        const chordLen = Math.hypot(chordX, chordY);
        const chordMidX = (sd.startX + sd.endX) / 2;
        const chordMidY = (sd.startY + sd.endY) / 2;
        if (chordLen > 2) {
          let bestDev = 0;
          let bestPt = null;
          for (let i = 1; i < sd.trail.length - 1; i++) {
            const tp = sd.trail[i];
            const dev = Math.abs((tp.x - sd.startX) * -chordY + (tp.y - sd.startY) * chordX) / chordLen;
            if (dev > bestDev) {
              bestDev = dev;
              bestPt = tp;
            }
          }
          sd.maxDev = bestDev;
          if (bestDev >= 1.8 && bestPt) {
            // Pull quadratic Bezier control point so the arc passes close to the swept apex
            sd.midX = Math.max(-8, Math.min(W + 7, chordMidX + (bestPt.x - chordMidX) * 1.85));
            sd.midY = Math.max(-8, Math.min(H + 7, chordMidY + (bestPt.y - chordMidY) * 1.85));
          } else {
            sd.midX = chordMidX;
            sd.midY = chordMidY;
          }
        } else {
          sd.maxDev = 0;
          sd.midX = chordMidX;
          sd.midY = chordMidY;
        }
      }
      return;
    }
    if (draggingItemRef.current && downScreenRef.current.moved && scenePickRef.current && onMoveSelectedRef.current) {
      const hit = scenePickRef.current.raycastTerrain();
      if (hit) {
        const dItem = draggingItemRef.current;
        dragTargetRef.current = { kind: dItem.kind, id: dItem.id, x: hit.x, y: hit.y };
        if (dItem.lastX === hit.x && dItem.lastY === hit.y) return;
        dItem.lastX = hit.x;
        dItem.lastY = hit.y;
        const movedOk = onMoveSelectedRef.current(dItem.kind, dItem.id, hit.x, hit.y, !dragMovedRef.current);
        if (movedOk) dragMovedRef.current = true;
      }
      return;
    }
    if (isMouseDownRef.current && wallChainDragRef.current && scenePickRef.current && onPlaceItemRef.current) {
      const hit = scenePickRef.current.raycastTerrain();
      if (hit) {
        for (let iter = 0; iter < 3; iter++) {
          const wc = wallChainDragRef.current;
          const lastEl = wc.lastEl;
          const fp = getItemFootprint("element", lastEl);
          const spacing = Math.max(1.8, fp.width - 0.28);
          if (Math.hypot(hit.rawX - lastEl.x, hit.rawY - lastEl.y) < spacing * 0.88) break;

          const lrad = ((lastEl.rotation || 0) * Math.PI) / 180;
          const lux = Math.cos(lrad);
          const luy = Math.sin(lrad);
          const endPosX = lastEl.x + lux * (fp.width * 0.5);
          const endPosY = lastEl.y + luy * (fp.width * 0.5);
          const endNegX = lastEl.x - lux * (fp.width * 0.5);
          const endNegY = lastEl.y - luy * (fp.width * 0.5);
          const dPos = Math.hypot(hit.rawX - endPosX, hit.rawY - endPosY);
          const dNeg = Math.hypot(hit.rawX - endNegX, hit.rawY - endNegY);
          const endX = dPos <= dNeg ? endPosX : endNegX;
          const endY = dPos <= dNeg ? endPosY : endNegY;

          const deg = ((Math.atan2(hit.rawY - endY, hit.rawX - endX) * 180) / Math.PI + 360) % 360;
          const snappedDeg = (Math.round(deg / 15) * 15) % 360;
          const jointReach = Math.max(0.4, fp.width * 0.5 - 0.14);
          const nrad = (snappedDeg * Math.PI) / 180;
          const nextX = endX + Math.cos(nrad) * jointReach;
          const nextY = endY + Math.sin(nrad) * jointReach;

          const nextEl = onPlaceItemRef.current(nextX, nextY, {
            skipUndo: true,
            overrideRotation: snappedDeg,
            exactFit: true,
          });
          if (nextEl) {
            wc.lastEl = nextEl;
            wc.count += 1;
          } else {
            break;
          }
        }
      }
      return;
    }
  };

  const handlePointerDown = (e) => {
    if (e.button === 2 && splineDragRef.current?.active) {
      splineDragRef.current = null;
      isMouseDownRef.current = false;
      if (controlsRef.current) controlsRef.current.enabled = true;
      return;
    }
    if (e.pointerType === "touch") {
      activePointersRef.current.add(e.pointerId);
      if (activePointersRef.current.size >= 2) {
        multiTouchRef.current = true;
        isMouseDownRef.current = false;
        draggingItemRef.current = null;
        dragTargetRef.current = null;
        splineDragRef.current = null;
        wallChainDragRef.current = null;
        pendingTouchPlaceRef.current = false;
        pendingTouchDemolishRef.current = false;
        dragMovedRef.current = false;
        if (controlsRef.current) controlsRef.current.enabled = true;
        return;
      }
    } else if (e.button !== 0) {
      return;
    }
    updateMouseNDC(e);
    isMouseDownRef.current = true;
    downScreenRef.current = { x: e.clientX, y: e.clientY, moved: false };
    const t = toolRef.current;

    if (t === "select" || e.altKey) {
      const picked = scenePickRef.current?.pickObject();
      if (picked) {
        if (picked.kind === "fauna") {
          scenePickRef.current?.petFauna?.(picked.id);
          isMouseDownRef.current = false;
        } else if (picked.kind === "vehicle") {
          const info = scenePickRef.current?.getVehicleInfo?.(picked.id);
          if (info) onVehicleClickRef.current?.(info);
          isMouseDownRef.current = false;
        } else if (picked.kind === "resident") {
          onSelectRef.current?.(picked);
          isMouseDownRef.current = false;
        } else {
          dragMovedRef.current = false;
          dragTargetRef.current = null;
          onSelectRef.current?.(picked);
          draggingItemRef.current = { ...picked, lastX: null, lastY: null };
          if (controlsRef.current) controlsRef.current.enabled = false;
        }
      }
      return;
    }

    if (t === "view" || t === "pan") return;

    if (t === "demolish") {
      if (e.pointerType === "touch") {
        pendingTouchDemolishRef.current = true;
        return;
      }
      const picked = scenePickRef.current?.pickStructure?.();
      if (picked) onDemolishItemRef.current?.(picked.kind, picked.id);
      isMouseDownRef.current = false;
      return;
    }

    if (t.startsWith("build:") || t.startsWith("elem:")) {
      if (e.pointerType === "touch") {
        pendingTouchPlaceRef.current = true;
        return;
      }
      if (t === "elem:seawall" || t === "elem:sandbags") {
        if (controlsRef.current) controlsRef.current.enabled = false;
        const hit = scenePickRef.current?.raycastTerrain();
        const placed = hit && onPlaceItemRef.current ? onPlaceItemRef.current(hit.gridX, hit.gridY) : null;
        if (placed) {
          wallChainDragRef.current = { kind: t.slice(5), lastEl: placed, count: 1 };
          return;
        }
        isMouseDownRef.current = false;
        if (controlsRef.current) controlsRef.current.enabled = true;
        return;
      }
      const hit = scenePickRef.current?.raycastTerrain();
      if (hit && onPlaceItemRef.current) {
        onPlaceItemRef.current(hit.gridX, hit.gridY);
      }
      isMouseDownRef.current = false;
      return;
    }

    // Spline preview drag mode: hold to sweep path, release to commit in one undo step
    if (brushModeRef.current === "spline") {
      if (controlsRef.current) controlsRef.current.enabled = false;
      const hit = scenePickRef.current?.raycastTerrain();
      if (hit) {
        const te = scenePickRef.current.getElevAt(hit.gridX, hit.gridY);
        flattenTargetRef.current = te;
        splineDragRef.current = {
          active: true,
          startX: hit.gridX,
          startY: hit.gridY,
          endX: hit.gridX,
          endY: hit.gridY,
          midX: hit.gridX,
          midY: hit.gridY,
          maxDev: 0,
          targetElev: te,
          trail: [{ x: hit.gridX, y: hit.gridY }],
        };
      }
      return;
    }

    // Terrain / Street / Flood paint tools: disable OrbitControls during stroke so dragging paints smoothly
    onStrokeStartRef.current?.();
    if (controlsRef.current) controlsRef.current.enabled = false;
    const hit = scenePickRef.current?.raycastTerrain();
    if (hit) {
      flattenTargetRef.current = scenePickRef.current.getElevAt(hit.gridX, hit.gridY);
    }
  };

  const handlePointerUp = (e) => {
    if (e?.type === "pointercancel") {
      activePointersRef.current.clear();
    } else if (e?.pointerId != null) {
      activePointersRef.current.delete(e.pointerId);
    }
    const t = toolRef.current;
    if (pendingTouchDemolishRef.current) {
      pendingTouchDemolishRef.current = false;
      if (e?.type === "pointerup" && !downScreenRef.current.moved && !multiTouchRef.current) {
        updateMouseNDC(e);
        const picked = scenePickRef.current?.pickStructure?.();
        const armed = pendingTouchDemolishTargetRef.current;
        if (!picked) {
          onTouchDemolishPreviewRef.current?.(null);
        } else if (armed && armed.kind === picked.kind && armed.id === picked.id) {
          onDemolishItemRef.current?.(picked.kind, picked.id);
          onTouchDemolishPreviewRef.current?.(null);
        } else {
          onTouchDemolishPreviewRef.current?.(picked);
        }
      }
    }
    if (pendingTouchPlaceRef.current) {
      pendingTouchPlaceRef.current = false;
      if (e?.type === "pointerup" && !downScreenRef.current.moved && !multiTouchRef.current) {
        updateMouseNDC(e);
        const hit = scenePickRef.current?.raycastTerrain();
        if (hit) {
          if (onTouchPreviewRef.current) {
            onTouchPreviewRef.current({ gx: hit.gridX, gy: hit.gridY, x: hit.x, y: hit.y });
          } else if (onPlaceItemRef.current) {
            onPlaceItemRef.current(hit.gridX, hit.gridY);
          }
        }
      }
    }
    if (wallChainDragRef.current) {
      const wc = wallChainDragRef.current;
      wallChainDragRef.current = null;
      if (wc.count > 1) {
        onWallChainEndRef.current?.(wc.count, wc.kind);
      }
    }
    if (splineDragRef.current?.active && scenePickRef.current?.commitSpline) {
      const sd = splineDragRef.current;
      splineDragRef.current = null;
      scenePickRef.current.commitSpline(sd);
    }
    if (isMouseDownRef.current && t === "select" && !draggingItemRef.current && !downScreenRef.current.moved && !multiTouchRef.current) {
      // Quick click on empty terrain clears selection
      onSelectRef.current?.(null);
    }
    if (dragMovedRef.current && draggingItemRef.current) {
      onDragEndRef.current?.(draggingItemRef.current.kind, draggingItemRef.current.id);
    }
    if (activePointersRef.current.size === 0) {
      multiTouchRef.current = false;
    }
    isMouseDownRef.current = false;
    draggingItemRef.current = null;
    dragTargetRef.current = null;
    dragMovedRef.current = false;
    flattenTargetRef.current = null;
    if (controlsRef.current) controlsRef.current.enabled = true;
  };

  const cursorStyle =
    tool === "view" || tool === "pan"
      ? "grab"
      : tool === "select"
      ? "pointer"
      : tool.startsWith("build:") || tool.startsWith("elem:")
      ? "cell"
      : "crosshair";

  return (
    <div
      ref={containerRef}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        overflow: "hidden",
        cursor: cursorStyle,
        touchAction: "none",
      }}
      onPointerMove={handlePointerMove}
      onPointerDownCapture={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onContextMenu={(e) => {
        if (brushModeRef.current === "spline") e.preventDefault();
      }}
    />
  );
});
