import { create } from "zustand";
import type { PoliceUnitState, Vec3 } from "../types/game";

interface PoliceStore {
  units: PoliceUnitState[];
  pursuitActive: boolean;
  lastKnownPlayerPos: Vec3 | null;

  // Actions
  spawnUnit: (unit: PoliceUnitState) => void;
  despawnUnit: (id: string) => void;
  updateUnit: (id: string, partial: Partial<PoliceUnitState>) => void;
  clearAll: () => void;
  setLastKnownPos: (pos: Vec3) => void;
  setPursuitActive: (bool: boolean) => void;
}

export const usePoliceStore = create<PoliceStore>()((set) => ({
  units: [],
  pursuitActive: false,
  lastKnownPlayerPos: null,

  spawnUnit: (unit) =>
    set((state) => ({
      units: [...state.units.filter((u) => u.id !== unit.id), unit],
    })),

  despawnUnit: (id) =>
    set((state) => ({
      units: state.units.filter((u) => u.id !== id),
    })),

  updateUnit: (id, partial) =>
    set((state) => ({
      units: state.units.map((u) => (u.id === id ? { ...u, ...partial } : u)),
    })),

  clearAll: () =>
    set({ units: [], pursuitActive: false, lastKnownPlayerPos: null }),

  setLastKnownPos: (pos) => set({ lastKnownPlayerPos: pos }),

  setPursuitActive: (bool) => set({ pursuitActive: bool }),
}));
