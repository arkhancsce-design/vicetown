import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { POLICE_SIGHT_RANGE } from "../../constants/worldConfig";
import { useGameStore } from "../../store/gameStore";
import { usePoliceStore } from "../../store/policeStore";
import type { PoliceUnitState, Vec3 } from "../../types/game";

// ── Constants ─────────────────────────────────────────────────────────────────
const PATROL_SPEED = 2.0;
const CHASE_SPEED = 4.5;
const COVER_PEEK_SPEED = 3.0;
const ARREST_RANGE = 3.0;
const ARREST_DAMAGE = 10;
const COVER_SWITCH_TIMER = 3.0; // seconds between peek/retreat
const PATROL_RADIUS = 12;
const COVER_SIGHT_LOSS_SECS = 3.0;
const CHASE_UPDATE_FRAMES = 30;
const DARK_BLUE = "#0d1b3e";
const SKIN_TONE = "#d4956a";
const POLICE_HAT = "#0a1428";
const BADGE_COLOR = "#e8e8ff";

// Pre-generate patrol waypoints from spawn point (called once per unit)
function makePatrolWaypoints(origin: Vec3): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  const count = 4;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const r = PATROL_RADIUS * (0.5 + Math.random() * 0.5);
    points.push(
      new THREE.Vector3(
        origin.x + Math.cos(angle) * r,
        0,
        origin.z + Math.sin(angle) * r,
      ),
    );
  }
  return points;
}

// ── Component ─────────────────────────────────────────────────────────────────

interface PoliceUnitProps {
  unit: PoliceUnitState;
  playerPosition: Vec3;
}

