import React, { useRef, useEffect, useState, useCallback, useMemo } from "react";
import ThreeCanvas from "./ThreeCanvas";
import { sound } from "./audio";
import { Icons } from "./components/Icons";
import DesignStudioPanel from "./components/DesignStudioPanel";
import ResidentCard from "./components/ResidentCard";
import { CatalogIllustration } from "./components/CatalogIllustrations";
import {
  W,
  H,
  SEA_LEVEL,
  PRESETS,
  createSim,
  step as simStep,
  paint as simPaint,
  syncElementsToSim,
} from "./sim";
import { stepWatershed } from "./hydrology";
import {
  BARANGAYS,
  BUILDING_CATALOG,
  ELEMENT_CATALOG,
  TYPHOON_SIGNALS,
  normalizeHouse,
  normalizeElement,
  getDefaultHouseName,
  isDefaultOrEmptyHouseName,
  computeHouseTotalCost,
  computeElementTotalCost,
  createDefaultHouse,
  createDefaultElement,
  computeBarangayMetrics,
  computeHouseBoost,
  applyExtendedElementsToSim,
  applyBarangayStarterLayout,
  gradeTyphoonRun,
  findMostAtRiskHouse,
  computeFloodReadiness,
  computeBarangayRating,
  encodeTypedArray,
  decodeFloat32Array,
  decodeUint8Array,
} from "./barangayData";
import {
  evaluatePlacement,
  computeSmartPlacementAngle,
  getItemFootprint,
  gradeBuildingPad,
  capturePaintPatch,
  protectStructuresAfterPaint,
} from "./placementUtils";
import { createBarangayResidents } from "./residentData";
import { evaluateQuests, QUEST_CHAPTERS } from "./questData";
import { BARANGAY_DISPATCHES } from "./dispatchData";
import {
  STARTER_BLUEPRINTS,
  loadUserBlueprints,
  saveUserBlueprints,
  createBlueprintFromHouse,
} from "./blueprintData";

const STORAGE_KEY = "habagat_cluster_v4";

const VISUAL_STYLES = [
  { id: "toycraft", label: "Crisp Diorama" },
  { id: "diorama", label: "Diorama Tilt" },
  { id: "ink", label: "Storybook Ink" },
  { id: "pastel", label: "Soft Pastel" },
];

const LENS_MODES = [
  { id: "none", label: "Lens" },
  { id: "elevation", label: "Elevation" },
  { id: "defense", label: "Defenses" },
  { id: "flow", label: "Flood Flow" },
];

function encodeUtf8Base64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function decodeUtf8Base64(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function maxNumericId(houses = [], elements = []) {
  let maxId = 5000;
  for (const h of houses) {
    if (typeof h?.id === "number" && Number.isFinite(h.id) && h.id > maxId) maxId = h.id;
  }
  for (const el of elements) {
    if (typeof el?.id === "number" && Number.isFinite(el.id) && el.id > maxId) maxId = el.id;
  }
  return maxId;
}

function syncAllToSim(S, elements, houses) {
  if (!S) return;
  syncElementsToSim(S, elements, houses);
  applyExtendedElementsToSim(S, elements);
}

function postProcessSimPaint(S, tool, x, y, r, elements, houses, prePatch = null) {
  if (!S) return;
  if (prePatch) {
    protectStructuresAfterPaint(S, tool, prePatch, houses, elements);
  }
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  const rCeil = Math.ceil(r) + 1;
  const minX = Math.max(0, cx - rCeil);
  const maxX = Math.min(W - 1, cx + rCeil);
  const minY = Math.max(0, cy - rCeil);
  const maxY = Math.min(H - 1, cy + rCeil);
  if (tool === "clear") {
    // Re-stamp standing seawalls, closed floodgates, and spillways so Clear brush doesn't erase S.wall
    syncAllToSim(S, elements, houses);
  } else if (tool === "lower") {
    for (let gy = minY; gy <= maxY; gy++) {
      for (let gx = minX; gx <= maxX; gx++) {
        const i = gy * W + gx;
        if (S.elev[i] <= SEA_LEVEL + 0.05) {
          if (S.mang) S.mang[i] = 0;
          if (S.drn) S.drn[i] = 0;
          if (S.pave) S.pave[i] = 0;
          if (S.absorb) S.absorb[i] = 0;
          if (S.drain) S.drain[i] = 0;
        }
      }
    }
  } else if (tool === "road" || tool === "plaza") {
    for (let gy = minY; gy <= maxY; gy++) {
      for (let gx = minX; gx <= maxX; gx++) {
        const i = gy * W + gx;
        if (S.pave && (S.pave[i] === 1 || S.pave[i] === 3) && (!S.mang || !S.mang[i]) && S.absorb) {
          S.absorb[i] = 0;
        }
      }
    }
  }
}

function captureHistorySnap(S, houses, elements, budget, claimedQuests = [], completedSignals = []) {
  if (!S) return null;
  return {
    houses: houses.map((h) => ({ ...h, addons: [...(h.addons || [])] })),
    elements: elements.map((el) => ({ ...el })),
    budget,
    claimedQuests: [...claimedQuests],
    completedSignals: [...completedSignals],
    elev: new Float32Array(S.elev),
    mang: new Uint8Array(S.mang),
    drn: new Uint8Array(S.drn),
    absorb: new Float32Array(S.absorb),
    drain: new Float32Array(S.drain),
    pave: S.pave ? new Uint8Array(S.pave) : null,
  };
}

function applyHistorySnap(S, snap) {
  if (!S || !snap) return;
  S.elev.set(snap.elev);
  S.mang.set(snap.mang);
  S.drn.set(snap.drn);
  S.absorb.set(snap.absorb);
  S.drain.set(snap.drain);
  if (snap.pave) {
    if (!S.pave) S.pave = new Uint8Array(W * H);
    S.pave.set(snap.pave);
  } else if (S.pave) {
    S.pave.fill(0);
  }
  syncAllToSim(S, snap.elements, snap.houses);
}

function loadClusterStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveClusterStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Quota exceeded or disabled storage — keep running smoothly in memory
  }
}

function buildInitialBarangay(key) {
  const preset = PRESETS[key] || PRESETS.coastal;
  const meta = BARANGAYS[key] || BARANGAYS.coastal;
  const sim = createSim(key);
  applyBarangayStarterLayout(sim, key);
  const starter = meta.starterHouses || preset.houses;
  const houses = starter.map((h, i) => normalizeHouse(h, i));
  const elements = (meta.starterElements || []).map((el, i) => normalizeElement(el, i));
  syncAllToSim(sim, elements, houses);
  return {
    houses,
    elements,
    budget: meta.startBudget,
    completedSignals: [],
    claimedQuests: [],
    sim,
  };
}

function restoreBarangayFromRecord(key, rec) {
  const base = buildInitialBarangay(key);
  if (!rec) return base;
  const sim = base.sim;
  const elev = rec.elev ? decodeFloat32Array(rec.elev, W * H) : null;
  const mang = rec.mang ? decodeUint8Array(rec.mang, W * H) : null;
  const drn = rec.drn ? decodeUint8Array(rec.drn, W * H) : null;
  const absorb = rec.absorb ? decodeFloat32Array(rec.absorb, W * H) : null;
  const drain = rec.drain ? decodeFloat32Array(rec.drain, W * H) : null;
  const pave = rec.pave ? decodeUint8Array(rec.pave, W * H) : null;
  if (elev) sim.elev = elev;
  if (mang) sim.mang = mang;
  if (drn) sim.drn = drn;
  if (absorb) sim.absorb = absorb;
  if (drain) sim.drain = drain;
  if (pave) sim.pave = pave;
  const houses = Array.isArray(rec.houses) ? rec.houses.map((h, i) => normalizeHouse(h, i)) : base.houses;
  const elements = Array.isArray(rec.elements) ? rec.elements.map((el, i) => normalizeElement(el, i)) : base.elements;
  syncAllToSim(sim, elements, houses);
  return {
    houses,
    elements,
    budget: typeof rec.budget === "number" && Number.isFinite(rec.budget) ? rec.budget : base.budget,
    completedSignals: Array.isArray(rec.completedSignals) ? rec.completedSignals : [],
    claimedQuests: Array.isArray(rec.claimedQuests) ? rec.claimedQuests : [],
    sim,
  };
}

function snapshotBarangay(sim, houses, elements, budget, completedSignals, claimedQuests = []) {
  return {
    houses,
    elements,
    budget,
    completedSignals,
    claimedQuests,
    elev: encodeTypedArray(sim.elev),
    mang: encodeTypedArray(sim.mang),
    drn: encodeTypedArray(sim.drn),
    absorb: encodeTypedArray(sim.absorb),
    drain: encodeTypedArray(sim.drain),
    pave: sim.pave ? encodeTypedArray(sim.pave) : null,
  };
}

const TERRAIN_TOOLS = [
  { id: "raise", label: "Raise", desc: "Build dikes & high ground" },
  { id: "lower", label: "Dig Canal", desc: "Carve rivers & esteros" },
  { id: "flatten", label: "Flatten", desc: "Level ground to starting click height" },
  { id: "smooth", label: "Smooth", desc: "Soften steep slopes & terraces" },
  { id: "road", label: "Street", desc: "Paint barangay asphalt lane" },
  { id: "bioswale", label: "Bioswale", desc: "Permeable green drain strip" },
  { id: "plaza", label: "Plaza", desc: "Warm cobblestone courtyard" },
  { id: "water", label: "Water", desc: "Pour test floodwater" },
  { id: "clear", label: "Clear", desc: "Clear water, trees, drains & paving" },
  { id: "demolish", label: "Bulldoze", desc: "Click any building or defense to demolish (50% refund) · Key X" },
];

