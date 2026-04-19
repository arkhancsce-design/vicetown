import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import {
  DIALOGUE_AUTO_DISMISS_MS,
  NPC_DETECTION_RANGE,
  NPC_DISENGAGE_RANGE,
  NPC_PATROL_SPEED,
} from "../../constants/worldConfig";
import { useNPCStore } from "../../store/npcStore";
import type {
  NPCDefinition,
  Vec3,
  WantedLevel,
  WeaponId,
} from "../../types/game";

// ─── Types ───────────────────────────────────────────────────────────────────

type NPCBehaviorState = "patrol" | "sit" | "idle" | "talk" | "flee";

interface NPCProps {
  def: NPCDefinition;
  playerPosition: Vec3;
  /** World-space crime position; triggers flee when within 15 units */
  crimePosition: Vec3 | null;
  /** Called once when NPC witnesses a crime */
  onCrimeWitnessed: () => void;
  /** Currently equipped weapon id (for intimidation dialogue) */
  equippedWeapon: WeaponId | null;
  /** Current wanted level (for threat-awareness dialogue) */
  wantedLevel: WantedLevel;
  /** Positions of nearby NPCs so we can trigger "talk" state */
  otherNPCPositions: Vec3[];
  /** Positions of world benches so NPC can sit when near one */
  benchPositions: Vec3[];
}

// ─── Color utility ───────────────────────────────────────────────────────────

function lightenColor(hex: string, amount = 0.4): string {
  const r = Number.parseInt(hex.slice(1, 3), 16) / 255;
  const g = Number.parseInt(hex.slice(3, 5), 16) / 255;
  const b = Number.parseInt(hex.slice(5, 7), 16) / 255;
  return `rgb(${Math.round(Math.min(1, r + amount) * 255)},${Math.round(Math.min(1, g + amount) * 255)},${Math.round(Math.min(1, b + amount) * 255)})`;
}

