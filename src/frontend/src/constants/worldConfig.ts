import type {
  DistrictConfig,
  DistrictType,
  InteractableDoor,
  InteractableObject,
  NPCDefinition,
  QuestDefinition,
  Vec3,
  VehicleClass,
  WardrobeOption,
  WardrobeState,
  WeaponDefinition,
} from "../types/game";

// ─── Core World Constants ────────────────────────────────────────────────────

export const GRID_SIZE = 5;
export const BLOCK_SIZE = 20;
export const ROAD_WIDTH = 6;
export const BUILDING_MIN_HEIGHT = 4;
export const BUILDING_MAX_HEIGHT = 18;

export const PLAYER_WALK_SPEED = 4;
export const PLAYER_RUN_SPEED = 7;
export const PLAYER_JUMP_VELOCITY = 8;
export const PLAYER_MAX_HEALTH = 100;
export const PLAYER_MAX_STAMINA = 100;
export const STAMINA_DRAIN_RATE = 40;
export const STAMINA_REGEN_RATE = 25;

export const FALL_DAMAGE_THRESHOLD = 3;
export const INTERACTION_DISTANCE = 2.5;

export const NPC_DETECTION_RANGE = 8;
export const NPC_DISENGAGE_RANGE = 12;
export const NPC_PATROL_SPEED = 1.5;
export const DIALOGUE_AUTO_DISMISS_MS = 4000;

// ─── Police & Wanted ─────────────────────────────────────────────────────────

export const WANTED_COOLDOWN_SECS = 30;
export const POLICE_SIGHT_RANGE = 20;
export const POLICE_SPAWN_DISTANCE = 30;

// ─── Cell stride: distance between block centers ─────────────────────────────

const STRIDE = BLOCK_SIZE + ROAD_WIDTH; // 26 units

function gridPos(col: number, row: number, yOffset = 0): Vec3 {
  const halfCity = (STRIDE * (GRID_SIZE - 1)) / 2;
  return {
    x: col * STRIDE - halfCity,
    y: yOffset,
    z: row * STRIDE - halfCity,
  };
}

// ─── Weapon Definitions ──────────────────────────────────────────────────────

export const WEAPON_DEFINITIONS: WeaponDefinition[] = [
  {
    id: "bat",
    name: "Baseball Bat",
    category: "melee",
    damage: 30,
    range: 1.5,
    cooldown: 0.8,
    ammoType: "melee",
  },
  {
    id: "knife",
    name: "Combat Knife",
    category: "melee",
    damage: 20,
    range: 1.2,
    cooldown: 0.4,
    ammoType: "melee",
  },
  {
    id: "tool",
    name: "Wrench",
    category: "melee",
    damage: 25,
    range: 1.3,
    cooldown: 0.6,
    ammoType: "melee",
  },
  {
    id: "pistol",
    name: "Pistol",
    category: "small-arms",
    damage: 25,
    range: 12,
    cooldown: 0.5,
    ammoType: "ranged",
  },
  {
    id: "smg",
    name: "Silenced SMG",
    category: "small-arms",
    damage: 15,
    range: 10,
    cooldown: 0.1,
    ammoType: "ranged",
  },
  {
    id: "rifle",
    name: "Assault Rifle",
    category: "heavy",
    damage: 35,
    range: 40,
    cooldown: 0.15,
    ammoType: "ranged",
  },
  {
    id: "shotgun",
    name: "Shotgun",
    category: "heavy",
    damage: 70,
    range: 6,
    cooldown: 1.0,
    ammoType: "ranged",
  },
  {
    id: "sniper",
    name: "Sniper Rifle",
    category: "heavy",
    damage: 120,
    range: 100,
    cooldown: 2.0,
    ammoType: "ranged",
  },
  {
    id: "grenade",
    name: "Grenade",
    category: "ordnance",
    damage: 80,
    range: 20,
    cooldown: 2.5,
    ammoType: "ranged",
    areaRadius: 5,
  },
  {
    id: "rpg",
    name: "RPG",
    category: "ordnance",
    damage: 200,
    range: 60,
    cooldown: 4.0,
    ammoType: "ranged",
    areaRadius: 8,
  },
];

