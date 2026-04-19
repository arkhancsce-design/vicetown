import { useBox, usePlane } from "@react-three/cannon";
import type { Triplet } from "@react-three/cannon";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type * as THREE from "three";
import {
  BLOCK_SIZE,
  BUILDING_MAX_HEIGHT,
  BUILDING_MIN_HEIGHT,
  DISTRICT_CONFIGS,
  GRID_SIZE,
  INTERACTION_DISTANCE,
  INTERACTIVE_OBJECTS,
  ROAD_WIDTH,
  SAFEHOUSE_POSITIONS,
} from "../../constants/worldConfig";
import { useGameStore } from "../../store/gameStore";
import type { DistrictType, InteractableObject } from "../../types/game";

// ─── Seeded deterministic RNG ────────────────────────────────────────────────
function seededRandom(seed: number): number {
  const x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

// ─── District Assignment ──────────────────────────────────────────────────────
// Layout: top-left (low col, low row) = industrial, top-right = luxury,
//         bottom-left (low col, high row) = slums, bottom-right = residential
export function getDistrictForBlock(
  gridX: number,
  gridZ: number,
): DistrictType {
  const midX = GRID_SIZE / 2;
  const midZ = GRID_SIZE / 2;
  if (gridX < midX && gridZ < midZ) return "industrial";
  if (gridX >= midX && gridZ < midZ) return "luxury";
  if (gridX < midX && gridZ >= midZ) return "slums";
  return "residential";
}

// ─── District-specific palettes ──────────────────────────────────────────────
const DISTRICT_PALETTES: Record<
  DistrictType,
  {
    primary: string[];
    secondary: string[];
    emissive: string;
    metalness: number;
    roughness: number;
  }
> = {
  industrial: {
    primary: ["#4a4a4a", "#3d3d3d", "#565656", "#2e2e2e", "#606060"],
    secondary: ["#6b4226", "#7a4f32", "#5a3520"],
    emissive: "#ff6600",
    metalness: 0.55,
    roughness: 0.8,
  },
  luxury: {
    primary: ["#c8b89a", "#d4c4a8", "#baa882", "#e0ceb4", "#c0a870"],
    secondary: ["#e8d5b7", "#d4c090", "#f0e4c8"],
    emissive: "#ffd700",
    metalness: 0.75,
    roughness: 0.25,
  },
  residential: {
    primary: ["#8d7b6e", "#9a8878", "#7c6a5e", "#a59080", "#b09884"],
    secondary: ["#c4a882", "#d4b890", "#baa070"],
    emissive: "#4caf50",
    metalness: 0.1,
    roughness: 0.85,
  },
  slums: {
    primary: ["#3d3330", "#2e2520", "#4a3d38", "#382e28", "#241e1a"],
    secondary: ["#5a4a40", "#4e3e36", "#66524a"],
    emissive: "#e53935",
    metalness: 0.2,
    roughness: 0.95,
  },
};

const NEON_PALETTE = ["#00e5ff", "#ff2d78", "#b6ff0d", "#ffb300", "#ce93d8"];
const CAR_COLORS = [
  "#ef4444",
  "#3b82f6",
  "#f59e0b",
  "#10b981",
  "#a855f7",
  "#06b6d4",
];

function buildingAppearance(
  seed: number,
  isDay: boolean,
  district: DistrictType,
) {
  const palette = DISTRICT_PALETTES[district];
  const allColors = [...palette.primary, ...palette.secondary];
  const colorIdx = Math.floor(seededRandom(seed) * allColors.length);
  const color = allColors[colorIdx];

  const neonIdx = Math.floor(seededRandom(seed + 7) * NEON_PALETTE.length);
  const emissive =
    district === "luxury" || district === "industrial"
      ? palette.emissive
      : NEON_PALETTE[neonIdx];

  const hasNeon = seededRandom(seed + 9) > (district === "slums" ? 0.8 : 0.65);
  const emissiveIntensity = hasNeon
    ? isDay
      ? 0.02
      : seededRandom(seed + 13) * 0.35 + (district === "luxury" ? 0.2 : 0.1)
    : 0;

  return {
    color,
    emissive,
    emissiveIntensity,
    metalness: palette.metalness,
    roughness: palette.roughness,
  };
}

// ─── Interfaces ──────────────────────────────────────────────────────────────
interface BuildingData {
  key: string;
  position: Triplet;
  size: Triplet;
  color: string;
  emissive: string;
  emissiveIntensity: number;
  metalness: number;
  roughness: number;
}

interface RoadMarkingData {
  key: string;
  position: Triplet;
  size: Triplet;
  isHorizontal: boolean;
}

interface EnvironmentObjectData {
  key: string;
  type: "lamppost" | "bench" | "car" | "trash";
  position: Triplet;
  color?: string;
  rotation?: Triplet;
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function Ground({ isRaining }: { isRaining: boolean }) {
  const totalSize = GRID_SIZE * (BLOCK_SIZE + ROAD_WIDTH) + ROAD_WIDTH;
  const [ref] = usePlane<THREE.Mesh>(() => ({
    rotation: [-Math.PI / 2, 0, 0],
    position: [0, 0, 0],
    type: "Static",
    mass: 0,
  }));
  const groundColor = isRaining ? "#060810" : "#0a0a12";
  return (
    <mesh ref={ref} receiveShadow>
      <planeGeometry args={[totalSize + 40, totalSize + 40]} />
      <meshStandardMaterial
        color={groundColor}
        roughness={isRaining ? 0.5 : 0.95}
        metalness={isRaining ? 0.35 : 0.05}
      />
    </mesh>
  );
}

function Building({
  position,
  size,
  color,
  emissive,
  emissiveIntensity,
  metalness,
  roughness,
}: BuildingData) {
  const [ref] = useBox<THREE.Mesh>(() => ({
    args: size,
    position,
    type: "Static",
    mass: 0,
  }));
  return (
    <mesh ref={ref} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
        roughness={roughness}
        metalness={metalness}
      />
    </mesh>
  );
}

// Industrial crane-like structure: stacked pillars + arm
function CraneStructure({ position }: { position: Triplet }) {
  const [x, , z] = position;
  return (
    <group>
      {/* Main pillar */}
      <mesh position={[x, 8, z]} castShadow>
        <boxGeometry args={[0.5, 16, 0.5]} />
        <meshStandardMaterial color="#2a2a2a" roughness={0.7} metalness={0.8} />
      </mesh>
      {/* Horizontal arm */}
      <mesh position={[x + 3, 15, z]} castShadow>
        <boxGeometry args={[6, 0.4, 0.4]} />
        <meshStandardMaterial color="#2a2a2a" roughness={0.7} metalness={0.8} />
      </mesh>
      {/* Vertical drop cable */}
      <mesh position={[x + 6, 11, z]} castShadow>
        <boxGeometry args={[0.1, 8, 0.1]} />
        <meshStandardMaterial
          color="#ff6600"
          emissive="#ff6600"
          emissiveIntensity={0.3}
        />
      </mesh>
      {/* Counterweight */}
      <mesh position={[x - 2, 15.5, z]} castShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#555" roughness={0.9} metalness={0.6} />
      </mesh>
    </group>
  );
}

// Luxury building top accents
function LuxuryAccent({
  position,
  height,
}: { position: Triplet; height: number }) {
  const [x, , z] = position;
  const top = height + 0.5;
  return (
    <group>
      {/* Gold spire */}
      <mesh position={[x, top + 1.5, z]} castShadow>
        <boxGeometry args={[0.3, 3, 0.3]} />
        <meshStandardMaterial
          color="#d4af37"
          emissive="#ffd700"
          emissiveIntensity={0.4}
          roughness={0.1}
          metalness={0.95}
        />
      </mesh>
      {/* Ledge ring */}
      <mesh position={[x, top + 0.1, z]} castShadow>
        <boxGeometry args={[4, 0.2, 4]} />
        <meshStandardMaterial
          color="#e8d5b7"
          roughness={0.2}
          metalness={0.85}
        />
      </mesh>
    </group>
  );
}

// Residential awning overhang
function Awning({ position }: { position: Triplet }) {
  const [x, y, z] = position;
  return (
    <mesh position={[x, y + 2.4, z + 1.1]} castShadow>
      <boxGeometry args={[3.5, 0.1, 0.9]} />
      <meshStandardMaterial color="#7f1d1d" roughness={0.9} />
    </mesh>
  );
}

// Safehouse — distinct building with glowing E-key prompt
function SafehouseMarker({
  position,
}: { position: { x: number; y: number; z: number } }) {
  const pos: Triplet = [position.x, 3, position.z];
  return (
    <group>
      {/* Main structure */}
      <mesh position={pos} castShadow receiveShadow>
        <boxGeometry args={[5, 6, 5]} />
        <meshStandardMaterial
          color="#1a2a1a"
          roughness={0.6}
          metalness={0.3}
          emissive="#00ff44"
          emissiveIntensity={0.08}
        />
      </mesh>
      {/* Door frame left */}
      <mesh position={[position.x - 0.75, 1.5, position.z + 2.52]} castShadow>
        <boxGeometry args={[0.2, 3, 0.1]} />
        <meshStandardMaterial
          color="#00ff44"
          emissive="#00ff44"
          emissiveIntensity={1.2}
          roughness={0.3}
        />
      </mesh>
      {/* Door frame right */}
      <mesh position={[position.x + 0.75, 1.5, position.z + 2.52]} castShadow>
        <boxGeometry args={[0.2, 3, 0.1]} />
        <meshStandardMaterial
          color="#00ff44"
          emissive="#00ff44"
          emissiveIntensity={1.2}
          roughness={0.3}
        />
      </mesh>
      {/* Door frame top */}
      <mesh position={[position.x, 3.1, position.z + 2.52]} castShadow>
        <boxGeometry args={[1.7, 0.2, 0.1]} />
        <meshStandardMaterial
          color="#00ff44"
          emissive="#00ff44"
          emissiveIntensity={1.2}
          roughness={0.3}
        />
      </mesh>
      {/* Green glow E-prompt marker */}
      <mesh position={[position.x, 0.4, position.z + 3.0]}>
        <boxGeometry args={[0.5, 0.5, 0.05]} />
        <meshStandardMaterial
          color="#00ff44"
          emissive="#00ff44"
          emissiveIntensity={2.0}
        />
      </mesh>
      {/* Safehouse label sign */}
      <mesh position={[position.x, 5.5, position.z + 2.6]}>
        <boxGeometry args={[2.5, 0.6, 0.08]} />
        <meshStandardMaterial
          color="#001a00"
          emissive="#00ff44"
          emissiveIntensity={0.7}
        />
      </mesh>
      <pointLight
        position={[position.x, 2, position.z + 3]}
        color="#00ff44"
        intensity={4}
        distance={8}
        decay={2}
      />
    </group>
  );
}

function RoadSurface({
  position,
  size,
}: { position: Triplet; size: [number, number] }) {
  return (
    <mesh position={position} receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={size} />
      <meshStandardMaterial color="#111827" roughness={0.9} metalness={0.05} />
    </mesh>
  );
}

function Sidewalk({
  position,
  size,
}: { position: Triplet; size: [number, number] }) {
  return (
    <mesh position={position} receiveShadow>
      <boxGeometry args={[size[0], 0.12, size[1]]} />
      <meshStandardMaterial color="#374151" roughness={0.85} metalness={0.1} />
    </mesh>
  );
}

function RoadMarking({ position, size, isHorizontal }: RoadMarkingData) {
  return (
    <mesh
      position={[position[0], 0.01, position[2]]}
      receiveShadow
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <planeGeometry
        args={isHorizontal ? [size[0], size[2]] : [size[2], size[0]]}
      />
      <meshStandardMaterial
        color="#e5e7eb"
        roughness={1}
        metalness={0}
        opacity={0.5}
        transparent
      />
    </mesh>
  );
}

function Lamppost({ position, isDay }: { position: Triplet; isDay: boolean }) {
  const polePos: Triplet = [position[0], position[1] + 2, position[2]];
  const capPos: Triplet = [position[0], position[1] + 4.2, position[2]];
  const armPos: Triplet = [position[0] + 0.3, position[1] + 4.0, position[2]];
  return (
    <group>
      <mesh position={polePos} castShadow>
        <boxGeometry args={[0.1, 4, 0.1]} />
        <meshStandardMaterial color="#4b5563" roughness={0.6} metalness={0.8} />
      </mesh>
      <mesh position={armPos}>
        <boxGeometry args={[0.6, 0.08, 0.08]} />
        <meshStandardMaterial color="#4b5563" roughness={0.6} metalness={0.8} />
      </mesh>
      <mesh position={capPos}>
        <boxGeometry args={[0.22, 0.15, 0.22]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#fbbf24"
          emissiveIntensity={isDay ? 0.1 : 2.0}
          roughness={0.3}
        />
      </mesh>
      {!isDay && (
        <pointLight
          position={[capPos[0], capPos[1] - 0.3, capPos[2]]}
          color="#fbbf24"
          intensity={6}
          distance={10}
          decay={2}
        />
      )}
    </group>
  );
}

function ParkBench({
  position,
  rotation,
}: { position: Triplet; rotation?: Triplet }) {
  const rot = rotation ?? [0, 0, 0];
  return (
    <group position={position} rotation={rot}>
      <mesh position={[0, 0.28, 0]} castShadow>
        <boxGeometry args={[1.2, 0.08, 0.4]} />
        <meshStandardMaterial
          color="#92400e"
          roughness={0.9}
          metalness={0.05}
        />
      </mesh>
      <mesh position={[0, 0.55, -0.16]} castShadow>
        <boxGeometry args={[1.2, 0.3, 0.06]} />
        <meshStandardMaterial
          color="#92400e"
          roughness={0.9}
          metalness={0.05}
        />
      </mesh>
      <mesh position={[-0.45, 0.12, 0]} castShadow>
        <boxGeometry args={[0.08, 0.24, 0.38]} />
        <meshStandardMaterial color="#6b7280" roughness={0.7} metalness={0.4} />
      </mesh>
      <mesh position={[0.45, 0.12, 0]} castShadow>
        <boxGeometry args={[0.08, 0.24, 0.38]} />
        <meshStandardMaterial color="#6b7280" roughness={0.7} metalness={0.4} />
      </mesh>
    </group>
  );
}

function ParkedCar({
  position,
  color,
  rotation,
}: { position: Triplet; color: string; rotation?: Triplet }) {
  const rot = rotation ?? [0, 0, 0];
  return (
    <group position={position} rotation={rot}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[2.5, 0.6, 1.2]} />
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.6} />
      </mesh>
      <mesh position={[0, 0.75, 0.05]} castShadow>
        <boxGeometry args={[1.5, 0.4, 1.0]} />
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.5} />
      </mesh>
      <mesh position={[0.76, 0.75, 0.05]}>
        <boxGeometry args={[0.04, 0.34, 0.9]} />
        <meshStandardMaterial
          color="#0f172a"
          roughness={0.1}
          opacity={0.7}
          transparent
        />
      </mesh>
      <mesh position={[1.26, 0.26, 0.38]}>
        <boxGeometry args={[0.08, 0.12, 0.2]} />
        <meshStandardMaterial
          color="#fef9c3"
          emissive="#fef9c3"
          emissiveIntensity={0.5}
        />
      </mesh>
      <mesh position={[1.26, 0.26, -0.38]}>
        <boxGeometry args={[0.08, 0.12, 0.2]} />
        <meshStandardMaterial
          color="#fef9c3"
          emissive="#fef9c3"
          emissiveIntensity={0.5}
        />
      </mesh>
    </group>
  );
}

