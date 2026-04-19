import { useEffect, useRef } from "react";
import {
  BLOCK_SIZE,
  DISTRICT_CONFIGS,
  GRID_SIZE,
  QUEST_DEFINITIONS,
  ROAD_WIDTH,
  SAFEHOUSE_POSITIONS,
  WEAPON_SPAWN_POSITIONS,
} from "../../constants/worldConfig";
import { useGameStore } from "../../store/gameStore";
import { usePoliceStore } from "../../store/policeStore";
import { useVehicleStore } from "../../store/vehicleStore";
import type { NPCState, Vec3 } from "../../types/game";

interface MinimapProps {
  playerPosition: Vec3;
  playerYaw?: number;
  npcPositions: NPCState[];
}

const MAP_SIZE = 150;
const STRIDE = BLOCK_SIZE + ROAD_WIDTH; // 26
const CITY_SPAN = STRIDE * (GRID_SIZE - 1); // 104 game units visible
const SCALE = MAP_SIZE / (CITY_SPAN + BLOCK_SIZE); // px per game unit

function worldToMap(x: number, z: number): [number, number] {
  const cx = MAP_SIZE / 2;
  const cz = MAP_SIZE / 2;
  return [cx + x * SCALE, cz + z * SCALE];
}

// District quadrant colors (semi-transparent)
const DISTRICT_QUAD_COLORS: Record<string, string> = {
  industrial: "rgba(90,80,50,0.35)",
  slums: "rgba(80,40,40,0.35)",
  luxury: "rgba(70,90,60,0.35)",
  residential: "rgba(50,70,90,0.35)",
};

// Map each grid quadrant to a district (NW=slums, NE=industrial, SW=luxury, SE=residential)
function getDistrictForBlock(col: number, row: number): string {
  const halfGrid = Math.floor(GRID_SIZE / 2);
  if (col <= halfGrid && row <= halfGrid) return "slums";
  if (col > halfGrid && row <= halfGrid) return "industrial";
  if (col <= halfGrid && row > halfGrid) return "luxury";
  return "residential";
}

