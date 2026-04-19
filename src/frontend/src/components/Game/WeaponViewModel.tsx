import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { WEAPON_DEFINITIONS } from "../../constants/worldConfig";
import type { Vec3, WeaponCategory, WeaponId } from "../../types/game";

interface WeaponViewModelProps {
  equippedWeaponId: WeaponId | null;
  playerPosition: Vec3;
  playerYaw: number;
  flashActive: boolean;
}

// Pre-allocated vectors — avoid per-frame GC
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _handPos = new THREE.Vector3();

const CATEGORY_COLORS: Record<WeaponCategory, string> = {
  melee: "#7a4a20",
  "small-arms": "#888888",
  heavy: "#333333",
  ordnance: "#aa1111",
};

function MeleeModel({ color }: { color: string }) {
  return (
    <mesh>
      <boxGeometry args={[0.08, 0.5, 0.08]} />
      <meshStandardMaterial color={color} roughness={0.6} metalness={0.3} />
    </mesh>
  );
}

function SmallArmsModel({ color }: { color: string }) {
  return (
    <group>
      {/* Grip */}
      <mesh position={[0, -0.08, 0]}>
        <boxGeometry args={[0.06, 0.16, 0.1]} />
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.5} />
      </mesh>
      {/* Barrel */}
      <mesh position={[0, 0.04, -0.14]}>
        <boxGeometry args={[0.05, 0.05, 0.22]} />
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.7} />
      </mesh>
    </group>
  );
}

function HeavyModel({ color }: { color: string }) {
  return (
    <group>
      {/* Body */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.09, 0.12, 0.32]} />
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.7} />
      </mesh>
      {/* Long barrel */}
      <mesh position={[0, 0.02, -0.32]}>
        <boxGeometry args={[0.05, 0.05, 0.32]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.8} />
      </mesh>
    </group>
  );
}

function OrdnanceModel({ color }: { color: string }) {
  return (
    <group>
      {/* Box body */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.1, 0.14, 0.24]} />
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.4} />
      </mesh>
      {/* Grenade sphere */}
      <mesh position={[0, 0.12, 0]}>
        <sphereGeometry args={[0.06, 8, 6]} />
        <meshStandardMaterial color="#44bb22" roughness={0.7} metalness={0.2} />
      </mesh>
    </group>
  );
}

function MuzzleFlash() {
  return (
    <mesh position={[0, 0, -0.5]}>
      <sphereGeometry args={[0.07, 6, 5]} />
      <meshStandardMaterial
        color="white"
        emissive="white"
        emissiveIntensity={8}
        roughness={0}
        metalness={0}
      />
    </mesh>
  );
}

export function WeaponViewModel({
  equippedWeaponId,
  playerPosition,
  playerYaw,
  flashActive,
}: WeaponViewModelProps) {
  const groupRef = useRef<THREE.Group>(null);

  const weaponDef = useMemo(
    () =>
      equippedWeaponId
        ? (WEAPON_DEFINITIONS.find((w) => w.id === equippedWeaponId) ?? null)
        : null,
    [equippedWeaponId],
  );

  useFrame(() => {
    if (!groupRef.current || !weaponDef) return;

    // Compute right-hand position based on player pos and yaw
    _forward.set(
      Math.sin(playerYaw + Math.PI),
      0,
      Math.cos(playerYaw + Math.PI),
    );
    _right.set(
      Math.sin(playerYaw + Math.PI + Math.PI / 2),
      0,
      Math.cos(playerYaw + Math.PI + Math.PI / 2),
    );

    _handPos.set(playerPosition.x, playerPosition.y, playerPosition.z);
    _handPos.addScaledVector(_forward, 0.5);
    _handPos.addScaledVector(_right, 0.3);
    _handPos.y += 0.6; // shoulder height

    groupRef.current.position.copy(_handPos);
    groupRef.current.rotation.y = playerYaw + Math.PI;
  });

  if (!weaponDef) return null;

  const color = CATEGORY_COLORS[weaponDef.category];

  return (
    <group ref={groupRef} data-ocid="weapon.viewmodel">
      {weaponDef.category === "melee" && <MeleeModel color={color} />}
      {weaponDef.category === "small-arms" && <SmallArmsModel color={color} />}
      {weaponDef.category === "heavy" && <HeavyModel color={color} />}
      {weaponDef.category === "ordnance" && <OrdnanceModel color={color} />}
      {flashActive && <MuzzleFlash />}
    </group>
  );
}
