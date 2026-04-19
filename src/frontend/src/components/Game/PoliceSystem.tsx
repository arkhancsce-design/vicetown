import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import {
  POLICE_SPAWN_DISTANCE,
  WANTED_COOLDOWN_SECS,
} from "../../constants/worldConfig";
import { useGameStore } from "../../store/gameStore";
import { usePoliceStore } from "../../store/policeStore";
import type { Vec3 } from "../../types/game";
import { PoliceUnit } from "./PoliceUnit";

const TWO_PI = Math.PI * 2;
const SPAWN_FRAME_INTERVAL = 60;

export function PoliceSystem() {
  const frameRef = useRef(0);
  const cooldownTimerRef = useRef(0); // seconds since player left all sight lines
  const cooldownActiveRef = useRef(false);

  const wantedLevel = useGameStore((s) => s.wantedLevel);
  const decreaseWanted = useGameStore((s) => s.decreaseWanted);
  const playerPosition = useGameStore((s) => s.playerPosition);

  const units = usePoliceStore((s) => s.units);
  const spawnUnit = usePoliceStore((s) => s.spawnUnit);
  const clearAll = usePoliceStore((s) => s.clearAll);
  const setLastKnownPos = usePoliceStore((s) => s.setLastKnownPos);

  useFrame((_, delta) => {
    frameRef.current++;

    // ── Spawn logic (every SPAWN_FRAME_INTERVAL frames) ───────────────────────
    if (frameRef.current % SPAWN_FRAME_INTERVAL === 0) {
      if (wantedLevel >= 1) {
        const maxUnits = wantedLevel * 2;
        const currentCount = usePoliceStore.getState().units.length;
        if (currentCount < maxUnits) {
          const angle = Math.random() * TWO_PI;
          const spawnPos: Vec3 = {
            x: playerPosition.x + Math.cos(angle) * POLICE_SPAWN_DISTANCE,
            y: 0,
            z: playerPosition.z + Math.sin(angle) * POLICE_SPAWN_DISTANCE,
          };
          spawnUnit({
            id: `police-${Date.now()}-${Math.floor(Math.random() * 0xffff).toString(16)}`,
            position: spawnPos,
            targetPosition: spawnPos,
            state: "patrol",
          });
        }
      }

      // ── Wanted level cooldown ─────────────────────────────────────────────
      if (wantedLevel > 0) {
        // Check if any unit can currently see the player
        const currentUnits = usePoliceStore.getState().units;
        const { x: px, y: py, z: pz } = playerPosition;

        const anyCanSee = currentUnits.some((u) => {
          const dx = u.position.x - px;
          const dy = u.position.y - py;
          const dz = u.position.z - pz;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
          return u.state === "chase" && dist < 20;
        });

        if (!anyCanSee) {
          if (!cooldownActiveRef.current) {
            cooldownActiveRef.current = true;
            cooldownTimerRef.current = 0;
          }
          cooldownTimerRef.current += delta * (SPAWN_FRAME_INTERVAL / 60);
          if (cooldownTimerRef.current >= WANTED_COOLDOWN_SECS) {
            cooldownActiveRef.current = false;
            cooldownTimerRef.current = 0;
            decreaseWanted();
            // If wanted drops to 0 after decreaseWanted, clearAll is handled in PoliceUnit
          }
        } else {
          // Player is visible — reset cooldown
          cooldownActiveRef.current = false;
          cooldownTimerRef.current = 0;
          setLastKnownPos({ x: px, y: py, z: pz });
        }
      } else {
        // No wanted level — despawn all remaining units
        if (units.length > 0) {
          clearAll();
        }
        cooldownActiveRef.current = false;
        cooldownTimerRef.current = 0;
      }
    }
  });

  return (
    <>
      {units.map((unit) => (
        <PoliceUnit key={unit.id} unit={unit} playerPosition={playerPosition} />
      ))}
    </>
  );
}
