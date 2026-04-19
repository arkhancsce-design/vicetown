interface InteractionTooltipProps {
  nearbyObjectLabel: string | null;
}

export function InteractionTooltip({
  nearbyObjectLabel,
}: InteractionTooltipProps) {
  const visible = nearbyObjectLabel !== null;

  return (
    <div
      data-ocid="hud.interaction_tooltip"
      style={{
        position: "absolute",
        bottom: "72px",
        left: "50%",
        transform: "translateX(-50%)",
        opacity: visible ? 1 : 0,
        transition: "opacity 0.2s ease",
        pointerEvents: "none",
        display: "flex",
        alignItems: "center",
        gap: "6px",
        background: "rgba(0,0,0,0.82)",
        border: "1px solid rgba(0,229,255,0.3)",
        borderRadius: "3px",
        padding: "6px 14px",
        backdropFilter: "blur(6px)",
        boxShadow: "0 0 12px rgba(0,229,255,0.1)",
        whiteSpace: "nowrap",
      }}
    >
      <span
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: "12px",
          color: "rgba(255,255,255,0.6)",
        }}
      >
        Press
      </span>
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: "20px",
          height: "20px",
          border: "1px solid rgba(0,229,255,0.8)",
          borderRadius: "2px",
          background: "rgba(0,229,255,0.12)",
          fontFamily: "var(--font-mono)",
          fontSize: "11px",
          fontWeight: 700,
          color: "#00e5ff",
          boxShadow: "0 0 6px rgba(0,229,255,0.3)",
        }}
      >
        E
      </span>
      <span
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: "12px",
          color: "#ffffff",
        }}
      >
        to {nearbyObjectLabel ?? "interact"}
      </span>
    </div>
  );
}
