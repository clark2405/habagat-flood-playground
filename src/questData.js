/* ─────────────────────────────────────────────────────────────
   HABAGAT 3D — Barangay Quests, Guided Chapters & Directives
   ("Captain's Clipboard" + "Bayanihan Goals") guiding players
   from cozy architecture to typhoon-proof flood defense across
   all 4 barangay scenarios without altering src/sim.js.
   ───────────────────────────────────────────────────────────── */

export const QUEST_CHAPTERS = {
  1: "Ch. 1 · Cozy Community",
  2: "Ch. 2 · Sponge & Surge Defense",
  3: "Ch. 3 · Typhoon Mastery",
};

export const BARANGAY_DIRECTIVES = {
  coastal: {
    id: "dir_coastal",
    chapter: 1,
    isDirective: true,
    title: "Dalampasigan Harbor Shield",
    desc: "Place a Canal Sluice Gate (or 2 Seawalls) & provide shelter for every resident.",
    reward: 2500,
    target: 2,
    action: { type: "equip_elem", kind: "floodgate", category: "flood", label: "Equip Gate →" },
  },
  river: {
    id: "dir_river",
    chapter: 1,
    isDirective: true,
    title: "Luntian Watershed Terraces",
    desc: "Add a Spillway Weir (or 2nd Basin) & expand sponge tiles to 36+ along the river.",
    reward: 2500,
    target: 2,
    action: { type: "equip_elem", kind: "spillway", category: "flood", label: "Equip Weir →" },
  },
  urban: {
    id: "dir_urban",
    chapter: 1,
    isDirective: true,
    title: "Kalye Siete Estero Network",
    desc: "Operate 2+ Pump Stations & raise 3 lowland buildings onto Stilts (2+).",
    reward: 2500,
    target: 5,
    action: { type: "equip_elem", kind: "pumpstation", category: "flood", label: "Equip Pump →" },
  },
  island: {
    id: "dir_island",
    chapter: 1,
    isDirective: true,
    title: "Pulo Amihan Atoll Sanctuary",
    desc: "Build a 2nd Seawall & weather Typhoon Signal #1+ with minimal flooding.",
    reward: 2500,
    target: 2,
    action: { type: "equip_elem", kind: "seawall", category: "flood", label: "Equip Seawall →" },
  },
};

