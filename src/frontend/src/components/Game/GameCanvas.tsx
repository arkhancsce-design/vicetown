import { Physics } from "@react-three/cannon";
import { Canvas } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useGameStore } from "../../store/gameStore";
import type { GarageVehicle, Vec3 } from "../../types/game";
import { GarageMenu } from "../HUD/GarageMenu";
import { WardrobeMenu } from "../HUD/WardrobeMenu";
import GarageSystem from "./GarageSystem";
import { HUD } from "./HUD";
import {
  InteriorSystem,
  _interiorInteractHandler,
  _worldInteractHandler,
} from "./InteriorSystem";
import { Lights } from "./Lights";
import { NPCSystem } from "./NPCSystem";
import { Player } from "./Player";
import { PlayerMesh } from "./PlayerMesh";
import { PoliceSystem } from "./PoliceSystem";
import {
  ActiveQuestHUD,
  QuestCompletionBanner,
  QuestDialogueOverlay,
  QuestSystem,
} from "./QuestSystem";
import type { QuestDialogue } from "./QuestSystem";
import { World } from "./World";

// Safehouse interaction IDs — these map to INTERACTIVE_OBJECTS or to the
// SAFEHOUSE_POSITIONS interactable labels spawned in World
const SAFEHOUSE_INTERACTION_LABELS = ["Enter Safehouse", "Safehouse"];

function FallbackScene() {
  return (
    <mesh>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#00e5ff" />
    </mesh>
  );
}

