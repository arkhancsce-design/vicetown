export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface PlayerState {
  position: Vec3;
  yaw: number;
  health: number;
  stamina: number;
}

export interface NPCWaypoint {
  x: number;
  z: number;
}

export interface NPCDefinition {
  id: string;
  name: string;
  color: string;
  waypoints: NPCWaypoint[];
  dialogues: string[];
}

export interface NPCState {
  id: string;
  name: string;
  position: Vec3;
  patrolIndex: number;
  isEngaged: boolean;
  color: string;
}

export interface ActiveDialogue {
  npcId: string;
  text: string;
}

export type InteractionType =
  | "pickup"
  | "door"
  | "terminal"
  | "vehicle"
  | "vendor"
  | "safe";

export interface InteractableObject {
  id: string;
  type: InteractionType;
  position: Vec3;
  interactionLabel: string;
}

export interface DayNightState {
  isDay: boolean;
}

export interface WorldConfig {
  GRID_SIZE: number;
  BLOCK_SIZE: number;
  ROAD_WIDTH: number;
  BUILDING_MIN_HEIGHT: number;
  BUILDING_MAX_HEIGHT: number;
  PLAYER_WALK_SPEED: number;
  PLAYER_RUN_SPEED: number;
  PLAYER_JUMP_VELOCITY: number;
  PLAYER_MAX_HEALTH: number;
  PLAYER_MAX_STAMINA: number;
  STAMINA_DRAIN_RATE: number;
  STAMINA_REGEN_RATE: number;
  FALL_DAMAGE_THRESHOLD: number;
  INTERACTION_DISTANCE: number;
  NPC_DETECTION_RANGE: number;
  NPC_DISENGAGE_RANGE: number;
  NPC_PATROL_SPEED: number;
  DIALOGUE_AUTO_DISMISS_MS: number;
}

// ─── Weapons ────────────────────────────────────────────────────────────────

export type WeaponCategory = "melee" | "small-arms" | "heavy" | "ordnance";

export type WeaponId =
  | "bat"
  | "knife"
  | "tool"
  | "pistol"
  | "smg"
  | "rifle"
  | "shotgun"
  | "sniper"
  | "grenade"
  | "rpg";

export interface WeaponDefinition {
  id: WeaponId;
  name: string;
  category: WeaponCategory;
  damage: number;
  range: number;
  cooldown: number;
  ammoType: "melee" | "ranged";
  areaRadius?: number;
}

// ─── Vehicles ────────────────────────────────────────────────────────────────

export type VehicleClass =
  | "sports"
  | "suv"
  | "motorcycle"
  | "truck"
  | "emergency";

export interface VehicleState {
  id: string;
  class: VehicleClass;
  position: Vec3;
  rotation: number;
  health: number;
  color: string;
  driverId?: string;
  isAbandoned: boolean;
}

// ─── Police ──────────────────────────────────────────────────────────────────

export interface PoliceUnitState {
  id: string;
  position: Vec3;
  targetPosition: Vec3;
  state: "patrol" | "chase" | "cover";
  coverPosition?: Vec3;
  vehicleId?: string;
}

export type WantedLevel = 0 | 1 | 2 | 3;

// ─── Wardrobe ────────────────────────────────────────────────────────────────

export interface WardrobeState {
  hat: string;
  top: string;
  bottom: string;
  shoes: string;
}

export interface WardrobeOption {
  id: string;
  label: string;
  color: string;
}

// ─── Districts ───────────────────────────────────────────────────────────────

export type DistrictType = "industrial" | "residential" | "luxury" | "slums";

export interface DistrictConfig {
  type: DistrictType;
  label: string;
  buildingColorPrimary: string;
  buildingColorSecondary: string;
  accentColor: string;
  dangerLevel: number;
  policeMultiplier: number;
}

// ─── Weather ─────────────────────────────────────────────────────────────────

export type WeatherType = "clear" | "rain";

// ─── Quests ──────────────────────────────────────────────────────────────────

export type QuestObjectiveType = "fetch" | "eliminate" | "reach" | "deliver";

export type QuestStatus = "available" | "active" | "completed" | "failed";

export interface QuestObjective {
  id: string;
  type: QuestObjectiveType;
  description: string;
  targetPosition?: Vec3;
  targetNPCId?: string;
  targetItemId?: string;
  completed: boolean;
}

export interface QuestDefinition {
  id: string;
  giverId: string;
  title: string;
  description: string;
  objectives: QuestObjective[];
  reward: number;
  unlockAfterIds?: string[];
}

export interface ActiveQuest {
  definitionId: string;
  status: QuestStatus;
  startedAt: number;
  completedAt?: number;
  currentObjectiveIndex: number;
}

// ─── Interiors ───────────────────────────────────────────────────────────────

export type InteriorType =
  | "safehouse"
  | "shop"
  | "residence"
  | "garage"
  | "office";

export interface InteriorState {
  buildingId: string;
  type: InteriorType;
  playerEntryPosition: Vec3;
}

export interface InteractableDoor {
  id: string;
  buildingId: string;
  position: Vec3;
  interiorType: InteriorType;
}

// ─── Garage ──────────────────────────────────────────────────────────────────

export interface GarageVehicle {
  vehicleClass: VehicleClass;
  id: string;
  purchasedAt: number;
}
