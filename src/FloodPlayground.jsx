import React, { useRef, useEffect, useState, useCallback, useMemo } from "react";
import ThreeCanvas from "./ThreeCanvas";
import { sound } from "./audio";
import { Icons } from "./components/Icons";
import ParamakerPanel from "./components/ParamakerPanel";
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
  { id: "raise", label: "Raise", Icon: Icons.Mountain, desc: "Build dikes & high ground" },
  { id: "lower", label: "Dig Canal", Icon: Icons.Shovel, desc: "Carve rivers & esteros" },
  { id: "flatten", label: "Flatten", Icon: Icons.Layers, desc: "Level ground to starting click height" },
  { id: "smooth", label: "Smooth", Icon: Icons.Sparkles, desc: "Soften steep slopes & terraces" },
  { id: "road", label: "Street", Icon: Icons.Road, desc: "Paint barangay asphalt lane" },
  { id: "bioswale", label: "Bioswale", Icon: Icons.Tree, desc: "Permeable green drain strip" },
  { id: "plaza", label: "Plaza", Icon: Icons.Layers, desc: "Warm cobblestone courtyard" },
  { id: "water", label: "Water", Icon: Icons.Droplet, desc: "Pour test floodwater" },
  { id: "clear", label: "Clear", Icon: Icons.Trash, desc: "Clear water, trees, drains & paving" },
];

const BUILDING_ICONS = {
  nipa: Icons.Home,
  house: Icons.Home,
  apartment: Icons.Building,
  store: Icons.Coins,
  hall: Icons.Shield,
  school: Icons.School,
  clinic: Icons.HeartPulse,
  chapel: Icons.Sparkles,
};

const ELEMENT_ICONS = {
  seawall: Icons.Shield,
  sandbags: Icons.Layers,
  pumpstation: Icons.Zap,
  siren: Icons.Bell,
  footbridge: Icons.Bridge,
  shed: Icons.Home,
  court: Icons.Trophy,
  rain_garden: Icons.Tree,
};

