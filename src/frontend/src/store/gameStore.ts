import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DEFAULT_WARDROBE,
  PLAYER_MAX_HEALTH,
  PLAYER_MAX_STAMINA,
} from "../constants/worldConfig";
import type {
  ActiveQuest,
  DistrictType,
  GarageVehicle,
  InteriorState,
  Vec3,
  WantedLevel,
  WardrobeState,
  WeatherType,
} from "../types/game";

interface GameState {
  // ── Existing state ──────────────────────────────────────────────────────
  playerPosition: Vec3;
  playerYaw: number;
  isDay: boolean;
  health: number;
  stamina: number;

  // ── Wave-2 state ────────────────────────────────────────────────────────
  wantedLevel: WantedLevel;
  wantedCooldownTimer: number;
  weather: WeatherType;
  wardrobe: WardrobeState;
  isInVehicle: boolean;
  activeDistrict: DistrictType | null;

  // ── Wave-3 state ────────────────────────────────────────────────────────
  cashBalance: number;
  activeQuest: ActiveQuest | null;
  completedQuestIds: string[];
  garageInventory: GarageVehicle[];
  currentInterior: InteriorState | null;

  // ── Existing actions ────────────────────────────────────────────────────
  setPlayerPosition: (pos: Vec3) => void;
  setPlayerYaw: (yaw: number) => void;
  toggleDayNight: () => void;
  setHealth: (health: number) => void;
  setStamina: (stamina: number) => void;
  resetPlayer: () => void;

  // ── Wave-2 actions ───────────────────────────────────────────────────────
  increaseWanted: () => void;
  decreaseWanted: () => void;
  setWeather: (weather: WeatherType) => void;
  setWardrobe: (partial: Partial<WardrobeState>) => void;
  setInVehicle: (bool: boolean) => void;
  setActiveDistrict: (district: DistrictType | null) => void;

  // ── Wave-3 actions ───────────────────────────────────────────────────────
  setCashBalance: (amount: number) => void;
  addCash: (amount: number) => void;
  spendCash: (amount: number) => void;
  setActiveQuest: (quest: ActiveQuest | null) => void;
  completeQuest: (questId: string) => void;
  enterInterior: (state: InteriorState) => void;
  exitInterior: () => void;
  addGarageVehicle: (v: GarageVehicle) => void;
  removeGarageVehicle: (id: string) => void;
}

const DEFAULT_POSITION: Vec3 = { x: 0, y: 2, z: 0 };

export const useGameStore = create<GameState>()(
  persist(
    (set) => ({
      // ── Existing defaults ──────────────────────────────────────────────
      playerPosition: DEFAULT_POSITION,
      playerYaw: 0,
      isDay: true,
      health: PLAYER_MAX_HEALTH,
      stamina: PLAYER_MAX_STAMINA,

      // ── Wave-2 defaults ────────────────────────────────────────────────
      wantedLevel: 0,
      wantedCooldownTimer: 0,
      weather: "clear",
      wardrobe: DEFAULT_WARDROBE,
      isInVehicle: false,
      activeDistrict: null,

      // ── Wave-3 defaults ────────────────────────────────────────────────
      cashBalance: 500,
      activeQuest: null,
      completedQuestIds: [],
      garageInventory: [],
      currentInterior: null,

      // ── Existing actions ───────────────────────────────────────────────
      setPlayerPosition: (pos) => set({ playerPosition: pos }),
      setPlayerYaw: (yaw) => set({ playerYaw: yaw }),
      toggleDayNight: () => set((state) => ({ isDay: !state.isDay })),
      setHealth: (health) =>
        set({ health: Math.max(0, Math.min(PLAYER_MAX_HEALTH, health)) }),
      setStamina: (stamina) =>
        set({ stamina: Math.max(0, Math.min(PLAYER_MAX_STAMINA, stamina)) }),
      resetPlayer: () =>
        set({
          playerPosition: DEFAULT_POSITION,
          playerYaw: 0,
          health: PLAYER_MAX_HEALTH,
          stamina: PLAYER_MAX_STAMINA,
        }),

      // ── Wave-2 actions ─────────────────────────────────────────────────
      increaseWanted: () =>
        set((state) => ({
          wantedLevel: Math.min(3, state.wantedLevel + 1) as WantedLevel,
          wantedCooldownTimer: Date.now(),
        })),
      decreaseWanted: () =>
        set((state) => ({
          wantedLevel: Math.max(0, state.wantedLevel - 1) as WantedLevel,
        })),
      setWeather: (weather) => set({ weather }),
      setWardrobe: (partial) =>
        set((state) => ({ wardrobe: { ...state.wardrobe, ...partial } })),
      setInVehicle: (bool) => set({ isInVehicle: bool }),
      setActiveDistrict: (district) => set({ activeDistrict: district }),

      // ── Wave-3 actions ─────────────────────────────────────────────────
      setCashBalance: (amount) => set({ cashBalance: Math.max(0, amount) }),
      addCash: (amount) =>
        set((state) => ({ cashBalance: state.cashBalance + amount })),
      spendCash: (amount) =>
        set((state) => ({
          cashBalance: Math.max(0, state.cashBalance - amount),
        })),
      setActiveQuest: (quest) => set({ activeQuest: quest }),
      completeQuest: (questId) =>
        set((state) => ({
          activeQuest: null,
          completedQuestIds: [...state.completedQuestIds, questId],
        })),
      enterInterior: (interiorState) => set({ currentInterior: interiorState }),
      exitInterior: () => set({ currentInterior: null }),
      addGarageVehicle: (v) =>
        set((state) => ({ garageInventory: [...state.garageInventory, v] })),
      removeGarageVehicle: (id) =>
        set((state) => ({
          garageInventory: state.garageInventory.filter((v) => v.id !== id),
        })),
    }),
    {
      name: "metropolis-game-state",
      partialize: (state) => ({
        playerPosition: state.playerPosition,
        playerYaw: state.playerYaw,
        isDay: state.isDay,
        health: state.health,
        stamina: state.stamina,
        wantedLevel: state.wantedLevel,
        wantedCooldownTimer: state.wantedCooldownTimer,
        weather: state.weather,
        wardrobe: state.wardrobe,
        isInVehicle: state.isInVehicle,
        activeDistrict: state.activeDistrict,
        cashBalance: state.cashBalance,
        activeQuest: state.activeQuest,
        completedQuestIds: state.completedQuestIds,
        garageInventory: state.garageInventory,
        currentInterior: state.currentInterior,
      }),
    },
  ),
);
