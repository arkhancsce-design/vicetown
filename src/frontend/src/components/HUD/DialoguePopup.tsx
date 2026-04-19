import { useEffect, useRef } from "react";
import { DIALOGUE_AUTO_DISMISS_MS } from "../../constants/worldConfig";
import { useNPCStore } from "../../store/npcStore";

export function DialoguePopup() {
  const activeDialogue = useNPCStore((s) => s.activeDialogue);
  const dismissDialogue = useNPCStore((s) => s.dismissDialogue);
  const npcs = useNPCStore((s) => s.npcs);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeNPC = activeDialogue
    ? npcs.find((n) => n.id === activeDialogue.npcId)
    : null;

  useEffect(() => {
    if (activeDialogue) {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        dismissDialogue();
      }, DIALOGUE_AUTO_DISMISS_MS);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [activeDialogue, dismissDialogue]);

  if (!activeDialogue || !activeNPC) return null;

  return (
    <div
      data-ocid="hud.dialogue_popup"
      style={{
        position: "absolute",
        top: "40%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        width: "400px",
        background: "rgba(0,0,0,0.88)",
        border: "1px solid rgba(0,229,255,0.25)",
        borderTop: "2px solid rgba(0,229,255,0.8)",
        borderRadius: "3px",
        padding: "16px 20px 16px",
        backdropFilter: "blur(10px)",
        boxShadow: "0 0 40px rgba(0,229,255,0.08), 0 8px 32px rgba(0,0,0,0.6)",
        pointerEvents: "auto",
      }}
    >
      {/* Header row */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "10px",
        }}
      >
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "14px",
            fontWeight: 700,
            color: activeNPC.color,
            letterSpacing: "0.08em",
            textShadow: `0 0 10px ${activeNPC.color}60`,
          }}
          data-ocid="hud.dialogue_npc_name"
        >
          {activeNPC.name.toUpperCase()}
        </span>
        <button
          type="button"
          onClick={dismissDialogue}
          data-ocid="hud.dialogue_close_button"
          style={{
            width: "20px",
            height: "20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: "2px",
            color: "rgba(255,255,255,0.6)",
            fontSize: "12px",
            cursor: "pointer",
            fontFamily: "var(--font-mono)",
            lineHeight: 1,
            transition: "all 0.15s ease",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background =
              "rgba(255,255,255,0.12)";
            (e.currentTarget as HTMLButtonElement).style.color = "#ffffff";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background =
              "rgba(255,255,255,0.05)";
            (e.currentTarget as HTMLButtonElement).style.color =
              "rgba(255,255,255,0.6)";
          }}
        >
          ✕
        </button>
      </div>

      {/* Separator line */}
      <div
        style={{
          height: "1px",
          background: "rgba(0,229,255,0.15)",
          marginBottom: "10px",
        }}
      />

      {/* Dialogue text */}
      <p
        data-ocid="hud.dialogue_text"
        style={{
          fontFamily: "var(--font-body)",
          fontSize: "13px",
          color: "rgba(255,255,255,0.88)",
          lineHeight: "1.65",
          margin: 0,
        }}
      >
        "{activeDialogue.text}"
      </p>

      {/* Auto-dismiss indicator */}
      <div
        style={{
          marginTop: "12px",
          fontFamily: "var(--font-mono)",
          fontSize: "9px",
          color: "rgba(255,255,255,0.25)",
          letterSpacing: "0.1em",
          textTransform: "uppercase",
        }}
      >
        Auto-dismiss in {DIALOGUE_AUTO_DISMISS_MS / 1000}s · Press E or click ✕
        to close
      </div>
    </div>
  );
}
