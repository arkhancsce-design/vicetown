import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { VehicleState } from "../types/game";

interface VehicleStore {
  vehicles: VehicleState[];
  driverVehicleId: string | null;

  // Actions
  initVehicles: (vehicles: VehicleState[]) => void;
  updateVehicle: (id: string, partial: Partial<VehicleState>) => void;
  enterVehicle: (vehicleId: string) => void;
  exitVehicle: () => void;
  damageVehicle: (vehicleId: string, amount: number) => void;

  // Computed
  getVehicleById: (id: string) => VehicleState | undefined;
  getDriverVehicle: () => VehicleState | null;
}

export const useVehicleStore = create<VehicleStore>()(
  persist(
    (set, get) => ({
      vehicles: [],
      driverVehicleId: null,

      initVehicles: (vehicles) => set({ vehicles }),

      updateVehicle: (id, partial) =>
        set((state) => ({
          vehicles: state.vehicles.map((v) =>
            v.id === id ? { ...v, ...partial } : v,
          ),
        })),

      enterVehicle: (vehicleId) =>
        set((state) => ({
          driverVehicleId: vehicleId,
          vehicles: state.vehicles.map((v) =>
            v.id === vehicleId
              ? { ...v, driverId: "player", isAbandoned: false }
              : v,
          ),
        })),

      exitVehicle: () =>
        set((state) => {
          const driverId = state.driverVehicleId;
          return {
            driverVehicleId: null,
            vehicles: state.vehicles.map((v) =>
              v.id === driverId
                ? { ...v, driverId: undefined, isAbandoned: true }
                : v,
            ),
          };
        }),

      damageVehicle: (vehicleId, amount) =>
        set((state) => ({
          vehicles: state.vehicles.map((v) =>
            v.id === vehicleId
              ? { ...v, health: Math.max(0, v.health - amount) }
              : v,
          ),
        })),

      getVehicleById: (id) => get().vehicles.find((v) => v.id === id),

      getDriverVehicle: () => {
        const { vehicles, driverVehicleId } = get();
        if (!driverVehicleId) return null;
        return vehicles.find((v) => v.id === driverVehicleId) ?? null;
      },
    }),
    {
      name: "metropolis-vehicle-state",
      partialize: (state) => ({
        vehicles: state.vehicles,
        driverVehicleId: state.driverVehicleId,
      }),
    },
  ),
);
