/**
 * InteriorSystem — door markers in the world + full interior room rendering.
 *
 * Architecture decisions:
 * - Interiors are placed at y=+200 to keep them in the same scene without
 *   conflicting with the street-level world.
 * - The room is anchored to playerEntryPosition (X/Z) stored in gameStore,
 *   so it doesn't drift as the player moves inside.
 * - Player teleport to y+200 is handled by GameCanvas when enterInterior fires.
 * - Door proximity detection runs via useFrame, same pattern as World.tsx.
 */

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import {
  GARAGE_POSITION,
  INTERIOR_DOOR_POSITIONS,
} from "../../constants/worldConfig";
import { useGameStore } from "../../store/gameStore";
import type { InteriorType, Vec3 } from "../../types/game";

// ─── Constants ────────────────────────────────────────────────────────────────
const DOOR_INTERACT_DISTANCE = 2.0;
const INTERIOR_Y_OFFSET = 200;

// Door emissive colours by interior type
const DOOR_COLORS: Record<InteriorType, { color: string; emissive: string }> = {
  safehouse: { color: "#004d40", emissive: "#00e5ff" },
  shop: { color: "#3a2700", emissive: "#ffb300" },
  residence: { color: "#1a2a4a", emissive: "#4488ff" },
  garage: { color: "#2d1a00", emissive: "#ff6600" },
  office: { color: "#1a1a2a", emissive: "#b388ff" },
};

// ─── Props ────────────────────────────────────────────────────────────────────
interface InteriorSystemProps {
  playerPosition: Vec3;
  onInteractableChange: (id: string | null, label: string | null) => void;
  onOpenWardrobe: () => void;
}

// ─── Door Marker (street level) ───────────────────────────────────────────────
function DoorMarker({
  door,
  isNear,
}: {
  door: (typeof INTERIOR_DOOR_POSITIONS)[0];
  isNear: boolean;
}) {
  const { color, emissive } = DOOR_COLORS[door.interiorType];
  return (
    <group position={[door.position.x, 0, door.position.z]}>
      {/* Door frame box */}
      <mesh position={[0, 1.25, 0]} castShadow>
        <boxGeometry args={[1.5, 2.5, 0.2]} />
        <meshStandardMaterial
          color={color}
          emissive={emissive}
          emissiveIntensity={isNear ? 0.9 : 0.3}
          roughness={0.4}
          metalness={0.6}
        />
      </mesh>
      {/* Door knob */}
      <mesh position={[0.55, 1.0, 0.15]}>
        <boxGeometry args={[0.08, 0.08, 0.08]} />
        <meshStandardMaterial
          color="#d4af37"
          emissive="#ffd700"
          emissiveIntensity={isNear ? 0.8 : 0.2}
          roughness={0.1}
          metalness={0.95}
        />
      </mesh>
      {/* Proximity glow */}
      {isNear && (
        <pointLight color={emissive} intensity={3} distance={4} decay={2} />
      )}
    </group>
  );
}

// ─── Garage Building (large structure in Industrial district) ─────────────────
function GarageBuilding() {
  return (
    <group position={[GARAGE_POSITION.x, 0, GARAGE_POSITION.z]}>
      {/* Main structure */}
      <mesh position={[0, 3, 0]} castShadow receiveShadow>
        <boxGeometry args={[12, 6, 20]} />
        <meshStandardMaterial
          color="#1c1a16"
          emissive="#ff6600"
          emissiveIntensity={0.06}
          roughness={0.85}
          metalness={0.55}
        />
      </mesh>
      {/* Roof detail */}
      <mesh position={[0, 6.2, 0]}>
        <boxGeometry args={[12.4, 0.4, 20.4]} />
        <meshStandardMaterial color="#2a2520" roughness={0.9} metalness={0.4} />
      </mesh>
      {/* GARAGE sign */}
      <mesh position={[0, 5.2, 10.15]}>
        <boxGeometry args={[8, 0.8, 0.1]} />
        <meshStandardMaterial
          color="#0a0500"
          emissive="#ff6600"
          emissiveIntensity={0.85}
          roughness={0.3}
        />
      </mesh>
      {/* Rolling door opening */}
      <mesh position={[0, 1.5, 10.12]}>
        <boxGeometry args={[5, 3, 0.05]} />
        <meshStandardMaterial
          color="#333028"
          roughness={0.7}
          metalness={0.6}
          emissive="#ff8c00"
          emissiveIntensity={0.08}
        />
      </mesh>
      <pointLight
        position={[0, 3, 11]}
        color="#ff8c00"
        intensity={6}
        distance={12}
        decay={2}
      />
    </group>
  );
}

