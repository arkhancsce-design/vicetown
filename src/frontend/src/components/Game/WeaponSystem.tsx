import { useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { WEAPON_DEFINITIONS } from "../../constants/worldConfig";
import { useGameStore } from "../../store/gameStore";
import { useWeaponStore } from "../../store/weaponStore";
import type { WeaponId } from "../../types/game";
import { WeaponPickup } from "./WeaponPickup";
import { WeaponViewModel } from "./WeaponViewModel";

// Pre-allocated raycasting helpers — no per-click GC
const _raycaster = new THREE.Raycaster();
const _camDir = new THREE.Vector3();
const _npcVec = new THREE.Vector3();
const _playerVec = new THREE.Vector3();

// Flash duration in frames
const FLASH_FRAMES = 3;

export default function WeaponSystem() {
  const { camera, scene } = useThree();

  const spawnedPickups = useWeaponStore((s) => s.spawnedPickups);
  const equipped = useWeaponStore((s) => s.equipped);
  const initPickups = useWeaponStore((s) => s.initPickups);
  const removePickup = useWeaponStore((s) => s.removePickup);
  const pickupWeapon = useWeaponStore((s) => s.pickupWeapon);

  const playerPosition = useGameStore((s) => s.playerPosition);
  const playerYaw = useGameStore((s) => s.playerYaw);
  const isInVehicle = useGameStore((s) => s.isInVehicle);
  const increaseWanted = useGameStore((s) => s.increaseWanted);

  const lastFireTimeRef = useRef(0);
  const flashFramesRef = useRef(0);
  const [flashActive, setFlashActive] = useState(false);

  // Build a weapon definition lookup once
  const weaponDefMap = useMemo(
    () => new Map(WEAPON_DEFINITIONS.map((w) => [w.id, w])),
    [],
  );

  // Spawn pickups on mount — read store state directly to avoid stale closure
  const didInitRef = useRef(false);
  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;
    if (useWeaponStore.getState().spawnedPickups.length === 0) {
      initPickups();
    }
  }, [initPickups]);

  // Muzzle flash — decrement frame counter each rAF tick
  useEffect(() => {
    if (!flashActive) return;
    let rafId: number;
    const tick = () => {
      flashFramesRef.current -= 1;
      if (flashFramesRef.current <= 0) {
        setFlashActive(false);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [flashActive]);

  const handleAttack = useCallback(() => {
    if (!equipped) return;
    const weaponDef = weaponDefMap.get(equipped);
    if (!weaponDef) return;

    const now = performance.now() / 1000;
    if (now - lastFireTimeRef.current < weaponDef.cooldown) return;
    lastFireTimeRef.current = now;

    // Muzzle flash
    flashFramesRef.current = FLASH_FRAMES;
    setFlashActive(true);

    if (weaponDef.ammoType === "ranged") {
      // Raycast from camera centre
      camera.getWorldDirection(_camDir);
      _raycaster.set(camera.position, _camDir);
      const hits = _raycaster.intersectObjects(scene.children, true);

      // Check if any hit object is an NPC (userData.npcId) within weapon range
      _playerVec.set(playerPosition.x, playerPosition.y, playerPosition.z);

      for (const hit of hits) {
        if (hit.distance > weaponDef.range) break;
        const obj = hit.object;
        // Walk up hierarchy to find npcId marker
        let cur: THREE.Object3D | null = obj;
        let npcId: string | undefined;
        while (cur) {
          if (cur.userData.npcId) {
            npcId = cur.userData.npcId as string;
            break;
          }
          cur = cur.parent;
        }
        if (npcId) {
          increaseWanted();
          break;
        }
      }
    } else {
      // Melee / ordnance AOE
      const areaRadius = weaponDef.areaRadius ?? weaponDef.range;
      _playerVec.set(playerPosition.x, playerPosition.y, playerPosition.z);

      // Check all scene objects with npcId userData within areaRadius
      scene.traverse((obj) => {
        if (!obj.userData.npcId) return;
        _npcVec.setFromMatrixPosition(obj.matrixWorld);
        if (_playerVec.distanceTo(_npcVec) <= areaRadius) {
          increaseWanted();
        }
      });
    }
  }, [equipped, weaponDefMap, camera, scene, playerPosition, increaseWanted]);

  // Listen for mouse clicks when pointer is locked
  useEffect(() => {
    const onClick = () => {
      if (document.pointerLockElement === null) return;
      if (isInVehicle) return;
      handleAttack();
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [handleAttack, isInVehicle]);

  // Pickup handler — called from WeaponPickup E-key press
  const handlePickup = useCallback(
    (id: string, weaponId: WeaponId) => {
      pickupWeapon(weaponId);
      removePickup(id);
    },
    [pickupWeapon, removePickup],
  );

  return (
    <>
      {/* Render world pickups */}
      {spawnedPickups.map((pickup) => {
        const def = weaponDefMap.get(pickup.weaponId);
        if (!def) return null;
        return (
          <WeaponPickup
            key={pickup.id}
            pickup={pickup}
            playerPosition={playerPosition}
            weaponName={def.name}
            weaponCategory={def.category}
            onPickup={handlePickup}
          />
        );
      })}

      {/* Render held weapon view-model */}
      {equipped && (
        <WeaponViewModel
          equippedWeaponId={equipped}
          playerPosition={playerPosition}
          playerYaw={playerYaw}
          flashActive={flashActive}
        />
      )}
    </>
  );
}

// Named export alias for consumers that prefer named imports
export { WeaponSystem };
