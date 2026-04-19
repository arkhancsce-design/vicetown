import { useState } from "react";
import { WARDROBE_OPTIONS } from "../../constants/worldConfig";
import { useGameStore } from "../../store/gameStore";
import type { WardrobeState } from "../../types/game";

type WardrobeCategory = keyof WardrobeState;

const TABS: { key: WardrobeCategory; label: string }[] = [
  { key: "hat", label: "Hat" },
  { key: "top", label: "Top" },
  { key: "bottom", label: "Bottom" },
  { key: "shoes", label: "Shoes" },
];

interface WardrobeMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

function CharacterPreview({ wardrobe }: { wardrobe: WardrobeState }) {
  const hatColor =
    WARDROBE_OPTIONS.hat.find((o) => o.id === wardrobe.hat)?.color ??
    "transparent";
  const topColor =
    WARDROBE_OPTIONS.top.find((o) => o.id === wardrobe.top)?.color ?? "#334455";
  const bottomColor =
    WARDROBE_OPTIONS.bottom.find((o) => o.id === wardrobe.bottom)?.color ??
    "#2a4a7f";
  const shoeColor =
    WARDROBE_OPTIONS.shoes.find((o) => o.id === wardrobe.shoes)?.color ??
    "#f0f0f0";

  const SKIN = "#c68642";

  return (
    <svg
      viewBox="0 0 120 280"
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: "100%", maxHeight: "340px" }}
      role="img"
      aria-labelledby="wardrobe-preview-title"
    >
      <title id="wardrobe-preview-title">Character preview</title>
      {/* Hat */}
      {hatColor !== "transparent" && (
        <rect
          x="34"
          y="12"
          width="52"
          height="22"
          rx="4"
          fill={hatColor}
          stroke="rgba(255,255,255,0.15)"
          strokeWidth="1"
        />
      )}

      {/* Head */}
      <rect
        x="38"
        y="34"
        width="44"
        height="44"
        rx="6"
        fill={SKIN}
        stroke="rgba(0,0,0,0.25)"
        strokeWidth="1"
      />
      {/* Eyes */}
      <circle cx="52" cy="51" r="4" fill="#1a1a1a" />
      <circle cx="68" cy="51" r="4" fill="#1a1a1a" />
      <circle cx="53" cy="50" r="1.5" fill="white" />
      <circle cx="69" cy="50" r="1.5" fill="white" />
      {/* Mouth */}
      <path
        d="M50 62 Q60 68 70 62"
        stroke="#8b5e3c"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />

      {/* Neck */}
      <rect x="52" y="78" width="16" height="12" fill={SKIN} />

      {/* Torso */}
      <rect
        x="28"
        y="90"
        width="64"
        height="76"
        rx="4"
        fill={topColor}
        stroke="rgba(0,0,0,0.2)"
        strokeWidth="1"
      />
      {/* Collar */}
      <path
        d="M52 90 L60 102 L68 90"
        fill="none"
        stroke="rgba(255,255,255,0.18)"
        strokeWidth="1.5"
      />

      {/* Left Arm */}
      <rect
        x="10"
        y="92"
        width="18"
        height="62"
        rx="5"
        fill={topColor}
        stroke="rgba(0,0,0,0.2)"
        strokeWidth="1"
      />
      {/* Left hand */}
      <ellipse cx="19" cy="160" rx="8" ry="7" fill={SKIN} />

      {/* Right Arm */}
      <rect
        x="92"
        y="92"
        width="18"
        height="62"
        rx="5"
        fill={topColor}
        stroke="rgba(0,0,0,0.2)"
        strokeWidth="1"
      />
      {/* Right hand */}
      <ellipse cx="101" cy="160" rx="8" ry="7" fill={SKIN} />

      {/* Belt */}
      <rect
        x="28"
        y="162"
        width="64"
        height="8"
        rx="2"
        fill="rgba(0,0,0,0.35)"
      />

      {/* Left Leg */}
      <rect
        x="30"
        y="170"
        width="26"
        height="72"
        rx="4"
        fill={bottomColor}
        stroke="rgba(0,0,0,0.2)"
        strokeWidth="1"
      />

      {/* Right Leg */}
      <rect
        x="64"
        y="170"
        width="26"
        height="72"
        rx="4"
        fill={bottomColor}
        stroke="rgba(0,0,0,0.2)"
        strokeWidth="1"
      />

      {/* Left Shoe */}
      <rect
        x="26"
        y="238"
        width="32"
        height="16"
        rx="5"
        fill={shoeColor}
        stroke="rgba(0,0,0,0.3)"
        strokeWidth="1"
      />
      {/* Right Shoe */}
      <rect
        x="62"
        y="238"
        width="32"
        height="16"
        rx="5"
        fill={shoeColor}
        stroke="rgba(0,0,0,0.3)"
        strokeWidth="1"
      />
    </svg>
  );
}