// ─── Vehicle Classes ─────────────────────────────────────────────────────────

export const VEHICLE_CLASSES: Record<
  VehicleClass,
  {
    label: string;
    width: number;
    height: number;
    length: number;
    speed: number;
    traction: number;
    colors: string[];
  }
> = {
  sports: {
    label: "Sports Car",
    width: 1.8,
    height: 1.2,
    length: 4.2,
    speed: 28,
    traction: 0.85,
    colors: ["#ff2244", "#ffdd00", "#0088ff", "#ffffff"],
  },
  suv: {
    label: "SUV",
    width: 2.1,
    height: 1.8,
    length: 4.8,
    speed: 18,
    traction: 0.9,
    colors: ["#1a1a2e", "#2d5a27", "#8b6914", "#444444"],
  },
  motorcycle: {
    label: "Motorcycle",
    width: 0.9,
    height: 1.2,
    length: 2.2,
    speed: 32,
    traction: 0.65,
    colors: ["#111111", "#cc2200", "#0044cc", "#777777"],
  },
  truck: {
    label: "Truck",
    width: 2.4,
    height: 2.4,
    length: 6.0,
    speed: 14,
    traction: 0.95,
    colors: ["#3a3a3a", "#8b4513", "#2f4f4f", "#555555"],
  },
  emergency: {
    label: "Police Car",
    width: 2.0,
    height: 1.6,
    length: 4.5,
    speed: 22,
    traction: 0.88,
    colors: ["#1a1aff", "#111111"],
  },
};

// ─── District Configs ────────────────────────────────────────────────────────

export const DISTRICT_CONFIGS: Record<DistrictType, DistrictConfig> = {
  industrial: {
    type: "industrial",
    label: "Industrial",
    buildingColorPrimary: "#4a4a4a",
    buildingColorSecondary: "#6b4226",
    accentColor: "#ff6600",
    dangerLevel: 2,
    policeMultiplier: 0.7,
  },
  residential: {
    type: "residential",
    label: "Residential",
    buildingColorPrimary: "#8d7b6e",
    buildingColorSecondary: "#c4a882",
    accentColor: "#4caf50",
    dangerLevel: 1,
    policeMultiplier: 1.0,
  },
  luxury: {
    type: "luxury",
    label: "Luxury",
    buildingColorPrimary: "#c8b89a",
    buildingColorSecondary: "#e8d5b7",
    accentColor: "#ffd700",
    dangerLevel: 0,
    policeMultiplier: 1.5,
  },
  slums: {
    type: "slums",
    label: "Slums",
    buildingColorPrimary: "#3d3330",
    buildingColorSecondary: "#5a4a40",
    accentColor: "#e53935",
    dangerLevel: 3,
    policeMultiplier: 0.4,
  },
};

// ─── Wardrobe Options ────────────────────────────────────────────────────────

