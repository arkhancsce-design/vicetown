import { useGameStore } from "../../store/gameStore";
import { useNPCStore } from "../../store/npcStore";
import type { NPCState, Vec3 } from "../../types/game";
import { DialoguePopup } from "../HUD/DialoguePopup";
import { GameTitle } from "../HUD/GameTitle";
import { HealthStaminaBar } from "../HUD/HealthStaminaBar";
import { InteractionTooltip } from "../HUD/InteractionTooltip";
import { Minimap } from "../HUD/Minimap";

interface HUDProps {
  nearbyObjectLabel?: string | null;
  playerPosition?: Vec3;
  npcPositions?: NPCState[];
}

const DEFAULT_POSITION: Vec3 = { x: 0, y: 2, z: 0 };

export function HUD({
  nearbyObjectLabel = null,
  playerPosition,
  npcPositions,
}: HUDProps) {
  const storePosition = useGameStore((s) => s.playerPosition);
  const storeYaw = useGameStore((s) => s.playerYaw);
  const storeNPCs = useNPCStore((s) => s.npcs);
  const resetPlayer = useGameStore((s) => s.resetPlayer);

  const resolvedPosition = playerPosition ?? storePosition ?? DEFAULT_POSITION;
  const resolvedNPCs = npcPositions ?? storeNPCs;

  return (
    <>
      {/* Full-screen pointer-events-none container */}
      <div
        data-ocid="hud.root"
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          overflow: "hidden",
        }}
      >
        {/* Stats: top-left */}
        <HealthStaminaBar />

        {/* Title + day/night: below stats on left */}
        <GameTitle />

        {/* Minimap: top-right */}
        <Minimap
          playerPosition={resolvedPosition}
          playerYaw={storeYaw}
          npcPositions={resolvedNPCs}
        />

        {/* Interaction tooltip: bottom-center */}
        <InteractionTooltip nearbyObjectLabel={nearbyObjectLabel} />

        {/* Controls hint: very bottom */}
        <div
          data-ocid="hud.controls_hint"
          style={{
            position: "absolute",
            bottom: "16px",
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            alignItems: "center",
            gap: "16px",
            padding: "6px 16px",
            background: "rgba(0,0,0,0.65)",
            border: "1px solid rgba(255,255,255,0.07)",
            borderRadius: "3px",
            backdropFilter: "blur(6px)",
            whiteSpace: "nowrap",
          }}
        >
          {(
            [
              ["WASD", "move"],
              ["SHIFT", "run"],
              ["SPACE", "jump"],
              ["E", "interact"],
              ["CLICK", "look"],
            ] as [string, string][]
          ).map(([key, label]) => (
            <span
              key={key}
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "10px",
                color: "rgba(255,255,255,0.4)",
                display: "flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <kbd
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "10px",
                  color: "rgba(255,255,255,0.85)",
                  background: "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  borderRadius: "2px",
                  padding: "0px 4px",
                }}
              >
                {key}
              </kbd>
              {label}
            </span>
          ))}
        </div>

        {/* Crosshair */}
        <div
          data-ocid="hud.crosshair"
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <div style={{ position: "relative", width: "16px", height: "16px" }}>
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: "50%",
                height: "1px",
                background: "rgba(0,229,255,0.55)",
                transform: "translateY(-50%)",
              }}
            />
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: "50%",
                width: "1px",
                background: "rgba(0,229,255,0.55)",
                transform: "translateX(-50%)",
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                margin: "auto",
                width: "3px",
                height: "3px",
                borderRadius: "50%",
                background: "rgba(0,229,255,0.85)",
              }}
            />
          </div>
        </div>

        {/* Dialogue popup (pointer-events re-enabled internally) */}
        <DialoguePopup />

        {/* Respawn button — bottom-right corner */}
        <button
          type="button"
          onClick={resetPlayer}
          data-ocid="hud.reset_button"
          style={{
            position: "absolute",
            bottom: "16px",
            right: "16px",
            fontFamily: "var(--font-mono)",
            fontSize: "10px",
            color: "rgba(255,80,80,0.7)",
            background: "rgba(0,0,0,0.65)",
            border: "1px solid rgba(255,80,80,0.3)",
            borderRadius: "3px",
            padding: "4px 10px",
            cursor: "pointer",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            backdropFilter: "blur(6px)",
            pointerEvents: "auto",
            transition: "all 0.15s ease",
          }}
          onMouseEnter={(e) => {
            const btn = e.currentTarget as HTMLButtonElement;
            btn.style.color = "rgba(255,80,80,1)";
            btn.style.background = "rgba(255,80,80,0.1)";
            btn.style.borderColor = "rgba(255,80,80,0.6)";
          }}
          onMouseLeave={(e) => {
            const btn = e.currentTarget as HTMLButtonElement;
            btn.style.color = "rgba(255,80,80,0.7)";
            btn.style.background = "rgba(0,0,0,0.65)";
            btn.style.borderColor = "rgba(255,80,80,0.3)";
          }}
        >
          ⚡ Respawn
        </button>

        {/* Caffeine attribution — absolute bottom-center */}
        <div
          style={{
            position: "absolute",
            bottom: "4px",
            left: "50%",
            transform: "translateX(-50%)",
            fontFamily: "var(--font-mono)",
            fontSize: "10px",
            color: "rgba(255,255,255,0.4)",
            pointerEvents: "none",
            whiteSpace: "nowrap",
            letterSpacing: "0.05em",
          }}
        >
          Built on Caffeine
        </div>
      </div>
    </>
  );
}
