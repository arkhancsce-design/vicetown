import { useMemo } from "react";
import * as THREE from "three";
import { WARDROBE_OPTIONS } from "../../constants/worldConfig";
import { useGameStore } from "../../store/gameStore";
import type { Vec3 } from "../../types/game";

interface PlayerMeshProps {
  playerPosition: Vec3;
  playerYaw: number;
  isInVehicle: boolean;
}

const SKIN_COLOR = "#c68642";

// Reusable geometry descriptors — avoids recreating inline JSX every render
// [width, height, depth]
type BoxArgs = [number, number, number];

interface PartDef {
  args: BoxArgs;
  position: [number, number, number];
  colorKey: "hat" | "top" | "bottom" | "shoes" | "skin";
}

const PARTS: PartDef[] = [
  // Head
  { args: [0.35, 0.35, 0.35], position: [0, 0.93, 0], colorKey: "skin" },
  // Torso
  { args: [0.5, 0.7, 0.3], position: [0, 0.4, 0], colorKey: "top" },
  // Left arm
  { args: [0.15, 0.5, 0.15], position: [-0.33, 0.35, 0], colorKey: "top" },
  // Right arm
  { args: [0.15, 0.5, 0.15], position: [0.33, 0.35, 0], colorKey: "top" },
  // Left leg
  { args: [0.18, 0.6, 0.18], position: [-0.14, -0.25, 0], colorKey: "bottom" },
  // Right leg
  { args: [0.18, 0.6, 0.18], position: [0.14, -0.25, 0], colorKey: "bottom" },
  // Left shoe
  {
    args: [0.22, 0.15, 0.22],
    position: [-0.14, -0.63, 0.02],
    colorKey: "shoes",
  },
  // Right shoe
  {
    args: [0.22, 0.15, 0.22],
    position: [0.14, -0.63, 0.02],
    colorKey: "shoes",
  },
];

const HAT_ARGS: BoxArgs = [0.42, 0.18, 0.42];
const HAT_POS: [number, number, number] = [0, 1.21, 0];

export function PlayerMesh({
  playerPosition,
  playerYaw,
  isInVehicle,
}: PlayerMeshProps) {
  const wardrobe = useGameStore((s) => s.wardrobe);

  const colors = useMemo(() => {
    const hatOpt = WARDROBE_OPTIONS.hat.find((o) => o.id === wardrobe.hat);
    const topOpt = WARDROBE_OPTIONS.top.find((o) => o.id === wardrobe.top);
    const bottomOpt = WARDROBE_OPTIONS.bottom.find(
      (o) => o.id === wardrobe.bottom,
    );
    const shoesOpt = WARDROBE_OPTIONS.shoes.find(
      (o) => o.id === wardrobe.shoes,
    );
    return {
      hat: hatOpt?.color ?? "transparent",
      top: topOpt?.color ?? "#334455",
      bottom: bottomOpt?.color ?? "#2a4a7f",
      shoes: shoesOpt?.color ?? "#111111",
      skin: SKIN_COLOR,
    };
  }, [wardrobe]);

  if (isInVehicle) return null;

  return (
    <group
      position={[playerPosition.x, playerPosition.y - 0.9, playerPosition.z]}
      rotation={[0, playerYaw + Math.PI, 0]}
    >
      {/* Body parts */}
      {PARTS.map((part) => {
        const color = colors[part.colorKey];
        // Skip if "transparent" (hat:none fallback)
        if (color === "transparent" && part.colorKey === "hat") return null;
        const key = `${part.colorKey}-${part.position[0]}-${part.position[1]}`;
        return (
          <mesh key={key} position={part.position} castShadow>
            <boxGeometry args={part.args} />
            <meshStandardMaterial
              color={color}
              roughness={0.75}
              metalness={0.1}
            />
          </mesh>
        );
      })}

      {/* Hat — only render if not "none"/transparent */}
      {colors.hat !== "transparent" && (
        <mesh position={HAT_POS} castShadow>
          <boxGeometry args={HAT_ARGS} />
          <meshStandardMaterial
            color={colors.hat}
            roughness={0.65}
            metalness={0.15}
          />
        </mesh>
      )}

      {/* Shadow blob under feet */}
      <mesh
        position={[0, -0.72, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[0.6, 0.6]} />
        <meshStandardMaterial
          color="#000000"
          transparent
          opacity={0.18}
          roughness={1}
          metalness={0}
        />
      </mesh>
    </group>
  );
}

// Helper: pre-allocated Vector3 for external use (exported for potential reuse)
export const PLAYER_MESH_Y_OFFSET = new THREE.Vector3(0, -0.9, 0);
