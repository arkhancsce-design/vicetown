import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  GARAGE_CAPACITY,
  GARAGE_POSITION,
  VEHICLE_CLASSES,
} from "../../constants/worldConfig";
import { useVehicleStore } from "../../store/vehicleStore";
import type {
  GarageVehicle,
  Vec3,
  VehicleClass,
  VehicleState,
} from "../../types/game";

const DOOR_POSITION: Vec3 = {
  x: GARAGE_POSITION.x + 5,
  y: 0,
  z: GARAGE_POSITION.z + 11,
};

const ENTER_DISTANCE = 4.5;

function dist2D(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dz * dz);
}

function buildSummonVehicle(vehicleClass: VehicleClass): VehicleState {
  const classDef = VEHICLE_CLASSES[vehicleClass];
  return {
    id: `garage-spawn-${vehicleClass}-${Date.now()}`,
    class: vehicleClass,
    position: {
      x: DOOR_POSITION.x + (Math.random() - 0.5) * 4,
      y: 0.3,
      z: DOOR_POSITION.z + 5,
    },
    rotation: 0,
    health: 100,
    color: classDef.colors[0],
    isAbandoned: false,
  };
}

interface GarageSystemProps {
  playerPosition: Vec3;
  onOpenGarage: () => void;
  onSummonRef?: React.MutableRefObject<((v: GarageVehicle) => void) | null>;
}

