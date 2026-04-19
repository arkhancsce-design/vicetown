import { DISTRICT_CONFIGS } from "../../constants/worldConfig";
import { useGameStore } from "../../store/gameStore";

export function GameTitle() {
  const isDay = useGameStore((s) => s.isDay);
  const toggleDayNight = useGameStore((s) => s.toggleDayNight);
  const weather = useGameStore((s) => s.weather);
  const setWeather = useGameStore((s) => s.setWeather);
  const activeDistrict = useGameStore((s) => s.activeDistrict);

  const districtLabel = activeDistrict
    ? (DISTRICT_CONFIGS[activeDistrict]?.label ?? null)
    : null;

  const weatherLabel = weather === "rain" ? "Rain" : "Clear";

  return (
    <div
      data-ocid="hud.title_panel"
      style={{
        position: "absolute",
        top: "126px",
        left: "16px",
        display: "flex",
        flexDirection: "column",
        gap: "6px",
        padding: "10px 12px",
        background: "rgba(0,0,0,0.72)",
        border: "1px solid rgba(0,229,255,0.3)",
        borderRadius: "3px",
        backdropFilter: "blur(8px)",
        boxShadow: "0 0 12px rgba(0,229,255,0.07)",
      }}
    >
      {/* Title + district breadcrumb */}
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: "6px",
          flexWrap: "wrap",
        }}
      >
        <div
          data-ocid="hud.game_title"
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "20px",
            fontWeight: 700,
            color: "#00e5ff",
            letterSpacing: "0.18em",
            textShadow:
              "0 0 16px rgba(0,229,255,0.6), 0 0 4px rgba(0,229,255,0.4)",
            lineHeight: 1,
          }}
        >
          METROPOLIS
        </div>
        {districtLabel && (
          <>
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "10px",
                color: "rgba(0,229,255,0.4)",
              }}
            >
              |
            </span>
            <span
              data-ocid="hud.active_district"
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "10px",
                color: "rgba(0,229,255,0.75)",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
              }}
            >
              {districtLabel} District
            </span>
          </>
        )}
        {weather === "rain" && (
          <>
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "10px",
                color: "rgba(0,229,255,0.4)",
              }}
            >
              |
            </span>
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "10px",
                color: "#60a5fa",
                letterSpacing: "0.1em",
              }}
            >
              🌧 Rain
            </span>
          </>
        )}
      </div>

      {/* Controls row */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          flexWrap: "wrap",
        }}
      >
        {/* Day/night indicator */}
        <span
          data-ocid="hud.day_night_indicator"
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "11px",
            color: isDay ? "#fbbf24" : "#60a5fa",
            letterSpacing: "0.1em",
            textShadow: isDay
              ? "0 0 8px rgba(251,191,36,0.5)"
              : "0 0 8px rgba(96,165,250,0.5)",
            display: "flex",
            alignItems: "center",
            gap: "5px",
          }}
        >
          <span style={{ fontSize: "8px" }}>◉</span>
          {isDay ? "DAY" : "NIGHT"}
        </span>

        {/* Day/night toggle */}
        <button
          type="button"
          onClick={toggleDayNight}
          data-ocid="hud.toggle_day_night"
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "10px",
            color: "rgba(0,229,255,0.8)",
            background: "rgba(0,229,255,0.06)",
            border: "1px solid rgba(0,229,255,0.4)",
            borderRadius: "2px",
            padding: "2px 7px",
            cursor: "pointer",
            letterSpacing: "0.08em",
            transition: "all 0.15s ease",
            pointerEvents: "auto",
          }}
          onMouseEnter={(e) => {
            const btn = e.currentTarget as HTMLButtonElement;
            btn.style.background = "rgba(0,229,255,0.15)";
            btn.style.color = "#00e5ff";
            btn.style.boxShadow = "0 0 8px rgba(0,229,255,0.2)";
          }}
          onMouseLeave={(e) => {
            const btn = e.currentTarget as HTMLButtonElement;
            btn.style.background = "rgba(0,229,255,0.06)";
            btn.style.color = "rgba(0,229,255,0.8)";
            btn.style.boxShadow = "none";
          }}
        >
          {isDay ? "☀" : "🌙"} Day/Night
        </button>

        {/* Weather toggle */}
        <button
          type="button"
          onClick={() => setWeather(weather === "clear" ? "rain" : "clear")}
          data-ocid="hud.toggle_weather"
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "10px",
            color:
              weather === "rain"
                ? "rgba(96,165,250,0.9)"
                : "rgba(251,191,36,0.8)",
            background:
              weather === "rain"
                ? "rgba(96,165,250,0.08)"
                : "rgba(251,191,36,0.06)",
            border:
              weather === "rain"
                ? "1px solid rgba(96,165,250,0.45)"
                : "1px solid rgba(251,191,36,0.35)",
            borderRadius: "2px",
            padding: "2px 7px",
            cursor: "pointer",
            letterSpacing: "0.08em",
            transition: "all 0.15s ease",
            pointerEvents: "auto",
          }}
          onMouseEnter={(e) => {
            const btn = e.currentTarget as HTMLButtonElement;
            btn.style.opacity = "0.8";
          }}
          onMouseLeave={(e) => {
            const btn = e.currentTarget as HTMLButtonElement;
            btn.style.opacity = "1";
          }}
        >
          {weather === "rain" ? "🌧 Rain" : "☀ Clear"}
        </button>
      </div>

      {/* Weather-district status line */}
      <div
        data-ocid="hud.location_status"
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: "9px",
          color: "rgba(255,255,255,0.25)",
          letterSpacing: "0.1em",
        }}
      >
        {[
          "METROPOLIS",
          districtLabel ? `${districtLabel.toUpperCase()} DISTRICT` : null,
          weatherLabel.toUpperCase(),
        ]
          .filter(Boolean)
          .join(" | ")}
      </div>
    </div>
  );
}
