import {
  PLAYER_MAX_HEALTH,
  PLAYER_MAX_STAMINA,
} from "../../constants/worldConfig";
import { useGameStore } from "../../store/gameStore";

interface StatBarProps {
  value: number;
  max: number;
  label: string;
  gradientId: string;
  gradientColors: [string, string];
}

function StatBar({
  value,
  max,
  label,
  gradientId,
  gradientColors,
}: StatBarProps) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between items-center">
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "10px",
            letterSpacing: "0.12em",
            color: "rgba(255,255,255,0.55)",
            textTransform: "uppercase",
          }}
        >
          {label}
        </span>
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "11px",
            color: "#ffffff",
          }}
        >
          {Math.round(value)} / {max}
        </span>
      </div>
      <div
        style={{
          width: "180px",
          height: "14px",
          borderRadius: "3px",
          background: "rgba(0,0,0,0.6)",
          overflow: "hidden",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <svg
          width="180"
          height="14"
          style={{ display: "block" }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={gradientColors[0]} />
              <stop offset="100%" stopColor={gradientColors[1]} />
            </linearGradient>
          </defs>
          <rect
            x="0"
            y="0"
            width={`${pct * 1.8}`}
            height="14"
            fill={`url(#${gradientId})`}
            style={{ transition: "width 0.3s ease" }}
          />
        </svg>
      </div>
    </div>
  );
}

export function HealthStaminaBar() {
  const health = useGameStore((s) => s.health);
  const stamina = useGameStore((s) => s.stamina);

  return (
    <div
      data-ocid="hud.stats_panel"
      style={{
        position: "absolute",
        top: "16px",
        left: "16px",
        padding: "10px",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        background: "rgba(0,0,0,0.72)",
        border: "1px solid rgba(0,229,255,0.35)",
        borderRadius: "3px",
        backdropFilter: "blur(8px)",
        boxShadow:
          "0 0 12px rgba(0,229,255,0.08), inset 0 0 0 1px rgba(0,229,255,0.05)",
      }}
    >
      <StatBar
        value={health}
        max={PLAYER_MAX_HEALTH}
        label="HP"
        gradientId="hp-gradient"
        gradientColors={["#ef4444", "#dc2626"]}
      />
      <StatBar
        value={stamina}
        max={PLAYER_MAX_STAMINA}
        label="SP"
        gradientId="sp-gradient"
        gradientColors={["#f59e0b", "#d97706"]}
      />
    </div>
  );
}