function TrashCan({ position }: { position: Triplet }) {
  return (
    <mesh position={[position[0], position[1] + 0.25, position[2]]} castShadow>
      <boxGeometry args={[0.3, 0.5, 0.3]} />
      <meshStandardMaterial color="#1f2937" roughness={0.8} metalness={0.5} />
    </mesh>
  );
}

// ─── Rain Component ───────────────────────────────────────────────────────────
function Rain() {
  const COUNT = 300;
  const RADIUS = 60;
  const RAIN_TOP = 20;
  const RAIN_BOTTOM = -2;
  const FALL_SPEED = 0.4;

  // Pre-allocate particle refs and initial positions
  const groupRef = useRef<THREE.Group>(null);

  const initialPositions = useMemo<Triplet[]>(() => {
    const positions: Triplet[] = [];
    for (let i = 0; i < COUNT; i++) {
      const angle = seededRandom(i * 3) * Math.PI * 2;
      const r = seededRandom(i * 3 + 1) * RADIUS;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const y =
        seededRandom(i * 3 + 2) * (RAIN_TOP - RAIN_BOTTOM) + RAIN_BOTTOM;
      positions.push([x, y, z]);
    }
    return positions;
  }, []);

  // Per-particle y offsets stored in a typed array for performance
  const yOffsets = useMemo(() => {
    const arr = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) arr[i] = initialPositions[i][1];
    return arr;
  }, [initialPositions]);

  useFrame(() => {
    if (!groupRef.current) return;
    const children = groupRef.current.children;
    for (let i = 0; i < COUNT; i++) {
      const mesh = children[i] as THREE.Mesh;
      if (!mesh) continue;
      yOffsets[i] -= FALL_SPEED;
      if (yOffsets[i] < RAIN_BOTTOM) yOffsets[i] = RAIN_TOP;
      mesh.position.y = yOffsets[i];
    }
  });

  return (
    <group ref={groupRef}>
      {initialPositions.map(([x, y, z], i) => (
        <mesh
          key={`rain-${x.toFixed(2)}-${z.toFixed(2)}-${i}`}
          position={[x, y, z]}
        >
          <boxGeometry args={[0.02, 0.5, 0.02]} />
          <meshStandardMaterial
            color="#8ab0d0"
            opacity={0.55}
            transparent
            roughness={0.1}
            metalness={0.8}
          />
        </mesh>
      ))}
    </group>
  );
}