export default function GarageSystem({
  playerPosition,
  onOpenGarage,
  onSummonRef,
}: GarageSystemProps) {
  const [nearDoor, setNearDoor] = useState(false);
  const nearRef = useRef(false);
  const eHandlerRef = useRef<((e: KeyboardEvent) => void) | null>(null);

  // Summon callback — add new vehicle to vehicleStore
  const handleSummon = useCallback((garageVehicle: GarageVehicle) => {
    const newVehicle = buildSummonVehicle(garageVehicle.vehicleClass);
    // Directly set via zustand setter
    useVehicleStore.setState((state) => ({
      vehicles: [...state.vehicles, newVehicle],
    }));
  }, []);

  // Expose summon handler to parent via ref
  useEffect(() => {
    if (onSummonRef) {
      onSummonRef.current = handleSummon;
    }
  }, [onSummonRef, handleSummon]);

  // Update proximity every frame using ref to avoid re-render overhead
  useFrame(() => {
    const close = dist2D(playerPosition, DOOR_POSITION) <= ENTER_DISTANCE;
    if (close !== nearRef.current) {
      nearRef.current = close;
      setNearDoor(close);
    }
  });

  // E key listener — attach/detach based on nearDoor
  useEffect(() => {
    if (eHandlerRef.current) {
      document.removeEventListener("keydown", eHandlerRef.current);
      eHandlerRef.current = null;
    }
    if (!nearDoor) return;

    const handler = (e: KeyboardEvent) => {
      if (e.code === "KeyE") {
        e.stopPropagation();
        onOpenGarage();
      }
    };
    eHandlerRef.current = handler;
    document.addEventListener("keydown", handler);
    return () => {
      if (eHandlerRef.current) {
        document.removeEventListener("keydown", eHandlerRef.current);
        eHandlerRef.current = null;
      }
    };
  }, [nearDoor, onOpenGarage]);

  const gx = GARAGE_POSITION.x;
  const gz = GARAGE_POSITION.z;

  return (
    <group>
      {/* ── Main garage building (14 × 8 × 22 units) ─── */}
      <mesh position={[gx + 5, 4, gz + 5]} castShadow receiveShadow>
        <boxGeometry args={[14, 8, 22]} />
        <meshStandardMaterial
          color="#5a5a5a"
          roughness={0.85}
          metalness={0.3}
        />
      </mesh>

      {/* ── Roof accent stripe ─── */}
      <mesh position={[gx + 5, 8.05, gz + 5]}>
        <boxGeometry args={[14.2, 0.12, 22.2]} />
        <meshStandardMaterial
          color="#ff6600"
          emissive="#ff4400"
          emissiveIntensity={0.6}
        />
      </mesh>

      {/* ── Front fascia plate ─── */}
      <mesh position={[gx + 5, 4, gz + 16.1]} castShadow>
        <boxGeometry args={[14, 8, 0.2]} />
        <meshStandardMaterial color="#3a3a3a" roughness={0.7} />
      </mesh>

      {/* ── Orange door surround ─── */}
      <mesh position={[gx + 5, 2.5, gz + 16.2]} castShadow>
        <boxGeometry args={[7, 5.2, 0.15]} />
        <meshStandardMaterial color="#cc4400" roughness={0.6} metalness={0.2} />
      </mesh>

      {/* ── Garage door (emissive orange) ─── */}
      <mesh position={[gx + 5, 2.5, gz + 16.32]}>
        <boxGeometry args={[6.2, 4.8, 0.08]} />
        <meshStandardMaterial
          color="#ff6600"
          emissive="#ff4400"
          emissiveIntensity={0.85}
          roughness={0.4}
          metalness={0.6}
        />
      </mesh>

      {/* ── Door horizontal bars ─── */}
      {([-1.6, -0.8, 0, 0.8, 1.6] as const).map((yOff) => (
        <mesh key={yOff} position={[gx + 5, 2.5 + yOff, gz + 16.36]}>
          <boxGeometry args={[6.0, 0.08, 0.04]} />
          <meshStandardMaterial color="#222222" />
        </mesh>
      ))}

      {/* ── Garage sign ─── */}
      <mesh position={[gx + 5, 8.6, gz + 5]}>
        <boxGeometry args={[8, 1.4, 0.2]} />
        <meshStandardMaterial color="#111111" />
      </mesh>
      {/* Sign glow strip */}
      <mesh position={[gx + 5, 8.6, gz + 5.11]}>
        <boxGeometry args={[7.6, 0.9, 0.04]} />
        <meshStandardMaterial
          color="#ff6600"
          emissive="#ff4400"
          emissiveIntensity={1.2}
        />
      </mesh>

      {/* ── Point light at door ─── */}
      <pointLight
        position={[gx + 5, 5.5, gz + 17]}
        color="#ff6600"
        intensity={1.2}
        distance={18}
        decay={2}
      />

      {/* ── GARAGE label (Html billboard) ─── */}
      <Html position={[gx + 5, 9.8, gz + 5]} center distanceFactor={20}>
        <div
          style={{
            fontFamily: "'Courier New', Courier, monospace",
            fontSize: "14px",
            fontWeight: 700,
            letterSpacing: "0.35em",
            textTransform: "uppercase",
            color: "#ff6600",
            textShadow:
              "0 0 12px rgba(255,100,0,0.9), 0 0 24px rgba(255,100,0,0.5)",
            pointerEvents: "none",
            userSelect: "none",
            whiteSpace: "nowrap",
          }}
        >
          GARAGE
        </div>
      </Html>

      {/* ── "Enter Garage [E]" prompt ─── */}
      {nearDoor && (
        <Html
          position={[DOOR_POSITION.x, 4.5, DOOR_POSITION.z]}
          center
          distanceFactor={12}
        >
          <div
            data-ocid="garage.enter_prompt"
            style={{
              fontFamily: "'Courier New', Courier, monospace",
              fontSize: "12px",
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "#00ffff",
              background: "rgba(0,0,0,0.75)",
              border: "1px solid rgba(0,255,255,0.4)",
              borderRadius: "4px",
              padding: "5px 12px",
              textShadow: "0 0 10px rgba(0,255,255,0.8)",
              pointerEvents: "none",
              userSelect: "none",
              whiteSpace: "nowrap",
            }}
          >
            Enter Garage [E]
          </div>
        </Html>
      )}
    </group>
  );
}
