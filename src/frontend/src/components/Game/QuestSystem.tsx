import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useCallback, useRef, useState } from "react";
import type * as THREE from "three";
import { QUEST_DEFINITIONS } from "../../constants/worldConfig";
import { useGameStore } from "../../store/gameStore";
import { useNPCStore } from "../../store/npcStore";
import type { ActiveQuest, QuestDefinition, Vec3 } from "../../types/game";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface QuestDialogue {
  questDef: QuestDefinition;
  npcId: string;
  npcName: string;
}

interface QuestSystemProps {
  playerPosition: Vec3;
  onQuestDialogueChange: (dialogue: QuestDialogue | null) => void;
  onQuestComplete?: (rewardText: string) => void;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function dist2D(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dz * dz);
}

// ─── Golden quest-giver marker (pulsing sphere above NPC) ────────────────────

interface QuestMarkerProps {
  position: Vec3;
}

function QuestGiverMarker({ position }: QuestMarkerProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const timeRef = useRef(0);

  useFrame((_, delta) => {
    timeRef.current += delta;
    if (meshRef.current) {
      const scale = 0.9 + Math.sin(timeRef.current * 2.5) * 0.1;
      meshRef.current.scale.setScalar(scale);
      meshRef.current.position.y =
        position.y + 3 + Math.sin(timeRef.current * 1.8) * 0.08;
    }
  });

  return (
    <mesh
      ref={meshRef}
      position={[position.x, position.y + 3, position.z]}
      castShadow={false}
    >
      <sphereGeometry args={[0.18, 12, 12]} />
      <meshStandardMaterial
        color="#ffd700"
        emissive="#ffaa00"
        emissiveIntensity={0.9}
        roughness={0.2}
        metalness={0.7}
      />
      <pointLight color="#ffcc00" intensity={0.8} distance={5} decay={2} />
    </mesh>
  );
}

// ─── Cyan objective marker (pulsing sphere at objective target) ───────────────

interface ObjectiveMarkerProps {
  position: Vec3;
}