export const WARDROBE_OPTIONS: {
  hat: WardrobeOption[];
  top: WardrobeOption[];
  bottom: WardrobeOption[];
  shoes: WardrobeOption[];
} = {
  hat: [
    { id: "none", label: "None", color: "transparent" },
    { id: "cap", label: "Baseball Cap", color: "#222222" },
    { id: "beanie", label: "Beanie", color: "#8b0000" },
    { id: "fedora", label: "Fedora", color: "#4a3728" },
    { id: "hardhat", label: "Hard Hat", color: "#ffcc00" },
  ],
  top: [
    { id: "tee-white", label: "White Tee", color: "#f0f0f0" },
    { id: "tee-black", label: "Black Tee", color: "#1a1a1a" },
    { id: "jacket", label: "Leather Jacket", color: "#2a1a0a" },
    { id: "hoodie", label: "Hoodie", color: "#334455" },
    { id: "suit", label: "Suit Jacket", color: "#1c2333" },
    { id: "vest", label: "Tactical Vest", color: "#3d4a2a" },
  ],
  bottom: [
    { id: "jeans-blue", label: "Blue Jeans", color: "#2a4a7f" },
    { id: "jeans-black", label: "Black Jeans", color: "#111111" },
    { id: "chinos", label: "Chinos", color: "#8b7355" },
    { id: "cargo", label: "Cargo Pants", color: "#4a5a3a" },
    { id: "shorts", label: "Shorts", color: "#cc7722" },
  ],
  shoes: [
    { id: "sneakers-white", label: "White Sneakers", color: "#f0f0f0" },
    { id: "sneakers-black", label: "Black Sneakers", color: "#111111" },
    { id: "boots-brown", label: "Brown Boots", color: "#6b3a2a" },
    { id: "boots-black", label: "Black Boots", color: "#1a1a1a" },
    { id: "dress-shoes", label: "Dress Shoes", color: "#2a1a0a" },
  ],
};

export const DEFAULT_WARDROBE: WardrobeState = {
  hat: "none",
  top: "hoodie",
  bottom: "jeans-blue",
  shoes: "sneakers-white",
};

// ─── Spawn Positions ─────────────────────────────────────────────────────────

export const VEHICLE_SPAWN_COUNT = 12;

export const WEAPON_SPAWN_POSITIONS: Vec3[] = [
  gridPos(0, 0, 0.5),
  gridPos(1, 0, 0.5),
  gridPos(2, 0, 0.5),
  gridPos(3, 0, 0.5),
  gridPos(0, 2, 0.5),
  gridPos(4, 2, 0.5),
  gridPos(0, 4, 0.5),
  gridPos(2, 4, 0.5),
  gridPos(4, 4, 0.5),
  gridPos(2, 2, 0.5),
];

export const SAFEHOUSE_POSITIONS: { position: Vec3; district: DistrictType }[] =
  [
    { position: gridPos(0, 0, 0), district: "slums" },
    { position: gridPos(4, 4, 0), district: "luxury" },
    { position: gridPos(2, 2, 0), district: "residential" },
  ];

// ─── NPCs ────────────────────────────────────────────────────────────────────

