import { useEffect, useRef, useState } from "react";
import { useGameStore } from "../../store/gameStore";

export function CashHUD() {
  const cashBalance = useGameStore((s) => s.cashBalance);
  const prevCashRef = useRef(cashBalance);
  const [flashState, setFlashState] = useState<"up" | "down" | null>(null);
  const [displayAmount, setDisplayAmount] = useState(cashBalance);
  const animFrameRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);
  const startValueRef = useRef(cashBalance);

  useEffect(() => {
    const prev = prevCashRef.current;
    if (cashBalance === prev) return;

    const diff = cashBalance - prev;
    setFlashState(diff > 0 ? "up" : "down");

    // Animate counter
    const duration = 400;
    startRef.current = null;
    startValueRef.current = prev;

    function animate(ts: number) {
      if (startRef.current === null) startRef.current = ts;
      const elapsed = ts - startRef.current;
      const progress = Math.min(elapsed / duration, 1);
      const ease = 1 - (1 - progress) ** 3;
      setDisplayAmount(Math.round(startValueRef.current + diff * ease));
      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        setDisplayAmount(cashBalance);
      }
    }

    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
    }
    animFrameRef.current = requestAnimationFrame(animate);

    const t = window.setTimeout(() => setFlashState(null), 700);
    prevCashRef.current = cashBalance;

    return () => {
      window.clearTimeout(t);
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [cashBalance]);

  const color =
    flashState === "up"
      ? "rgba(0,229,255,1)"
      : flashState === "down"
        ? "rgba(239,68,68,1)"
        : "rgba(255,255,255,0.9)";

  const glowColor =
    flashState === "up"
      ? "0 0 12px rgba(0,229,255,0.4)"
      : flashState === "down"
        ? "0 0 12px rgba(239,68,68,0.4)"
        : "none";

  return (
    <div
      data-ocid="cash.hud"
      style={{
        position: "absolute",
        bottom: "260px",
        right: "16px",
        display: "flex",
        alignItems: "center",
        gap: "6px",
        background: "rgba(0,0,0,0.6)",
        border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: "3px",
        padding: "6px 10px",
        backdropFilter: "blur(4px)",
        pointerEvents: "none",
        transition: "border-color 0.2s ease",
        borderColor:
          flashState === "up"
            ? "rgba(0,229,255,0.4)"
            : flashState === "down"
              ? "rgba(239,68,68,0.4)"
              : "rgba(255,255,255,0.1)",
      }}
    >
      {/* Wallet icon as $ symbol */}
      <span
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: "14px",
          fontWeight: 700,
          color: "rgba(255,210,0,0.7)",
          lineHeight: 1,
        }}
      >
        $
      </span>
      <span
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: "15px",
          fontWeight: 700,
          letterSpacing: "0.04em",
          color,
          textShadow: glowColor,
          transition: "color 0.15s ease, text-shadow 0.15s ease",
          minWidth: "70px",
          textAlign: "right",
        }}
      >
        {displayAmount.toLocaleString("en-US")}
      </span>
    </div>
  );
}
