/* ─────────────────────────────────────────────────────────────
   HABAGAT 3D — Named Barangay Residents ("Kapitbahay")
   Deterministic profiles and contextual live thought engine so
   every citizen walking the streets has a story and reacts to
   flood defenses, storms, fiesta lights, and their home.
   ───────────────────────────────────────────────────────────── */

const RESIDENT_TEMPLATES = [
  { name: "Lola Remedios", role: "Retired Teacher", trait: "Storyteller", shirt: "#E6A4A0", pants: "#5E524B", skin: "#D39D74", hair: "#CFC7BE", umb: "#E06D53", hat: false },
  { name: "Mang Ben", role: "Bangka Fisher", trait: "Reads Tides", shirt: "#6BA5CE", pants: "#3E4A59", skin: "#C88B61", hair: "#3A2B24", umb: "#3B6FA0", hat: true },
  { name: "Aling Nena", role: "Sari-Sari Owner", trait: "Warm Host", shirt: "#E9B44C", pants: "#6B5242", skin: "#D9A57C", hair: "#362720", umb: "#F4B942", hat: false },
  { name: "Kuya Jun", role: "Tricycle Driver", trait: "Early Riser", shirt: "#5AA8A4", pants: "#41474F", skin: "#C98D64", hair: "#2E221D", umb: "#3BA99C", hat: true },
  { name: "Ate Marites", role: "Barangay Health", trait: "Calm Helper", shirt: "#9BC19B", pants: "#4C5C52", skin: "#DCA982", hair: "#33251F", umb: "#74A878", hat: false },
  { name: "Tatay Doming", role: "Boat Carpenter", trait: "Handyman", shirt: "#D87A56", pants: "#4F443C", skin: "#C1845C", hair: "#8E867E", umb: "#C45C3B", hat: true },
  { name: "Tita Bing", role: "Carinderia Cook", trait: "Generous", shirt: "#C895B8", pants: "#594A52", skin: "#D7A27A", hair: "#3E2E26", umb: "#E07A5F", hat: false },
  { name: "Marco", role: "Civil Engineer", trait: "Loves Levees", shirt: "#4A78A0", pants: "#4A403A", skin: "#D19B73", hair: "#2D211B", umb: "#4A90E2", hat: true },
  { name: "Bea", role: "Student Nurse", trait: "Optimist", shirt: "#8BB8D6", pants: "#535863", skin: "#E2B18C", hair: "#35261F", umb: "#6BA5CE", hat: false },
  { name: "Paolo", role: "Basketball Capt.", trait: "Energetic", shirt: "#E06D53", pants: "#383D47", skin: "#C88E67", hair: "#291E18", umb: "#D9442B", hat: false },
  { name: "Camille", role: "Florist", trait: "Green Thumb", shirt: "#B6CF9B", pants: "#635648", skin: "#DFAC86", hair: "#473126", umb: "#74A878", hat: true },
  { name: "Rico", role: "Barangay Tanod", trait: "Storm Spotter", shirt: "#5C6E82", pants: "#3A424D", skin: "#C58962", hair: "#2B201A", umb: "#F4B942", hat: true },
  { name: "Joy", role: "Pandesal Baker", trait: "Morning Bird", shirt: "#F1C97A", pants: "#665242", skin: "#D9A47B", hair: "#3E2B22", umb: "#E06D53", hat: false },
  { name: "Lito", role: "Mangrove Keeper", trait: "Eco Advocate", shirt: "#6D9E71", pants: "#4E463F", skin: "#C4875E", hair: "#382B23", umb: "#5AA8A4", hat: true },
  { name: "Grace", role: "Kagawad", trait: "Planner", shirt: "#A7B9D9", pants: "#464F5E", skin: "#DDA881", hair: "#2F221C", umb: "#8B5E83", hat: false },
  { name: "Niño", role: "Musician", trait: "Fiesta Spirit", shirt: "#E28877", pants: "#4E4742", skin: "#CE966C", hair: "#281D17", umb: "#E9B44C", hat: true },
  { name: "Tess", role: "Seamstress", trait: "Color Lover", shirt: "#B599C9", pants: "#524959", skin: "#DCB08A", hair: "#3A2921", umb: "#D87A56", hat: false },
  { name: "Bong", role: "Market Vendor", trait: "Cheerful", shirt: "#7BB8AD", pants: "#4A433D", skin: "#C98D63", hair: "#31241E", umb: "#3BA99C", hat: true },
  { name: "Clarissa", role: "Architect", trait: "Loves Capiz", shirt: "#EFE4CE", pants: "#6E5A4C", skin: "#E0AF89", hair: "#3F2B21", umb: "#C45C3B", hat: false },
  { name: "Dindo", role: "Pump Mechanic", trait: "Detail-Driven", shirt: "#6B869E", pants: "#3F454D", skin: "#C3865F", hair: "#2B211C", umb: "#4A90E2", hat: true },
  { name: "Sheila", role: "Grade 4 Teacher", trait: "Kind Guide", shirt: "#E8B45A", pants: "#5C5147", skin: "#DAA67E", hair: "#382820", umb: "#74A878", hat: false },
  { name: "Carlo", role: "Coffee Roaster", trait: "Cozy Soul", shirt: "#A87C5C", pants: "#453B34", skin: "#CC936A", hair: "#2B1E18", umb: "#8A5E42", hat: true },
  { name: "Mylene", role: "Choir Singer", trait: "Peacemaker", shirt: "#D99AA8", pants: "#5A4D50", skin: "#DFAC87", hair: "#34241D", umb: "#E06D53", hat: false },
  { name: "Erwin", role: "Fishpond Tender", trait: "Patient", shirt: "#7FA98B", pants: "#4A473E", skin: "#C78B63", hair: "#3B2C23", umb: "#5AA8A4", hat: true },
];

function quickHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createBarangayResidents(presetKey = "coastal", houses = []) {
  const seed = quickHash(`kapitbahay:${presetKey}`);
  const residential = houses.filter((h) =>
    ["nipa", "house", "apartment", "store", "bahay_bato", "panaderya", "bahay_villa"].includes(h.style)
  );
  const homePool = residential.length ? residential : houses;

  return RESIDENT_TEMPLATES.map((tpl, i) => {
    const idx = (i + (seed % RESIDENT_TEMPLATES.length)) % RESIDENT_TEMPLATES.length;
    const base = RESIDENT_TEMPLATES[idx];
    const home = homePool.length ? homePool[(i * 3 + (seed & 7)) % homePool.length] : null;
    return {
      id: `res-${presetKey}-${i + 1}`,
      name: base.name,
      role: base.role,
      trait: base.trait,
      shirtColor: base.shirt,
      pantsColor: base.pants,
      skinTone: base.skin,
      hairColor: base.hair,
      umbrellaColor: base.umb,
      hasHat: base.hat,
      homeId: home ? home.id : null,
    };
  });
}

export function computeResidentThought(profile, liveState = {}, context = {}) {
  const {
    waterDepth = 0,
    evacuating = false,
    sheltered = false,
    nearLandmark = null,
    onBridge = false,
    destinationName = "",
  } = liveState;
  const {
    storm = false,
    rain = 0,
    timeOfDay = "day",
    homeDry = true,
    homeStilted = false,
    homeFlooded = false,
    morale = 75,
  } = context;

  let status = "Safe & Dry";
  let statusColor = "#558B58";
  let moodScore = Math.max(25, Math.min(100, morale));
  let thought = "What a peaceful breeze through the barangay today.";

  if (sheltered && (storm || evacuating)) {
    status = "Sheltered";
    statusColor = "#3F8783";
    moodScore = Math.min(92, Math.max(60, morale + 4));
    thought = "Grateful to be safe inside the evacuation center until the rain eases.";
  } else if (evacuating) {
    status = "Evacuating!";
    statusColor = "#D9533D";
    moodScore = Math.max(22, morale - 28);
    thought = storm
      ? "Heading straight to the nearest dry shelter — hold onto your salakot!"
      : "Water is creeping up the street. Better move to higher ground!";
  } else if (onBridge) {
    status = "Crossing Bridge";
    statusColor = "#3F8783";
    moodScore = Math.min(100, morale + 7);
    thought = destinationName
      ? `Great view over the water while crossing the bridge to ${destinationName}!`
      : "Love taking the arched bridge over the canal — saves such a long detour.";
  } else if (waterDepth > 0.08) {
    status = "Wading";
    statusColor = "#C98718";
    moodScore = Math.max(30, morale - 18);
    thought = "Ankle-deep out here. A pump station or raised walkway would really help.";
  } else if (homeFlooded) {
    status = "Home Flooded";
    statusColor = "#D9533D";
    moodScore = Math.max(20, morale - 30);
    thought = "Water reached our floor! Raising the house on stilts would keep us dry.";
  } else if (storm) {
    status = "Alert";
    statusColor = "#C98718";
    moodScore = Math.max(40, morale - 12);
    thought = "Listening closely to the siren while the habagat wind picks up.";
  } else if (rain >= 3) {
    status = "Cozy Rain";
    statusColor = "#5AA8A4";
    moodScore = Math.min(96, morale + 2);
    thought = "Rainy afternoon vibes — perfect for hot lugaw and watching the drains work.";
  } else if (nearLandmark === "fiesta_arch") {
    status = "Festive";
    statusColor = "#C98718";
    moodScore = Math.min(100, morale + 10);
    thought = "Love the banderitas swaying above the street — feels like town fiesta!";
  } else if (nearLandmark === "court") {
    status = "Hanging Out";
    statusColor = "#3F8783";
    moodScore = Math.min(100, morale + 8);
    thought = "Good half-court game brewing by the barangay ring!";
  } else if (nearLandmark === "store") {
    status = "Errands";
    statusColor = "#558B58";
    moodScore = Math.min(98, morale + 5);
    thought = "Picking up fresh pandesal and ice candy at the sari-sari corner.";
  } else if (nearLandmark === "palengke") {
    status = "Market Run";
    statusColor = "#E06D53";
    moodScore = Math.min(100, morale + 8);
    thought = "Picking up fresh bangus, mangoes, and kakanin at the Barangay Palengke!";
  } else if (nearLandmark === "retention_pond") {
    status = "By the Basin";
    statusColor = "#3F8783";
    moodScore = Math.min(100, morale + 7);
    thought = "So calming by the retention pond — and it drinks up storm runoff too!";
  } else if (nearLandmark === "lighthouse") {
    status = "Coastal View";
    statusColor = "#3B6FA0";
    moodScore = Math.min(100, morale + 10);
    thought = "Seeing the lighthouse beam sweep the bay makes everyone feel safe.";
  } else if (nearLandmark === "plaza_gazebo") {
    status = "Plaza Stroll";
    statusColor = "#558B58";
    moodScore = Math.min(100, morale + 9);
    thought = "Evening breeze around the Rizal kiosko feels like a real town plaza.";
  } else if (nearLandmark === "ferris_wheel") {
    status = "Fiesta Ride!";
    statusColor = "#E06D53";
    moodScore = Math.min(100, morale + 14);
    thought = "You can see the whole barangay and seawall from the top of the perya wheel!";
  } else if (nearLandmark === "boardwalk_pier") {
    status = "Seaside Walk";
    statusColor = "#3F8783";
    moodScore = Math.min(100, morale + 10);
    thought = "Sunset halo-halo on the boardwalk cabanas — pure tropical bliss.";
  } else if (nearLandmark === "panaderya") {
    status = "Bakery Run";
    statusColor = "#C98718";
    moodScore = Math.min(100, morale + 9);
    thought = "Fresh hot pandesal straight from the brick oven — smell that morning aroma!";
  } else if (nearLandmark === "jeepney_stop") {
    status = "Commuting";
    statusColor = "#3F8783";
    moodScore = Math.min(100, morale + 7);
    thought = "Catching the colorful jeepney down the paved lane to the plaza!";
  } else if (nearLandmark === "shed") {
    status = "Resting";
    statusColor = "#558B58";
    moodScore = Math.min(98, morale + 4);
    thought = "Catching shade at the waiting shed while chatting with neighbors.";
  } else if (timeOfDay === "sunset") {
    status = "Golden Hour";
    statusColor = "#C98718";
    moodScore = Math.min(100, morale + 6);
    thought = "The sky looks like mango-peach watercolor over the rooftops.";
  } else if (timeOfDay === "night") {
    status = "Cozy Night";
    statusColor = "#5A729A";
    moodScore = Math.min(100, morale + 5);
    thought = "Warm capiz windows and porch lanterns make the lane feel so safe.";
  } else if (homeStilted && homeDry) {
    status = "Protected";
    statusColor = "#2D7A73";
    moodScore = Math.min(100, morale + 6);
    thought = "Those stilts paid off! Water flows right underneath our porch.";
  } else if (profile?.trait === "Loves Levees") {
    thought = "Checking the seawalls and sluice gates — dry barangay, happy barangay.";
  } else if (profile?.trait === "Green Thumb") {
    thought = "The bioswales and acacia trees smell fresh after the coastal breeze.";
  }

  return { status, statusColor, moodScore, thought };
}