export const NPC_DEFINITIONS: NPCDefinition[] = [
  {
    id: "npc-kai",
    name: "Kai",
    color: "#00e5ff",
    waypoints: [
      { x: gridPos(0, 0).x + 2, z: gridPos(0, 0).z + 2 },
      { x: gridPos(0, 0).x - 2, z: gridPos(0, 0).z + 2 },
      { x: gridPos(0, 0).x - 2, z: gridPos(0, 0).z - 2 },
      { x: gridPos(0, 0).x + 2, z: gridPos(0, 0).z - 2 },
    ],
    dialogues: [
      "The neon district never sleeps. Stay sharp.",
      "Heard the corp dropped new gear at the market.",
      "Watch your back near the east towers.",
      "Need something? I know people.",
    ],
  },
  {
    id: "npc-vex",
    name: "Vex",
    color: "#ff2d78",
    waypoints: [
      { x: gridPos(2, 1).x + 3, z: gridPos(2, 1).z },
      { x: gridPos(2, 1).x, z: gridPos(2, 1).z + 3 },
      { x: gridPos(2, 1).x - 3, z: gridPos(2, 1).z },
      { x: gridPos(2, 1).x, z: gridPos(2, 1).z - 3 },
    ],
    dialogues: [
      "I don't trust anyone without scars.",
      "The safe house moved. Don't ask me where.",
      "Credits or nothing. Simple.",
      "Keep moving, the drones sweep here at night.",
    ],
  },
  {
    id: "npc-zara",
    name: "Zara",
    color: "#b6ff0d",
    waypoints: [
      { x: gridPos(4, 2).x + 4, z: gridPos(4, 2).z + 4 },
      { x: gridPos(4, 2).x - 4, z: gridPos(4, 2).z + 4 },
      { x: gridPos(4, 2).x - 4, z: gridPos(4, 2).z - 4 },
      { x: gridPos(4, 2).x + 4, z: gridPos(4, 2).z - 4 },
    ],
    dialogues: [
      "I hack terminals for breakfast.",
      "The power grid has three blind spots tonight.",
      "Corp security doesn't know about the east tunnel.",
      "Data is the new currency. Mine it.",
    ],
  },
  {
    id: "npc-orn",
    name: "Orn",
    color: "#ffb300",
    waypoints: [
      { x: gridPos(1, 3).x + 2, z: gridPos(1, 3).z },
      { x: gridPos(1, 3).x, z: gridPos(1, 3).z + 5 },
      { x: gridPos(1, 3).x - 2, z: gridPos(1, 3).z },
      { x: gridPos(1, 3).x, z: gridPos(1, 3).z - 5 },
    ],
    dialogues: [
      "I used to run these streets. Used to.",
      "The old market is still open if you know the code.",
      "Rain or shine, I'm here. More reliable than the corps.",
      "They watch everything. Everything.",
    ],
  },
  {
    id: "npc-syl",
    name: "Syl",
    color: "#ce93d8",
    waypoints: [
      { x: gridPos(3, 4).x + 1, z: gridPos(3, 4).z + 6 },
      { x: gridPos(3, 4).x + 6, z: gridPos(3, 4).z - 1 },
      { x: gridPos(3, 4).x - 1, z: gridPos(3, 4).z - 6 },
      { x: gridPos(3, 4).x - 6, z: gridPos(3, 4).z + 1 },
    ],
    dialogues: [
      "The city breathes if you listen.",
      "I've seen ghosts in the neon — real ones.",
      "Every building has a story. Most of them are ugly.",
      "You're new here. It shows. Don't worry.",
    ],
  },
];

// ─── Interactive Objects ──────────────────────────────────────────────────────

export const INTERACTIVE_OBJECTS: InteractableObject[] = [
  {
    id: "obj-terminal-central",
    type: "terminal",
    position: gridPos(2, 2, 0.5),
    interactionLabel: "Hack Terminal",
  },
  {
    id: "obj-door-east",
    type: "door",
    position: { x: gridPos(3, 2).x - BLOCK_SIZE / 2, y: 0, z: gridPos(3, 2).z },
    interactionLabel: "Open Door",
  },
  {
    id: "obj-vendor-south",
    type: "vendor",
    position: gridPos(2, 4, 0),
    interactionLabel: "Browse Vendor",
  },
  {
    id: "obj-safe-nw",
    type: "safe",
    position: { x: gridPos(0, 0).x + 4, y: 0, z: gridPos(0, 0).z + 4 },
    interactionLabel: "Open Safe",
  },
  {
    id: "obj-vehicle-garage",
    type: "vehicle",
    position: gridPos(1, 2, 0),
    interactionLabel: "Enter Vehicle",
  },
  {
    id: "obj-pickup-crate",
    type: "pickup",
    position: gridPos(4, 1, 0.5),
    interactionLabel: "Pick Up Crate",
  },
  {
    id: "obj-terminal-north",
    type: "terminal",
    position: gridPos(2, 0, 0.5),
    interactionLabel: "Access Node",
  },
];

// ─── Garage Constants ─────────────────────────────────────────────────────────

/** Placed in the Industrial district (top-left quadrant). */
export const GARAGE_POSITION: Vec3 = { x: -55, y: 0, z: -55 };

export const GARAGE_VEHICLE_PRICES: Record<VehicleClass, number> = {
  sports: 8000,
  suv: 5000,
  motorcycle: 3000,
  truck: 6000,
  emergency: 0,
};

export const GARAGE_CAPACITY = 5;

// ─── Quest Definitions ────────────────────────────────────────────────────────

