/* ─────────────────────────────────────────────────────────────
   HABAGAT 3D — Barangay Quests & Resilience Milestones
   ("Bayanihan Goals") guiding players from cozy architecture
   to typhoon-proof flood defense without altering sim.js.
   ───────────────────────────────────────────────────────────── */

export const BARANGAY_QUESTS = [
  {
    id: "stilt_safety",
    title: "High & Dry Foundations",
    desc: "Raise at least 4 buildings to Stilts (2) or High Piers (3).",
    reward: 1200,
    target: 4,
  },
  {
    id: "heritage_craft",
    title: "Paralives Architect",
    desc: "Build 2 multi-story homes with balconies, or a Bahay na Bato.",
    reward: 1000,
    target: 2,
  },
  {
    id: "street_network",
    title: "Barangay Lanes",
    desc: "Paint at least 25 Street or Plaza tiles (try Spline mode!).",
    reward: 900,
    target: 25,
  },
  {
    id: "sponge_defense",
    title: "Green Sponge Barangay",
    desc: "Grow 12 mangrove/bioswale cells & place 2 pumps/planters/groves.",
    reward: 1500,
    target: 14,
  },
  {
    id: "sluice_engineer",
    title: "Surge-Ready Canal",
    desc: "Place at least 1 Canal Sluice Gate or 2 Seawall barriers.",
    reward: 1200,
    target: 2,
  },
  {
    id: "shelter_for_all",
    title: "Safe Haven for All",
    desc: "Expand evacuation shelter capacity to cover every resident.",
    reward: 2000,
    target: 1,
  },
  {
    id: "fiesta_morale",
    title: "Bayanihan Spirit",
    desc: "Reach 85% morale with at least 1 fiesta, court, shed, or chapel.",
    reward: 1500,
    target: 85,
  },
  {
    id: "storm_champion",
    title: "Typhoon-Proof Sitio",
    desc: "Pass Typhoon Signal #2, #3, or #4 with minimal flooding.",
    reward: 3000,
    target: 1,
  },
  {
    id: "market_heart",
    title: "Heart of the Sitio",
    desc: "Build a Barangay Palengke or Evac Gym & reach 90% morale.",
    reward: 1400,
    target: 90,
  },
  {
    id: "sponge_basin",
    title: "Sponge City Master",
    desc: "Place a Retention Basin (or 2 Rain Planters) & 15 sponge tiles.",
    reward: 1600,
    target: 16,
  },
  {
    id: "landmark_pride",
    title: "SimCity Barangay Pride",
    desc: "Build a Landmark (Lighthouse, Kiosko, or Perya) & hit +20% boost.",
    reward: 2200,
    target: 20,
  },
  {
    id: "epic_builder",
    title: "Bayanihan Epic Home",
    desc: "Upgrade any building to Level 3+ (reach Lv.5 for Epic Crown!).",
    reward: 1800,
    target: 3,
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
}) {
  const claimedSet = new Set(claimedQuests || []);

  const stiltCount = houses.filter((h) => (h.stilts || 0) >= 2).length;
  const balconyHomes = houses.filter(
    (h) => (h.floors || 1) >= 2 && (h.balconyStyle || "none") !== "none"
  ).length;
  const hasBahayBato = houses.some((h) => h.style === "bahay_bato");
  const hasCivicHeart = houses.some((h) => h.style === "palengke" || h.style === "evac_gym");
  const hasLandmarkBuild = houses.some((h) =>
    ["lighthouse", "plaza_gazebo", "ferris_wheel"].includes(h.style)
  );
  const maxUpgradeLv = houses.reduce((m, h) => Math.max(m, h.upgradeLevel || 1), 1);

  let roadPlazaCells = 0;
  let greenCells = stats?.mangroveCount || 0;
  if (sim && sim.pave) {
    let bioCount = 0;
    for (let i = 0; i < sim.pave.length; i++) {
      const pv = sim.pave[i];
      if (pv === 1 || pv === 3) roadPlazaCells++;
      else if (pv === 2) bioCount++;
    }
    greenCells += bioCount;
  }

  const spongeProps = elements.filter((el) =>
    ["pumpstation", "rain_garden", "tree_cluster", "retention_pond"].includes(el.kind)
  ).length;
  const basinCount = elements.filter((el) => el.kind === "retention_pond").length;
  const planterCount = elements.filter((el) => el.kind === "rain_garden").length;
  const hasBasinOrPlanters = basinCount >= 1 || planterCount >= 2;
  const floodgates = elements.filter((el) => el.kind === "floodgate").length;
  const seawalls = elements.filter((el) => el.kind === "seawall").length;
  const hasLandmark =
    elements.some((el) =>
      ["fiesta_arch", "court", "shed", "tree_cluster"].includes(el.kind)
    ) || houses.some((h) => h.style === "chapel");
  const pop = metrics?.population || 0;
  const shelterCap = metrics?.shelterCapacity || 0;
  const morale = metrics?.morale || 0;
  const avgBoostPct = metrics?.avgBoostPct || 0;
  const passedStrongStorm = (completedSignals || []).some((sid) =>
    ["sig2", "sig3", "sig4"].includes(sid)
  );

  return BARANGAY_QUESTS.map((q) => {
    let current = 0;
    let target = q.target;
    let done = false;

    if (q.id === "stilt_safety") {
      current = Math.min(target, stiltCount);
      done = stiltCount >= target;
    } else if (q.id === "heritage_craft") {
      current = hasBahayBato ? target : Math.min(target, balconyHomes);
      done = hasBahayBato || balconyHomes >= target;
    } else if (q.id === "street_network") {
      current = Math.min(target, roadPlazaCells);
      done = roadPlazaCells >= target;
    } else if (q.id === "sponge_defense") {
      current = Math.min(12, greenCells) + Math.min(2, spongeProps);
      done = greenCells >= 12 && spongeProps >= 2;
    } else if (q.id === "sluice_engineer") {
      current = floodgates >= 1 ? target : Math.min(target, seawalls);
      done = floodgates >= 1 || seawalls >= 2;
    } else if (q.id === "shelter_for_all") {
      target = Math.max(1, pop);
      current = Math.min(target, shelterCap);
      done = pop > 0 && shelterCap >= pop;
    } else if (q.id === "fiesta_morale") {
      current = hasLandmark ? Math.min(target, morale) : Math.min(target - 1, morale);
      done = hasLandmark && morale >= target;
    } else if (q.id === "storm_champion") {
      current = passedStrongStorm ? 1 : 0;
      done = passedStrongStorm;
    } else if (q.id === "market_heart") {
      current = hasCivicHeart ? Math.min(target, morale) : Math.min(target - 1, morale);
      done = hasCivicHeart && morale >= target;
    } else if (q.id === "sponge_basin") {
      current = Math.min(15, greenCells) + (hasBasinOrPlanters ? 1 : 0);
      done = greenCells >= 15 && hasBasinOrPlanters;
    } else if (q.id === "landmark_pride") {
      current = hasLandmarkBuild ? Math.min(target, avgBoostPct) : Math.min(target - 1, avgBoostPct);
      done = hasLandmarkBuild && avgBoostPct >= target;
    } else if (q.id === "epic_builder") {
      current = Math.min(target, maxUpgradeLv);
      done = maxUpgradeLv >= target;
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
