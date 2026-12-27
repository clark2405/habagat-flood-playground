/* ─────────────────────────────────────────────────────────────
   HABAGAT 3D — Barangay Council Dispatch Requests
   Bite-sized Kapitbahay requests giving cozy, meaningful choices
   during calm weather without disrupting flood simulations.
   ───────────────────────────────────────────────────────────── */

export const BARANGAY_DISPATCHES = [
  {
    id: "mang_ben_mangroves",
    speaker: "Mang Ben",
    role: "Bangka Fisher",
    badgeColor: "#4B9B96",
    title: "Mangrove Nursery Drive",
    prompt: "Youth volunteers gathered fresh propagules at the cove. Want to plant them along the shore right now?",
    choices: [
      {
        label: "Plant 3 Mangroves",
        rewardText: "+₱600 · +4% morale",
        budgetDelta: 600,
        moraleDelta: 4,
        action: "plant_mangroves",
      },
      {
        label: "Check Flood Flow",
        rewardText: "Open Flow lens",
        budgetDelta: 0,
        moraleDelta: 1,
        action: "lens_flow",
      },
    ],
  },
  {
    id: "joy_panaderya",
    speaker: "Joy",
    role: "Pandesal Baker",
    badgeColor: "#E9B44C",
    title: "Morning Pandesal Bakery",
    prompt: "Neighbors keep asking for warm morning pandesal near the plaza. Ready to equip a cozy Panaderya?",
    choices: [
      {
        label: "Equip Panaderya",
        rewardText: "+₱800 grant",
        budgetDelta: 800,
        moraleDelta: 3,
        action: "equip_panaderya",
      },
      {
        label: "Toast with Coffee",
        rewardText: "+3% morale",
        budgetDelta: 0,
        moraleDelta: 3,
        action: "none",
      },
    ],
  },
  {
    id: "marco_low_slab",
    speaker: "Engr. Marco",
    role: "Civil Engineer",
    badgeColor: "#3B6FA0",
    title: "Low-Slab Inspection",
    prompt: "Storm season approaches — let's inspect the lowest house clearance before rain reaches the barangay.",
    choices: [
      {
        label: "Spot At-Risk Home",
        rewardText: "Focus camera",
        budgetDelta: 0,
        moraleDelta: 2,
        action: "spot_risk",
      },
      {
        label: "Open Readiness",
        rewardText: "View advisor",
        budgetDelta: 0,
        moraleDelta: 2,
        action: "open_readiness",
      },
    ],
  },
  {
    id: "nino_fiesta_night",
    speaker: "Niño",
    role: "Musician",
    badgeColor: "#E06D53",
    title: "Golden Hour Rondalla",
    prompt: "The rondalla band tuned their guitars by the plaza! Shall we kick off a sunset Barangay Fiesta?",
    choices: [
      {
        label: "Sunset Fiesta!",
        rewardText: "25s Fiesta · +8%",
        budgetDelta: 0,
        moraleDelta: 4,
        action: "sunset_fiesta",
      },
      {
        label: "Daytime Fiesta",
        rewardText: "Confetti burst",
        budgetDelta: 0,
        moraleDelta: 3,
        action: "fiesta",
      },
    ],
  },
  {
    id: "lito_bioswale",
    speaker: "Lito",
    role: "Mangrove Keeper",
    badgeColor: "#5E915B",
    title: "Curved Bioswale Drive",
    prompt: "Adding green bioswale trenches along lane edges helps soak up downpours before canals overflow.",
    choices: [
      {
        label: "Equip Bioswale",
        rewardText: "Spline mode",
        budgetDelta: 400,
        moraleDelta: 2,
        action: "equip_bioswale",
      },
      {
        label: "Plant Shore Trees",
        rewardText: "+3 Mangroves",
        budgetDelta: 0,
        moraleDelta: 3,
        action: "plant_mangroves",
      },
    ],
  },
  {
    id: "kuya_jun_lanes",
    speaker: "Kuya Jun",
    role: "Tricycle Driver",
    badgeColor: "#D16A42",
    title: "Jeepney Route Loop",
    prompt: "Commuters want smoother paved links connecting the plaza and bridges so jeepneys stay on dry ground.",
    choices: [
      {
        label: "Pave a Lane",
        rewardText: "Road Spline",
        budgetDelta: 500,
        moraleDelta: 2,
        action: "equip_road",
      },
      {
        label: "Approve Budget",
        rewardText: "+₱700 · +2%",
        budgetDelta: 700,
        moraleDelta: 2,
        action: "none",
      },
    ],
  },
  {
    id: "ate_marites_shelter",
    speaker: "Ate Marites",
    role: "Barangay Health",
    badgeColor: "#5AA8A4",
    title: "Evacuation Readiness",
    prompt: "Our health team wants extra dry shelter beds before Signal #2 arrives. Want to prep an Evac Gym?",
    choices: [
      {
        label: "Equip Evac Gym",
        rewardText: "+₱900 grant",
        budgetDelta: 900,
        moraleDelta: 3,
        action: "equip_evac",
      },
      {
        label: "Review Readiness",
        rewardText: "Score breakdown",
        budgetDelta: 0,
        moraleDelta: 2,
        action: "open_readiness",
      },
    ],
  },
  {
    id: "grace_festival_grant",
    speaker: "Kagawad Grace",
    role: "Planner",
    badgeColor: "#8B5E83",
    title: "Clean & Green Bonus",
    prompt: "Provincial inspectors loved our tidy stone quays and colorful roofs! How should we use the bonus?",
    choices: [
      {
        label: "Claim ₱1,000 Grant",
        rewardText: "+₱1,000 budget",
        budgetDelta: 1000,
        moraleDelta: 2,
        action: "none",
      },
      {
        label: "Throw Mini Fiesta",
        rewardText: "+₱400 · Fiesta",
        budgetDelta: 400,
        moraleDelta: 4,
        action: "fiesta",
      },
    ],
  },
];