export const BARANGAY_QUESTS = [
  {
    id: "stilt_safety",
    chapter: 1,
    title: "High & Dry Foundations",
    desc: "Raise at least 4 buildings to Stilts (2) or High Piers (3).",
    reward: 1200,
    target: 4,
    action: { type: "spot_risk", label: "Spot Home →" },
  },
  {
    id: "heritage_craft",
    chapter: 1,
    title: "Heritage Architect",
    desc: "Upgrade 2 homes to Lv.2+ with flower boxes or build a Villa.",
    reward: 1000,
    target: 2,
    action: { type: "equip_build", style: "house", category: "homes", label: "Build Home →" },
  },
  {
    id: "street_network",
    chapter: 1,
    title: "Green Bioswale Lanes",
    desc: "Paint 20+ Bioswale drain strips (try curved Spline mode!).",
    reward: 900,
    target: 20,
    action: { type: "equip_terrain", tool: "bioswale", spline: true, label: "Spline Bio →" },
  },
  {
    id: "market_heart",
    chapter: 1,
    title: "Community Hub",
    desc: "Build a Barangay Palengke & upgrade any civic shelter to Lv.2+.",
    reward: 1400,
    target: 2,
    action: { type: "equip_build", style: "palengke", category: "civic", label: "Build Civic →" },
  },
  {
    id: "sponge_defense",
    chapter: 2,
    title: "Green Sponge Barangay",
    desc: "Grow 20 mangrove/bioswale cells & place 2 pumps, planters, or groves.",
    reward: 1500,
    target: 22,
    action: { type: "equip_elem", kind: "rain_garden", category: "parks", label: "Rain Grdn →" },
  },
  {
    id: "sluice_engineer",
    chapter: 2,
    title: "Surge-Ready Canal",
    desc: "Place a Canal Sluice Gate & a Spillway Weir to control flow.",
    reward: 1200,
    target: 2,
    action: { type: "equip_elem", kind: "floodgate", category: "flood", label: "Equip Gate →" },
  },
  {
    id: "sponge_basin",
    chapter: 2,
    title: "Sponge City Master",
    desc: "Place a Retention Basin & 2 Acacia Groves to soak up runoff.",
    reward: 1600,
    target: 3,
    action: { type: "equip_elem", kind: "retention_pond", category: "parks", label: "Equip Basin →" },
  },
  {
    id: "shelter_for_all",
    chapter: 2,
    title: "Regional Safe Haven",
    desc: "Expand shelter capacity to cover every resident + 80 evacuees.",
    reward: 2000,
    target: 1,
    action: { type: "equip_build", style: "evac_gym", category: "civic", label: "Evac Gym →" },
  },
  {
    id: "fiesta_morale",
    chapter: 3,
    title: "Fiesta Spirit",
    desc: "Hang Fiesta Banderitas & place 2 Parol Lamps to light the plaza.",
    reward: 1500,
    target: 3,
    action: { type: "equip_elem", kind: "fiesta_arch", category: "parks", label: "Fiesta Arch →" },
  },
  {
    id: "landmark_pride",
    chapter: 3,
    title: "Bayanihan Barangay Pride",
    desc: "Place 2 Landmarks (Lighthouse, Kiosko, or Perya) & hit +15% boost.",
    reward: 2200,
    target: 2,
    action: { type: "equip_build", style: "plaza_gazebo", category: "landmarks", label: "Landmarks →" },
  },
  {
    id: "epic_builder",
    chapter: 3,
    title: "Bayanihan Epic Home",
    desc: "Upgrade any building to Level 3+ (reach Lv.5 for the Gold Crown!).",
    reward: 1800,
    target: 3,
    action: { type: "spot_risk", label: "Upgrade →" },
  },
  {
    id: "storm_champion",
    chapter: 3,
    title: "Typhoon-Proof Sitio",
    desc: "Pass Typhoon Signal #2, #3, or #4 with minimal flooding.",
    reward: 3000,
    target: 1,
    action: { type: "start_signal", signalId: "sig2", label: "Test Sig 2 →" },
  },
];