export function Minimap({
  playerPosition,
  playerYaw = 0,
  npcPositions,
}: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const policeUnits = usePoliceStore((s) => s.units);
  const vehicles = useVehicleStore((s) => s.vehicles);
  const activeQuest = useGameStore((s) => s.activeQuest);

  // Resolve current quest objective target position
  const questTargetPosition: Vec3 | null = (() => {
    if (!activeQuest) return null;
    const def = QUEST_DEFINITIONS.find(
      (q) => q.id === activeQuest.definitionId,
    );
    if (!def) return null;
    const obj = def.objectives[activeQuest.currentObjectiveIndex];
    if (!obj) return null;
    if (
      (obj.type === "reach" ||
        obj.type === "fetch" ||
        obj.type === "deliver") &&
      obj.targetPosition
    ) {
      return obj.targetPosition;
    }
    return null;
  })();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear
    ctx.clearRect(0, 0, MAP_SIZE, MAP_SIZE);

    // Background
    ctx.fillStyle = "#0a0a1a";
    ctx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);

    const halfCity = (STRIDE * (GRID_SIZE - 1)) / 2;
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const bx = col * STRIDE - halfCity;
        const bz = row * STRIDE - halfCity;
        const [mx, mz] = worldToMap(bx - BLOCK_SIZE / 2, bz - BLOCK_SIZE / 2);
        const size = BLOCK_SIZE * SCALE;
        const districtKey = getDistrictForBlock(col, row);
        ctx.fillStyle =
          DISTRICT_QUAD_COLORS[districtKey] ?? "rgba(60,60,90,0.4)";
        // Extend slightly past building to fill road gap
        ctx.fillRect(mx - 2, mz - 2, size + 4, size + 4);
      }
    }

    // ── Building footprints ───────────────────────────────────────────────────
    ctx.fillStyle = "rgba(60,60,90,0.8)";
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const bx = col * STRIDE - halfCity;
        const bz = row * STRIDE - halfCity;
        const [mx, mz] = worldToMap(bx - BLOCK_SIZE / 2, bz - BLOCK_SIZE / 2);
        const size = BLOCK_SIZE * SCALE;
        ctx.fillRect(mx, mz, size, size);
      }
    }

    // ── Road grid ─────────────────────────────────────────────────────────────
    ctx.strokeStyle = "rgba(0,229,255,0.07)";
    ctx.lineWidth = 1;
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const bx = col * STRIDE - halfCity;
        const bz = row * STRIDE - halfCity;
        const [mx, mz] = worldToMap(bx - BLOCK_SIZE / 2, bz - BLOCK_SIZE / 2);
        const size = BLOCK_SIZE * SCALE;
        ctx.strokeRect(mx, mz, size, size);
      }
    }

    // ── Weapon pickup markers (small yellow dots) ─────────────────────────────
    for (const pos of WEAPON_SPAWN_POSITIONS) {
      const [wx, wz] = worldToMap(pos.x, pos.z);
      ctx.beginPath();
      ctx.arc(wx, wz, 2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(251,191,36,0.75)";
      ctx.fill();
    }

    // ── Safehouse markers (green "S" circle) ──────────────────────────────────
    for (const sh of SAFEHOUSE_POSITIONS) {
      const [sx, sz] = worldToMap(sh.position.x, sh.position.z);
      ctx.beginPath();
      ctx.arc(sx, sz, 5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,0,0,0.7)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sx, sz, 5, 0, Math.PI * 2);
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#4ade80";
      ctx.font = "bold 6px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("S", sx, sz);
    }

    // ── Vehicle markers (orange dots) ─────────────────────────────────────────
    for (const v of vehicles) {
      const [vx, vz] = worldToMap(v.position.x, v.position.z);
      ctx.beginPath();
      ctx.arc(vx, vz, 3, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(251,140,36,0.85)";
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.5)";
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }

    // ── Police unit markers (red dots) ────────────────────────────────────────
    for (const unit of policeUnits) {
      const [ux, uz] = worldToMap(unit.position.x, unit.position.z);
      ctx.beginPath();
      ctx.arc(ux, uz, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = "#ef4444";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.4)";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // ── NPCs ──────────────────────────────────────────────────────────────────
    for (const npc of npcPositions) {
      const [nx, nz] = worldToMap(npc.position.x, npc.position.z);
      ctx.beginPath();
      ctx.arc(nx, nz, 3, 0, Math.PI * 2);
      ctx.fillStyle = npc.color;
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.5)";
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }

    // ── Quest objective marker (pulsing golden dot) ───────────────────────────
    if (questTargetPosition) {
      const [qx, qz] = worldToMap(questTargetPosition.x, questTargetPosition.z);
      const pulse = (Math.sin(Date.now() / 300) + 1) / 2; // 0..1
      const radius = 4 + pulse * 2;
      ctx.beginPath();
      ctx.arc(qx, qz, radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,210,0,${0.5 + pulse * 0.35})`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(qx, qz, 3, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,210,0,0.95)";
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.5)";
      ctx.lineWidth = 0.5;
      ctx.stroke();
      // "Q" label
      ctx.fillStyle = "rgba(0,0,0,0.9)";
      ctx.font = "bold 5px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Q", qx, qz);
    }

    // ── Player dot with direction indicator ───────────────────────────────────
    const [px, pz] = worldToMap(playerPosition.x, playerPosition.z);
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(playerYaw);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -7);
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(px, pz, 4, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "rgba(0,229,255,0.9)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // ── District labels ───────────────────────────────────────────────────────
    ctx.font = "5px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const districtLabelPositions: {
      label: string;
      col: number;
      row: number;
    }[] = [
      { label: "SLUMS", col: 0, row: 0 },
      { label: "IND", col: GRID_SIZE - 1, row: 0 },
      { label: "LUX", col: 0, row: GRID_SIZE - 1 },
      { label: "RES", col: GRID_SIZE - 1, row: GRID_SIZE - 1 },
    ];
    for (const d of districtLabelPositions) {
      const bx = d.col * STRIDE - halfCity;
      const bz = d.row * STRIDE - halfCity;
      const [lx, lz] = worldToMap(bx, bz);
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.fillText(d.label, lx, lz);
    }
  }, [
    playerPosition,
    playerYaw,
    npcPositions,
    policeUnits,
    vehicles,
    questTargetPosition,
  ]);

  return (
    <div
      data-ocid="hud.minimap"
      style={{
        position: "absolute",
        top: "16px",
        right: "16px",
        width: `${MAP_SIZE}px`,
        height: `${MAP_SIZE}px`,
        border: "1px solid rgba(0,229,255,0.5)",
        borderRadius: "3px",
        overflow: "hidden",
        boxShadow:
          "0 0 16px rgba(0,229,255,0.12), inset 0 0 0 1px rgba(0,229,255,0.08)",
      }}
    >
      <canvas
        ref={canvasRef}
        width={MAP_SIZE}
        height={MAP_SIZE}
        style={{ display: "block" }}
      />
      {/* Map label */}
      <div
        style={{
          position: "absolute",
          bottom: "4px",
          left: "6px",
          fontFamily: "var(--font-mono)",
          fontSize: "9px",
          color: "rgba(0,229,255,0.5)",
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          pointerEvents: "none",
        }}
      >
        MAP
      </div>
      {/* Quest marker legend */}
      {questTargetPosition && (
        <div
          style={{
            position: "absolute",
            bottom: "4px",
            right: "6px",
            display: "flex",
            alignItems: "center",
            gap: "4px",
            pointerEvents: "none",
          }}
        >
          <span
            style={{
              width: "7px",
              height: "7px",
              borderRadius: "50%",
              background: "rgba(255,210,0,0.9)",
              display: "inline-block",
            }}
          />
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "8px",
              color: "rgba(255,210,0,0.7)",
              letterSpacing: "0.06em",
            }}
          >
            OBJ
          </span>
        </div>
      )}
    </div>
  );
}
