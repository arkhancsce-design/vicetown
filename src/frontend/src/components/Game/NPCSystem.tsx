import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BLOCK_SIZE,
  NPC_DEFINITIONS,
  ROAD_WIDTH,
} from "../../constants/worldConfig";
import { useGameStore } from "../../store/gameStore";
import { useNPCStore } from "../../store/npcStore";
import type { Vec3, WantedLevel, WeaponId } from "../../types/game";
import { NPC } from "./NPC";
import { hasAvailableQuest, triggerQuestInteraction } from "./QuestSystem";

// ─── Types ────────────────────────────────────────────────────────────────────

interface NPCSystemProps {
  /** Called when any NPC witnesses a crime (increments wanted level in parent) */
  onCrimeAtScene?: () => void;
  /** Currently equipped weapon id (passed through to NPCs for contextual dialogue) */
  equippedWeapon?: WeaponId | null;
  /** Current wanted level (passed through for threat-aware dialogue) */
  wantedLevel?: WantedLevel;
  /** Called when player presses E near an NPC that has an available quest */
  onQuestInteract?: (npcId: string) => void;
}

// ─── Bench position precomputation ───────────────────────────────────────────
// Mirrors the bench generation logic in World.tsx so NPCs can check proximity.

const GRID_SIZE = 5;
const STRIDE = BLOCK_SIZE + ROAD_WIDTH; // 26

function seededRandom(seed: number): number {
  const x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

function computeBenchPositions(): Vec3[] {
  const halfCity = (STRIDE * (GRID_SIZE - 1)) / 2;
  const result: Vec3[] = [];
  for (let col = 0; col < GRID_SIZE; col++) {
    for (let row = 0; row < GRID_SIZE - 1; row++) {
      const bx = col * STRIDE - halfCity;
      const roadZ = row * STRIDE - halfCity + BLOCK_SIZE / 2 + ROAD_WIDTH / 2;
      const seed = col * 77 + row * 13;
      if (seededRandom(seed + 3) > 0.4) {
        const xOff = (seededRandom(seed + 4) - 0.5) * (BLOCK_SIZE - 4);
        result.push({
          x: bx + xOff,
          y: 0,
          z: roadZ - ROAD_WIDTH / 2 - 0.7,
        });
      }
    }
  }
  return result;
}

const BENCH_POSITIONS: Vec3[] = computeBenchPositions();

// ─── Module-level crime reporter so WeaponSystem can call it without prop drill ─

let _setCrimePosition: ((pos: Vec3 | null) => void) | null = null;

/** Call from anywhere (e.g. WeaponSystem) to broadcast a crime location to all NPCs */
export function reportCrimePosition(pos: Vec3 | null) {
  _setCrimePosition?.(pos);
}

// ─── E-key quest interaction bridge ──────────────────────────────────────────
// QuestSystem registers handlers via module-level exports; NPCSystem calls them
// when E is pressed near a quest-giver NPC.

const QUEST_INTERACT_DISTANCE = 3;

// ─── Component ────────────────────────────────────────────────────────────────

export function NPCSystem({
  onCrimeAtScene,
  equippedWeapon = null,
  wantedLevel = 0,
  onQuestInteract,
}: NPCSystemProps) {
  const playerPosition = useGameStore((s) => s.playerPosition);
  const increaseWanted = useGameStore((s) => s.increaseWanted);
  const npcStates = useNPCStore((s) => s.npcs);

  // Crime position as React state — so children receive updated props when it changes
  const [crimePosition, setCrimePosition] = useState<Vec3 | null>(null);

  // Register the module-level setter so external callers can update it
  useEffect(() => {
    _setCrimePosition = setCrimePosition;
    return () => {
      _setCrimePosition = null;
    };
  }, []);

  // Auto-clear crime position after 10 seconds so it doesn't re-trigger
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (crimePosition) {
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
      clearTimerRef.current = setTimeout(() => setCrimePosition(null), 10_000);
    }
    return () => {
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    };
  }, [crimePosition]);

  // Called when any NPC witnesses a crime
  const handleCrimeWitnessed = useCallback(() => {
    increaseWanted();
    onCrimeAtScene?.();
  }, [increaseWanted, onCrimeAtScene]);

  // Stable snapshot of NPC positions for talk-state detection
  const npcPositionMap = useMemo<Record<string, Vec3>>(() => {
    const map: Record<string, Vec3> = {};
    for (const npc of npcStates) {
      map[npc.id] = npc.position;
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [npcStates]);

  // E-key listener — check if player is near a quest-giver NPC
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "KeyE") return;

      // Check each NPC — find closest quest-giver within range
      let closestDist = QUEST_INTERACT_DISTANCE;
      let closestNpcId: string | null = null;

      for (const def of NPC_DEFINITIONS) {
        if (!hasAvailableQuest(def.id)) continue;
        const npcPos = npcPositionMap[def.id];
        if (!npcPos) continue;
        const dx = playerPosition.x - npcPos.x;
        const dz = playerPosition.z - npcPos.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < closestDist) {
          closestDist = dist;
          closestNpcId = def.id;
        }
      }

      if (closestNpcId) {
        // Prefer quest interaction over normal greeting
        const handled = triggerQuestInteraction(closestNpcId);
        if (handled) {
          onQuestInteract?.(closestNpcId);
        }
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [playerPosition, npcPositionMap, onQuestInteract]);

  return (
    <>
      {NPC_DEFINITIONS.map((def) => {
        // Other NPC positions — exclude self
        const otherNPCPositions = NPC_DEFINITIONS.filter(
          (d) => d.id !== def.id,
        ).map(
          (d) =>
            npcPositionMap[d.id] ?? {
              x: d.waypoints[0].x,
              y: 1,
              z: d.waypoints[0].z,
            },
        );

        // Append '!' to name label when NPC has an available quest
        const questDef = { ...def };
        if (hasAvailableQuest(def.id)) {
          questDef.name = `${def.name} !`;
        }

        return (
          <NPC
            key={def.id}
            def={questDef}
            playerPosition={playerPosition}
            crimePosition={crimePosition}
            onCrimeWitnessed={handleCrimeWitnessed}
            equippedWeapon={equippedWeapon as WeaponId | null}
            wantedLevel={wantedLevel as WantedLevel}
            otherNPCPositions={otherNPCPositions}
            benchPositions={BENCH_POSITIONS}
          />
        );
      })}
    </>
  );
}