export default function FloodPlayground() {
  const sim = useRef(null);
  const clusterStoreRef = useRef(loadClusterStore());
  const isSharedPreviewRef = useRef(false);
  const nextIdRef = useRef(Date.now());
  const lastSoundTimeRef = useRef(0);
  const snapshotRef = useRef(null);
  const importInputRef = useRef(null);
  const undoStackRef = useRef([]);
  const redoStackRef = useRef([]);
  const lastParamUndoRef = useRef(0);
  const signalRef = useRef({
    id: "calm",
    remaining: 0,
    duration: 0,
    startHouses: 0,
    peakWater: 0,
    peakFlooded: 0,
    peakStilted: 0,
    peakSheltered: 0,
  });
  const statsRef = useRef({ water: 0, flooded: 0, floodedHouses: 0, stiltProtectedHouses: 0, mangroveCount: 0, drainCount: 0, tick: 0 });
  const residentStatsRef = useRef({ evacuating: 0, sheltered: 0, total: 24 });

  const initData = useMemo(() => {
    try {
      if (window.location.hash.startsWith("#map=")) {
        const raw = window.location.hash.slice(5);
        let json;
        try {
          json = decodeUtf8Base64(raw);
        } catch {
          json = atob(raw);
        }
        const parsed = JSON.parse(json);
        const key = PRESETS[parsed.preset] ? parsed.preset : "coastal";
        const base = buildInitialBarangay(key);
        const elev = parsed.elev ? decodeFloat32Array(parsed.elev, W * H) : null;
        const pave = parsed.pave ? decodeUint8Array(parsed.pave, W * H) : null;
        const mang = parsed.mang ? decodeUint8Array(parsed.mang, W * H) : null;
        const drn = parsed.drn ? decodeUint8Array(parsed.drn, W * H) : null;
        const absorb = parsed.absorb ? decodeFloat32Array(parsed.absorb, W * H) : null;
        const drain = parsed.drain ? decodeFloat32Array(parsed.drain, W * H) : null;
        if (elev) base.sim.elev = elev;
        if (pave) base.sim.pave = pave;
        if (mang) base.sim.mang = mang;
        if (drn) base.sim.drn = drn;
        if (absorb) base.sim.absorb = absorb;
        if (drain) base.sim.drain = drain;
        const houses = Array.isArray(parsed.houses) ? parsed.houses.map((h, i) => normalizeHouse(h, i)) : base.houses;
        const elements = Array.isArray(parsed.elements) ? parsed.elements.map((el, i) => normalizeElement(el, i)) : base.elements;
        syncAllToSim(base.sim, elements, houses);
        const hasStorm = Boolean(parsed.storm);
        const sigSpec = hasStorm ? TYPHOON_SIGNALS.find((s) => s.id === (parsed.signalId || "sig3")) || TYPHOON_SIGNALS[3] : TYPHOON_SIGNALS[0];
        return {
          key,
          ...base,
          houses,
          elements,
          isShared: true,
          rain: typeof parsed.rain === "number" ? parsed.rain : (hasStorm ? sigSpec.rain : 0),
          storm: hasStorm,
          signalId: hasStorm ? sigSpec.id : "calm",
          signalDuration: hasStorm ? sigSpec.duration : 0,
          timeOfDay: parsed.timeOfDay || "day",
        };
      }
    } catch {
      // Ignore malformed hash links
    }
    const store = clusterStoreRef.current;
    const key = store.lastKey && PRESETS[store.lastKey] ? store.lastKey : "coastal";
    const loaded = restoreBarangayFromRecord(key, store.barangays?.[key]);
    return { key, ...loaded, isShared: false, rain: 0, storm: false, signalId: "calm", signalDuration: 0, timeOfDay: "day" };
  }, []);

  if (!sim.current) {
    sim.current = initData.sim;
    isSharedPreviewRef.current = Boolean(initData.isShared);
    nextIdRef.current = Math.max(nextIdRef.current, maxNumericId(initData.houses, initData.elements) + 1);
    if (initData.signalDuration > 0) {
      signalRef.current = {
        id: initData.signalId,
        remaining: initData.signalDuration,
        duration: initData.signalDuration,
        startHouses: initData.houses.length,
        peakWater: 0,
        peakFlooded: 0,
        peakStilted: 0,
        peakSheltered: 0,
      };
    }
    syncAllToSim(sim.current, initData.elements, initData.houses);
  }

  const [activePresetKey, setActivePresetKey] = useState(initData.key);
  const [mapEpoch, setMapEpoch] = useState(0);
  const [houses, setHouses] = useState(initData.houses);
  const [elements, setElements] = useState(initData.elements);
  const [budget, setBudget] = useState(initData.budget);
  const [completedSignals, setCompletedSignals] = useState(initData.completedSignals);
  const [claimedQuests, setClaimedQuests] = useState(initData.claimedQuests || []);
  const [sandboxMode, setSandboxMode] = useState(true);

  const [uiMode, setUiMode] = useState("build"); // "live" | "build"
  const [visualStyle, setVisualStyle] = useState("toycraft"); // "toycraft" | "diorama" | "ink" | "pastel"
  const [overlayMode, setOverlayMode] = useState("none"); // "none" | "elevation" | "defense" | "flow"
  const [photoMode, setPhotoMode] = useState(false);
  const [simSpeed, setSimSpeed] = useState(1); // 1 | 2
  const [historyCounts, setHistoryCounts] = useState({ undo: 0, redo: 0 });

  const [activeTab, setActiveTab] = useState("select"); // select | terrain | build | defense
  const [buildSubTab, setBuildSubTab] = useState("catalog"); // catalog | blueprints
  const [buildCategory, setBuildCategory] = useState("all"); // all | homes | civic | landmarks
  const [defenseCategory, setDefenseCategory] = useState("all"); // all | flood | parks | coastal
  const [sunAzimuth, setSunAzimuth] = useState(122);
  const [cameraFov, setCameraFov] = useState(27);
  const [tiltShift, setTiltShift] = useState(false);
  const [postcardFrame, setPostcardFrame] = useState(true);
  const [autoFaceStreet, setAutoFaceStreet] = useState(true);
  const [autoLevelPad, setAutoLevelPad] = useState(true);
  const [questsModalTab, setQuestsModalTab] = useState("goals"); // goals | advisor
  const [userBlueprints, setUserBlueprints] = useState(() => loadUserBlueprints());
  const allBlueprints = useMemo(() => [...STARTER_BLUEPRINTS, ...userBlueprints], [userBlueprints]);
  const [tool, setTool] = useState("select");
  const [brushRadius, setBrushRadius] = useState(3);
  const [brushStrength, setBrushStrength] = useState(1);
  const [brushMode, setBrushMode] = useState("freehand"); // "freehand" | "spline"

  const [selectedItem, setSelectedItem] = useState(null);
  const [residentInspect, setResidentInspect] = useState(null);
  const [followResidentId, setFollowResidentId] = useState(null);
  const [focusTarget, setFocusTarget] = useState(null);
  const [templateHouse, setTemplateHouse] = useState(() => createDefaultHouse("school", 0, 0, 0));
  const [templateElement, setTemplateElement] = useState(() => createDefaultElement("seawall", 0, 0, 0));

  const [rain, setRain] = useState(initData.rain);
  const [storm, setStorm] = useState(initData.storm);
  const [activeSignalId, setActiveSignalId] = useState(initData.signalId || "calm");
  const [signalRemaining, setSignalRemaining] = useState(initData.signalDuration || 0);
  const [terrainVersion, setTerrainVersion] = useState(0);
  const [timeOfDay, setTimeOfDay] = useState(initData.timeOfDay);
  const [running, setRunning] = useState(true);
  const [muted, setMuted] = useState(false);
  const [cameraPreset, setCameraPreset] = useState("isometric");

  const [showShareModal, setShowShareModal] = useState(false);
  const [showClusterModal, setShowClusterModal] = useState(false);
  const [showQuestsModal, setShowQuestsModal] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [activePopover, setActivePopover] = useState(null); // null | "barangay" | "lens" | "view" | "system"
  const [showAllTasks, setShowAllTasks] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(
    () =>
      typeof window !== "undefined" &&
      (window.innerWidth <= 768 || (window.innerWidth <= 960 && window.innerHeight <= 500))
  );
  const [clipboardOpen, setClipboardOpen] = useState(
    () =>
      typeof window !== "undefined"
        ? !(window.innerWidth <= 768 || (window.innerWidth <= 960 && window.innerHeight <= 500))
        : true
  );
  const [mobileTemplateOpen, setMobileTemplateOpen] = useState(false);
  const [fiestaActive, setFiestaActive] = useState(false);
  const [hoverInfo, setHoverInfo] = useState(null);
  const [placementPreview, setPlacementPreview] = useState(null);
  const placementPreviewRef = useRef(null);
  placementPreviewRef.current = placementPreview;
  const [pendingTouchPlace, setPendingTouchPlace] = useState(null);
  const [pendingTouchDemolish, setPendingTouchDemolish] = useState(null);
  const [activeDispatch, setActiveDispatch] = useState(null);
  const [dispatchMoraleBonus, setDispatchMoraleBonus] = useState(0);
  const [reportCard, setReportCard] = useState(null);
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState(null);

  const [stats, setStats] = useState({
    water: 0,
    flooded: 0,
    floodedHouses: 0,
    stiltProtectedHouses: 0,
    mangroveCount: 0,
    drainCount: 0,
    tick: 0,
  });
  const [residentStats, setResidentStats] = useState({ evacuating: 0, sheltered: 0, total: 24 });

  const stormRef = useRef(storm);
  const rainRef = useRef(rain);
  const toolRef = useRef(tool);
  const housesRef = useRef(houses);
  const elementsRef = useRef(elements);
  const budgetRef = useRef(budget);
  const completedRef = useRef(completedSignals);
  const claimedQuestsRef = useRef(claimedQuests);
  const notifiedQuestsRef = useRef(new Set());
  const fiestaTimerRef = useRef(null);
  const lastHoverRef = useRef(0);
  const dispatchIdxRef = useRef(0);
  const brushRadiusRef = useRef(brushRadius);
  const brushStrengthRef = useRef(brushStrength);
  const activeKeyRef = useRef(activePresetKey);
  const simSpeedRef = useRef(simSpeed);

  stormRef.current = storm;
  rainRef.current = rain;
  toolRef.current = tool;
  housesRef.current = houses;
  elementsRef.current = elements;
  budgetRef.current = budget;
  completedRef.current = completedSignals;
  claimedQuestsRef.current = claimedQuests;
  brushRadiusRef.current = brushRadius;
  brushStrengthRef.current = brushStrength;
  activeKeyRef.current = activePresetKey;
  simSpeedRef.current = simSpeed;

  const showToast = useCallback((msg) => setToast(msg), []);

  const lastCommittedStatsRef = useRef(null);

  const residentProfiles = useMemo(
    () => createBarangayResidents(activePresetKey, houses),
    [activePresetKey, mapEpoch]
  );

  useEffect(() => {
    residentStatsRef.current = residentStats;
  }, [residentStats]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    return () => {
      if (fiestaTimerRef.current) clearTimeout(fiestaTimerRef.current);
    };
  }, []);

  useEffect(() => {
    syncAllToSim(sim.current, elements, houses);
  }, [elements, houses]);

  useEffect(() => {
    sound.setRainLevel(rain, storm);
  }, [rain, storm]);

  const syncHistoryCounts = useCallback(() => {
    setHistoryCounts({ undo: undoStackRef.current.length, redo: redoStackRef.current.length });
  }, []);

  const applyPermanentBudgetDelta = useCallback((delta) => {
    if (!delta) return;
    budgetRef.current = Math.max(0, budgetRef.current + delta);
    setBudget((b) => Math.max(0, b + delta));
    for (const snap of undoStackRef.current) {
      snap.budget = Math.max(0, snap.budget + delta);
    }
    for (const snap of redoStackRef.current) {
      snap.budget = Math.max(0, snap.budget + delta);
    }
  }, []);

  const pushUndo = useCallback(() => {
    const snap = captureHistorySnap(
      sim.current,
      housesRef.current,
      elementsRef.current,
      budgetRef.current,
      claimedQuestsRef.current,
      completedRef.current
    );
    if (!snap) return;
    undoStackRef.current.push(snap);
    if (undoStackRef.current.length > 25) undoStackRef.current.shift();
    redoStackRef.current = [];
    syncHistoryCounts();
  }, [syncHistoryCounts]);

  const handleCommitPath = useCallback(
    (points, extra) => {
      const S = sim.current;
      if (!S || !points || !points.length) return;
      const t = toolRef.current;
      if (t === "select" || t === "view" || t === "pan" || t === "demolish" || t.startsWith("build:") || t.startsWith("elem:")) return;
      pushUndo();
      for (let i = 0; i < points.length; i++) {
        const prePatch = capturePaintPatch(S, t, points[i].x, points[i].y, brushRadiusRef.current);
        simPaint(S, t, points[i].x, points[i].y, brushRadiusRef.current, undefined, {
          strength: brushStrengthRef.current,
          targetElev: extra?.targetElev,
          clearAll: t === "clear",
        });
        postProcessSimPaint(S, t, points[i].x, points[i].y, brushRadiusRef.current, elementsRef.current, housesRef.current, prePatch);
      }
      if (t !== "water") {
        setTerrainVersion((v) => v + 1);
      }
      if (t === "lower" || t === "water") sound.playWaterSplash();
      else if (t === "mangrove" || t === "bioswale") sound.playPlant();
      else if (t === "raise" || t === "flatten" || t === "smooth") sound.playTerraform(true);
      else sound.playBuild();
      const label = TERRAIN_TOOLS.find((item) => item.id === t)?.label || t;
      showToast(`Applied ${points.length}-cell ${label} path!`);
    },
    [pushUndo, showToast]
  );

  const handleUndo = useCallback(() => {
    if (!undoStackRef.current.length || !sim.current) return;
    const cur = captureHistorySnap(
      sim.current,
      housesRef.current,
      elementsRef.current,
      budgetRef.current,
      claimedQuestsRef.current,
      completedRef.current
    );
    const prev = undoStackRef.current.pop();
    if (cur) redoStackRef.current.push(cur);
    applyHistorySnap(sim.current, prev);
    setHouses(prev.houses);
    setElements(prev.elements);
    setBudget(prev.budget);
    setTerrainVersion((v) => v + 1);
    syncHistoryCounts();
    sound.playUiTick();
    showToast("Undid last action");
  }, [syncHistoryCounts, showToast]);

  const handleRedo = useCallback(() => {
    if (!redoStackRef.current.length || !sim.current) return;
    const cur = captureHistorySnap(
      sim.current,
      housesRef.current,
      elementsRef.current,
      budgetRef.current,
      claimedQuestsRef.current,
      completedRef.current
    );
    const next = redoStackRef.current.pop();
    if (cur) undoStackRef.current.push(cur);
    applyHistorySnap(sim.current, next);
    setHouses(next.houses);
    setElements(next.elements);
    setBudget(next.budget);
    setTerrainVersion((v) => v + 1);
    syncHistoryCounts();
    sound.playUiTick();
    showToast("Redid action");
  }, [syncHistoryCounts, showToast]);

  const persistCurrentBarangay = useCallback((keyOverride) => {
    if (isSharedPreviewRef.current) return;
    const k = keyOverride || activeKeyRef.current;
    if (!sim.current) return;
    const store = clusterStoreRef.current;
    if (!store.barangays) store.barangays = {};
    store.lastKey = k;
    store.barangays[k] = snapshotBarangay(
      sim.current,
      housesRef.current,
      elementsRef.current,
      budgetRef.current,
      completedRef.current,
      claimedQuestsRef.current
    );
    saveClusterStore(store);
  }, []);

  useEffect(() => {
    if (isSharedPreviewRef.current) return undefined;
    const id = setTimeout(() => persistCurrentBarangay(), 450);
    return () => clearTimeout(id);
  }, [houses, elements, budget, completedSignals, claimedQuests, terrainVersion, persistCurrentBarangay]);

  const resetTransientState = useCallback((startHouses = 0) => {
    if (fiestaTimerRef.current) {
      clearTimeout(fiestaTimerRef.current);
      fiestaTimerRef.current = null;
    }
    undoStackRef.current = [];
    redoStackRef.current = [];
    notifiedQuestsRef.current = new Set();
    lastCommittedStatsRef.current = null;
    syncHistoryCounts();
    setFiestaActive(false);
    setActiveDispatch(null);
    setDispatchMoraleBonus(0);
    setReportCard(null);
    setResidentInspect(null);
    setPendingTouchPlace(null);
    setPendingTouchDemolish(null);
    setPlacementPreview(null);
    setSelectedItem(null);
    setFollowResidentId(null);
    setStorm(false);
    setRain(0);
    setActiveSignalId("calm");
    setSignalRemaining(0);
    signalRef.current = {
      id: "calm",
      remaining: 0,
      duration: 0,
      startHouses,
      peakWater: 0,
      peakFlooded: 0,
      peakStilted: 0,
      peakSheltered: 0,
    };
    if (sim.current) sim.current.surgeTicks = 0;
    sound.setStorm(false);
  }, [syncHistoryCounts]);

  const switchBarangay = useCallback(
    (nextKey) => {
      if (!PRESETS[nextKey] || nextKey === activeKeyRef.current) return;
      persistCurrentBarangay(activeKeyRef.current);
      isSharedPreviewRef.current = false;
      const store = clusterStoreRef.current;
      const loaded = restoreBarangayFromRecord(nextKey, store.barangays?.[nextKey]);
      sim.current = loaded.sim;
      nextIdRef.current = Math.max(nextIdRef.current, maxNumericId(loaded.houses, loaded.elements) + 1);
      resetTransientState(loaded.houses.length);
      setActivePresetKey(nextKey);
      setHouses(loaded.houses);
      setElements(loaded.elements);
      setBudget(loaded.budget);
      setCompletedSignals(loaded.completedSignals);
      setClaimedQuests(loaded.claimedQuests || []);
      setTerrainVersion((v) => v + 1);
      setMapEpoch((e) => e + 1);
      store.lastKey = nextKey;
      saveClusterStore(store);
      sound.playPop(440);
      showToast(`Switched to ${BARANGAYS[nextKey].name}`);
    },
    [persistCurrentBarangay, resetTransientState, showToast]
  );

  const resetCurrentBarangay = useCallback(() => {
    isSharedPreviewRef.current = false;
    const fresh = buildInitialBarangay(activeKeyRef.current);
    sim.current = fresh.sim;
    nextIdRef.current = Math.max(nextIdRef.current, maxNumericId(fresh.houses, fresh.elements) + 1);
    resetTransientState(fresh.houses.length);
    setHouses(fresh.houses);
    setElements(fresh.elements);
    setBudget(fresh.budget);
    setCompletedSignals([]);
    setClaimedQuests([]);
    setTerrainVersion((v) => v + 1);
    setMapEpoch((e) => e + 1);
    const store = clusterStoreRef.current;
    if (store.barangays) delete store.barangays[activeKeyRef.current];
    saveClusterStore(store);
    showToast(`Reset ${BARANGAYS[activeKeyRef.current].name} to default layout`);
  }, [resetTransientState, showToast]);

  // ── Core CA Simulation Loop ──
  useEffect(() => {
    let raf;
    let frame = 0;
    const loop = () => {
      if (running && sim.current) {
        const substeps = simSpeedRef.current === 2 ? 4 : 2;
        let latest = null;
        for (let s = 0; s < substeps; s++) {
          latest = stepWatershed(sim.current, rainRef.current, stormRef.current, housesRef.current) || latest;
        }
        if (latest) {
          statsRef.current = latest;
          const prev = lastCommittedStatsRef.current;
          const discreteChange =
            !prev ||
            latest.floodedHouses !== prev.floodedHouses ||
            latest.stiltProtectedHouses !== prev.stiltProtectedHouses ||
            latest.mangroveCount !== prev.mangroveCount ||
            latest.drainCount !== prev.drainCount ||
            latest.flooded !== prev.flooded;
          const waterMoved = !prev || Math.abs(latest.water - prev.water) >= 0.5;
          if (discreteChange || (waterMoved && frame % 9 === 0)) {
            lastCommittedStatsRef.current = latest;
            setStats(latest);
          }

          const sig = signalRef.current;
          if (sig.remaining > 0) {
            sig.remaining -= substeps;
            if (latest.water > sig.peakWater) sig.peakWater = latest.water;
            if (latest.floodedHouses > sig.peakFlooded) sig.peakFlooded = latest.floodedHouses;
            if (latest.stiltProtectedHouses > sig.peakStilted) sig.peakStilted = latest.stiltProtectedHouses;
            if (residentStatsRef.current.sheltered > sig.peakSheltered) sig.peakSheltered = residentStatsRef.current.sheltered;
            if (frame % 6 === 0) setSignalRemaining(Math.max(0, sig.remaining));
            if (sig.remaining <= 0) {
              const sigSpec = TYPHOON_SIGNALS.find((t) => t.id === sig.id);
              const totalH = Math.max(1, housesRef.current.length);
              const floodRatio = latest.floodedHouses / totalH;
              const passed = Boolean(sigSpec && sigSpec.reward > 0 && floodRatio <= 0.2);
              if (passed) {
                applyPermanentBudgetDelta(sigSpec.reward);
                setCompletedSignals((prev) =>
                  prev.includes(sigSpec.id) ? prev : [...prev, sigSpec.id]
                );
                sound.playFanfare();
              } else {
                sound.playPop(260);
              }
              if (sigSpec) {
                const liveMetrics = computeBarangayMetrics(housesRef.current, elementsRef.current, latest);
                const graded = gradeTyphoonRun({
                  floodedHouses: Math.max(latest.floodedHouses, sig.peakFlooded),
                  totalHouses: totalH,
                  stiltProtected: Math.max(latest.stiltProtectedHouses, sig.peakStilted),
                  population: liveMetrics.population,
                  shelterCapacity: liveMetrics.shelterCapacity,
                  morale: liveMetrics.morale,
                  peakWater: sig.peakWater,
                });
                setReportCard({
                  signalLabel: sigSpec.label,
                  barangayName: BARANGAYS[activeKeyRef.current]?.name || "Barangay",
                  passed,
                  reward: passed ? sigSpec.reward : 0,
                  floodedHouses: Math.max(latest.floodedHouses, sig.peakFlooded),
                  totalHouses: totalH,
                  stiltProtected: Math.max(latest.stiltProtectedHouses, sig.peakStilted),
                  peakWater: sig.peakWater,
                  peakSheltered: sig.peakSheltered,
                  morale: liveMetrics.morale,
                  ...graded,
                });
              }
              setStorm(false);
              setRain(0);
              setActiveSignalId("calm");
              setSignalRemaining(0);
              if (sim.current) sim.current.surgeTicks = 0;
              sound.setStorm(false);
              signalRef.current = {
                id: "calm",
                remaining: 0,
                duration: 0,
                startHouses: 0,
                peakWater: 0,
                peakFlooded: 0,
                peakStilted: 0,
                peakSheltered: 0,
              };
            }
          }
        }
        frame++;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, showToast, applyPermanentBudgetDelta]);

  const throttledSound = useCallback((fn) => {
    const now = performance.now();
    if (now - lastSoundTimeRef.current > 90) {
      lastSoundTimeRef.current = now;
      fn();
    }
  }, []);

  const handlePaint = useCallback(
    (x, y, extra) => {
      const S = sim.current;
      if (!S) return;
      const t = toolRef.current;
      if (t === "select" || t === "view" || t === "pan" || t === "demolish" || t.startsWith("build:") || t.startsWith("elem:")) return;

      const prePatch = capturePaintPatch(S, t, x, y, brushRadiusRef.current);
      let didAffect = false;
      simPaint(
        S,
        t,
        x,
        y,
        brushRadiusRef.current,
        (affectedTool) => {
          didAffect = true;
          throttledSound(() => {
            if (affectedTool === "raise" || affectedTool === "flatten" || affectedTool === "smooth") sound.playTerraform(true);
            else if (affectedTool === "lower") sound.playTerraform(false);
            else if (affectedTool === "water") sound.playWaterSplash();
            else if (affectedTool === "mangrove" || affectedTool === "bioswale") sound.playPlant();
            else sound.playBuild();
          });
        },
        {
          strength: brushStrengthRef.current,
          targetElev: extra?.targetElev,
          clearAll: t === "clear",
        }
      );
      if (didAffect) {
        postProcessSimPaint(S, t, x, y, brushRadiusRef.current, elementsRef.current, housesRef.current, prePatch);
        if (t !== "water") {
          setTerrainVersion((v) => v + 1);
        }
      }
    },
    [throttledSound]
  );

  const handlePlaceItem = useCallback(
    (gx, gy, opts = null) => {
      const S = sim.current;
      const t = toolRef.current;
      if (!S) return null;

      if (t.startsWith("build:")) {
        const style = t.slice(6);
        const spec = BUILDING_CATALOG[style];
        if (!spec) return null;
        const tpl = templateHouse.style === style ? templateHouse : null;
        const probe = createDefaultHouse(style, gx, gy, 0, tpl);
        if (opts?.overrideRotation !== undefined) probe.rotation = opts.overrideRotation;
        const check = evaluatePlacement({
          sim: S,
          kind: "house",
          data: probe,
          gx,
          gy,
          houses: housesRef.current,
          elements: elementsRef.current,
          autoFace: opts?.overrideRotation !== undefined ? false : autoFaceStreet,
          budget: budgetRef.current,
          sandboxMode,
          allowChain: !opts?.exactFit,
          allowNudge: !opts?.exactFit,
        });
        if (!check.valid) {
          if (!opts?.skipUndo) showToast(check.reason || "Cannot place building here.");
          return null;
        }
        isSharedPreviewRef.current = false;
        if (!opts?.skipUndo) pushUndo();
        const id = ++nextIdRef.current;
        const newHouse = createDefaultHouse(style, check.fitX, check.fitY, id, tpl);
        newHouse.rotation = check.effRot;
        newHouse.upgradeLevel = 1;
        if (autoLevelPad && gradeBuildingPad(S, "house", newHouse, check.fitX, check.fitY, check.effRot)) {
          setTerrainVersion((v) => v + 1);
        }
        const nextHouses = [...housesRef.current, newHouse];
        housesRef.current = nextHouses;
        setHouses(nextHouses);
        if (!sandboxMode) {
          const nextBudget = Math.max(0, budgetRef.current - computeHouseTotalCost(newHouse, { includeUpgrade: false }));
          budgetRef.current = nextBudget;
          setBudget(nextBudget);
        }
        setSelectedItem({ kind: "house", id });
        setPendingTouchPlace(null);
        if (opts?.skipUndo) throttledSound(() => sound.playBuild());
        else sound.playBuild();
        return newHouse;
      }

      if (t.startsWith("elem:")) {
        const kind = t.slice(5);
        const spec = ELEMENT_CATALOG[kind];
        if (!spec) return null;
        const probe = createDefaultElement(kind, gx, gy, 0, templateElement);
        if (opts?.overrideRotation !== undefined) probe.rotation = opts.overrideRotation;
        const check = evaluatePlacement({
          sim: S,
          kind: "element",
          data: probe,
          gx,
          gy,
          houses: housesRef.current,
          elements: elementsRef.current,
          autoFace: opts?.overrideRotation !== undefined ? false : autoFaceStreet,
          budget: budgetRef.current,
          sandboxMode,
          allowChain: !opts?.exactFit,
          allowNudge: !opts?.exactFit,
        });
        if (!check.valid) {
          if (!opts?.skipUndo) showToast(check.reason || `Cannot place ${spec.label} here.`);
          return null;
        }
        isSharedPreviewRef.current = false;
        if (!opts?.skipUndo) pushUndo();
        const id = ++nextIdRef.current;
        const newEl = createDefaultElement(kind, check.fitX, check.fitY, id, templateElement);
        newEl.rotation = check.effRot;
        if (autoLevelPad && gradeBuildingPad(S, "element", newEl, check.fitX, check.fitY, check.effRot)) {
          setTerrainVersion((v) => v + 1);
        }
        const nextEls = [...elementsRef.current, newEl];
        elementsRef.current = nextEls;
        setElements(nextEls);
        if (!sandboxMode) {
          const nextBudget = Math.max(0, budgetRef.current - computeElementTotalCost(newEl));
          budgetRef.current = nextBudget;
          setBudget(nextBudget);
        }
        setSelectedItem({ kind: "element", id });
        setPendingTouchPlace(null);
        if (opts?.skipUndo) throttledSound(() => sound.playBuild());
        else sound.playBuild();
        return newEl;
      }
      return null;
    },
    [pushUndo, sandboxMode, showToast, templateElement, templateHouse, autoFaceStreet, autoLevelPad, throttledSound]
  );

  const handleWallChainEnd = useCallback(
    (count, kind) => {
      const spec = ELEMENT_CATALOG[kind];
      showToast(`Chained ${count} ${spec?.short || "wall"} segments — watertight!`);
    },
    [showToast]
  );

  const handleDragEnd = useCallback(
    (kind, id) => {
      if (!autoLevelPad || !sim.current) return;
      const list = kind === "house" ? housesRef.current : elementsRef.current;
      const item = list.find((it) => it.id === id);
      if (!item) return;
      if (gradeBuildingPad(sim.current, kind, item, item.x, item.y, item.rotation || 0)) {
        setTerrainVersion((v) => v + 1);
      }
    },
    [autoLevelPad]
  );

  const handleMoveSelected = useCallback((kind, id, x, y, isFirstMove = false) => {
    const S = sim.current;
    if (!S) return false;
    if (kind === "house") {
      const target = housesRef.current.find((h) => h.id === id);
      if (!target) return false;
      const check = evaluatePlacement({
        sim: S,
        kind: "house",
        data: target,
        gx: x,
        gy: y,
        houses: housesRef.current,
        elements: elementsRef.current,
        autoFace: autoFaceStreet,
        budget: budgetRef.current,
        sandboxMode: true,
        ignoreId: id,
        allowNudge: true,
      });
      if (!check.valid) return false;
      if (isFirstMove) pushUndo();
      isSharedPreviewRef.current = false;
      setHouses((prev) =>
        prev.map((h) => (h.id === id ? { ...h, x: check.fitX, y: check.fitY, rotation: check.effRot } : h))
      );
      return true;
    } else if (kind === "element") {
      const target = elementsRef.current.find((el) => el.id === id);
      if (!target) return false;
      const check = evaluatePlacement({
        sim: S,
        kind: "element",
        data: target,
        gx: x,
        gy: y,
        houses: housesRef.current,
        elements: elementsRef.current,
        autoFace: autoFaceStreet,
        budget: budgetRef.current,
        sandboxMode: true,
        ignoreId: id,
        allowNudge: true,
      });
      if (!check.valid) return false;
      if (isFirstMove) pushUndo();
      isSharedPreviewRef.current = false;
      setElements((prev) =>
        prev.map((el) => (el.id === id ? { ...el, x: check.fitX, y: check.fitY, rotation: check.effRot } : el))
      );
      return true;
    }
    return false;
  }, [autoFaceStreet, pushUndo]);

  const handleVehicleClick = useCallback(
    (info) => {
      if (!info) return;
      sound.playPop(580);
      const bridgeNote = info.onBridge ? " (crossing bridge!)" : "";
      const route = info.route ? ` · ${info.route}` : "";
      showToast(`${info.label}${route}${bridgeNote}`);
    },
    [showToast]
  );

  const selectedHouseObj =
    selectedItem?.kind === "house" ? houses.find((h) => h.id === selectedItem.id) || null : null;
  const selectedElementObj =
    selectedItem?.kind === "element" ? elements.find((e) => e.id === selectedItem.id) || null : null;
  const selectedResidentProfile =
    selectedItem?.kind === "resident" ? residentProfiles.find((r) => r.id === selectedItem.id) || null : null;

  const isBuildingTool = tool.startsWith("build:");
  const isElementTool = tool.startsWith("elem:");

  const panelState = selectedHouseObj
    ? { mode: "selected", kind: "house", item: selectedHouseObj }
    : selectedElementObj
    ? { mode: "selected", kind: "element", item: selectedElementObj }
    : uiMode === "build" && isBuildingTool
    ? { mode: "template", kind: "house", item: templateHouse }
    : uiMode === "build" && isElementTool
    ? { mode: "template", kind: "element", item: templateElement }
    : null;

  const selectedWaterDepth = useMemo(() => {
    if (!selectedHouseObj || !sim.current) return 0;
    const gx = Math.max(0, Math.min(W - 1, Math.floor(selectedHouseObj.x)));
    const gy = Math.max(0, Math.min(H - 1, Math.floor(selectedHouseObj.y)));
    return sim.current.water[gy * W + gx] || 0;
  }, [selectedHouseObj, stats.water, stats.floodedHouses, terrainVersion]);

  const selectedHouseBoost = useMemo(
    () => (selectedHouseObj ? computeHouseBoost(selectedHouseObj, houses, elements) : null),
    [selectedHouseObj, houses, elements]
  );

  const handlePanelUpdate = useCallback(
    (patch) => {
      if (!panelState) return;
      if (panelState.mode === "selected") {
        if (panelState.kind === "house") {
          const cur = housesRef.current.find((h) => h.id === panelState.item.id);
          if (!cur) return;
          let nextDraft = { ...cur, ...patch, name: patch.name !== undefined ? patch.name : cur.name };
          if (patch.style && patch.style !== cur.style && BUILDING_CATALOG[patch.style]) {
            const nextSpec = BUILDING_CATALOG[patch.style];
            const nextDefaults = nextSpec.defaults || {};
            nextDraft = {
              ...cur,
              ...nextDefaults,
              ...patch,
              addons: patch.addons !== undefined ? [...patch.addons] : [...(nextDefaults.addons || [])],
              name:
                patch.name !== undefined
                  ? patch.name
                  : isDefaultOrEmptyHouseName(cur.name, cur.style)
                  ? getDefaultHouseName(patch.style, 0, cur.id)
                  : cur.name,
            };
          }
          const nextNorm = normalizeHouse(nextDraft);
          const geomChanged =
            patch.style !== undefined ||
            patch.widthScale !== undefined ||
            patch.rotation !== undefined;
          if (geomChanged && sim.current) {
            const fitCheck = evaluatePlacement({
              sim: sim.current,
              kind: "house",
              data: nextNorm,
              gx: cur.x,
              gy: cur.y,
              houses: housesRef.current,
              elements: elementsRef.current,
              autoFace: false,
              budget: budgetRef.current,
              sandboxMode: true,
              ignoreId: cur.id,
              allowNudge: true,
              allowRowAlign: false,
              allowChain: false,
              inPlaceResize: true,
              allowQuarterTurn: patch.rotation === undefined,
              maxNudgeDist: 2.5,
            });
            if (!fitCheck.valid) {
              showToast(`Cannot fit ${fitCheck.label}: ${fitCheck.reason}`);
              return;
            }
            nextNorm.x = fitCheck.fitX;
            nextNorm.y = fitCheck.fitY;
            nextNorm.rotation = fitCheck.effRot;
          }
          const costDelta = Math.max(0, computeHouseTotalCost(nextNorm) - computeHouseTotalCost(cur));
          if (!sandboxMode && costDelta > 0 && budgetRef.current < costDelta) {
            showToast(`Need ₱${costDelta.toLocaleString()} for this upgrade.`);
            return;
          }
          const now = performance.now();
          if (now - lastParamUndoRef.current > 650) {
            pushUndo();
            lastParamUndoRef.current = now;
          }
          if (
            autoLevelPad &&
            sim.current &&
            (geomChanged || (patch.stilts !== undefined && patch.stilts < 2)) &&
            gradeBuildingPad(sim.current, "house", nextNorm, nextNorm.x, nextNorm.y, nextNorm.rotation || 0)
          ) {
            setTerrainVersion((v) => v + 1);
          }
          isSharedPreviewRef.current = false;
          setHouses((prev) => prev.map((h) => (h.id === cur.id ? nextNorm : h)));
          if (costDelta > 0 && !sandboxMode) setBudget((b) => Math.max(0, b - costDelta));
        } else {
          const cur = elementsRef.current.find((el) => el.id === panelState.item.id);
          if (!cur) return;
          const nextNorm = normalizeElement({ ...cur, ...patch });
          const geomChanged =
            patch.kind !== undefined ||
            patch.lengthScale !== undefined ||
            patch.rotation !== undefined ||
            (cur.kind === "footbridge" && patch.variant !== undefined);
          if (geomChanged && sim.current) {
            const fitCheck = evaluatePlacement({
              sim: sim.current,
              kind: "element",
              data: nextNorm,
              gx: cur.x,
              gy: cur.y,
              houses: housesRef.current,
              elements: elementsRef.current,
              autoFace: false,
              budget: budgetRef.current,
              sandboxMode: true,
              ignoreId: cur.id,
              allowNudge: true,
              allowRowAlign: false,
              allowChain: false,
              inPlaceResize: true,
              allowQuarterTurn: patch.rotation === undefined,
              maxNudgeDist: 2.5,
            });
            if (!fitCheck.valid) {
              showToast(`Cannot fit ${fitCheck.label}: ${fitCheck.reason}`);
              return;
            }
            nextNorm.x = fitCheck.fitX;
            nextNorm.y = fitCheck.fitY;
            nextNorm.rotation = fitCheck.effRot;
          }
          const costDelta = Math.max(0, computeElementTotalCost(nextNorm) - computeElementTotalCost(cur));
          if (!sandboxMode && costDelta > 0 && budgetRef.current < costDelta) {
            showToast(`Need ₱${costDelta.toLocaleString()} for this upgrade.`);
            return;
          }
          const now = performance.now();
          if (now - lastParamUndoRef.current > 650) {
            pushUndo();
            lastParamUndoRef.current = now;
          }
          if (
            autoLevelPad &&
            sim.current &&
            geomChanged &&
            gradeBuildingPad(sim.current, "element", nextNorm, nextNorm.x, nextNorm.y, nextNorm.rotation || 0)
          ) {
            setTerrainVersion((v) => v + 1);
          }
          isSharedPreviewRef.current = false;
          setElements((prev) => prev.map((el) => (el.id === cur.id ? nextNorm : el)));
          if (costDelta > 0 && !sandboxMode) setBudget((b) => Math.max(0, b - costDelta));
        }
      } else {
        if (panelState.kind === "house") {
          setTemplateHouse((prev) => {
            if (patch.style && patch.style !== prev.style && BUILDING_CATALOG[patch.style]) {
              const nextSpec = BUILDING_CATALOG[patch.style];
              return normalizeHouse({
                id: 0,
                x: 0,
                y: 0,
                ...nextSpec.defaults,
                addons: [...(nextSpec.defaults.addons || [])],
                ...patch,
                upgradeLevel: 1,
                name: patch.name !== undefined ? patch.name : nextSpec.label,
              });
            }
            return normalizeHouse({ ...prev, ...patch, upgradeLevel: 1 });
          });
          if (patch.style) setTool(`build:${patch.style}`);
        } else {
          setTemplateElement((prev) => normalizeElement({ ...prev, ...patch }));
        }
      }
    },
    [panelState, pushUndo, sandboxMode, showToast, autoLevelPad]
  );

  const handlePanelRotate = useCallback(
    (delta) => {
      if (!panelState) return;
      const nextRot = ((panelState.item.rotation || 0) + delta + 360) % 360;
      handlePanelUpdate({ rotation: nextRot });
      sound.playPop(460);
    },
    [panelState, handlePanelUpdate]
  );

  const handlePanelClone = useCallback(() => {
    if (!panelState || panelState.mode !== "selected") return;
    setUiMode("build");
    if (panelState.kind === "house") {
      setTemplateHouse({
        ...panelState.item,
        upgradeLevel: 1,
        addons: [...(panelState.item.addons || [])],
      });
      setSelectedItem(null);
      setActiveTab("build");
      setBuildSubTab("catalog");
      setBuildCategory("all");
      setTool(`build:${panelState.item.style}`);
      showToast("Cloned building style — click map to place!");
    } else {
      setTemplateElement({ ...panelState.item });
      setSelectedItem(null);
      setActiveTab("defense");
      setDefenseCategory("all");
      setTool(`elem:${panelState.item.kind}`);
      showToast("Cloned defense element — click map to place!");
    }
  }, [panelState, showToast]);

  const handleDemolishItem = useCallback(
    (kind, id) => {
      if (kind !== "house" && kind !== "element") return false;
      const list = kind === "house" ? housesRef.current : elementsRef.current;
      const target = list.find((it) => it.id === id);
      if (!target) return false;
      isSharedPreviewRef.current = false;
      pushUndo();
      const label =
        kind === "house"
          ? target.name || BUILDING_CATALOG[target.style]?.short || "building"
          : ELEMENT_CATALOG[target.kind]?.short || ELEMENT_CATALOG[target.kind]?.label || "structure";
      const refund = Math.round(
        (kind === "house" ? computeHouseTotalCost(target) : computeElementTotalCost(target)) * 0.5
      );
      if (kind === "house") {
        setHouses((prev) => prev.filter((h) => h.id !== id));
      } else {
        setElements((prev) => prev.filter((el) => el.id !== id));
      }
      if (!sandboxMode && refund > 0) setBudget((b) => b + refund);
      setSelectedItem((sel) => (sel && sel.kind === kind && sel.id === id ? null : sel));
      setPendingTouchDemolish(null);
      sound.playPop(260);
      showToast(
        !sandboxMode && refund > 0
          ? `Demolished ${label} (+₱${refund.toLocaleString()})`
          : `Removed ${label}`
      );
      return true;
    },
    [pushUndo, sandboxMode, showToast]
  );

  const handlePanelDemolish = useCallback(() => {
    if (!panelState || panelState.mode !== "selected") return;
    handleDemolishItem(panelState.kind, panelState.item.id);
  }, [panelState, handleDemolishItem]);

  const handleSaveBlueprint = useCallback(() => {
    if (!panelState || panelState.mode !== "selected" || panelState.kind !== "house") return;
    const bp = createBlueprintFromHouse(panelState.item);
    setUserBlueprints((prev) => {
      const next = [bp, ...prev].slice(0, 24);
      saveUserBlueprints(next);
      return next;
    });
    sound.playFanfare();
    showToast(`Saved "${bp.name}" to My Blueprints!`);
  }, [panelState, showToast]);

  const handleSelectBlueprint = useCallback(
    (bp) => {
      if (!bp || !bp.recipe) return;
      setSelectedItem(null);
      setTemplateHouse(normalizeHouse({ id: 0, x: 0, y: 0, ...bp.recipe, upgradeLevel: 1, name: bp.name }));
      setTool(`build:${bp.recipe.style}`);
      sound.playPop(520);
      showToast(`Blueprint ready: ${bp.name} — click map to place!`);
    },
    [showToast]
  );

  const handleDeleteBlueprint = useCallback(
    (bpId, e) => {
      e?.stopPropagation?.();
      setUserBlueprints((prev) => {
        const next = prev.filter((bp) => bp.id !== bpId);
        saveUserBlueprints(next);
        return next;
      });
      sound.playUiTick();
      showToast("Removed saved blueprint");
    },
    [showToast]
  );

  const handleSpotRisk = useCallback(() => {
    const risk = findMostAtRiskHouse(housesRef.current, sim.current);
    if (!risk) {
      showToast("No buildings placed yet.");
      return;
    }
    setTool("select");
    setActiveTab("select");
    setFollowResidentId(null);
    setFocusTarget({ x: risk.house.x, y: risk.house.y, nonce: Date.now() });
    setSelectedItem({ kind: "house", id: risk.house.id });
    setShowQuestsModal(false);
    sound.playUiTick();
    const reason = risk.isFlooded
      ? `flooded ${risk.water.toFixed(2)}m > ${risk.clearance.toFixed(2)}m safe — raise stilts!`
      : risk.isLowSlab
      ? `low slab at ${risk.elev.toFixed(2)}m — consider Stilts (2)!`
      : `lowest clearance at ${risk.elev.toFixed(2)}m`;
    showToast(`Spotted at-risk home: ${risk.house.name} (${reason})`);
  }, [showToast]);

  const handleUpgradeHouse = useCallback(
    (houseId, cost) => {
      const target = housesRef.current.find((h) => h.id === houseId);
      if (!target) return;
      const curLv = Math.max(1, Math.min(5, target.upgradeLevel || 1));
      if (curLv >= 5) return;
      if (!sandboxMode && budgetRef.current < cost) {
        showToast(`Need ₱${cost.toLocaleString()} to upgrade to Lv.${curLv + 1}`);
        return;
      }
      isSharedPreviewRef.current = false;
      pushUndo();
      const nextLv = curLv + 1;
      setHouses((prev) =>
        prev.map((h) => (h.id === houseId ? normalizeHouse({ ...h, upgradeLevel: nextLv }) : h))
      );
      if (!sandboxMode) setBudget((b) => Math.max(0, b - cost));
      if (nextLv >= 5) {
        sound.playFanfare();
        showToast(`${target.name} reached Lv.5 EPIC Bayanihan Crown!`);
      } else {
        sound.playBuild();
        showToast(`Upgraded ${target.name} to Lv.${nextLv}/5!`);
      }
    },
    [pushUndo, sandboxMode, showToast]
  );

  const handlePetFauna = useCallback(
    (animal) => {
      if (!animal) return;
      sound.playPop(680);
      const reaction =
        animal.species === "duck"
          ? "Quack! Happy waddle!"
          : animal.species === "carabao"
          ? "Gentle rumble! Loves the ear scratch!"
          : "Happy wagging tail!";
      showToast(`You petted ${animal.name}! ${reaction}`);
    },
    [showToast]
  );

  useEffect(() => {
    const onResize = () =>
      setIsMobileViewport(
        window.innerWidth <= 768 || (window.innerWidth <= 960 && window.innerHeight <= 500)
      );
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    setMobileTemplateOpen(false);
  }, [activeTab]);

  useEffect(() => {
    setPendingTouchPlace(null);
    setPendingTouchDemolish(null);
    setPlacementPreview(null);
  }, [tool, activeTab, uiMode]);

  const enterLiveMode = useCallback(() => {
    setUiMode("live");
    setTool("select");
    setSelectedItem(null);
    setMobileTemplateOpen(false);
    sound.playPop(420);
  }, []);

  const enterBuildMode = useCallback(() => {
    setUiMode("build");
    sound.playPop(500);
  }, []);

  const cycleVisualStyle = () => {
    const idx = VISUAL_STYLES.findIndex((s) => s.id === visualStyle);
    const next = VISUAL_STYLES[(idx + 1) % VISUAL_STYLES.length];
    setVisualStyle(next.id);
    showToast(`Graphics: ${next.label}`);
    sound.playPop(520);
  };

  const cycleLensMode = () => {
    const idx = LENS_MODES.findIndex((l) => l.id === overlayMode);
    const next = LENS_MODES[(idx + 1) % LENS_MODES.length];
    setOverlayMode(next.id);
    sound.playUiTick();
    showToast(
      next.id === "none"
        ? "Data Lens: Off"
        : next.id === "elevation"
        ? "Lens: Elevation & Flood Risk"
        : next.id === "defense"
        ? "Lens: Defense Coverage"
        : "Lens: Hydro Flow & Vulnerability"
    );
  };

  const toggleAllFloodgates = () => {
    const gates = elementsRef.current.filter((el) => el.kind === "floodgate");
    if (!gates.length) return;
    pushUndo();
    const shouldOpen = gates.some((g) => !g.gateOpen);
    setElements((prev) =>
      prev.map((el) => (el.kind === "floodgate" ? { ...el, gateOpen: shouldOpen } : el))
    );
    sound.playGateToggle(shouldOpen);
    showToast(shouldOpen ? `Opened ${gates.length} floodgate(s)` : `Closed ${gates.length} floodgate(s)`);
  };

  const takePostcardSnapshot = () => {
    if (!snapshotRef.current) return;
    const downloadUrl = (href) => {
      const a = document.createElement("a");
      a.href = href;
      a.download = `habagat-${activePresetKey}-${timeOfDay}.png`;
      a.click();
      sound.playPop(620);
      showToast(postcardFrame ? "Saved polaroid barangay postcard!" : "Saved barangay postcard!");
    };
    try {
      const rawUrl = snapshotRef.current();
      if (!postcardFrame) {
        downloadUrl(rawUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const pad = 28;
        const bot = 68;
        const c = document.createElement("canvas");
        c.width = img.width + pad * 2;
        c.height = img.height + pad + bot;
        const ctx = c.getContext("2d");
        if (!ctx) {
          downloadUrl(rawUrl);
          return;
        }
        ctx.fillStyle = "#FAF5EC";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, pad, pad);
        ctx.strokeStyle = "#DED3C1";
        ctx.lineWidth = 2;
        ctx.strokeRect(pad, pad, img.width, img.height);
        const brgyName = BARANGAYS[activePresetKey]?.name || "Barangay";
        const moodLbl = timeOfDay.charAt(0).toUpperCase() + timeOfDay.slice(1);
        const liveM = computeBarangayMetrics(housesRef.current, elementsRef.current, statsRef.current);
        ctx.fillStyle = "#4A3C34";
        ctx.font = "700 22px Georgia, serif";
        ctx.fillText(`${brgyName}  ·  ${moodLbl}  ·  Pop ${liveM.population}  ·  Morale ${liveM.morale}%`, pad + 6, c.height - 26);
        downloadUrl(c.toDataURL("image/png"));
      };
      img.onerror = () => downloadUrl(rawUrl);
      img.src = rawUrl;
    } catch {
      showToast("Could not export snapshot in this browser.");
    }
  };

  const exportClusterJson = () => {
    persistCurrentBarangay(activeKeyRef.current);
    const payload = { ...clusterStoreRef.current, blueprints: userBlueprints };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "habagat-barangay-cluster.json";
    a.click();
    URL.revokeObjectURL(url);
    sound.playUiTick();
    showToast("Exported 4-barangay save file!");
  };

  const importClusterJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== "object" || !parsed.barangays) {
          showToast("Invalid save file format.");
          return;
        }
        isSharedPreviewRef.current = false;
        clusterStoreRef.current = parsed;
        saveClusterStore(parsed);
        if (Array.isArray(parsed.blueprints)) {
          const validBps = parsed.blueprints
            .filter((bp) => bp && typeof bp === "object" && bp.recipe && bp.recipe.style)
            .slice(0, 24);
          setUserBlueprints(validBps);
          saveUserBlueprints(validBps);
        }
        const key = parsed.lastKey && PRESETS[parsed.lastKey] ? parsed.lastKey : activeKeyRef.current;
        const loaded = restoreBarangayFromRecord(key, parsed.barangays[key]);
        sim.current = loaded.sim;
        nextIdRef.current = Math.max(nextIdRef.current, maxNumericId(loaded.houses, loaded.elements) + 1);
        resetTransientState(loaded.houses.length);
        setActivePresetKey(key);
        setHouses(loaded.houses);
        setElements(loaded.elements);
        setBudget(loaded.budget);
        setCompletedSignals(loaded.completedSignals);
        setClaimedQuests(loaded.claimedQuests || []);
        setTerrainVersion((v) => v + 1);
        setMapEpoch((ep) => ep + 1);
        setShowClusterModal(false);
        sound.playFanfare();
        showToast("Imported barangay cluster save!");
      } catch {
        showToast("Could not read save JSON.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const stepResidentSelection = useCallback((dir) => {
    if (!residentProfiles.length) return;
    const curIdx = residentProfiles.findIndex((r) => r.id === selectedItem?.id);
    const nextIdx = curIdx === -1 ? 0 : (curIdx + dir + residentProfiles.length) % residentProfiles.length;
    const next = residentProfiles[nextIdx];
    setSelectedItem({ kind: "resident", id: next.id });
    if (followResidentId) setFollowResidentId(next.id);
    sound.playUiTick();
  }, [residentProfiles, selectedItem?.id, followResidentId]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      const k = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && k === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && k === "y") {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (k === "l") {
        cycleLensMode();
      } else if (k === "g") {
        setAutoFaceStreet((v) => {
          const next = !v;
          showToast(next ? "Auto-Face Street: ON" : "Auto-Face Street: OFF");
          return next;
        });
        sound.playUiTick();
      } else if (k === "h") {
        setPhotoMode((pm) => !pm);
      } else if (k === "r") {
        if (isBuildingTool && !placementPreviewRef.current?.isDragging) {
          setAutoFaceStreet(false);
          const baseRot = placementPreviewRef.current?.effRot ?? templateHouse.rotation ?? 0;
          const nextRot = (Math.round(baseRot / 45) * 45 + 45) % 360;
          setTemplateHouse((prev) => ({ ...prev, rotation: nextRot }));
          setPlacementPreview((p) => (p ? { ...p, effRot: nextRot, autoFaced: false } : p));
          sound.playPop(460);
        } else if (isElementTool && !placementPreviewRef.current?.isDragging) {
          setAutoFaceStreet(false);
          const baseRot = placementPreviewRef.current?.effRot ?? templateElement.rotation ?? 0;
          const nextRot = (Math.round(baseRot / 45) * 45 + 45) % 360;
          setTemplateElement((prev) => ({ ...prev, rotation: nextRot }));
          setPlacementPreview((p) => (p ? { ...p, effRot: nextRot, autoFaced: false } : p));
          sound.playPop(460);
        } else if (selectedHouseObj || selectedElementObj) {
          handlePanelRotate(45);
        }
      } else if (k === "x") {
        if (document.activeElement instanceof HTMLElement && document.activeElement.tagName === "BUTTON") {
          document.activeElement.blur();
        }
        if (toolRef.current === "demolish") {
          setTool("select");
          setActiveTab("select");
        } else {
          setUiMode("build");
          setActiveTab("terrain");
          setSelectedItem(null);
          setTool("demolish");
        }
        sound.playPop(340);
      } else if (k === "[" && activeTab === "terrain") {
        if (document.activeElement instanceof HTMLElement && document.activeElement.tagName === "BUTTON") {
          document.activeElement.blur();
        }
        setBrushRadius((r) => Math.max(1, r - 1));
        sound.playUiTick();
      } else if (k === "]" && activeTab === "terrain") {
        if (document.activeElement instanceof HTMLElement && document.activeElement.tagName === "BUTTON") {
          document.activeElement.blur();
        }
        setBrushRadius((r) => Math.min(7, r + 1));
        sound.playUiTick();
      } else if (k === "b") {
        if (uiMode === "build") enterLiveMode();
        else enterBuildMode();
      } else if (k === "i" && (selectedHouseObj || selectedElementObj)) {
        handlePanelClone();
      } else if (k === "v" || k === "escape") {
        setTool("select");
        setActiveTab("select");
        setPendingTouchPlace(null);
        setPendingTouchDemolish(null);
        if (k === "escape") {
          setSelectedItem(null);
          setFollowResidentId(null);
          setPhotoMode(false);
          setActivePopover(null);
          setShowGuideModal(false);
        }
      } else if ((k === "delete" || k === "backspace") && (selectedHouseObj || selectedElementObj)) {
        e.preventDefault();
        handlePanelDemolish();
      } else if (e.code === "Space") {
        e.preventDefault();
        setRunning((r) => !r);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    uiMode,
    activeTab,
    enterLiveMode,
    enterBuildMode,
    selectedHouseObj,
    selectedElementObj,
    isBuildingTool,
    isElementTool,
    overlayMode,
    handleUndo,
    handleRedo,
    handlePanelRotate,
    handlePanelClone,
    handlePanelDemolish,
    showToast,
  ]);

  useEffect(() => {
    if (!activePopover) return undefined;
    const onPointerDown = (e) => {
      if (!e.target?.closest?.(".popover-anchor")) {
        setActivePopover(null);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [activePopover]);

  const togglePopover = (name) => {
    setActivePopover((cur) => (cur === name ? null : name));
    sound.playUiTick();
  };

  const triggerSignal = useCallback((sig) => {
    setActiveSignalId(sig.id);
    setRain(sig.rain);
    setStorm(sig.storm);
    sound.setStorm(sig.storm);
    if (sim.current) {
      sim.current.surgeTicks = sig.surge || 0;
    }
    if (sig.duration > 0) {
      signalRef.current = {
        id: sig.id,
        remaining: sig.duration,
        duration: sig.duration,
        startHouses: housesRef.current.length,
        peakWater: 0,
        peakFlooded: 0,
        peakStilted: 0,
        peakSheltered: 0,
      };
      setSignalRemaining(sig.duration);
      showToast(`${sig.label}: ${sig.desc}`);
    } else {
      signalRef.current = {
        id: "calm",
        remaining: 0,
        duration: 0,
        startHouses: 0,
        peakWater: 0,
        peakFlooded: 0,
        peakStilted: 0,
        peakSheltered: 0,
      };
      setSignalRemaining(0);
    }
  }, [showToast]);

  const generateShareLink = () => {
    const S = sim.current;
    const exportData = {
      preset: activePresetKey,
      houses,
      elements,
      rain,
      storm,
      signalId: activeSignalId,
      timeOfDay,
    };
    if (S) {
      const base = buildInitialBarangay(activePresetKey).sim;
      let elevChanged = false;
      for (let i = 0; i < S.elev.length; i++) {
        if (Math.abs(S.elev[i] - base.elev[i]) > 0.005) { elevChanged = true; break; }
      }
      if (elevChanged) exportData.elev = encodeTypedArray(S.elev);
      const arrDiff = (a, b) => {
        if (!a || !b || a.length !== b.length) return false;
        for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return true;
        return false;
      };
      if (S.pave && arrDiff(S.pave, base.pave)) exportData.pave = encodeTypedArray(S.pave);
      if (S.mang && arrDiff(S.mang, base.mang)) {
        exportData.mang = encodeTypedArray(S.mang);
        exportData.absorb = encodeTypedArray(S.absorb);
      }
      if (S.drn && arrDiff(S.drn, base.drn)) {
        exportData.drn = encodeTypedArray(S.drn);
        exportData.drain = encodeTypedArray(S.drain);
      }
    }
    const hash = encodeUtf8Base64(JSON.stringify(exportData));
    const url = `${window.location.origin}${window.location.pathname}#map=${hash}`;
    setShareUrl(url);
    setShowShareModal(true);
    setCopied(false);
  };

  const copyToClipboard = () => {
    navigator.clipboard?.writeText(shareUrl);
    setCopied(true);
  };

  const ghostSpec = useMemo(() => {
    if (uiMode !== "build") return null;
    if (tool.startsWith("build:")) return { kind: "house", data: templateHouse };
    if (tool.startsWith("elem:")) return { kind: "element", data: templateElement };
    return null;
  }, [uiMode, tool, templateHouse, templateElement]);

  const metrics = useMemo(
    () =>
      computeBarangayMetrics(houses, elements, {
        mangroveCount: stats.mangroveCount,
        floodedHouses: stats.floodedHouses,
        stiltProtectedHouses: stats.stiltProtectedHouses,
      }),
    [houses, elements, stats.mangroveCount, stats.floodedHouses, stats.stiltProtectedHouses]
  );

  const quests = useMemo(
    () =>
      evaluateQuests({
        houses,
        elements,
        sim: sim.current,
        stats: { mangroveCount: stats.mangroveCount },
        metrics,
        completedSignals,
        claimedQuests,
        presetKey: activePresetKey,
      }),
    [houses, elements, stats.mangroveCount, metrics, completedSignals, claimedQuests, activePresetKey, terrainVersion]
  );
  const readyQuestCount = quests.filter((q) => q.done && !q.claimed).length;
  const claimedCount = quests.filter((q) => q.claimed).length;

  const activeChapter = useMemo(() => {
    for (const ch of [1, 2, 3]) {
      if (quests.some((q) => !q.isDirective && q.chapter === ch && !q.claimed)) return ch;
    }
    return 3;
  }, [quests]);

  const visibleTasks = useMemo(() => {
    const unclaimed = quests.filter((q) => !q.claimed);
    const ready = unclaimed.filter((q) => q.done);
    const directives = unclaimed.filter((q) => q.isDirective && !q.done);
    const chapterTasks = unclaimed.filter((q) => !q.isDirective && !q.done && q.chapter === activeChapter);
    const laterTasks = unclaimed.filter((q) => !q.isDirective && !q.done && q.chapter > activeChapter);
    return [...ready, ...directives, ...chapterTasks, ...laterTasks].slice(0, 3);
  }, [quests, activeChapter]);

  const displayMorale = Math.max(0, Math.min(100, metrics.morale + dispatchMoraleBonus + (fiestaActive ? 8 : 0)));

  const startFiesta = useCallback(
    (msg) => {
      if (fiestaTimerRef.current) clearTimeout(fiestaTimerRef.current);
      setFiestaActive(true);
      sound.playFanfare();
      showToast(msg || "Barangay Fiesta! Confetti bursts & +8% morale for 25s!");
      fiestaTimerRef.current = window.setTimeout(() => {
        setFiestaActive(false);
        fiestaTimerRef.current = null;
      }, 25000);
    },
    [showToast]
  );

  const toggleFiesta = useCallback(() => {
    if (fiestaActive) {
      if (fiestaTimerRef.current) clearTimeout(fiestaTimerRef.current);
      fiestaTimerRef.current = null;
      setFiestaActive(false);
      sound.playUiTick();
      showToast("Fiesta wrapped up — back to quiet coastal calm.");
    } else {
      startFiesta();
    }
  }, [fiestaActive, showToast, startFiesta]);

  useEffect(() => {
    for (const q of quests) {
      if (q.done && !q.claimed && !notifiedQuestsRef.current.has(q.id)) {
        notifiedQuestsRef.current.add(q.id);
        showToast(`Goal ready: "${q.title}" — click Claim for +₱${q.reward.toLocaleString()}!`);
        break;
      }
    }
  }, [quests, showToast]);

  const claimQuest = useCallback(
    (q) => {
      if (!q || !q.done || q.claimed) return;
      isSharedPreviewRef.current = false;
      setClaimedQuests((prev) => (prev.includes(q.id) ? prev : [...prev, q.id]));
      applyPermanentBudgetDelta(q.reward);
      if (q.isDirective) {
        startFiesta(`Directive complete: "${q.title}" · +₱${q.reward.toLocaleString()} & Barangay Fiesta!`);
      } else {
        sound.playFanfare();
        showToast(`Claimed "${q.title}" · +₱${q.reward.toLocaleString()}!`);
      }
    },
    [applyPermanentBudgetDelta, showToast, startFiesta]
  );

  const readiness = useMemo(
    () =>
      computeFloodReadiness({
        houses,
        elements,
        sim: sim.current,
        stats: { mangroveCount: stats.mangroveCount, floodedHouses: stats.floodedHouses },
        metrics,
      }),
    [houses, elements, stats.mangroveCount, stats.floodedHouses, metrics, terrainVersion]
  );

  const rating = useMemo(
    () =>
      computeBarangayRating({
        houses,
        stats: { floodedHouses: stats.floodedHouses },
        metrics: { ...metrics, morale: displayMorale },
        readiness,
        completedSignals,
        claimedCount,
        totalQuests: quests.length,
      }),
    [houses, stats.floodedHouses, metrics, displayMorale, readiness, completedSignals, claimedCount, quests.length]
  );

  const openNextDispatch = useCallback(() => {
    if (activeDispatch) {
      setActiveDispatch(null);
      sound.playUiTick();
      return;
    }
    const next = BARANGAY_DISPATCHES[dispatchIdxRef.current % BARANGAY_DISPATCHES.length];
    dispatchIdxRef.current += 1;
    setActiveDispatch(next);
    sound.playPop(540);
  }, [activeDispatch]);

  useEffect(() => {
    if (storm || photoMode || activeDispatch || showQuestsModal || showClusterModal || showShareModal || showGuideModal) return undefined;
    const id = window.setInterval(() => {
      if (stormRef.current) return;
      const next = BARANGAY_DISPATCHES[dispatchIdxRef.current % BARANGAY_DISPATCHES.length];
      dispatchIdxRef.current += 1;
      setActiveDispatch(next);
      sound.playPop(520);
    }, 75000);
    return () => window.clearInterval(id);
  }, [storm, photoMode, activeDispatch, showQuestsModal, showClusterModal, showShareModal, showGuideModal]);

  const handleDispatchChoice = useCallback(
    (choice) => {
      if (!choice) return;
      if (choice.budgetDelta && (!sandboxMode || choice.budgetDelta > 0)) {
        isSharedPreviewRef.current = false;
        applyPermanentBudgetDelta(choice.budgetDelta);
      }
      if (choice.moraleDelta) {
        setDispatchMoraleBonus((m) => Math.max(-10, Math.min(15, m + choice.moraleDelta)));
      }
      const act = choice.action;
      let extraMsg = "";
      if (act === "fiesta") {
        startFiesta();
      } else if (act === "sunset_fiesta") {
        setTimeOfDay("sunset");
        startFiesta("Golden Hour Fiesta! Sunset glow & confetti for 25s!");
      } else if (act === "spot_risk") {
        handleSpotRisk();
      } else if (act === "lens_flow") {
        setOverlayMode("flow");
      } else if (act === "open_readiness") {
        setQuestsModalTab("advisor");
        setShowQuestsModal(true);
      } else if (act === "equip_panaderya") {
        setUiMode("build");
        setActiveTab("build");
        setBuildSubTab("catalog");
        setBuildCategory("homes");
        setSelectedItem(null);
        setTemplateHouse(createDefaultHouse("panaderya", 0, 0, 0));
        setTool("build:panaderya");
        extraMsg = " · Equipped Pandesal Panaderya";
      } else if (act === "equip_evac") {
        setUiMode("build");
        setActiveTab("build");
        setBuildSubTab("catalog");
        setBuildCategory("civic");
        setSelectedItem(null);
        setTemplateHouse(createDefaultHouse("evac_gym", 0, 0, 0));
        setTool("build:evac_gym");
        extraMsg = " · Equipped Evac Gym";
      } else if (act === "equip_bioswale") {
        setUiMode("build");
        setActiveTab("terrain");
        setSelectedItem(null);
        setBrushMode("spline");
        setTool("bioswale");
        extraMsg = " · Equipped Bioswale Spline";
      } else if (act === "equip_road") {
        setUiMode("build");
        setActiveTab("terrain");
        setSelectedItem(null);
        setBrushMode("spline");
        setTool("road");
        extraMsg = " · Equipped Road Spline";
      } else if (act === "plant_mangroves" && sim.current) {
        const S = sim.current;
        const spots = [];
        for (let gy = 4; gy < H - 4 && spots.length < 3; gy += 3) {
          for (let gx = 4; gx < W - 4 && spots.length < 3; gx += 4) {
            const idx = gy * W + gx;
            if (S.elev[idx] > 0.05 && S.elev[idx] < 0.75 && S.pave[idx] === 0 && !S.mang[idx]) {
              spots.push([gx, gy]);
            }
          }
        }
        if (spots.length > 0) {
          pushUndo();
          for (const [gx, gy] of spots) simPaint(S, "mangrove", gx, gy, 1);
          setTerrainVersion((v) => v + 1);
          sound.playPlant();
          extraMsg = ` · Planted ${spots.length} shoreline mangroves!`;
        } else {
          extraMsg = " · Shore already lush!";
        }
      } else {
        sound.playBuild();
      }
      setActiveDispatch(null);
      if (act !== "fiesta" && act !== "sunset_fiesta") {
        showToast(`${choice.label} (${choice.rewardText})${extraMsg}`);
      }
    },
    [applyPermanentBudgetDelta, handleSpotRisk, pushUndo, sandboxMode, showToast, startFiesta]
  );

  const handleQuestAction = useCallback(
    (q) => {
      const act = q?.action;
      if (!act) return;
      sound.playUiTick();
      if (act.type === "equip_elem") {
        setUiMode("build");
        setActiveTab("defense");
        setDefenseCategory(act.category || "all");
        setSelectedItem(null);
        setTemplateElement(createDefaultElement(act.kind, 0, 0, 0));
        setTool(`elem:${act.kind}`);
        showToast(`Equipped ${ELEMENT_CATALOG[act.kind]?.label || act.kind} — click map to place!`);
      } else if (act.type === "equip_build") {
        setUiMode("build");
        setActiveTab("build");
        setBuildSubTab("catalog");
        setBuildCategory(act.category || "all");
        setSelectedItem(null);
        setTemplateHouse(createDefaultHouse(act.style, 0, 0, 0));
        setTool(`build:${act.style}`);
        showToast(`Equipped ${BUILDING_CATALOG[act.style]?.label || act.style} — click land to place!`);
      } else if (act.type === "equip_terrain") {
        setUiMode("build");
        setActiveTab("terrain");
        setSelectedItem(null);
        if (act.spline) setBrushMode("spline");
        setTool(act.tool);
        showToast(`Equipped ${act.tool} (${act.spline ? "Spline" : "Brush"}) — drag across land!`);
      } else if (act.type === "spot_risk") {
        handleSpotRisk();
      } else if (act.type === "start_signal") {
        if (readiness.overallScore < 55) {
          setQuestsModalTab("advisor");
          setShowQuestsModal(true);
          showToast("Tip: Review Readiness Check or click S1/S2 below to test storm defenses!");
        } else {
          const sig = TYPHOON_SIGNALS.find((s) => s.id === act.signalId);
          if (sig) triggerSignal(sig);
        }
      }
    },
    [handleSpotRisk, readiness.overallScore, showToast, triggerSignal]
  );

  const handleResidentStats = useCallback((next) => {
    if (!next) return;
    setResidentStats((prev) =>
      prev.evacuating === next.evacuating &&
      prev.sheltered === next.sheltered &&
      prev.total === next.total
        ? prev
        : next
    );
  }, []);

  const handleSelectItem = useCallback((item) => {
    setSelectedItem(item);
    if (!item || item.kind !== "resident") setFollowResidentId(null);
  }, []);

  const handleTouchPreview = useCallback((hit) => {
    setPendingTouchPlace(hit);
    sound.playUiTick();
  }, []);

  const handleTouchDemolishPreview = useCallback((picked) => {
    setPendingTouchDemolish(picked);
    if (picked) sound.playUiTick();
  }, []);

  const handleStopFollow = useCallback(() => setFollowResidentId(null), []);

  const handlePanelClose = useCallback(() => {
    if (isMobileViewport && panelState?.mode === "template") {
      setMobileTemplateOpen(false);
      return;
    }
    setSelectedItem(null);
    if (isBuildingTool || isElementTool) {
      setTool("select");
      setActiveTab("select");
    }
  }, [isMobileViewport, panelState?.mode, isBuildingTool, isElementTool]);

  const handleToggleFollowSelected = useCallback(() => {
    if (!selectedResidentProfile) return;
    setFollowResidentId((cur) => (cur === selectedResidentProfile.id ? null : selectedResidentProfile.id));
  }, [selectedResidentProfile]);

  const handleFocusResHome = useCallback((house) => {
    setFollowResidentId(null);
    setFocusTarget({ x: house.x, y: house.y, nonce: Date.now() });
    sound.playUiTick();
  }, []);

  const handleResPrev = useCallback(() => stepResidentSelection(-1), [stepResidentSelection]);
  const handleResNext = useCallback(() => stepResidentSelection(1), [stepResidentSelection]);
  const handleResClose = useCallback(() => {
    setSelectedItem(null);
    setFollowResidentId(null);
  }, []);

  const handleHoverCell = useCallback((gx, gy) => {
    const now = performance.now();
    if (now - lastHoverRef.current < 90) return;
    lastHoverRef.current = now;
    const S = sim.current;
    if (!S || gx < 0 || gx >= W || gy < 0 || gy >= H) {
      setHoverInfo(null);
      return;
    }
    const idx = gy * W + gx;
    const elev = S.elev[idx] || 0;
    const water = S.water[idx] || 0;
    const pave = S.pave[idx] || 0;
    const mang = S.mang[idx] || 0;
    const drn = S.drn[idx] || 0;
    let label = "Meadow";
    if (elev < -0.15) label = water > 0.05 || elev < SEA_LEVEL ? "Waterway" : "Shoreline";
    else if (mang) label = "Mangrove";
    else if (drn) label = "Drain";
    else if (pave === 3) label = "Cobble Plaza";
    else if (pave === 2) label = "Bioswale";
    else if (pave === 1) label = "Asphalt Lane";
    else if (elev < 0.25) label = "Beach";
    setHoverInfo({ gx, gy, elev, water, label });
  }, []);

  useEffect(() => {
    if (!storm) return undefined;
    const id = window.setInterval(() => {
      sound.playThunder();
    }, 11000);
    return () => window.clearInterval(id);
  }, [storm]);

  const threatLabel =
    stats.floodedHouses > 3 || stats.flooded > 400
      ? "Critical"
      : stats.floodedHouses > 0 || stats.flooded > 100
      ? "Rising"
      : "Dry";

  const threatColor =
    stats.floodedHouses > 3 || stats.flooded > 400
      ? "#D9533D"
      : stats.floodedHouses > 0 || stats.flooded > 100
      ? "#C98718"
      : "#558B58";

  const currentStyleLabel = VISUAL_STYLES.find((s) => s.id === visualStyle)?.label || "Crisp Diorama";
  const currentLensLabel = LENS_MODES.find((l) => l.id === overlayMode)?.label || "Lens";
  const hasFloodgates = elements.some((el) => el.kind === "floodgate");
  const activeSigSpec = signalRemaining > 0 && activeSignalId !== "calm"
    ? TYPHOON_SIGNALS.find((t) => t.id === activeSignalId) || null
    : null;
  const sigProgressPct = activeSigSpec && activeSigSpec.duration > 0
    ? Math.max(0, Math.min(100, ((activeSigSpec.duration - signalRemaining) / activeSigSpec.duration) * 100))
    : 0;
  const viewportClass = `game-viewport ${storm ? "hud-card-storm" : timeOfDay === "night" ? "hud-card-night" : ""}`;

  const selectedResHome = selectedResidentProfile?.homeId
    ? houses.find((h) => h.id === selectedResidentProfile.homeId) || null
    : null;
  const selectedResHomeWater = selectedResHome && sim.current
    ? sim.current.water[Math.max(0, Math.min(H - 1, Math.floor(selectedResHome.y))) * W + Math.max(0, Math.min(W - 1, Math.floor(selectedResHome.x)))] || 0
    : 0;
  const selectedResHomeClear = selectedResHome
    ? 0.08 + (selectedResHome.stilts || 0) * 0.3 + (selectedResHome.addons?.includes("boat") ? 0.25 : 0)
    : 0.08;
  const selectedResHomeDry = selectedResHome ? selectedResHomeWater <= selectedResHomeClear : true;
  const selectedResHomeStilted = selectedResHome ? (selectedResHome.stilts || 0) >= 2 : false;
  const selectedResHomeFlooded = selectedResHome ? selectedResHomeWater > selectedResHomeClear : false;
  const resCardContext = useMemo(
    () => ({
      storm,
      rain,
      timeOfDay,
      morale: metrics.morale,
      homeDry: selectedResHomeDry,
      homeStilted: selectedResHomeStilted,
      homeFlooded: selectedResHomeFlooded,
    }),
    [storm, rain, timeOfDay, metrics.morale, selectedResHomeDry, selectedResHomeStilted, selectedResHomeFlooded]
  );

  return (
    <div className={viewportClass}>
      <ThreeCanvas
        simRef={sim}
        tool={tool}
        storm={storm}
        rain={rain}
        timeOfDay={timeOfDay}
        visualStyle={visualStyle}
        overlayMode={overlayMode}
        sunAzimuth={sunAzimuth}
        cameraFov={cameraFov}
        tiltShift={tiltShift}
        fiestaActive={fiestaActive}
        brushRadius={brushRadius}
        brushMode={brushMode}
        autoFaceStreet={autoFaceStreet}
        cameraPreset={cameraPreset}
        onPaint={handlePaint}
        onHoverCell={handleHoverCell}
        onCommitPath={handleCommitPath}
        onSelect={handleSelectItem}
        onMoveSelected={handleMoveSelected}
        onPlaceItem={handlePlaceItem}
        onPlacementPreview={setPlacementPreview}
        pendingTouchPlacement={pendingTouchPlace}
        onTouchPreview={handleTouchPreview}
        onVehicleClick={handleVehicleClick}
        sandboxMode={sandboxMode}
        budget={budget}
        onResidentStats={handleResidentStats}
        onResidentInspect={setResidentInspect}
        onPetFauna={handlePetFauna}
        onStrokeStart={pushUndo}
        onDragEnd={handleDragEnd}
        onWallChainEnd={handleWallChainEnd}
        onStopFollow={handleStopFollow}
        onDemolishItem={handleDemolishItem}
        pendingTouchDemolish={pendingTouchDemolish}
        onTouchDemolishPreview={handleTouchDemolishPreview}
        selectedItem={selectedItem}
        ghostSpec={ghostSpec}
        houses={houses}
        elements={elements}
        residentProfiles={residentProfiles}
        followResidentId={followResidentId}
        focusTarget={focusTarget}
        snapshotRef={snapshotRef}
        presetType={activePresetKey}
        mapEpoch={mapEpoch}
      />

      {toast && !photoMode && (
        <div id="habagat-toast" className="toast-banner">
          <Icons.Sparkles style={{ width: 13, height: 13, color: "#E9B44C" }} />
          <span>{toast}</span>
        </div>
      )}

      {photoMode && (
        <div id="photo-mode-bar" className="para-card hud-interactive photo-mode-bar">
          <div className="photo-studio-group">
            <button
              id="photo-mood-day"
              type="button"
              className={`paper-pill ${timeOfDay === "day" ? "active" : ""}`}
              style={{ padding: "3px 7px", fontSize: 10.5 }}
              onClick={() => setTimeOfDay("day")}
              title="Daylight"
            >
              <Icons.Sun style={{ width: 12, height: 12 }} />
            </button>
            <button
              id="photo-mood-sunset"
              type="button"
              className={`paper-pill ${timeOfDay === "sunset" ? "active" : ""}`}
              style={{ padding: "3px 7px", fontSize: 10.5 }}
              onClick={() => setTimeOfDay("sunset")}
              title="Golden Sunset"
            >
              <Icons.Sunset style={{ width: 12, height: 12 }} />
            </button>
            <button
              id="photo-mood-night"
              type="button"
              className={`paper-pill ${timeOfDay === "night" ? "active" : ""}`}
              style={{ padding: "3px 7px", fontSize: 10.5 }}
              onClick={() => setTimeOfDay("night")}
              title="Night Lights"
            >
              <Icons.Moon style={{ width: 12, height: 12 }} />
            </button>
          </div>
          <span className="photo-studio-sep" />
          <label className="photo-studio-group" htmlFor="photo-sun-slider">
            <span>Sun</span>
            <input
              id="photo-sun-slider"
              type="range"
              min="0"
              max="360"
              step="5"
              value={sunAzimuth}
              onChange={(e) => setSunAzimuth(+e.target.value)}
              className="para-slider"
              style={{ width: 70 }}
            />
          </label>
          <label className="photo-studio-group" htmlFor="photo-fov-slider">
            <span>FOV {cameraFov}°</span>
            <input
              id="photo-fov-slider"
              type="range"
              min="26"
              max="58"
              step="1"
              value={cameraFov}
              onChange={(e) => setCameraFov(+e.target.value)}
              className="para-slider"
              style={{ width: 64 }}
            />
          </label>
          <span className="photo-studio-sep" />
          <button
            id="photo-tilt-btn"
            type="button"
            className={`paper-pill ${tiltShift ? "active" : ""}`}
            style={{ padding: "4px 9px", fontSize: 10.5 }}
            onClick={() => setTiltShift((v) => !v)}
            title="Toggle miniature diorama tilt-shift blur"
          >
            <Icons.Aperture style={{ width: 12, height: 12 }} />
            Tilt-Shift
          </button>
          <button
            id="photo-frame-btn"
            type="button"
            className={`paper-pill ${postcardFrame ? "active" : ""}`}
            style={{ padding: "4px 9px", fontSize: 10.5 }}
            onClick={() => setPostcardFrame((v) => !v)}
            title="Stamp warm oat-paper Polaroid frame on export"
          >
            Frame
          </button>
          <span className="photo-studio-sep" />
          <button
            id="photo-export-btn"
            type="button"
            className="paper-pill active"
            style={{ padding: "4px 10px", fontSize: 10.5 }}
            onClick={takePostcardSnapshot}
          >
            <Icons.Camera style={{ width: 12, height: 12 }} />
            Save Postcard
          </button>
          <button
            id="photo-exit-btn"
            type="button"
            className="paper-pill"
            style={{ padding: "4px 9px", fontSize: 10.5 }}
            onClick={() => setPhotoMode(false)}
          >
            Exit (H)
          </button>
        </div>
      )}

      {!photoMode && (
      <div className="hud-overlay">
        <div className="hud-top-stack">
        {/* ── GROUP 1 & 2 (Top-Left): Unified Barangay Status + Focused Next Goal ── */}
        <div className="corner-top-left hud-interactive">
          <div className="para-card barangay-status-card">
            <div className="status-header-row">
              <div className="popover-anchor">
                <button
                  id="btn-barangay-picker"
                  type="button"
                  className={`barangay-picker-btn ${activePopover === "barangay" ? "active" : ""}`}
                  onClick={() => togglePopover("barangay")}
                  title="Switch between all 4 barangay scenarios & saves"
                >
                  <span className="brand-badge sm">
                    <Icons.Home style={{ width: 13, height: 13 }} />
                  </span>
                  <span className="picker-text-col">
                    <span className="picker-kicker">BARANGAY</span>
                    <span className="picker-name">
                      <span className="brgy-lbl-full">{BARANGAYS[activePresetKey]?.name || "Brgy. Dalampasigan"}</span>
                      <span className="brgy-lbl-short">{BARANGAYS[activePresetKey]?.shortName || "Dalampasigan"}</span>
                    </span>
                  </span>
                  <Icons.ChevronDown
                    style={{
                      width: 13,
                      height: 13,
                      color: "var(--ink-muted)",
                      transform: activePopover === "barangay" ? "rotate(180deg)" : "none",
                      transition: "transform 150ms ease",
                      flexShrink: 0,
                    }}
                  />
                </button>

                {activePopover === "barangay" && (
                  <div id="popover-barangay" className="para-card hud-popover barangay-popover">
                    <div className="popover-section-lbl">SWITCH BARANGAY SCENARIO</div>
                    <div className="popover-opt-list">
                      {Object.values(BARANGAYS).map((b) => {
                        const isActive = activePresetKey === b.id;
                        const isDone = isActive
                          ? completedSignals.length > 0
                          : (clusterStoreRef.current.barangays?.[b.id]?.completedSignals?.length || 0) > 0;
                        return (
                          <button
                            key={b.id}
                            id={`barangay-btn-${b.id}`}
                            type="button"
                            className={`popover-opt-row ${isActive ? "active" : ""}`}
                            onClick={() => {
                              switchBarangay(b.id);
                              setActivePopover(null);
                            }}
                          >
                            <div className="popover-opt-text">
                              <span className="popover-opt-title">
                                {isDone && <span className="trophy-dot" />}
                                {b.name}
                              </span>
                              <span className="popover-opt-desc">{b.subtitle}</span>
                            </div>
                            {isActive && <Icons.Check style={{ width: 13, height: 13, flexShrink: 0 }} />}
                          </button>
                        );
                      })}
                    </div>
                    <div className="popover-divider" />
                    <button
                      id="btn-cluster"
                      type="button"
                      className="popover-menu-item"
                      onClick={() => {
                        persistCurrentBarangay(activeKeyRef.current);
                        setActivePopover(null);
                        setShowClusterModal(true);
                        sound.playUiTick();
                      }}
                    >
                      <Icons.Map style={{ width: 13, height: 13, color: "var(--accent-teal-deep)" }} />
                      <span>All 4 Saves, Export &amp; Import (.json)</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="status-pills-right">
                <button
                  id="btn-star-rank"
                  type="button"
                  className="paper-pill status-metric-pill"
                  onClick={() => {
                    setActivePopover(null);
                    setQuestsModalTab("rank");
                    setShowQuestsModal(true);
                    sound.playUiTick();
                  }}
                  title={`Barangay Star Rating: ${rating.stars.toFixed(1)}★ · ${rating.title}`}
                >
                  <Icons.Star style={{ width: 11, height: 11, color: "#D99A1E" }} />
                  <strong>{rating.stars.toFixed(1)}</strong>
                  <span className="pill-sublabel">Rank</span>
                </button>
                <button
                  id="mode-toggle-btn"
                  type="button"
                  className={`paper-pill status-metric-pill ${sandboxMode ? "mode-sandbox" : "mode-captain"}`}
                  onClick={() => {
                    setSandboxMode((m) => !m);
                    sound.playPop(520);
                  }}
                  title="Toggle Unlimited Sandbox vs Barangay Captain Budget Mode"
                >
                  <Icons.Coins style={{ width: 11, height: 11 }} />
                  <span>{sandboxMode ? "Sandbox ∞" : `₱${budget.toLocaleString()}`}</span>
                </button>
              </div>
            </div>

            <div className="vitals-well">
              <span className="vital-chip" title="Dry homes vs total placed homes">
                <Icons.Home style={{ width: 12, height: 12, color: stats.floodedHouses > 0 ? "#D9533D" : "#558B58" }} />
                <strong style={{ color: stats.floodedHouses > 0 ? "#D9533D" : "#558B58" }}>
                  {Math.max(0, houses.length - stats.floodedHouses)}/{houses.length}
                </strong>
                <span>{stats.floodedHouses > 0 ? "Dry!" : "Dry"}</span>
                {stats.stiltProtectedHouses > 0 && (
                  <span className="vital-lbl-full" style={{ color: "#2D7A73" }}>
                    · {stats.stiltProtectedHouses} Stilted
                  </span>
                )}
              </span>
              <button
                id="vitals-residents-btn"
                type="button"
                className="vital-chip vital-btn"
                title="Inspect named Kapitbahay residents"
                onClick={() => {
                  if (residentProfiles.length) {
                    setTool("select");
                    setActiveTab("select");
                    setSelectedItem({ kind: "resident", id: residentProfiles[0].id });
                    sound.playUiTick();
                  }
                }}
              >
                <Icons.Users style={{ width: 12, height: 12, color: "#6BA5CE" }} />
                <strong>{metrics.population}</strong>
                <span className="vital-lbl-full">Pop · {metrics.shelterCapacity} Shelter</span>
                <span className="vital-lbl-short">/{metrics.shelterCapacity} Cap</span>
                {residentStats.evacuating > 0 && (
                  <span>· evac {residentStats.sheltered}/{residentStats.evacuating}</span>
                )}
              </button>
              <span className="vital-chip" title="Community morale">
                <Icons.Smile style={{ width: 12, height: 12, color: fiestaActive ? "#E06D53" : "#C98718" }} />
                <strong>{displayMorale}%</strong>
                <span className="vital-lbl-full">Morale</span>
                {fiestaActive ? " 🎉" : ""}
              </span>
              <span className="vital-chip" title="Total surface floodwater volume">
                <Icons.Droplet style={{ width: 12, height: 12, color: "#5AA8A4" }} />
                <strong>{stats.water.toFixed(0)}m³</strong>
                <span className="vital-lbl-full">Water</span>
              </span>
            </div>
          </div>

          <div className="mobile-subbar">
          {!activeSigSpec && (
            <div id="task-tracker-card" className="para-card task-tracker-card">
              <div className="task-tracker-head">
                <span className="task-chapter-label">
                  <Icons.ClipboardCheck style={{ width: 13, height: 13, color: "var(--accent-teal-deep)", flexShrink: 0 }} />
                  <span className="group-tag">NEXT GOAL</span>
                  <span className="chapter-chip">Ch. {activeChapter}</span>
                </span>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
                  <button
                    id="btn-dispatch"
                    type="button"
                    className={`paper-pill task-head-pill ${activeDispatch ? "active" : ""}`}
                    onClick={openNextDispatch}
                    title="Open Kapitbahay neighbor request"
                  >
                    <Icons.Bell style={{ width: 11, height: 11, color: activeDispatch ? "#FFFFFF" : "var(--ink)" }} />
                    <span>Request</span>
                  </button>
                  <button
                    id="btn-quests"
                    type="button"
                    className="paper-pill task-head-pill"
                    onClick={() => {
                      setActivePopover(null);
                      setQuestsModalTab("goals");
                      setShowQuestsModal(true);
                      sound.playUiTick();
                    }}
                    title="View all Bayanihan Goals, Readiness Check & Star Rank"
                  >
                    {readyQuestCount > 0 && <span className="quest-ready-dot" />}
                    <Icons.Trophy style={{ width: 11, height: 11, color: "var(--accent-honey)" }} />
                    <span>{claimedCount}/{quests.length}</span>
                  </button>
                  <button
                    id="task-tracker-toggle"
                    type="button"
                    className="paper-pill task-head-pill"
                    style={{ padding: "2px 5px" }}
                    onClick={() => {
                      setClipboardOpen((o) => !o);
                      sound.playUiTick();
                    }}
                    title={clipboardOpen ? "Collapse Next Goal card" : "Expand Next Goal card"}
                  >
                    <Icons.ChevronDown
                      style={{
                        width: 11,
                        height: 11,
                        transform: clipboardOpen ? "rotate(180deg)" : "none",
                        transition: "transform 160ms ease",
                      }}
                    />
                  </button>
                </div>
              </div>

              {clipboardOpen && (
                <div className="task-tracker-list">
                  {visibleTasks.length === 0 ? (
                    <div className="task-item ready">
                      <div className="task-item-top">
                        <span className="task-item-title">All Goals Complete!</span>
                      </div>
                      <span className="task-item-desc">Host a Fiesta in Sky &amp; View or test Signal 4 below.</span>
                    </div>
                  ) : (
                    <>
                      {(showAllTasks ? visibleTasks : visibleTasks.slice(0, 1)).map((q) => (
                        <div
                          key={q.id}
                          id={`task-item-${q.id}`}
                          className={`task-item ${q.done ? "ready" : q.isDirective ? "directive" : ""}`}
                        >
                          <div className="task-item-top">
                            <span className="task-item-title">
                              {q.isDirective ? "★ " : ""}{q.title}
                            </span>
                            <span className="res-trait-pill" style={{ fontSize: 9, padding: "1px 5px", flexShrink: 0 }}>
                              +₱{q.reward.toLocaleString()}
                            </span>
                          </div>
                          <span className="task-item-desc">{q.desc}</span>
                          <div className="task-item-foot">
                            <div className="quest-progress" style={{ flex: 1, marginTop: 0, height: 5 }}>
                              <div
                                className="quest-progress-fill"
                                style={{
                                  width: `${q.pct}%`,
                                  background: q.done ? "var(--accent-sage)" : q.isDirective ? "var(--accent-teal)" : "var(--accent-honey)",
                                }}
                              />
                            </div>
                            {q.done ? (
                              <button
                                id={`task-claim-${q.id}`}
                                type="button"
                                className="quest-claim-btn"
                                style={{ padding: "2px 7px", fontSize: 9.5 }}
                                onClick={() => claimQuest(q)}
                              >
                                Claim
                              </button>
                            ) : q.action ? (
                              <button
                                id={`task-action-${q.id}`}
                                type="button"
                                className="task-action-btn"
                                onClick={() => handleQuestAction(q)}
                              >
                                {q.action.label}
                              </button>
                            ) : (
                              <span className="pm-hint" style={{ fontSize: 9 }}>{q.current}/{q.target}</span>
                            )}
                          </div>
                        </div>
                      ))}
                      {visibleTasks.length > 1 && (
                        <button
                          id="btn-more-tasks"
                          type="button"
                          className="task-more-toggle"
                          onClick={() => {
                            setShowAllTasks((v) => !v);
                            sound.playUiTick();
                          }}
                        >
                          {showAllTasks
                            ? "Show fewer goals ▴"
                            : `+ ${visibleTasks.length - 1} more chapter goal${visibleTasks.length - 1 === 1 ? "" : "s"} ▾`}
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          )}
          </div>

          {activeSigSpec && (
            <div id="typhoon-banner" className="para-card typhoon-banner">
              <div className="typhoon-banner-top">
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Icons.AlertTriangle style={{ width: 14, height: 14 }} />
                  {activeSigSpec.label} Active · {Math.ceil(signalRemaining / 60)}s left
                </span>
                <button
                  type="button"
                  className="paper-pill"
                  style={{ padding: "2px 8px", fontSize: 10 }}
                  onClick={() => triggerSignal(TYPHOON_SIGNALS[0])}
                >
                  End Storm
                </button>
              </div>
              <div className="typhoon-progress">
                <div className="typhoon-progress-fill" style={{ width: `${sigProgressPct}%` }} />
              </div>
              <div className="typhoon-banner-meta">
                <span>Dry {Math.max(0, houses.length - stats.floodedHouses)}/{houses.length}</span>
                <span>Sheltered {residentStats.sheltered}/{residentStats.evacuating}</span>
                <span>Peak {signalRef.current.peakWater.toFixed(0)}m³</span>
              </div>
            </div>
          )}
        </div>

        {/* ── GROUP 3 (Top-Right): Overlays, Sky & View, Photo, Guide & System ── */}
        <div className="corner-top-right hud-interactive">
          <div className="para-card view-studio-bar">
            <div className="popover-anchor">
              <button
                id="btn-menu-lens"
                type="button"
                className={`studio-menu-btn ${overlayMode !== "none" || activePopover === "lens" ? "active" : ""}`}
                onClick={() => togglePopover("lens")}
                title="Map data overlays: Elevation, Defenses, and Water Flow (L)"
              >
                <Icons.Compass style={{ width: 13, height: 13 }} />
                <span>{overlayMode === "none" ? "Overlays" : currentLensLabel}</span>
                <Icons.ChevronDown style={{ width: 11, height: 11, opacity: 0.72 }} />
              </button>

              {activePopover === "lens" && (
                <div id="popover-lens" className="para-card hud-popover studio-popover">
                  <div className="popover-section-lbl">MAP DATA OVERLAYS (L)</div>
                  <div className="popover-opt-list">
                    {[
                      { id: "none", title: "Natural View (Off)", desc: "Clean diorama materials & water", dot: "#A9CBB7" },
                      { id: "elevation", title: "Elevation & Risk", desc: "Terrain height & low-lying flood zones", dot: "#E06D53" },
                      { id: "defense", title: "Flood Defenses", desc: "Pumps, walls, sponge & civic boost rings", dot: "#3BA99C" },
                      { id: "flow", title: "Water Flow", desc: "Live runoff arrows & weakest-home rings", dot: "#6BA5CE" },
                    ].map((opt) => {
                      const active = overlayMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          id={`lens-opt-${opt.id}`}
                          type="button"
                          className={`popover-opt-row ${active ? "active" : ""}`}
                          onClick={() => {
                            setOverlayMode(opt.id);
                            sound.playUiTick();
                            setActivePopover(null);
                          }}
                        >
                          <span className="popover-opt-dot" style={{ background: opt.dot }} />
                          <div className="popover-opt-text">
                            <span className="popover-opt-title">{opt.title}</span>
                            <span className="popover-opt-desc">{opt.desc}</span>
                          </div>
                          {active && <Icons.Check style={{ width: 13, height: 13, flexShrink: 0 }} />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="popover-divider" />
                  <div className="popover-action-row">
                    <button
                      id="popover-spot-risk"
                      type="button"
                      className="paper-pill"
                      onClick={() => {
                        setActivePopover(null);
                        handleSpotRisk();
                      }}
                    >
                      <Icons.Crosshair style={{ width: 11, height: 11 }} />
                      Spot Weakest Home
                    </button>
                    {hasFloodgates && (
                      <button
                        type="button"
                        className="paper-pill"
                        onClick={() => {
                          toggleAllFloodgates();
                          setActivePopover(null);
                        }}
                      >
                        <Icons.Lock style={{ width: 11, height: 11 }} />
                        Toggle Floodgates
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="popover-anchor">
              <button
                id="btn-menu-view"
                type="button"
                className={`studio-menu-btn ${activePopover === "view" ? "active" : ""}`}
                onClick={() => togglePopover("view")}
                title="Camera angle, Time of Day, Fiesta, and 3D Art Style"
              >
                {timeOfDay === "night" ? (
                  <Icons.Moon style={{ width: 13, height: 13 }} />
                ) : timeOfDay === "sunset" ? (
                  <Icons.Sunset style={{ width: 13, height: 13 }} />
                ) : (
                  <Icons.Sun style={{ width: 13, height: 13 }} />
                )}
                <span className="btn-lbl-desktop">Sky &amp; View</span>
                <span className="btn-lbl-mobile">View</span>
                <Icons.ChevronDown style={{ width: 11, height: 11, opacity: 0.72 }} />
              </button>

              {activePopover === "view" && (
                <div id="popover-view" className="para-card hud-popover studio-popover view-popover">
                  <div className="popover-section-lbl">CAMERA ANGLE</div>
                  <div className="popover-grid-3">
                    {[
                      { id: "isometric", btnId: "cam-iso", label: "Isometric" },
                      { id: "top", btnId: "cam-top", label: "Top-Down" },
                      { id: "street", btnId: "cam-street", label: "Street" },
                    ].map((cam) => (
                      <button
                        key={cam.id}
                        id={cam.btnId}
                        type="button"
                        className={`pm-seg-btn ${cameraPreset === cam.id ? "active" : ""}`}
                        onClick={() => {
                          setCameraPreset(cam.id);
                          sound.playUiTick();
                        }}
                      >
                        {cam.label}
                      </button>
                    ))}
                  </div>

                  <div className="popover-section-lbl" style={{ marginTop: 6 }}>TIME OF DAY &amp; FIESTA</div>
                  <div className="popover-grid-3">
                    <button
                      id="mood-day"
                      type="button"
                      className={`pm-seg-btn ${timeOfDay === "day" ? "active" : ""}`}
                      onClick={() => setTimeOfDay("day")}
                    >
                      <Icons.Sun style={{ width: 11, height: 11, marginRight: 3 }} /> Day
                    </button>
                    <button
                      id="mood-sunset"
                      type="button"
                      className={`pm-seg-btn ${timeOfDay === "sunset" ? "active" : ""}`}
                      onClick={() => setTimeOfDay("sunset")}
                    >
                      <Icons.Sunset style={{ width: 11, height: 11, marginRight: 3 }} /> Sunset
                    </button>
                    <button
                      id="mood-night"
                      type="button"
                      className={`pm-seg-btn ${timeOfDay === "night" ? "active" : ""}`}
                      onClick={() => setTimeOfDay("night")}
                    >
                      <Icons.Moon style={{ width: 11, height: 11, marginRight: 3 }} /> Night
                    </button>
                  </div>
                  <button
                    id="btn-fiesta"
                    type="button"
                    className={`popover-fiesta-btn ${fiestaActive ? "fiesta-active" : ""}`}
                    onClick={() => {
                      toggleFiesta();
                      setActivePopover(null);
                    }}
                  >
                    <Icons.Sparkles style={{ width: 12, height: 12 }} />
                    <span>{fiestaActive ? "End Barangay Fiesta 🎉" : "Start Barangay Fiesta (25s)"}</span>
                  </button>

                  <div className="popover-section-lbl" style={{ marginTop: 6 }}>3D ART STYLE</div>
                  <div className="popover-grid-2">
                    {VISUAL_STYLES.map((st) => (
                      <button
                        key={st.id}
                        id={`style-opt-${st.id}`}
                        type="button"
                        className={`pm-seg-btn ${visualStyle === st.id ? "active" : ""}`}
                        onClick={() => {
                          setVisualStyle(st.id);
                          showToast(`Graphics: ${st.label}`);
                          sound.playPop(520);
                        }}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              id="btn-photo"
              type="button"
              className="studio-menu-btn"
              onClick={() => {
                setActivePopover(null);
                setPhotoMode(true);
                sound.playUiTick();
              }}
              title="Open Photo Studio & Postcard Export (H)"
            >
              <Icons.Camera style={{ width: 13, height: 13 }} />
              <span>Photo</span>
            </button>

            <button
              id="btn-help"
              type="button"
              className="studio-menu-btn"
              onClick={() => {
                setActivePopover(null);
                setShowGuideModal(true);
                sound.playUiTick();
              }}
              title="How to Play & Controls Guide"
            >
              <Icons.HelpCircle style={{ width: 13, height: 13 }} />
              <span className="btn-lbl-desktop">Guide</span>
            </button>

            <div className="popover-anchor">
              <button
                id="btn-menu-system"
                type="button"
                className={`studio-menu-btn ${activePopover === "system" ? "active" : ""}`}
                onClick={() => togglePopover("system")}
                title="Sound, Saves, Share & Reset"
              >
                <Icons.Menu style={{ width: 13, height: 13 }} />
                <span>Menu</span>
              </button>

              {activePopover === "system" && (
                <div id="popover-system" className="para-card hud-popover system-popover">
                  <div className="popover-section-lbl">SYSTEM &amp; SAVES</div>
                  <button
                    id="btn-mute"
                    type="button"
                    className="popover-menu-item"
                    onClick={() => setMuted(sound.toggleMute())}
                  >
                    {muted ? <Icons.VolumeX style={{ width: 13, height: 13 }} /> : <Icons.Volume2 style={{ width: 13, height: 13 }} />}
                    <span>Sound Effects</span>
                    <span className="popover-menu-meta">{muted ? "Muted" : "On"}</span>
                  </button>
                  <button
                    id="btn-open-guide"
                    type="button"
                    className="popover-menu-item"
                    onClick={() => {
                      setActivePopover(null);
                      setShowGuideModal(true);
                      sound.playUiTick();
                    }}
                  >
                    <Icons.HelpCircle style={{ width: 13, height: 13 }} />
                    <span>How to Play &amp; Controls Guide</span>
                  </button>
                  <button
                    id="btn-menu-cluster"
                    type="button"
                    className="popover-menu-item"
                    onClick={() => {
                      persistCurrentBarangay(activeKeyRef.current);
                      setActivePopover(null);
                      setShowClusterModal(true);
                      sound.playUiTick();
                    }}
                  >
                    <Icons.Map style={{ width: 13, height: 13 }} />
                    <span>Barangay Cluster &amp; Save (.json)</span>
                  </button>
                  <button
                    id="btn-share"
                    type="button"
                    className="popover-menu-item"
                    onClick={() => {
                      setActivePopover(null);
                      generateShareLink();
                    }}
                  >
                    <Icons.Share2 style={{ width: 13, height: 13 }} />
                    <span>Share Barangay Link</span>
                  </button>
                  <div className="popover-divider" />
                  <button
                    id="btn-reset"
                    type="button"
                    className="popover-menu-item danger-row"
                    onClick={() => {
                      setActivePopover(null);
                      resetCurrentBarangay();
                    }}
                  >
                    <Icons.Refresh style={{ width: 13, height: 13 }} />
                    <span>Reset Current Barangay</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {activeDispatch && !activeSigSpec && (
          <div id="dispatch-card" className="para-card hud-interactive dispatch-card">
            <div className="dispatch-head">
              <div className="dispatch-speaker-wrap">
                <span className="dispatch-avatar" style={{ background: activeDispatch.badgeColor }}>
                  {activeDispatch.speaker.charAt(0)}
                </span>
                <div>
                  <div className="dispatch-title">{activeDispatch.title}</div>
                  <div className="dispatch-role">{activeDispatch.speaker} · {activeDispatch.role}</div>
                </div>
              </div>
              <button
                id="dispatch-dismiss"
                type="button"
                className="pm-icon-btn"
                style={{ width: 22, height: 22 }}
                onClick={() => setActiveDispatch(null)}
                title="Dismiss request"
              >
                <Icons.X style={{ width: 11, height: 11 }} />
              </button>
            </div>
            <div className="dispatch-prompt">{activeDispatch.prompt}</div>
            <div className="dispatch-choices">
              {activeDispatch.choices.map((ch, idx) => (
                <button
                  key={ch.label}
                  id={idx === 0 ? "dispatch-choice-a" : "dispatch-choice-b"}
                  type="button"
                  className="dispatch-choice-btn"
                  onClick={() => handleDispatchChoice(ch)}
                >
                  <span>{ch.label}</span>
                  <span className="dispatch-choice-sub">{ch.rewardText}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Floating Data Lens Legend Pill ── */}
        {overlayMode !== "none" && (
          <div id="lens-legend" className="para-card hud-interactive lens-legend">
            {overlayMode === "elevation" ? (
              <>
                <span className="lens-swatch-item"><i className="lens-swatch-dot" style={{ background: "#E06D53" }} />Low Risk (&lt;0.5m)</span>
                <span className="lens-swatch-item"><i className="lens-swatch-dot" style={{ background: "#E9B44C" }} />Watch (0.5–1.3m)</span>
                <span className="lens-swatch-item"><i className="lens-swatch-dot" style={{ background: "#74A878" }} />Safe (1.3–2.5m)</span>
                <span className="lens-swatch-item"><i className="lens-swatch-dot" style={{ background: "#5AA8A4" }} />Upland (&gt;2.5m)</span>
              </>
            ) : overlayMode === "flow" ? (
              <>
                <span className="lens-swatch-item"><i className="lens-swatch-dot" style={{ background: "#3BA99C" }} />Flow</span>
                <span className="lens-swatch-item"><i className="lens-swatch-dot" style={{ background: "#E9B44C" }} />Watch</span>
                <span className="lens-swatch-item"><i className="lens-swatch-dot" style={{ background: "#D9533D" }} />Deep / At-Risk</span>
                <button
                  id="btn-spot-risk"
                  type="button"
                  className="paper-pill"
                  style={{ padding: "2px 8px", fontSize: 10 }}
                  onClick={handleSpotRisk}
                >
                  <Icons.Crosshair style={{ width: 10, height: 10 }} />
                  Spot Risk
                </button>
              </>
            ) : (
              <>
                <span className="lens-swatch-item"><i className="lens-swatch-dot" style={{ background: "#3BA99C" }} />Pumps &amp; Drains</span>
                <span className="lens-swatch-item"><i className="lens-swatch-dot" style={{ background: "#74A878" }} />Nature Sponge</span>
                <span className="lens-swatch-item"><i className="lens-swatch-dot" style={{ background: "#E9B44C" }} />Walls &amp; Sirens</span>
                {hasFloodgates && (
                  <button
                    id="btn-toggle-all-gates"
                    type="button"
                    className="paper-pill"
                    style={{ padding: "2px 8px", fontSize: 10 }}
                    onClick={toggleAllFloodgates}
                  >
                    <Icons.Lock style={{ width: 10, height: 10 }} />
                    Toggle Gates
                  </button>
                )}
              </>
            )}
          </div>
        )}

        </div>

        <div className="hud-bottom-stack">
          {hoverInfo && (
            <div id="hover-cell-readout" className="hover-cell-pill">
              <span>
                {hoverInfo.label} · Elev{" "}
                <strong>{hoverInfo.elev >= 0 ? "+" : ""}{hoverInfo.elev.toFixed(1)}m</strong>
              </span>
              {hoverInfo.water > 0.04 && (
                <span style={{ color: "#2E6F6B" }}>
                  · {hoverInfo.water.toFixed(1)}m water
                </span>
              )}
            </div>
          )}

          {/* ── GROUP 4A (Bottom-Left): Labeled Weather & Typhoon Pod ── */}
          <div id="weather-sim-pod" className="para-card hud-interactive weather-sim-pod">
            <div className="pod-group-head">
              <span className="pod-kicker">
                <Icons.CloudRain style={{ width: 11, height: 11, color: "var(--accent-teal-deep)" }} />
                <span>WEATHER &amp; TYPHOON</span>
              </span>
              <div className="sim-time-controls">
                <button
                  id="btn-pause"
                  type="button"
                  className="paper-pill sim-ctrl-btn"
                  onClick={() => {
                    setRunning((r) => !r);
                    sound.playPop(360);
                  }}
                  title="Pause / Resume simulation (Space)"
                >
                  {running ? <Icons.Pause style={{ width: 10, height: 10 }} /> : <Icons.Play style={{ width: 10, height: 10 }} />}
                  <span className="sim-ctrl-lbl">{running ? "Pause" : "Play"}</span>
                </button>
                <button
                  id="btn-speed"
                  type="button"
                  className={`paper-pill sim-ctrl-btn ${simSpeed === 2 ? "active" : ""}`}
                  onClick={() => setSimSpeed((s) => (s === 1 ? 2 : 1))}
                  title="Simulation speed (1× / 2×)"
                >
                  <Icons.FastForward style={{ width: 10, height: 10 }} />
                  <span>{simSpeed}×</span>
                </button>
              </div>
            </div>

            <div className="weather-controls-row">
              <label className="rain-mini" htmlFor="rain-slider" title={`Rain intensity: ${rain}`}>
                <span className="ctrl-micro-lbl">Rain</span>
                <input
                  id="rain-slider"
                  type="range"
                  min="0"
                  max="14"
                  value={rain}
                  onChange={(e) => setRain(+e.target.value)}
                  className="para-slider"
                  style={{ width: 56 }}
                />
                <strong style={{ minWidth: 14, textAlign: "right", color: "var(--ink)" }}>{rain}</strong>
              </label>

              <span className="weather-sep" />

              <div className="sig-row">
                <span className="ctrl-micro-lbl sig-prefix">Test</span>
                {TYPHOON_SIGNALS.map((sig) => (
                  <button
                    key={sig.id}
                    id={`signal-${sig.id}`}
                    type="button"
                    className={`sig-chip ${sig.id === "calm" ? "calm" : ""} ${activeSignalId === sig.id ? "active" : ""}`}
                    onClick={() => triggerSignal(sig)}
                    title={sig.desc}
                  >
                    {sig.id !== "calm" && completedSignals.includes(sig.id) && (
                      <span className="trophy-dot" />
                    )}
                    <span className="sig-lbl-full">
                      {sig.id === "calm" ? "Calm" : `Sig ${sig.id.slice(3)}`}
                    </span>
                    <span className="sig-lbl-short">
                      {sig.id === "calm" ? "Calm" : `S${sig.id.slice(3)}`}
                    </span>
                    {activeSignalId === sig.id && signalRemaining > 0 && (
                      <span style={{ opacity: 0.9 }}> {Math.ceil(signalRemaining / 60)}s</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ── GROUP 4B (Bottom-Right): Unified Live/Build & Edit Dock ── */}
          <div id="build-dock-wrap" className="build-dock-wrap hud-interactive">
            {((uiMode === "build" && (isBuildingTool || isElementTool)) ||
              placementPreview?.isDragging ||
              (uiMode === "build" && activeTab === "terrain" && TERRAIN_TOOLS.some((tt) => tt.id === tool))) && (() => {
              const isDraggingBar = Boolean(placementPreview?.isDragging);
              const isDemolishBar = !isDraggingBar && tool === "demolish";
              const terrainToolMeta =
                !isDraggingBar && !isBuildingTool && !isElementTool && activeTab === "terrain"
                  ? TERRAIN_TOOLS.find((tt) => tt.id === tool)
                  : null;
              const isTerrainBar = Boolean(terrainToolMeta) && !isDemolishBar;
              const activeSpec = isBuildingTool
                ? BUILDING_CATALOG[tool.slice(6)]
                : isElementTool
                ? ELEMENT_CATALOG[tool.slice(5)]
                : null;
              const fallbackFp = isBuildingTool
                ? getItemFootprint("house", templateHouse)
                : isElementTool
                ? getItemFootprint("element", templateElement)
                : null;
              const brushDim = brushRadius * 2 + 1;
              const placeLabel = isDemolishBar
                ? placementPreview?.isDemolish && !placementPreview.isIdle
                  ? placementPreview.label
                  : "Bulldoze"
                : isTerrainBar
                ? terrainToolMeta.label
                : placementPreview?.label || activeSpec?.short || activeSpec?.label || "Item";
              const placeSize = isDemolishBar
                ? placementPreview?.isDemolish && !placementPreview.isIdle
                  ? placementPreview.sizeLabel
                  : ""
                : isTerrainBar
                ? placementPreview?.isSplineActive && placementPreview.sizeLabel
                  ? placementPreview.sizeLabel
                  : `${brushDim}×${brushDim}`
                : placementPreview?.sizeLabel || fallbackFp?.sizeLabel || "";
              const placeCost = placementPreview?.cost ?? activeSpec?.cost ?? 0;
              const statusOk = isDemolishBar
                ? Boolean(placementPreview?.isIdle || !placementPreview?.isDemolish)
                : isTerrainBar
                ? true
                : placementPreview
                ? placementPreview.valid
                : true;
              const chipTone = isDemolishBar
                ? placementPreview?.isDemolish && !placementPreview.isIdle
                  ? "invalid"
                  : "idle"
                : isTerrainBar
                ? placementPreview?.isSplineActive
                  ? "valid"
                  : "idle"
                : placementPreview
                ? statusOk
                  ? "valid"
                  : "invalid"
                : "idle";
              const statusText = isDemolishBar
                ? pendingTouchDemolish
                  ? !sandboxMode && (placementPreview?.refund || 0) > 0
                    ? `+₱${placementPreview.refund.toLocaleString()} refund`
                    : "Confirm?"
                  : placementPreview?.isDemolish && !placementPreview.isIdle
                  ? placementPreview.reason || "Click to demolish"
                  : isMobileViewport
                  ? "Tap structure to demolish"
                  : "Hover structure · Click to demolish"
                : isTerrainBar
                ? placementPreview?.isSplineActive
                  ? "Release to apply"
                  : brushMode === "spline"
                  ? "Spline · Drag curved path"
                  : "Brush · Drag to paint"
                : placementPreview
                ? placementPreview.valid
                  ? placementPreview.bridgesWater
                    ? "Spans canal"
                    : placementPreview.chained
                    ? "Chained · Watertight"
                    : placementPreview.rowAligned
                    ? "Row Aligned"
                    : placementPreview.autoFaced
                    ? placementPreview.snapped
                      ? "Auto-aligned · Fits"
                      : "Auto-aligned"
                    : placementPreview.snapped
                    ? "Snapped · Ready"
                    : "Ready"
                  : placementPreview.reason
                : isMobileViewport
                ? "Tap map to preview"
                : "Hover map to place";
              const curRot = placementPreview
                ? placementPreview.effRot
                : isBuildingTool
                ? templateHouse.rotation || 0
                : templateElement.rotation || 0;
              return (
                <div id="placement-bar" className="para-card placement-bar">
                  <div className="placement-bar-info">
                    <strong className="placement-item-lbl">
                      {placeLabel}
                      {!isDraggingBar && !isDemolishBar && !isTerrainBar && !sandboxMode && placeCost > 0 && (
                        <span className="placement-cost"> · ₱{placeCost.toLocaleString()}</span>
                      )}
                    </strong>
                    {placeSize && (
                      <span id="placement-size-badge" className="placement-size-badge">
                        {placeSize}
                      </span>
                    )}
                    <span
                      id="placement-status-chip"
                      className={`placement-status-chip ${chipTone}`}
                    >
                      {!isDemolishBar && !isTerrainBar && placementPreview
                        ? statusOk
                          ? "✓ "
                          : "✕ "
                        : isDemolishBar && placementPreview?.isDemolish && !placementPreview.isIdle
                        ? "✕ "
                        : ""}
                      {statusText}
                    </span>
                  </div>
                  {!isDraggingBar && !isDemolishBar && !isTerrainBar && (
                    <div className="placement-bar-actions">
                      <button
                        id="btn-place-rotate"
                        type="button"
                        className="paper-pill drawer-pill"
                        onClick={() => {
                          setAutoFaceStreet(false);
                          const baseRot = placementPreview?.effRot ?? (isBuildingTool ? templateHouse.rotation : templateElement.rotation) ?? 0;
                          const nextRot = (Math.round(baseRot / 45) * 45 + 45) % 360;
                          if (isBuildingTool) {
                            setTemplateHouse((prev) => ({ ...prev, rotation: nextRot }));
                          } else {
                            setTemplateElement((prev) => ({ ...prev, rotation: nextRot }));
                          }
                          setPlacementPreview((p) => (p ? { ...p, effRot: nextRot, autoFaced: false } : p));
                          sound.playPop(460);
                        }}
                        title="Rotate preview +45° (R)"
                      >
                        <Icons.RotateCw style={{ width: 10, height: 10 }} /> {Math.round(curRot)}°
                      </button>
                      {pendingTouchPlace && (
                        <>
                          <button
                            id="btn-place-confirm"
                            type="button"
                            className="paper-pill drawer-pill place-confirm-btn"
                            disabled={placementPreview ? !placementPreview.valid : false}
                            onClick={() => handlePlaceItem(pendingTouchPlace.gx, pendingTouchPlace.gy)}
                          >
                            <Icons.Check style={{ width: 10, height: 10 }} /> Place
                          </button>
                          <button
                            id="btn-place-cancel"
                            type="button"
                            className="pm-icon-btn sm"
                            style={{ width: 22, height: 22 }}
                            onClick={() => {
                              setPendingTouchPlace(null);
                              sound.playUiTick();
                            }}
                            title="Cancel touch preview"
                          >
                            <Icons.X style={{ width: 11, height: 11 }} />
                          </button>
                        </>
                      )}
                    </div>
                  )}
                  {isDemolishBar && pendingTouchDemolish && (
                    <div className="placement-bar-actions">
                      <button
                        id="btn-demolish-confirm"
                        type="button"
                        className="paper-pill drawer-pill demolish-confirm-btn"
                        onClick={() => handleDemolishItem(pendingTouchDemolish.kind, pendingTouchDemolish.id)}
                      >
                        <Icons.Trash style={{ width: 10, height: 10 }} /> Demolish
                      </button>
                      <button
                        id="btn-demolish-cancel"
                        type="button"
                        className="pm-icon-btn sm"
                        style={{ width: 22, height: 22 }}
                        onClick={() => {
                          setPendingTouchDemolish(null);
                          sound.playUiTick();
                        }}
                        title="Cancel demolish preview"
                      >
                        <Icons.X style={{ width: 11, height: 11 }} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}
            {uiMode === "build" && activeTab !== "select" && (
              <div id="catalog-drawer" className="para-card catalog-drawer">
                <div className="drawer-toolbar">
                  <div className="drawer-toolbar-left">
                    <span className="drawer-kicker">
                      {activeTab === "terrain"
                        ? "TERRAIN & PATHS"
                        : activeTab === "build"
                        ? "HOMES & CIVIC"
                        : "FLOOD DEFENSE"}
                    </span>

                    {activeTab === "terrain" && (
                      <div className="drawer-subcontrols">
                        <div className="brush-mode-group">
                          <button
                            id="brush-mode-freehand"
                            type="button"
                            className={`paper-pill drawer-pill ${brushMode === "freehand" ? "active" : ""}`}
                            onClick={() => {
                              setBrushMode("freehand");
                              sound.playUiTick();
                            }}
                            title="Freehand Brush — paint directly while dragging"
                          >
                            <Icons.Brush style={{ width: 10, height: 10 }} /> Brush
                          </button>
                          <button
                            id="brush-mode-spline"
                            type="button"
                            className={`paper-pill drawer-pill ${brushMode === "spline" ? "active" : ""}`}
                            onClick={() => {
                              setBrushMode("spline");
                              sound.playUiTick();
                              showToast("Spline mode: drag on map to preview curved road/canal path (right-click/Esc cancels)");
                            }}
                            title="Spline Path — drag to preview curved road, dike, or canal before committing"
                          >
                            <Icons.Route style={{ width: 10, height: 10 }} /> Spline
                          </button>
                          <button
                            id="btn-quick-bridge"
                            type="button"
                            className="paper-pill drawer-pill quick-bridge-pill"
                            onClick={() => {
                              setSelectedItem(null);
                              setActiveTab("defense");
                              setDefenseCategory("all");
                              setTemplateElement(createDefaultElement("footbridge", 0, 0, 0));
                              setTool("elem:footbridge");
                              sound.playPop(500);
                            }}
                            title="Jump straight to Canal Footbridge to connect roads across water"
                          >
                            Bridge →
                          </button>
                        </div>
                        <span className="drawer-inline-lbl">
                          Size <strong>{brushRadius}</strong>
                          <input
                            id="brush-size-slider"
                            type="range"
                            min="1"
                            max="7"
                            step="1"
                            value={brushRadius}
                            onChange={(e) => setBrushRadius(+e.target.value)}
                            className="para-slider"
                            style={{ width: 60 }}
                          />
                        </span>
                        <div className="drawer-chip-group">
                          {[
                            { v: 0.55, l: "Soft" },
                            { v: 1.0, l: "Med" },
                            { v: 1.75, l: "Firm" },
                          ].map((st) => (
                            <button
                              key={st.l}
                              id={`strength-${st.l.toLowerCase()}`}
                              type="button"
                              className={`paper-pill drawer-pill ${brushStrength === st.v ? "active" : ""}`}
                              onClick={() => setBrushStrength(st.v)}
                            >
                              {st.l}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {activeTab === "build" && (
                      <div className="drawer-subcontrols">
                        {[
                          { id: "all", label: "All" },
                          { id: "homes", label: "Homes" },
                          { id: "civic", label: "Civic" },
                          { id: "landmarks", label: "Landmarks" },
                        ].map((cat) => (
                          <button
                            key={cat.id}
                            id={`build-cat-${cat.id}`}
                            type="button"
                            className={`paper-pill drawer-pill ${buildSubTab === "catalog" && buildCategory === cat.id ? "active" : ""}`}
                            onClick={() => {
                              setBuildSubTab("catalog");
                              setBuildCategory(cat.id);
                              sound.playUiTick();
                            }}
                          >
                            {cat.label}
                          </button>
                        ))}
                        <button
                          id="btn-build-blueprints"
                          type="button"
                          className={`paper-pill drawer-pill ${buildSubTab === "blueprints" ? "active" : ""}`}
                          onClick={() => {
                            setBuildSubTab("blueprints");
                            sound.playUiTick();
                          }}
                        >
                          <Icons.Bookmark style={{ width: 10, height: 10 }} /> Blueprints ({allBlueprints.length})
                        </button>
                      </div>
                    )}

                    {activeTab === "defense" && (
                      <div className="drawer-subcontrols">
                        {[
                          { id: "all", label: "All" },
                          { id: "flood", label: "Flood" },
                          { id: "parks", label: "Parks" },
                          { id: "coastal", label: "Coastal" },
                        ].map((cat) => (
                          <button
                            key={cat.id}
                            id={`def-cat-${cat.id}`}
                            type="button"
                            className={`paper-pill drawer-pill ${defenseCategory === cat.id ? "active" : ""}`}
                            onClick={() => {
                              setDefenseCategory(cat.id);
                              sound.playUiTick();
                            }}
                          >
                            {cat.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="drawer-toolbar-right">
                    {(activeTab === "build" || activeTab === "defense") && (
                      <>
                        <button
                          id="btn-auto-face"
                          type="button"
                          className={`paper-pill drawer-pill ${autoFaceStreet ? "active" : ""}`}
                          onClick={() => {
                            setAutoFaceStreet((v) => !v);
                            sound.playUiTick();
                          }}
                          title="Auto-Face nearest street or plaza when placing (G)"
                        >
                          <Icons.Magnet style={{ width: 10, height: 10 }} /> Auto-Face
                        </button>
                        <button
                          id="btn-auto-level"
                          type="button"
                          className={`paper-pill drawer-pill ${autoLevelPad ? "active" : ""}`}
                          onClick={() => {
                            setAutoLevelPad((v) => !v);
                            sound.playUiTick();
                          }}
                          title="Auto-Level dry ground beneath newly placed non-stilted buildings & flat pads"
                        >
                          <Icons.Mountain style={{ width: 10, height: 10 }} /> Level Pad
                        </button>
                        <button
                          id="btn-mobile-customize"
                          type="button"
                          className={`paper-pill drawer-pill mobile-only-btn ${mobileTemplateOpen ? "active" : ""}`}
                          onClick={() => {
                            setMobileTemplateOpen((o) => !o);
                            sound.playUiTick();
                          }}
                          title="Customize style, stilts & colors"
                        >
                          <Icons.Palette style={{ width: 10, height: 10 }} /> Style
                        </button>
                      </>
                    )}
                    <button
                      id="btn-close-drawer"
                      type="button"
                      className="pm-icon-btn sm"
                      style={{ width: 22, height: 22 }}
                      onClick={() => {
                        setActiveTab("select");
                        setTool("select");
                        setMobileTemplateOpen(false);
                        sound.playUiTick();
                      }}
                      title="Close drawer & return to Inspect"
                    >
                      <Icons.X style={{ width: 11, height: 11 }} />
                    </button>
                  </div>
                </div>

                {activeTab === "terrain" && (
                  <div className="catalog-cards-strip catalog-cards-strip--terrain">
                    {TERRAIN_TOOLS.map(({ id, label, desc }) => (
                      <button
                        key={id}
                        id={`tool-${id}`}
                        className={`cat-card ${tool === id ? "active" : ""}`}
                        onClick={() => {
                          setTool(id);
                          sound.playPop(460);
                        }}
                        title={desc}
                      >
                        <CatalogIllustration id={id} />
                        <span className="cat-card-label">{label}</span>
                      </button>
                    ))}
                  </div>
                )}

                {activeTab === "build" && buildSubTab === "catalog" && (
                  <div className="catalog-cards-strip">
                    {Object.values(BUILDING_CATALOG)
                      .filter((b) => buildCategory === "all" || b.category === buildCategory)
                      .map((b) => {
                      const cantAfford = !sandboxMode && budget < b.cost;
                      const sizeLbl = getItemFootprint("house", { style: b.id, widthScale: b.defaults?.widthScale }).sizeLabel;
                      return (
                        <button
                          key={b.id}
                          id={`build-${b.id}`}
                          className={`cat-card ${tool === `build:${b.id}` ? "active" : ""}`}
                          disabled={cantAfford}
                          title={`${b.label} (${sizeLbl} tiles) · ${b.residents ? `${b.residents} residents` : `Shelter ${b.shelterCapacity}`}${b.boostPct ? ` · +${b.boostPct}% ${b.specCategory} boost` : ""}`}
                          onClick={() => {
                            setSelectedItem(null);
                            setTemplateHouse(createDefaultHouse(b.id, 0, 0, 0));
                            setTool(`build:${b.id}`);
                            sound.playPop(500);
                          }}
                        >
                          <span className="cat-size-badge">{sizeLbl}</span>
                          {!sandboxMode && <span className="cat-price-badge">₱{b.cost}</span>}
                          <CatalogIllustration id={b.id} />
                          <span className="cat-card-label">{b.short}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {activeTab === "build" && buildSubTab === "blueprints" && (
                  <div id="blueprint-strip" className="catalog-cards-strip">
                    {allBlueprints.map((bp) => {
                      const spec = BUILDING_CATALOG[bp.recipe.style] || BUILDING_CATALOG.house;
                      const cantAfford = !sandboxMode && budget < spec.cost;
                      const sizeLbl = getItemFootprint("house", bp.recipe).sizeLabel;
                      return (
                        <button
                          key={bp.id}
                          id={`bp-card-${bp.id}`}
                          type="button"
                          className="cat-card bp-card"
                          disabled={cantAfford}
                          title={`${bp.name} · ${spec.label} (${sizeLbl} tiles)`}
                          onClick={() => handleSelectBlueprint(bp)}
                        >
                          <span className="cat-size-badge">{sizeLbl}</span>
                          {!bp.builtin && (
                            <span
                              id={`bp-del-${bp.id}`}
                              role="button"
                              tabIndex={0}
                              className="bp-del-btn"
                              title="Delete saved blueprint"
                              onClick={(e) => handleDeleteBlueprint(bp.id, e)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") handleDeleteBlueprint(bp.id, e);
                              }}
                            >
                              <Icons.X style={{ width: 9, height: 9 }} />
                            </span>
                          )}
                          {!sandboxMode && <span className="cat-price-badge">₱{spec.cost}</span>}
                          <CatalogIllustration id={bp.recipe.style} />
                          <span className="bp-dots">
                            <i style={{ background: bp.recipe.wallColor }} />
                            <i style={{ background: bp.recipe.roofColor }} />
                            <i style={{ background: bp.recipe.accentColor }} />
                          </span>
                          <span className="cat-card-label">{bp.name}</span>
                          <span className="bp-meta">{bp.recipe.floors}F · S{bp.recipe.stilts}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {activeTab === "defense" && (
                  <div className="catalog-cards-strip">
                    {Object.values(ELEMENT_CATALOG)
                      .filter((el) => defenseCategory === "all" || el.category === defenseCategory)
                      .map((el) => {
                      const cantAfford = !sandboxMode && budget < el.cost;
                      const sizeLbl = getItemFootprint("element", {
                        kind: el.id,
                        lengthScale: el.defaults?.lengthScale,
                        variant: el.defaults?.variant,
                      }).sizeLabel;
                      return (
                        <button
                          key={el.id}
                          id={`elem-${el.id}`}
                          className={`cat-card ${tool === `elem:${el.id}` ? "active" : ""}`}
                          disabled={cantAfford}
                          title={`${el.label} (${sizeLbl} tiles)`}
                          onClick={() => {
                            setSelectedItem(null);
                            setTemplateElement(createDefaultElement(el.id, 0, 0, 0));
                            setTool(`elem:${el.id}`);
                            sound.playPop(500);
                          }}
                        >
                          <span className="cat-size-badge">{sizeLbl}</span>
                          {!sandboxMode && <span className="cat-price-badge">₱{el.cost}</span>}
                          <CatalogIllustration id={el.id} />
                          <span className="cat-card-label">{el.short}</span>
                        </button>
                      );
                    })}
                    {(defenseCategory === "all" || defenseCategory === "coastal" || defenseCategory === "parks") && (
                      <button
                        id="tool-mangrove"
                        className={`cat-card ${tool === "mangrove" ? "active" : ""}`}
                        onClick={() => {
                          setSelectedItem(null);
                          setTool("mangrove");
                          sound.playPop(500);
                        }}
                        title="Paint coastal mangrove buffers"
                      >
                        <CatalogIllustration id="mangrove" />
                        <span className="cat-card-label">Mangroves</span>
                      </button>
                    )}
                    {(defenseCategory === "all" || defenseCategory === "flood") && (
                      <button
                        id="tool-drain"
                        className={`cat-card ${tool === "drain" ? "active" : ""}`}
                        onClick={() => {
                          setSelectedItem(null);
                          setTool("drain");
                          sound.playPop(500);
                        }}
                        title="Paint kerbside drain grates"
                      >
                        <CatalogIllustration id="drain" />
                        <span className="cat-card-label">Drain</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            <div id="build-dock" className="para-card build-dock-bar">
              <div className="dock-mode-seg">
                <button
                  id="mode-live-btn"
                  type="button"
                  className={`dock-mode-btn ${uiMode === "live" ? "active-live" : ""}`}
                  onClick={enterLiveMode}
                  title="Live Mode — Hide build dock & watch your barangay (B)"
                >
                  <Icons.Smile style={{ width: 13, height: 13 }} />
                  <span>Live</span>
                </button>
                <button
                  id="mode-build-btn"
                  type="button"
                  className={`dock-mode-btn ${uiMode === "build" ? "active-build" : ""}`}
                  onClick={enterBuildMode}
                  title="Build Mode — Shape terrain, place homes & flood defenses (B)"
                >
                  <Icons.Hammer style={{ width: 13, height: 13 }} />
                  <span>Build</span>
                </button>
              </div>

              {uiMode === "build" && (
                <>
                  <span className="dock-sep" />
                  <div className="dock-tabs-seg">
                    <button
                      id="tab-select"
                      type="button"
                      className={`dock-tab-btn ${activeTab === "select" ? "active" : ""}`}
                      onClick={() => {
                        setActiveTab("select");
                        setTool("select");
                        setMobileTemplateOpen(false);
                        sound.playPop(440);
                      }}
                      title="Inspect & drag residents, homes, animals, or floodgates (V)"
                    >
                      <Icons.Cursor style={{ width: 12, height: 12 }} />
                      <span>Inspect</span>
                    </button>
                    <button
                      id="tab-terrain"
                      type="button"
                      className={`dock-tab-btn ${activeTab === "terrain" ? "active" : ""}`}
                      onClick={() => {
                        if (activeTab === "terrain") {
                          setActiveTab("select");
                          setTool("select");
                        } else {
                          setActiveTab("terrain");
                          setSelectedItem(null);
                          if (!TERRAIN_TOOLS.some((t) => t.id === tool)) setTool("raise");
                        }
                        sound.playPop(460);
                      }}
                      title="Sculpt hills, dig canals, paint roads & plazas"
                    >
                      <Icons.Mountain style={{ width: 12, height: 12 }} />
                      <span className="tab-lbl-full">Terrain &amp; Paths</span>
                      <span className="tab-lbl-short">Terrain</span>
                    </button>
                    <button
                      id="tab-build"
                      type="button"
                      className={`dock-tab-btn ${activeTab === "build" ? "active" : ""}`}
                      onClick={() => {
                        if (activeTab === "build") {
                          setActiveTab("select");
                          setTool("select");
                        } else {
                          setActiveTab("build");
                          setSelectedItem(null);
                          setTemplateHouse((prev) =>
                            prev.style === "house" ? prev : createDefaultHouse("house", 0, 0, 0)
                          );
                          setTool("build:house");
                        }
                        sound.playPop(490);
                      }}
                      title="Place homes, bakeries, civic shelters & landmarks"
                    >
                      <Icons.Home style={{ width: 12, height: 12 }} />
                      <span className="tab-lbl-full">Homes &amp; Civic</span>
                      <span className="tab-lbl-short">Homes</span>
                    </button>
                    <button
                      id="tab-defense"
                      type="button"
                      className={`dock-tab-btn ${activeTab === "defense" ? "active" : ""}`}
                      onClick={() => {
                        if (activeTab === "defense") {
                          setActiveTab("select");
                          setTool("select");
                        } else {
                          setActiveTab("defense");
                          setSelectedItem(null);
                          setTool("elem:seawall");
                          setTemplateElement((prev) =>
                            prev.kind === "seawall" ? prev : createDefaultElement("seawall", 0, 0, 0)
                          );
                        }
                        sound.playPop(510);
                      }}
                      title="Build seawalls, sluice gates, pumps, mangroves & parks"
                    >
                      <Icons.Shield style={{ width: 12, height: 12 }} />
                      <span className="tab-lbl-full">Flood Defense</span>
                      <span className="tab-lbl-short">Defense</span>
                    </button>
                  </div>

                  <span className="dock-sep" />
                  <div className="dock-history-seg">
                    <button
                      id="btn-undo"
                      type="button"
                      className="bubble-btn"
                      disabled={historyCounts.undo === 0}
                      onClick={handleUndo}
                      title="Undo (Ctrl+Z)"
                    >
                      <Icons.Undo style={{ width: 13, height: 13 }} />
                    </button>
                    <button
                      id="btn-redo"
                      type="button"
                      className="bubble-btn"
                      disabled={historyCounts.redo === 0}
                      onClick={handleRedo}
                      title="Redo (Ctrl+Y / Ctrl+Shift+Z)"
                    >
                      <Icons.Redo style={{ width: 13, height: 13 }} />
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Right-Side Tabbed Design Studio & Color Wheel */}
      {!photoMode && !selectedResidentProfile && panelState && (!isMobileViewport || panelState.mode === "selected" || mobileTemplateOpen) && (
        <DesignStudioPanel
          mode={panelState.mode}
          kind={panelState.kind}
          item={panelState.item}
          waterDepth={selectedWaterDepth}
          sandboxMode={sandboxMode}
          budget={budget}
          houseBoost={selectedHouseBoost}
          onUpgrade={handleUpgradeHouse}
          onUpdate={handlePanelUpdate}
          onRotate={handlePanelRotate}
          onClone={handlePanelClone}
          onSaveBlueprint={handleSaveBlueprint}
          onDemolish={handlePanelDemolish}
          onClose={handlePanelClose}
        />
      )}

      {/* Right-Side Named Resident Inspector Card ("Kapitbahay") */}
      {!photoMode && selectedResidentProfile && (
        <ResidentCard
          profile={selectedResidentProfile}
          liveState={residentInspect?.id === selectedResidentProfile.id ? residentInspect : null}
          homeHouse={selectedResHome}
          context={resCardContext}
          isFollowing={followResidentId === selectedResidentProfile.id}
          onToggleFollow={handleToggleFollowSelected}
          onFocusHome={handleFocusResHome}
          onPrev={handleResPrev}
          onNext={handleResNext}
          onClose={handleResClose}
        />
      )}

      {/* Post-Typhoon Barangay Report Card Modal */}
      {reportCard && (
        <div className="modal-backdrop" onClick={() => setReportCard(null)}>
          <div id="report-card-modal" className="para-card hud-interactive" style={{ padding: 22, maxWidth: 460, width: "100%" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 10 }}>
              <span
                className="report-grade-badge"
                style={{
                  background:
                    reportCard.grade === "S"
                      ? "#E9B44C"
                      : reportCard.grade === "A"
                      ? "#5AA8A4"
                      : reportCard.grade === "B"
                      ? "#74A878"
                      : reportCard.grade === "C"
                      ? "#E06D53"
                      : "#B54535",
                }}
              >
                {reportCard.grade}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="pm-kicker">
                  <Icons.Award style={{ width: 11, height: 11 }} />
                  {reportCard.signalLabel} · {reportCard.barangayName}
                </div>
                <h2 className="heading-title" style={{ fontSize: 19, marginTop: 3 }}>{reportCard.title}</h2>
                {reportCard.reward > 0 && (
                  <span className="status-chip" style={{ marginTop: 5, background: "#E2F2F0", color: "#2E6F6B", borderColor: "#B9DFDC" }}>
                    +₱{reportCard.reward.toLocaleString()} Resilience Grant
                  </span>
                )}
              </div>
              <button className="pm-icon-btn" onClick={() => setReportCard(null)}>
                <Icons.X style={{ width: 14, height: 14 }} />
              </button>
            </div>

            <div className="report-stats-grid">
              <div className="report-stat-box">
                <div className="pm-hint">Peak Flooded Homes</div>
                <div className="pm-label" style={{ fontSize: 15 }}>{reportCard.floodedHouses}/{reportCard.totalHouses}</div>
              </div>
              <div className="report-stat-box">
                <div className="pm-hint">Saved by Stilts</div>
                <div className="pm-label" style={{ fontSize: 15 }}>{reportCard.stiltProtected}</div>
              </div>
              <div className="report-stat-box">
                <div className="pm-hint">Peak Water Volume</div>
                <div className="pm-label" style={{ fontSize: 15 }}>{reportCard.peakWater.toFixed(0)} m³</div>
              </div>
              <div className="report-stat-box">
                <div className="pm-hint">Citizens Sheltered</div>
                <div className="pm-label" style={{ fontSize: 15 }}>{reportCard.peakSheltered}</div>
              </div>
            </div>

            <div className="report-tips-list">
              {reportCard.tips.map((tip, i) => (
                <div key={i} className="report-tip">{tip}</div>
              ))}
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <button
                type="button"
                className="paper-pill"
                onClick={() => {
                  setOverlayMode("elevation");
                  setReportCard(null);
                  sound.playUiTick();
                }}
              >
                <Icons.Compass style={{ width: 12, height: 12 }} />
                Inspect Elevation Risk
              </button>
              <button type="button" className="paper-pill active" style={{ padding: "5px 16px" }} onClick={() => setReportCard(null)}>
                Keep Building
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4-Barangay Cluster Overview Modal */}
      {showClusterModal && (
        <div className="modal-backdrop" onClick={() => setShowClusterModal(false)}>
          <div id="cluster-modal" className="para-card hud-interactive" style={{ padding: 22, maxWidth: 560, width: "100%" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <h2 className="heading-title" style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 18 }}>
                <Icons.Map style={{ color: "var(--accent-apricot)" }} /> Barangay Cluster Overview
              </h2>
              <button className="pm-icon-btn" onClick={() => setShowClusterModal(false)}>
                <Icons.X style={{ width: 14, height: 14 }} />
              </button>
            </div>

            <div className="cluster-grid">
              {Object.values(BARANGAYS).map((b) => {
                const isActive = activePresetKey === b.id;
                const saved = clusterStoreRef.current.barangays?.[b.id];
                const bHouses = isActive ? houses : saved?.houses || PRESETS[b.id].houses;
                const bElems = isActive ? elements : saved?.elements || b.starterElements || [];
                const bDone = isActive ? completedSignals : saved?.completedSignals || [];
                const bBudget = isActive ? budget : typeof saved?.budget === "number" ? saved.budget : b.startBudget;
                return (
                  <button
                    key={b.id}
                    type="button"
                    className={`cluster-tile ${isActive ? "active" : ""}`}
                    onClick={() => {
                      switchBarangay(b.id);
                      setShowClusterModal(false);
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
                      <strong style={{ fontFamily: "var(--font-heading)", fontSize: 14, color: "var(--ink)" }}>{b.name}</strong>
                      {isActive && <span className="res-trait-pill" style={{ background: "#FBE4DC", color: "var(--accent-apricot-deep)" }}>Active</span>}
                    </div>
                    <span className="pm-hint">{b.subtitle}</span>
                    <div className="cluster-tile-stats">
                      <span>{bHouses.length} homes</span>
                      <span>{bElems.length} defenses</span>
                      <span>₱{bBudget.toLocaleString()}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 2 }}>
                      {["sig1", "sig2", "sig3", "sig4"].map((sid) => (
                        <span
                          key={sid}
                          title={`Signal ${sid.slice(3)}`}
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: "50%",
                            background: bDone.includes(sid) ? "var(--accent-honey)" : "var(--well)",
                            border: "1.5px solid var(--bevel)",
                          }}
                        />
                      ))}
                      <span className="pm-hint" style={{ marginLeft: 4 }}>{bDone.length}/4 Signals passed</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="cluster-footer">
              <div style={{ display: "flex", gap: 6 }}>
                <button id="cluster-export-btn" type="button" className="paper-pill" onClick={exportClusterJson}>
                  <Icons.Download style={{ width: 12, height: 12 }} />
                  Export Save (.json)
                </button>
                <button
                  type="button"
                  className="paper-pill"
                  onClick={() => importInputRef.current?.click()}
                >
                  <Icons.Upload style={{ width: 12, height: 12 }} />
                  Import Save (.json)
                </button>
                <input
                  id="cluster-import-input"
                  ref={importInputRef}
                  type="file"
                  accept="application/json"
                  style={{ display: "none" }}
                  onChange={importClusterJson}
                />
              </div>
              <button className="paper-pill active" onClick={() => setShowClusterModal(false)}>Done</button>
            </div>
          </div>
        </div>
      )}

      {/* Bayanihan Goals & Readiness Check Advisor Modal */}
      {showQuestsModal && (
        <div className="modal-backdrop" onClick={() => setShowQuestsModal(false)}>
          <div id="quests-modal" className="para-card hud-interactive" style={{ padding: 22, maxWidth: 530, width: "100%" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <h2 className="heading-title" style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 18 }}>
                {questsModalTab === "advisor" ? (
                  <Icons.ClipboardCheck style={{ color: "var(--accent-teal)" }} />
                ) : questsModalTab === "rank" ? (
                  <Icons.Star style={{ color: "#D99A1E" }} />
                ) : (
                  <Icons.Trophy style={{ color: "var(--accent-honey)" }} />
                )}
                {questsModalTab === "advisor"
                  ? "Readiness Check"
                  : questsModalTab === "rank"
                  ? "Barangay Star Rank"
                  : "Bayanihan Goals"}
              </h2>
              <button className="pm-icon-btn" onClick={() => setShowQuestsModal(false)}>
                <Icons.X style={{ width: 14, height: 14 }} />
              </button>
            </div>

            <div className="modal-tab-row" role="tablist">
              <button
                id="quests-tab-goals"
                type="button"
                className={`pm-tab-btn ${questsModalTab === "goals" ? "active" : ""}`}
                onClick={() => setQuestsModalTab("goals")}
              >
                Goals ({claimedCount}/{quests.length})
              </button>
              <button
                id="quests-tab-advisor"
                type="button"
                className={`pm-tab-btn ${questsModalTab === "advisor" ? "active" : ""}`}
                onClick={() => setQuestsModalTab("advisor")}
              >
                Readiness ({readiness.overallScore}%)
              </button>
              <button
                id="quests-tab-rank"
                type="button"
                className={`pm-tab-btn ${questsModalTab === "rank" ? "active" : ""}`}
                onClick={() => setQuestsModalTab("rank")}
              >
                Rank {rating.stars.toFixed(1)}★
              </button>
            </div>

            {questsModalTab === "goals" ? (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                  <div className="quest-progress" style={{ flex: 1, marginTop: 0, height: 8 }}>
                    <div
                      className="quest-progress-fill"
                      style={{
                        width: `${Math.round((claimedCount / Math.max(1, quests.length)) * 100)}%`,
                        background: "var(--accent-honey)",
                      }}
                    />
                  </div>
                  <span className="pm-label" style={{ fontSize: 11 }}>{claimedCount}/{quests.length} Claimed</span>
                </div>

                <div className="quest-list">
                  {quests.map((q) => (
                    <div
                      key={q.id}
                      id={`quest-card-${q.id}`}
                      className={`quest-card ${q.claimed ? "claimed" : q.done ? "ready" : ""}`}
                    >
                      <div className="quest-card-main">
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          <span
                            className="res-trait-pill"
                            style={{
                              fontSize: 9,
                              background: q.isDirective ? "#E2F2F0" : undefined,
                              color: q.isDirective ? "#2E6F6B" : undefined,
                              borderColor: q.isDirective ? "#B9DFDC" : undefined,
                            }}
                          >
                            {q.isDirective ? "★ Directive" : `Ch. ${q.chapter || 1}`}
                          </span>
                          <span className="pm-label" style={{ fontSize: 12.5 }}>{q.title}</span>
                          <span className="res-trait-pill" style={{ fontSize: 9.5 }}>+₱{q.reward.toLocaleString()}</span>
                        </div>
                        <span className="pm-hint" style={{ fontSize: 11 }}>{q.desc}</span>
                        <div className="quest-progress">
                          <div
                            className="quest-progress-fill"
                            style={{
                              width: `${q.pct}%`,
                              background: q.done ? "var(--accent-sage)" : "var(--accent-teal)",
                            }}
                          />
                        </div>
                        <span className="pm-hint" style={{ fontSize: 10 }}>
                          {q.current}/{q.target} ({q.pct}%)
                        </span>
                      </div>

                      {q.claimed ? (
                        <span className="status-chip" style={{ background: "#E2F2F0", color: "#2E6F6B", borderColor: "#B9DFDC" }}>
                          <Icons.Check style={{ width: 11, height: 11 }} /> Done
                        </span>
                      ) : q.done ? (
                        <button
                          id={`quest-claim-${q.id}`}
                          type="button"
                          className="quest-claim-btn"
                          onClick={() => claimQuest(q)}
                        >
                          Claim +₱{q.reward.toLocaleString()}
                        </button>
                      ) : q.action ? (
                        <button
                          id={`quest-action-${q.id}`}
                          type="button"
                          className="task-action-btn"
                          onClick={() => {
                            setShowQuestsModal(false);
                            handleQuestAction(q);
                          }}
                        >
                          {q.action.label}
                        </button>
                      ) : (
                        <span className="res-trait-pill">{q.pct}%</span>
                      )}
                    </div>
                  ))}
                </div>
              </>
            ) : questsModalTab === "rank" ? (
              <div id="rank-panel" className="rank-panel">
                <div className="rank-hero">
                  <div>
                    <div className="pm-hint" style={{ fontSize: 10.5 }}>
                      {BARANGAYS[activePresetKey]?.name || "Barangay"}
                    </div>
                    <div className="pm-label" style={{ fontSize: 19 }}>{rating.title}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="rank-stars-row">
                      {[1, 2, 3, 4, 5].map((idx) => (
                        <Icons.Star
                          key={idx}
                          style={{
                            width: 17,
                            height: 17,
                            color: rating.stars >= idx - 0.2 ? "#E59D17" : "#D4CCC0",
                            fill: rating.stars >= idx ? "#F6CF69" : rating.stars >= idx - 0.5 ? "#FCE4A2" : "none",
                          }}
                        />
                      ))}
                    </div>
                    <div className="pm-hint" style={{ fontSize: 10.5 }}>
                      {rating.stars.toFixed(1)} / 5.0 · Score {rating.score}%
                    </div>
                  </div>
                </div>

                <div className="advisor-score-bar">
                  <div
                    className="advisor-score-fill"
                    style={{
                      width: `${rating.score}%`,
                      background:
                        rating.score >= 80
                          ? "var(--accent-sage)"
                          : rating.score >= 55
                          ? "var(--accent-honey)"
                          : "var(--accent-apricot)",
                    }}
                  />
                </div>

                <div className="advisor-grid">
                  {rating.pillars.map((p) => (
                    <div key={p.id} id={`rank-pillar-${p.id}`} className={`advisor-card ${p.score >= 80 ? "good" : p.score >= 50 ? "warn" : "risk"}`}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                        <span className="pm-label" style={{ fontSize: 12 }}>{p.label}</span>
                        <span className="res-trait-pill" style={{ fontSize: 9.5 }}>{p.weight}</span>
                      </div>
                      <div className="quest-progress" style={{ height: 6 }}>
                        <div
                          className="quest-progress-fill"
                          style={{
                            width: `${p.score}%`,
                            background: p.score >= 80 ? "var(--accent-sage)" : p.score >= 50 ? "var(--accent-honey)" : "var(--accent-apricot)",
                          }}
                        />
                      </div>
                      <span className="pm-hint" style={{ fontSize: 10 }}>{p.score}%</span>
                    </div>
                  ))}
                </div>

                <div className="rank-hint-card">
                  <strong>Next Step:</strong> {rating.nextHint}
                </div>
              </div>
            ) : (
              <div id="readiness-panel" className="advisor-panel">
                <div className="advisor-score-head">
                  <div>
                    <div className="pm-hint" style={{ fontSize: 10.5 }}>Typhoon Preparedness</div>
                    <div className="pm-label" style={{ fontSize: 18 }}>{readiness.overallScore}% Ready</div>
                  </div>
                  <span
                    className="status-chip"
                    style={{
                      background: readiness.overallScore >= 80 ? "#E2F2F0" : readiness.overallScore >= 55 ? "#FFF5DA" : "#FBEAE5",
                      color: readiness.overallScore >= 80 ? "#2E6F6B" : readiness.overallScore >= 55 ? "#8F6111" : "#B54535",
                      borderColor: readiness.overallScore >= 80 ? "#B9DFDC" : readiness.overallScore >= 55 ? "#EDD18C" : "#E7B3A4",
                    }}
                  >
                    {readiness.overallScore >= 80 ? "Strong" : readiness.overallScore >= 55 ? "Fair" : "Vulnerable"}
                  </span>
                </div>
                <div className="advisor-score-bar">
                  <div
                    className="advisor-score-fill"
                    style={{
                      width: `${readiness.overallScore}%`,
                      background:
                        readiness.overallScore >= 80
                          ? "var(--accent-sage)"
                          : readiness.overallScore >= 55
                          ? "var(--accent-honey)"
                          : "var(--accent-apricot)",
                    }}
                  />
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  <span className="pm-boost-chip">
                    <Icons.Star style={{ width: 10, height: 10 }} />
                    Avg Boost +{metrics.avgBoostPct || 0}% · {metrics.landmarkCount || 0} Landmarks · {metrics.epicCount || 0} Epic
                  </span>
                </div>

                <div className="advisor-grid">
                  {readiness.checks.map((ck) => {
                    const chipCol =
                      ck.status === "good"
                        ? { bg: "#E2F2F0", fg: "#2E6F6B", bd: "#B9DFDC", lbl: "Good" }
                        : ck.status === "warn"
                        ? { bg: "#FFF5DA", fg: "#8F6111", bd: "#EDD18C", lbl: "Watch" }
                        : { bg: "#FBEAE5", fg: "#B54535", bd: "#E7B3A4", lbl: "Risk" };
                    return (
                      <div key={ck.id} id={`advisor-check-${ck.id}`} className={`advisor-card ${ck.status}`}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                          <span className="pm-label" style={{ fontSize: 12 }}>{ck.title}</span>
                          <span
                            className="status-chip"
                            style={{ fontSize: 9.5, padding: "2px 7px", background: chipCol.bg, color: chipCol.fg, borderColor: chipCol.bd }}
                          >
                            {chipCol.lbl} · {ck.score}%
                          </span>
                        </div>
                        <span className="pm-hint" style={{ fontSize: 11, lineHeight: 1.35 }}>{ck.detail}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="advisor-actions">
                  <button
                    id="advisor-spot-risk"
                    type="button"
                    className="paper-pill"
                    onClick={handleSpotRisk}
                  >
                    <Icons.Crosshair style={{ width: 12, height: 12 }} />
                    Spot Weakest Home
                  </button>
                  <button
                    id="advisor-flow-lens"
                    type="button"
                    className="paper-pill active"
                    onClick={() => {
                      setOverlayMode("flow");
                      setShowQuestsModal(false);
                      sound.playUiTick();
                      showToast("Lens: Hydro Flow & Vulnerability");
                    }}
                  >
                    <Icons.Waves style={{ width: 12, height: 12 }} />
                    Open Flood Flow Lens
                  </button>
                </div>
              </div>
            )}

            <div style={{ textAlign: "right" }}>
              <button type="button" className="paper-pill active" onClick={() => setShowQuestsModal(false)}>
                Keep Building
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Link Modal */}
      {showShareModal && (
        <div className="modal-backdrop" onClick={() => setShowShareModal(false)}>
          <div className="para-card hud-interactive" style={{ padding: 24, maxWidth: 440, width: "100%" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <h2 className="heading-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Icons.Share2 style={{ color: "var(--accent-apricot)" }} /> Share Barangay Link
              </h2>
              <button className="pm-icon-btn" onClick={() => setShowShareModal(false)}>
                <Icons.X style={{ width: 14, height: 14 }} />
              </button>
            </div>
            <p style={{ fontSize: 12.5, color: "var(--ink-muted)", marginBottom: 14, lineHeight: 1.5 }}>
              Share this link to load your custom barangay architecture, colors, flood defenses, and weather mood.
            </p>
            <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              <input
                id="share-url-input"
                type="text"
                readOnly
                value={shareUrl}
                className="pm-input"
              />
              <button id="share-copy-btn" className="paper-pill active" style={{ padding: "6px 14px" }} onClick={copyToClipboard}>
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <div style={{ textAlign: "right" }}>
              <button className="paper-pill" onClick={() => setShowShareModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {/* Barangay Captain's Quick Guide & Controls Modal */}
      {showGuideModal && (
        <div className="modal-backdrop" onClick={() => setShowGuideModal(false)}>
          <div id="guide-modal" className="para-card hud-interactive guide-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
              <h2 className="heading-title" style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 18 }}>
                <Icons.HelpCircle style={{ color: "var(--accent-teal-deep)" }} /> Barangay Captain&apos;s Quick Guide
              </h2>
              <button className="pm-icon-btn" onClick={() => setShowGuideModal(false)} aria-label="Close guide">
                <Icons.X style={{ width: 14, height: 14 }} />
              </button>
            </div>

            <div className="popover-section-lbl" style={{ marginBottom: 5 }}>HOW TO PLAY (3 STEPS)</div>
            <div className="guide-steps-grid">
              <div className="guide-step-card">
                <span className="guide-step-num">1</span>
                <strong>Build &amp; Elevate Homes</strong>
                <p>Place houses, bakeries &amp; civic shelters from <b>Homes &amp; Civic</b>. Click any building to raise <b>Flood Stilts</b> (+0.3m to +0.9m) or upgrade to Lv.5.</p>
              </div>
              <div className="guide-step-card">
                <span className="guide-step-num">2</span>
                <strong>Shape Waterways &amp; Defenses</strong>
                <p>Use <b>Terrain &amp; Paths</b> and <b>Flood Defense</b> to carve canals, plant mangroves &amp; bioswales, and chain seawalls/sandbags end-to-end (drag to link walls). Street &amp; canal brushes preserve standing lots.</p>
              </div>
              <div className="guide-step-card">
                <span className="guide-step-num">3</span>
                <strong>Test Typhoon Signals 1–4</strong>
                <p>Trigger <b>Sig 1–4</b> in <b>Weather &amp; Typhoon</b>, inspect <b>Overlays</b> (Elevation / Water Flow) to spot weak homes, and claim resilience grants.</p>
              </div>
            </div>

            <div className="popover-section-lbl" style={{ margin: "8px 0 5px" }}>WHERE EVERYTHING LIVES (4 HUD GROUPS)</div>
            <div className="guide-zones-grid">
              <div className="guide-zone-item">
                <b>Top-Left · Barangay Status</b>
                <span>Switch scenarios &amp; saves, view Star Rank, toggle Sandbox/Budget, and check Dry Homes, Pop, Morale &amp; Water.</span>
              </div>
              <div className="guide-zone-item">
                <b>Left · Next Goal &amp; Requests</b>
                <span>Your #1 active chapter goal, neighbor Requests, and full Bayanihan Goals / Readiness checklist.</span>
              </div>
              <div className="guide-zone-item">
                <b>Top-Right · Overlays, View &amp; Menu</b>
                <span>Flood data Overlays, Camera/Sunset/Fiesta/Art Style, Photo Studio, this Guide, Sound, Share &amp; Reset.</span>
              </div>
              <div className="guide-zone-item">
                <b>Bottom · Weather &amp; Build Dock</b>
                <span>Left: Pause, Speed, Rain &amp; Typhoon tests. Right: Live/Build mode, Inspect, Terrain, Homes, Defense &amp; Undo/Redo.</span>
              </div>
            </div>

            <div className="popover-section-lbl" style={{ margin: "8px 0 5px" }}>CONTROLS CHEAT-SHEET</div>
            <div className="guide-controls-grid">
              <div className="guide-ctrl-box">
                <b>Mouse &amp; Keyboard</b>
                <div className="guide-ctrl-list guide-ctrl-list--kbd">
                  <span><span className="key-cap">WASD</span> / Arrows — Pan camera</span>
                  <span><span className="key-cap">Q</span> / <span className="key-cap">E</span> — Orbit left / right</span>
                  <span><span className="key-cap">L</span> — Cycle data overlays</span>
                  <span><span className="key-cap">G</span> — Toggle Auto-Face street</span>
                  <span><span className="key-cap">R</span> — Rotate building (+45°)</span>
                  <span><span className="key-cap">X</span> — Bulldoze building / defense</span>
                  <span><span className="key-cap">[</span> / <span className="key-cap">]</span> — Terrain brush size</span>
                  <span><span className="key-cap">Ctrl+Z</span> / <span className="key-cap">Y</span> — Undo / Redo</span>
                  <span><span className="key-cap">Space</span> — Pause / Resume sim</span>
                  <span><span className="key-cap">H</span> — Photo Studio</span>
                </div>
              </div>
              <div className="guide-ctrl-box">
                <b>Touch (Phone &amp; Tablet)</b>
                <div className="guide-ctrl-list">
                  <span><b>1-finger drag</b> — Orbit diorama (or paint when Terrain tool is active)</span>
                  <span><b>2-finger pinch / drag</b> — Zoom in/out &amp; pan smoothly</span>
                  <span><b>Tap home / resident</b> — Inspect &amp; open customization sheet</span>
                  <span><b>Tap Build → Style</b> — Pre-customize building colors &amp; stilts before tapping the map to place</span>
                </div>
              </div>
            </div>

            <div style={{ textAlign: "right", marginTop: 10 }}>
              <button id="guide-close-btn" type="button" className="paper-pill active" style={{ padding: "6px 16px" }} onClick={() => setShowGuideModal(false)}>
                Got It — Let&apos;s Build!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
