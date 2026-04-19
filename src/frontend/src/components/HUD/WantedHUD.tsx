import { useEffect, useRef } from "react";
import { useGameStore } from "../../store/gameStore";
import type { WantedLevel } from "../../types/game";

const STAR_SLOTS = ["star-1", "star-2", "star-3"] as const;

function StarIcon({ active, flash }: { active: boolean; flash: boolean }) {
  return (
    <span
      aria-hidden="true"
      style={{
        fontSize: "18px",
        lineHeight: 1,
        color: active ? "#fbbf24" : "rgba(255,255,255,0.18)",
        textShadow: active
          ? "0 0 8px rgba(251,191,36,0.8), 0 0 16px rgba(251,191,36,0.4)"
          : "none",
        animation: flash ? "wanted-flash 0.5s ease-in-out infinite" : "none",
        display: "inline-block",
        transition: "color 0.25s ease, text-shadow 0.25s ease",
      }}
    >
      ★
    </span>
  );
}

export function WantedHUD() {
  const wantedLevel = useGameStore((s) => s.wantedLevel) as WantedLevel;
  const prevLevelRef = useRef<WantedLevel>(wantedLevel);
  const flashRef = useRef(false);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Track level increases to trigger flash
  useEffect(() => {
    if (wantedLevel > prevLevelRef.current) {
      flashRef.current = true;
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      flashTimerRef.current = setTimeout(() => {
        flashRef.current = false;
      }, 1500);
    }
    prevLevelRef.current = wantedLevel;
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, [wantedLevel]);

  const isWanted = wantedLevel > 0;

  return (
    <div
      data-ocid="hud.wanted_panel"
      style={{
        position: "absolute",
        top: "182px",
        right: "16px",
        padding: "8px 12px",
        background: "rgba(0,0,0,0.72)",
        border: isWanted
          ? "1px solid rgba(239,68,68,0.6)"
          : "1px solid rgba(0,229,255,0.25)",
        borderRadius: "3px",
        backdropFilter: "blur(8px)",
        boxShadow: isWanted
          ? "0 0 18px rgba(239,68,68,0.2)"
          : "0 0 8px rgba(0,0,0,0.3)",
        transition: "border-color 0.3s ease, box-shadow 0.3s ease",
        minWidth: "120px",
      }}
    >
      {/* WANTED / CLEAN label */}
      <div
        data-ocid="hud.wanted_status"
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: "9px",
          letterSpacing: "0.18em",
          textTransform: "uppercase",
          color: isWanted ? "#ef4444" : "rgba(255,255,255,0.28)",
          textShadow: isWanted
            ? "0 0 8px rgba(239,68,68,0.7), 0 0 16px rgba(239,68,68,0.3)"
            : "none",
          animation: isWanted
            ? "wanted-glow-pulse 1.4s ease-in-out infinite"
            : "none",
          marginBottom: "6px",
          display: "flex",
          alignItems: "center",
          gap: "5px",
        }}
      >
        {isWanted && (
          <span
            style={{
              display: "inline-block",
              width: "6px",
              height: "6px",
              borderRadius: "50%",
              background: "#ef4444",
              boxShadow: "0 0 6px rgba(239,68,68,0.8)",
              animation: "wanted-dot-blink 0.8s ease-in-out infinite",
              flexShrink: 0,
            }}
          />
        )}
        {isWanted ? "WANTED" : "CLEAN"}
      </div>

      {/* Stars */}
      <div
        data-ocid="hud.wanted_stars"
        style={{ display: "flex", gap: "4px", alignItems: "center" }}
      >
        {STAR_SLOTS.map((slotId, i) => (
          <StarIcon
            key={slotId}
            active={i < wantedLevel}
            flash={flashRef.current && i < wantedLevel}
          />
        ))}
      </div>

      {/* Tier label */}
      {isWanted && (
        <div
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "8px",
            color: "rgba(239,68,68,0.7)",
            letterSpacing: "0.1em",
            marginTop: "4px",
          }}
        >
          {wantedLevel === 1 && "PATROL ALERT"}
          {wantedLevel === 2 && "PURSUIT ACTIVE"}
          {wantedLevel === 3 && "TACTICAL UNIT"}
        </div>
      )}
    </div>
  );
}