function ObjectiveMarker({ position }: ObjectiveMarkerProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const timeRef = useRef(0);

  useFrame((_, delta) => {
    timeRef.current += delta;
    if (meshRef.current) {
      const scale = 0.85 + Math.sin(timeRef.current * 3) * 0.15;
      meshRef.current.scale.setScalar(scale);
      meshRef.current.position.y =
        position.y + 0.6 + Math.sin(timeRef.current * 2) * 0.1;
    }
    if (ringRef.current) {
      ringRef.current.rotation.y += delta * 1.2;
    }
  });

  return (
    <group>
      {/* Pulsing sphere */}
      <mesh ref={meshRef} position={[position.x, position.y + 0.6, position.z]}>
        <sphereGeometry args={[0.22, 12, 12]} />
        <meshStandardMaterial
          color="#00e5ff"
          emissive="#00b4cc"
          emissiveIntensity={1.2}
          roughness={0.1}
          metalness={0.5}
          transparent
          opacity={0.9}
        />
      </mesh>
      {/* Spinning ring */}
      <mesh
        ref={ringRef}
        position={[position.x, position.y + 0.08, position.z]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <torusGeometry args={[0.5, 0.04, 8, 32]} />
        <meshStandardMaterial
          color="#00e5ff"
          emissive="#00e5ff"
          emissiveIntensity={0.6}
          transparent
          opacity={0.6}
        />
      </mesh>
      <pointLight
        position={[position.x, position.y + 0.6, position.z]}
        color="#00e5ff"
        intensity={0.7}
        distance={6}
        decay={2}
      />
      {/* Floating label */}
      <Html
        position={[position.x, position.y + 1.6, position.z]}
        center
        distanceFactor={10}
        occlude={false}
        style={{ pointerEvents: "none" }}
      >
        <div
          style={{
            background: "rgba(0,20,30,0.75)",
            border: "1px solid #00e5ff",
            borderRadius: "3px",
            padding: "2px 8px",
            color: "#00e5ff",
            fontSize: "10px",
            fontFamily: "var(--font-mono, monospace)",
            fontWeight: 700,
            letterSpacing: "0.08em",
            whiteSpace: "nowrap",
            textShadow: "0 0 8px #00e5ff",
            boxShadow: "0 0 10px rgba(0,229,255,0.3)",
          }}
        >
          OBJECTIVE
        </div>
      </Html>
    </group>
  );
}

// ─── Main QuestSystem component ───────────────────────────────────────────────

export function QuestSystem({
  playerPosition,
  onQuestDialogueChange,
  onQuestComplete,
}: QuestSystemProps) {
  const activeQuest = useGameStore((s) => s.activeQuest);
  const completedQuestIds = useGameStore((s) => s.completedQuestIds);
  const setActiveQuest = useGameStore((s) => s.setActiveQuest);
  const completeQuest = useGameStore((s) => s.completeQuest);
  const addCash = useGameStore((s) => s.addCash);
  const npcStates = useNPCStore((s) => s.npcs);

  // NPC cooldown tracking: npcId → timestamp when cooldown expires
  const [npcCooldowns, setNpcCooldowns] = useState<Record<string, number>>({});
  // Objective check throttle
  const lastCheckRef = useRef(0);

  // Determine which quests are available (not active, not completed, prerequisites met, NPC not on cooldown)
  const availableQuestsByNPC = (() => {
    const map: Record<string, QuestDefinition> = {};
    const now = Date.now();
    for (const q of QUEST_DEFINITIONS) {
      if (completedQuestIds.includes(q.id)) continue;
      if (activeQuest?.definitionId === q.id) continue;
      if (q.unlockAfterIds?.some((id) => !completedQuestIds.includes(id)))
        continue;
      if (npcCooldowns[q.giverId] && npcCooldowns[q.giverId] > now) continue;
      // Only show first available quest per NPC
      if (!map[q.giverId]) {
        map[q.giverId] = q;
      }
    }
    return map;
  })();

  // Find the active quest definition
  const activeQuestDef = activeQuest
    ? (QUEST_DEFINITIONS.find((q) => q.id === activeQuest.definitionId) ?? null)
    : null;

  // Current objective
  const currentObjective =
    activeQuestDef && activeQuest
      ? (activeQuestDef.objectives[activeQuest.currentObjectiveIndex] ?? null)
      : null;

  // Resolve objective target position — for deliver objectives targeting an NPC,
  // use that NPC's live position from npcStore
  const objectiveTargetPos: Vec3 | null = (() => {
    if (!currentObjective) return null;
    if (currentObjective.targetPosition) return currentObjective.targetPosition;
    if (currentObjective.targetNPCId) {
      const npcState = npcStates.find(
        (n) => n.id === currentObjective.targetNPCId,
      );
      if (npcState) return npcState.position;
    }
    return null;
  })();

  // Show completion notification
  const showCompletion = useCallback(
    (reward: number) => {
      onQuestComplete?.(`+$${reward}`);
    },
    [onQuestComplete],
  );

  // Check objective completion — runs in useFrame via ref
  const playerPosRef = useRef(playerPosition);
  playerPosRef.current = playerPosition;

  useFrame((_, delta) => {
    lastCheckRef.current += delta;
    if (lastCheckRef.current < 0.1) return; // check at 10Hz
    lastCheckRef.current = 0;

    if (!activeQuest || !activeQuestDef || !currentObjective) return;

    const pp = playerPosRef.current;
    let completed = false;

    switch (currentObjective.type) {
      case "reach": {
        if (objectiveTargetPos && dist2D(pp, objectiveTargetPos) < 5) {
          completed = true;
        }
        break;
      }
      case "fetch": {
        if (objectiveTargetPos && dist2D(pp, objectiveTargetPos) < 2) {
          completed = true;
        }
        break;
      }
      case "deliver": {
        if (objectiveTargetPos && dist2D(pp, objectiveTargetPos) < 3) {
          completed = true;
        }
        break;
      }
      case "eliminate": {
        // For now: treat as reach — a full eliminate system would hook into weaponStore
        if (objectiveTargetPos && dist2D(pp, objectiveTargetPos) < 3) {
          completed = true;
        }
        break;
      }
    }

    if (!completed) return;

    const nextIndex = activeQuest.currentObjectiveIndex + 1;

    if (nextIndex >= activeQuestDef.objectives.length) {
      // All objectives done — complete quest
      const reward = activeQuestDef.reward;
      completeQuest(activeQuestDef.id);
      addCash(reward);
      showCompletion(reward);
      // Put NPC on cooldown for 60 seconds
      setNpcCooldowns((prev) => ({
        ...prev,
        [activeQuestDef.giverId]: Date.now() + 60_000,
      }));
    } else {
      // Advance to next objective
      const updated: ActiveQuest = {
        ...activeQuest,
        currentObjectiveIndex: nextIndex,
      };
      setActiveQuest(updated);
    }
  });

  // Expose available quest NPCs to NPCSystem via module-level ref
  _availableQuestsByNPC = availableQuestsByNPC;
  _onQuestInteractHandler = (npcId: string) => {
    const questDef = availableQuestsByNPC[npcId];
    if (!questDef) return;
    const npcDef = npcStates.find((n) => n.id === npcId);
    const npcName = npcDef?.name ?? npcId;
    onQuestDialogueChange({ questDef, npcId, npcName });
  };

  return (
    <>
      {/* Golden markers above quest-giver NPCs */}
      {Object.entries(availableQuestsByNPC).map(([npcId]) => {
        const npcState = npcStates.find((n) => n.id === npcId);
        if (!npcState) return null;
        return <QuestGiverMarker key={npcId} position={npcState.position} />;
      })}

      {/* Cyan objective marker in world */}
      {currentObjective && objectiveTargetPos && (
        <ObjectiveMarker position={objectiveTargetPos} />
      )}
    </>
  );
}

// ─── Module-level bridge so NPCSystem can query quest state without prop drilling ─

export let _availableQuestsByNPC: Record<string, QuestDefinition> = {};
export let _onQuestInteractHandler: ((npcId: string) => void) | null = null;

export function hasAvailableQuest(npcId: string): boolean {
  return !!_availableQuestsByNPC[npcId];
}

export function triggerQuestInteraction(npcId: string): boolean {
  if (!_availableQuestsByNPC[npcId]) return false;
  _onQuestInteractHandler?.(npcId);
  return true;
}

// ─── Quest Dialogue Overlay (DOM — used in GameCanvas) ───────────────────────

interface QuestDialogueOverlayProps {
  dialogue: QuestDialogue;
  onAccept: () => void;
  onDecline: () => void;
}

export function QuestDialogueOverlay({
  dialogue,
  onAccept,
  onDecline,
}: QuestDialogueOverlayProps) {
  const { questDef, npcName } = dialogue;

  return (
    <div
      data-ocid="quest.dialog"
      style={{
        position: "absolute",
        bottom: "120px",
        left: "50%",
        transform: "translateX(-50%)",
        width: "min(420px, 90vw)",
        background: "rgba(6,14,24,0.92)",
        border: "1px solid rgba(0,229,255,0.35)",
        borderRadius: "6px",
        padding: "20px 24px",
        boxShadow: "0 0 32px rgba(0,229,255,0.15), 0 8px 32px rgba(0,0,0,0.7)",
        backdropFilter: "blur(12px)",
        pointerEvents: "auto",
        zIndex: 200,
      }}
    >
      {/* NPC name header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          marginBottom: "12px",
        }}
      >
        <div
          style={{
            width: "6px",
            height: "6px",
            borderRadius: "50%",
            background: "#ffd700",
            boxShadow: "0 0 8px #ffd700",
            flexShrink: 0,
          }}
        />
        <span
          style={{
            fontFamily: "var(--font-mono, monospace)",
            fontSize: "11px",
            fontWeight: 700,
            letterSpacing: "0.14em",
            color: "#ffd700",
            textTransform: "uppercase",
          }}
        >
          {npcName}
        </span>
        <div
          style={{
            flex: 1,
            height: "1px",
            background: "rgba(255,215,0,0.25)",
          }}
        />
      </div>

      {/* Quest title */}
      <div
        style={{
          fontFamily: "var(--font-display, sans-serif)",
          fontSize: "17px",
          fontWeight: 700,
          color: "#ffffff",
          marginBottom: "8px",
          letterSpacing: "0.02em",
        }}
      >
        {questDef.title}
      </div>

      {/* Description */}
      <div
        style={{
          fontFamily: "var(--font-body, sans-serif)",
          fontSize: "13px",
          color: "rgba(200,220,235,0.82)",
          lineHeight: 1.55,
          marginBottom: "14px",
        }}
      >
        {questDef.description}
      </div>

      {/* Objectives */}
      <div style={{ marginBottom: "16px" }}>
        <div
          style={{
            fontFamily: "var(--font-mono, monospace)",
            fontSize: "10px",
            fontWeight: 700,
            letterSpacing: "0.1em",
            color: "rgba(0,229,255,0.6)",
            textTransform: "uppercase",
            marginBottom: "6px",
          }}
        >
          Objectives
        </div>
        {questDef.objectives.map((obj) => (
          <div
            key={obj.id}
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "8px",
              marginBottom: "4px",
            }}
          >
            <span
              style={{
                color: "rgba(0,229,255,0.7)",
                marginTop: "1px",
                fontSize: "10px",
              }}
            >
              ▸
            </span>
            <span
              style={{
                fontFamily: "var(--font-body, sans-serif)",
                fontSize: "12px",
                color: "rgba(180,200,220,0.8)",
              }}
            >
              {obj.description}
            </span>
          </div>
        ))}
      </div>

      {/* Reward + buttons */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <span
            style={{
              fontFamily: "var(--font-mono, monospace)",
              fontSize: "11px",
              color: "rgba(255,255,255,0.45)",
              letterSpacing: "0.08em",
            }}
          >
            REWARD
          </span>
          <span
            style={{
              fontFamily: "var(--font-mono, monospace)",
              fontSize: "16px",
              fontWeight: 700,
              color: "#4cff91",
              textShadow: "0 0 10px rgba(76,255,145,0.5)",
            }}
          >
            ${questDef.reward}
          </span>
        </div>

        <div style={{ display: "flex", gap: "10px" }}>
          <button
            type="button"
            data-ocid="quest.cancel_button"
            onClick={onDecline}
            style={{
              fontFamily: "var(--font-mono, monospace)",
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: "rgba(255,255,255,0.45)",
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: "3px",
              padding: "7px 16px",
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.color =
                "rgba(255,255,255,0.75)";
              (e.currentTarget as HTMLButtonElement).style.background =
                "rgba(255,255,255,0.1)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.color =
                "rgba(255,255,255,0.45)";
              (e.currentTarget as HTMLButtonElement).style.background =
                "rgba(255,255,255,0.06)";
            }}
          >
            Decline
          </button>
          <button
            type="button"
            data-ocid="quest.confirm_button"
            onClick={onAccept}
            style={{
              fontFamily: "var(--font-mono, monospace)",
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: "#000000",
              background: "#ffd700",
              border: "1px solid rgba(255,215,0,0.8)",
              borderRadius: "3px",
              padding: "7px 20px",
              cursor: "pointer",
              transition: "all 0.15s ease",
              boxShadow: "0 0 14px rgba(255,215,0,0.35)",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background =
                "#ffe44d";
              (e.currentTarget as HTMLButtonElement).style.boxShadow =
                "0 0 20px rgba(255,215,0,0.55)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background =
                "#ffd700";
              (e.currentTarget as HTMLButtonElement).style.boxShadow =
                "0 0 14px rgba(255,215,0,0.35)";
            }}
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Quest Completion Banner ──────────────────────────────────────────────────

interface QuestCompletionBannerProps {
  text: string;
}

export function QuestCompletionBanner({ text }: QuestCompletionBannerProps) {
  return (
    <div
      data-ocid="quest.success_state"
      style={{
        position: "absolute",
        top: "30%",
        left: "50%",
        transform: "translateX(-50%)",
        background: "rgba(4,20,12,0.92)",
        border: "1px solid rgba(76,255,145,0.45)",
        borderRadius: "6px",
        padding: "14px 32px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "6px",
        boxShadow: "0 0 40px rgba(76,255,145,0.2)",
        backdropFilter: "blur(10px)",
        pointerEvents: "none",
        zIndex: 300,
        animation: "questComplete 0.3s ease-out",
      }}
    >
      <div
        style={{
          fontFamily: "var(--font-mono, monospace)",
          fontSize: "10px",
          fontWeight: 700,
          letterSpacing: "0.2em",
          color: "rgba(76,255,145,0.7)",
          textTransform: "uppercase",
        }}
      >
        Quest Complete
      </div>
      <div
        style={{
          fontFamily: "var(--font-mono, monospace)",
          fontSize: "22px",
          fontWeight: 700,
          color: "#4cff91",
          textShadow: "0 0 20px rgba(76,255,145,0.6)",
          letterSpacing: "0.04em",
        }}
      >
        {text}
      </div>
    </div>
  );
}

// ─── Active Quest HUD strip ───────────────────────────────────────────────────

interface ActiveQuestHUDProps {
  quest: ActiveQuest;
}

export function ActiveQuestHUD({ quest }: ActiveQuestHUDProps) {
  const questDef = QUEST_DEFINITIONS.find((q) => q.id === quest.definitionId);
  if (!questDef) return null;
  const obj = questDef.objectives[quest.currentObjectiveIndex];
  if (!obj) return null;

  return (
    <div
      data-ocid="quest.panel"
      style={{
        position: "absolute",
        top: "80px",
        right: "16px",
        width: "220px",
        background: "rgba(6,14,24,0.82)",
        border: "1px solid rgba(0,229,255,0.2)",
        borderRadius: "4px",
        padding: "10px 14px",
        backdropFilter: "blur(8px)",
        boxShadow: "0 0 20px rgba(0,229,255,0.08)",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          fontFamily: "var(--font-mono, monospace)",
          fontSize: "9px",
          fontWeight: 700,
          letterSpacing: "0.12em",
          color: "rgba(0,229,255,0.5)",
          textTransform: "uppercase",
          marginBottom: "5px",
        }}
      >
        Active Quest
      </div>
      <div
        style={{
          fontFamily: "var(--font-display, sans-serif)",
          fontSize: "13px",
          fontWeight: 700,
          color: "#ffffff",
          marginBottom: "7px",
          letterSpacing: "0.01em",
        }}
      >
        {questDef.title}
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: "6px",
        }}
      >
        <span
          style={{
            color: "#00e5ff",
            fontSize: "9px",
            marginTop: "2px",
            flexShrink: 0,
          }}
        >
          ▸
        </span>
        <span
          style={{
            fontFamily: "var(--font-body, sans-serif)",
            fontSize: "11px",
            color: "rgba(180,210,230,0.8)",
            lineHeight: 1.45,
          }}
        >
          {obj.description}
        </span>
      </div>
      <div
        style={{
          marginTop: "8px",
          fontFamily: "var(--font-mono, monospace)",
          fontSize: "10px",
          color: "rgba(255,255,255,0.25)",
        }}
      >
        {quest.currentObjectiveIndex + 1} / {questDef.objectives.length}
      </div>
    </div>
  );
}
