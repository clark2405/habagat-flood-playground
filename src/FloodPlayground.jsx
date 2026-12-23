import React, { useRef, useEffect, useState, useCallback, useMemo } from "react";
import ThreeCanvas from "./ThreeCanvas";
import { sound } from "./audio";
import { Icons } from "./components/Icons";
import ParamakerPanel from "./components/ParamakerPanel";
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
import {
  BARANGAYS,
  BUILDING_CATALOG,
  ELEMENT_CATALOG,
  TYPHOON_SIGNALS,
  normalizeHouse,
  createDefaultHouse,
  createDefaultElement,
  computeBarangayMetrics,
  encodeTypedArray,
  decodeFloat32Array,
  decodeUint8Array,
} from "./barangayData";

const STORAGE_KEY = "habagat_cluster_v2";

const VISUAL_STYLES = [
  { id: "ink", label: "Paralives Ink" },
  { id: "pastel", label: "Soft Pastel" },
  { id: "clean", label: "Clean 3D" },
];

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
  return {
    houses: preset.houses.map((h, i) => normalizeHouse(h, i)),
    elements: (meta.starterElements || []).map((el) => ({ ...el })),
    budget: meta.startBudget,
    completedSignals: [],
    sim: createSim(key),
  };
}

function restoreBarangayFromRecord(key, rec) {
  const base = buildInitialBarangay(key);
  if (!rec) return base;
  const sim = createSim(key);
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
  const elements = Array.isArray(rec.elements) ? rec.elements : base.elements;
  syncElementsToSim(sim, elements, houses);
  return {
    houses,
    elements,
    budget: typeof rec.budget === "number" ? rec.budget : base.budget,
    completedSignals: Array.isArray(rec.completedSignals) ? rec.completedSignals : [],
    sim,
  };
}

