import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  INTERACTION_DISTANCE,
  VEHICLE_CLASSES,
} from "../../constants/worldConfig";
import type { Vec3, VehicleState } from "../../types/game";

interface VehicleMeshProps {
  vehicle: VehicleState;
  playerPosition: Vec3;
  onEnter: (vehicleId: string) => void;
}

function distXZ(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dz * dz);
}

function getDamageColor(baseColor: string, health: number): string {
  if (health > 75) return baseColor;
  if (health > 50) return "#888888";
  if (health > 25) return "#553333";
  return "#2a0000";
}

function getDamageEmissive(health: number): string {
  if (health > 75) return "#000000";
  if (health > 50) return "#110000";
  if (health > 25) return "#440000";
  return "#aa0000";
}

function getDamageIntensity(health: number): number {
  if (health > 75) return 0;
  if (health > 50) return 0.2;
  if (health > 25) return 0.6;
  return 1.2;
}

export default function VehicleMesh({
  vehicle,
  playerPosition,
  onEnter,
}: VehicleMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const classDef = VEHICLE_CLASSES[vehicle.class];
  const isMotorcycle = vehicle.class === "motorcycle";
  const isEmergency = vehicle.class === "emergency";

  // Pre-allocate to avoid per-frame GC (used in useFrame below)
  const _scratchVec = useMemo(() => new THREE.Vector3(), []);

  const distToPlayer = distXZ(vehicle.position, playerPosition);
  const nearPlayer = distToPlayer < INTERACTION_DISTANCE * 1.5;
  const canEnter = distToPlayer < INTERACTION_DISTANCE && !vehicle.driverId;

  // Sync mesh when driven (VehicleController writes to store each frame)
  useFrame(() => {
    if (!groupRef.current || !vehicle.driverId) return;
    groupRef.current.position.set(
      vehicle.position.x,
      vehicle.position.y,
      vehicle.position.z,
    );
    groupRef.current.rotation.y = vehicle.rotation;
    void _scratchVec; // keep ref alive
  });

  // E-key to enter — only active when player is close and vehicle is empty
  useEffect(() => {
    if (!canEnter) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === "KeyE") onEnter(vehicle.id);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [canEnter, vehicle.id, onEnter]);

  const bodyColor = getDamageColor(vehicle.color, vehicle.health);
  const emissiveColor =
    nearPlayer && !vehicle.driverId
      ? "#003300"
      : getDamageEmissive(vehicle.health);
  const emissiveIntensity =
    nearPlayer && !vehicle.driverId ? 0.5 : getDamageIntensity(vehicle.health);

  const { width: w, height: h, length: l } = classDef;
  const wheelW = isMotorcycle ? 0.15 : 0.3;
  const wheelH = isMotorcycle ? 0.4 : 0.35;
  const wheelD = isMotorcycle ? 0.15 : 0.3;

  const wheelPositions: [number, number][] = isMotorcycle
    ? [
        [0, l / 2 - 0.15],
        [0, -(l / 2 - 0.15)],
      ]
    : [
        [w / 2 - 0.1, l / 2 - 0.6],
        [-(w / 2 - 0.1), l / 2 - 0.6],
        [w / 2 - 0.1, -(l / 2 - 0.6)],
        [-(w / 2 - 0.1), -(l / 2 - 0.6)],
      ];

  return (
    <group
      ref={groupRef}
      position={[vehicle.position.x, vehicle.position.y, vehicle.position.z]}
      rotation={[0, vehicle.rotation, 0]}
    >
      {/* Vehicle body */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, l]} />
        <meshStandardMaterial
          color={bodyColor}
          emissive={emissiveColor}
          emissiveIntensity={emissiveIntensity}
          roughness={0.4}
          metalness={0.6}
        />
      </mesh>

      {/* Cabin / upper section (cars + SUV + emergency only) */}
      {!isMotorcycle && vehicle.class !== "truck" && (
        <mesh position={[0, h * 0.6, -l * 0.05]} castShadow>
          <boxGeometry args={[w * 0.82, h * 0.55, l * 0.5]} />
          <meshStandardMaterial
            color={bodyColor}
            emissive={emissiveColor}
            emissiveIntensity={emissiveIntensity * 0.7}
            roughness={0.3}
            metalness={0.5}
          />
        </mesh>
      )}

      {/* Windshield — transparent */}
      {!isMotorcycle && (
        <mesh position={[0, h * 0.55, l * 0.18]}>
          <boxGeometry args={[w * 0.75, h * 0.4, 0.06]} />
          <meshStandardMaterial
            color="#aaddff"
            transparent
            opacity={0.3}
            roughness={0.05}
            metalness={0.1}
          />
        </mesh>
      )}

      {/* Headlights (front) */}
      <mesh position={[w * 0.28, 0, l / 2 - 0.05]}>
        <boxGeometry args={[0.25, 0.15, 0.08]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#ffffff"
          emissiveIntensity={1.2}
        />
      </mesh>
      <mesh position={[-w * 0.28, 0, l / 2 - 0.05]}>
        <boxGeometry args={[0.25, 0.15, 0.08]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#ffffff"
          emissiveIntensity={1.2}
        />
      </mesh>

      {/* Tail lights (rear) */}
      <mesh position={[w * 0.28, 0, -(l / 2 - 0.05)]}>
        <boxGeometry args={[0.25, 0.12, 0.08]} />
        <meshStandardMaterial
          color="#ff2200"
          emissive="#ff2200"
          emissiveIntensity={0.8}
        />
      </mesh>
      <mesh position={[-w * 0.28, 0, -(l / 2 - 0.05)]}>
        <boxGeometry args={[0.25, 0.12, 0.08]} />
        <meshStandardMaterial
          color="#ff2200"
          emissive="#ff2200"
          emissiveIntensity={0.8}
        />
      </mesh>

      {/* Police light bar (emergency only) */}
      {isEmergency && (
        <>
          <mesh position={[-0.3, h * 0.82, 0]}>
            <boxGeometry args={[0.35, 0.18, l * 0.3]} />
            <meshStandardMaterial
              color="#ff0000"
              emissive="#ff0000"
              emissiveIntensity={1.5}
            />
          </mesh>
          <mesh position={[0.3, h * 0.82, 0]}>
            <boxGeometry args={[0.35, 0.18, l * 0.3]} />
            <meshStandardMaterial
              color="#0044ff"
              emissive="#0044ff"
              emissiveIntensity={1.5}
            />
          </mesh>
        </>
      )}

      {/* Wheels */}
      {wheelPositions.map(([wx, wz]) => (
        <mesh
          key={`wheel-${wx}-${wz}`}
          position={[wx, -(h / 2 - wheelH / 2), wz]}
        >
          <boxGeometry args={[wheelW, wheelH, wheelD]} />
          <meshStandardMaterial color="#111111" roughness={0.9} />
        </mesh>
      ))}

      {/* Enter prompt (proximity only) */}
      {canEnter && (
        <Html center distanceFactor={8} position={[0, h + 0.6, 0]}>
          <div
            style={{
              background: "rgba(0,0,0,0.75)",
              color: "#00ff88",
              padding: "3px 8px",
              borderRadius: "4px",
              fontSize: "12px",
              fontWeight: "bold",
              border: "1px solid #00ff88",
              whiteSpace: "nowrap",
              pointerEvents: "none",
            }}
          >
            [E] Enter {classDef.label}
          </div>
        </Html>
      )}

      {/* Damage health bar */}
      {vehicle.health < 100 && (
        <Html center distanceFactor={10} position={[0, h + 0.2, 0]}>
          <div
            style={{
              width: "60px",
              height: "6px",
              background: "#333",
              borderRadius: "3px",
              overflow: "hidden",
              border: "1px solid #555",
              pointerEvents: "none",
            }}
          >
            <div
              style={{
                width: `${vehicle.health}%`,
                height: "100%",
                background:
                  vehicle.health > 50
                    ? "#44ff44"
                    : vehicle.health > 25
                      ? "#ffaa00"
                      : "#ff2200",
                transition: "width 0.2s",
              }}
            />
          </div>
        </Html>
      )}
    </group>
  );
}
