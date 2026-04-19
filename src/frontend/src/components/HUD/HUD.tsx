import { useGameStore } from "../../store/gameStore";
import type { NPCState } from "../../types/game";
import { CashHUD } from "./CashHUD";
import { DialoguePopup } from "./DialoguePopup";
import { GameTitle } from "./GameTitle";
import { HealthStaminaBar } from "./HealthStaminaBar";
import { InteractionTooltip } from "./InteractionTooltip";
import { Minimap } from "./Minimap";
import { QuestHUD } from "./QuestHUD";
import { VehicleHUD } from "./VehicleHUD";
import { WantedHUD } from "./WantedHUD";
import { WeaponHUD } from "./WeaponHUD";

interface HUDProps {
  playerPosition: { x: number; y: number; z: number };
  playerYaw: number;
  npcPositions: NPCState[];
  nearbyObjectLabel: string | null;
  onRespawn?: () => void;
}

export function HUD({
  playerPosition,
  playerYaw,
  npcPositions,
  nearbyObjectLabel,
  onRespawn,
}: HUDProps) {
  const health = useGameStore((s) => s.health);
  const isInVehicle = useGameStore((s) => s.isInVehicle);
  const activeQuest = useGameStore((s) => s.activeQuest);
  const isDead = health <= 0;

  return (
    <div
      data-ocid="hud.root"
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        zIndex: 10,
        overflow: "hidden",
      }}
    >
      {/* ── Top-left: Health & Stamina ───────────────────────────────────── */}
      <HealthStaminaBar />

      {/* ── Top-left: Game Title + controls ─────────────────────────────── */}
      <GameTitle />

      {/* ── Top-right: Minimap ───────────────────────────────────────────── */}
      <Minimap
        playerPosition={playerPosition}
        playerYaw={playerYaw}
        npcPositions={npcPositions}
      />

      {/* ── Top-right: Wanted HUD (below minimap) ───────────────────────── */}
      <WantedHUD />

      {/* ── Bottom-right: Cash HUD ───────────────────────────────────────── */}
      <CashHUD />

      {/* ── Quest HUD (compass, quest box, log) ─────────────────────────── */}
      <QuestHUD
        playerPosition={playerPosition}
        playerYaw={playerYaw}
        activeQuest={activeQuest}
      />

      {/* ── Bottom-left: Weapon HUD (on foot) ───────────────────────────── */}
      {!isInVehicle && <WeaponHUD />}

      {/* ── Bottom-left: Vehicle HUD (in vehicle) ───────────────────────── */}
      {isInVehicle && <VehicleHUD />}

      {/* ── Center: Crosshair ────────────────────────────────────────────── */}
      {!isDead && !isInVehicle && (
        <div
          data-ocid="hud.crosshair"
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: "16px",
            height: "16px",
            pointerEvents: "none",
          }}
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            role="img"
            aria-labelledby="crosshair-title"
            style={{ width: "16px", height: "16px" }}
          >
            <title id="crosshair-title">Crosshair</title>
            <line
              x1="8"
              y1="2"
              x2="8"
              y2="6"
              stroke="rgba(255,255,255,0.7)"
              strokeWidth="1.5"
            />
            <line
              x1="8"
              y1="10"
              x2="8"
              y2="14"
              stroke="rgba(255,255,255,0.7)"
              strokeWidth="1.5"
            />
            <line
              x1="2"
              y1="8"
              x2="6"
              y2="8"
              stroke="rgba(255,255,255,0.7)"
              strokeWidth="1.5"
            />
            <line
              x1="10"
              y1="8"
              x2="14"
              y2="8"
              stroke="rgba(255,255,255,0.7)"
              strokeWidth="1.5"
            />
            <circle cx="8" cy="8" r="1" fill="rgba(255,255,255,0.9)" />
          </svg>
        </div>
      )}

      {/* ── Bottom-center: Interaction tooltip ──────────────────────────── */}
      <InteractionTooltip nearbyObjectLabel={nearbyObjectLabel} />

      {/* ── Center-upper: Dialogue popup ─────────────────────────────────── */}
      <DialoguePopup />

      {/* ── Bottom-center: Controls hint ─────────────────────────────────── */}
      <div
        data-ocid="hud.controls_hint"
        style={{
          position: "absolute",
          bottom: "16px",
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          gap: "16px",
          padding: "6px 14px",
          background: "rgba(0,0,0,0.55)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: "3px",
          backdropFilter: "blur(4px)",
          flexWrap: "wrap",
          justifyContent: "center",
          pointerEvents: "none",
        }}
      >
        {isInVehicle ? (
          <>
            {[
              ["WASD", "Drive"],
              ["E", "Exit vehicle"],
              ["SPACE", "Handbrake"],
            ].map(([key, label]) => (
              <ControlHint key={key} keyLabel={key} actionLabel={label} />
            ))}
          </>
        ) : (
          <>
            {[
              ["WASD", "Move"],
              ["SHIFT", "Sprint"],
              ["SPACE", "Jump"],
              ["E", "Interact"],
              ["1–4", "Equip weapon"],
              ["CLICK", "Fire"],
            ].map(([key, label]) => (
              <ControlHint key={key} keyLabel={key} actionLabel={label} />
            ))}
          </>
        )}
      </div>

      {/* ── Bottom-right: Respawn button ─────────────────────────────────── */}
      {isDead && onRespawn && (
        <div
          data-ocid="hud.respawn_panel"
          style={{
            position: "absolute",
            bottom: "80px",
            right: "16px",
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: "10px",
            pointerEvents: "auto",
          }}
        >
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "18px",
              color: "#ef4444",
              letterSpacing: "0.1em",
              textShadow: "0 0 20px rgba(239,68,68,0.6)",
              animation: "neon-pulse 1.5s ease-in-out infinite",
            }}
          >
            YOU DIED
          </div>
          <button
            type="button"
            onClick={onRespawn}
            data-ocid="hud.respawn_button"
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "0.12em",
              color: "#ffffff",
              background: "rgba(239,68,68,0.2)",
              border: "1px solid rgba(239,68,68,0.7)",
              borderRadius: "3px",
              padding: "8px 20px",
              cursor: "pointer",
              transition: "all 0.15s ease",
              pointerEvents: "auto",
            }}
            onMouseEnter={(e) => {
              const btn = e.currentTarget as HTMLButtonElement;
              btn.style.background = "rgba(239,68,68,0.4)";
              btn.style.boxShadow = "0 0 16px rgba(239,68,68,0.4)";
            }}
            onMouseLeave={(e) => {
              const btn = e.currentTarget as HTMLButtonElement;
              btn.style.background = "rgba(239,68,68,0.2)";
              btn.style.boxShadow = "none";
            }}
          >
            RESPAWN
          </button>
        </div>
      )}
    </div>
  );
}

function ControlHint({
  keyLabel,
  actionLabel,
}: {
  keyLabel: string;
  actionLabel: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "4px",
      }}
    >
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          minWidth: "22px",
          height: "18px",
          padding: "0 4px",
          border: "1px solid rgba(255,255,255,0.3)",
          borderRadius: "2px",
          background: "rgba(255,255,255,0.07)",
          fontFamily: "var(--font-mono)",
          fontSize: "9px",
          fontWeight: 700,
          color: "rgba(255,255,255,0.75)",
          letterSpacing: "0.04em",
        }}
      >
        {keyLabel}
      </span>
      <span
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: "9px",
          color: "rgba(255,255,255,0.35)",
          letterSpacing: "0.04em",
        }}
      >
        {actionLabel}
      </span>
    </div>
  );
}
