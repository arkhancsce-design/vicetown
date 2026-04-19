import { useEffect, useState } from "react";
import {
  GARAGE_CAPACITY,
  GARAGE_VEHICLE_PRICES,
  VEHICLE_CLASSES,
} from "../../constants/worldConfig";
import { useGameStore } from "../../store/gameStore";
import type { GarageVehicle, VehicleClass } from "../../types/game";

type GarageTab = "buy" | "owned";

const VEHICLE_TIERS: Record<VehicleClass, { tier: string; desc: string }> = {
  sports: { tier: "TOP SPEED", desc: "High speed, low armor — pure velocity." },
  suv: { tier: "BALANCED", desc: "All-terrain, solid protection." },
  motorcycle: { tier: "AGILE", desc: "Nimble handling, max maneuverability." },
  truck: { tier: "HEAVY", desc: "Maximum armor, cargo-grade power." },
  emergency: { tier: "TACTICAL", desc: "Police-spec, siren & intercept." },
};

const PURCHASABLE: VehicleClass[] = ["sports", "suv", "motorcycle", "truck"];

const ACCENT = "#00ffff";
const DANGER = "#ff4444";
const SUCCESS = "#00ff88";

function getCyberColor(cls: VehicleClass) {
  const map: Record<VehicleClass, string> = {
    sports: "#ff2244",
    suv: "#4caf50",
    motorcycle: "#ff8c00",
    truck: "#888888",
    emergency: "#1a8cff",
  };
  return map[cls];
}

function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

interface GarageMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onSummonVehicle: (vehicle: GarageVehicle) => void;
}