export function evaluateQuests({
  houses = [],
  elements = [],
  sim = null,
  stats = {},
  metrics = {},
  completedSignals = [],
  claimedQuests = [],
  presetKey = "coastal",
}) {
  const claimedSet = new Set(claimedQuests || []);

  const stiltCount = houses.filter((h) => (h.stilts || 0) >= 2).length;
  const upgradedLv2Count = houses.filter((h) => (h.upgradeLevel || 1) >= 2).length;
  const upgradedCivicCount = houses.filter(
    (h) =>
      (h.upgradeLevel || 1) >= 2 &&
      ["hall", "school", "clinic", "chapel", "evac_gym", "palengke"].includes(h.style)
  ).length;
  const maxUpgradeLv = houses.reduce((m, h) => Math.max(m, h.upgradeLevel || 1), 1);
  const villaCount = houses.filter((h) => h.style === "bahay_villa").length;
  const hasPalengke = houses.some((h) => h.style === "palengke");
  const landmarkCount = houses.filter((h) =>
    ["lighthouse", "plaza_gazebo", "ferris_wheel"].includes(h.style)
  ).length;

  let bioCells = 0;
  let greenCells = stats?.mangroveCount || 0;
  if (sim && sim.pave) {
    for (let i = 0; i < sim.pave.length; i++) {
      if (sim.pave[i] === 2) bioCells++;
    }
    greenCells += bioCells;
  } else if (sim && sim.mang) {
    let mCount = 0;
    for (let i = 0; i < sim.mang.length; i++) if (sim.mang[i]) mCount++;
    greenCells = mCount;
  }

  const spongeProps = elements.filter((el) =>
    ["pumpstation", "rain_garden", "tree_cluster", "retention_pond"].includes(el.kind)
  ).length;
  const pumpCount = elements.filter((el) => el.kind === "pumpstation").length;
  const basinCount = elements.filter((el) => el.kind === "retention_pond").length;
  const groveCount = elements.filter((el) => el.kind === "tree_cluster").length;
  const floodgates = elements.filter((el) => el.kind === "floodgate").length;
  const spillways = elements.filter((el) => el.kind === "spillway").length;
  const seawalls = elements.filter((el) => el.kind === "seawall").length;
  const fiestaArches = elements.filter((el) => el.kind === "fiesta_arch").length;
  const parolLamps = elements.filter((el) => el.kind === "parol_lamp").length;

  const pop = metrics?.population || 0;
  const shelterCap = metrics?.shelterCapacity || 0;
  const avgBoostPct = metrics?.avgBoostPct || 0;
  const passedAnyStorm = (completedSignals || []).length > 0;
  const passedStrongStorm = (completedSignals || []).some((sid) =>
    ["sig2", "sig3", "sig4"].includes(sid)
  );

  const directive = BARANGAY_DIRECTIVES[presetKey] || BARANGAY_DIRECTIVES.coastal;
  const allQuests = [directive, ...BARANGAY_QUESTS];

  return allQuests.map((q) => {
    let current = 0;
    let target = q.target;
    let done = false;

    if (q.id === "dir_coastal") {
      const hasBarrier = floodgates >= 1 || seawalls >= 2;
      const hasShelter = pop > 0 && shelterCap >= pop;
      current = (hasBarrier ? 1 : 0) + (hasShelter ? 1 : 0);
      done = hasBarrier && hasShelter;
    } else if (q.id === "dir_river") {
      const hasWeir = spillways >= 1 || basinCount >= 2;
      const hasSponge = greenCells >= 36;
      current = (hasWeir ? 1 : 0) + (hasSponge ? 1 : 0);
      done = hasWeir && hasSponge;
    } else if (q.id === "dir_urban") {
      current = Math.min(2, pumpCount) + Math.min(3, stiltCount);
      done = pumpCount >= 2 && stiltCount >= 3;
    } else if (q.id === "dir_island") {
      const hasSeawall = seawalls >= 2;
      current = (hasSeawall ? 1 : 0) + (passedAnyStorm ? 1 : 0);
      done = hasSeawall && passedAnyStorm;
    } else if (q.id === "stilt_safety") {
      current = Math.min(target, stiltCount);
      done = stiltCount >= target;
    } else if (q.id === "heritage_craft") {
      const addedVillas = Math.max(0, villaCount - 1);
      current = addedVillas >= 1 ? target : Math.min(target, upgradedLv2Count);
      done = upgradedLv2Count >= target || addedVillas >= 1;
    } else if (q.id === "street_network") {
      const baseBio = presetKey === "river" ? 143 : 0;
      const addedBio = Math.max(0, bioCells - baseBio);
      target = 20;
      current = Math.min(target, addedBio);
      done = addedBio >= target;
    } else if (q.id === "market_heart") {
      current = (hasPalengke ? 1 : 0) + (upgradedCivicCount >= 1 ? 1 : 0);
      done = hasPalengke && upgradedCivicCount >= 1;
    } else if (q.id === "sponge_defense") {
      current = Math.min(20, greenCells) + Math.min(2, spongeProps);
      done = greenCells >= 20 && spongeProps >= 2;
    } else if (q.id === "sluice_engineer") {
      current = (floodgates >= 1 ? 1 : 0) + (spillways >= 1 ? 1 : 0);
      done = floodgates >= 1 && spillways >= 1;
    } else if (q.id === "sponge_basin") {
      current = Math.min(1, basinCount) + Math.min(2, groveCount);
      done = basinCount >= 1 && groveCount >= 2;
    } else if (q.id === "shelter_for_all") {
      target = Math.max(1, pop + 80);
      current = Math.min(target, shelterCap);
      done = pop > 0 && shelterCap >= target;
    } else if (q.id === "fiesta_morale") {
      current = Math.min(1, fiestaArches) + Math.min(2, parolLamps);
      done = fiestaArches >= 1 && parolLamps >= 2;
    } else if (q.id === "landmark_pride") {
      current = Math.min(2, landmarkCount);
      done = landmarkCount >= 2 && avgBoostPct >= 15;
    } else if (q.id === "epic_builder") {
      current = Math.min(target, maxUpgradeLv);
      done = maxUpgradeLv >= target;
    } else if (q.id === "storm_champion") {
      current = passedStrongStorm ? 1 : 0;
      done = passedStrongStorm;
    }

    const pct = Math.max(0, Math.min(100, Math.round((current / Math.max(1, target)) * 100)));
    return {
      ...q,
      current,
      target,
      pct,
      done,
      claimed: claimedSet.has(q.id),
    };
  });
}
