import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { INTERACTION_DISTANCE } from "../../constants/worldConfig";
import type { Vec3, WeaponCategory, WeaponId } from "../../types/game";

interface WeaponPickupProps {
  pickup: { id: string; position: Vec3; weaponId: WeaponId };
  playerPosition: Vec3;
  weaponName: string;
  weaponCategory: WeaponCategory;
  onPickup: (id: string, weaponId: WeaponId) => void;
}

const CATEGORY_COLORS: Record<WeaponCategory, string> = {
  melee: "#8b5c2a",
  "small-arms": "#9e9e9e",
  heavy: "#4a4a4a",
  ordnance: "#cc2222",
};

const playerVec = new THREE.Vector3();

export function WeaponPickup({
  pickup,
  playerPosition,
  weaponName,
  weaponCategory,
  onPickup,
}: WeaponPickupProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const isNearRef = useRef(false);

  const baseColor = CATEGORY_COLORS[weaponCategory];
  const emissiveColor = useMemo(() => new THREE.Color(baseColor), [baseColor]);

  // Handle E-key pickup
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "KeyE" && isNearRef.current) {
        onPickup(pickup.id, pickup.weaponId);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [pickup.id, pickup.weaponId, onPickup]);

  useFrame((_, delta) => {
    if (!meshRef.current) return;

    // Spin Y axis
    meshRef.current.rotation.y += delta * 1.2;

    // Proximity check
    playerVec.set(playerPosition.x, playerPosition.y, playerPosition.z);
    const dist = playerVec.distanceTo(
      new THREE.Vector3(
        pickup.position.x,
        pickup.position.y,
        pickup.position.z,
      ),
    );
    const near = dist < INTERACTION_DISTANCE;
    isNearRef.current = near;

    // Emissive glow when near
    const mat = meshRef.current.material as THREE.MeshStandardMaterial;
    mat.emissiveIntensity = THREE.MathUtils.lerp(
      mat.emissiveIntensity,
      near ? 1.4 : 0.2,
      delta * 8,
    );
  });

  return (
    <group position={[pickup.position.x, pickup.position.y, pickup.position.z]}>
      <mesh
        ref={meshRef}
        castShadow
        data-ocid={`weapon_pickup.item.${pickup.id}`}
      >
        <boxGeometry args={[0.3, 0.3, 0.3]} />
        <meshStandardMaterial
          color={baseColor}
          emissive={emissiveColor}
          emissiveIntensity={0.2}
          roughness={0.4}
          metalness={0.6}
        />
      </mesh>

      {/* Billboard label via drei Html */}
      <Html
        position={[0, 0.45, 0]}
        center
        distanceFactor={6}
        occlude={false}
        style={{ pointerEvents: "none" }}
      >
        <div
          style={{
            background: "rgba(0,0,0,0.7)",
            backdropFilter: "blur(4px)",
            border: `1px solid ${baseColor}`,
            borderRadius: "4px",
            padding: "2px 7px",
            color: "#ffffff",
            fontSize: "10px",
            fontFamily: "system-ui, sans-serif",
            fontWeight: 700,
            letterSpacing: "0.05em",
            whiteSpace: "nowrap",
            textShadow: `0 0 6px ${baseColor}`,
          }}
        >
          {weaponName}
          <span
            style={{
              display: "block",
              fontSize: "9px",
              opacity: 0.65,
              textAlign: "center",
            }}
          >
            [E] Pick Up
          </span>
        </div>
      </Html>
    </group>
  );
}