// Seeded pseudo-random: deterministic per NPC
function seededRand(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

// ─── Scared / intimidated dialogue lines per NPC ─────────────────────────────

const SCARED_LINES: Record<string, [string, string, string]> = {
  "npc-kai": [
    "Back off! I'm calling the cops!",
    "Help! Call the police!",
    "Stay back, you're wanted around here!",
  ],
  "npc-vex": [
    "Don't even think about it!",
    "Help! Someone do something!",
    "You're in trouble with the law, aren't you?",
  ],
  "npc-zara": [
    "I've already pinged law enforcement!",
    "Help! Call the police!",
    "Stay away — I know what you've done!",
  ],
  "npc-orn": [
    "Not on my block. Get back!",
    "Help! Somebody help!",
    "Everyone knows you're wanted. Move along.",
  ],
  "npc-syl": [
    "The city watches everything — including this!",
    "Help! Call the police!",
    "You're wanted. I've seen the alerts.",
  ],
};

const FLEE_SPEED_MULTIPLIER = 3;
const CRIME_REACT_RADIUS = 15;
const CRIME_SHOUT_RADIUS = 10;
const FLEE_DURATION = 8; // seconds
const SIT_MIN = 5; // seconds
const SIT_MAX = 10;
const IDLE_MIN = 2;
const IDLE_MAX = 3;
const TALK_DURATION = 4;
const BENCH_SIT_DISTANCE = 2;
const TALK_TRIGGER_DISTANCE = 2;

// ─── Component ────────────────────────────────────────────────────────────────

export function NPC({
  def,
  playerPosition,
  crimePosition,
  onCrimeWitnessed,
  equippedWeapon,
  wantedLevel,
  otherNPCPositions,
  benchPositions,
}: NPCProps) {
  const groupRef = useRef<THREE.Group>(null);

  // World position (mutable ref, never triggers React re-render)
  const npcPos = useRef(
    new THREE.Vector3(def.waypoints[0].x, 1, def.waypoints[0].z),
  );
  const patrolIndexRef = useRef(0);
  const isEngagedRef = useRef(false);
  const dialogueCooldownRef = useRef(0);
  const timeRef = useRef(0);

  // Extended state machine
  const behaviorStateRef = useRef<NPCBehaviorState>("patrol");
  const stateTimerRef = useRef(0); // counts down to 0 then transition out
  const fleeCrimeWitnessedRef = useRef(false); // did we already call onCrimeWitnessed
  const prevCrimePositionRef = useRef<Vec3 | null>(null); // track crime position changes
  const idleChanceRef = useRef(seededRand(def.id.length * 7 + 3)); // deterministic idle roll

  const updatePosition = useNPCStore((s) => s.updateNPCPosition);
  const setEngaged = useNPCStore((s) => s.setNPCEngaged);
  const showDialogue = useNPCStore((s) => s.showDialogue);
  const dismissDialogue = useNPCStore((s) => s.dismissDialogue);

  const headColor = useMemo(() => lightenColor(def.color), [def.color]);

  // Determine sit duration for this NPC (seeded so it's consistent across frames)
  const sitDuration = useMemo(
    () => SIT_MIN + seededRand(def.id.length) * (SIT_MAX - SIT_MIN),
    [def.id],
  );
  const idleDuration = useMemo(
    () => IDLE_MIN + seededRand(def.id.length + 5) * (IDLE_MAX - IDLE_MIN),
    [def.id],
  );

  // Pre-allocated vectors — never recreate inside useFrame
  const playerVec = useMemo(() => new THREE.Vector3(), []);
  const dir = useMemo(() => new THREE.Vector3(), []);
  const targetVec = useMemo(() => new THREE.Vector3(), []);
  const crimeVec = useMemo(() => new THREE.Vector3(), []);
  const fleeDir = useMemo(() => new THREE.Vector3(), []);
  const otherVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    if (!groupRef.current) return;

    timeRef.current += delta;
    dialogueCooldownRef.current = Math.max(
      0,
      dialogueCooldownRef.current - delta,
    );

    playerVec.set(playerPosition.x, playerPosition.y, playerPosition.z);
    const distToPlayer = npcPos.current.distanceTo(playerVec);

    // ── Crime reaction (highest priority override) ──────────────────────────
    if (crimePosition && crimePosition !== prevCrimePositionRef.current) {
      // New crime event detected
      prevCrimePositionRef.current = crimePosition;
      crimeVec.set(crimePosition.x, crimePosition.y, crimePosition.z);
      const distToCrime = npcPos.current.distanceTo(crimeVec);

      if (distToCrime < CRIME_REACT_RADIUS) {
        behaviorStateRef.current = "flee";
        stateTimerRef.current = FLEE_DURATION;
        fleeCrimeWitnessedRef.current = false;
        isEngagedRef.current = false;
        setEngaged(def.id, false);

        if (
          distToCrime < CRIME_SHOUT_RADIUS &&
          dialogueCooldownRef.current <= 0
        ) {
          const scaredLines = SCARED_LINES[def.id];
          const text = scaredLines ? scaredLines[0] : "Help! Call the police!";
          showDialogue(def.id, text);
          dialogueCooldownRef.current = DIALOGUE_AUTO_DISMISS_MS / 1000 + 3;
          setTimeout(() => dismissDialogue(), DIALOGUE_AUTO_DISMISS_MS);
        }
      }
    }

    // ── State machine ─────────────────────────────────────────────────────────
    const state = behaviorStateRef.current;

    if (state === "flee") {
      stateTimerRef.current -= delta;

      // Move away from crime position at 3× speed
      if (crimePosition) {
        crimeVec.set(crimePosition.x, crimePosition.y, crimePosition.z);
        fleeDir.copy(npcPos.current).sub(crimeVec);
        if (fleeDir.lengthSq() < 0.0001) fleeDir.set(1, 0, 0);
        fleeDir.y = 0;
        fleeDir.normalize();
        npcPos.current.addScaledVector(
          fleeDir,
          NPC_PATROL_SPEED * FLEE_SPEED_MULTIPLIER * delta,
        );
        groupRef.current.rotation.y = Math.atan2(fleeDir.x, fleeDir.z);
      }
      npcPos.current.y = 1;

      // Notify once
      if (!fleeCrimeWitnessedRef.current) {
        fleeCrimeWitnessedRef.current = true;
        onCrimeWitnessed();
      }

      // Return to patrol after FLEE_DURATION
      if (stateTimerRef.current <= 0) {
        behaviorStateRef.current = "patrol";
        prevCrimePositionRef.current = null; // reset so future crimes trigger again
        fleeCrimeWitnessedRef.current = false;
      }

      groupRef.current.position.copy(npcPos.current);
      updatePosition(def.id, {
        x: npcPos.current.x,
        y: npcPos.current.y,
        z: npcPos.current.z,
      });
      return;
    }

    if (state === "sit") {
      stateTimerRef.current -= delta;
      // Seated: crouch (y -0.3), no movement
      npcPos.current.y = 0.7;
      groupRef.current.position.copy(npcPos.current);
      updatePosition(def.id, {
        x: npcPos.current.x,
        y: npcPos.current.y,
        z: npcPos.current.z,
      });

      if (stateTimerRef.current <= 0) {
        // Stand back up and advance to next waypoint
        patrolIndexRef.current =
          (patrolIndexRef.current + 1) % def.waypoints.length;
        behaviorStateRef.current = "patrol";
        npcPos.current.y = 1;
      }
      return;
    }

    if (state === "idle") {
      stateTimerRef.current -= delta;
      // Slight y bob — just standing still "looking around"
      npcPos.current.y = 1 + Math.sin(timeRef.current * 1.2) * 0.02;
      groupRef.current.position.copy(npcPos.current);
      // Slow rotation to simulate glancing around
      groupRef.current.rotation.y += delta * 0.4;
      updatePosition(def.id, {
        x: npcPos.current.x,
        y: npcPos.current.y,
        z: npcPos.current.z,
      });

      if (stateTimerRef.current <= 0) {
        behaviorStateRef.current = "patrol";
        patrolIndexRef.current =
          (patrolIndexRef.current + 1) % def.waypoints.length;
      }
      return;
    }

    if (state === "talk") {
      stateTimerRef.current -= delta;
      // Face nearest other NPC
      let closestDist = Number.POSITIVE_INFINITY;
      let closestPos: Vec3 | null = null;
      for (const other of otherNPCPositions) {
        otherVec.set(other.x, other.y, other.z);
        const d = npcPos.current.distanceTo(otherVec);
        if (d < closestDist) {
          closestDist = d;
          closestPos = other;
        }
      }
      if (closestPos) {
        dir.set(closestPos.x, closestPos.y, closestPos.z).sub(npcPos.current);
        groupRef.current.rotation.y = Math.atan2(dir.x, dir.z);
      }
      npcPos.current.y = 1;
      groupRef.current.position.copy(npcPos.current);
      updatePosition(def.id, {
        x: npcPos.current.x,
        y: npcPos.current.y,
        z: npcPos.current.z,
      });

      if (stateTimerRef.current <= 0) {
        behaviorStateRef.current = "patrol";
        patrolIndexRef.current =
          (patrolIndexRef.current + 1) % def.waypoints.length;
      }
      return;
    }

    // ── PATROL state ──────────────────────────────────────────────────────────

    // Engagement (player approach) — handles dialogue while in patrol
    if (!isEngagedRef.current && distToPlayer < NPC_DETECTION_RANGE) {
      isEngagedRef.current = true;
      setEngaged(def.id, true);

      if (dialogueCooldownRef.current <= 0) {
        let text: string;

        if (equippedWeapon && wantedLevel > 0) {
          // Both armed AND wanted — most alarmed
          const scaredLines = SCARED_LINES[def.id];
          text = scaredLines ? scaredLines[2] : "Stay back — you're wanted!";
        } else if (equippedWeapon) {
          // Armed player — intimidated
          const scaredLines = SCARED_LINES[def.id];
          text = scaredLines ? scaredLines[0] : "Back off!";
        } else if (wantedLevel > 0) {
          // Wanted player — cautious
          const scaredLines = SCARED_LINES[def.id];
          text = scaredLines ? scaredLines[2] : "You're wanted around here.";
        } else {
          // Normal approach
          text =
            def.dialogues[Math.floor(Math.random() * def.dialogues.length)];
        }

        showDialogue(def.id, text);
        dialogueCooldownRef.current = DIALOGUE_AUTO_DISMISS_MS / 1000 + 4;
        setTimeout(() => dismissDialogue(), DIALOGUE_AUTO_DISMISS_MS);
      }
    } else if (isEngagedRef.current && distToPlayer > NPC_DISENGAGE_RANGE) {
      isEngagedRef.current = false;
      setEngaged(def.id, false);
      dismissDialogue();
    }

    // When engaged with player: face player, don't move
    if (isEngagedRef.current) {
      dir.copy(playerVec).sub(npcPos.current);
      const targetYaw = Math.atan2(dir.x, dir.z);
      const currentYaw = groupRef.current.rotation.y;
      const diff =
        ((targetYaw - currentYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      groupRef.current.rotation.y += diff * Math.min(1, delta * 5);
      npcPos.current.y = THREE.MathUtils.lerp(npcPos.current.y, 1, delta * 4);
      groupRef.current.position.copy(npcPos.current);
      updatePosition(def.id, {
        x: npcPos.current.x,
        y: npcPos.current.y,
        z: npcPos.current.z,
      });
      return;
    }

    // ── Patrol movement ───────────────────────────────────────────────────────
    const wp = def.waypoints[patrolIndexRef.current];
    targetVec.set(wp.x, 1, wp.z);
    dir.copy(targetVec).sub(npcPos.current);

    if (dir.length() < 0.5) {
      // Reached waypoint — decide next behavior

      // Check if near a bench → sit
      let nearBench = false;
      for (const bp of benchPositions) {
        const bvx = bp.x - npcPos.current.x;
        const bvz = bp.z - npcPos.current.z;
        if (Math.sqrt(bvx * bvx + bvz * bvz) < BENCH_SIT_DISTANCE) {
          nearBench = true;
          break;
        }
      }

      if (nearBench) {
        behaviorStateRef.current = "sit";
        stateTimerRef.current = sitDuration;
        return;
      }

      // Check if another NPC is very close → talk
      let nearOther = false;
      for (const other of otherNPCPositions) {
        otherVec.set(other.x, other.y, other.z);
        if (npcPos.current.distanceTo(otherVec) < TALK_TRIGGER_DISTANCE) {
          nearOther = true;
          break;
        }
      }
      if (nearOther) {
        behaviorStateRef.current = "talk";
        stateTimerRef.current = TALK_DURATION;
        return;
      }

      // 20% chance to idle between waypoints (use per-NPC seeded value for consistency)
      if (idleChanceRef.current < 0.2) {
        // Re-roll for next time
        idleChanceRef.current = seededRand(
          timeRef.current * 31 + def.id.length,
        );
        behaviorStateRef.current = "idle";
        stateTimerRef.current = idleDuration;
        return;
      }

      // Re-roll idle chance for next waypoint
      idleChanceRef.current = seededRand(timeRef.current * 31 + def.id.length);
      patrolIndexRef.current =
        (patrolIndexRef.current + 1) % def.waypoints.length;
    } else {
      dir.normalize();
      npcPos.current.addScaledVector(dir, NPC_PATROL_SPEED * delta);
      groupRef.current.rotation.y = Math.atan2(dir.x, dir.z);
    }

    // Walking bob
    npcPos.current.y = 1 + Math.sin(timeRef.current * 4) * 0.05;

    groupRef.current.position.copy(npcPos.current);
    updatePosition(def.id, {
      x: npcPos.current.x,
      y: npcPos.current.y,
      z: npcPos.current.z,
    });
  });

  const isSitting = behaviorStateRef.current === "sit";

  return (
    <group ref={groupRef} data-ocid={`npc.${def.id}`}>
      {/* Body */}
      <mesh castShadow receiveShadow position={[0, 0, 0]}>
        <boxGeometry args={[0.5, 1.2, 0.5]} />
        <meshStandardMaterial
          color={def.color}
          roughness={0.55}
          metalness={0.25}
          emissive={def.color}
          emissiveIntensity={0.08}
        />
      </mesh>

      {/* Head — raised when standing, crouched when sitting */}
      <mesh castShadow position={[0, isSitting ? 0.55 : 0.8, 0]}>
        <boxGeometry args={[0.4, 0.4, 0.4]} />
        <meshStandardMaterial
          color={headColor}
          roughness={0.45}
          metalness={0.1}
        />
      </mesh>

      {/* Neon ambient glow */}
      <pointLight
        position={[0, 1, 0]}
        intensity={0.5}
        color={def.color}
        distance={4}
        decay={2}
      />

      {/* Name tag billboard */}
      <Html
        position={[0, 1.6, 0]}
        center
        distanceFactor={8}
        occlude={false}
        style={{ pointerEvents: "none" }}
      >
        <div
          style={{
            background: "rgba(0,0,0,0.65)",
            backdropFilter: "blur(4px)",
            border: `1px solid ${def.color}`,
            borderRadius: "4px",
            padding: "2px 8px",
            color: "#ffffff",
            fontSize: "11px",
            fontFamily: "system-ui, sans-serif",
            fontWeight: 600,
            letterSpacing: "0.04em",
            whiteSpace: "nowrap",
            textShadow: `0 0 6px ${def.color}`,
            boxShadow: `0 0 8px ${def.color}40`,
          }}
        >
          {def.name}
        </div>
      </Html>
    </group>
  );
}