function snapshotBarangay(sim, houses, elements, budget, completedSignals) {
  return {
    houses,
    elements,
    budget,
    completedSignals,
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
];

export default function FloodPlayground() {
  const sim = useRef(null);
  const clusterStoreRef = useRef(loadClusterStore());
  const nextIdRef = useRef(Date.now());
  const lastSoundTimeRef = useRef(0);
  const signalRef = useRef({ id: "calm", remaining: 0, startHouses: 0 });
  const statsRef = useRef({ water: 0, flooded: 0, floodedHouses: 0, stiltProtectedHouses: 0, mangroveCount: 0, drainCount: 0, tick: 0 });

  const initData = useMemo(() => {
    try {
      if (window.location.hash.startsWith("#map=")) {
        const json = atob(window.location.hash.slice(5));
        const parsed = JSON.parse(json);
        const key = PRESETS[parsed.preset] ? parsed.preset : "coastal";
        const base = buildInitialBarangay(key);
        const houses = Array.isArray(parsed.houses) ? parsed.houses.map((h, i) => normalizeHouse(h, i)) : base.houses;
        const elements = Array.isArray(parsed.elements) ? parsed.elements : base.elements;
        syncElementsToSim(base.sim, elements, houses);
        return {
          key,
          ...base,
          houses,
          elements,
          rain: typeof parsed.rain === "number" ? parsed.rain : 0,
          storm: Boolean(parsed.storm),
          timeOfDay: parsed.timeOfDay || "day",
        };
      }
    } catch {
      // Ignore malformed hash links
    }
    const store = clusterStoreRef.current;
    const key = store.lastKey && PRESETS[store.lastKey] ? store.lastKey : "coastal";
    const loaded = restoreBarangayFromRecord(key, store.barangays?.[key]);
    return { key, ...loaded, rain: 0, storm: false, timeOfDay: "day" };
  }, []);

  if (!sim.current) {
    sim.current = initData.sim;
    syncElementsToSim(sim.current, initData.elements, initData.houses);
  }

  const [activePresetKey, setActivePresetKey] = useState(initData.key);
  const [mapEpoch, setMapEpoch] = useState(0);
  const [houses, setHouses] = useState(initData.houses);
  const [elements, setElements] = useState(initData.elements);
  const [budget, setBudget] = useState(initData.budget);
  const [completedSignals, setCompletedSignals] = useState(initData.completedSignals);
  const [sandboxMode, setSandboxMode] = useState(true);

  const [uiMode, setUiMode] = useState("build"); // "live" | "build"
  const [visualStyle, setVisualStyle] = useState("ink"); // "ink" | "pastel" | "clean"
  const [simSpeed, setSimSpeed] = useState(1); // 1 | 2

  const [activeTab, setActiveTab] = useState("select"); // select | terrain | build | defense
  const [tool, setTool] = useState("select");
  const [brushRadius, setBrushRadius] = useState(3);
  const [brushStrength, setBrushStrength] = useState(1);

  const [selectedItem, setSelectedItem] = useState(null);
  const [templateHouse, setTemplateHouse] = useState(() => createDefaultHouse("school", 0, 0, 0));
  const [templateElement, setTemplateElement] = useState(() => createDefaultElement("seawall", 0, 0, 0));

  const [rain, setRain] = useState(initData.rain);
  const [storm, setStorm] = useState(initData.storm);
  const [activeSignalId, setActiveSignalId] = useState(initData.storm ? "sig3" : "calm");
  const [signalRemaining, setSignalRemaining] = useState(0);
  const [timeOfDay, setTimeOfDay] = useState(initData.timeOfDay);
  const [running, setRunning] = useState(true);
  const [muted, setMuted] = useState(false);
  const [cameraPreset, setCameraPreset] = useState("isometric");

  const [showShareModal, setShowShareModal] = useState(false);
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
  brushRadiusRef.current = brushRadius;
  brushStrengthRef.current = brushStrength;
  activeKeyRef.current = activePresetKey;
  simSpeedRef.current = simSpeed;

  const showToast = useCallback((msg) => setToast(msg), []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    syncElementsToSim(sim.current, elements, houses);
  }, [elements, houses]);

  const persistCurrentBarangay = useCallback((keyOverride) => {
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
      completedRef.current
    );
    saveClusterStore(store);
  }, []);

  useEffect(() => {
    const id = setTimeout(() => persistCurrentBarangay(), 450);
    return () => clearTimeout(id);
  }, [houses, elements, budget, completedSignals, persistCurrentBarangay]);

  const switchBarangay = useCallback(
    (nextKey) => {
      if (!PRESETS[nextKey] || nextKey === activeKeyRef.current) return;
      persistCurrentBarangay(activeKeyRef.current);
      const store = clusterStoreRef.current;
      const loaded = restoreBarangayFromRecord(nextKey, store.barangays?.[nextKey]);
      sim.current = loaded.sim;
      setActivePresetKey(nextKey);
      setHouses(loaded.houses);
      setElements(loaded.elements);
      setBudget(loaded.budget);
      setCompletedSignals(loaded.completedSignals);
      setSelectedItem(null);
      setStorm(false);
      setRain(0);
      setActiveSignalId("calm");
      setSignalRemaining(0);
      signalRef.current = { id: "calm", remaining: 0, startHouses: loaded.houses.length };
      sound.setStorm(false);
      setMapEpoch((e) => e + 1);
      store.lastKey = nextKey;
      saveClusterStore(store);
      sound.playPop(440);
      showToast(`Switched to ${BARANGAYS[nextKey].name}`);
    },
    [persistCurrentBarangay, showToast]
  );

  const resetCurrentBarangay = useCallback(() => {
    const fresh = buildInitialBarangay(activeKeyRef.current);
    syncElementsToSim(fresh.sim, fresh.elements, fresh.houses);
    sim.current = fresh.sim;
    setHouses(fresh.houses);
    setElements(fresh.elements);
    setBudget(fresh.budget);
    setCompletedSignals([]);
    setSelectedItem(null);
    setStorm(false);
    setRain(0);
    setActiveSignalId("calm");
    setSignalRemaining(0);
    signalRef.current = { id: "calm", remaining: 0, startHouses: fresh.houses.length };
    sound.setStorm(false);
    setMapEpoch((e) => e + 1);
    const store = clusterStoreRef.current;
    if (store.barangays) delete store.barangays[activeKeyRef.current];
    saveClusterStore(store);
    showToast(`Reset ${BARANGAYS[activeKeyRef.current].name} to default layout`);
  }, [showToast]);

  // ── Core CA Simulation Loop ──
  useEffect(() => {
    let raf;
    let frame = 0;
    const loop = () => {
      if (running && sim.current) {
        const substeps = simSpeedRef.current === 2 ? 4 : 2;
        let latest = null;
        for (let s = 0; s < substeps; s++) {
          latest = simStep(sim.current, rainRef.current, stormRef.current, housesRef.current) || latest;
        }
        if (latest) {
          statsRef.current = latest;
          if (frame % 3 === 0) setStats(latest);

          const sig = signalRef.current;
          if (sig.remaining > 0) {
            sig.remaining -= substeps;
            if (frame % 6 === 0) setSignalRemaining(Math.max(0, sig.remaining));
            if (sig.remaining <= 0) {
              const sigSpec = TYPHOON_SIGNALS.find((t) => t.id === sig.id);
              const totalH = Math.max(1, housesRef.current.length);
              const floodRatio = latest.floodedHouses / totalH;
              if (sigSpec && sigSpec.reward > 0 && floodRatio <= 0.2) {
                setBudget((b) => b + sigSpec.reward);
                setCompletedSignals((prev) =>
                  prev.includes(sigSpec.id) ? prev : [...prev, sigSpec.id]
                );
                showToast(
                  `Passed ${sigSpec.label}! Only ${latest.floodedHouses}/${housesRef.current.length} flooded · +₱${sigSpec.reward.toLocaleString()} grant`
                );
                sound.playPop(640);
              } else if (sigSpec) {
                showToast(
                  `${sigSpec.label} ended — ${latest.floodedHouses}/${housesRef.current.length} homes flooded. Raise stilts or add pumps!`
                );
              }
              setStorm(false);
              setRain(0);
              setActiveSignalId("calm");
              setSignalRemaining(0);
              sound.setStorm(false);
              signalRef.current = { id: "calm", remaining: 0, startHouses: 0 };
            }
          }
        }
        frame++;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, showToast]);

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
      if (t === "select" || t === "view" || t === "pan" || t.startsWith("build:") || t.startsWith("elem:")) return;

      simPaint(
        S,
        t,
        x,
        y,
        brushRadiusRef.current,
        (affectedTool) => {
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
    },
    [throttledSound]
  );

  const handlePlaceItem = useCallback(
    (gx, gy) => {
      const S = sim.current;
      const t = toolRef.current;
      if (!S) return;
      const cellElev = S.elev[Math.max(0, Math.min(H - 1, gy)) * W + Math.max(0, Math.min(W - 1, gx))];

      if (t.startsWith("build:")) {
        const style = t.slice(6);
        const spec = BUILDING_CATALOG[style];
        if (!spec) return;
        if (cellElev <= SEA_LEVEL) {
          showToast("Raise land above sea level before placing buildings.");
          return;
        }
        if (housesRef.current.some((h) => Math.hypot(h.x - gx, h.y - gy) < 2.1)) {
          showToast("Too close to an existing building.");
          return;
        }
        if (!sandboxMode && budgetRef.current < spec.cost) {
          showToast(`Need ₱${spec.cost.toLocaleString()} — switch to Creative or pass a Signal test!`);
          return;
        }
        const id = ++nextIdRef.current;
        const tpl = templateHouse.style === style ? templateHouse : null;
        const newHouse = createDefaultHouse(style, gx, gy, id, tpl);
        setHouses((prev) => [...prev, newHouse]);
        if (!sandboxMode) setBudget((b) => b - spec.cost);
        setSelectedItem({ kind: "house", id });
        sound.playBuild();
        return;
      }

      if (t.startsWith("elem:")) {
        const kind = t.slice(5);
        const spec = ELEMENT_CATALOG[kind];
        if (!spec) return;
        if (!spec.allowWater && cellElev <= SEA_LEVEL) {
          showToast(`${spec.label} must be placed on dry ground.`);
          return;
        }
        if (!sandboxMode && budgetRef.current < spec.cost) {
          showToast(`Need ₱${spec.cost.toLocaleString()} — switch to Creative or pass a Signal test!`);
          return;
        }
        const id = ++nextIdRef.current;
        const newEl = createDefaultElement(kind, gx, gy, id, templateElement);
        setElements((prev) => [...prev, newEl]);
        if (!sandboxMode) setBudget((b) => b - spec.cost);
        setSelectedItem({ kind: "element", id });
        sound.playBuild();
      }
    },
    [sandboxMode, showToast, templateElement, templateHouse]
  );

  const handleMoveSelected = useCallback((kind, id, x, y) => {
    if (kind === "house") {
      setHouses((prev) => prev.map((h) => (h.id === id ? { ...h, x, y } : h)));
    } else {
      setElements((prev) => prev.map((el) => (el.id === id ? { ...el, x, y } : el)));
    }
  }, []);

  const selectedHouseObj =
    selectedItem?.kind === "house" ? houses.find((h) => h.id === selectedItem.id) || null : null;
  const selectedElementObj =
    selectedItem?.kind === "element" ? elements.find((e) => e.id === selectedItem.id) || null : null;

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
  }, [selectedHouseObj, stats.tick]);

  const handlePanelUpdate = useCallback(
    (patch, costDelta = 0) => {
      if (!panelState) return;
      if (panelState.mode === "selected") {
        if (panelState.kind === "house") {
          setHouses((prev) =>
            prev.map((h) => {
              if (h.id !== panelState.item.id) return h;
              return normalizeHouse({ ...h, ...patch, name: patch.name !== undefined ? patch.name : h.name });
            })
          );
        } else {
          setElements((prev) =>
            prev.map((el) => (el.id === panelState.item.id ? { ...el, ...patch } : el))
          );
        }
        if (costDelta > 0 && !sandboxMode) setBudget((b) => Math.max(0, b - costDelta));
      } else {
        if (panelState.kind === "house") {
          setTemplateHouse((prev) => normalizeHouse({ ...prev, ...patch }));
          if (patch.style) setTool(`build:${patch.style}`);
        } else {
          setTemplateElement((prev) => ({ ...prev, ...patch }));
        }
      }
    },
    [panelState, sandboxMode]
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
      setTemplateHouse({ ...panelState.item, addons: [...(panelState.item.addons || [])] });
      setSelectedItem(null);
      setActiveTab("build");
      setTool(`build:${panelState.item.style}`);
      showToast("Cloned building style — click map to place!");
    } else {
      setTemplateElement({ ...panelState.item });
      setSelectedItem(null);
      setActiveTab("defense");
      setTool(`elem:${panelState.item.kind}`);
      showToast("Cloned defense element — click map to place!");
    }
  }, [panelState, showToast]);

  const handlePanelDemolish = useCallback(() => {
    if (!panelState || panelState.mode !== "selected") return;
    if (panelState.kind === "house") {
      const spec = BUILDING_CATALOG[panelState.item.style];
      setHouses((prev) => prev.filter((h) => h.id !== panelState.item.id));
      if (!sandboxMode && spec) setBudget((b) => b + Math.round(spec.cost * 0.5));
    } else {
      const spec = ELEMENT_CATALOG[panelState.item.kind];
      setElements((prev) => prev.filter((el) => el.id !== panelState.item.id));
      if (!sandboxMode && spec) setBudget((b) => b + Math.round(spec.cost * 0.5));
    }
    setSelectedItem(null);
    sound.playPop(260);
    showToast(sandboxMode ? "Removed from barangay" : "Demolished (50% refunded)");
  }, [panelState, sandboxMode, showToast]);

  const enterLiveMode = () => {
    setUiMode("live");
    setTool("select");
    setSelectedItem(null);
    sound.playPop(420);
  };

  const enterBuildMode = () => {
    setUiMode("build");
    sound.playPop(500);
  };

  const cycleVisualStyle = () => {
    const idx = VISUAL_STYLES.findIndex((s) => s.id === visualStyle);
    const next = VISUAL_STYLES[(idx + 1) % VISUAL_STYLES.length];
    setVisualStyle(next.id);
    showToast(`Graphics: ${next.label}`);
    sound.playPop(520);
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      const k = e.key.toLowerCase();
      if (k === "r") {
        if (selectedHouseObj || selectedElementObj) {
          handlePanelRotate(45);
        } else if (isBuildingTool) {
          setTemplateHouse((prev) => ({ ...prev, rotation: ((prev.rotation || 0) + 45) % 360 }));
          sound.playPop(460);
        } else if (isElementTool) {
          setTemplateElement((prev) => ({ ...prev, rotation: ((prev.rotation || 0) + 45) % 360 }));
          sound.playPop(460);
        }
      } else if (k === "b") {
        setUiMode((m) => (m === "build" ? "live" : "build"));
      } else if (k === "i" && (selectedHouseObj || selectedElementObj)) {
        handlePanelClone();
      } else if (k === "v" || k === "escape") {
        setTool("select");
        setActiveTab("select");
        if (k === "escape") setSelectedItem(null);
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
  }, [selectedHouseObj, selectedElementObj, isBuildingTool, isElementTool, handlePanelRotate, handlePanelClone, handlePanelDemolish]);

  const triggerSignal = (sig) => {
    setActiveSignalId(sig.id);
    setRain(sig.rain);
    setStorm(sig.storm);
    sound.setStorm(sig.storm);
    if (sig.surge > 0 && sim.current) {
      sim.current.surgeTicks = sig.surge;
    }
    if (sig.duration > 0) {
      signalRef.current = { id: sig.id, remaining: sig.duration, startHouses: houses.length };
      setSignalRemaining(sig.duration);
      showToast(`${sig.label}: ${sig.desc}`);
    } else {
      signalRef.current = { id: "calm", remaining: 0, startHouses: 0 };
      setSignalRemaining(0);
    }
  };

  const generateShareLink = () => {
    const exportData = {
      preset: activePresetKey,
      houses,
      elements,
      rain,
      storm,
      timeOfDay,
    };
    const hash = btoa(JSON.stringify(exportData));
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
    () => computeBarangayMetrics(houses, elements, stats),
    [houses, elements, stats]
  );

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

  const currentStyleLabel = VISUAL_STYLES.find((s) => s.id === visualStyle)?.label || "Paralives Ink";
  const viewportClass = `game-viewport ${storm ? "hud-card-storm" : timeOfDay === "night" ? "hud-card-night" : ""}`;

  return (
    <div className={viewportClass}>
      <ThreeCanvas
        simRef={sim}
        tool={tool}
        storm={storm}
        rain={rain}
        timeOfDay={timeOfDay}
        visualStyle={visualStyle}
        brushRadius={brushRadius}
        cameraPreset={cameraPreset}
        onPaint={handlePaint}
        onSelect={(item) => setSelectedItem(item)}
        onMoveSelected={handleMoveSelected}
        onPlaceItem={handlePlaceItem}
        onResidentStats={setResidentStats}
        selectedItem={selectedItem}
        ghostSpec={ghostSpec}
        houses={houses}
        elements={elements}
        presetType={activePresetKey}
        mapEpoch={mapEpoch}
      />

      {toast && (
        <div id="habagat-toast" className="toast-banner">
          <Icons.Sparkles style={{ width: 13, height: 13, color: "#E9B44C" }} />
          <span>{toast}</span>
        </div>
      )}

      <div className="hud-overlay">
        {/* ── Top-Left: Barangay Postcard & Vitals ── */}
        <div className="corner-top-left hud-interactive">
          <div className="para-card postcard-card">
            <div className="postcard-head">
              <span className="brand-badge">
                <Icons.Home style={{ width: 16, height: 16 }} />
              </span>
              <h1 className="heading-title">
                HABAGAT <span style={{ color: "var(--accent-apricot)" }}>3D</span>
              </h1>
              <span
                className="status-chip"
                style={{
                  background: `${threatColor}1A`,
                  color: threatColor,
                  borderColor: `${threatColor}44`,
                }}
              >
                <span className="pm-status-dot" style={{ background: threatColor }} />
                {threatLabel}
              </span>
              <button
                id="mode-toggle-btn"
                className={`paper-pill ${sandboxMode ? "mode-sandbox" : "mode-captain"}`}
                style={{ marginLeft: "auto" }}
                onClick={() => {
                  setSandboxMode((m) => !m);
                  sound.playPop(520);
                }}
                title="Toggle Creative Sandbox vs Barangay Captain budget mode"
              >
                <Icons.Coins style={{ width: 11, height: 11 }} />
                {sandboxMode ? "∞ Sandbox" : `₱${budget.toLocaleString()}`}
              </button>
            </div>

            <div className="barangay-tabs">
              {Object.values(BARANGAYS).map((b) => {
                const isDone =
                  activePresetKey === b.id
                    ? completedSignals.length > 0
                    : (clusterStoreRef.current.barangays?.[b.id]?.completedSignals?.length || 0) > 0;
                return (
                  <button
                    key={b.id}
                    id={`barangay-btn-${b.id}`}
                    className={`paper-pill ${activePresetKey === b.id ? "active" : ""}`}
                    onClick={() => switchBarangay(b.id)}
                    title={b.subtitle}
                  >
                    {isDone && <span className="trophy-dot" />}
                    {b.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="para-card vitals-row">
            <span className="vital-chip">
              <Icons.Home style={{ width: 12, height: 12, color: stats.floodedHouses > 0 ? "#D9533D" : "#558B58" }} />
              <strong style={{ color: stats.floodedHouses > 0 ? "#D9533D" : "#558B58" }}>
                {Math.max(0, houses.length - stats.floodedHouses)}/{houses.length}
              </strong> dry
            </span>
            {stats.stiltProtectedHouses > 0 && (
              <span className="vital-chip" style={{ color: "#2D7A73" }}>
                <Icons.Shield style={{ width: 12, height: 12, color: "#5AA8A4" }} />
                <strong>{stats.stiltProtectedHouses}</strong> stilted
              </span>
            )}
            <span className="vital-chip">
              <Icons.Users style={{ width: 12, height: 12, color: "#6BA5CE" }} />
              <strong>{metrics.population}</strong> · {metrics.shelterCapacity} shelter
              {residentStats.evacuating > 0 && ` · evac ${residentStats.sheltered}/${residentStats.evacuating}`}
            </span>
            <span className="vital-chip">
              <Icons.Smile style={{ width: 12, height: 12, color: "#C98718" }} />
              <strong>{metrics.morale}%</strong>
            </span>
            <span className="vital-chip">
              <Icons.Droplet style={{ width: 12, height: 12, color: "#5AA8A4" }} />
              <strong>{stats.water.toFixed(0)}</strong>m³
            </span>
          </div>
        </div>

        {/* ── Top-Right: Studio, Lighting, Camera & Visual Style Bubbles ── */}
        <div className="corner-top-right hud-interactive">
          <div className="para-card bubble-cluster">
            <button
              id="style-cycle-btn"
              className="bubble-btn style-pill"
              onClick={cycleVisualStyle}
              title="Switch 3D Rendering Style (Ink / Pastel / Clean)"
            >
              <Icons.Palette style={{ width: 13, height: 13 }} />
              {currentStyleLabel}
            </button>

            <span className="cluster-sep" />

            <button
              id="mood-day"
              className={`bubble-btn ${timeOfDay === "day" ? "active" : ""}`}
              onClick={() => setTimeOfDay("day")}
              title="Sunny Day"
            >
              <Icons.Sun style={{ width: 13, height: 13 }} />
            </button>
            <button
              id="mood-sunset"
              className={`bubble-btn ${timeOfDay === "sunset" ? "active" : ""}`}
              onClick={() => setTimeOfDay("sunset")}
              title="Golden Sunset"
            >
              <Icons.Sunset style={{ width: 13, height: 13 }} />
            </button>
            <button
              id="mood-night"
              className={`bubble-btn ${timeOfDay === "night" ? "active" : ""}`}
              onClick={() => setTimeOfDay("night")}
              title="Cozy Night Lights"
            >
              <Icons.Moon style={{ width: 13, height: 13 }} />
            </button>

            <span className="cluster-sep" />

            <button
              id="cam-iso"
              className={`bubble-btn ${cameraPreset === "isometric" ? "active" : ""}`}
              onClick={() => setCameraPreset("isometric")}
            >
              Iso
            </button>
            <button
              id="cam-top"
              className={`bubble-btn ${cameraPreset === "top" ? "active" : ""}`}
              onClick={() => setCameraPreset("top")}
            >
              Top
            </button>
            <button
              id="cam-street"
              className={`bubble-btn ${cameraPreset === "street" ? "active" : ""}`}
              onClick={() => setCameraPreset("street")}
            >
              Street
            </button>

            <span className="cluster-sep" />

            <button
              id="btn-mute"
              className="bubble-btn"
              onClick={() => setMuted(sound.toggleMute())}
              title="Toggle Sound"
            >
              {muted ? <Icons.VolumeX style={{ width: 13, height: 13 }} /> : <Icons.Volume2 style={{ width: 13, height: 13 }} />}
            </button>
            <button
              id="btn-share"
              className="bubble-btn"
              onClick={generateShareLink}
              title="Share Barangay Link"
            >
              <Icons.Share2 style={{ width: 13, height: 13 }} />
            </button>
            <button
              id="btn-reset"
              className="bubble-btn danger-soft"
              onClick={resetCurrentBarangay}
              title="Reset this barangay"
            >
              <Icons.Refresh style={{ width: 13, height: 13 }} />
            </button>
          </div>
        </div>

        {/* ── Bottom-Left: Paralives Live/Build Medallion & Weather Pod ── */}
        <div className="corner-bottom-left hud-interactive">
          <div className="mode-medallions">
            <button
              id="mode-live-btn"
              className={`medallion-btn ${uiMode === "live" ? "active-live" : ""}`}
              onClick={enterLiveMode}
              title="Live Mode — Hide build shelf & watch residents (B)"
            >
              <span className="medallion-icon">
                <Icons.Smile style={{ width: 15, height: 15 }} />
              </span>
              Live
            </button>
            <button
              id="mode-build-btn"
              className={`medallion-btn ${uiMode === "build" ? "active-build" : ""}`}
              onClick={enterBuildMode}
              title="Build Mode — Homes, terrain & defenses (B)"
            >
              <span className="medallion-icon">
                <Icons.Hammer style={{ width: 14, height: 14 }} />
              </span>
              Build
            </button>
          </div>

          <div className="para-card clock-weather-pod">
            <div className="clock-row">
              <button
                id="btn-pause"
                className="paper-pill"
                style={{ padding: "4px 9px" }}
                onClick={() => {
                  setRunning((r) => !r);
                  sound.playPop(360);
                }}
                title="Pause / Resume (Space)"
              >
                {running ? <Icons.Pause style={{ width: 11, height: 11 }} /> : <Icons.Play style={{ width: 11, height: 11 }} />}
              </button>
              <button
                id="btn-speed"
                className={`paper-pill ${simSpeed === 2 ? "active" : ""}`}
                style={{ padding: "4px 9px" }}
                onClick={() => setSimSpeed((s) => (s === 1 ? 2 : 1))}
                title="Simulation Speed (1× / 2×)"
              >
                <Icons.FastForward style={{ width: 11, height: 11 }} />
                {simSpeed}×
              </button>
              <div className="rain-mini">
                <Icons.CloudRain style={{ width: 12, height: 12 }} />
                <input
                  id="rain-slider"
                  type="range"
                  min="0"
                  max="14"
                  value={rain}
                  onChange={(e) => setRain(+e.target.value)}
                  className="para-slider"
                  style={{ width: 62 }}
                  title={`Rain intensity: ${rain}`}
                />
                <span style={{ minWidth: 16, textAlign: "right", color: "var(--ink)" }}>{rain}</span>
              </div>
            </div>

            <div className="sig-row">
              {TYPHOON_SIGNALS.map((sig) => (
                <button
                  key={sig.id}
                  id={`signal-${sig.id}`}
                  className={`sig-chip ${sig.id === "calm" ? "calm" : ""} ${activeSignalId === sig.id ? "active" : ""}`}
                  onClick={() => triggerSignal(sig)}
                  title={sig.desc}
                >
                  {sig.id !== "calm" && completedSignals.includes(sig.id) && (
                    <span className="trophy-dot" />
                  )}
                  {sig.id === "calm" ? "Calm" : `S${sig.id.slice(3)}`}
                  {activeSignalId === sig.id && signalRemaining > 0 && (
                    <span style={{ opacity: 0.9 }}> {Math.ceil(signalRemaining / 60)}s</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Bottom-Center: Illustrated Paralives Build Catalog Shelf ── */}
        <div className={`catalog-shelf-wrap hud-interactive ${uiMode === "live" ? "hidden-live" : ""}`}>
          <div className="shelf-header-row">
            <div className="folder-tabs">
              <button
                id="tab-select"
                className={`folder-tab ${activeTab === "select" ? "active" : ""}`}
                onClick={() => {
                  setActiveTab("select");
                  setTool("select");
                  sound.playPop(440);
                }}
              >
                <Icons.Cursor style={{ width: 12, height: 12 }} /> Select
              </button>
              <button
                id="tab-terrain"
                className={`folder-tab ${activeTab === "terrain" ? "active" : ""}`}
                onClick={() => {
                  setActiveTab("terrain");
                  setSelectedItem(null);
                  if (!TERRAIN_TOOLS.some((t) => t.id === tool)) setTool("raise");
                  sound.playPop(460);
                }}
              >
                <Icons.Mountain style={{ width: 12, height: 12 }} /> Terrain & Paths
              </button>
              <button
                id="tab-build"
                className={`folder-tab ${activeTab === "build" ? "active" : ""}`}
                onClick={() => {
                  setActiveTab("build");
                  setSelectedItem(null);
                  setTemplateHouse((prev) =>
                    prev.style === "house" ? prev : createDefaultHouse("house", 0, 0, 0)
                  );
                  setTool("build:house");
                  sound.playPop(490);
                }}
              >
                <Icons.Home style={{ width: 12, height: 12 }} /> Homes & Civic
              </button>
              <button
                id="tab-defense"
                className={`folder-tab ${activeTab === "defense" ? "active" : ""}`}
                onClick={() => {
                  setActiveTab("defense");
                  setSelectedItem(null);
                  setTool("elem:seawall");
                  setTemplateElement((prev) =>
                    prev.kind === "seawall" ? prev : createDefaultElement("seawall", 0, 0, 0)
                  );
                  sound.playPop(510);
                }}
              >
                <Icons.Shield style={{ width: 12, height: 12 }} /> Defense & Yard
              </button>
            </div>

            {activeTab === "terrain" && (
              <div className="brush-inline-pill">
                <span>Size <strong>{brushRadius}</strong></span>
                <input
                  id="brush-size-slider"
                  type="range"
                  min="1"
                  max="7"
                  step="1"
                  value={brushRadius}
                  onChange={(e) => setBrushRadius(+e.target.value)}
                  className="para-slider"
                  style={{ width: 64 }}
                />
                {[
                  { v: 0.55, l: "Soft" },
                  { v: 1.0, l: "Med" },
                  { v: 1.75, l: "Firm" },
                ].map((st) => (
                  <button
                    key={st.l}
                    id={`strength-${st.l.toLowerCase()}`}
                    className={`paper-pill ${brushStrength === st.v ? "active" : ""}`}
                    style={{ padding: "2px 7px", fontSize: 10 }}
                    onClick={() => setBrushStrength(st.v)}
                  >
                    {st.l}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="para-card catalog-body">
            {activeTab === "select" && (
              <div className="select-hint-card">
                <Icons.Cursor style={{ width: 18, height: 18, color: "var(--accent-apricot)", flexShrink: 0 }} />
                <span>
                  Click any house or seawall to open the <strong>Paramaker</strong> &amp; Color Wheel · Drag to move ·
                  <span className="key-cap">R</span> rotate ·
                  <span className="key-cap">I</span> clone ·
                  <span className="key-cap">B</span> Live/Build ·
                  <span className="key-cap">Del</span> remove
                </span>
              </div>
            )}

            {activeTab === "terrain" && (
              <div className="catalog-cards-strip">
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

            {activeTab === "build" && (
              <div className="catalog-cards-strip">
                {Object.values(BUILDING_CATALOG).map((b) => {
                  const cantAfford = !sandboxMode && budget < b.cost;
                  return (
                    <button
                      key={b.id}
                      id={`build-${b.id}`}
                      className={`cat-card ${tool === `build:${b.id}` ? "active" : ""}`}
                      disabled={cantAfford}
                      title={`${b.label} · ${b.residents ? `${b.residents} residents` : `Shelter ${b.shelterCapacity}`}`}
                      onClick={() => {
                        setSelectedItem(null);
                        setTemplateHouse(createDefaultHouse(b.id, 0, 0, 0));
                        setTool(`build:${b.id}`);
                        sound.playPop(500);
                      }}
                    >
                      {!sandboxMode && <span className="cat-price-badge">₱{b.cost}</span>}
                      <CatalogIllustration id={b.id} />
                      <span className="cat-card-label">{b.short}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {activeTab === "defense" && (
              <div className="catalog-cards-strip">
                {Object.values(ELEMENT_CATALOG).map((el) => {
                  const cantAfford = !sandboxMode && budget < el.cost;
                  return (
                    <button
                      key={el.id}
                      id={`elem-${el.id}`}
                      className={`cat-card ${tool === `elem:${el.id}` ? "active" : ""}`}
                      disabled={cantAfford}
                      title={el.label}
                      onClick={() => {
                        setSelectedItem(null);
                        setTemplateElement(createDefaultElement(el.id, 0, 0, 0));
                        setTool(`elem:${el.id}`);
                        sound.playPop(500);
                      }}
                    >
                      {!sandboxMode && <span className="cat-price-badge">₱{el.cost}</span>}
                      <CatalogIllustration id={el.id} />
                      <span className="cat-card-label">{el.short}</span>
                    </button>
                  );
                })}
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
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right-Side Tabbed Paramaker & Color Wheel */}
      {panelState && (
        <ParamakerPanel
          mode={panelState.mode}
          kind={panelState.kind}
          item={panelState.item}
          waterDepth={selectedWaterDepth}
          sandboxMode={sandboxMode}
          budget={budget}
          onUpdate={handlePanelUpdate}
          onRotate={handlePanelRotate}
          onClone={handlePanelClone}
          onDemolish={handlePanelDemolish}
          onClose={() => {
            setSelectedItem(null);
            if (isBuildingTool || isElementTool) {
              setTool("select");
              setActiveTab("select");
            }
          }}
        />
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
    </div>
  );
}
