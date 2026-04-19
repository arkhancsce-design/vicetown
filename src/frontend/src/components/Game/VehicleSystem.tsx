import { useEffect, useRef } from "react";
import {
  BLOCK_SIZE,
  GRID_SIZE,
  ROAD_WIDTH,
  VEHICLE_CLASSES,
  VEHICLE_SPAWN_COUNT,
} from "../../constants/worldConfig";
import { useVehicleStore } from "../../store/vehicleStore";
import type { Vec3, VehicleClass, VehicleState } from "../../types/game";
import VehicleMesh from "./VehicleMesh";

// Deterministic seeded RNG (mulberry32)
function seeded(seed: number) {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STRIDE = BLOCK_SIZE + ROAD_WIDTH; // 26
const HALF = (STRIDE * (GRID_SIZE - 1)) / 2;
const VEHICLE_CLASSES_LIST: VehicleClass[] = [
  "sports",
  "suv",
  "motorcycle",
  "truck",
];

function buildSpawnPositions(): Vec3[] {
  const positions: Vec3[] = [];
  for (let col = 0; col < GRID_SIZE; col++) {
    for (let row = 0; row < GRID_SIZE; row++) {
      const cx = col * STRIDE - HALF;
      const cz = row * STRIDE - HALF;
      // Spawn along road edges between blocks (offset half a road-width outward)
      positions.push({ x: cx + BLOCK_SIZE / 2 + 2, y: 0.3, z: cz });
      positions.push({ x: cx - BLOCK_SIZE / 2 - 2, y: 0.3, z: cz });
      positions.push({ x: cx, y: 0.3, z: cz + BLOCK_SIZE / 2 + 2 });
    }
  }
  return positions;
}

const SPAWN_POSITIONS = buildSpawnPositions();

interface VehicleSystemProps {
  playerPosition: Vec3;
  onEnterVehicle: (vehicleId: string) => void;
}

export default function VehicleSystem({
  playerPosition,
  onEnterVehicle,
}: VehicleSystemProps) {
  const { vehicles, initVehicles } = useVehicleStore();
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current || vehicles.length > 0) {
      initialized.current = true;
      return;
    }
    initialized.current = true;
    const rng = seeded(42);
    const spawned: VehicleState[] = [];

    for (let i = 0; i < VEHICLE_SPAWN_COUNT; i++) {
      const spawnIdx = i % SPAWN_POSITIONS.length;
      const pos = SPAWN_POSITIONS[spawnIdx];
      const classIdx = Math.floor(rng() * VEHICLE_CLASSES_LIST.length);
      const vehicleClass = VEHICLE_CLASSES_LIST[classIdx];
      const classDef = VEHICLE_CLASSES[vehicleClass];
      const colorIdx = Math.floor(rng() * classDef.colors.length);
      spawned.push({
        id: `vehicle-${i}`,
        class: vehicleClass,
        position: {
          x: pos.x + (rng() - 0.5) * 2,
          y: pos.y,
          z: pos.z + (rng() - 0.5) * 2,
        },
        rotation: rng() * Math.PI * 2,
        health: 100,
        color: classDef.colors[colorIdx],
        isAbandoned: false,
      });
    }

    initVehicles(spawned);
  }, [vehicles.length, initVehicles]);

  return (
    <>
      {vehicles.map((vehicle) => (
        <VehicleMesh
          key={vehicle.id}
          vehicle={vehicle}
          playerPosition={playerPosition}
          onEnter={onEnterVehicle}
        />
      ))}
    </>
  );
}
