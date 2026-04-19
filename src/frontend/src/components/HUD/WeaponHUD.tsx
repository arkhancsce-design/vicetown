import { WEAPON_DEFINITIONS } from "../../constants/worldConfig";
import { useWeaponStore } from "../../store/weaponStore";
import type { WeaponCategory } from "../../types/game";

const CATEGORY_ORDER: WeaponCategory[] = [
  "melee",
  "small-arms",
  "heavy",
  "ordnance",
];

const CATEGORY_META: Record<
  WeaponCategory,
  { label: string; color: string; bgColor: string; key: string }
> = {
  melee: {
    label: "MELEE",
    color: "#c8a87a",
    bgColor: "rgba(139,89,26,0.35)",
    key: "1",
  },
  "small-arms": {
    label: "SIDEARM",
    color: "#8cafc8",
    bgColor: "rgba(60,90,130,0.35)",
    key: "2",
  },
  heavy: {
    label: "HEAVY",
    color: "#6aad7a",
    bgColor: "rgba(30,90,50,0.35)",
    key: "3",
  },
  ordnance: {
    label: "ORDNANCE",
    color: "#e05050",
    bgColor: "rgba(160,30,30,0.35)",
    key: "4",
  },
};

function SlotBadge({
  category,
  filled,
  active,
  keyHint,
}: {
  category: WeaponCategory;
  filled: boolean;
  active: boolean;
  keyHint: string;
}) {
  const meta = CATEGORY_META[category];
  return (
    <div
      title={meta.label}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "2px",
      }}
    >
      <div
        style={{
          width: "28px",
          height: "28px",
          borderRadius: "3px",
          background: filled ? meta.bgColor : "rgba(255,255,255,0.04)",
          border: active
            ? `1px solid ${meta.color}`
            : filled
              ? `1px solid ${meta.color}55`
              : "1px solid rgba(255,255,255,0.1)",
          boxShadow: active ? `0 0 8px ${meta.color}60` : "none",
          transition: "all 0.2s ease",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {filled && (
          <div
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "1px",
              background: meta.color,
              opacity: active ? 1 : 0.5,
            }}
          />
        )}
      </div>
      <span
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: "8px",
          color: "rgba(255,255,255,0.3)",
          letterSpacing: "0.04em",
        }}
      >
        {keyHint}
      </span>
    </div>
  );
}

export function WeaponHUD() {
  const equipped = useWeaponStore((s) => s.equipped);
  const inventory = useWeaponStore((s) => s.inventory);

  const equippedDef = equipped
    ? (WEAPON_DEFINITIONS.find((w) => w.id === equipped) ?? null)
    : null;

  const hasWeaponInCategory = (cat: WeaponCategory) =>
    WEAPON_DEFINITIONS.some(
      (w) => w.category === cat && inventory.includes(w.id),
    );

  return (
    <div
      data-ocid="hud.weapon_panel"
      style={{
        position: "absolute",
        bottom: "72px",
        left: "16px",
        padding: "10px 12px",
        background: "rgba(0,0,0,0.72)",
        border: "1px solid rgba(0,229,255,0.25)",
        borderRadius: "3px",
        backdropFilter: "blur(8px)",
        boxShadow: "0 0 12px rgba(0,0,0,0.4)",
        minWidth: "170px",
      }}
    >
      {/* Equipped weapon info */}
      {equippedDef ? (
        <div style={{ marginBottom: "10px" }}>
          {/* Category badge */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "2px 6px",
              borderRadius: "2px",
              background: CATEGORY_META[equippedDef.category].bgColor,
              border: `1px solid ${CATEGORY_META[equippedDef.category].color}55`,
              marginBottom: "5px",
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "9px",
                letterSpacing: "0.12em",
                color: CATEGORY_META[equippedDef.category].color,
                textTransform: "uppercase",
              }}
            >
              {CATEGORY_META[equippedDef.category].label}
            </span>
          </div>
          {/* Weapon name */}
          <div
            data-ocid="hud.weapon_name"
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "14px",
              fontWeight: 700,
              color: "#ffffff",
              letterSpacing: "0.06em",
              lineHeight: 1.1,
              marginBottom: "4px",
            }}
          >
            {equippedDef.name}
          </div>
          {/* Ammo */}
          <div
            data-ocid="hud.weapon_ammo"
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "12px",
              color: "rgba(255,255,255,0.45)",
              display: "flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <span
              style={{
                fontSize: "16px",
                lineHeight: 1,
                color: "rgba(255,255,255,0.6)",
              }}
            >
              ∞
            </span>
            <span style={{ fontSize: "9px", letterSpacing: "0.1em" }}>
              AMMO
            </span>
          </div>
        </div>
      ) : (
        <div
          data-ocid="hud.weapon_empty"
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "11px",
            color: "rgba(255,255,255,0.3)",
            marginBottom: "10px",
            letterSpacing: "0.08em",
          }}
        >
          No Weapon
        </div>
      )}

      {/* Separator */}
      <div
        style={{
          height: "1px",
          background: "rgba(255,255,255,0.08)",
          marginBottom: "8px",
        }}
      />

      {/* Inventory slots */}
      <div
        data-ocid="hud.weapon_slots"
        style={{ display: "flex", gap: "6px", marginBottom: "6px" }}
      >
        {CATEGORY_ORDER.map((cat, i) => (
          <SlotBadge
            key={cat}
            category={cat}
            filled={hasWeaponInCategory(cat)}
            active={!!equippedDef && equippedDef.category === cat}
            keyHint={String(i + 1)}
          />
        ))}
      </div>

      {/* Key hint */}
      <div
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: "8px",
          color: "rgba(255,255,255,0.22)",
          letterSpacing: "0.08em",
          textAlign: "center",
        }}
      >
        1–4 EQUIP · CLICK FIRE
      </div>
    </div>
  );
}