export default function FloodPlayground() {
  const sim = useRef(null);
  const clusterStoreRef = useRef(loadClusterStore());
  const nextIdRef = useRef(Date.now());
  const lastSoundTimeRef = useRef(0);
  const signalRef = useRef({ id: "calm", remaining: 0, startHouses: 0 });
  const statsRef = useRef({ water: 0, flooded: 0, floodedHouses: 0, stiltProtectedHouses: 0, mangroveCount: 0, drainCount: 0, tick: 0 });

  // Bootstrap once from URL share hash or saved localStorage cluster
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

  const [activeTab, setActiveTab] = useState("select"); // select | terrain | build | defense
  const [tool, setTool] = useState("select");
  const [brushRadius, setBrushRadius] = useState(3);
  const [brushStrength, setBrushStrength] = useState(1);

  const [selectedItem, setSelectedItem] = useState(null); // { kind: "house" | "element", id }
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

  const showToast = useCallback((msg) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  // Keep hydraulic sim buffers synced whenever houses (gardens/solar) or elements move/upgrade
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

  // Debounced persistence when houses, elements, or budget change
  useEffect(() => {
    const id = setTimeout(() => persistCurrentBarangay(), 450);
    return () => clearTimeout(id);
  }, [houses, elements, budget, completedSignals, persistCurrentBarangay]);

  // Switch between the 4 barangays in the district without losing customizations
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
        const s1 = simStep(sim.current, rainRef.current, stormRef.current, housesRef.current);
        const s2 = simStep(sim.current, rainRef.current, stormRef.current, housesRef.current);
        const latest = s2 || s1;
        if (latest) {
          statsRef.current = latest;
          if (frame % 3 === 0) setStats(latest);

          // Advance active Typhoon Signal countdown & grant check
          const sig = signalRef.current;
          if (sig.remaining > 0) {
            sig.remaining -= 2;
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

  // Terrain / Street / Mangrove / Drain painting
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

  // Place new parametric building or flood-defense element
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
          showToast(`Need ₱${spec.cost.toLocaleString()} — switch to Sandbox or pass a Signal test!`);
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
          showToast(`Need ₱${spec.cost.toLocaleString()} — switch to Sandbox or pass a Signal test!`);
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

  // Drag-move selected 3D building or element smoothly across the barangay
  const handleMoveSelected = useCallback((kind, id, x, y) => {
    if (kind === "house") {
      setHouses((prev) => prev.map((h) => (h.id === id ? { ...h, x, y } : h)));
    } else {
      setElements((prev) => prev.map((el) => (el.id === id ? { ...el, x, y } : el)));
    }
  }, []);

  // Active item shown in Paramaker drawer (selected item wins, otherwise pre-build template)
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
    : isBuildingTool
    ? { mode: "template", kind: "house", item: templateHouse }
    : isElementTool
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

  // Keyboard shortcuts: R rotate, V/Esc select & orbit, Delete demolish, Space pause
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
  }, [selectedHouseObj, selectedElementObj, isBuildingTool, isElementTool, handlePanelRotate, handlePanelDemolish]);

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
    if (tool.startsWith("build:")) {
      return { kind: "house", data: templateHouse };
    }
    if (tool.startsWith("elem:")) {
      return { kind: "element", data: templateElement };
    }
    return null;
  }, [tool, templateHouse, templateElement]);

  const metrics = useMemo(
    () => computeBarangayMetrics(houses, elements, stats),
    [houses, elements, stats]
  );

  const threatLabel =
    stats.floodedHouses > 3 || stats.flooded > 400
      ? "Critical Flood"
      : stats.floodedHouses > 0 || stats.flooded > 100
      ? "Moderate Surge"
      : "Safe & Dry";

  const threatColor =
    stats.floodedHouses > 3 || stats.flooded > 400
      ? "#D9442B"
      : stats.floodedHouses > 0 || stats.flooded > 100
      ? "#D98A16"
      : "#5B8C3A";

  const viewportClass = `game-viewport ${storm ? "hud-card-storm" : timeOfDay === "night" ? "hud-card-night" : ""}`;

  return (
    <div className={viewportClass}>
      <ThreeCanvas
        simRef={sim}
        tool={tool}
        storm={storm}
        rain={rain}
        timeOfDay={timeOfDay}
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
          <Icons.Sparkles style={{ width: 14, height: 14, color: "#F4B942" }} />
          <span>{toast}</span>
        </div>
      )}

      <div className="hud-overlay">
        {/* Top Row: Brand + 4-Barangay District Switcher + View/Mood Controls */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "stretch" }}>
          <div className="top-hud-bar hud-interactive">
            <div className="hud-card header-brand">
              <div className="brand-mark">
                <Icons.Waves style={{ width: 20, height: 20 }} />
              </div>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <h1 className="heading-title">
                    HABAGAT <span style={{ color: "#D9442B" }}>3D</span>
                  </h1>
                  <span
                    className="status-chip"
                    style={{
                      background: `${threatColor}18`,
                      color: threatColor,
                      borderColor: `${threatColor}40`,
                    }}
                  >
                    <Icons.AlertTriangle style={{ width: 11, height: 11 }} />
                    {threatLabel}
                  </span>
                </div>
                <p className="header-sub">{BARANGAYS[activePresetKey]?.subtitle}</p>
              </div>
            </div>

            <div className="hud-card district-bar">
              {Object.values(BARANGAYS).map((b) => {
                const isDone = activePresetKey === b.id ? completedSignals.length > 0 : (clusterStoreRef.current.barangays?.[b.id]?.completedSignals?.length || 0) > 0;
                return (
                  <button
                    key={b.id}
                    id={`barangay-btn-${b.id}`}
                    className={`preset-btn ${activePresetKey === b.id ? "active" : ""}`}
                    onClick={() => switchBarangay(b.id)}
                    title={b.subtitle}
                  >
                    {isDone && <span className="trophy-dot" />}
                    {b.shortName}
                  </button>
                );
              })}

              <div className="district-divider" />

              {/* Mood / Time-of-Day */}
              <div className="btn-group" aria-label="Lighting Mood">
                <button
                  id="mood-day"
                  className={`preset-btn ${timeOfDay === "day" ? "active" : ""}`}
                  onClick={() => setTimeOfDay("day")}
                  title="Sunny Day"
                >
                  <Icons.Sun style={{ width: 12, height: 12 }} />
                </button>
                <button
                  id="mood-sunset"
                  className={`preset-btn ${timeOfDay === "sunset" ? "active" : ""}`}
                  onClick={() => setTimeOfDay("sunset")}
                  title="Golden Sunset"
                >
                  <Icons.Sunset style={{ width: 12, height: 12 }} />
                </button>
                <button
                  id="mood-night"
                  className={`preset-btn ${timeOfDay === "night" ? "active" : ""}`}
                  onClick={() => setTimeOfDay("night")}
                  title="Cozy Night Lights"
                >
                  <Icons.Moon style={{ width: 12, height: 12 }} />
                </button>
              </div>

              <div className="district-divider" />

              {/* Camera Presets */}
              <div className="btn-group" aria-label="Camera View">
                <button
                  id="cam-iso"
                  className={`preset-btn ${cameraPreset === "isometric" ? "active" : ""}`}
                  onClick={() => setCameraPreset("isometric")}
                >
                  Iso
                </button>
                <button
                  id="cam-top"
                  className={`preset-btn ${cameraPreset === "top" ? "active" : ""}`}
                  onClick={() => setCameraPreset("top")}
                >
                  Top
                </button>
                <button
                  id="cam-street"
                  className={`preset-btn ${cameraPreset === "street" ? "active" : ""}`}
                  onClick={() => setCameraPreset("street")}
                >
                  Street
                </button>
              </div>

              <div className="district-divider" />

              <button
                id="mode-toggle-btn"
                className={`preset-btn ${sandboxMode ? "mode-sandbox" : "mode-captain"}`}
                onClick={() => {
                  setSandboxMode((m) => !m);
                  sound.playPop(520);
                }}
                title="Toggle Creative Sandbox vs Barangay Captain budget mode"
              >
                <Icons.Coins style={{ width: 12, height: 12 }} />
                {sandboxMode ? "∞ Sandbox" : `₱${budget.toLocaleString()}`}
              </button>

              <button
                id="btn-mute"
                className="preset-btn"
                onClick={() => setMuted(sound.toggleMute())}
                title="Toggle Sound"
              >
                {muted ? <Icons.VolumeX style={{ width: 12, height: 12 }} /> : <Icons.Volume2 style={{ width: 12, height: 12 }} />}
              </button>

              <button
                id="btn-share"
                className="preset-btn"
                onClick={generateShareLink}
                title="Share Barangay Link"
              >
                <Icons.Share2 style={{ width: 12, height: 12 }} />
              </button>

              <button
                id="btn-reset"
                className="preset-btn danger-subtle"
                onClick={resetCurrentBarangay}
                title="Reset this barangay"
              >
                <Icons.Refresh style={{ width: 12, height: 12 }} />
              </button>
            </div>
          </div>

          {/* Compact Vitals Strip */}
          <div className="hud-card vitals-strip hud-interactive">
            <div className="stat-item">
              <Icons.Home style={{ width: 13, height: 13, color: stats.floodedHouses > 0 ? "#D9442B" : "#5B8C3A" }} />
              <span>
                Flooded:{" "}
                <strong style={{ color: stats.floodedHouses > 0 ? "#D9442B" : "#5B8C3A" }}>
                  {stats.floodedHouses}/{houses.length}
                </strong>
              </span>
            </div>
            {stats.stiltProtectedHouses > 0 && (
              <div className="stat-item" style={{ background: "rgba(59, 169, 156, 0.14)" }}>
                <Icons.Shield style={{ width: 13, height: 13, color: "#3BA99C" }} />
                <span style={{ color: "#1E6B62" }}>Stilts Saved: {stats.stiltProtectedHouses}</span>
              </div>
            )}
            <div className="stat-item">
              <Icons.Users style={{ width: 13, height: 13, color: "#4A90E2" }} />
              <span>
                Pop <strong>{metrics.population}</strong> · Shelter <strong>{metrics.shelterCapacity}</strong>
                {residentStats.evacuating > 0 && ` · Evac ${residentStats.sheltered}/${residentStats.evacuating}`}
              </span>
            </div>
            <div className="stat-item">
              <Icons.Sparkles style={{ width: 13, height: 13, color: "#D98A16" }} />
              <span>Morale <strong>{metrics.morale}%</strong></span>
            </div>
            <div className="stat-item">
              <Icons.Droplet style={{ width: 13, height: 13, color: "#3BA99C" }} />
              <span>Water <strong>{stats.water.toFixed(0)}m³</strong></span>
            </div>
            <div className="stat-item">
              <Icons.Tree style={{ width: 13, height: 13, color: "#5B8C3A" }} />
              <span>{stats.mangroveCount}</span>
              <Icons.Drain style={{ width: 13, height: 13, color: "#4A90E2", marginLeft: 4 }} />
              <span>{stats.drainCount + elements.filter((e) => e.kind === "pumpstation").length}</span>
            </div>
          </div>
        </div>

        {/* Bottom Categorized Builder Dock */}
        <div className="bottom-dock-wrap hud-interactive">
          <div className="hud-card dock-card">
            <div className="dock-top-row">
              <div className="cat-tabs">
                <button
                  id="tab-select"
                  className={`cat-tab ${activeTab === "select" ? "active" : ""}`}
                  onClick={() => {
                    setActiveTab("select");
                    setTool("select");
                    sound.playPop(440);
                  }}
                >
                  <Icons.Cursor style={{ width: 13, height: 13 }} /> Select & Move
                </button>
                <button
                  id="tab-terrain"
                  className={`cat-tab ${activeTab === "terrain" ? "active" : ""}`}
                  onClick={() => {
                    setActiveTab("terrain");
                    setSelectedItem(null);
                    if (!TERRAIN_TOOLS.some((t) => t.id === tool)) setTool("raise");
                    sound.playPop(460);
                  }}
                >
                  <Icons.Mountain style={{ width: 13, height: 13 }} /> Terrain & Streets
                </button>
                <button
                  id="tab-build"
                  className={`cat-tab ${activeTab === "build" ? "active" : ""}`}
                  onClick={() => {
                    setActiveTab("build");
                    setSelectedItem(null);
                    const defStyle = "house";
                    setTemplateHouse((prev) =>
                      prev.style === defStyle ? prev : createDefaultHouse(defStyle, 0, 0, 0)
                    );
                    setTool(`build:${defStyle}`);
                    sound.playPop(490);
                  }}
                >
                  <Icons.Home style={{ width: 13, height: 13 }} /> Buildings
                </button>
                <button
                  id="tab-defense"
                  className={`cat-tab ${activeTab === "defense" ? "active" : ""}`}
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
                  <Icons.Shield style={{ width: 13, height: 13 }} /> Flood Defense & Props
                </button>
              </div>

              {/* Weather & Typhoon Signal Controls */}
              <div className="weather-strip">
                {TYPHOON_SIGNALS.map((sig) => (
                  <button
                    key={sig.id}
                    id={`signal-${sig.id}`}
                    className={`sig-btn ${sig.id === "calm" ? "calm" : ""} ${activeSignalId === sig.id ? "active" : ""}`}
                    onClick={() => triggerSignal(sig)}
                    title={sig.desc}
                  >
                    {sig.id !== "calm" && completedSignals.includes(sig.id) && (
                      <span className="trophy-dot" />
                    )}
                    {sig.short}
                    {activeSignalId === sig.id && signalRemaining > 0 && (
                      <span style={{ opacity: 0.85 }}>({Math.ceil(signalRemaining / 60)}s)</span>
                    )}
                  </button>
                ))}

                <div className="district-divider" />

                <input
                  id="rain-slider"
                  type="range"
                  min="0"
                  max="14"
                  value={rain}
                  onChange={(e) => setRain(+e.target.value)}
                  className="cozy-slider"
                  style={{ width: 72 }}
                  title={`Rain intensity: ${rain}`}
                />
                <span style={{ fontSize: 11, fontWeight: 800, color: "var(--text-muted)", minWidth: 32 }}>
                  <Icons.CloudRain style={{ width: 12, height: 12, verticalAlign: "-2px" }} /> {rain}
                </span>

                <button
                  id="btn-pause"
                  className="preset-btn"
                  onClick={() => {
                    setRunning((r) => !r);
                    sound.playPop(360);
                  }}
                  title="Pause / Resume (Space)"
                >
                  {running ? <Icons.Pause style={{ width: 12, height: 12 }} /> : <Icons.Play style={{ width: 12, height: 12 }} />}
                </button>
              </div>
            </div>

            {/* Active Category Tool Row */}
            <div className="dock-tools-row">
              {activeTab === "select" && (
                <div className="dock-hint">
                  Click any building or flood defense to inspect & customize in <strong>Paramaker</strong> · Drag to move · Drag empty land to orbit · <strong>R</strong> rotate · <strong>Del</strong> remove.
                </div>
              )}

              {activeTab === "terrain" && (
                <>
                  {TERRAIN_TOOLS.map(({ id, label, Icon, desc }) => (
                    <button
                      key={id}
                      id={`tool-${id}`}
                      className={`tool-btn ${tool === id ? "active" : ""}`}
                      onClick={() => {
                        setTool(id);
                        sound.playPop(460);
                      }}
                      title={desc}
                    >
                      <Icon style={{ width: 14, height: 14 }} />
                      {label}
                    </button>
                  ))}

                  <div className="brush-controls">
                    <span>Size <strong>{brushRadius}</strong></span>
                    <input
                      id="brush-size-slider"
                      type="range"
                      min="1"
                      max="7"
                      step="1"
                      value={brushRadius}
                      onChange={(e) => setBrushRadius(+e.target.value)}
                      className="cozy-slider"
                      style={{ width: 68 }}
                    />
                    <span style={{ marginLeft: 4 }}>Power</span>
                    {[
                      { v: 0.55, l: "Soft" },
                      { v: 1.0, l: "Med" },
                      { v: 1.75, l: "Firm" },
                    ].map((st) => (
                      <button
                        key={st.l}
                        id={`strength-${st.l.toLowerCase()}`}
                        className={`preset-btn ${brushStrength === st.v ? "active" : ""}`}
                        style={{ padding: "2px 7px", fontSize: 10 }}
                        onClick={() => setBrushStrength(st.v)}
                      >
                        {st.l}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {activeTab === "build" &&
                Object.values(BUILDING_CATALOG).map((b) => {
                  const Icon = BUILDING_ICONS[b.id] || Icons.Home;
                  const cantAfford = !sandboxMode && budget < b.cost;
                  return (
                    <button
                      key={b.id}
                      id={`build-${b.id}`}
                      className={`tool-btn ${tool === `build:${b.id}` ? "active" : ""}`}
                      disabled={cantAfford}
                      title={`${b.label} · ${b.residents ? `${b.residents} residents` : `Shelter ${b.shelterCapacity}`}`}
                      onClick={() => {
                        setSelectedItem(null);
                        setTemplateHouse(createDefaultHouse(b.id, 0, 0, 0));
                        setTool(`build:${b.id}`);
                        sound.playPop(500);
                      }}
                    >
                      <Icon style={{ width: 14, height: 14 }} />
                      {b.short}
                      {!sandboxMode && <small>₱{b.cost}</small>}
                    </button>
                  );
                })}

              {activeTab === "defense" && (
                <>
                  {Object.values(ELEMENT_CATALOG).map((el) => {
                    const Icon = ELEMENT_ICONS[el.id] || Icons.Shield;
                    const cantAfford = !sandboxMode && budget < el.cost;
                    return (
                      <button
                        key={el.id}
                        id={`elem-${el.id}`}
                        className={`tool-btn ${tool === `elem:${el.id}` ? "active" : ""}`}
                        disabled={cantAfford}
                        title={el.label}
                        onClick={() => {
                          setSelectedItem(null);
                          setTemplateElement(createDefaultElement(el.id, 0, 0, 0));
                          setTool(`elem:${el.id}`);
                          sound.playPop(500);
                        }}
                      >
                        <Icon style={{ width: 14, height: 14 }} />
                        {el.short}
                        {!sandboxMode && <small>₱{el.cost}</small>}
                      </button>
                    );
                  })}
                  <button
                    id="tool-mangrove"
                    className={`tool-btn ${tool === "mangrove" ? "active" : ""}`}
                    onClick={() => {
                      setSelectedItem(null);
                      setTool("mangrove");
                      sound.playPop(500);
                    }}
                    title="Paint coastal mangrove buffers"
                  >
                    <Icons.Tree style={{ width: 14, height: 14 }} /> Mangroves
                  </button>
                  <button
                    id="tool-drain"
                    className={`tool-btn ${tool === "drain" ? "active" : ""}`}
                    onClick={() => {
                      setSelectedItem(null);
                      setTool("drain");
                      sound.playPop(500);
                    }}
                    title="Paint kerbside drain grates"
                  >
                    <Icons.Drain style={{ width: 14, height: 14 }} /> Drain
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Right-Side Paralives Paramaker Drawer */}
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
          <div className="hud-card hud-interactive" style={{ padding: 24, maxWidth: 440, width: "100%" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <h2 className="heading-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Icons.Share2 style={{ color: "#D9442B" }} /> Share Barangay Link
              </h2>
              <button className="pm-icon-btn" onClick={() => setShowShareModal(false)}>
                <Icons.X style={{ width: 14, height: 14 }} />
              </button>
            </div>
            <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 14, lineHeight: 1.5 }}>
              Share this link to load your custom barangay buildings, color palettes, flood-defense layout, and weather mood.
            </p>
            <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              <input
                id="share-url-input"
                type="text"
                readOnly
                value={shareUrl}
                className="pm-input"
              />
              <button id="share-copy-btn" className="tool-btn active" onClick={copyToClipboard}>
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <div style={{ textAlign: "right" }}>
              <button className="tool-btn" onClick={() => setShowShareModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