export function PoliceUnit({ unit, playerPosition }: PoliceUnitProps) {
  const groupRef = useRef<THREE.Group>(null);
  const unitPos = useRef(
    new THREE.Vector3(unit.position.x, 0, unit.position.z),
  );
  const patrolIndexRef = useRef(0);
  const stateRef = useRef<PoliceUnitState["state"]>(unit.state);
  const outOfSightTimerRef = useRef(0);
  const coverTimerRef = useRef(0);
  const coverPeeking = useRef(false);
  const frameCountRef = useRef(0);
  const chaseTargetRef = useRef(
    new THREE.Vector3(playerPosition.x, 0, playerPosition.z),
  );

  const patrolWaypoints = useMemo(
    () => makePatrolWaypoints(unit.position),
    [unit.position],
  );

  const updateUnit = usePoliceStore((s) => s.updateUnit);
  const despawnUnit = usePoliceStore((s) => s.despawnUnit);
  const lastKnownPlayerPos = usePoliceStore((s) => s.lastKnownPlayerPos);
  const wantedLevel = useGameStore((s) => s.wantedLevel);
  const setHealth = useGameStore((s) => s.setHealth);
  const health = useGameStore((s) => s.health);
  const decreaseWanted = useGameStore((s) => s.decreaseWanted);

  // Pre-allocated vectors
  const playerVec = useMemo(() => new THREE.Vector3(), []);
  const dir = useMemo(() => new THREE.Vector3(), []);
  const coverPos = useMemo(
    () =>
      new THREE.Vector3(
        unit.position.x + (Math.random() - 0.5) * 6,
        0,
        unit.position.z + (Math.random() - 0.5) * 6,
      ),
    [unit.position],
  );

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    frameCountRef.current++;

    // Despawn when wanted level drops to 0
    if (wantedLevel === 0) {
      despawnUnit(unit.id);
      return;
    }

    playerVec.set(playerPosition.x, 0, playerPosition.z);
    const distToPlayer = unitPos.current.distanceTo(playerVec);
    const currentState = stateRef.current;

    // ── State transitions ────────────────────────────────────────────────────
    if (currentState === "patrol" && distToPlayer < POLICE_SIGHT_RANGE) {
      stateRef.current = "chase";
      updateUnit(unit.id, { state: "chase" });
      outOfSightTimerRef.current = 0;
    }

    if (currentState === "chase") {
      if (distToPlayer < POLICE_SIGHT_RANGE) {
        // Player visible — update chase target every 30 frames
        outOfSightTimerRef.current = 0;
        if (frameCountRef.current % CHASE_UPDATE_FRAMES === 0) {
          chaseTargetRef.current.set(playerPosition.x, 0, playerPosition.z);
        }
      } else {
        outOfSightTimerRef.current += delta;
        if (outOfSightTimerRef.current > COVER_SIGHT_LOSS_SECS) {
          stateRef.current = "cover";
          updateUnit(unit.id, { state: "cover" });
          outOfSightTimerRef.current = 0;
          coverTimerRef.current = 0;
          coverPeeking.current = false;
          // Fall back to last known position
          if (lastKnownPlayerPos) {
            chaseTargetRef.current.set(
              lastKnownPlayerPos.x,
              0,
              lastKnownPlayerPos.z,
            );
          }
        }
      }
    }

    if (currentState === "cover") {
      // If player comes into range, switch back to chase
      if (distToPlayer < POLICE_SIGHT_RANGE) {
        stateRef.current = "chase";
        updateUnit(unit.id, { state: "chase" });
        coverTimerRef.current = 0;
      }
    }

    // ── State behavior ───────────────────────────────────────────────────────
    const finalState = stateRef.current;

    if (finalState === "patrol") {
      const wp = patrolWaypoints[patrolIndexRef.current];
      dir.copy(wp).sub(unitPos.current);
      if (dir.length() < 0.8) {
        patrolIndexRef.current =
          (patrolIndexRef.current + 1) % patrolWaypoints.length;
      } else {
        dir.normalize();
        unitPos.current.addScaledVector(dir, PATROL_SPEED * delta);
        groupRef.current.rotation.y = Math.atan2(dir.x, dir.z);
      }
    } else if (finalState === "chase") {
      dir.copy(chaseTargetRef.current).sub(unitPos.current);
      const dist = dir.length();

      if (dist < ARREST_RANGE) {
        // Attempt arrest — deal damage and reset wanted
        const newHealth = health - ARREST_DAMAGE;
        setHealth(newHealth);
        decreaseWanted();
        despawnUnit(unit.id);
        return;
      }

      dir.normalize();
      unitPos.current.addScaledVector(dir, CHASE_SPEED * delta);
      groupRef.current.rotation.y = Math.atan2(dir.x, dir.z);
    } else if (finalState === "cover") {
      // Peek/retreat cycle
      coverTimerRef.current += delta;
      if (coverTimerRef.current >= COVER_SWITCH_TIMER) {
        coverTimerRef.current = 0;
        coverPeeking.current = !coverPeeking.current;
      }

      if (coverPeeking.current) {
        // Move toward last known player pos by 2 units
        dir.copy(chaseTargetRef.current).sub(unitPos.current);
        const d = dir.length();
        if (d > 2) {
          dir.normalize();
          unitPos.current.addScaledVector(dir, COVER_PEEK_SPEED * delta);
          groupRef.current.rotation.y = Math.atan2(dir.x, dir.z);
        }
      } else {
        // Retreat toward cover position
        dir.copy(coverPos).sub(unitPos.current);
        const dc = dir.length();
        if (dc > 0.5) {
          dir.normalize();
          unitPos.current.addScaledVector(dir, COVER_PEEK_SPEED * delta);
        }
      }
    }

    // Apply position
    unitPos.current.y = 0;
    groupRef.current.position.copy(unitPos.current);
    groupRef.current.position.y = 0;

    // Sync to store periodically
    if (frameCountRef.current % 10 === 0) {
      updateUnit(unit.id, {
        position: {
          x: unitPos.current.x,
          y: 0,
          z: unitPos.current.z,
        },
        state: stateRef.current,
      });
    }
  });

  const shortId = unit.id.slice(-4);
  const tagColor =
    stateRef.current === "chase"
      ? "#ff3333"
      : stateRef.current === "cover"
        ? "#ffaa00"
        : "#4488ff";

  return (
    <group ref={groupRef} data-ocid={`police.unit.${shortId}`}>
      {/* Body — dark navy uniform */}
      <mesh castShadow receiveShadow position={[0, 0.6, 0]}>
        <boxGeometry args={[0.5, 1.2, 0.3]} />
        <meshStandardMaterial
          color={DARK_BLUE}
          roughness={0.6}
          metalness={0.1}
        />
      </mesh>

      {/* Head — skin tone */}
      <mesh castShadow position={[0, 1.375, 0]}>
        <boxGeometry args={[0.35, 0.35, 0.35]} />
        <meshStandardMaterial
          color={SKIN_TONE}
          roughness={0.7}
          metalness={0.0}
        />
      </mesh>

      {/* Police cap — dark blue, centered above head */}
      <mesh castShadow position={[0, 1.625, 0]}>
        <boxGeometry args={[0.4, 0.15, 0.4]} />
        <meshStandardMaterial
          color={POLICE_HAT}
          roughness={0.5}
          metalness={0.2}
        />
      </mesh>

      {/* Badge — small white emissive box on chest */}
      <mesh position={[0, 0.7, 0.156]}>
        <boxGeometry args={[0.08, 0.06, 0.02]} />
        <meshStandardMaterial
          color={BADGE_COLOR}
          emissive={BADGE_COLOR}
          emissiveIntensity={0.6}
          roughness={0.2}
          metalness={0.7}
        />
      </mesh>

      {/* Name tag billboard */}
      <Html
        position={[0, 2.1, 0]}
        center
        distanceFactor={8}
        occlude={false}
        style={{ pointerEvents: "none" }}
      >
        <div
          style={{
            background: "rgba(0,0,0,0.72)",
            backdropFilter: "blur(4px)",
            border: `1px solid ${tagColor}`,
            borderRadius: "4px",
            padding: "2px 7px",
            color: "#ffffff",
            fontSize: "10px",
            fontFamily: "system-ui, sans-serif",
            fontWeight: 600,
            letterSpacing: "0.06em",
            whiteSpace: "nowrap",
            textShadow: `0 0 5px ${tagColor}`,
            boxShadow: `0 0 6px ${tagColor}50`,
          }}
        >
          Officer {shortId}
        </div>
      </Html>
    </group>
  );
}