export function WardrobeMenu({ isOpen, onClose }: WardrobeMenuProps) {
  const wardrobe = useGameStore((s) => s.wardrobe);
  const setWardrobe = useGameStore((s) => s.setWardrobe);
  const [activeTab, setActiveTab] = useState<WardrobeCategory>("hat");

  if (!isOpen) return null;

  const currentOptions = WARDROBE_OPTIONS[activeTab];

  return (
    <div
      data-ocid="wardrobe.dialog"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.88)",
        backdropFilter: "blur(12px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        fontFamily: "var(--font-mono)",
      }}
    >
      <div
        style={{
          width: "min(900px, 96vw)",
          height: "min(600px, 90vh)",
          background: "rgba(12,12,28,0.96)",
          border: "1px solid rgba(0,229,255,0.18)",
          borderRadius: "10px",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          boxShadow: "0 0 60px rgba(0,229,255,0.08)",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "16px 24px",
            borderBottom: "1px solid rgba(0,229,255,0.12)",
            background: "rgba(0,229,255,0.04)",
          }}
        >
          <span
            style={{
              fontSize: "13px",
              letterSpacing: "0.25em",
              textTransform: "uppercase",
              color: "#00e5ff",
            }}
          >
            ✦ Wardrobe
          </span>
          <span
            style={{
              fontSize: "11px",
              color: "rgba(255,255,255,0.35)",
              letterSpacing: "0.1em",
            }}
          >
            Changes save automatically
          </span>
        </div>

        {/* Body */}
        <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
          {/* Left — character preview (40%) */}
          <div
            style={{
              width: "40%",
              borderRight: "1px solid rgba(255,255,255,0.06)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px",
              background: "rgba(255,255,255,0.015)",
            }}
          >
            <p
              style={{
                fontSize: "10px",
                color: "rgba(255,255,255,0.3)",
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                marginBottom: "12px",
              }}
            >
              Preview
            </p>
            <CharacterPreview wardrobe={wardrobe} />
          </div>

          {/* Right — selectors (60%) */}
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            {/* Tabs */}
            <div
              style={{
                display: "flex",
                borderBottom: "1px solid rgba(255,255,255,0.06)",
                padding: "0 20px",
              }}
            >
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  data-ocid={`wardrobe.tab.${tab.key}`}
                  onClick={() => setActiveTab(tab.key)}
                  style={{
                    padding: "12px 18px",
                    fontSize: "11px",
                    letterSpacing: "0.15em",
                    textTransform: "uppercase",
                    color:
                      activeTab === tab.key
                        ? "#00e5ff"
                        : "rgba(255,255,255,0.4)",
                    background: "transparent",
                    border: "none",
                    borderBottom:
                      activeTab === tab.key
                        ? "2px solid #00e5ff"
                        : "2px solid transparent",
                    cursor: "pointer",
                    transition: "color 0.15s, border-color 0.15s",
                    marginBottom: "-1px",
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Swatch grid */}
            <div
              style={{
                flex: 1,
                overflowY: "auto",
                padding: "24px 20px",
              }}
            >
              <p
                style={{
                  fontSize: "10px",
                  color: "rgba(255,255,255,0.3)",
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  marginBottom: "16px",
                }}
              >
                {TABS.find((t) => t.key === activeTab)?.label} Options
              </p>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(88px, 1fr))",
                  gap: "12px",
                }}
              >
                {currentOptions.map((option) => {
                  const isActive = wardrobe[activeTab] === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      data-ocid={`wardrobe.swatch.${activeTab}_${option.id}`}
                      onClick={() => setWardrobe({ [activeTab]: option.id })}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: "8px",
                        padding: "10px 8px",
                        background: isActive
                          ? "rgba(0,229,255,0.08)"
                          : "rgba(255,255,255,0.03)",
                        border: isActive
                          ? "1px solid rgba(0,229,255,0.5)"
                          : "1px solid rgba(255,255,255,0.06)",
                        borderRadius: "6px",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                    >
                      {/* Color swatch circle */}
                      <div
                        style={{
                          width: "34px",
                          height: "34px",
                          borderRadius: "50%",
                          background:
                            option.color === "transparent"
                              ? "repeating-conic-gradient(rgba(255,255,255,0.08) 0% 25%, transparent 0% 50%) 0 0 / 10px 10px"
                              : option.color,
                          border: isActive
                            ? "2.5px solid #ffffff"
                            : "2px solid rgba(255,255,255,0.12)",
                          boxShadow: isActive
                            ? "0 0 10px rgba(0,229,255,0.35)"
                            : "none",
                          transition: "all 0.15s ease",
                          flexShrink: 0,
                        }}
                      />
                      <span
                        style={{
                          fontSize: "9px",
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                          color: isActive
                            ? "#00e5ff"
                            : "rgba(255,255,255,0.45)",
                          textAlign: "center",
                          lineHeight: 1.3,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          maxWidth: "72px",
                        }}
                      >
                        {option.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: "14px 24px",
            borderTop: "1px solid rgba(255,255,255,0.06)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "rgba(0,0,0,0.3)",
          }}
        >
          <span
            style={{
              fontSize: "10px",
              color: "rgba(255,255,255,0.25)",
              letterSpacing: "0.1em",
            }}
          >
            ESC or button below to resume
          </span>
          <button
            type="button"
            data-ocid="wardrobe.close_button"
            onClick={onClose}
            style={{
              padding: "9px 24px",
              fontSize: "11px",
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "#00e5ff",
              background: "rgba(0,229,255,0.08)",
              border: "1px solid rgba(0,229,255,0.35)",
              borderRadius: "4px",
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
            onMouseEnter={(e) => {
              const el = e.currentTarget as HTMLButtonElement;
              el.style.background = "rgba(0,229,255,0.18)";
              el.style.borderColor = "rgba(0,229,255,0.7)";
            }}
            onMouseLeave={(e) => {
              const el = e.currentTarget as HTMLButtonElement;
              el.style.background = "rgba(0,229,255,0.08)";
              el.style.borderColor = "rgba(0,229,255,0.35)";
            }}
          >
            ✦ Close Wardrobe
          </button>
        </div>
      </div>
    </div>
  );
}
