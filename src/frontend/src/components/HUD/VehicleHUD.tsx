import { useGameStore } from "../../store/gameStore";
import { useVehicleStore } from "../../store/vehicleStore";

function HealthBar({ value, max }: { value: number; max: number }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const color = pct > 60 ? "#4ade80" : pct > 30 ? "#fbbf24" : "#ef4444";

  return (
    <div
      style={{
        width: "100%",
        height: "8px",
        borderRadius: "2px",
        background: "rgba(255,255,255,0.08)",
        overflow: "hidden",
        border: "1px solid rgba(255,255,255,0.1)",
      }}
    >
      <div
        style={{
          height: "100%",
          width: `${pct}%`,
          background: color,
          boxShadow: `0 0 6px ${color}80`,
          transition: "width 0.3s ease, background 0.3s ease",
          borderRadius: "2px",
        }}
      />
    </div>
  );
}

function DamageIcon({ health }: { health: number }) {
  if (health > 60) {
    return (
      <span style={{ fontSize: "16px", filter: "hue-rotate(0deg)" }}>🚗</span>
    );
  }
  if (health > 30) {
    return <span style={{ fontSize: "16px" }}>🔶</span>;
  }
  return (
    <span
      style={{
        fontSize: "16px",
        animation: "wanted-dot-blink 0.6s ease-in-out infinite",
      }}
    >
      💥
    </span>
  );
}

export function VehicleHUD() {
  const isInVehicle = useGameStore((s) => s.isInVehicle);
  const weather = useGameStore((s) => s.weather);
  const getDriverVehicle = useVehicleStore((s) => s.getDriverVehicle);

  if (!isInVehicle) return null;

  const vehicle = getDriverVehicle();
  if (!vehicle) return null;

  // Fake a speed based on vehicle class
  const CLASS_SPEED_LABELS: Record<string, number> = {
    sports: 140,
    suv: 90,
    motorcycle: 160,
    truck: 70,
    emergency: 110,
  };
  const topSpeed = CLASS_SPEED_LABELS[vehicle.class] ?? 100;
  const displaySpeed = Math.round(topSpeed * 0.55 + Math.random() * 5);

  return (
    <div
      data-ocid="hud.vehicle_panel"
      style={{
        position: "absolute",
        bottom: "72px",
        left: "16px",
        padding: "10px 14px",
        background: "rgba(0,0,0,0.72)",
        border: "1px solid rgba(251,191,36,0.35)",
        borderRadius: "3px",
        backdropFilter: "blur(8px)",
        boxShadow: "0 0 14px rgba(251,191,36,0.08)",
        minWidth: "170px",
      }}
    >
      {/* Header row */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "8px",
        }}
      >
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "9px",
            letterSpacing: "0.14em",
            color: "rgba(251,191,36,0.75)",
            textTransform: "uppercase",
          }}
        >
          {vehicle.class.toUpperCase()}
        </span>
        <DamageIcon health={vehicle.health} />
      </div>

      {/* Speedometer */}
      <div
        data-ocid="hud.vehicle_speed"
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: "4px",
          marginBottom: "10px",
        }}
      >
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "32px",
            fontWeight: 700,
            color: "#fbbf24",
            textShadow: "0 0 12px rgba(251,191,36,0.5)",
            lineHeight: 1,
            letterSpacing: "-0.02em",
          }}
        >
          {displaySpeed}
        </span>
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "10px",
            color: "rgba(251,191,36,0.55)",
            letterSpacing: "0.1em",
            paddingBottom: "4px",
          }}
        >
          km/h
        </span>
      </div>

      {/* Vehicle health bar */}
      <div style={{ marginBottom: "4px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: "3px",
          }}
        >
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "8px",
              letterSpacing: "0.1em",
              color: "rgba(255,255,255,0.35)",
            }}
          >
            HULL
          </span>
          <span
            data-ocid="hud.vehicle_health"
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "9px",
              color: "rgba(255,255,255,0.6)",
            }}
          >
            {Math.round(vehicle.health)}%
          </span>
        </div>
        <HealthBar value={vehicle.health} max={100} />
      </div>

      {/* Wet roads warning */}
      {weather === "rain" && (
        <div
          data-ocid="hud.vehicle_wet_warning"
          style={{
            marginTop: "8px",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            padding: "4px 7px",
            background: "rgba(251,191,36,0.12)",
            border: "1px solid rgba(251,191,36,0.4)",
            borderRadius: "2px",
          }}
        >
          <span style={{ fontSize: "10px" }}>⚠</span>
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "9px",
              color: "#fbbf24",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              animation: "neon-pulse 1.5s ease-in-out infinite",
            }}
          >
            WET ROADS
          </span>
        </div>
      )}

      {/* Controls hint */}
      <div
        style={{
          marginTop: "8px",
          fontFamily: "var(--font-mono)",
          fontSize: "8px",
          color: "rgba(255,255,255,0.2)",
          letterSpacing: "0.06em",
          textAlign: "center",
        }}
      >
        WASD DRIVE · E EXIT
      </div>
    </div>
  );
}