// ─── Interactive Object Wrapper ───────────────────────────────────────────────
interface InteractableProps {
  obj: InteractableObject;
  playerPos: { x: number; y: number; z: number };
  isDay: boolean;
  onNearChange?: (id: string, isNear: boolean) => void;
}

function InteractableObjectMesh({
  obj,
  playerPos,
  isDay,
  onNearChange,
}: InteractableProps) {
  const isNearRef = useRef(false);
  const dx = playerPos.x - obj.position.x;
  const dz = playerPos.z - obj.position.z;
  const dist = Math.sqrt(dx * dx + dz * dz);
  const isNear = dist < INTERACTION_DISTANCE;

  if (isNear !== isNearRef.current) {
    isNearRef.current = isNear;
    onNearChange?.(obj.id, isNear);
  }

  const pos: Triplet = [obj.position.x, obj.position.y, obj.position.z];
  const glowScale = isNear ? 1.08 : 1.0;

  const renderObject = () => {
    switch (obj.type) {
      case "terminal": {
        return (
          <group position={pos} scale={[glowScale, glowScale, glowScale]}>
            <mesh position={[0, 0.7, 0]} castShadow>
              <boxGeometry args={[0.5, 1.4, 0.3]} />
              <meshStandardMaterial
                color="#1e293b"
                roughness={0.6}
                metalness={0.5}
                emissive={isNear ? "#00e5ff" : "#001a26"}
                emissiveIntensity={isNear ? 0.4 : isDay ? 0.05 : 0.15}
              />
            </mesh>
            <mesh position={[0.18, 0.85, 0]} castShadow>
              <boxGeometry args={[0.05, 0.6, 0.25]} />
              <meshStandardMaterial
                color="#0e7490"
                emissive="#00e5ff"
                emissiveIntensity={isNear ? 1.2 : isDay ? 0.3 : 0.6}
              />
            </mesh>
          </group>
        );
      }
      case "door": {
        return (
          <group position={pos} scale={[glowScale, glowScale, glowScale]}>
            <mesh position={[0, 1.1, 0]} castShadow>
              <boxGeometry args={[0.15, 2.2, 1.0]} />
              <meshStandardMaterial
                color="#374151"
                roughness={0.4}
                metalness={0.7}
                emissive={isNear ? "#00e5ff" : "#000000"}
                emissiveIntensity={isNear ? 0.25 : 0}
              />
            </mesh>
            <mesh position={[0.1, 1.0, 0.35]}>
              <boxGeometry args={[0.08, 0.06, 0.2]} />
              <meshStandardMaterial
                color="#d4af37"
                roughness={0.2}
                metalness={0.9}
              />
            </mesh>
          </group>
        );
      }
      case "vendor": {
        return (
          <group position={pos} scale={[glowScale, glowScale, glowScale]}>
            <mesh position={[0, 0.75, 0]} castShadow>
              <boxGeometry args={[1.8, 1.5, 1.0]} />
              <meshStandardMaterial
                color="#292524"
                roughness={0.8}
                metalness={0.2}
                emissive={isNear ? "#b6ff0d" : "#0a0a00"}
                emissiveIntensity={isNear ? 0.25 : 0.05}
              />
            </mesh>
            <mesh position={[0.6, 1.55, 0]}>
              <boxGeometry args={[0.6, 0.08, 1.1]} />
              <meshStandardMaterial color="#7f1d1d" roughness={0.9} />
            </mesh>
            <mesh position={[0.92, 1.2, 0]}>
              <boxGeometry args={[0.05, 0.35, 0.8]} />
              <meshStandardMaterial
                color="#f59e0b"
                emissive="#f59e0b"
                emissiveIntensity={isDay ? 0.2 : 0.6}
              />
            </mesh>
          </group>
        );
      }
      case "safe": {
        return (
          <group position={pos} scale={[glowScale, glowScale, glowScale]}>
            <mesh position={[0, 0.35, 0]} castShadow>
              <boxGeometry args={[0.7, 0.7, 0.6]} />
              <meshStandardMaterial
                color="#1c1c1c"
                roughness={0.3}
                metalness={0.9}
                emissive={isNear ? "#00e5ff" : "#000000"}
                emissiveIntensity={isNear ? 0.3 : 0}
              />
            </mesh>
            <mesh position={[0.32, 0.38, 0]}>
              <boxGeometry args={[0.06, 0.22, 0.22]} />
              <meshStandardMaterial
                color="#9ca3af"
                roughness={0.2}
                metalness={0.95}
              />
            </mesh>
          </group>
        );
      }
      case "vehicle": {
        const carColor = isNear ? "#3b82f6" : "#1d4ed8";
        return (
          <group position={pos} scale={[glowScale, glowScale, glowScale]}>
            <ParkedCar position={[0, 0, 0]} color={carColor} />
          </group>
        );
      }
      case "pickup": {
        return (
          <group position={pos} scale={[glowScale, glowScale, glowScale]}>
            <mesh position={[0, 0.35, 0]} castShadow>
              <boxGeometry args={[0.7, 0.7, 0.7]} />
              <meshStandardMaterial
                color="#78350f"
                roughness={0.9}
                metalness={0.1}
                emissive={isNear ? "#f59e0b" : "#1a0a00"}
                emissiveIntensity={isNear ? 0.4 : 0.05}
              />
            </mesh>
            <mesh position={[0, 0.35, 0.36]}>
              <boxGeometry args={[0.72, 0.06, 0.04]} />
              <meshStandardMaterial
                color="#d4af37"
                roughness={0.3}
                metalness={0.9}
              />
            </mesh>
            <mesh position={[0, 0.35, -0.36]}>
              <boxGeometry args={[0.72, 0.06, 0.04]} />
              <meshStandardMaterial
                color="#d4af37"
                roughness={0.3}
                metalness={0.9}
              />
            </mesh>
          </group>
        );
      }
      default:
        return null;
    }
  };

  return <>{renderObject()}</>;
}