export function GarageMenu({
  isOpen,
  onClose,
  onSummonVehicle,
}: GarageMenuProps) {
  const cashBalance = useGameStore((s) => s.cashBalance);
  const garageInventory = useGameStore((s) => s.garageInventory);
  const spendCash = useGameStore((s) => s.spendCash);
  const addCash = useGameStore((s) => s.addCash);
  const addGarageVehicle = useGameStore((s) => s.addGarageVehicle);
  const removeGarageVehicle = useGameStore((s) => s.removeGarageVehicle);

  const [activeTab, setActiveTab] = useState<GarageTab>("buy");
  const [justBought, setJustBought] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isFull = garageInventory.length >= GARAGE_CAPACITY;

  function handleBuy(cls: VehicleClass) {
    const price = GARAGE_VEHICLE_PRICES[cls];
    if (cashBalance < price || isFull) return;
    const id = `garage-${cls}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    spendCash(price);
    addGarageVehicle({ vehicleClass: cls, id, purchasedAt: Date.now() });
    setJustBought(id);
    setTimeout(() => setJustBought(null), 1600);
  }

  function handleSell(vehicle: GarageVehicle) {
    const price = GARAGE_VEHICLE_PRICES[vehicle.vehicleClass];
    const resale = Math.floor(price * 0.5);
    removeGarageVehicle(vehicle.id);
    addCash(resale);
  }

  const overlayStyle: React.CSSProperties = {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.9)",
    backdropFilter: "blur(14px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000,
    fontFamily: "'Courier New', Courier, monospace",
  };

  const panelStyle: React.CSSProperties = {
    width: "min(860px, 96vw)",
    maxHeight: "90vh",
    background: "rgba(10,10,10,0.97)",
    border: `1px solid ${ACCENT}22`,
    borderRadius: "8px",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    boxShadow: `0 0 80px ${ACCENT}10, 0 8px 48px rgba(0,0,0,0.8)`,
  };

  return (
    <div
      data-ocid="garage.dialog"
      style={overlayStyle}
      aria-modal="true"
      aria-label="Metropolis Garage"
    >
      <div style={panelStyle}>
        {/* ── Header ──────────────────────────────────────────────────── */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "16px 24px",
            borderBottom: `1px solid ${ACCENT}18`,
            background: "rgba(0,255,255,0.03)",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <span
              style={{
                fontSize: "10px",
                letterSpacing: "0.3em",
                textTransform: "uppercase",
                color: ACCENT,
                fontWeight: 700,
              }}
            >
              ▣ METROPOLIS GARAGE
            </span>
            {isFull && (
              <span
                data-ocid="garage.full_state"
                style={{
                  fontSize: "9px",
                  letterSpacing: "0.15em",
                  textTransform: "uppercase",
                  color: DANGER,
                  background: `${DANGER}15`,
                  border: `1px solid ${DANGER}40`,
                  padding: "3px 10px",
                  borderRadius: "3px",
                }}
              >
                Garage Full ({GARAGE_CAPACITY}/{GARAGE_CAPACITY})
              </span>
            )}
            {!isFull && (
              <span
                style={{
                  fontSize: "9px",
                  letterSpacing: "0.12em",
                  color: "rgba(255,255,255,0.3)",
                }}
              >
                {garageInventory.length}/{GARAGE_CAPACITY} vehicles
              </span>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
            <div style={{ textAlign: "right" }}>
              <div
                style={{
                  fontSize: "9px",
                  letterSpacing: "0.15em",
                  color: "rgba(255,255,255,0.35)",
                  textTransform: "uppercase",
                }}
              >
                Balance
              </div>
              <div
                data-ocid="garage.cash_balance"
                style={{
                  fontSize: "18px",
                  fontWeight: 700,
                  color: SUCCESS,
                  letterSpacing: "0.05em",
                }}
              >
                ${cashBalance.toLocaleString()}
              </div>
            </div>
            <button
              type="button"
              data-ocid="garage.close_button"
              onClick={onClose}
              aria-label="Close garage"
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "4px",
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.12)",
                color: "rgba(255,255,255,0.6)",
                fontSize: "16px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "all 0.15s ease",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background =
                  "rgba(255,80,80,0.15)";
                (e.currentTarget as HTMLButtonElement).style.color = "#ff4444";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background =
                  "rgba(255,255,255,0.06)";
                (e.currentTarget as HTMLButtonElement).style.color =
                  "rgba(255,255,255,0.6)";
              }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* ── Tabs ────────────────────────────────────────────────────── */}
        <div
          style={{
            display: "flex",
            borderBottom: "1px solid rgba(255,255,255,0.06)",
            padding: "0 20px",
            flexShrink: 0,
          }}
        >
          {(
            [
              ["buy", "Buy Vehicles"],
              ["owned", "My Garage"],
            ] as [GarageTab, string][]
          ).map(([tab, label]) => (
            <button
              key={tab}
              type="button"
              data-ocid={`garage.tab.${tab}`}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: "13px 20px",
                fontSize: "11px",
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                color: activeTab === tab ? ACCENT : "rgba(255,255,255,0.4)",
                background: "transparent",
                border: "none",
                borderBottom:
                  activeTab === tab
                    ? `2px solid ${ACCENT}`
                    : "2px solid transparent",
                cursor: "pointer",
                transition: "color 0.15s, border-color 0.15s",
                marginBottom: "-1px",
              }}
            >
              {label}
              {tab === "owned" && garageInventory.length > 0 && (
                <span
                  style={{
                    marginLeft: "8px",
                    fontSize: "9px",
                    background:
                      activeTab === tab
                        ? `${ACCENT}22`
                        : "rgba(255,255,255,0.08)",
                    border: `1px solid ${activeTab === tab ? `${ACCENT}44` : "rgba(255,255,255,0.12)"}`,
                    borderRadius: "10px",
                    padding: "1px 7px",
                    color: activeTab === tab ? ACCENT : "rgba(255,255,255,0.4)",
                  }}
                >
                  {garageInventory.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ── Body ────────────────────────────────────────────────────── */}
        <div style={{ flex: 1, overflowY: "auto", padding: "24px" }}>
          {activeTab === "buy" && (
            <BuyTab
              cashBalance={cashBalance}
              isFull={isFull}
              justBought={justBought}
              onBuy={handleBuy}
            />
          )}
          {activeTab === "owned" && (
            <OwnedTab
              inventory={garageInventory}
              onSummon={onSummonVehicle}
              onSell={handleSell}
            />
          )}
        </div>

        {/* ── Footer ──────────────────────────────────────────────────── */}
        <div
          style={{
            padding: "11px 24px",
            borderTop: "1px solid rgba(255,255,255,0.06)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "rgba(0,0,0,0.4)",
            flexShrink: 0,
          }}
        >
          <span
            style={{
              fontSize: "9px",
              color: "rgba(255,255,255,0.2)",
              letterSpacing: "0.1em",
            }}
          >
            ESC or ✕ to resume · Vehicles summon at garage exit
          </span>
          <span
            style={{
              fontSize: "9px",
              color: "rgba(255,255,255,0.15)",
              letterSpacing: "0.08em",
            }}
          >
            INDUSTRIAL DISTRICT — GARAGE
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Sub-components ───────────────────────────────────────────────────────────

interface BuyTabProps {
  cashBalance: number;
  isFull: boolean;
  justBought: string | null;
  onBuy: (cls: VehicleClass) => void;
}

function BuyTab({ cashBalance, isFull, justBought, onBuy }: BuyTabProps) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))",
        gap: "14px",
      }}
    >
      {PURCHASABLE.map((cls, idx) => {
        const price = GARAGE_VEHICLE_PRICES[cls];
        const canAfford = cashBalance >= price;
        const disabled = !canAfford || isFull;
        const accentColor = getCyberColor(cls);
        const tier = VEHICLE_TIERS[cls];

        return (
          <div
            key={cls}
            data-ocid={`garage.vehicle_card.${idx + 1}`}
            style={{
              background: "rgba(255,255,255,0.025)",
              border: `1px solid ${accentColor}28`,
              borderRadius: "6px",
              padding: "18px 16px",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              transition: "border-color 0.15s, background 0.15s",
            }}
            onMouseEnter={(e) => {
              if (!disabled)
                (e.currentTarget as HTMLDivElement).style.borderColor =
                  `${accentColor}66`;
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLDivElement).style.borderColor =
                `${accentColor}28`;
            }}
          >
            {/* Color indicator */}
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: "36px",
                  height: "20px",
                  borderRadius: "4px",
                  background: accentColor,
                  boxShadow: `0 0 10px ${accentColor}55`,
                  flexShrink: 0,
                }}
              />
              <span
                style={{
                  fontSize: "13px",
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  color: "#ffffff",
                  fontWeight: 700,
                }}
              >
                {cls}
              </span>
            </div>

            {/* Vehicle label */}
            <div
              style={{
                fontSize: "10px",
                color: "rgba(255,255,255,0.5)",
                letterSpacing: "0.08em",
              }}
            >
              {VEHICLE_CLASSES[cls].label}
            </div>

            {/* Tier badge */}
            <div
              style={{
                fontSize: "9px",
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                color: accentColor,
                background: `${accentColor}12`,
                border: `1px solid ${accentColor}30`,
                borderRadius: "3px",
                padding: "3px 8px",
                alignSelf: "flex-start",
              }}
            >
              {tier.tier}
            </div>

            {/* Description */}
            <div
              style={{
                fontSize: "10px",
                color: "rgba(255,255,255,0.35)",
                lineHeight: 1.5,
                flexGrow: 1,
              }}
            >
              {tier.desc}
            </div>

            {/* Price */}
            <div
              style={{
                fontSize: "16px",
                fontWeight: 700,
                color: canAfford ? SUCCESS : DANGER,
                letterSpacing: "0.04em",
              }}
            >
              ${price.toLocaleString()}
            </div>

            {/* Buy button */}
            <button
              type="button"
              data-ocid={`garage.buy_button.${idx + 1}`}
              disabled={disabled}
              onClick={() => onBuy(cls)}
              style={{
                padding: "9px 0",
                fontSize: "10px",
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                fontFamily: "inherit",
                color: disabled
                  ? "rgba(255,255,255,0.2)"
                  : justBought
                    ? SUCCESS
                    : ACCENT,
                background: disabled ? "rgba(255,255,255,0.04)" : `${ACCENT}10`,
                border: `1px solid ${disabled ? "rgba(255,255,255,0.08)" : `${ACCENT}40`}`,
                borderRadius: "4px",
                cursor: disabled ? "not-allowed" : "pointer",
                transition: "all 0.15s ease",
              }}
              onMouseEnter={(e) => {
                if (!disabled) {
                  (e.currentTarget as HTMLButtonElement).style.background =
                    `${ACCENT}20`;
                  (e.currentTarget as HTMLButtonElement).style.borderColor =
                    `${ACCENT}80`;
                }
              }}
              onMouseLeave={(e) => {
                if (!disabled) {
                  (e.currentTarget as HTMLButtonElement).style.background =
                    `${ACCENT}10`;
                  (e.currentTarget as HTMLButtonElement).style.borderColor =
                    `${ACCENT}40`;
                }
              }}
            >
              {!canAfford
                ? "✕ Insufficient Funds"
                : isFull
                  ? "✕ Garage Full"
                  : "▶ Buy Vehicle"}
            </button>
          </div>
        );
      })}
    </div>
  );
}

interface OwnedTabProps {
  inventory: GarageVehicle[];
  onSummon: (v: GarageVehicle) => void;
  onSell: (v: GarageVehicle) => void;
}

function OwnedTab({ inventory, onSummon, onSell }: OwnedTabProps) {
  if (inventory.length === 0) {
    return (
      <div
        data-ocid="garage.owned.empty_state"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "60px 20px",
          gap: "12px",
          opacity: 0.5,
        }}
      >
        <div style={{ fontSize: "36px" }}>🚗</div>
        <div
          style={{
            fontSize: "13px",
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            color: "rgba(255,255,255,0.5)",
          }}
        >
          No Vehicles Owned
        </div>
        <div
          style={{
            fontSize: "10px",
            color: "rgba(255,255,255,0.3)",
            letterSpacing: "0.08em",
          }}
        >
          Purchase vehicles from the Buy tab to add them here.
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 140px 100px 80px 80px",
          gap: "0 16px",
          padding: "6px 16px",
          fontSize: "9px",
          letterSpacing: "0.15em",
          textTransform: "uppercase",
          color: "rgba(255,255,255,0.3)",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          marginBottom: "4px",
        }}
      >
        <span>Vehicle</span>
        <span>Purchased</span>
        <span style={{ textAlign: "right" }}>Resale</span>
        <span style={{ textAlign: "center" }}>Summon</span>
        <span style={{ textAlign: "center" }}>Sell</span>
      </div>

      {inventory.map((vehicle, idx) => {
        const accentColor = getCyberColor(vehicle.vehicleClass);
        const price = GARAGE_VEHICLE_PRICES[vehicle.vehicleClass];
        const resale = Math.floor(price * 0.5);

        return (
          <div
            key={vehicle.id}
            data-ocid={`garage.owned.item.${idx + 1}`}
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 140px 100px 80px 80px",
              gap: "0 16px",
              alignItems: "center",
              padding: "10px 16px",
              background: "rgba(255,255,255,0.02)",
              border: `1px solid ${accentColor}18`,
              borderRadius: "5px",
              transition: "background 0.1s, border-color 0.1s",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLDivElement).style.background =
                "rgba(255,255,255,0.04)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLDivElement).style.background =
                "rgba(255,255,255,0.02)";
            }}
          >
            {/* Vehicle identity */}
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  background: accentColor,
                  flexShrink: 0,
                  boxShadow: `0 0 6px ${accentColor}88`,
                }}
              />
              <div>
                <div
                  style={{
                    fontSize: "12px",
                    letterSpacing: "0.15em",
                    textTransform: "uppercase",
                    color: "#fff",
                    fontWeight: 600,
                  }}
                >
                  {vehicle.vehicleClass}
                </div>
                <div
                  style={{
                    fontSize: "9px",
                    color: "rgba(255,255,255,0.3)",
                    letterSpacing: "0.08em",
                    marginTop: "2px",
                  }}
                >
                  {VEHICLE_CLASSES[vehicle.vehicleClass].label}
                </div>
              </div>
            </div>

            {/* Purchase date */}
            <div
              style={{
                fontSize: "10px",
                color: "rgba(255,255,255,0.4)",
                letterSpacing: "0.06em",
              }}
            >
              {formatDate(vehicle.purchasedAt)}
            </div>

            {/* Resale value */}
            <div
              style={{
                fontSize: "11px",
                color: "rgba(0,255,136,0.7)",
                letterSpacing: "0.04em",
                textAlign: "right",
              }}
            >
              ${resale.toLocaleString()}
            </div>

            {/* Summon button */}
            <button
              type="button"
              data-ocid={`garage.summon_button.${idx + 1}`}
              onClick={() => onSummon(vehicle)}
              style={{
                padding: "6px 0",
                fontSize: "9px",
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                fontFamily: "inherit",
                color: ACCENT,
                background: `${ACCENT}10`,
                border: `1px solid ${ACCENT}35`,
                borderRadius: "3px",
                cursor: "pointer",
                transition: "all 0.15s ease",
                textAlign: "center",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background =
                  `${ACCENT}22`;
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background =
                  `${ACCENT}10`;
              }}
            >
              Summon
            </button>

            {/* Sell button */}
            <button
              type="button"
              data-ocid={`garage.sell_button.${idx + 1}`}
              onClick={() => onSell(vehicle)}
              style={{
                padding: "6px 0",
                fontSize: "9px",
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                fontFamily: "inherit",
                color: "rgba(255,100,100,0.8)",
                background: "rgba(255,60,60,0.07)",
                border: "1px solid rgba(255,60,60,0.2)",
                borderRadius: "3px",
                cursor: "pointer",
                transition: "all 0.15s ease",
                textAlign: "center",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background =
                  "rgba(255,60,60,0.15)";
                (e.currentTarget as HTMLButtonElement).style.borderColor =
                  "rgba(255,60,60,0.45)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background =
                  "rgba(255,60,60,0.07)";
                (e.currentTarget as HTMLButtonElement).style.borderColor =
                  "rgba(255,60,60,0.2)";
              }}
            >
              Sell
            </button>
          </div>
        );
      })}
    </div>
  );
}