// ─── Interior Room ─────────────────────────────────────────────────────────────
// anchorX/Z are fixed from playerEntryPosition at the time of entering.
// playerPos is the live position used only for proximity checks.
function InteriorRoom({
  type,
  anchorX,
  anchorZ,
  playerPos,
  nearExit,
  nearWardrobe,
}: {
  type: InteriorType;
  anchorX: number;
  anchorZ: number;
  playerPos: Vec3;
  nearExit: boolean;
  nearWardrobe: boolean;
}) {
  // Suppress unused warning — playerPos used indirectly through nearExit/nearWardrobe
  void playerPos;

  const floorColor = {
    safehouse: "#1a1a2a",
    shop: "#1a1208",
    residence: "#1a1512",
    garage: "#0f0e0c",
    office: "#12121a",
  }[type];

  const wallColor = {
    safehouse: "#0d1a1a",
    shop: "#1a1000",
    residence: "#1a1410",
    garage: "#0e0c0a",
    office: "#101018",
  }[type];

  return (
    <group position={[anchorX, INTERIOR_Y_OFFSET, anchorZ]}>
      {/* Ambient light boost for interior */}
      <ambientLight color="#ffffff" intensity={0.6} />
      <pointLight
        position={[0, 2.5, 0]}
        color="#ffe8c0"
        intensity={8}
        distance={14}
        decay={2}
      />

      {/* Floor */}
      <mesh position={[0, 0, 0]} receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12, 10]} />
        <meshStandardMaterial
          color={floorColor}
          roughness={0.85}
          metalness={0.1}
        />
      </mesh>

      {/* Ceiling */}
      <mesh position={[0, 3, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12, 10]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>

      {/* Back wall */}
      <mesh position={[0, 1.5, -5]}>
        <boxGeometry args={[12, 3, 0.15]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>

      {/* Front wall — left panel */}
      <mesh position={[-4, 1.5, 5]}>
        <boxGeometry args={[4, 3, 0.15]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>
      {/* Front wall — right panel */}
      <mesh position={[4, 1.5, 5]}>
        <boxGeometry args={[4, 3, 0.15]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>
      {/* Lintel above door gap */}
      <mesh position={[0, 2.7, 5]}>
        <boxGeometry args={[4, 0.6, 0.15]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>

      {/* Left wall */}
      <mesh position={[-6, 1.5, 0]}>
        <boxGeometry args={[0.15, 3, 10]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>

      {/* Right wall */}
      <mesh position={[6, 1.5, 0]}>
        <boxGeometry args={[0.15, 3, 10]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>

      {/* Exit door marker — at back wall center */}
      <mesh position={[0, 1.25, -4.85]} castShadow>
        <boxGeometry args={[1.5, 2.5, 0.2]} />
        <meshStandardMaterial
          color="#001a00"
          emissive="#00e5ff"
          emissiveIntensity={nearExit ? 1.0 : 0.35}
          roughness={0.4}
          metalness={0.6}
        />
      </mesh>
      {nearExit && (
        <pointLight
          position={[0, 1.5, -4.5]}
          color="#00e5ff"
          intensity={3}
          distance={4}
          decay={2}
        />
      )}

      {/* ── Type-specific props ─────────────────────────────────────────── */}
      {type === "safehouse" && (
        <>
          {/* Bed */}
          <mesh position={[-3.5, 0.25, -2]} castShadow>
            <boxGeometry args={[2, 0.5, 1]} />
            <meshStandardMaterial color="#1a2a3a" roughness={0.9} />
          </mesh>
          <mesh position={[-3.5, 0.5, -2.3]}>
            <boxGeometry args={[2, 0.3, 0.15]} />
            <meshStandardMaterial color="#111a22" roughness={0.9} />
          </mesh>
          {/* Wardrobe */}
          <mesh position={[4, 1, 0]} castShadow>
            <boxGeometry args={[1.5, 2, 0.7]} />
            <meshStandardMaterial
              color="#0a0a14"
              emissive="#00e5ff"
              emissiveIntensity={nearWardrobe ? 0.7 : 0.15}
              roughness={0.4}
              metalness={0.5}
            />
          </mesh>
          {nearWardrobe && (
            <pointLight
              position={[4, 1.5, 0]}
              color="#00e5ff"
              intensity={2}
              distance={3}
              decay={2}
            />
          )}
          {/* Wardrobe handles */}
          <mesh position={[3.35, 1.0, 0.38]}>
            <boxGeometry args={[0.06, 0.2, 0.06]} />
            <meshStandardMaterial
              color="#d4af37"
              roughness={0.2}
              metalness={0.9}
            />
          </mesh>
          <mesh position={[4.65, 1.0, 0.38]}>
            <boxGeometry args={[0.06, 0.2, 0.06]} />
            <meshStandardMaterial
              color="#d4af37"
              roughness={0.2}
              metalness={0.9}
            />
          </mesh>
        </>
      )}

      {type === "shop" && (
        <>
          {/* Counter */}
          <mesh position={[0, 0.5, -2]} castShadow>
            <boxGeometry args={[3, 1, 0.8]} />
            <meshStandardMaterial
              color="#1a1000"
              roughness={0.8}
              metalness={0.2}
            />
          </mesh>
          {/* Counter top */}
          <mesh position={[0, 1.02, -2]}>
            <boxGeometry args={[3.1, 0.06, 0.9]} />
            <meshStandardMaterial
              color="#4a3a20"
              roughness={0.5}
              metalness={0.3}
            />
          </mesh>
          {/* Shelf 1 */}
          <mesh position={[-4.5, 1.8, -3]}>
            <boxGeometry args={[1, 2, 0.3]} />
            <meshStandardMaterial color="#1a1000" roughness={0.9} />
          </mesh>
          {/* Shelf board */}
          <mesh position={[-4.5, 0.8, -1]}>
            <boxGeometry args={[1, 0.1, 2]} />
            <meshStandardMaterial color="#2a1800" roughness={0.7} />
          </mesh>
          {/* Register light */}
          <pointLight
            position={[0, 2.5, -2]}
            color="#ffe080"
            intensity={4}
            distance={5}
            decay={2}
          />
        </>
      )}

      {type === "residence" && (
        <>
          {/* Couch */}
          <mesh position={[-2, 0.4, -1]} castShadow>
            <boxGeometry args={[2, 0.8, 0.8]} />
            <meshStandardMaterial color="#2a1a10" roughness={0.9} />
          </mesh>
          {/* Couch back */}
          <mesh position={[-2, 0.75, -1.4]}>
            <boxGeometry args={[2, 0.6, 0.15]} />
            <meshStandardMaterial color="#2a1a10" roughness={0.9} />
          </mesh>
          {/* Coffee table */}
          <mesh position={[-2, 0.35, 0.5]} castShadow>
            <boxGeometry args={[1.5, 0.7, 0.7]} />
            <meshStandardMaterial
              color="#1a1008"
              roughness={0.7}
              metalness={0.1}
            />
          </mesh>
          {/* TV screen */}
          <mesh position={[2, 1.4, -4.8]}>
            <boxGeometry args={[2.5, 1.6, 0.1]} />
            <meshStandardMaterial
              color="#000816"
              emissive="#0044aa"
              emissiveIntensity={0.3}
              roughness={0.1}
            />
          </mesh>
        </>
      )}

      {type === "garage" && (
        <>
          {/* Vehicle pedestal 1 */}
          <mesh position={[-3.5, 0.05, -1]} castShadow>
            <boxGeometry args={[1.5, 0.1, 3]} />
            <meshStandardMaterial
              color="#1a1612"
              roughness={0.6}
              metalness={0.5}
              emissive="#ff6600"
              emissiveIntensity={0.08}
            />
          </mesh>
          {/* Vehicle pedestal 2 */}
          <mesh position={[0, 0.05, -1]} castShadow>
            <boxGeometry args={[1.5, 0.1, 3]} />
            <meshStandardMaterial
              color="#1a1612"
              roughness={0.6}
              metalness={0.5}
              emissive="#ff6600"
              emissiveIntensity={0.08}
            />
          </mesh>
          {/* Vehicle pedestal 3 */}
          <mesh position={[3.5, 0.05, -1]} castShadow>
            <boxGeometry args={[1.5, 0.1, 3]} />
            <meshStandardMaterial
              color="#1a1612"
              roughness={0.6}
              metalness={0.5}
              emissive="#ff6600"
              emissiveIntensity={0.08}
            />
          </mesh>
          {/* Tool wall rack */}
          <mesh position={[5.8, 1.8, -3]}>
            <boxGeometry args={[0.1, 2, 3]} />
            <meshStandardMaterial
              color="#111008"
              roughness={0.9}
              metalness={0.4}
            />
          </mesh>
          {/* Overhead lights */}
          <pointLight
            position={[-3.5, 2.8, -1]}
            color="#ffa040"
            intensity={5}
            distance={6}
            decay={2}
          />
          <pointLight
            position={[3.5, 2.8, -1]}
            color="#ffa040"
            intensity={5}
            distance={6}
            decay={2}
          />
        </>
      )}

      {type === "office" && (
        <>
          {/* Desk 1 */}
          <mesh position={[-3, 0.5, -1]} castShadow>
            <boxGeometry args={[2, 1, 1]} />
            <meshStandardMaterial
              color="#0e0e18"
              roughness={0.7}
              metalness={0.3}
            />
          </mesh>
          {/* Desk top */}
          <mesh position={[-3, 1.02, -1]}>
            <boxGeometry args={[2.1, 0.06, 1.1]} />
            <meshStandardMaterial
              color="#18182a"
              roughness={0.4}
              metalness={0.5}
            />
          </mesh>
          {/* Monitor */}
          <mesh position={[-3, 1.6, -1.3]}>
            <boxGeometry args={[1.2, 0.8, 0.08]} />
            <meshStandardMaterial
              color="#000816"
              emissive="#00b4d8"
              emissiveIntensity={0.4}
              roughness={0.1}
            />
          </mesh>
          {/* Desk 2 */}
          <mesh position={[2, 0.5, -2]} castShadow>
            <boxGeometry args={[2, 1, 1]} />
            <meshStandardMaterial
              color="#0e0e18"
              roughness={0.7}
              metalness={0.3}
            />
          </mesh>
          {/* Chair seat */}
          <mesh position={[-3, 0.4, 0]} castShadow>
            <boxGeometry args={[0.6, 0.1, 0.6]} />
            <meshStandardMaterial color="#1a1a2a" roughness={0.8} />
          </mesh>
          {/* Chair back */}
          <mesh position={[-3, 0.7, -0.25]}>
            <boxGeometry args={[0.6, 0.55, 0.08]} />
            <meshStandardMaterial color="#1a1a2a" roughness={0.8} />
          </mesh>
        </>
      )}
    </group>
  );
}

// ─── Module-level interact handlers (shared with GameCanvas) ──────────────────
// Reassigned each render so GameCanvas always calls the latest closure.
export let _worldInteractHandler: ((label: string | null) => void) | null =
  null;
export let _interiorInteractHandler: ((label: string | null) => void) | null =
  null;

// ─── Main Component ───────────────────────────────────────────────────────────
export function InteriorSystem({
  playerPosition,
  onInteractableChange,
  onOpenWardrobe,
}: InteriorSystemProps) {
  const currentInterior = useGameStore((s) => s.currentInterior);
  const enterInterior = useGameStore((s) => s.enterInterior);
  const exitInterior = useGameStore((s) => s.exitInterior);

  // Track proximity state to avoid re-renders / redundant callbacks
  const nearDoorIdRef = useRef<string | null>(null);
  const exitNearRef = useRef(false);
  const wardrobeNearRef = useRef(false);

  // Fixed anchor from when we entered the interior (X/Z only)
  const anchorX = currentInterior?.playerEntryPosition.x ?? 0;
  const anchorZ = currentInterior?.playerEntryPosition.z ?? 0;

  // Exit door in world-space (at back of room, i.e., anchorZ - 4.85)
  const exitDoorZ = anchorZ - 4.85;

  // Compute proximity states for interior elements
  const dxExit = playerPosition.x - anchorX;
  const dzExit = playerPosition.z - exitDoorZ;
  const distExit = Math.sqrt(dxExit * dxExit + dzExit * dzExit);
  const nearExit = !!currentInterior && distExit < DOOR_INTERACT_DISTANCE;

  const wardrobeWorldX = anchorX + 4;
  const wardrobeWorldZ = anchorZ;
  const dxW = playerPosition.x - wardrobeWorldX;
  const dzW = playerPosition.z - wardrobeWorldZ;
  const distW = Math.sqrt(dxW * dxW + dzW * dzW);
  const nearWardrobe =
    !!currentInterior &&
    currentInterior.type === "safehouse" &&
    distW < DOOR_INTERACT_DISTANCE;

  // Per-frame proximity detection for street doors (only when not in interior)
  useFrame(() => {
    if (currentInterior) {
      // Sync interior proximity labels
      if (nearExit && !exitNearRef.current) {
        exitNearRef.current = true;
        wardrobeNearRef.current = false;
        onInteractableChange("interior-exit", "Exit [E]");
      } else if (!nearExit && nearWardrobe && !wardrobeNearRef.current) {
        wardrobeNearRef.current = true;
        exitNearRef.current = false;
        onInteractableChange("interior-wardrobe", "Open Wardrobe [E]");
      } else if (!nearExit && !nearWardrobe) {
        if (exitNearRef.current || wardrobeNearRef.current) {
          exitNearRef.current = false;
          wardrobeNearRef.current = false;
          onInteractableChange(null, null);
        }
      }
      return;
    }

    // Street door proximity
    let closestId: string | null = null;
    let closestLabel: string | null = null;
    let closestDist = DOOR_INTERACT_DISTANCE;

    for (const door of INTERIOR_DOOR_POSITIONS) {
      const dx = playerPosition.x - door.position.x;
      const dz = playerPosition.z - door.position.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < closestDist) {
        closestDist = dist;
        closestId = door.id;
        const typeLabel =
          door.interiorType.charAt(0).toUpperCase() +
          door.interiorType.slice(1);
        closestLabel = `Enter ${typeLabel} [E]`;
      }
    }

    if (closestId !== nearDoorIdRef.current) {
      nearDoorIdRef.current = closestId;
      onInteractableChange(closestId, closestLabel);
    }
  });

  // E-key handler when on the street — called from GameCanvas
  _worldInteractHandler = (_label: string | null) => {
    if (currentInterior) return;
    const door = INTERIOR_DOOR_POSITIONS.find((d) => {
      const dx = playerPosition.x - d.position.x;
      const dz = playerPosition.z - d.position.z;
      return Math.sqrt(dx * dx + dz * dz) < DOOR_INTERACT_DISTANCE;
    });
    if (!door) return;
    enterInterior({
      buildingId: door.buildingId,
      type: door.interiorType,
      playerEntryPosition: {
        x: playerPosition.x,
        y: INTERIOR_Y_OFFSET + 1.0,
        z: playerPosition.z,
      },
    });
  };

  // E-key handler when inside — called from GameCanvas
  _interiorInteractHandler = (_label: string | null) => {
    if (!currentInterior) return;
    if (nearExit) {
      exitInterior();
      return;
    }
    if (nearWardrobe && currentInterior.type === "safehouse") {
      onOpenWardrobe();
    }
  };

  return (
    <>
      {/* Street-level door markers — hidden while inside */}
      {!currentInterior &&
        INTERIOR_DOOR_POSITIONS.map((door) => {
          const dx = playerPosition.x - door.position.x;
          const dz = playerPosition.z - door.position.z;
          const dist = Math.sqrt(dx * dx + dz * dz);
          return (
            <DoorMarker
              key={door.id}
              door={door}
              isNear={dist < DOOR_INTERACT_DISTANCE}
            />
          );
        })}

      {/* Garage building structure — always visible in the world */}
      {!currentInterior && <GarageBuilding />}

      {/* Interior room — elevated at y=+200 when inside */}
      {currentInterior && (
        <InteriorRoom
          type={currentInterior.type}
          anchorX={anchorX}
          anchorZ={anchorZ}
          playerPos={playerPosition}
          nearExit={nearExit}
          nearWardrobe={nearWardrobe}
        />
      )}
    </>
  );
}
