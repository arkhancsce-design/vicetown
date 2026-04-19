import { useBox } from "@react-three/cannon";
import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  BLOCK_SIZE,
  FALL_DAMAGE_THRESHOLD,
  GRID_SIZE,
  PLAYER_JUMP_VELOCITY,
  PLAYER_MAX_STAMINA,
  PLAYER_RUN_SPEED,
  PLAYER_WALK_SPEED,
  ROAD_WIDTH,
  SAFEHOUSE_POSITIONS,
  STAMINA_DRAIN_RATE,
  STAMINA_REGEN_RATE,
  WEAPON_DEFINITIONS,
} from "../../constants/worldConfig";
import { useGameStore } from "../../store/gameStore";
import { useVehicleStore } from "../../store/vehicleStore";
import { useWeaponStore } from "../../store/weaponStore";
import type { WeaponCategory } from "../../types/game";
import VehicleController from "./VehicleController";
import { getDistrictForBlock } from "./World";

// ── Camera config ─────────────────────────────────────────────────────────────
const CAM_DISTANCE_FOOT = 5;
const CAM_DISTANCE_VEHICLE = 8;
const CAM_HEIGHT = 3;
const CAM_TARGET_OFFSET_Y = 1.5;
const CAM_LERP = 0.1;
const LOOK_SENSITIVITY = 0.002;
const PITCH_MIN_FOOT = -Math.PI / 6; // -30°
const PITCH_MAX_FOOT = Math.PI / 3; // 60°
const PITCH_MIN_VEHICLE = (10 * Math.PI) / 180; // 10°
const PITCH_MAX_VEHICLE = (40 * Math.PI) / 180; // 40°
const SAVE_INTERVAL = 60;
const DISTRICT_CHECK_INTERVAL = 120;

// Block stride for district detection
const BLOCK_STRIDE = BLOCK_SIZE + ROAD_WIDTH;
const HALF_CITY = (BLOCK_STRIDE * (GRID_SIZE - 1)) / 2;

// Safehouse proximity threshold (squared for perf)
const SAFEHOUSE_RADIUS_SQ = 5 * 5;

// Pre-allocated reusable vectors — never inside useFrame
const _dir = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, "YXZ");
const _camOffset = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _currentCamPos = new THREE.Vector3();

// Weapon category → digit key code mapping
const CATEGORY_KEYS: Record<WeaponCategory, string> = {
  melee: "Digit1",
  "small-arms": "Digit2",
  heavy: "Digit3",
  ordnance: "Digit4",
};

interface PlayerProps {
  onPositionUpdate?: (pos: { x: number; y: number; z: number }) => void;
  onYawUpdate?: (yaw: number) => void;
  onInteract?: () => void;
  onEnterSafehouse?: () => void;
  onWeaponTabToggle?: () => void;
}

