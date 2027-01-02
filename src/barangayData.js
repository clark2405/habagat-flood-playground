/* ─────────────────────────────────────────────────────────────
   HABAGAT 3D — Barangay Cluster Catalog, Swatches & Schemas
   Shared data powering the Paralives Paramaker drawer, the
   3D parametric building factory, and the district manager.
   ───────────────────────────────────────────────────────────── */

import { W, H } from "./sim";

export const BARANGAYS = {
  coastal: {
    id: "coastal",
    name: "Brgy. Dalampasigan",
    shortName: "Dalampasigan",
    subtitle: "Coastal harbor village · Connected quay & canal",
    startBudget: 18000,
    starterHouses: [
      // West Barrio Row (facing West Main Street +X -> rotation -90, or Bay +Z -> 0)
      { id: 1, x: 11, y: 31, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#F3EAD8", roofColor: "#DF7447", accentColor: "#4B9B96", balconyStyle: "front", rotation: -90, addons: ["garden"] },
      { id: 2, x: 12, y: 23, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#E9B85C", roofColor: "#4B9B96", accentColor: "#D16A42", balconyStyle: "front", rotation: -90, addons: ["awning"] },
      { id: 3, x: 19, y: 16, style: "house", floors: 2, stilts: 0, roofStyle: "hipped", wallColor: "#88B899", roofColor: "#DF7447", accentColor: "#F3EAD8", balconyStyle: "front", rotation: 0, addons: ["garden"] },
      { id: 4, x: 27, y: 14, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#F3EAD8", roofColor: "#DF7447", accentColor: "#4B9B96", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 5, x: 36, y: 14, style: "hall", name: "Brgy. Dalampasigan Hall", floors: 2, stilts: 0, roofStyle: "hipped", wallColor: "#F3EAD8", roofColor: "#4B9B96", accentColor: "#D16A42", balconyStyle: "front", rotation: 0, addons: ["solar"] },
      // West Inner Peninsula (lining canal & harbor plaza)
      { id: 6, x: 29, y: 26, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#F3EAD8", roofColor: "#DF7447", accentColor: "#4B9B96", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 7, x: 37, y: 26, style: "store", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#88B899", roofColor: "#4B9B96", accentColor: "#D16A42", balconyStyle: "none", rotation: 0, addons: ["awning"] },
      { id: 8, x: 39, y: 33, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#E9B85C", roofColor: "#DF7447", accentColor: "#4B9B96", balconyStyle: "front", rotation: -90, addons: ["awning"] },
      { id: 9, x: 39, y: 40, style: "chapel", name: "Kapilya ng Dalampasigan", floors: 1, stilts: 0, roofStyle: "gable", wallColor: "#F6F0E4", roofColor: "#DF7447", accentColor: "#E9B85C", balconyStyle: "none", rotation: 0, addons: ["garden"] },
      // North Upland Lookout overlooking the canal
      { id: 10, x: 42, y: 6, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#E9B85C", roofColor: "#DF7447", accentColor: "#4B9B96", balconyStyle: "front", rotation: 0, addons: ["awning", "garden"] },
      // Central Canal Headland & East Village Terrace
      { id: 11, x: 58, y: 26, style: "store", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#88B899", roofColor: "#DF7447", accentColor: "#4B9B96", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 12, x: 61, y: 14, style: "bahay_villa", floors: 2, stilts: 0, roofStyle: "hipped", wallColor: "#F3EAD8", roofColor: "#4B9B96", accentColor: "#D16A42", balconyStyle: "wrap", rotation: 0, addons: ["garden"] },
      // East Seaside Barrio & Market Row
      { id: 13, x: 65, y: 27, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#E9B85C", roofColor: "#4B9B96", accentColor: "#D16A42", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 14, x: 72, y: 28, style: "store", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#DF7E6B", roofColor: "#DF7447", accentColor: "#4B9B96", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 15, x: 71, y: 14, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#E9B85C", roofColor: "#DF7447", accentColor: "#4B9B96", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 16, x: 79, y: 15, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#F3EAD8", roofColor: "#DF7447", accentColor: "#4B9B96", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 17, x: 87, y: 22, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#F3EAD8", roofColor: "#DF7447", accentColor: "#4B9B96", balconyStyle: "front", rotation: 90, addons: ["garden"] },
      { id: 18, x: 78, y: 27, style: "bahay_bato", floors: 2, stilts: 0, roofStyle: "hipped", wallColor: "#F1DFAC", roofColor: "#4B9B96", accentColor: "#9E7048", balconyStyle: "front", rotation: 0, addons: [] },
    ],
    starterElements: [
      { id: 1001, kind: "footbridge", x: 52, y: 19, rotation: 0, tier: 1, lengthScale: 3, variant: "bamboo", color: "#A8784C" },
      { id: 1002, kind: "footbridge", x: 47, y: 37, rotation: 0, tier: 1, lengthScale: 3, variant: "bamboo", color: "#A8784C" },
      { id: 1003, kind: "court", x: 23, y: 35, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#D2B28E" },
      { id: 1004, kind: "shed", x: 14, y: 39, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#B58554" },
      { id: 1005, kind: "shed", x: 31, y: 42, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#B58554" },
      { id: 1006, kind: "shed", x: 79, y: 35, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#B58554" },
      { id: 1007, kind: "rescue_dock", x: 40, y: 46.5, rotation: 90, tier: 1, lengthScale: 2, variant: "timber", color: "#D16A42" },
      { id: 1008, kind: "rescue_dock", x: 68, y: 41.5, rotation: 90, tier: 1, lengthScale: 2, variant: "timber", color: "#4B9B96" },
      { id: 1009, kind: "siren", x: 31, y: 20, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#4B9B96" },
    ],
  },
  river: {
    id: "river",
    name: "Brgy. Ilog Luntian",
    shortName: "Ilog Luntian",
    subtitle: "Highland river terraces · Winding river & creek",
    startBudget: 18000,
    starterHouses: [
      { id: 1, x: 18, y: 14, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#F3EAD8", roofColor: "#D16A42", accentColor: "#4B9B96", balconyStyle: "front", rotation: 0, addons: ["garden"] },
      { id: 2, x: 27, y: 15, style: "house", floors: 2, stilts: 0, roofStyle: "hipped", wallColor: "#E9B85C", roofColor: "#4B9B96", accentColor: "#D16A42", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 3, x: 37, y: 15, style: "bahay_bato", floors: 2, stilts: 0, roofStyle: "hipped", wallColor: "#F3EAD8", roofColor: "#D16A42", accentColor: "#6B4423", balconyStyle: "wrap", rotation: 0, addons: ["awning"] },
      { id: 4, x: 16, y: 24, style: "nipa", floors: 1, stilts: 2, roofStyle: "hipped", wallColor: "#9E6B43", roofColor: "#B58E52", accentColor: "#F5F2EB", rotation: 0, addons: ["garden"] },
      { id: 5, x: 26, y: 24, style: "store", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#88B899", roofColor: "#D16A42", accentColor: "#E9B85C", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 6, x: 37, y: 24, style: "hall", name: "Brgy. Ilog Luntian Hall", floors: 2, stilts: 1, roofStyle: "hipped", wallColor: "#F3EAD8", roofColor: "#4B9B96", accentColor: "#D16A42", balconyStyle: "front", rotation: -90, addons: ["solar"] },
      { id: 7, x: 17, y: 43, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#DF7E6B", roofColor: "#D16A42", accentColor: "#F5F2EB", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 8, x: 27, y: 43, style: "chapel", name: "Kapilya ng Ilog", floors: 1, stilts: 0, roofStyle: "gable", wallColor: "#F6F0E4", roofColor: "#D16A42", accentColor: "#E9B85C", rotation: 0, addons: ["garden"] },
      { id: 9, x: 35, y: 45, style: "store", floors: 2, stilts: 1, roofStyle: "gable", wallColor: "#E9B85C", roofColor: "#4B9B96", accentColor: "#D16A42", balconyStyle: "front", rotation: -90, addons: ["awning"] },
      { id: 10, x: 22, y: 52, style: "nipa", floors: 1, stilts: 2, roofStyle: "hipped", wallColor: "#9E6B43", roofColor: "#B58E52", accentColor: "#F5F2EB", rotation: -90, addons: ["boat"] },
      { id: 11, x: 69, y: 14, style: "school", name: "Luntian Highland School", floors: 2, stilts: 1, roofStyle: "gable", wallColor: "#F3EAD8", roofColor: "#4B9B96", accentColor: "#D16A42", balconyStyle: "front", rotation: 0, addons: ["solar", "tank"] },
      { id: 12, x: 79, y: 15, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#88B899", roofColor: "#D16A42", accentColor: "#F5F2EB", balconyStyle: "front", rotation: 0, addons: ["garden"] },
      { id: 13, x: 68, y: 25, style: "palengke", name: "Pamilihan sa Ilog", floors: 1, stilts: 1, roofStyle: "gable", wallColor: "#FAF2E3", roofColor: "#4B9B96", accentColor: "#D16A42", rotation: 90, addons: ["awning"] },
      { id: 14, x: 79, y: 25, style: "house", floors: 2, stilts: 0, roofStyle: "hipped", wallColor: "#E9B85C", roofColor: "#D16A42", accentColor: "#4B9B96", balconyStyle: "front", rotation: 90, addons: ["awning"] },
      { id: 15, x: 67, y: 37, style: "bahay_villa", floors: 2, stilts: 1, roofStyle: "dutch", wallColor: "#F3EAD8", roofColor: "#D16A42", accentColor: "#4B9B96", balconyStyle: "wrap", rotation: 90, addons: ["garden", "parol"] },
      { id: 16, x: 78, y: 38, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#F1DFAC", roofColor: "#4B9B96", accentColor: "#D16A42", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 17, x: 69, y: 48, style: "house", floors: 2, stilts: 1, roofStyle: "gable", wallColor: "#DF7E6B", roofColor: "#D16A42", accentColor: "#4B9B96", balconyStyle: "front", rotation: 90, addons: ["garden"] },
    ],
    starterElements: [
      { id: 2001, kind: "footbridge", x: 56.5, y: 19, rotation: 0, tier: 1, lengthScale: 3, variant: "bamboo", color: "#A8784C" },
      { id: 2002, kind: "footbridge", x: 43.7, y: 47, rotation: 0, tier: 1, lengthScale: 3, variant: "bamboo", color: "#A8784C" },
      { id: 2003, kind: "footbridge", x: 27, y: 33.5, rotation: 90, tier: 1, lengthScale: 2, variant: "bamboo", color: "#A8784C" },
      { id: 2004, kind: "court", x: 80, y: 49, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#D2B28E" },
      { id: 2005, kind: "shed", x: 42, y: 14, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#B58554" },
      { id: 2006, kind: "shed", x: 61, y: 45, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#B58554" },
      { id: 2007, kind: "rescue_dock", x: 44, y: 37, rotation: 0, tier: 1, lengthScale: 2, variant: "timber", color: "#4B9B96" },
      { id: 2008, kind: "retention_pond", x: 14, y: 18, rotation: 0, tier: 1, lengthScale: 2, variant: "park", color: "#4CB5B0" },
      { id: 2009, kind: "siren", x: 39, y: 28, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#4B9B96" },
    ],
  },
  urban: {
    id: "urban",
    name: "Brgy. Kalye Siete",
    shortName: "Kalye Siete",
    subtitle: "Heritage estero district · Plazas, bridges & canals",
    startBudget: 22000,
    starterHouses: [
      { id: 1, x: 13, y: 13, style: "apartment", floors: 3, stilts: 0, roofStyle: "flat", wallColor: "#F3EAD8", roofColor: "#545B66", accentColor: "#4B9B96", balconyStyle: "front", rotation: 0, addons: ["tank"] },
      { id: 2, x: 22, y: 13, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#E9B85C", roofColor: "#D16A42", accentColor: "#4B9B96", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 3, x: 31, y: 13, style: "bahay_bato", floors: 2, stilts: 0, roofStyle: "hipped", wallColor: "#F3EAD8", roofColor: "#D16A42", accentColor: "#6B4423", balconyStyle: "wrap", rotation: 0, addons: ["awning"] },
      { id: 4, x: 39, y: 13, style: "store", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#DF7E6B", roofColor: "#D16A42", accentColor: "#F5F2EB", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 5, x: 13, y: 25, style: "apartment", floors: 2, stilts: 0, roofStyle: "flat", wallColor: "#88B899", roofColor: "#545B66", accentColor: "#F5F2EB", balconyStyle: "front", rotation: -90, addons: ["garden"] },
      { id: 6, x: 22, y: 25, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#F1DFAC", roofColor: "#4B9B96", accentColor: "#D16A42", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 7, x: 31, y: 25, style: "hall", name: "Brgy. Kalye Siete Hall", floors: 2, stilts: 1, roofStyle: "hipped", wallColor: "#F3EAD8", roofColor: "#D16A42", accentColor: "#2D4A68", balconyStyle: "front", rotation: 0, addons: ["solar"] },
      { id: 8, x: 39, y: 25, style: "chapel", name: "Kapilya ng Kalye Siete", floors: 1, stilts: 0, roofStyle: "gable", wallColor: "#F6F0E4", roofColor: "#D16A42", accentColor: "#E9B85C", rotation: 0, addons: ["garden"] },
      { id: 9, x: 13, y: 38, style: "house", floors: 2, stilts: 0, roofStyle: "hipped", wallColor: "#A4C7CF", roofColor: "#D16A42", accentColor: "#F5F2EB", balconyStyle: "front", rotation: -90, addons: ["garden"] },
      { id: 10, x: 22, y: 38, style: "store", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#E9B85C", roofColor: "#4B9B96", accentColor: "#D16A42", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 11, x: 31, y: 38, style: "apartment", floors: 2, stilts: 0, roofStyle: "flat", wallColor: "#D4C9B8", roofColor: "#545B66", accentColor: "#D16A42", balconyStyle: "front", rotation: 0, addons: ["tank"] },
      { id: 12, x: 39, y: 38, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#F3EAD8", roofColor: "#D16A42", accentColor: "#4B9B96", balconyStyle: "front", rotation: -90, addons: ["awning"] },
      { id: 13, x: 56, y: 13, style: "store", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#88B899", roofColor: "#D16A42", accentColor: "#E9B85C", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 14, x: 65, y: 13, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#F3EAD8", roofColor: "#4B9B96", accentColor: "#D16A42", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 15, x: 74, y: 13, style: "apartment", floors: 3, stilts: 0, roofStyle: "flat", wallColor: "#E9B85C", roofColor: "#545B66", accentColor: "#2D4A68", balconyStyle: "front", rotation: 0, addons: ["solar"] },
      { id: 16, x: 83, y: 13, style: "house", floors: 2, stilts: 0, roofStyle: "hipped", wallColor: "#DF7E6B", roofColor: "#D16A42", accentColor: "#F5F2EB", balconyStyle: "front", rotation: 90, addons: ["garden"] },
      { id: 17, x: 56, y: 23, style: "clinic", name: "Kalye Siete Health Post", floors: 1, stilts: 1, roofStyle: "flat", wallColor: "#F3EAD8", roofColor: "#9DA6AE", accentColor: "#4B9B96", rotation: 0, addons: ["solar"] },
      { id: 18, x: 66, y: 23, style: "palengke", name: "Kalye Siete Palengke", floors: 1, stilts: 1, roofStyle: "gable", wallColor: "#FAF2E3", roofColor: "#4B9B96", accentColor: "#D16A42", rotation: 0, addons: ["awning"] },
      { id: 19, x: 76, y: 23, style: "bahay_villa", floors: 2, stilts: 0, roofStyle: "hipped", wallColor: "#F3EAD8", roofColor: "#D16A42", accentColor: "#4B9B96", balconyStyle: "wrap", rotation: 0, addons: ["garden"] },
      { id: 20, x: 57, y: 41, style: "store", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#DF7E6B", roofColor: "#4B9B96", accentColor: "#E9B85C", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 21, x: 67, y: 41, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#E9B85C", roofColor: "#D16A42", accentColor: "#4B9B96", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 22, x: 75, y: 41, style: "evac_gym", name: "Kalye Siete Covered Gym", floors: 1, stilts: 1, roofStyle: "gable", wallColor: "#E8DFD0", roofColor: "#3B6FA0", accentColor: "#E06D53", rotation: 0, addons: ["solar"] },
    ],
    starterElements: [
      { id: 3001, kind: "footbridge", x: 47, y: 19, rotation: 0, tier: 1, lengthScale: 3, variant: "concrete", color: "#D2CABD" },
      { id: 3002, kind: "footbridge", x: 47, y: 42, rotation: 0, tier: 1, lengthScale: 3, variant: "bamboo", color: "#A8784C" },
      { id: 3003, kind: "footbridge", x: 66, y: 31, rotation: 90, tier: 1, lengthScale: 2, variant: "bamboo", color: "#A8784C" },
      { id: 3004, kind: "floodgate", x: 47, y: 48, rotation: 0, tier: 1, lengthScale: 2, variant: "brass", color: "#3B6FA0", gateOpen: false },
      { id: 3005, kind: "pumpstation", x: 41, y: 45, rotation: 0, tier: 1, lengthScale: 1, variant: "solar", color: "#4B9B96" },
      { id: 3006, kind: "court", x: 22, y: 46, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#D2B28E" },
      { id: 3007, kind: "shed", x: 34, y: 46, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#B58554" },
      { id: 3008, kind: "shed", x: 61, y: 46, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#B58554" },
      { id: 3009, kind: "fiesta_arch", x: 61, y: 19, rotation: 0, tier: 1, lengthScale: 2, variant: "pastel", color: "#E06D53" },
      { id: 3010, kind: "siren", x: 41, y: 20, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#D16A42" },
    ],
  },
  island: {
    id: "island",
    name: "Brgy. Pulo Amihan",
    shortName: "Pulo Amihan",
    subtitle: "Coral lagoon atoll · Connected islet & boardwalks",
    startBudget: 20000,
    starterHouses: [
      { id: 1, x: 21, y: 22, style: "lighthouse", name: "Parola ng Amihan", floors: 2, stilts: 1, roofStyle: "flat", wallColor: "#FAF5EC", roofColor: "#A94432", accentColor: "#E9B44C", rotation: 0, addons: ["solar"] },
      { id: 2, x: 29, y: 17, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#F3EAD8", roofColor: "#D16A42", accentColor: "#4B9B96", balconyStyle: "front", rotation: 0, addons: ["garden"] },
      { id: 3, x: 38, y: 16, style: "hall", name: "Brgy. Pulo Amihan Hall", floors: 2, stilts: 1, roofStyle: "hipped", wallColor: "#F3EAD8", roofColor: "#4B9B96", accentColor: "#D16A42", balconyStyle: "front", rotation: 0, addons: ["solar"] },
      { id: 4, x: 47, y: 18, style: "bahay_villa", floors: 2, stilts: 1, roofStyle: "dutch", wallColor: "#E9B85C", roofColor: "#D16A42", accentColor: "#4B9B96", balconyStyle: "wrap", rotation: 0, addons: ["garden", "parol"] },
      { id: 5, x: 54, y: 24, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#88B899", roofColor: "#D16A42", accentColor: "#F5F2EB", balconyStyle: "front", rotation: 90, addons: ["awning"] },
      { id: 6, x: 21, y: 31, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#DF7E6B", roofColor: "#4B9B96", accentColor: "#F5F2EB", balconyStyle: "front", rotation: -90, addons: ["awning"] },
      { id: 7, x: 30, y: 27, style: "house", floors: 2, stilts: 0, roofStyle: "hipped", wallColor: "#F1DFAC", roofColor: "#D16A42", accentColor: "#4B9B96", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 8, x: 39, y: 26, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#F3EAD8", roofColor: "#4B9B96", accentColor: "#D16A42", balconyStyle: "front", rotation: 0, addons: ["garden"] },
      { id: 9, x: 48, y: 27, style: "house", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#E9B85C", roofColor: "#D16A42", accentColor: "#4B9B96", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 10, x: 25, y: 39, style: "nipa", floors: 1, stilts: 2, roofStyle: "hipped", wallColor: "#9E6B43", roofColor: "#B58E52", accentColor: "#F5F2EB", rotation: -90, addons: ["boat"] },
      { id: 11, x: 34, y: 34, style: "chapel", name: "Kapilya ng Amihan", floors: 1, stilts: 0, roofStyle: "gable", wallColor: "#F6F0E4", roofColor: "#D16A42", accentColor: "#E9B85C", rotation: 0, addons: ["garden"] },
      { id: 12, x: 46, y: 34, style: "store", floors: 2, stilts: 0, roofStyle: "gable", wallColor: "#88B899", roofColor: "#D16A42", accentColor: "#E9B85C", balconyStyle: "front", rotation: 0, addons: ["awning"] },
      { id: 13, x: 73, y: 22, style: "nipa", floors: 1, stilts: 2, roofStyle: "hipped", wallColor: "#9E6B43", roofColor: "#B58E52", accentColor: "#F5F2EB", rotation: -90, addons: ["garden"] },
      { id: 14, x: 81, y: 25, style: "nipa", floors: 1, stilts: 2, roofStyle: "hipped", wallColor: "#9E6B43", roofColor: "#B58E52", accentColor: "#F5F2EB", rotation: 0, addons: ["boat"] },
      { id: 15, x: 75, y: 34, style: "store", floors: 1, stilts: 1, roofStyle: "gable", wallColor: "#E9B85C", roofColor: "#4B9B96", accentColor: "#D16A42", rotation: 0, addons: ["awning"] },
      { id: 16, x: 82, y: 33, style: "house", floors: 2, stilts: 1, roofStyle: "gable", wallColor: "#F3EAD8", roofColor: "#D16A42", accentColor: "#4B9B96", balconyStyle: "front", rotation: 0, addons: ["awning"] },
    ],
    starterElements: [
      { id: 4001, kind: "footbridge", x: 63.5, y: 28, rotation: 0, tier: 1, lengthScale: 3, variant: "bamboo", color: "#A8784C" },
      { id: 4002, kind: "rescue_dock", x: 35, y: 40.5, rotation: 90, tier: 1, lengthScale: 2, variant: "timber", color: "#D16A42" },
      { id: 4003, kind: "rescue_dock", x: 45, y: 40.5, rotation: 90, tier: 1, lengthScale: 2, variant: "timber", color: "#4B9B96" },
      { id: 4004, kind: "boardwalk_pier", x: 78, y: 40, rotation: 0, tier: 1, lengthScale: 2, variant: "cabana", color: "#E06D53" },
      { id: 4005, kind: "court", x: 30, y: 22, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#D2B28E" },
      { id: 4006, kind: "shed", x: 28, y: 36, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#B58554" },
      { id: 4007, kind: "shed", x: 77, y: 29, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#B58554" },
      { id: 4008, kind: "seawall", x: 25, y: 15, rotation: -25, tier: 1, lengthScale: 2, variant: "gabion", color: "#9DA6AE" },
      { id: 4009, kind: "siren", x: 43, y: 31, rotation: 0, tier: 1, lengthScale: 1, variant: "concrete", color: "#E9B85C" },
    ],
  },
};

export const WALL_SWATCHES = [
  { hex: "#F3EAD8", name: "Capiz Cream" },
  { hex: "#E9B85C", name: "Mango Ochre" },
  { hex: "#88B899", name: "Pandan Sage" },
  { hex: "#DF7E6B", name: "Coral Plaster" },
  { hex: "#F1DFAC", name: "Buttercream" },
  { hex: "#A4C7CF", name: "Bahay Sky" },
  { hex: "#D4C9B8", name: "Riverstone" },
  { hex: "#9E6B43", name: "Narra Wood" },
];

export const ROOF_SWATCHES = [
  { hex: "#DF7447", name: "Heritage Clay" },
  { hex: "#4B9B96", name: "Coastal Teal" },
  { hex: "#C45C3B", name: "Terracotta" },
  { hex: "#B58E52", name: "Nipa Thatch" },
  { hex: "#6F8F6A", name: "Moss GI" },
  { hex: "#545B66", name: "Slate" },
];

export const ACCENT_SWATCHES = [
  { hex: "#4B9B96", name: "Coastal Teal" },
  { hex: "#E9B85C", name: "Sunshine" },
  { hex: "#D16A42", name: "Terracotta" },
  { hex: "#F5F2EB", name: "White Trim" },
  { hex: "#2D4A68", name: "Deep Navy" },
  { hex: "#4B6E3B", name: "Palm Forest" },
];

export const COLOR_PRESETS = [
  { id: "vigan", label: "Vigan", wallColor: "#F3EAD8", roofColor: "#D16A42", accentColor: "#6B4423" },
  { id: "siargao", label: "Siargao", wallColor: "#F7F1E5", roofColor: "#4B9B96", accentColor: "#E9B85C" },
  { id: "batanes", label: "Batanes", wallColor: "#D4C9B8", roofColor: "#545B66", accentColor: "#88B899" },
  { id: "fiesta", label: "Fiesta", wallColor: "#E9B85C", roofColor: "#D16A42", accentColor: "#4B9B96" },
];

export const COURT_SWATCHES = [
  { hex: "#D2B28E", name: "Sandstone Court" },
  { hex: "#C87A62", name: "Terracotta" },
  { hex: "#3B6FA0", name: "Barangay Blue" },
  { hex: "#3B8C78", name: "Teal Court" },
  { hex: "#4E5560", name: "Asphalt" },
];

export const ROOF_STYLES = [
  { id: "hipped", label: "Hipped" },
  { id: "gable", label: "Gable" },
  { id: "dutch", label: "Dutch Gable" },
  { id: "shed", label: "Shed" },
  { id: "flat", label: "Flat Deck" },
  { id: "terrace", label: "Roof Grdn" },
];

export const BALCONY_STYLES = [
  { id: "none", label: "None" },
  { id: "front", label: "Front" },
  { id: "wrap", label: "Wrap" },
  { id: "juliet", label: "Juliet" },
];

export const STILT_OPTIONS = [
  { value: 0, label: "Slab", sub: "0m" },
  { value: 1, label: "Plinth", sub: "+0.3m" },
  { value: 2, label: "Stilts", sub: "+0.6m" },
  { value: 3, label: "High Piers", sub: "+0.9m" },
];

export const BUILDING_ADDONS = [
  { id: "solar", label: "Solar Roof", cost: 350, desc: "Glows at night & boosts nearby pumps +20%" },
  { id: "tank", label: "Water Tank", cost: 200, desc: "Rooftop reserve tank (+2 morale)" },
  { id: "awning", label: "Veranda Awning", cost: 180, desc: "Shade canopy & warm porch lantern" },
  { id: "garden", label: "Yard Garden", cost: 150, desc: "Absorbs local puddles & +2 morale" },
  { id: "boat", label: "Rescue Bangka", cost: 300, desc: "Floats in floods (+0.25m household safety)" },
  { id: "parol", label: "Capiz Parol Lanterns", cost: 160, desc: "Glowing Filipino star lanterns on eaves (+3 morale)" },
  { id: "laundry", label: "Sampayan & Clay Pots", cost: 120, desc: "Cozy yard clothesline & bougainvillea pots (+2 morale)" },
  { id: "roof_sign", label: "Barangay Signboard", cost: 220, desc: "Painted timber fascia & rooftop crest (+3 morale)" },
];

export const BUILDING_CATALOG = {
  nipa: {
    id: "nipa",
    category: "homes",
    label: "Bahay Kubo",
    short: "Kubo",
    cost: 600,
    residents: 4,
    shelterCapacity: 0,
    happiness: 3,
    isShelter: false,
    defaults: {
      stilts: 2,
      floors: 1,
      widthScale: 0.95,
      roofStyle: "hipped",
      wallColor: "#9E6B43",
      roofColor: "#B58E52",
      accentColor: "#F5F2EB",
      addons: [],
    },
  },
  house: {
    id: "house",
    category: "homes",
    label: "Townhouse",
    short: "House",
    cost: 1100,
    residents: 5,
    shelterCapacity: 0,
    happiness: 3,
    isShelter: false,
    defaults: {
      stilts: 0,
      floors: 2,
      widthScale: 1.0,
      roofStyle: "gable",
      balconyStyle: "front",
      wallColor: "#F3EAD8",
      roofColor: "#DF7447",
      accentColor: "#4B9B96",
      addons: ["awning"],
    },
  },
  apartment: {
    id: "apartment",
    category: "homes",
    label: "Barangay Apartment",
    short: "Apt",
    cost: 2200,
    residents: 14,
    shelterCapacity: 0,
    happiness: 2,
    isShelter: false,
    defaults: {
      stilts: 0,
      floors: 3,
      widthScale: 1.05,
      roofStyle: "flat",
      wallColor: "#D4C9B8",
      roofColor: "#545B66",
      accentColor: "#2D4A68",
      addons: ["tank"],
    },
  },
  store: {
    id: "store",
    category: "homes",
    label: "Sari-Sari & Carinderia",
    short: "Sari-Sari",
    cost: 950,
    residents: 3,
    shelterCapacity: 0,
    happiness: 6,
    isShelter: false,
    defaults: {
      stilts: 0,
      floors: 2,
      widthScale: 1.0,
      roofStyle: "gable",
      wallColor: "#E9B85C",
      roofColor: "#4B9B96",
      accentColor: "#D16A42",
      addons: ["awning"],
    },
  },
  panaderya: {
    id: "panaderya",
    category: "homes",
    label: "Pandesal Panaderya",
    short: "Panaderya",
    cost: 1250,
    residents: 4,
    shelterCapacity: 0,
    happiness: 9,
    isShelter: false,
    boostRadius: 10,
    boostPct: 8,
    specCategory: "civic",
    defaults: {
      stilts: 0,
      floors: 2,
      widthScale: 1.04,
      roofStyle: "gable",
      balconyStyle: "front",
      wallColor: "#F3EAD8",
      roofColor: "#DF7447",
      accentColor: "#E9B85C",
      addons: ["awning"],
    },
  },
  hall: {
    id: "hall",
    category: "civic",
    label: "Barangay Hall",
    short: "Hall",
    cost: 2600,
    residents: 0,
    shelterCapacity: 30,
    happiness: 8,
    isShelter: true,
    boostRadius: 12,
    boostPct: 10,
    specCategory: "civic",
    defaults: {
      stilts: 1,
      floors: 2,
      widthScale: 1.18,
      roofStyle: "hipped",
      wallColor: "#F3E8D6",
      roofColor: "#C45C3B",
      accentColor: "#2D4A68",
      addons: ["solar"],
    },
  },
  school: {
    id: "school",
    category: "civic",
    label: "Elevated Evac School",
    short: "School",
    cost: 3200,
    residents: 0,
    shelterCapacity: 55,
    happiness: 10,
    isShelter: true,
    boostRadius: 14,
    boostPct: 12,
    specCategory: "civic",
    defaults: {
      stilts: 2,
      floors: 2,
      widthScale: 1.25,
      roofStyle: "gable",
      wallColor: "#8BB8D6",
      roofColor: "#4A7048",
      accentColor: "#F5F2EB",
      addons: ["solar", "tank"],
    },
  },
  clinic: {
    id: "clinic",
    category: "civic",
    label: "Health & Rescue Post",
    short: "Clinic",
    cost: 2000,
    residents: 0,
    shelterCapacity: 18,
    happiness: 8,
    isShelter: true,
    boostRadius: 12,
    boostPct: 10,
    specCategory: "civic",
    defaults: {
      stilts: 1,
      floors: 1,
      widthScale: 1.08,
      roofStyle: "flat",
      wallColor: "#F3E8D6",
      roofColor: "#9DA6AE",
      accentColor: "#3BA99C",
      addons: ["solar"],
    },
  },
  chapel: {
    id: "chapel",
    category: "civic",
    label: "Barangay Kapilya",
    short: "Kapilya",
    cost: 1600,
    residents: 0,
    shelterCapacity: 20,
    happiness: 10,
    isShelter: true,
    boostRadius: 12,
    boostPct: 10,
    specCategory: "civic",
    defaults: {
      stilts: 1,
      floors: 1,
      widthScale: 1.02,
      roofStyle: "gable",
      wallColor: "#F3E8D6",
      roofColor: "#A94432",
      accentColor: "#F4B942",
      addons: ["garden"],
    },
  },
  bahay_bato: {
    id: "bahay_bato",
    category: "homes",
    label: "Bahay na Bato",
    short: "Heritage",
    cost: 1900,
    residents: 6,
    shelterCapacity: 0,
    happiness: 7,
    isShelter: false,
    defaults: {
      stilts: 1,
      floors: 2,
      widthScale: 1.12,
      roofStyle: "hipped",
      wallColor: "#F3E8D6",
      roofColor: "#C45C3B",
      accentColor: "#6B4423",
      addons: ["awning"],
    },
  },
  evac_gym: {
    id: "evac_gym",
    category: "civic",
    label: "Covered Evac Gym",
    short: "Evac Gym",
    cost: 3800,
    residents: 0,
    shelterCapacity: 75,
    happiness: 11,
    isShelter: true,
    boostRadius: 14,
    boostPct: 12,
    specCategory: "civic",
    defaults: {
      stilts: 1,
      floors: 1,
      widthScale: 1.3,
      roofStyle: "gable",
      wallColor: "#E8DFD0",
      roofColor: "#3B6FA0",
      accentColor: "#E06D53",
      addons: ["solar"],
    },
  },
  palengke: {
    id: "palengke",
    category: "civic",
    label: "Barangay Palengke",
    short: "Palengke",
    cost: 1750,
    residents: 0,
    shelterCapacity: 15,
    happiness: 10,
    isShelter: false,
    boostRadius: 13,
    boostPct: 15,
    specCategory: "civic",
    defaults: {
      stilts: 1,
      floors: 1,
      widthScale: 1.25,
      roofStyle: "gable",
      wallColor: "#FAF2E3",
      roofColor: "#3BA99C",
      accentColor: "#E06D53",
      addons: ["awning"],
    },
  },
  bahay_villa: {
    id: "bahay_villa",
    category: "homes",
    label: "Capiz Courtyard Villa",
    short: "Villa",
    cost: 2400,
    residents: 8,
    shelterCapacity: 0,
    happiness: 9,
    isShelter: false,
    defaults: {
      stilts: 1,
      floors: 2,
      widthScale: 1.2,
      roofStyle: "dutch",
      balconyStyle: "wrap",
      wallColor: "#F3E8D6",
      roofColor: "#C45C3B",
      accentColor: "#3BA99C",
      addons: ["garden", "parol"],
    },
  },
  lighthouse: {
    id: "lighthouse",
    category: "landmarks",
    label: "Cape Bojeador Lighthouse",
    short: "Lighthouse",
    cost: 3600,
    residents: 0,
    shelterCapacity: 20,
    happiness: 18,
    isShelter: true,
    boostRadius: 16,
    boostPct: 25,
    specCategory: "coastal",
    defaults: {
      stilts: 1,
      floors: 2,
      widthScale: 1.05,
      roofStyle: "flat",
      wallColor: "#FAF5EC",
      roofColor: "#A94432",
      accentColor: "#E9B44C",
      addons: ["solar"],
    },
  },
  plaza_gazebo: {
    id: "plaza_gazebo",
    category: "landmarks",
    label: "Rizal Kiosko & Monument",
    short: "Kiosko",
    cost: 2800,
    residents: 0,
    shelterCapacity: 10,
    happiness: 16,
    isShelter: false,
    boostRadius: 14,
    boostPct: 20,
    specCategory: "landmarks",
    defaults: {
      stilts: 1,
      floors: 1,
      widthScale: 1.15,
      roofStyle: "hipped",
      wallColor: "#F3E8D6",
      roofColor: "#4A7048",
      accentColor: "#E9B44C",
      addons: ["parol"],
    },
  },
  ferris_wheel: {
    id: "ferris_wheel",
    category: "landmarks",
    label: "Perya Fiesta Wheel",
    short: "Perya",
    cost: 4200,
    residents: 0,
    shelterCapacity: 0,
    happiness: 22,
    isShelter: false,
    boostRadius: 16,
    boostPct: 30,
    specCategory: "landmarks",
    defaults: {
      stilts: 0,
      floors: 1,
      widthScale: 1.2,
      roofStyle: "flat",
      wallColor: "#FAF5EC",
      roofColor: "#E06D53",
      accentColor: "#E9B44C",
      addons: ["parol"],
    },
  },
};

export const ELEMENT_CATALOG = {
  seawall: {
    id: "seawall",
    category: "flood",
    label: "Seawall / Levee",
    short: "Seawall",
    cost: 750,
    allowWater: true,
    happiness: 0,
    variants: [
      { id: "concrete", label: "Concrete" },
      { id: "gabion", label: "Gabion" },
      { id: "sandbag", label: "Sandbag" },
    ],
    defaults: { tier: 1, lengthScale: 2, variant: "concrete", color: "#9DA6AE" },
    readout: (el) => {
      const t = el.tier || 1;
      let h = t === 1 ? 0.75 : t === 2 ? 1.35 : 2.1;
      if (el.variant === "sandbag") h *= 0.85;
      else if (el.variant === "gabion") h *= 0.95;
      const cells = 1 + (el.lengthScale || 1) * 2;
      return `Blocks +${h.toFixed(2)}m surge · ${cells} cells wide`;
    },
  },
  sandbags: {
    id: "sandbags",
    category: "flood",
    label: "Sandbag Barricade",
    short: "Sandbags",
    cost: 250,
    allowWater: true,
    happiness: 0,
    variants: [{ id: "sandbag", label: "Burlap" }],
    defaults: { tier: 1, lengthScale: 1, variant: "sandbag", color: "#D9C5A0" },
    readout: (el) => {
      const h = 0.6 + ((el.tier || 1) - 1) * 0.25;
      return `Blocks +${h.toFixed(2)}m water · 3 cells wide`;
    },
  },
  pumpstation: {
    id: "pumpstation",
    category: "flood",
    label: "Heavy Pump Station",
    short: "Pump Stn",
    cost: 1400,
    allowWater: false,
    happiness: 0,
    variants: [
      { id: "concrete", label: "Industrial" },
      { id: "solar", label: "Eco Teal" },
    ],
    defaults: { tier: 1, lengthScale: 1, variant: "concrete", color: "#4A90E2" },
    readout: (el) => {
      const t = el.tier || 1;
      const rad = t >= 3 ? "5×5" : "3×3";
      const rate = (0.04 + (t - 1) * 0.025).toFixed(3);
      return `${rad} active drain (${rate}/tick) · +20% near solar`;
    },
  },
  siren: {
    id: "siren",
    category: "flood",
    label: "Warning Siren & Lamp",
    short: "Siren",
    cost: 650,
    allowWater: false,
    happiness: 2,
    variants: [{ id: "concrete", label: "Solar Pole" }],
    defaults: { tier: 1, lengthScale: 1, variant: "concrete", color: "#3BA99C" },
    readout: (el) => `18-cell early evacuation · Warm night lamp · Tier ${el.tier || 1}`,
  },
  footbridge: {
    id: "footbridge",
    category: "coastal",
    label: "Canal Footbridge",
    short: "Bridge",
    cost: 550,
    allowWater: true,
    happiness: 4,
    variants: [
      { id: "concrete", label: "Concrete" },
      { id: "bamboo", label: "Bamboo" },
    ],
    defaults: { tier: 1, lengthScale: 2, variant: "concrete", color: "#A94432" },
    readout: (el) => `Elevated crossing · ${3 + (el.lengthScale || 1) * 2}u span`,
  },
  shed: {
    id: "shed",
    category: "parks",
    label: "Waiting Shed & Trike",
    short: "Wait Shed",
    cost: 500,
    allowWater: false,
    happiness: 5,
    boostRadius: 9,
    boostPct: 8,
    specCategory: "parks",
    variants: [{ id: "concrete", label: "Classic" }],
    defaults: { tier: 1, lengthScale: 1, variant: "concrete", color: "#3BA99C" },
    readout: () => `Community stop · +5 morale · +8% parks boost`,
  },
  court: {
    id: "court",
    category: "parks",
    label: "Basketball Court",
    short: "Court",
    cost: 900,
    allowWater: false,
    happiness: 9,
    boostRadius: 11,
    boostPct: 12,
    specCategory: "parks",
    variants: [{ id: "concrete", label: "Half/Full" }],
    defaults: { tier: 1, lengthScale: 1, variant: "concrete", color: "#D2B28E" },
    readout: () => `Barangay social hub · +9 morale · +12% parks boost`,
  },
  rain_garden: {
    id: "rain_garden",
    category: "parks",
    label: "Bioswale Rain Planter",
    short: "Rain Grdn",
    cost: 400,
    allowWater: false,
    happiness: 4,
    boostRadius: 8,
    boostPct: 8,
    specCategory: "parks",
    variants: [{ id: "concrete", label: "Stone" }],
    defaults: { tier: 1, lengthScale: 1, variant: "concrete", color: "#4B6E3B" },
    readout: (el) => {
      const rate = (0.022 + ((el.tier || 1) - 1) * 0.012).toFixed(3);
      return `3×3 sponge absorption (${rate}/tick) · +8% boost`;
    },
  },
  floodgate: {
    id: "floodgate",
    category: "flood",
    label: "Canal Sluice Gate",
    short: "Floodgate",
    cost: 1100,
    allowWater: true,
    happiness: 1,
    variants: [
      { id: "steel", label: "Steel Gate" },
      { id: "brass", label: "Heritage" },
    ],
    defaults: { tier: 1, lengthScale: 2, variant: "steel", color: "#3B6FA0", gateOpen: false },
    readout: (el) =>
      el.gateOpen
        ? "OPEN · Free canal outflow"
        : `CLOSED · Blocks +${(1.0 + (el.tier || 1) * 0.5).toFixed(2)}m surge`,
  },
  fiesta_arch: {
    id: "fiesta_arch",
    category: "parks",
    label: "Fiesta Banderitas",
    short: "Fiesta",
    cost: 350,
    allowWater: false,
    happiness: 8,
    boostRadius: 10,
    boostPct: 10,
    specCategory: "parks",
    variants: [
      { id: "fiesta", label: "Bright" },
      { id: "pastel", label: "Pastel" },
    ],
    defaults: { tier: 1, lengthScale: 2, variant: "fiesta", color: "#E06D53" },
    readout: () => "Festive bunting · +10% parks boost · Night lights",
  },
  tree_cluster: {
    id: "tree_cluster",
    category: "parks",
    label: "Acacia & Palm Grove",
    short: "Grove",
    cost: 300,
    allowWater: false,
    happiness: 5,
    boostRadius: 9,
    boostPct: 8,
    specCategory: "parks",
    variants: [
      { id: "tropical", label: "Acacia & Palm" },
      { id: "flowering", label: "Fire Tree" },
    ],
    defaults: { tier: 1, lengthScale: 1, variant: "tropical", color: "#5D8F54" },
    readout: (el) => {
      const rate = (0.014 + ((el.tier || 1) - 1) * 0.008).toFixed(3);
      return `3×3 shade sponge (${rate}/tick) · +8% boost`;
    },
  },
  rescue_dock: {
    id: "rescue_dock",
    category: "coastal",
    label: "Rescue Bangka Pier",
    short: "Pier",
    cost: 850,
    allowWater: true,
    happiness: 4,
    shelterBonus: 12,
    boostRadius: 11,
    boostPct: 10,
    specCategory: "coastal",
    variants: [
      { id: "timber", label: "Timber Pier" },
      { id: "concrete", label: "Concrete" },
    ],
    defaults: { tier: 1, lengthScale: 2, variant: "timber", color: "#D9442B" },
    readout: (el) => `Boat evac (+${12 * (el.tier || 1)} shelter) · +10% coastal boost`,
  },
  retention_pond: {
    id: "retention_pond",
    category: "parks",
    label: "Retention Basin",
    short: "Basin",
    cost: 1200,
    allowWater: false,
    happiness: 6,
    boostRadius: 12,
    boostPct: 12,
    specCategory: "parks",
    variants: [
      { id: "stone", label: "Stone Pond" },
      { id: "park", label: "Timber Deck" },
    ],
    defaults: { tier: 1, lengthScale: 2, variant: "stone", color: "#5AA8A4" },
    readout: (el) => {
      const rate = (0.03 + ((el.tier || 1) - 1) * 0.015).toFixed(3);
      return `5×5 catch basin (${rate}/tick) · +12% parks boost`;
    },
  },
  spillway: {
    id: "spillway",
    category: "flood",
    label: "Spillway Weir",
    short: "Spillway",
    cost: 950,
    allowWater: true,
    happiness: 1,
    variants: [
      { id: "concrete", label: "Stepped" },
      { id: "timber", label: "Timber Lip" },
    ],
    defaults: { tier: 1, lengthScale: 2, variant: "concrete", color: "#5AA8A4" },
    readout: (el) => {
      const t = el.tier || 1;
      const h = t === 1 ? 0.45 : t === 2 ? 0.9 : 1.45;
      return `Crest ${h.toFixed(2)}m · Holds canals, spills excess surge`;
    },
  },
  parol_lamp: {
    id: "parol_lamp",
    category: "parks",
    label: "Parol Lamp & Gauge",
    short: "Parol Lamp",
    cost: 220,
    allowWater: false,
    happiness: 4,
    boostRadius: 7,
    boostPct: 5,
    specCategory: "parks",
    variants: [
      { id: "parol", label: "Parol Star" },
      { id: "gauge", label: "Flood Gauge" },
    ],
    defaults: { tier: 1, lengthScale: 1, variant: "parol", color: "#E9B44C" },
    readout: () => "Night street glow · +5% boost · PAGASA gauge option",
  },
  boardwalk_pier: {
    id: "boardwalk_pier",
    category: "coastal",
    label: "Seaside Boardwalk",
    short: "Boardwalk",
    cost: 1350,
    allowWater: true,
    happiness: 12,
    boostRadius: 13,
    boostPct: 20,
    specCategory: "coastal",
    variants: [
      { id: "cabana", label: "Cabanas" },
      { id: "promenade", label: "Promenade" },
    ],
    defaults: { tier: 1, lengthScale: 2, variant: "cabana", color: "#E06D53" },
    readout: () => "Coastal +20% pop boost · Striped beach cabanas",
  },
  jeepney_stop: {
    id: "jeepney_stop",
    category: "parks",
    label: "Jeepney & Trike Terminal",
    short: "Jeep Stop",
    cost: 850,
    allowWater: false,
    happiness: 8,
    boostRadius: 12,
    boostPct: 12,
    specCategory: "civic",
    variants: [
      { id: "timber", label: "Timber Bay" },
      { id: "fiesta", label: "Fiesta Tin" },
    ],
    defaults: { tier: 1, lengthScale: 1, variant: "timber", color: "#E06D53" },
    readout: () => "Commuter hub · +8 morale · +12% civic boost",
  },
};

export const TYPHOON_SIGNALS = [
  { id: "calm", label: "Calm", short: "Calm", rain: 0, storm: false, surge: 0, reward: 0, duration: 0, desc: "Clear tropical weather" },
  { id: "sig1", label: "Signal #1", short: "Sig 1", rain: 4, storm: false, surge: 0, reward: 1500, duration: 360, desc: "Monsoon Drizzle · Grant ₱1,500" },
  { id: "sig2", label: "Signal #2", short: "Sig 2", rain: 8, storm: true, surge: 0, reward: 3000, duration: 420, desc: "Habagat Downpour · Grant ₱3,000" },
  { id: "sig3", label: "Signal #3", short: "Sig 3", rain: 10, storm: true, surge: 200, reward: 5000, duration: 460, desc: "Storm Surge · Grant ₱5,000" },
  { id: "sig4", label: "Signal #4", short: "Sig 4", rain: 14, storm: true, surge: 340, reward: 8000, duration: 520, desc: "Super Typhoon · Grant ₱8,000" },
];

const HOUSE_NAMES = [
  "Tahanan ni Lola",
  "Cruz Residence",
  "Santos Kubo",
  "Reyes House",
  "Bayanihan Home",
  "Mabuhay Apt",
  "Mang Ben's Corner",
  "Aling Nena's Store",
  "Diaz Compound",
  "Sampaguita Flat",
  "Poblacion Villa",
  "Tondo Terrace",
  "Isla Vista",
  "Amihan Residence",
];

function quickHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const ADDON_COSTS = Object.fromEntries(BUILDING_ADDONS.map((a) => [a.id, a.cost]));
export const UPGRADE_COSTS = [0, 450, 850, 1400, 2200];

const DEFAULT_FIXED_HOUSE_NAMES = new Set([
  "Barangay Hall",
  "Evacuation School",
  "Barangay Health Center",
  "Kapilya ng Sitio",
  "Casa Heritage",
  "Barangay Covered Gym",
  "Barangay Palengke",
  "Villa Sampaguita",
  "Cape Bojeador Lighthouse",
  "Plaza Rizal Kiosko",
  "Barangay Perya Wheel",
  "Joy's Pandesal Panaderya",
  "Aling Nena's Sari-Sari",
  "Kuya Jun's Carinderia",
  ...HOUSE_NAMES,
]);

export function getDefaultHouseName(style, idx = 0, seedInput = idx) {
  const seed = typeof seedInput === "number" ? Math.abs(Math.floor(seedInput)) : quickHash(String(seedInput));
  return style === "hall"
    ? "Barangay Hall"
    : style === "school"
    ? "Evacuation School"
    : style === "clinic"
    ? "Barangay Health Center"
    : style === "chapel"
    ? "Kapilya ng Sitio"
    : style === "bahay_bato"
    ? "Casa Heritage"
    : style === "evac_gym"
    ? "Barangay Covered Gym"
    : style === "palengke"
    ? "Barangay Palengke"
    : style === "bahay_villa"
    ? "Villa Sampaguita"
    : style === "lighthouse"
    ? "Cape Bojeador Lighthouse"
    : style === "plaza_gazebo"
    ? "Plaza Rizal Kiosko"
    : style === "ferris_wheel"
    ? "Barangay Perya Wheel"
    : style === "panaderya"
    ? "Joy's Pandesal Panaderya"
    : style === "store"
    ? idx % 2 === 0
      ? "Aling Nena's Sari-Sari"
      : "Kuya Jun's Carinderia"
    : style === "apartment"
    ? `Barangay Flats #${(idx % 9) + 1}`
    : HOUSE_NAMES[seed % HOUSE_NAMES.length];
}

export function isDefaultOrEmptyHouseName(name, prevStyle) {
  const trimmed = String(name || "").trim();
  if (!trimmed) return true;
  const prevSpec = BUILDING_CATALOG[prevStyle];
  if (prevSpec && (trimmed === prevSpec.label || trimmed === prevSpec.short)) return true;
  if (DEFAULT_FIXED_HOUSE_NAMES.has(trimmed)) return true;
  if (/^Barangay Flats #\d+$/.test(trimmed)) return true;
  return false;
}

export function computeHouseTotalCost(h, { includeUpgrade = true } = {}) {
  if (!h) return 0;
  const style = BUILDING_CATALOG[h.style] ? h.style : "house";
  const spec = BUILDING_CATALOG[style];
  const d = spec.defaults || {};
  let total = spec.cost || 0;
  const defFloors = d.floors || 1;
  const defStilts = d.stilts || 0;
  const floors = typeof h.floors === "number" ? Math.max(1, Math.min(4, h.floors)) : defFloors;
  const stilts = typeof h.stilts === "number" ? Math.max(0, Math.min(3, h.stilts)) : defStilts;
  total += Math.max(0, floors - defFloors) * 350;
  total += Math.max(0, stilts - defStilts) * 200;
  const defaultAddons = new Set(Array.isArray(d.addons) ? d.addons : []);
  if (Array.isArray(h.addons)) {
    const seen = new Set();
    for (const a of h.addons) {
      if (seen.has(a) || defaultAddons.has(a)) continue;
      seen.add(a);
      total += ADDON_COSTS[a] || 0;
    }
  }
  if (includeUpgrade) {
    const lv = typeof h.upgradeLevel === "number" ? Math.max(1, Math.min(5, Math.round(h.upgradeLevel))) : 1;
    for (let i = 1; i < lv; i++) {
      total += UPGRADE_COSTS[i] || 0;
    }
  }
  return Math.max(0, Math.round(total));
}

export function computeElementTotalCost(el) {
  if (!el) return 0;
  const kind = ELEMENT_CATALOG[el.kind] ? el.kind : "seawall";
  const spec = ELEMENT_CATALOG[kind];
  const d = spec.defaults || {};
  const base = spec.cost || 0;
  const defTier = d.tier || 1;
  const defLen = d.lengthScale || 1;
  const tier = Math.max(1, Math.min(3, el.tier || defTier));
  const len = Math.max(1, Math.min(3, el.lengthScale || defLen));
  const tierStep = Math.round(base * 0.4);
  const lenStep = Math.round(base * 0.25);
  return Math.max(0, base + Math.max(0, tier - defTier) * tierStep + Math.max(0, len - defLen) * lenStep);
}

export function normalizeElement(el, idx = 0) {
  const kind = ELEMENT_CATALOG[el?.kind] ? el.kind : "seawall";
  const spec = ELEMENT_CATALOG[kind];
  const d = spec.defaults || {};
  const x = Number.isFinite(Number(el?.x)) ? Math.max(0, Math.min(W - 1, Number(el.x))) : Math.floor(W / 2);
  const y = Number.isFinite(Number(el?.y)) ? Math.max(0, Math.min(H - 1, Number(el.y))) : Math.floor(H / 2);
  const rawRot = Number(el?.rotation);
  const rawTier = Number(el?.tier);
  const rawLen = Number(el?.lengthScale);
  const variant = spec.variants?.some((v) => v.id === el?.variant) ? el.variant : (d.variant || "concrete");
  return {
    id: el?.id ?? 1000 + idx + 1,
    kind,
    x,
    y,
    rotation: Number.isFinite(rawRot) ? rawRot : 0,
    tier: Number.isFinite(rawTier) ? Math.max(1, Math.min(3, Math.round(rawTier))) : (d.tier || 1),
    lengthScale: Number.isFinite(rawLen) ? Math.max(1, Math.min(3, Math.round(rawLen))) : (d.lengthScale || 1),
    variant,
    color: typeof el?.color === "string" && el.color ? el.color : (d.color || "#3BA99C"),
    gateOpen: typeof el?.gateOpen === "boolean" ? el.gateOpen : Boolean(d.gateOpen ?? false),
  };
}

export function normalizeHouse(h, idx = 0) {
  const style = BUILDING_CATALOG[h.style] ? h.style : "house";
  const spec = BUILDING_CATALOG[style];
  const d = spec.defaults;
  const safeX = Number.isFinite(Number(h.x)) ? Math.max(0, Math.min(W - 1, Number(h.x))) : Math.floor(W / 2);
  const safeY = Number.isFinite(Number(h.y)) ? Math.max(0, Math.min(H - 1, Number(h.y))) : Math.floor(H / 2);
  const seed = quickHash(`${h.id ?? idx}:${safeX}:${safeY}:${style}`);
  const wallPick = style === "nipa" ? "#9E6B43" : WALL_SWATCHES[seed % 5].hex;
  const roofPick = style === "nipa" ? "#B58E52" : ((seed >>> 3) % 3 === 0 ? "#4B9B96" : "#D16A42");
  const accentPick = ACCENT_SWATCHES[(seed >>> 6) % 4].hex;
  const deterministicYaw = Math.round((((seed % 1000) / 1000 - 0.5) * 28) / 5) * 5;

  const defaultName = getDefaultHouseName(style, idx, seed);

  return {
    id: h.id ?? idx + 1,
    x: safeX,
    y: safeY,
    style,
    name: typeof h.name === "string" ? h.name : defaultName,
    rotation: typeof h.rotation === "number" && Number.isFinite(h.rotation) ? h.rotation : deterministicYaw,
    floors: typeof h.floors === "number" && Number.isFinite(h.floors) ? Math.max(1, Math.min(4, Math.round(h.floors))) : d.floors,
    stilts: typeof h.stilts === "number" && Number.isFinite(h.stilts) ? Math.max(0, Math.min(3, Math.round(h.stilts))) : d.stilts,
    widthScale: typeof h.widthScale === "number" && Number.isFinite(h.widthScale) ? Math.max(0.8, Math.min(1.35, h.widthScale)) : d.widthScale,
    roofStyle: h.roofStyle || d.roofStyle,
    balconyStyle:
      h.balconyStyle ||
      (style === "bahay_bato" || style === "bahay_villa"
        ? "wrap"
        : style === "apartment" || style === "house" || style === "school"
        ? "front"
        : "none"),
    wallColor: h.wallColor || (style === "hall" || style === "clinic" || style === "chapel" ? d.wallColor : wallPick),
    roofColor: h.roofColor || (style === "nipa" || style === "hall" || style === "school" ? d.roofColor : roofPick),
    accentColor: h.accentColor || (style === "clinic" || style === "chapel" ? d.accentColor : accentPick),
    addons: Array.isArray(h.addons) ? [...h.addons] : [...d.addons],
    upgradeLevel: typeof h.upgradeLevel === "number" && Number.isFinite(h.upgradeLevel) ? Math.max(1, Math.min(5, Math.round(h.upgradeLevel))) : 1,
  };
}

export function createDefaultHouse(style, x, y, id, template) {
  const spec = BUILDING_CATALOG[style] || BUILDING_CATALOG.house;
  const base = template
    ? {
        ...template,
        id,
        x,
        y,
        style,
        name: template.name || spec.label,
        addons: [...(template.addons || [])],
      }
    : {
        id,
        x,
        y,
        style,
        rotation: spec.defaults.rotation ?? 0,
        ...spec.defaults,
        addons: [...spec.defaults.addons],
      };
  return normalizeHouse(base, id);
}

export function createDefaultElement(kind, x, y, id, template) {
  const spec = ELEMENT_CATALOG[kind] || ELEMENT_CATALOG.seawall;
  const base = template && template.kind === kind ? template : spec.defaults;
  return normalizeElement({ ...base, id, kind, x, y }, id);
}

export function houseSignature(h) {
  const addons = (h.addons || []).filter((a) => a !== "boat").slice().sort().join(",");
  return `${h.style}|f${h.floors}|s${h.stilts}|w${Number(h.widthScale || 1).toFixed(2)}|r${h.roofStyle}|b${h.balconyStyle || "none"}|wc${h.wallColor}|rc${h.roofColor}|ac${h.accentColor}|a${addons}|u${h.upgradeLevel || 1}`;
}

export function elementSignature(el) {
  return `${el.kind}|t${el.tier || 1}|l${el.lengthScale || 1}|v${el.variant || "concrete"}|c${el.color || ""}|g${el.gateOpen ? 1 : 0}`;
}

/**
 * Stamps extended defense/nature elements (`floodgate`, `tree_cluster`) onto
 * the sim's auxiliary `wall` and `elemAbsorb` buffers without altering `sim.js`.
 * Must be called immediately after `syncElementsToSim(sim, elements, houses)`.
 */
function stamp4ConnectedWallLine(wall, x0, y0, x1, y1, height) {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(dist * 2.5));
  let prevPx = -1;
  let prevPy = -1;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const px = Math.round(x0 + (x1 - x0) * t);
    const py = Math.round(y0 + (y1 - y0) * t);
    if (px < 0 || px >= W || py < 0 || py >= H) {
      prevPx = px;
      prevPy = py;
      continue;
    }
    if (prevPx >= 0 && prevPx < W && prevPy >= 0 && prevPy < H && px !== prevPx && py !== prevPy) {
      const ei = prevPy * W + px;
      if (height > wall[ei]) wall[ei] = height;
    }
    const i = py * W + px;
    if (height > wall[i]) wall[i] = height;
    prevPx = px;
    prevPy = py;
  }
}

export function applyExtendedElementsToSim(sim, elements = []) {
  if (!sim || !elements.length) return;
  if (!sim.wall) sim.wall = new Float32Array(W * H);
  if (!sim.elemAbsorb) sim.elemAbsorb = new Float32Array(W * H);

  const wallEndpoints = [];

  for (let eIdx = 0; eIdx < elements.length; eIdx++) {
    const el = elements[eIdx];
    const tier = Math.max(1, Math.min(3, el.tier || 1));
    const lenScale = Math.max(1, Math.min(3, el.lengthScale || 1));

    if (el.kind === "seawall" || el.kind === "sandbags") {
      let height = el.kind === "sandbags"
        ? 0.6 + (tier - 1) * 0.25
        : tier === 1 ? 0.75 : tier === 2 ? 1.35 : 2.1;
      if (el.kind === "seawall") {
        if (el.variant === "sandbag") height *= 0.85;
        else if (el.variant === "gabion") height *= 0.95;
      }
      const totalCells = el.kind === "sandbags" ? 3 : 1 + lenScale * 2;
      const halfSpan = (totalCells - 1) * 0.5;
      const halfOuter = totalCells * 0.5;
      const rad = ((el.rotation || 0) * Math.PI) / 180;
      const cosR = Math.cos(rad);
      const sinR = Math.sin(rad);
      stamp4ConnectedWallLine(
        sim.wall,
        el.x - cosR * halfSpan,
        el.y - sinR * halfSpan,
        el.x + cosR * halfSpan,
        el.y + sinR * halfSpan,
        height
      );
      wallEndpoints.push(
        { elId: el.id, x: el.x - cosR * halfOuter, y: el.y - sinR * halfOuter, h: height },
        { elId: el.id, x: el.x + cosR * halfOuter, y: el.y + sinR * halfOuter, h: height }
      );
    } else if (el.kind === "floodgate" && !el.gateOpen) {
      const height = 1.0 + tier * 0.5;
      const totalCells = 1 + lenScale * 2;
      const halfSpan = (totalCells - 1) * 0.5;
      const halfOuter = totalCells * 0.5;
      const rad = ((el.rotation || 0) * Math.PI) / 180;
      const cosR = Math.cos(rad);
      const sinR = Math.sin(rad);
      stamp4ConnectedWallLine(
        sim.wall,
        el.x - cosR * halfSpan,
        el.y - sinR * halfSpan,
        el.x + cosR * halfSpan,
        el.y + sinR * halfSpan,
        height
      );
      if (tier >= 2) {
        stamp4ConnectedWallLine(
          sim.wall,
          el.x - cosR * halfSpan - sinR * 0.6,
          el.y - sinR * halfSpan + cosR * 0.6,
          el.x + cosR * halfSpan - sinR * 0.6,
          el.y + sinR * halfSpan + cosR * 0.6,
          height * 0.9
        );
      }
      wallEndpoints.push(
        { elId: el.id, x: el.x - cosR * halfOuter, y: el.y - sinR * halfOuter, h: height },
        { elId: el.id, x: el.x + cosR * halfOuter, y: el.y + sinR * halfOuter, h: height }
      );
    } else if (el.kind === "tree_cluster") {
      const rate = 0.014 + (tier - 1) * 0.008;
      const cx = Math.floor(el.x);
      const cy = Math.floor(el.y);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const px = cx + dx;
          const py = cy + dy;
          if (px < 0 || px >= W || py < 0 || py >= H) continue;
          sim.elemAbsorb[py * W + px] += rate;
        }
      }
    } else if (el.kind === "retention_pond") {
      const rate = 0.03 + (tier - 1) * 0.015;
      const cx = Math.floor(el.x);
      const cy = Math.floor(el.y);
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const px = cx + dx;
          const py = cy + dy;
          if (px < 0 || px >= W || py < 0 || py >= H) continue;
          sim.elemAbsorb[py * W + px] += rate;
        }
      }
    } else if (el.kind === "spillway") {
      // Calibrated weir crest holds normal canal flow & lets excess typhoon surge spill over
      const crestH = tier === 1 ? 0.45 : tier === 2 ? 0.9 : 1.45;
      const totalCells = 1 + lenScale * 2;
      const halfSpan = (totalCells - 1) * 0.5;
      const halfOuter = totalCells * 0.5;
      const rad = ((el.rotation || 0) * Math.PI) / 180;
      const cosR = Math.cos(rad);
      const sinR = Math.sin(rad);
      stamp4ConnectedWallLine(
        sim.wall,
        el.x - cosR * halfSpan,
        el.y - sinR * halfSpan,
        el.x + cosR * halfSpan,
        el.y + sinR * halfSpan,
        crestH
      );
      wallEndpoints.push(
        { elId: el.id, x: el.x - cosR * halfOuter, y: el.y - sinR * halfOuter, h: crestH },
        { elId: el.id, x: el.x + cosR * halfOuter, y: el.y + sinR * halfOuter, h: crestH }
      );
    }
  }

  // Seal chained end-to-end and corner joints so 4-connected flood flow cannot slip through seams
  for (let i = 0; i < wallEndpoints.length; i++) {
    const a = wallEndpoints[i];
    for (let j = i + 1; j < wallEndpoints.length; j++) {
      const b = wallEndpoints[j];
      if (a.elId === b.elId) continue;
      if (Math.hypot(a.x - b.x, a.y - b.y) <= 1.35) {
        stamp4ConnectedWallLine(sim.wall, a.x, a.y, b.x, b.y, Math.min(a.h, b.h));
      }
    }
  }
}

export function gradeTyphoonRun({
  floodedHouses = 0,
  totalHouses = 1,
  stiltProtected = 0,
  population = 0,
  shelterCapacity = 0,
  morale = 70,
  peakWater = 0,
}) {
  const safeTotal = Math.max(1, totalHouses);
  const floodRatio = floodedHouses / safeTotal;
  const shelterRatio = population > 0 ? Math.min(1, shelterCapacity / population) : 1;
  let score = 100 - floodRatio * 75 + Math.min(8, stiltProtected * 2) + shelterRatio * 10 + (morale - 60) * 0.15;
  score = Math.max(0, Math.min(100, score));

  let grade = "D";
  let title = "Overwhelmed — Time to Fortify";
  if (floodRatio === 0 && score >= 94) {
    grade = "S";
    title = "Bayanihan Champion";
  } else if (floodRatio <= 0.1 && score >= 82) {
    grade = "A";
    title = "Resilient Barangay";
  } else if (floodRatio <= 0.25 && score >= 68) {
    grade = "B";
    title = "Weathered the Storm";
  } else if (floodRatio <= 0.45 && score >= 48) {
    grade = "C";
    title = "Needs Drainage Upgrades";
  }

  const tips = [];
  if (floodedHouses > 0) {
    tips.push("Inspect the Elevation Lens to spot low-lying homes and raise their stilts or place a seawall.");
  }
  if (shelterRatio < 0.7) {
    tips.push("Add an Elevated Evac School, Covered Evac Gym, or Rescue Bangka Pier to cover every resident.");
  }
  if (peakWater > 180) {
    tips.push("Pair Heavy Pump Stations with closed Canal Sluice Gates during surges, then open gates afterward to drain.");
  }
  if (tips.length === 0) {
    tips.push("Your defenses kept the barangay high and dry! Try stepping up to the next Typhoon Signal.");
  }

  return { grade, title, tips: tips.slice(0, 2) };
}

/**
 * Computes SimCity BuildIt-style stacked specialization boosts around a building
 * from nearby Civic, Parks, Coastal, and Landmark boosters within their boostRadius.
 */
export function computeHouseBoost(house, houses = [], elements = []) {
  const byCategory = { parks: 0, civic: 0, coastal: 0, landmarks: 0 };
  if (!house) return { totalPct: 0, byCategory };
  for (const other of houses) {
    if (other.id === house.id) continue;
    const spec = BUILDING_CATALOG[other.style];
    if (!spec?.boostRadius || !spec?.boostPct || !spec?.specCategory) continue;
    if (Math.hypot(other.x - house.x, other.y - house.y) <= spec.boostRadius) {
      byCategory[spec.specCategory] = Math.min(40, (byCategory[spec.specCategory] || 0) + spec.boostPct);
    }
  }
  for (const el of elements) {
    const spec = ELEMENT_CATALOG[el.kind];
    if (!spec?.boostRadius || !spec?.boostPct || !spec?.specCategory) continue;
    if (Math.hypot(el.x - house.x, el.y - house.y) <= spec.boostRadius) {
      byCategory[spec.specCategory] = Math.min(40, (byCategory[spec.specCategory] || 0) + spec.boostPct);
    }
  }
  const totalPct = Math.min(
    120,
    byCategory.parks + byCategory.civic + byCategory.coastal + byCategory.landmarks
  );
  return { totalPct, byCategory };
}

export function computeBarangayMetrics(houses, elements, stats) {
  let population = 0;
  let shelterCapacity = 0;
  let happinessPoints = 62;
  let boostSum = 0;
  let epicCount = 0;
  let landmarkCount = 0;

  for (const h of houses) {
    const spec = BUILDING_CATALOG[h.style] || BUILDING_CATALOG.house;
    const lv = Math.max(1, Math.min(5, h.upgradeLevel || 1));
    const lvMult = 1 + (lv - 1) * 0.22 + (lv >= 5 ? 0.15 : 0);
    const boost = computeHouseBoost(h, houses, elements);
    boostSum += boost.totalPct;
    if (lv >= 5) epicCount++;
    if (spec.category === "landmarks") landmarkCount++;
    const boostMult = 1 + boost.totalPct / 100;
    const floorBonus = h.style === "apartment" ? Math.max(1, h.floors || 1) / 3 : 1 + ((h.floors || 1) - 1) * 0.35;
    population += Math.round((spec.residents || 0) * floorBonus * lvMult * boostMult);
    shelterCapacity += Math.round((spec.shelterCapacity || 0) * (1 + ((h.floors || 1) - 1) * 0.25) * lvMult);
    happinessPoints += (spec.happiness || 0) + (lv - 1);
    if (h.addons?.includes("garden")) happinessPoints += 2;
    if (h.addons?.includes("tank")) happinessPoints += 2;
    if (h.addons?.includes("solar")) happinessPoints += 1;
    if (h.addons?.includes("boat")) happinessPoints += 1;
    if (h.addons?.includes("parol")) happinessPoints += 3;
    if (h.addons?.includes("laundry")) happinessPoints += 2;
    if (h.addons?.includes("roof_sign")) happinessPoints += 3;
    if ((h.stilts || 0) >= 2) happinessPoints += 1;
  }

  for (const el of elements) {
    const spec = ELEMENT_CATALOG[el.kind];
    if (spec) {
      happinessPoints += spec.happiness || 0;
      if (spec.shelterBonus) shelterCapacity += spec.shelterBonus * (el.tier || 1);
    }
  }

  happinessPoints += Math.min(8, Math.floor((stats?.mangroveCount || 0) / 8));
  happinessPoints -= (stats?.floodedHouses || 0) * 9;
  happinessPoints += (stats?.stiltProtectedHouses || 0) * 2;
  const morale = Math.max(10, Math.min(100, Math.round(happinessPoints)));
  const avgBoostPct = houses.length ? Math.round(boostSum / houses.length) : 0;

  return { population, shelterCapacity, morale, avgBoostPct, epicCount, landmarkCount };
}

export function encodeTypedArray(arr) {
  const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function decodeFloat32Array(b64, expectedLen) {
  try {
    const bin = atob(b64);
    if (bin.length !== expectedLen * 4) return null;
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Float32Array(bytes.buffer);
  } catch {
    return null;
  }
}

export function decodeUint8Array(b64, expectedLen) {
  try {
    const bin = atob(b64);
    if (bin.length !== expectedLen) return null;
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

/**
 * Finds the nearest paved street (1) or plaza (3) cell within 5 tiles and returns
 * the clockwise rotation in degrees (rounded to 15°) so a building's local +Z front
 * faces the road (`rotation.y = -(deg * Math.PI) / 180`).
 */
export function computeRoadFacingAngle(sim, gx, gy, fallback = null) {
  if (!sim || !sim.pave) return fallback;
  const cx = Math.round(gx);
  const cy = Math.round(gy);
  let sumDx = 0;
  let sumDz = 0;
  let totalW = 0;
  const r = 5;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const px = cx + dx;
      const py = cy + dy;
      if (px < 0 || px >= W || py < 0 || py >= H) continue;
      const pv = sim.pave[py * W + px];
      if (pv !== 1 && pv !== 3) continue;
      const d = Math.hypot(dx, dy);
      if (d < 0.5) continue;
      const w = (pv === 1 ? 1.5 : 1.0) / (d * d + 0.45);
      sumDx += dx * w;
      sumDz += dy * w;
      totalW += w;
    }
  }
  if (totalW === 0 || Math.hypot(sumDx, sumDz) < 1e-4) return fallback;
  const deg = (-(Math.atan2(sumDx, sumDz) * 180) / Math.PI + 360) % 360;
  const card = (Math.round(deg / 90) * 90) % 360;
  const diff = Math.min(Math.abs(deg - card), 360 - Math.abs(deg - card));
  if (diff <= 28) return card;
  return (Math.round(deg / 45) * 45) % 360;
}

export function findMostAtRiskHouse(houses = [], sim = null) {
  if (!houses || !houses.length) return null;
  let best = null;
  let bestScore = -Infinity;
  for (const h of houses) {
    const gx = Math.max(0, Math.min(W - 1, Math.floor(h.x)));
    const gy = Math.max(0, Math.min(H - 1, Math.floor(h.y)));
    const idx = gy * W + gx;
    const elev = sim?.elev ? sim.elev[idx] : 1;
    const water = sim?.water ? sim.water[idx] : 0;
    const clearance = 0.08 + (h.stilts || 0) * 0.3 + (h.addons?.includes("boat") ? 0.25 : 0);
    const isFlooded = water > clearance;
    const isLowSlab = elev < 0.75 && (h.stilts || 0) === 0;
    const score = isFlooded ? 1000 + (water - clearance) * 100 : 100 - (elev + clearance) * 25;
    if (score > bestScore) {
      bestScore = score;
      best = { house: h, water, elev, clearance, isFlooded, isLowSlab };
    }
  }
  return best;
}

export function computeFloodReadiness({
  houses = [],
  elements = [],
  sim = null,
  stats = {},
  metrics = {},
}) {
  let floodedCount = 0;
  let lowSlabs = 0;
  for (const h of houses) {
    const gx = Math.max(0, Math.min(W - 1, Math.floor(h.x)));
    const gy = Math.max(0, Math.min(H - 1, Math.floor(h.y)));
    const idx = gy * W + gx;
    const elev = sim?.elev ? sim.elev[idx] : 1;
    const water = sim?.water ? sim.water[idx] : 0;
    const clearance = 0.08 + (h.stilts || 0) * 0.3 + (h.addons?.includes("boat") ? 0.25 : 0);
    if (water > clearance) floodedCount++;
    else if (elev < 0.75 && (h.stilts || 0) === 0) lowSlabs++;
  }

  let fStatus = "good";
  let fScore = 100;
  let fMsg = "Every home is dry and elevated above low surge basins.";
  if (floodedCount > 0) {
    fStatus = "risk";
    fScore = Math.max(15, 65 - floodedCount * 15);
    fMsg = `${floodedCount} home(s) flooded right now — raise stilts or add a seawall/pump.`;
  } else if (lowSlabs > 0) {
    fStatus = "warn";
    fScore = Math.max(55, 90 - lowSlabs * 10);
    fMsg = `${lowSlabs} slab home(s) sit below 0.75m — consider Stilts (2) before a storm.`;
  }

  const pop = metrics?.population || 0;
  const shelterCap = metrics?.shelterCapacity || 0;
  const shelterRatio = pop > 0 ? shelterCap / pop : 1;
  const sStatus = shelterRatio >= 1 ? "good" : shelterRatio >= 0.65 ? "warn" : "risk";
  const sScore = Math.min(100, Math.round(shelterRatio * 100));
  const sMsg =
    shelterRatio >= 1
      ? `Covers ${shelterCap}/${pop} citizens in safe evacuation shelters.`
      : `Short by ${Math.max(0, pop - shelterCap)} spots — add an Evac School, Gym, or Rescue Pier.`;

  const pumps = elements.filter((el) => el.kind === "pumpstation").length;
  const planters = elements.filter((el) => el.kind === "rain_garden").length;
  const groves = elements.filter((el) => el.kind === "tree_cluster").length;
  const basins = elements.filter((el) => el.kind === "retention_pond").length;
  let bioCells = 0;
  if (sim?.pave) {
    for (let i = 0; i < sim.pave.length; i++) if (sim.pave[i] === 2) bioCells++;
  }
  const greenCells = (stats?.mangroveCount || 0) + bioCells;
  const spongePower = pumps * 2 + basins * 3 + planters + groves + Math.floor(greenCells / 8);
  const spStatus = spongePower >= 5 ? "good" : spongePower >= 2 ? "warn" : "risk";
  const spScore = Math.min(100, Math.round((spongePower / 5) * 100));
  const spMsg = `${pumps} pump(s), ${basins} basin(s), ${planters + groves} green prop(s), ${greenCells} mangrove/bioswale cells.`;

  const seawalls = elements.filter((el) => el.kind === "seawall").length;
  const gates = elements.filter((el) => el.kind === "floodgate");
  const closedGates = gates.filter((g) => !g.gateOpen).length;
  const openGates = gates.length - closedGates;
  const barrierCount = seawalls + gates.length;
  const bStatus = barrierCount >= 2 ? "good" : barrierCount >= 1 ? "warn" : "risk";
  const bScore = Math.min(100, barrierCount * 50);
  const bMsg =
    gates.length > 0
      ? `${seawalls} seawall(s), ${gates.length} floodgate(s) (${closedGates} closed, ${openGates} open).`
      : seawalls > 0
      ? `${seawalls} seawall(s) built — add a Canal Sluice Gate to manage outflow.`
      : "No surge barriers placed yet — add a Seawall or Sluice Gate along low coasts.";

  const overallScore = Math.round((fScore + sScore + spScore + bScore) / 4);
  return {
    overallScore,
    checks: [
      { id: "foundations", title: "Home Foundations", status: fStatus, score: fScore, detail: fMsg },
      { id: "shelter", title: "Shelter Coverage", status: sStatus, score: sScore, detail: sMsg },
      { id: "sponge", title: "Sponge & Drainage", status: spStatus, score: spScore, detail: spMsg },
      { id: "barriers", title: "Surge Barriers & Gates", status: bStatus, score: bScore, detail: bMsg },
    ],
  };
}

function clamp01(t) {
  return Math.max(0, Math.min(1, t));
}

function smooth01(a, b, x) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(px - ax, py - ay);
  const t = clamp01(((px - ax) * dx + (py - ay) * dy) / lenSq);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function paintLane(sim, pts, halfW = 1.35, paveVal = 3, minElev = 0.35) {
  if (!sim || !sim.pave || !pts || pts.length < 2) return;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    const minX = Math.max(0, Math.floor(Math.min(ax, bx) - halfW - 1));
    const maxX = Math.min(W - 1, Math.ceil(Math.max(ax, bx) + halfW + 1));
    const minY = Math.max(0, Math.floor(Math.min(ay, by) - halfW - 1));
    const maxY = Math.min(H - 1, Math.ceil(Math.max(ay, by) + halfW + 1));
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const idx = y * W + x;
        if (sim.elev[idx] <= minElev) continue;
        if (distToSegment(x, y, ax, ay, bx, by) <= halfW) {
          sim.pave[idx] = paveVal;
        }
      }
    }
  }
}

function paintPlazaRect(sim, x0, y0, x1, y1, paveVal = 3, minElev = 0.35) {
  if (!sim || !sim.pave) return;
  for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(H - 1, Math.ceil(y1)); y++) {
    for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(W - 1, Math.ceil(x1)); x++) {
      const idx = y * W + x;
      if (sim.elev[idx] > minElev) sim.pave[idx] = paveVal;
    }
  }
}

/**
 * Option C presentation-only starter layout applied after `createSim(key)`.
 * Never modifies `src/sim.js` or C# parity fingerprint files.
 */
export function applyBarangayStarterLayout(sim, key = "coastal") {
  if (!sim || !sim.elev) return;
  if (!sim.pave) sim.pave = new Uint8Array(W * H);
  sim.pave.fill(0);

  if (key === "coastal") {
    // Smooth terraced coastal harbor diorama on the full 96×64 playable block
    const canalCenterAt = (y) => 49.5 + Math.sin(y * 0.10) * 2.5 - (y > 24 ? (y - 24) * 0.08 : 0);

    const bayShoreY = (x) => {
      if (x <= 8) return 56.5 + (8 - x) * 0.15;
      if (x <= 25) {
        // Gentle west sandy pocket beach recessing from y=56 to y=46
        const t = smooth01(8, 25, x);
        return 56.0 - t * 10.0;
      }
      if (x <= 44) {
        // West waterfront stone quay curving gently into harbor mouth
        const t = smooth01(25, 44, x);
        return 46.0 - t * 3.5;
      }
      if (x <= 54) {
        return 41.0;
      }
      if (x <= 66) {
        // Central harbor headland plaza jutting cleanly into the turquoise bay
        const bulge = Math.sin(smooth01(54, 66, x) * Math.PI);
        return 39.5 - bulge * 2.2;
      }
      if (x <= 84) {
        // East waterfront quay promenade
        const t = smooth01(66, 84, x);
        return 39.5 - t * 2.5;
      }
      // East corner curving gently down to x=95, y=43.5 for pocket beach
      const t = smooth01(84, 95, x);
      return 37.0 + t * 6.5;
    };

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const idx = y * W + x;
        const gentleWave =
          Math.sin(x * 0.09 + 0.6) * Math.cos(y * 0.11 - 0.3) * 0.07 +
          Math.sin((x - y) * 0.06) * 0.04;

        // Smooth village plateau (~1.45) rising calmly to north upland ridge (~2.55)
        const northLift = smooth01(22, 0, y) * 1.15;
        let landE = 1.44 + northLift + gentleWave * (0.65 + northLift * 0.45);
        // Subtle gentle berm near far-west & far-east garden corners
        if (x < 10) landE += smooth01(10, 0, x) * 0.25;
        if (x > 87 && y < 34) landE += smooth01(87, 95, x) * 0.18;

        // Crescent harbor bay carving
        const shore = bayShoreY(x);
        const signedBay = y - shore; // negative = land, positive = sea
        const isWestBeach = x >= 8 && x <= 26.5;
        const isEastBeach = x >= 82.5 && x <= 95;
        let e = landE;

        if (isWestBeach || isEastBeach) {
          // Gentle sandy cove beaches (compact transition so sand stays clean and tight)
          const slopeT = smooth01(-2.4, 7.2, signedBay);
          const beachTarget = -1.75 - smooth01(0, 18, signedBay) * 0.55;
          e = landE * (1 - slopeT) + beachTarget * slopeT;
          // Blend smoothly near x=26.5 (west quay junction) & x=82.5 (east quay junction)
          if (isWestBeach && x > 24.2) {
            const blend = smooth01(24.2, 26.5, x);
            const steepT = smooth01(-0.42, 0.78, signedBay);
            const quayE = landE * (1 - steepT) + (-1.45 - smooth01(0, 22, signedBay) * 1.0) * steepT;
            e = e * (1 - blend) + quayE * blend;
          }
          if (isEastBeach && x < 84.8) {
            const blend = smooth01(84.8, 82.5, x);
            const steepT = smooth01(-0.42, 0.78, signedBay);
            const quayE = landE * (1 - steepT) + (-1.45 - smooth01(0, 22, signedBay) * 1.0) * steepT;
            e = e * (1 - blend) + quayE * blend;
          }
        } else {
          // Crisp steep harbor drop so cut-stone quay walls hug crystal water cleanly
          const bayDrop = smooth01(-0.42, 0.78, signedBay);
          const seaDepth = -1.45 - smooth01(0, 24, signedBay) * 0.85 - smooth01(50, 95, x) * 0.3;
          e = landE * (1 - bayDrop) + seaDepth * bayDrop;
        }

        // Ensure front-right cutaway corner (x=95, y=44..63 & y=63, x=24..95) is clean deep turquoise
        if (y >= 46 && x >= 76) {
          const cornerDepth = -1.85 - smooth01(46, 63, y) * 0.55;
          if (e > cornerDepth) e = e * 0.15 + cornerDepth * 0.85;
        }

        // Winding central turquoise river canal flowing straight into harbor bay
        const cx = canalCenterAt(y);
        const cd = Math.abs(x - cx);
        const halfCanal = 4.25;
        if (y <= 46 && cd < halfCanal + 1.4) {
          const bankT = smooth01(halfCanal + 0.75, halfCanal - 0.65, cd);
          const bedE = -1.65 - smooth01(0, 44, y) * 0.25;
          e = Math.min(e, e * (1 - bankT) + bedE * bankT);
        }

        // Keep far-west corner park dry for lush pocket beach framing
        if (x <= 7 && y >= 48) {
          const parkE = 0.72 + smooth01(7, 0, x) * 0.32 + smooth01(63, 46, y) * 0.4;
          e = Math.max(e, parkE);
        }

        sim.elev[idx] = e;
      }
    }

    // Clear the rigid straight mangrove line at y=50 and tuck 2 natural clusters at the west cove edge
    sim.mang.fill(0);
    sim.absorb.fill(0);
    for (const [mx, my] of [
      [7, 50], [8, 51], [9, 52],
      [7, 53], [8, 54],
    ]) {
      const i = my * W + mx;
      if (sim.elev[i] > 0.05 && sim.elev[i] < 1.2) {
        sim.mang[i] = 1;
        sim.absorb[i] = 0.008;
      }
    }

    // Connected warm cobblestone streets & waterfront plazas (pave = 3)
    // West Waterfront Quay Promenade (reaches water brink with minElev 0.20)
    paintLane(sim, [[24, 43], [33, 44], [42, 42], [44, 37]], 2.15, 3, 0.20);
    paintPlazaRect(sim, 34, 38, 45, 44, 3, 0.20);
    // West Poblacion Main Street (houses, court, park pavilion, hall plaza, upper bridge)
    paintLane(sim, [[24, 43], [17, 36], [17, 23], [24, 18], [36, 19], [46, 19]], 1.45, 3, 0.20);
    // West inner peninsula cross-lane linking houses #6/#7/#8 to Lower Bridge
    paintLane(sim, [[33, 19], [33, 30], [38, 36], [44, 37]], 1.35, 3, 0.20);
    // North Upland Garden Loop connecting hilltop house #10
    paintLane(sim, [[23, 18], [26, 11], [38, 10], [43, 10]], 1.15, 3, 0.20);
    // Central & East Waterfront Quay Promenade (bridges → store → East Pier → East Gazebo)
    paintPlazaRect(sim, 52, 31, 66, 40, 3, 0.20);
    paintLane(sim, [[52, 37], [60, 37], [71, 37], [81, 34]], 2.15, 3, 0.20);
    // East Seaside Barrio Street linking Villa, East rowhouses, and East Promenade
    paintLane(sim, [[57, 19], [68, 19], [80, 20], [82, 33]], 1.45, 3, 0.20);
    // East cross-lane between headland plaza and upper street
    paintLane(sim, [[62, 19], [61, 31]], 1.25, 3, 0.20);
    // Approach plazas to both bridges
    paintPlazaRect(sim, 43, 17, 48, 21, 3, 0.20);
    paintPlazaRect(sim, 55, 17, 60, 21, 3, 0.20);
    paintPlazaRect(sim, 41, 35, 45, 39, 3, 0.20);
    paintPlazaRect(sim, 51, 35, 56, 40, 3, 0.20);
    return;
  }

  if (key === "river") {
    // Serpentine highland river valley + west mountain creek tributary
    const riverXAt = (y) => 48.0 + Math.sin(y * 0.085 - 0.35) * 9.0;
    for (let y = 0; y < H; y++) {
      const rx = riverXAt(y);
      for (let x = 0; x < W; x++) {
        const wave = Math.sin(x * 0.08 + 0.4) * Math.cos(y * 0.09 - 0.2) * 0.07;
        const d = Math.abs(x - rx);
        const upland = smooth01(14, 34, d) * 1.18 + smooth01(54, 4, y) * 0.24;
        let e = 1.48 + upland + wave;
        const coveWiden = Math.exp(-(((y - 35) / 7.5) ** 2)) * 2.2 + smooth01(48, 63, y) * 5.5;
        const halfRiver = 5.4 + coveWiden;
        const bankT = smooth01(halfRiver + 0.6, halfRiver - 0.6, d);
        const bedE = -1.75 - smooth01(0, 63, y) * 0.35;
        e = e * (1 - bankT) + bedE * bankT;
        if (x < rx + 2) {
          const creekY = 33.5 + Math.sin(x * 0.12) * 1.8;
          const cd = Math.abs(y - creekY);
          const halfCreek = 3.1;
          if (cd < halfCreek + 1.2) {
            const ct = smooth01(halfCreek + 0.55, halfCreek - 0.55, cd);
            e = Math.min(e, e * (1 - ct) + (-1.45) * ct);
          }
        }
        sim.elev[y * W + x] = e;
      }
    }
    sim.mang.fill(0);
    sim.absorb.fill(0);
    for (const [mx, my] of [
      [30, 56], [31, 58], [32, 59],
      [54, 57], [55, 59], [56, 56],
    ]) {
      const i = my * W + mx;
      if (sim.elev[i] > 0.05 && sim.elev[i] < 1.8) {
        sim.mang[i] = 1;
        sim.absorb[i] = 0.008;
      }
    }
    // Connected cobblestone riverside promenades, bridge approaches & highland terrace lanes
    paintLane(sim, [[18, 19], [27, 19], [42, 19], [49, 19]], 1.55, 3, 0.20);
    paintLane(sim, [[43, 19], [45, 29], [44, 37], [38, 47]], 1.95, 3, 0.20);
    paintLane(sim, [[27, 19], [27, 29]], 1.35, 3, 0.20);
    paintLane(sim, [[17, 48], [27, 48], [38, 47]], 1.45, 3, 0.20);
    paintLane(sim, [[27, 38], [27, 48]], 1.35, 3, 0.20);
    paintPlazaRect(sim, 39, 32, 46, 38, 3, 0.20);
    // East bank promenade & school/market avenues
    paintLane(sim, [[63, 19], [72, 19], [79, 20]], 1.5, 3, 0.20);
    paintLane(sim, [[64, 19], [61, 31], [60, 44], [51, 47]], 1.95, 3, 0.20);
    paintLane(sim, [[61, 31], [73, 31], [79, 33]], 1.4, 3, 0.20);
    paintLane(sim, [[60, 44], [74, 44], [80, 49]], 1.45, 3, 0.20);
    paintPlazaRect(sim, 61, 22, 68, 28, 3, 0.20);
    // Upper orchard green bioswale strips
    paintLane(sim, [[12, 10], [24, 10], [36, 10]], 1.0, 2, 0.40);
    paintLane(sim, [[69, 9], [81, 9], [86, 19]], 1.0, 2, 0.40);
    return;
  }

  if (key === "urban") {
    // Heritage Manila estero canal town + southern tidal harbor basin
    const canalX = 47.0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const wave = Math.sin(x * 0.07) * Math.cos(y * 0.08) * 0.035;
        let e = 1.40 + smooth01(50, 4, y) * 0.36 + wave;
        const cd = Math.abs(x - canalX);
        const halfMain = 4.2;
        if (cd < halfMain + 1.2) {
          const t = smooth01(halfMain + 0.55, halfMain - 0.55, cd);
          e = e * (1 - t) + (-1.65) * t;
        }
        if (x >= canalX - 1) {
          const ed = Math.abs(y - 31.0);
          const halfEast = 3.2;
          if (ed < halfEast + 1.2) {
            const t = smooth01(halfEast + 0.55, halfEast - 0.55, ed);
            e = Math.min(e, e * (1 - t) + (-1.50) * t);
          }
        }
        if (x >= 20) {
          const shoreY = 49.5 - Math.sin(smooth01(20, 90, x) * Math.PI) * 2.0;
          const sd = y - shoreY;
          const blendX = smooth01(20, 25, x);
          if (sd > -1.2) {
            const t = smooth01(-0.5, 0.65, sd) * blendX;
            e = Math.min(e, e * (1 - t) + (-1.85 - smooth01(49, 63, y) * 0.35) * t);
          }
        }
        sim.elev[y * W + x] = e;
      }
    }
    sim.mang.fill(0);
    sim.absorb.fill(0);
    sim.drn.fill(0);
    sim.drain.fill(0);
    for (const [dx, dy] of [[42, 24], [42, 37], [52, 24], [52, 37]]) {
      const i = dy * W + dx;
      if (sim.elev[i] > 0.2) {
        sim.drn[i] = 1;
        sim.drain[i] = 0.03;
      }
    }
    // Paved town avenues (pave = 1)
    paintLane(sim, [[10, 19], [42, 19]], 1.45, 1, 0.20);
    paintLane(sim, [[10, 31], [42, 31]], 1.45, 1, 0.20);
    paintLane(sim, [[10, 44], [42, 44]], 1.45, 1, 0.20);
    paintLane(sim, [[52, 18], [86, 18]], 1.45, 1, 0.20);
    paintLane(sim, [[52, 37], [86, 37]], 1.45, 1, 0.20);
    paintLane(sim, [[17, 10], [17, 47]], 1.35, 1, 0.20);
    paintLane(sim, [[35, 10], [35, 47]], 1.35, 1, 0.20);
    paintLane(sim, [[61, 10], [61, 46]], 1.35, 1, 0.20);
    paintLane(sim, [[80, 10], [80, 45]], 1.35, 1, 0.20);
    // Warm cobblestone canal quays, waterfront esplanade & Plaza Mayor (pave = 3)
    paintLane(sim, [[41, 14], [41, 48]], 1.85, 3, 0.20);
    paintLane(sim, [[53, 14], [53, 47]], 1.85, 3, 0.20);
    paintLane(sim, [[53, 27], [84, 27]], 1.55, 3, 0.20);
    paintLane(sim, [[53, 35], [84, 35]], 1.55, 3, 0.20);
    paintLane(sim, [[24, 48], [41, 48]], 2.05, 3, 0.20);
    paintLane(sim, [[53, 46], [85, 46]], 2.05, 3, 0.20);
    paintPlazaRect(sim, 30, 21, 41, 29, 3, 0.20);
    paintPlazaRect(sim, 59, 20, 72, 26, 3, 0.20);
    return;
  }

  if (key === "island") {
    // Main crescent coral island + sheltered southern turquoise lagoon + east coral islet
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const wave = Math.sin(x * 0.10 + 0.5) * Math.cos(y * 0.11 - 0.4) * 0.07;
        const dx1 = (x - 36.5) / 26.5, dy1 = (y - 29.0) / 19.5;
        let r1 = Math.hypot(dx1, dy1) - 0.06 * Math.sin(Math.atan2(dy1, dx1) * 3 + 0.5);
        const lagoonD = Math.hypot((x - 39.5) / 10.5, (y - 43.5) / 8.5);
        if (lagoonD < 1.15) r1 += (1.15 - lagoonD) * 0.62;
        const dx2 = (x - 77.5) / 12.0, dy2 = (y - 29.0) / 12.5;
        const r2 = Math.hypot(dx2, dy2);
        const mainLand = 1.55 + smooth01(0.68, 0.0, r1) * 0.92 + wave;
        const isletLand = 1.48 + smooth01(0.68, 0.0, r2) * 0.48 + wave;
        const inLagoonQuay = x >= 28 && x <= 51 && y >= 31 && y <= 41 && lagoonD < 1.38;
        const t1 = inLagoonQuay ? smooth01(0.84, 0.93, r1) : smooth01(0.76, 1.04, r1);
        const t2 = smooth01(0.76, 1.04, r2);
        const seaDepth = -1.75 - smooth01(1.0, 1.55, Math.min(r1, r2)) * 0.55;
        let e = Math.max(mainLand * (1 - t1) + seaDepth * t1, isletLand * (1 - t2) + seaDepth * t2);
        const straitD = Math.abs(x - 63.5);
        if (straitD < 4.5) {
          const st = smooth01(4.1, 2.5, straitD);
          e = Math.min(e, e * (1 - st) + (-1.55) * st);
        }
        sim.elev[y * W + x] = e;
      }
    }
    sim.mang.fill(0);
    sim.absorb.fill(0);
    for (const [mx, my] of [
      [15, 36], [16, 38], [18, 40],
      [71, 18], [73, 17], [86, 20],
    ]) {
      const i = my * W + mx;
      if (sim.elev[i] > 0.05 && sim.elev[i] < 1.4) {
        sim.mang[i] = 1;
        sim.absorb[i] = 0.008;
      }
    }
    // Connected coastal sandstone ring boardwalk, lagoon quay & strait bridge lanes
    paintLane(sim, [[23, 25], [27, 21], [38, 20], [49, 22], [56, 28]], 1.45, 3, 0.20);
    paintLane(sim, [[24, 34], [33, 35], [46, 35], [53, 31], [58, 28]], 1.85, 3, 0.20);
    paintLane(sim, [[35, 20], [35, 35]], 1.3, 3, 0.20);
    paintLane(sim, [[44, 21], [44, 35]], 1.3, 3, 0.20);
    paintPlazaRect(sim, 31, 32, 48, 39, 3, 0.20);
    // East coral islet loop connected to arched strait bridge
    paintLane(sim, [[68, 28], [75, 27], [82, 29], [77, 37]], 1.45, 3, 0.20);
    paintPlazaRect(sim, 72, 27, 81, 33, 3, 0.20);
  }
}

export function computeBarangayRating({
  houses = [],
  stats = {},
  metrics = {},
  readiness = {},
  completedSignals = [],
  claimedCount = 0,
  totalQuests = 13,
}) {
  const dryRatio = houses.length > 0 ? Math.max(0, houses.length - (stats.floodedHouses || 0)) / houses.length : 1;
  const safeCheck = readiness?.checks?.[0]?.score ?? Math.round(dryRatio * 100);
  const dryPillar = Math.round(Math.max(0, Math.min(100, safeCheck)));
  const prepPillar = Math.round(Math.max(0, Math.min(100, readiness?.overallScore ?? 0)));
  const taskPct = totalQuests > 0 ? (claimedCount / totalQuests) * 100 : 0;
  const moraleVal = Math.max(0, Math.min(100, metrics?.morale ?? 75));
  const commPillar = Math.round(Math.min(100, moraleVal * 0.5 + taskPct * 0.5));
  const stormPillar = Math.round(Math.min(100, ((completedSignals?.length || 0) / 3) * 100));

  const score = Math.round(dryPillar * 0.4 + prepPillar * 0.3 + commPillar * 0.2 + stormPillar * 0.1);
  const stars = Math.max(1.0, Math.min(5.0, Math.round((1 + (score / 100) * 4) * 2) / 2));

  let title = "Sitio Starter";
  if (stars >= 4.5) title = "Bayanihan Paradise";
  else if (stars >= 4.0) title = "Model Sponge Town";
  else if (stars >= 3.0) title = "Resilient Barangay";
  else if (stars >= 2.0) title = "Cozy Barrio";

  let nextHint = "Complete Typhoon Signal #3 & raise homes to reach 5.0★ Paradise!";
  if (dryPillar < 80) nextHint = "Raise low-slab homes on Stilts (2) or build coastal seawalls.";
  else if (prepPillar < 75) nextHint = "Boost Readiness with a Pump Station, Sluice Gate, or Evac Gym.";
  else if (commPillar < 75) nextHint = "Claim Captain's Clipboard tasks and add parks or a Panaderya.";
  else if (stormPillar < 100) nextHint = "Test your defenses against Typhoon Signals #1–#3 for storm badges!";

  return {
    score,
    stars,
    title,
    nextHint,
    pillars: [
      { id: "dry", label: "Dry & Safe Homes", weight: "40%", score: dryPillar },
      { id: "prep", label: "Flood Preparedness", weight: "30%", score: prepPillar },
      { id: "comm", label: "Community & Tasks", weight: "20%", score: commPillar },
      { id: "storm", label: "Typhoon Badges", weight: "10%", score: stormPillar },
    ],
  };
}


