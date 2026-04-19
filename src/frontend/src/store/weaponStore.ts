import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  WEAPON_DEFINITIONS,
  WEAPON_SPAWN_POSITIONS,
} from "../constants/worldConfig";
import type { Vec3, WeaponDefinition, WeaponId } from "../types/game";

interface WeaponPickup {
  id: string;
  position: Vec3;
  weaponId: WeaponId;
  respawnAt?: number;
}

interface WeaponStore {
  inventory: WeaponId[];
  equipped: WeaponId | null;
  spawnedPickups: WeaponPickup[];

  // Actions
  pickupWeapon: (weaponId: WeaponId) => void;
  equipWeapon: (weaponId: WeaponId) => void;
  cycleWeapon: () => void;
  initPickups: () => void;
  removePickup: (id: string) => void;
  scheduleRespawn: (id: string, time: number) => void;

  // Computed
  getEquippedWeapon: () => WeaponDefinition | null;
}

// Weapon IDs in cycle order
const ALL_WEAPON_IDS: WeaponId[] = WEAPON_DEFINITIONS.map((w) => w.id);

export const useWeaponStore = create<WeaponStore>()(
  persist(
    (set, get) => ({
      inventory: [],
      equipped: null,
      spawnedPickups: [],

      pickupWeapon: (weaponId) =>
        set((state) => {
          if (state.inventory.includes(weaponId)) return {};
          return {
            inventory: [...state.inventory, weaponId],
            equipped: state.equipped ?? weaponId,
          };
        }),

      equipWeapon: (weaponId) =>
        set((state) => {
          if (!state.inventory.includes(weaponId)) return {};
          return { equipped: weaponId };
        }),

      cycleWeapon: () =>
        set((state) => {
          const { inventory, equipped } = state;
          if (inventory.length === 0) return {};
          const validCycle = ALL_WEAPON_IDS.filter((id) =>
            inventory.includes(id),
          );
          if (validCycle.length === 0) return {};
          const currentIdx = equipped ? validCycle.indexOf(equipped) : -1;
          const nextIdx = (currentIdx + 1) % validCycle.length;
          return { equipped: validCycle[nextIdx] };
        }),

      initPickups: () => {
        const pickups: WeaponPickup[] = WEAPON_SPAWN_POSITIONS.map(
          (pos, i) => ({
            id: `pickup-${i}`,
            position: pos,
            weaponId: ALL_WEAPON_IDS[i % ALL_WEAPON_IDS.length],
          }),
        );
        set({ spawnedPickups: pickups });
      },

      removePickup: (id) =>
        set((state) => ({
          spawnedPickups: state.spawnedPickups.filter((p) => p.id !== id),
        })),

      scheduleRespawn: (id, time) =>
        set((state) => ({
          spawnedPickups: state.spawnedPickups.map((p) =>
            p.id === id ? { ...p, respawnAt: time } : p,
          ),
        })),

      getEquippedWeapon: () => {
        const { equipped } = get();
        if (!equipped) return null;
        return WEAPON_DEFINITIONS.find((w) => w.id === equipped) ?? null;
      },
    }),
    {
      name: "metropolis-weapon-state",
      partialize: (state) => ({
        inventory: state.inventory,
        equipped: state.equipped,
        spawnedPickups: state.spawnedPickups,
      }),
    },
  ),
);
