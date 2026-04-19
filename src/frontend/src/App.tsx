import { useEffect } from "react";
import { GameCanvas } from "./components/Game/GameCanvas";
import { HUD } from "./components/Game/HUD";
import { useGameStore } from "./store/gameStore";

export default function App() {
  const resetPlayer = useGameStore((s) => s.resetPlayer);

  // If stored health is 0 on mount, respawn
  useEffect(() => {
    const health = useGameStore.getState().health;
    if (health <= 0) {
      resetPlayer();
    }
  }, [resetPlayer]);

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-background"
      data-ocid="app.root"
    >
      {/* Full-viewport 3D scene */}
      <GameCanvas />

      {/* HUD overlays — rendered on top of canvas */}
      <div
        className="absolute inset-0 pointer-events-none"
        data-ocid="app.hud_container"
      >
        {/* Re-enable pointer events for interactive HUD elements */}
        <div className="relative w-full h-full [&>*]:pointer-events-auto">
          <HUD />
        </div>
      </div>
    </div>
  );
}
