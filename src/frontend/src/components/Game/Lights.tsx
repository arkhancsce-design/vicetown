import type { ReactNode } from "react";
import { useGameStore } from "../../store/gameStore";

interface LightsProps {
  isDay: boolean;
}

export function Lights({ isDay }: LightsProps): ReactNode {
  const weather = useGameStore((s) => s.weather);
  const isRaining = weather === "rain";

  const sunIntensity = isDay ? 2.5 : 0.08;
  const ambientBase = isDay ? 0.6 : 0.15;
  // Rain dims ambient by 30%
  const ambientIntensity = isRaining ? ambientBase * 0.7 : ambientBase;

  const sunColor: string = isDay
    ? isRaining
      ? "#b0c4d8"
      : "#ffe8c0"
    : "#1a1a4e";
  const sunPosition: [number, number, number] = isDay
    ? [80, 120, 60]
    : [-80, 60, -60];

  return (
    <>
      <ambientLight
        intensity={ambientIntensity}
        color={
          isRaining
            ? isDay
              ? "#8aaabb"
              : "#223344"
            : isDay
              ? "#ffffff"
              : "#334466"
        }
      />
      <directionalLight
        castShadow
        position={sunPosition}
        intensity={isRaining ? sunIntensity * 0.6 : sunIntensity}
        color={sunColor}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.5}
        shadow-camera-far={400}
        shadow-camera-left={-100}
        shadow-camera-right={100}
        shadow-camera-top={100}
        shadow-camera-bottom={-100}
        shadow-bias={-0.0005}
      />

      {/* Rain overcast — blue-grey fill from above */}
      {isRaining && (
        <directionalLight
          position={[0, 80, 0]}
          intensity={isDay ? 0.9 : 0.3}
          color="#8aabcc"
        />
      )}

      {/* Neon fill lights for night */}
      {!isDay && (
        <>
          <pointLight
            position={[0, 8, 0]}
            intensity={isRaining ? 0.5 : 0.8}
            color="#00e5ff"
            distance={40}
          />
          <pointLight
            position={[40, 6, 40]}
            intensity={isRaining ? 0.4 : 0.6}
            color="#ff2d78"
            distance={35}
          />
          <pointLight
            position={[-40, 6, -40]}
            intensity={isRaining ? 0.4 : 0.6}
            color="#b6ff0d"
            distance={35}
          />
        </>
      )}
    </>
  );
}