export function Player({
  onPositionUpdate,
  onYawUpdate,
  onInteract,
  onEnterSafehouse,
  onWeaponTabToggle,
}: PlayerProps) {
  const { camera, gl } = useThree();

  // ── Store selectors ───────────────────────────────────────────────────────
  const setPosition = useGameStore((s) => s.setPlayerPosition);
  const setYaw = useGameStore((s) => s.setPlayerYaw);
  const setStamina = useGameStore((s) => s.setStamina);
  const setHealth = useGameStore((s) => s.setHealth);
  const resetPlayer = useGameStore((s) => s.resetPlayer);
  const setActiveDistrict = useGameStore((s) => s.setActiveDistrict);
  const activeDistrict = useGameStore((s) => s.activeDistrict);
  const savedPos = useGameStore((s) => s.playerPosition);
  const savedYaw = useGameStore((s) => s.playerYaw);
  const initialHealth = useGameStore((s) => s.health);
  const initialStamina = useGameStore((s) => s.stamina);

  // Vehicle store
  const driverVehicleId = useVehicleStore((s) => s.driverVehicleId);
  const getDriverVehicle = useVehicleStore((s) => s.getDriverVehicle);

  // Weapon store
  const inventory = useWeaponStore((s) => s.inventory);
  const equippedId = useWeaponStore((s) => s.equipped);
  const equipWeapon = useWeaponStore((s) => s.equipWeapon);
  const cycleWeapon = useWeaponStore((s) => s.cycleWeapon);

  // ── Local state ───────────────────────────────────────────────────────────
  const [isRunning, setIsRunning] = useState(false);
  const isRunningRef = useRef(false);

  // ── Input ─────────────────────────────────────────────────────────────────
  const keys = useRef<Record<string, boolean>>({});

  // ── Camera angles ─────────────────────────────────────────────────────────
  const yaw = useRef(savedYaw);
  const pitch = useRef(0);

  // ── Physics tracking ──────────────────────────────────────────────────────
  const velocity = useRef(new THREE.Vector3());
  const position = useRef(
    new THREE.Vector3(savedPos.x, savedPos.y, savedPos.z),
  );
  const prevVelY = useRef(0);
  const prevPosY = useRef(savedPos.y);
  const peakY = useRef(savedPos.y);
  const isGrounded = useRef(false);

  // ── Game state refs (hot path) ────────────────────────────────────────────
  const healthRef = useRef(initialHealth);
  const staminaRef = useRef(initialStamina);
  const inVehicleRef = useRef(!!driverVehicleId);

  // ── Frame counters ────────────────────────────────────────────────────────
  const frameCount = useRef(0);
  const districtFrame = useRef(0);

  // ── Inventory snapshot ref (hot path — no Zustand subscription in useFrame) ─
  const inventoryRef = useRef(inventory);
  useEffect(() => {
    inventoryRef.current = inventory;
  }, [inventory]);

  // ── Active district ref (skip redundant setActiveDistrict calls) ──────────
  const activeDistrictRef = useRef(activeDistrict);
  useEffect(() => {
    activeDistrictRef.current = activeDistrict;
  }, [activeDistrict]);

  // ── Sync inVehicle ref ────────────────────────────────────────────────────
  useEffect(() => {
    inVehicleRef.current = !!driverVehicleId;
  }, [driverVehicleId]);

  // ── Physics body — useBox with fixedRotation ──────────────────────────────
  const [bodyRef, api] = useBox<THREE.Group>(() => ({
    mass: 70,
    position: [savedPos.x, savedPos.y, savedPos.z],
    args: [0.5, 1.8, 0.5],
    fixedRotation: true,
    linearDamping: 0.9,
    angularDamping: 1.0,
    material: { friction: 0.1, restitution: 0 },
  }));

  // ── Physics subscriptions ─────────────────────────────────────────────────
  useEffect(() => {
    const unsub = api.velocity.subscribe((v) => {
      velocity.current.set(v[0], v[1], v[2]);
      isGrounded.current = Math.abs(v[1]) < 0.3;
    });
    return unsub;
  }, [api.velocity]);

  useEffect(() => {
    const unsub = api.position.subscribe((p) => {
      position.current.set(p[0], p[1], p[2]);
    });
    return unsub;
  }, [api.position]);

  useEffect(() => {
    isRunningRef.current = isRunning;
  }, [isRunning]);

  // ── Pointer lock ──────────────────────────────────────────────────────────
  const handleClick = useCallback(() => {
    gl.domElement.requestPointerLock();
  }, [gl]);

  // ── Vehicle exit — re-enable foot physics at spawn position ──────────────
  const handleVehicleExit = useCallback(() => {
    // VehicleController already called exitVehicle + setPlayerPosition + setInVehicle(false)
    const newPos = useGameStore.getState().playerPosition;
    api.position.set(newPos.x, newPos.y, newPos.z);
    api.velocity.set(0, 0, 0);
    position.current.set(newPos.x, newPos.y, newPos.z);
    peakY.current = newPos.y;
    inVehicleRef.current = false;
  }, [api]);

  // ── Vehicle position sync — camera follows vehicle each frame ─────────────
  const handleVehiclePositionUpdate = useCallback(
    (pos: { x: number; y: number; z: number }, rot: number) => {
      position.current.set(pos.x, pos.y, pos.z);
      yaw.current = rot;
    },
    [],
  );

  // ── Equip first inventory weapon of a given category ─────────────────────
  const equipByCategory = useCallback(
    (category: WeaponCategory) => {
      const inv = inventoryRef.current;
      const match = WEAPON_DEFINITIONS.find(
        (w) => w.category === category && inv.includes(w.id),
      );
      if (match) equipWeapon(match.id);
    },
    [equipWeapon],
  );

  // ── Safehouse proximity check ─────────────────────────────────────────────
  const isNearSafehouse = useCallback((pos: THREE.Vector3): boolean => {
    for (const sh of SAFEHOUSE_POSITIONS) {
      const dx = pos.x - sh.position.x;
      const dz = pos.z - sh.position.z;
      if (dx * dx + dz * dz < SAFEHOUSE_RADIUS_SQ) return true;
    }
    return false;
  }, []);

  // ── Input event setup ─────────────────────────────────────────────────────
  useEffect(() => {
    const onLockChange = () => {
      // pointer lock state is read inline from document.pointerLockElement
    };

    const onKeyDown = (e: KeyboardEvent) => {
      keys.current[e.code] = true;

      if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
        setIsRunning(true);
      }

      // E key — safehouse check takes priority over generic interact
      if (e.code === "KeyE") {
        if (isNearSafehouse(position.current)) {
          onEnterSafehouse?.();
        } else {
          onInteract?.();
        }
      }

      // Tab — weapon inventory panel toggle
      if (e.code === "Tab") {
        e.preventDefault();
        onWeaponTabToggle?.();
      }

      // Digit1-4 weapon slot equip by category
      for (const [cat, code] of Object.entries(CATEGORY_KEYS)) {
        if (e.code === code) {
          equipByCategory(cat as WeaponCategory);
          break;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
        setIsRunning(false);
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== gl.domElement) return;
      yaw.current -= e.movementX * LOOK_SENSITIVITY;
      pitch.current -= e.movementY * LOOK_SENSITIVITY;
      const pitchMin = inVehicleRef.current
        ? PITCH_MIN_VEHICLE
        : PITCH_MIN_FOOT;
      const pitchMax = inVehicleRef.current
        ? PITCH_MAX_VEHICLE
        : PITCH_MAX_FOOT;
      pitch.current = Math.max(pitchMin, Math.min(pitchMax, pitch.current));
    };

    // Mouse wheel — cycle through inventory
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY !== 0) cycleWeapon();
    };

    document.addEventListener("pointerlockchange", onLockChange);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("wheel", onWheel, { passive: true });
    gl.domElement.addEventListener("click", handleClick);

    return () => {
      document.removeEventListener("pointerlockchange", onLockChange);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("wheel", onWheel);
      gl.domElement.removeEventListener("click", handleClick);
      // Persist on unmount
      setPosition({
        x: position.current.x,
        y: position.current.y,
        z: position.current.z,
      });
      setYaw(yaw.current);
      setStamina(Math.round(staminaRef.current));
    };
  }, [
    gl,
    handleClick,
    setPosition,
    setYaw,
    setStamina,
    onInteract,
    onEnterSafehouse,
    onWeaponTabToggle,
    equipByCategory,
    cycleWeapon,
    isNearSafehouse,
  ]);

  // ── Main frame loop ────────────────────────────────────────────────────────
  useFrame((_, delta) => {
    const inVehicle = inVehicleRef.current;
    const locked = document.pointerLockElement === gl.domElement;

    // ── Vehicle mode: camera follows vehicle, foot physics suspended ───────
    if (inVehicle) {
      const camDist = CAM_DISTANCE_VEHICLE;
      _camTarget.set(
        position.current.x,
        position.current.y + CAM_TARGET_OFFSET_Y,
        position.current.z,
      );
      _camOffset.set(
        -Math.sin(yaw.current) * Math.cos(pitch.current) * camDist,
        Math.sin(pitch.current) * camDist + CAM_HEIGHT,
        -Math.cos(yaw.current) * Math.cos(pitch.current) * camDist,
      );
      _desiredCamPos.copy(_camTarget).add(_camOffset);
      _currentCamPos.copy(camera.position);
      _currentCamPos.lerp(_desiredCamPos, CAM_LERP);
      camera.position.copy(_currentCamPos);
      camera.lookAt(_camTarget);
      return;
    }

    // ── Stamina ───────────────────────────────────────────────────────────
    const moving =
      keys.current.KeyW ||
      keys.current.KeyS ||
      keys.current.KeyA ||
      keys.current.KeyD;

    const canRun = isRunningRef.current && staminaRef.current > 0;

    if (canRun && moving) {
      staminaRef.current = Math.max(
        0,
        staminaRef.current - STAMINA_DRAIN_RATE * delta,
      );
      if (staminaRef.current === 0) setIsRunning(false);
    } else {
      staminaRef.current = Math.min(
        PLAYER_MAX_STAMINA,
        staminaRef.current + STAMINA_REGEN_RATE * delta,
      );
    }

    // ── Movement ──────────────────────────────────────────────────────────
    if (locked) {
      const speed = canRun ? PLAYER_RUN_SPEED : PLAYER_WALK_SPEED;

      _dir.set(0, 0, 0);
      if (keys.current.KeyW) _dir.z -= 1;
      if (keys.current.KeyS) _dir.z += 1;
      if (keys.current.KeyA) _dir.x -= 1;
      if (keys.current.KeyD) _dir.x += 1;

      if (_dir.lengthSq() > 0) {
        _dir.normalize();
        _euler.set(0, yaw.current, 0);
        _dir.applyEuler(_euler);
        api.velocity.set(_dir.x * speed, velocity.current.y, _dir.z * speed);
      } else {
        api.velocity.set(0, velocity.current.y, 0);
      }

      if (keys.current.Space && isGrounded.current) {
        api.velocity.set(
          velocity.current.x,
          PLAYER_JUMP_VELOCITY,
          velocity.current.z,
        );
        isGrounded.current = false;
        peakY.current = position.current.y;
      }
    }

    // ── Fall damage ────────────────────────────────────────────────────────
    if (!isGrounded.current && position.current.y > peakY.current) {
      peakY.current = position.current.y;
    }

    const justLanded =
      prevVelY.current < -0.5 && Math.abs(velocity.current.y) < 0.5;

    if (justLanded) {
      const fallDistance = peakY.current - position.current.y;
      if (fallDistance > FALL_DAMAGE_THRESHOLD) {
        const damage = (fallDistance - FALL_DAMAGE_THRESHOLD) * 8;
        const newHealth = Math.max(0, healthRef.current - damage);
        healthRef.current = newHealth;
        setHealth(newHealth);
        if (newHealth <= 0) {
          resetPlayer();
          healthRef.current = 100;
          staminaRef.current = PLAYER_MAX_STAMINA;
          api.position.set(0, 2, 0);
          api.velocity.set(0, 0, 0);
          position.current.set(0, 2, 0);
          yaw.current = 0;
          pitch.current = 0;
          peakY.current = 2;
        }
      }
      peakY.current = position.current.y;
    }

    prevVelY.current = velocity.current.y;
    prevPosY.current = position.current.y;

    // ── Third-person camera ────────────────────────────────────────────────
    _camTarget.set(
      position.current.x,
      position.current.y + CAM_TARGET_OFFSET_Y,
      position.current.z,
    );
    _camOffset.set(
      -Math.sin(yaw.current) * Math.cos(pitch.current) * CAM_DISTANCE_FOOT,
      Math.sin(pitch.current) * CAM_DISTANCE_FOOT + CAM_HEIGHT,
      -Math.cos(yaw.current) * Math.cos(pitch.current) * CAM_DISTANCE_FOOT,
    );
    _desiredCamPos.copy(_camTarget).add(_camOffset);
    _currentCamPos.copy(camera.position);
    _currentCamPos.lerp(_desiredCamPos, CAM_LERP);
    camera.position.copy(_currentCamPos);
    camera.lookAt(_camTarget);

    // ── District detection (every 120 frames) ─────────────────────────────
    districtFrame.current++;
    if (districtFrame.current >= DISTRICT_CHECK_INTERVAL) {
      districtFrame.current = 0;
      const gridCol = Math.max(
        0,
        Math.min(
          GRID_SIZE - 1,
          Math.floor((position.current.x + HALF_CITY) / BLOCK_STRIDE),
        ),
      );
      const gridRow = Math.max(
        0,
        Math.min(
          GRID_SIZE - 1,
          Math.floor((position.current.z + HALF_CITY) / BLOCK_STRIDE),
        ),
      );
      const district = getDistrictForBlock(gridCol, gridRow);
      if (district !== activeDistrictRef.current) {
        activeDistrictRef.current = district;
        setActiveDistrict(district);
      }
    }

    // ── Periodic persistence ───────────────────────────────────────────────
    frameCount.current++;
    if (frameCount.current >= SAVE_INTERVAL) {
      frameCount.current = 0;
      const pos = {
        x: position.current.x,
        y: position.current.y,
        z: position.current.z,
      };
      setPosition(pos);
      onPositionUpdate?.(pos);
      setYaw(yaw.current);
      onYawUpdate?.(yaw.current);
      setStamina(Math.round(staminaRef.current));
    }
  });

  // ── Derive active vehicle for VehicleController ────────────────────────────
  const activeVehicle = driverVehicleId ? getDriverVehicle() : null;

  // ── Equipped weapon definition for hold pose ──────────────────────────────
  const equippedDef = useMemo(
    () =>
      equippedId ? WEAPON_DEFINITIONS.find((w) => w.id === equippedId) : null,
    [equippedId],
  );

  return (
    <>
      {/* VehicleController — active only while driving */}
      {activeVehicle && (
        <VehicleController
          vehicle={activeVehicle}
          onExit={handleVehicleExit}
          onPositionUpdate={handleVehiclePositionUpdate}
        />
      )}

      {/* Player body — hidden while in vehicle */}
      <group ref={bodyRef} visible={!driverVehicleId}>
        {/* Torso */}
        <mesh position={[0, 0, 0]} castShadow>
          <boxGeometry args={[0.5, 1.2, 0.5]} />
          <meshStandardMaterial
            color="#1e3a8a"
            emissive="#1e40af"
            emissiveIntensity={0.15}
            roughness={0.7}
            metalness={0.3}
          />
        </mesh>

        {/* Head */}
        <mesh position={[0, 0.8, 0]} castShadow>
          <boxGeometry args={[0.4, 0.4, 0.4]} />
          <meshStandardMaterial
            color="#2563eb"
            emissive="#3b82f6"
            emissiveIntensity={0.2}
            roughness={0.6}
            metalness={0.25}
          />
        </mesh>

        {/* Weapon hold pose — right arm + weapon proxy when a weapon is equipped */}
        {equippedDef && (
          <group
            position={[0.35, 0.1, -0.3]}
            rotation={[
              equippedDef.category === "melee" ? -0.4 : -0.6,
              0.3,
              equippedDef.category === "melee" ? 0.5 : 0.1,
            ]}
          >
            {/* Arm segment */}
            <mesh position={[0, 0, 0]} castShadow>
              <boxGeometry args={[0.12, 0.55, 0.12]} />
              <meshStandardMaterial
                color="#1e3a8a"
                roughness={0.7}
                metalness={0.2}
              />
            </mesh>
            {/* Weapon proxy mesh — geometry varies by category */}
            <mesh
              position={[
                0,
                equippedDef.category === "heavy" ? -0.55 : -0.4,
                equippedDef.category === "melee" ? -0.1 : 0,
              ]}
              castShadow
            >
              <boxGeometry
                args={
                  equippedDef.category === "melee"
                    ? [0.08, 0.8, 0.08]
                    : equippedDef.category === "ordnance"
                      ? [0.14, 0.5, 0.14]
                      : [0.07, 0.6, 0.07]
                }
              />
              <meshStandardMaterial
                color={
                  equippedDef.category === "melee"
                    ? "#78350f"
                    : equippedDef.category === "ordnance"
                      ? "#7f1d1d"
                      : "#1c1c1c"
                }
                roughness={0.6}
                metalness={equippedDef.category === "melee" ? 0.3 : 0.8}
                emissive={
                  equippedDef.category === "ordnance" ? "#ef4444" : "#000000"
                }
                emissiveIntensity={
                  equippedDef.category === "ordnance" ? 0.15 : 0
                }
              />
            </mesh>
          </group>
        )}
      </group>
    </>
  );
}