// ─── World Props ──────────────────────────────────────────────────────────────
interface WorldProps {
  isDay: boolean;
  onInteractableNear?: (id: string | null, label: string | null) => void;
}

// ─── Main World Component ─────────────────────────────────────────────────────
export function World({ isDay, onInteractableNear }: WorldProps) {
  const playerPosition = useGameStore((s) => s.playerPosition);
  const weather = useGameStore((s) => s.weather);
  const isRaining = weather === "rain";
  const stride = BLOCK_SIZE + ROAD_WIDTH;
  const halfCity = (stride * (GRID_SIZE - 1)) / 2;

  // ── Buildings ──────────────────────────────────────────────────────────────
  const buildings = useMemo<BuildingData[]>(() => {
    const result: BuildingData[] = [];
    for (let col = 0; col < GRID_SIZE; col++) {
      for (let row = 0; row < GRID_SIZE; row++) {
        const seed = col * 100 + row;
        const bx = col * stride - halfCity;
        const bz = row * stride - halfCity;
        const district = getDistrictForBlock(col, row);
        const config = DISTRICT_CONFIGS[district];

        const numBuildings =
          district === "luxury"
            ? Math.floor(seededRandom(seed + 50) * 2) + 2 // fewer, bigger
            : district === "slums"
              ? Math.floor(seededRandom(seed + 50) * 4) + 3 // many, squat
              : Math.floor(seededRandom(seed + 50) * 3) + 2; // default

        for (let b = 0; b < numBuildings; b++) {
          const bSeed = seed * 10 + b;
          const offX = (seededRandom(bSeed) - 0.5) * (BLOCK_SIZE - 6);
          const offZ = (seededRandom(bSeed + 1) - 0.5) * (BLOCK_SIZE - 6);

          // Height range by district
          let heightMin = BUILDING_MIN_HEIGHT;
          let heightMax = BUILDING_MAX_HEIGHT;
          if (district === "luxury") {
            heightMin = BUILDING_MAX_HEIGHT * 0.7;
            heightMax = BUILDING_MAX_HEIGHT * 1.6;
          } else if (district === "slums") {
            heightMin = BUILDING_MIN_HEIGHT;
            heightMax = BUILDING_MAX_HEIGHT * 0.45;
          } else if (district === "industrial") {
            heightMin = BUILDING_MIN_HEIGHT;
            heightMax = BUILDING_MAX_HEIGHT * 0.8;
          }

          const height =
            heightMin + seededRandom(bSeed + 2) * (heightMax - heightMin);

          // Width/depth by district
          const widthBase = district === "luxury" ? 5 : 3;
          const depthBase = district === "luxury" ? 5 : 3;
          const widthRange = district === "luxury" ? 5 : 6;
          const width = widthBase + seededRandom(bSeed + 3) * widthRange;
          const depth = depthBase + seededRandom(bSeed + 4) * widthRange;

          const { color, emissive, emissiveIntensity, metalness, roughness } =
            buildingAppearance(bSeed + 5, isDay, district);

          // Use district accent color for emissive on luxury buildings
          const finalEmissive =
            district === "luxury" ? config.accentColor : emissive;

          result.push({
            key: `bld-${col}-${row}-${b}`,
            position: [bx + offX, height / 2, bz + offZ] as Triplet,
            size: [width, height, depth] as Triplet,
            color,
            emissive: finalEmissive,
            emissiveIntensity,
            metalness,
            roughness,
          });
        }
      }
    }
    return result;
  }, [isDay, halfCity, stride]);

  // ── District extras (cranes, luxury spires, awnings) ───────────────────────
  const districtExtras = useMemo(() => {
    const cranes: Triplet[] = [];
    const luxury: Array<{ pos: Triplet; height: number }> = [];
    const awnings: Triplet[] = [];

    for (let col = 0; col < GRID_SIZE; col++) {
      for (let row = 0; row < GRID_SIZE; row++) {
        const district = getDistrictForBlock(col, row);
        const bx = col * stride - halfCity;
        const bz = row * stride - halfCity;
        const seed = col * 100 + row + 9000;

        if (district === "industrial" && seededRandom(seed) > 0.5) {
          cranes.push([bx, 0, bz] as Triplet);
        }
        if (district === "luxury" && seededRandom(seed + 1) > 0.4) {
          const h = BUILDING_MAX_HEIGHT * 1.2 + seededRandom(seed + 2) * 6;
          luxury.push({ pos: [bx + 2, 0, bz] as Triplet, height: h });
        }
        if (district === "residential" && seededRandom(seed + 3) > 0.5) {
          awnings.push([bx, 0, bz] as Triplet);
        }
      }
    }
    return { cranes, luxury, awnings };
  }, [stride, halfCity]);

  // ── Road surfaces ──────────────────────────────────────────────────────────
  const roads = useMemo(() => {
    const result: Array<{
      key: string;
      position: Triplet;
      size: [number, number];
      isH: boolean;
    }> = [];
    const citySpan = stride * GRID_SIZE;
    for (let row = 0; row <= GRID_SIZE; row++) {
      const zCenter = row * stride - halfCity - stride / 2;
      if (row > 0 && row < GRID_SIZE) {
        const roadZ = zCenter + BLOCK_SIZE / 2 + ROAD_WIDTH / 2;
        result.push({
          key: `road-h-${row}`,
          position: [0, 0.002, roadZ] as Triplet,
          size: [citySpan + ROAD_WIDTH, ROAD_WIDTH],
          isH: true,
        });
      }
    }
    for (let col = 0; col <= GRID_SIZE; col++) {
      const xCenter = col * stride - halfCity - stride / 2;
      if (col > 0 && col < GRID_SIZE) {
        const roadX = xCenter + BLOCK_SIZE / 2 + ROAD_WIDTH / 2;
        result.push({
          key: `road-v-${col}`,
          position: [roadX, 0.002, 0] as Triplet,
          size: [ROAD_WIDTH, citySpan + ROAD_WIDTH],
          isH: false,
        });
      }
    }
    return result;
  }, [stride, halfCity]);

  // ── Sidewalks ──────────────────────────────────────────────────────────────
  const sidewalks = useMemo(() => {
    const result: Array<{
      key: string;
      position: Triplet;
      size: [number, number];
    }> = [];
    const swWidth = 1.0;
    for (let col = 0; col < GRID_SIZE; col++) {
      for (let row = 0; row < GRID_SIZE - 1; row++) {
        const bx = col * stride - halfCity;
        const roadZ = row * stride - halfCity + BLOCK_SIZE / 2 + ROAD_WIDTH / 2;
        result.push({
          key: `sw-n-${col}-${row}`,
          position: [bx, 0.06, roadZ - ROAD_WIDTH / 2 - swWidth / 2] as Triplet,
          size: [BLOCK_SIZE, swWidth],
        });
        result.push({
          key: `sw-s-${col}-${row}`,
          position: [bx, 0.06, roadZ + ROAD_WIDTH / 2 + swWidth / 2] as Triplet,
          size: [BLOCK_SIZE, swWidth],
        });
      }
    }
    return result;
  }, [stride, halfCity]);

  // ── Road markings ──────────────────────────────────────────────────────────
  const roadMarkings = useMemo<RoadMarkingData[]>(() => {
    const result: RoadMarkingData[] = [];
    const dashLen = 1.5;
    const gapLen = 1.5;
    const totalLen = GRID_SIZE * stride;
    for (let col = 1; col < GRID_SIZE; col++) {
      const roadX = col * stride - halfCity - ROAD_WIDTH / 2;
      let z = -totalLen / 2;
      let i = 0;
      while (z < totalLen / 2) {
        result.push({
          key: `rm-v-${col}-${i++}`,
          position: [roadX, 0.005, z + dashLen / 2] as Triplet,
          size: [dashLen, 0, 0.12],
          isHorizontal: false,
        });
        z += dashLen + gapLen;
      }
    }
    for (let row = 1; row < GRID_SIZE; row++) {
      const roadZ = row * stride - halfCity - ROAD_WIDTH / 2;
      let x = -totalLen / 2;
      let i = 0;
      while (x < totalLen / 2) {
        result.push({
          key: `rm-h-${row}-${i++}`,
          position: [x + dashLen / 2, 0.005, roadZ] as Triplet,
          size: [dashLen, 0, 0.12],
          isHorizontal: true,
        });
        x += dashLen + gapLen;
      }
    }
    return result;
  }, [stride, halfCity]);

  // ── Environment objects ─────────────────────────────────────────────────────
  const envObjects = useMemo<EnvironmentObjectData[]>(() => {
    const result: EnvironmentObjectData[] = [];
    for (let col = 0; col < GRID_SIZE - 1; col++) {
      for (let row = 0; row < GRID_SIZE - 1; row++) {
        const intX = col * stride - halfCity + BLOCK_SIZE / 2 + ROAD_WIDTH / 2;
        const intZ = row * stride - halfCity + BLOCK_SIZE / 2 + ROAD_WIDTH / 2;
        const offsets: [number, number][] = [
          [-ROAD_WIDTH / 2 - 0.5, -ROAD_WIDTH / 2 - 0.5],
          [ROAD_WIDTH / 2 + 0.5, -ROAD_WIDTH / 2 - 0.5],
          [-ROAD_WIDTH / 2 - 0.5, ROAD_WIDTH / 2 + 0.5],
          [ROAD_WIDTH / 2 + 0.5, ROAD_WIDTH / 2 + 0.5],
        ];
        offsets.forEach(([ox, oz], k) => {
          result.push({
            key: `lamp-${col}-${row}-${k}`,
            type: "lamppost",
            position: [intX + ox, 0, intZ + oz] as Triplet,
          });
        });
      }
    }
    for (let col = 0; col < GRID_SIZE; col++) {
      for (let row = 0; row < GRID_SIZE - 1; row++) {
        const bx = col * stride - halfCity;
        const roadZ = row * stride - halfCity + BLOCK_SIZE / 2 + ROAD_WIDTH / 2;
        const seed = col * 77 + row * 13;
        if (seededRandom(seed + 3) > 0.4) {
          const xOff = (seededRandom(seed + 4) - 0.5) * (BLOCK_SIZE - 4);
          result.push({
            key: `bench-${col}-${row}`,
            type: "bench",
            position: [bx + xOff, 0, roadZ - ROAD_WIDTH / 2 - 0.7] as Triplet,
          });
        }
      }
    }
    for (let col = 0; col < GRID_SIZE; col++) {
      for (let row = 0; row < GRID_SIZE - 1; row++) {
        const bx = col * stride - halfCity;
        const roadZ = row * stride - halfCity + BLOCK_SIZE / 2 + ROAD_WIDTH / 2;
        const seed = col * 53 + row * 31 + 200;
        if (seededRandom(seed) > 0.3) {
          const xOff = (seededRandom(seed + 1) - 0.5) * (BLOCK_SIZE - 6);
          const colorIdx = Math.floor(
            seededRandom(seed + 2) * CAR_COLORS.length,
          );
          result.push({
            key: `car-${col}-${row}`,
            type: "car",
            position: [bx + xOff, 0, roadZ + ROAD_WIDTH / 2 + 1.5] as Triplet,
            color: CAR_COLORS[colorIdx],
          });
        }
      }
    }
    for (let col = 0; col < GRID_SIZE; col++) {
      for (let row = 0; row < GRID_SIZE; row++) {
        const bx = col * stride - halfCity;
        const bz = row * stride - halfCity;
        const seed = col * 41 + row * 17 + 500;
        const count = Math.floor(seededRandom(seed) * 3) + 1;
        for (let t = 0; t < count; t++) {
          const tSeed = seed + t * 7;
          const xOff = (seededRandom(tSeed) - 0.5) * (BLOCK_SIZE - 3);
          const zOff = (seededRandom(tSeed + 1) - 0.5) * (BLOCK_SIZE - 3);
          result.push({
            key: `trash-${col}-${row}-${t}`,
            type: "trash",
            position: [bx + xOff, 0, bz + zOff] as Triplet,
          });
        }
      }
    }
    return result;
  }, [stride, halfCity]);

  // ── Nearby interactable tracker ─────────────────────────────────────────────
  function handleNearChange(id: string, isNear: boolean) {
    if (isNear) {
      const obj = INTERACTIVE_OBJECTS.find((o) => o.id === id);
      onInteractableNear?.(id, obj?.interactionLabel ?? null);
    } else {
      onInteractableNear?.(null, null);
    }
  }

  return (
    <>
      {/* Ground */}
      <Ground isRaining={isRaining} />

      {/* Road surfaces */}
      {roads.map((r) => (
        <RoadSurface key={r.key} position={r.position} size={r.size} />
      ))}

      {/* Sidewalks */}
      {sidewalks.map((s) => (
        <Sidewalk key={s.key} position={s.position} size={s.size} />
      ))}

      {/* Road markings */}
      {roadMarkings.map(({ key, ...mProps }) => (
        <RoadMarking key={key} {...mProps} />
      ))}

      {/* Buildings */}
      {buildings.map(({ key, ...bProps }) => (
        <Building key={key} {...bProps} />
      ))}

      {/* District extras — industrial cranes */}
      {districtExtras.cranes.map((pos) => (
        <CraneStructure key={`crane-${pos[0]}-${pos[2]}`} position={pos} />
      ))}

      {/* District extras — luxury spires */}
      {districtExtras.luxury.map(({ pos, height }) => (
        <LuxuryAccent
          key={`lux-${pos[0]}-${pos[2]}`}
          position={pos}
          height={height}
        />
      ))}

      {/* District extras — residential awnings */}
      {districtExtras.awnings.map((pos) => (
        <Awning key={`awning-${pos[0]}-${pos[2]}`} position={pos} />
      ))}

      {/* Safehouse markers */}
      {SAFEHOUSE_POSITIONS.map((sh) => (
        <SafehouseMarker
          key={`safehouse-${sh.position[0]}-${sh.position[2]}`}
          position={sh.position}
        />
      ))}

      {/* Environment objects */}
      {envObjects.map((obj) => {
        if (obj.type === "lamppost") {
          return (
            <Lamppost key={obj.key} position={obj.position} isDay={isDay} />
          );
        }
        if (obj.type === "bench") {
          return (
            <ParkBench
              key={obj.key}
              position={obj.position}
              rotation={obj.rotation}
            />
          );
        }
        if (obj.type === "car") {
          const rotY =
            seededRandom(obj.key.charCodeAt(0) * 3) > 0.5 ? Math.PI : 0;
          return (
            <ParkedCar
              key={obj.key}
              position={obj.position}
              color={obj.color ?? "#3b82f6"}
              rotation={[0, rotY, 0]}
            />
          );
        }
        if (obj.type === "trash") {
          return <TrashCan key={obj.key} position={obj.position} />;
        }
        return null;
      })}

      {/* Interactive objects */}
      {INTERACTIVE_OBJECTS.map((obj) => (
        <InteractableObjectMesh
          key={obj.id}
          obj={obj}
          playerPos={playerPosition}
          isDay={isDay}
          onNearChange={handleNearChange}
        />
      ))}

      {/* Rain particles — only when raining */}
      {isRaining && <Rain />}
    </>
  );
}
