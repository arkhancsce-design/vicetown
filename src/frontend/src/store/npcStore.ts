import { create } from "zustand";
import { NPC_DEFINITIONS } from "../constants/worldConfig";
import type { ActiveDialogue, NPCState } from "../types/game";

interface NPCStoreState {
  npcs: NPCState[];
  activeDialogue: ActiveDialogue | null;
  // Actions
  updateNPCPosition: (id: string, position: NPCState["position"]) => void;
  setNPCEngaged: (id: string, engaged: boolean) => void;
  showDialogue: (npcId: string, text: string) => void;
  dismissDialogue: () => void;
}

// Initialize NPC states from definitions
const initialNPCs: NPCState[] = NPC_DEFINITIONS.map((def) => ({
  id: def.id,
  name: def.name,
  color: def.color,
  position: {
    x: def.waypoints[0].x,
    y: 0,
    z: def.waypoints[0].z,
  },
  patrolIndex: 0,
  isEngaged: false,
}));

export const useNPCStore = create<NPCStoreState>()((set) => ({
  npcs: initialNPCs,
  activeDialogue: null,

  updateNPCPosition: (id, position) =>
    set((state) => ({
      npcs: state.npcs.map((npc) =>
        npc.id === id ? { ...npc, position } : npc,
      ),
    })),

  setNPCEngaged: (id, engaged) =>
    set((state) => ({
      npcs: state.npcs.map((npc) =>
        npc.id === id ? { ...npc, isEngaged: engaged } : npc,
      ),
    })),

  showDialogue: (npcId, text) => set({ activeDialogue: { npcId, text } }),

  dismissDialogue: () => set({ activeDialogue: null }),
}));
