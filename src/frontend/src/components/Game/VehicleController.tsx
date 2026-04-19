import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { VEHICLE_CLASSES } from "../../constants/worldConfig";
import { useGameStore } from "../../store/gameStore";
import { useVehicleStore } from "../../store/vehicleStore";
import type { Vec3, VehicleState } from "../../types/game";

interface VehicleControllerProps {
  vehicle: VehicleState;
  onExit: () => void;
  onPositionUpdate: (pos: Vec3, rot: number) => void;
}

const DAMAGE_VELOCITY_THRESHOLD = 12;
const MOMENTUM_LERP = 0.08;
const ROTATION_SPEED = 2.0;

export default function VehicleController({
  vehicle,
  onExit,
  onPositionUpdate,
}: VehicleControllerProps) {
  const keys = useRef<Set<string>>(new Set());
  const velocityRef = useRef(0);
  const posRef = useRef<THREE.Vector3>(
    new THREE.Vector3(
      vehicle.position.x,
      vehicle.position.y,
      vehicle.position.z,
    ),
  );
  const rotRef = useRef(vehicle.rotation);
  const prevSpeed = useRef(0);

  const { exitVehicle, damageVehicle, updateVehicle } = useVehicleStore();
  const weather = useGameStore((s) => s.weather);
  const setInVehicle = useGameStore((s) => s.setInVehicle);
  const setPlayerPosition = useGameStore((s) => s.setPlayerPosition);
  const setPlayerYaw = useGameStore((s) => s.setPlayerYaw);

  const classDef = VEHICLE_CLASSES[vehicle.class];
  const baseTraction = classDef.traction;
  const maxSpeed = classDef.speed;

  // Pre-allocated vectors to avoid per-frame GC
  const moveDir = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keys.current.add(e.code);
      if (e.code === "KeyE" || e.code === "Escape") {
        handleExit();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.current.delete(e.code);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleExit() {
    exitVehicle();
    setInVehicle(false);
    // Drop player at vehicle position
    setPlayerPosition({
      x: posRef.current.x + 2,
      y: posRef.current.y + 0.5,
      z: posRef.current.z,
    });
    setPlayerYaw(rotRef.current);
    onExit();
  }

  useFrame((_, delta) => {
    const traction = weather === "rain" ? baseTraction * 0.8 : baseTraction;
    const pressed = keys.current;

    // Determine target speed from W/S
    let targetSpeed = 0;
    if (pressed.has("KeyW")) targetSpeed = maxSpeed * traction;
    if (pressed.has("KeyS")) targetSpeed = -maxSpeed * 0.5 * traction;

    // Lerp velocity toward target
    velocityRef.current = THREE.MathUtils.lerp(
      velocityRef.current,
      targetSpeed,
      MOMENTUM_LERP,
    );

    // Rotation from A/D (only meaningful when moving)
    const speedFactor = Math.abs(velocityRef.current) / maxSpeed;
    if (pressed.has("KeyA"))
      rotRef.current += ROTATION_SPEED * delta * speedFactor;
    if (pressed.has("KeyD"))
      rotRef.current -= ROTATION_SPEED * delta * speedFactor;

    // Move forward in the direction the vehicle faces
    moveDir.set(
      Math.sin(rotRef.current) * velocityRef.current * delta,
      0,
      Math.cos(rotRef.current) * velocityRef.current * delta,
    );
    posRef.current.add(moveDir);

    // Keep vehicle grounded (simple — no terrain height here)
    posRef.current.y = vehicle.position.y;

    // Collision impact damage: rapid deceleration
    const speedDelta = Math.abs(velocityRef.current - prevSpeed.current);
    if (speedDelta > DAMAGE_VELOCITY_THRESHOLD * delta) {
      const impact = speedDelta * 5;
      damageVehicle(vehicle.id, impact);
    }
    prevSpeed.current = velocityRef.current;

    // Write back to store for other components (VehicleMesh tracks this)
    const newPos: Vec3 = {
      x: posRef.current.x,
      y: posRef.current.y,
      z: posRef.current.z,
    };
    updateVehicle(vehicle.id, { position: newPos, rotation: rotRef.current });
    onPositionUpdate(newPos, rotRef.current);
  });

  return null;
}