export const QUEST_DEFINITIONS: QuestDefinition[] = [
  {
    id: "quest-delivery-run",
    giverId: "npc-kai",
    title: "Delivery Run",
    description:
      "Kai needs a package moved fast — no questions asked. Pick it up from the drop point, then hand it off at the destination.",
    objectives: [
      {
        id: "obj-dr-1",
        type: "reach",
        description: "Reach the pickup point in the Slums",
        targetPosition: {
          x: gridPos(0, 0).x + 6,
          y: 0,
          z: gridPos(0, 0).z + 6,
        },
        completed: false,
      },
      {
        id: "obj-dr-2",
        type: "deliver",
        description: "Deliver the package to the Industrial drop zone",
        targetPosition: {
          x: GARAGE_POSITION.x + 10,
          y: 0,
          z: GARAGE_POSITION.z + 10,
        },
        completed: false,
      },
    ],
    reward: 200,
  },
  {
    id: "quest-lost-and-found",
    giverId: "npc-vex",
    title: "Lost and Found",
    description:
      "Vex lost something valuable in the Slums. Find it and bring it back — no receipts, no records.",
    objectives: [
      {
        id: "obj-lf-1",
        type: "fetch",
        description: "Retrieve the item from the Slums alley",
        targetPosition: {
          x: gridPos(0, 1).x - 4,
          y: 0,
          z: gridPos(0, 1).z + 4,
        },
        targetItemId: "item-vex-case",
        completed: false,
      },
      {
        id: "obj-lf-2",
        type: "deliver",
        description: "Return the item to Vex",
        targetNPCId: "npc-vex",
        completed: false,
      },
    ],
    reward: 350,
    unlockAfterIds: ["quest-delivery-run"],
  },
  {
    id: "quest-clean-sweep",
    giverId: "npc-zara",
    title: "Clean Sweep",
    description:
      "Zara needs eyes on a specific terminal in the Industrial district. Get there and verify it's clean.",
    objectives: [
      {
        id: "obj-cs-1",
        type: "reach",
        description: "Reach the industrial terminal site",
        targetPosition: {
          x: GARAGE_POSITION.x + 20,
          y: 0,
          z: GARAGE_POSITION.z + 20,
        },
        completed: false,
      },
    ],
    reward: 150,
  },
  {
    id: "quest-bounty-hunter",
    giverId: "npc-orn",
    title: "Bounty Hunter",
    description:
      "Orn has a score to settle. Take out the marked target lurking near the east towers and collect the bounty.",
    objectives: [
      {
        id: "obj-bh-1",
        type: "eliminate",
        description: "Eliminate the marked target near the east towers",
        targetNPCId: "npc-target-bounty",
        targetPosition: {
          x: gridPos(4, 2).x - 6,
          y: 0,
          z: gridPos(4, 2).z + 6,
        },
        completed: false,
      },
    ],
    reward: 500,
    unlockAfterIds: ["quest-clean-sweep"],
  },
  {
    id: "quest-night-courier",
    giverId: "npc-syl",
    title: "Night Courier",
    description:
      "Syl runs packages under the radar. Hit both waypoints before dawn and don't get spotted.",
    objectives: [
      {
        id: "obj-nc-1",
        type: "reach",
        description: "Reach Waypoint Alpha in the Luxury district",
        targetPosition: {
          x: gridPos(4, 4).x - 5,
          y: 0,
          z: gridPos(4, 4).z - 5,
        },
        completed: false,
      },
      {
        id: "obj-nc-2",
        type: "reach",
        description: "Reach Waypoint Beta near the Residential border",
        targetPosition: {
          x: gridPos(2, 3).x + 4,
          y: 0,
          z: gridPos(2, 3).z - 4,
        },
        completed: false,
      },
    ],
    reward: 300,
  },
  {
    id: "quest-street-errand",
    giverId: "npc-kai",
    title: "Street Errand",
    description:
      "Quick job for Kai — pick something up from the market stall and bring it straight back.",
    objectives: [
      {
        id: "obj-se-1",
        type: "reach",
        description: "Go to the market stall in the Residential district",
        targetPosition: {
          x: gridPos(2, 2).x + 8,
          y: 0,
          z: gridPos(2, 2).z + 8,
        },
        completed: false,
      },
      {
        id: "obj-se-2",
        type: "deliver",
        description: "Return to Kai with the goods",
        targetNPCId: "npc-kai",
        completed: false,
      },
    ],
    reward: 200,
    unlockAfterIds: ["quest-delivery-run"],
  },
];