export function GameCanvas() {
  const isDay = useGameStore((s) => s.isDay);
  const isInVehicle = useGameStore((s) => s.isInVehicle);
  const currentInterior = useGameStore((s) => s.currentInterior);
  const activeQuest = useGameStore((s) => s.activeQuest);
  const setActiveQuest = useGameStore((s) => s.setActiveQuest);

  const fogColor = isDay ? "#8ab8d4" : "#0a0a1a";
  const fogNear = 60;
  const fogFar = 200;

  // Nearby interactable label — lifted from World / InteriorSystem → HUD
  const [nearbyObjectLabel, setNearbyObjectLabel] = useState<string | null>(
    null,
  );
  const nearbyObjectLabelRef = useRef<string | null>(null);

  // Player position for minimap + PlayerMesh — lifted from Player
  const [playerPosition, setPlayerPosition] = useState<Vec3>({
    x: 0,
    y: 2,
    z: 0,
  });
  const playerPositionRef = useRef<Vec3>({ x: 0, y: 2, z: 0 });

  // Player yaw for PlayerMesh orientation
  const [playerYaw, setPlayerYaw] = useState(0);
  const playerYawRef = useRef(0);

  // Wardrobe overlay state
  const [isWardrobeOpen, setIsWardrobeOpen] = useState(false);

  // Garage overlay state
  const [isGarageOpen, setIsGarageOpen] = useState(false);

  // Summon ref — GarageSystem registers the handler; GarageMenu calls it
  const summonVehicleRef = useRef<((v: GarageVehicle) => void) | null>(null);

  // Quest dialogue state — lifted from QuestSystem
  const [questDialogue, setQuestDialogue] = useState<QuestDialogue | null>(
    null,
  );

  // Quest completion notification
  const [completionText, setCompletionText] = useState<string | null>(null);
  const completionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Pointer lock state for overlay hint
  const [isPointerLocked, setIsPointerLocked] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const onLockChange = () => {
      setIsPointerLocked(document.pointerLockElement !== null);
    };
    document.addEventListener("pointerlockchange", onLockChange);
    return () =>
      document.removeEventListener("pointerlockchange", onLockChange);
  }, []);

  // Open wardrobe — release pointer lock
  const openWardrobe = useCallback(() => {
    setIsWardrobeOpen(true);
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
  }, []);

  // Close wardrobe — re-acquire pointer lock on canvas click
  const closeWardrobe = useCallback(() => {
    setIsWardrobeOpen(false);
    // After closing, we don't force pointer lock — user must click canvas to
    // re-acquire (same pattern as initial game start)
  }, []);

  // Open / close garage
  const openGarage = useCallback(() => {
    setIsGarageOpen(true);
    if (document.pointerLockElement) document.exitPointerLock();
  }, []);

  const closeGarage = useCallback(() => setIsGarageOpen(false), []);

  // ESC closes wardrobe if open (before pointer-lock ESC is handled)
  useEffect(() => {
    if (!isWardrobeOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        closeWardrobe();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isWardrobeOpen, closeWardrobe]);

  // Handler for World/InteriorSystem → nearbyObjectLabel
  const handleInteractableNear = useCallback(
    (_id: string | null, label: string | null) => {
      nearbyObjectLabelRef.current = label;
      setNearbyObjectLabel(label);
    },
    [],
  );

  // Handler for InteriorSystem → nearbyObjectLabel (same signature)
  const handleInteriorInteractableChange = useCallback(
    (_id: string | null, label: string | null) => {
      nearbyObjectLabelRef.current = label;
      setNearbyObjectLabel(label);
    },
    [],
  );

  // Handler for Player E key — routes to InteriorSystem or safehouse/world
  const handleInteract = useCallback(() => {
    const label = nearbyObjectLabelRef.current;

    // If we're inside an interior, delegate to the interior handler
    if (currentInterior) {
      _interiorInteractHandler?.(label);
      return;
    }

    // Check if near an interior door (InteriorSystem will have set the label)
    if (label?.includes("[E]") && label.includes("Enter")) {
      _worldInteractHandler?.(label);
      return;
    }

    // Fallback: legacy safehouse check
    if (label && SAFEHOUSE_INTERACTION_LABELS.some((s) => label.includes(s))) {
      openWardrobe();
    }
  }, [openWardrobe, currentInterior]);

  // Summon vehicle — called by GarageMenu, routed through GarageSystem ref
  const handleSummonVehicle = useCallback(
    (vehicle: GarageVehicle) => {
      summonVehicleRef.current?.(vehicle);
      closeGarage();
    },
    [closeGarage],
  );

  // Position/yaw update from Player
  const handlePositionUpdate = useCallback((pos: Vec3) => {
    playerPositionRef.current = pos;
    setPlayerPosition(pos);
  }, []);

  const handleYawUpdate = useCallback((yaw: number) => {
    playerYawRef.current = yaw;
    setPlayerYaw(yaw);
  }, []);

  // Determine if we're in an interior for camera mode hint
  const isInsideInterior = currentInterior !== null;

  // Quest dialogue handlers
  const handleQuestDialogueChange = useCallback(
    (dialogue: QuestDialogue | null) => {
      setQuestDialogue(dialogue);
      if (dialogue && document.pointerLockElement) {
        document.exitPointerLock();
      }
    },
    [],
  );

  const handleQuestAccept = useCallback(() => {
    if (!questDialogue) return;
    setActiveQuest({
      definitionId: questDialogue.questDef.id,
      status: "active",
      startedAt: Date.now(),
      currentObjectiveIndex: 0,
    });
    setQuestDialogue(null);
  }, [questDialogue, setActiveQuest]);

  const handleQuestDecline = useCallback(() => setQuestDialogue(null), []);

  const handleQuestComplete = useCallback((rewardText: string) => {
    setCompletionText(rewardText);
    if (completionTimerRef.current) clearTimeout(completionTimerRef.current);
    completionTimerRef.current = setTimeout(
      () => setCompletionText(null),
      3000,
    );
  }, []);

  useEffect(() => {
    return () => {
      if (completionTimerRef.current) clearTimeout(completionTimerRef.current);
    };
  }, []);

  // ESC closes quest dialogue
  useEffect(() => {
    if (!questDialogue) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") setQuestDialogue(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [questDialogue]);

  return (
    <div style={{ position: "relative", width: "100vw", height: "100vh" }}>
      <Canvas
        shadows
        camera={{ fov: isInsideInterior ? 65 : 75, near: 0.1, far: 500 }}
        style={{ width: "100vw", height: "100vh" }}
        gl={{ antialias: true }}
        data-ocid="game.canvas_target"
        onCreated={({ gl }) => {
          canvasRef.current = gl.domElement;
        }}
      >
        <fog attach="fog" args={[fogColor, fogNear, fogFar]} />

        <Physics
          gravity={[0, -20, 0]}
          defaultContactMaterial={{ restitution: 0.1, friction: 0.8 }}
          broadphase="SAP"
          allowSleep
        >
          <Suspense fallback={<FallbackScene />}>
            <Lights isDay={isDay} />

            {/* World is always present — interior rooms are at y:+200 so no conflict */}
            <World isDay={isDay} onInteractableNear={handleInteractableNear} />

            {/* Interior system — door markers + interior rooms */}
            <InteriorSystem
              playerPosition={playerPosition}
              onInteractableChange={handleInteriorInteractableChange}
              onOpenWardrobe={openWardrobe}
            />

            <Player
              onPositionUpdate={handlePositionUpdate}
              onYawUpdate={handleYawUpdate}
              onInteract={handleInteract}
            />
            <PlayerMesh
              playerPosition={playerPosition}
              playerYaw={playerYaw}
              isInVehicle={isInVehicle}
            />
            <NPCSystem />
            <PoliceSystem />
            <GarageSystem
              playerPosition={playerPosition}
              onOpenGarage={openGarage}
              onSummonRef={summonVehicleRef}
            />
            <QuestSystem
              playerPosition={playerPosition}
              onQuestDialogueChange={handleQuestDialogueChange}
              onQuestComplete={handleQuestComplete}
            />
          </Suspense>
        </Physics>
      </Canvas>

      {/* HUD overlay — outside Canvas so it's a normal DOM element */}
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <HUD
          nearbyObjectLabel={nearbyObjectLabel}
          playerPosition={playerPosition}
        />
        {/* Active quest tracker (top-right) */}
        {activeQuest && <ActiveQuestHUD quest={activeQuest} />}
        {/* Quest completion banner */}
        {completionText && <QuestCompletionBanner text={completionText} />}
      </div>

      {/* Quest dialogue overlay — needs pointer events */}
      {questDialogue && (
        <QuestDialogueOverlay
          dialogue={questDialogue}
          onAccept={handleQuestAccept}
          onDecline={handleQuestDecline}
        />
      )}

      {/* Interior indicator badge */}
      {isInsideInterior && (
        <div
          data-ocid="hud.interior_indicator"
          style={{
            position: "absolute",
            top: "16px",
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(0,10,20,0.75)",
            backdropFilter: "blur(6px)",
            border: "1px solid rgba(0,229,255,0.35)",
            borderRadius: "6px",
            padding: "4px 16px",
            fontFamily: "var(--font-mono)",
            fontSize: "11px",
            color: "#00e5ff",
            letterSpacing: "0.15em",
            pointerEvents: "none",
            textTransform: "uppercase",
          }}
        >
          {currentInterior?.type ?? "interior"} · Press E at door to exit
        </div>
      )}

      {/* Wardrobe overlay */}
      <WardrobeMenu isOpen={isWardrobeOpen} onClose={closeWardrobe} />

      {/* Garage overlay */}
      <GarageMenu
        isOpen={isGarageOpen}
        onClose={closeGarage}
        onSummonVehicle={handleSummonVehicle}
      />

      {/* Pointer-lock overlay — shown when mouse is not captured and no overlay is open */}
      {!isPointerLocked &&
        !isWardrobeOpen &&
        !isGarageOpen &&
        !questDialogue && (
          <div
            data-ocid="hud.lock_overlay"
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(10,10,26,0.78)",
              backdropFilter: "blur(8px)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              pointerEvents: "none",
            }}
          >
            <p
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "28px",
                fontWeight: 700,
                color: "#00e5ff",
                textShadow: "0 0 24px rgba(0,229,255,0.7)",
                letterSpacing: "0.25em",
                margin: 0,
              }}
            >
              METROPOLIS
            </p>
            <p
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "13px",
                color: "rgba(255,255,255,0.5)",
                marginTop: "12px",
                letterSpacing: "0.1em",
              }}
            >
              Click anywhere to capture mouse · ESC to release
            </p>
          </div>
        )}
    </div>
  );
}