// ─── Interior Door Positions ──────────────────────────────────────────────────

export const INTERIOR_DOOR_POSITIONS: InteractableDoor[] = [
  // ── Safehouse doors (matching SAFEHOUSE_POSITIONS) ────────────────────────
  {
    id: "door-safehouse-slums",
    buildingId: "building-safehouse-slums",
    position: {
      x: gridPos(0, 0).x + 2,
      y: 0,
      z: gridPos(0, 0).z + BLOCK_SIZE / 2 - 1,
    },
    interiorType: "safehouse",
  },
  {
    id: "door-safehouse-luxury",
    buildingId: "building-safehouse-luxury",
    position: {
      x: gridPos(4, 4).x + 2,
      y: 0,
      z: gridPos(4, 4).z + BLOCK_SIZE / 2 - 1,
    },
    interiorType: "safehouse",
  },
  {
    id: "door-safehouse-residential",
    buildingId: "building-safehouse-residential",
    position: {
      x: gridPos(2, 2).x + 2,
      y: 0,
      z: gridPos(2, 2).z + BLOCK_SIZE / 2 - 1,
    },
    interiorType: "safehouse",
  },

  // ── Garage door (Industrial district) ────────────────────────────────────
  {
    id: "door-garage-industrial",
    buildingId: "building-garage-industrial",
    position: { x: GARAGE_POSITION.x + 5, y: 0, z: GARAGE_POSITION.z + 10 },
    interiorType: "garage",
  },

  // ── Shop doors (spread across districts) ─────────────────────────────────
  {
    id: "door-shop-slums-1",
    buildingId: "building-shop-slums-1",
    position: {
      x: gridPos(0, 1).x + BLOCK_SIZE / 2 - 1,
      y: 0,
      z: gridPos(0, 1).z,
    },
    interiorType: "shop",
  },
  {
    id: "door-shop-residential-1",
    buildingId: "building-shop-residential-1",
    position: {
      x: gridPos(2, 3).x - BLOCK_SIZE / 2 + 1,
      y: 0,
      z: gridPos(2, 3).z,
    },
    interiorType: "shop",
  },
  {
    id: "door-shop-luxury-1",
    buildingId: "building-shop-luxury-1",
    position: {
      x: gridPos(3, 3).x,
      y: 0,
      z: gridPos(3, 3).z + BLOCK_SIZE / 2 - 1,
    },
    interiorType: "shop",
  },
  {
    id: "door-shop-industrial-1",
    buildingId: "building-shop-industrial-1",
    position: {
      x: gridPos(1, 0).x,
      y: 0,
      z: gridPos(1, 0).z + BLOCK_SIZE / 2 - 1,
    },
    interiorType: "shop",
  },

  // ── Residence doors (Residential district) ────────────────────────────────
  {
    id: "door-residence-1",
    buildingId: "building-residence-1",
    position: {
      x: gridPos(2, 2).x - 8,
      y: 0,
      z: gridPos(2, 2).z + BLOCK_SIZE / 2 - 1,
    },
    interiorType: "residence",
  },
  {
    id: "door-residence-2",
    buildingId: "building-residence-2",
    position: {
      x: gridPos(3, 2).x,
      y: 0,
      z: gridPos(3, 2).z - BLOCK_SIZE / 2 + 1,
    },
    interiorType: "residence",
  },
  {
    id: "door-residence-3",
    buildingId: "building-residence-3",
    position: {
      x: gridPos(2, 3).x + 8,
      y: 0,
      z: gridPos(2, 3).z - BLOCK_SIZE / 2 + 1,
    },
    interiorType: "residence",
  },
];
