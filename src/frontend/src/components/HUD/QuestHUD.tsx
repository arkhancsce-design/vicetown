import { useEffect, useRef, useState } from "react";
import { QUEST_DEFINITIONS } from "../../constants/worldConfig";
import { useGameStore } from "../../store/gameStore";
import type {
  ActiveQuest,
  QuestDefinition,
  QuestObjective,
  Vec3,
} from "../../types/game";

interface QuestHUDProps {
  playerPosition: Vec3;
  playerYaw: number;
  activeQuest: ActiveQuest | null;
}

function getDefinition(definitionId: string): QuestDefinition | undefined {
  return QUEST_DEFINITIONS.find((q) => q.id === definitionId);
}

function angleToTarget(
  playerPos: Vec3,
  target: Vec3,
  playerYaw: number,
): number {
  const dx = target.x - playerPos.x;
  const dz = target.z - playerPos.z;
  const worldAngle = Math.atan2(dx, dz);
  return worldAngle - playerYaw;
}

function distanceTo(a: Vec3, b: Vec3): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2);
}

// ── Compass bar ───────────────────────────────────────────────────────────────
function CompassBar({
  playerPosition,
  playerYaw,
  targetPosition,
}: {
  playerPosition: Vec3;
  playerYaw: number;
  targetPosition: Vec3;
}) {
  const angle = angleToTarget(playerPosition, targetPosition, playerYaw);
  const dist = Math.round(distanceTo(playerPosition, targetPosition));

  return (
    <div
      data-ocid="quest.compass"
      style={{
        position: "absolute",
        top: "16px",
        left: "50%",
        transform: "translateX(-50%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "4px",
        pointerEvents: "none",
      }}
    >
      {/* Compass frame */}
      <div
        style={{
          width: "200px",
          height: "30px",
          background: "rgba(0,0,0,0.65)",
          border: "1px solid rgba(255,210,0,0.4)",
          borderRadius: "3px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backdropFilter: "blur(4px)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Tick marks */}
        {[-90, -60, -30, 0, 30, 60, 90].map((deg) => (
          <div
            key={deg}
            style={{
              position: "absolute",
              left: `calc(50% + ${(deg / 180) * 200}px)`,
              top: 0,
              width: "1px",
              height: deg === 0 ? "100%" : "40%",
              background:
                deg === 0 ? "rgba(255,210,0,0.5)" : "rgba(255,255,255,0.15)",
            }}
          />
        ))}
        {/* Direction arrow */}
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: `translate(-50%, -50%) rotate(${angle}rad)`,
            transition: "transform 0.08s linear",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <svg
            width="14"
            height="20"
            viewBox="0 0 14 20"
            fill="none"
            aria-hidden="true"
          >
            <polygon points="7,0 14,14 7,10 0,14" fill="rgba(255,210,0,0.95)" />
          </svg>
        </div>
        {/* Cardinal markers */}
        {(["N", "E", "S", "W"] as const).map((dir) => {
          const offsets = { N: 0, E: 45, S: 90, W: -45 } as const;
          const offset = (offsets[dir] / 90) * 50;
          return (
            <span
              key={dir}
              style={{
                position: "absolute",
                left: `calc(50% + ${offset}px)`,
                top: "50%",
                transform: "translate(-50%, -50%)",
                fontFamily: "var(--font-mono)",
                fontSize: "8px",
                color:
                  dir === "N" ? "rgba(255,210,0,0.6)" : "rgba(255,255,255,0.2)",
                letterSpacing: "0.05em",
                userSelect: "none",
              }}
            >
              {dir}
            </span>
          );
        })}
      </div>
      {/* Distance label */}
      <div
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: "10px",
          color: "rgba(255,210,0,0.85)",
          letterSpacing: "0.08em",
          textShadow: "0 0 8px rgba(255,210,0,0.4)",
        }}
      >
        {dist}m
      </div>
    </div>
  );
}

// ── Quest log panel ───────────────────────────────────────────────────────────
function QuestLogPanel({ onClose }: { onClose: () => void }) {
  const activeQuest = useGameStore((s) => s.activeQuest);
  const completedQuestIds = useGameStore((s) => s.completedQuestIds);

  const activeDefinition = activeQuest
    ? getDefinition(activeQuest.definitionId)
    : null;

  return (
    <dialog
      data-ocid="quest.log_panel"
      open
      aria-label="Quest Log"
      style={{
        position: "absolute",
        inset: 0,
        background: "rgba(0,0,0,0.85)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
        pointerEvents: "auto",
        border: "none",
        padding: 0,
        maxWidth: "none",
        maxHeight: "none",
        width: "100%",
        height: "100%",
        margin: 0,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      <div
        style={{
          width: "500px",
          maxHeight: "70vh",
          background: "rgba(8,8,20,0.95)",
          border: "1px solid rgba(0,229,255,0.3)",
          borderRadius: "4px",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          boxShadow:
            "0 0 40px rgba(0,229,255,0.08), 0 20px 60px rgba(0,0,0,0.6)",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "14px 18px",
            borderBottom: "1px solid rgba(0,229,255,0.15)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "13px",
              color: "rgba(0,229,255,0.9)",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
            }}
          >
            Quest Log
          </span>
          <button
            type="button"
            data-ocid="quest.log_close_button"
            onClick={onClose}
            style={{
              background: "none",
              border: "1px solid rgba(255,255,255,0.15)",
              borderRadius: "2px",
              color: "rgba(255,255,255,0.5)",
              fontFamily: "var(--font-mono)",
              fontSize: "11px",
              padding: "3px 10px",
              cursor: "pointer",
              letterSpacing: "0.08em",
              transition: "all 0.15s ease",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.borderColor =
                "rgba(255,255,255,0.4)";
              (e.currentTarget as HTMLButtonElement).style.color =
                "rgba(255,255,255,0.9)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.borderColor =
                "rgba(255,255,255,0.15)";
              (e.currentTarget as HTMLButtonElement).style.color =
                "rgba(255,255,255,0.5)";
            }}
          >
            [TAB] CLOSE
          </button>
        </div>

        <div style={{ overflowY: "auto", padding: "16px 18px", flex: 1 }}>
          {/* Active quest */}
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "9px",
              color: "rgba(255,255,255,0.3)",
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              marginBottom: "10px",
            }}
          >
            Active
          </div>
          {activeDefinition && activeQuest ? (
            <div
              data-ocid="quest.log_active_item"
              style={{
                background: "rgba(0,229,255,0.05)",
                border: "1px solid rgba(0,229,255,0.2)",
                borderRadius: "3px",
                padding: "12px 14px",
                marginBottom: "20px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "6px",
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "13px",
                    color: "#e2e8f0",
                    letterSpacing: "0.05em",
                  }}
                >
                  {activeDefinition.title}
                </span>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "11px",
                    color: "rgba(255,210,0,0.9)",
                  }}
                >
                  +${activeDefinition.reward.toLocaleString()}
                </span>
              </div>
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "10px",
                  color: "rgba(255,255,255,0.45)",
                  marginBottom: "10px",
                  lineHeight: 1.5,
                }}
              >
                {activeDefinition.description}
              </div>
              {activeDefinition.objectives.map((obj, idx) => (
                <div
                  key={obj.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "4px 0",
                    opacity:
                      idx < activeQuest.currentObjectiveIndex
                        ? 0.4
                        : idx === activeQuest.currentObjectiveIndex
                          ? 1
                          : 0.5,
                  }}
                >
                  <span
                    style={{
                      width: "10px",
                      height: "10px",
                      borderRadius: "50%",
                      border: "1px solid rgba(0,229,255,0.5)",
                      background:
                        idx < activeQuest.currentObjectiveIndex
                          ? "rgba(0,229,255,0.5)"
                          : "transparent",
                      flexShrink: 0,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {idx < activeQuest.currentObjectiveIndex && (
                      <span
                        style={{
                          fontSize: "7px",
                          color: "rgba(8,8,20,1)",
                        }}
                      >
                        ✓
                      </span>
                    )}
                  </span>
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "10px",
                      color:
                        idx === activeQuest.currentObjectiveIndex
                          ? "rgba(0,229,255,0.9)"
                          : "rgba(255,255,255,0.3)",
                    }}
                  >
                    {obj.description}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div
              data-ocid="quest.log_no_active"
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "11px",
                color: "rgba(255,255,255,0.2)",
                marginBottom: "20px",
                padding: "12px 0",
              }}
            >
              No active quest. Talk to NPCs to find work.
            </div>
          )}

          {/* Completed quests */}
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "9px",
              color: "rgba(255,255,255,0.3)",
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              marginBottom: "10px",
            }}
          >
            Completed ({completedQuestIds.length})
          </div>
          {completedQuestIds.length === 0 ? (
            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "10px",
                color: "rgba(255,255,255,0.15)",
              }}
            >
              None yet.
            </div>
          ) : (
            completedQuestIds.map((qid, i) => {
              const def = getDefinition(qid);
              if (!def) return null;
              return (
                <div
                  key={qid}
                  data-ocid={`quest.log_completed_item.${i + 1}`}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 10px",
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.06)",
                    borderRadius: "3px",
                    marginBottom: "6px",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "11px",
                      color: "rgba(255,255,255,0.45)",
                    }}
                  >
                    {def.title}
                  </span>
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "10px",
                      color: "rgba(74,222,128,0.6)",
                    }}
                  >
                    ✓ +${def.reward.toLocaleString()}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </dialog>
  );
}

// Quest completion banner
function CompletionBanner({ reward }: { reward: number }) {
  return (
    <div
      data-ocid="quest.completion_banner"
      style={{
        position: "absolute",
        top: "80px",
        left: "50%",
        transform: "translateX(-50%)",
        background: "rgba(20,80,40,0.92)",
        border: "1px solid rgba(74,222,128,0.6)",
        borderRadius: "3px",
        padding: "10px 32px",
        textAlign: "center",
        boxShadow: "0 0 24px rgba(74,222,128,0.2)",
        backdropFilter: "blur(6px)",
        pointerEvents: "none",
        animation: "questBannerIn 0.3s ease-out",
      }}
    >
      <div
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: "14px",
          fontWeight: 700,
          color: "#4ade80",
          letterSpacing: "0.16em",
          textTransform: "uppercase",
          textShadow: "0 0 16px rgba(74,222,128,0.5)",
        }}
      >
        QUEST COMPLETE
      </div>
      <div
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: "12px",
          color: "rgba(255,210,0,0.9)",
          letterSpacing: "0.1em",
          marginTop: "2px",
        }}
      >
        +${reward.toLocaleString()}
      </div>
    </div>
  );
}

// ── Active quest box ──────────────────────────────────────────────────────────
function QuestBox({
  definition,
  quest,
}: {
  definition: QuestDefinition;
  quest: ActiveQuest;
}) {
  const currentObj = definition.objectives[quest.currentObjectiveIndex];
  return (
    <div
      data-ocid="quest.active_box"
      style={{
        width: "200px",
        background: "rgba(0,0,0,0.65)",
        border: "1px solid rgba(255,210,0,0.3)",
        borderRadius: "3px",
        padding: "10px 12px",
        backdropFilter: "blur(4px)",
        boxShadow: "0 0 14px rgba(255,210,0,0.06)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: "6px",
          gap: "8px",
        }}
      >
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "11px",
            color: "rgba(255,210,0,0.95)",
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            lineHeight: 1.3,
            flex: 1,
          }}
        >
          {definition.title}
        </span>
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "9px",
            color: "rgba(255,210,0,0.55)",
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          +${definition.reward.toLocaleString()}
        </span>
      </div>
      {currentObj && (
        <div
          data-ocid="quest.current_objective"
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "9px",
            color: "rgba(255,255,255,0.55)",
            lineHeight: 1.5,
            borderTop: "1px solid rgba(255,255,255,0.06)",
            paddingTop: "6px",
          }}
        >
          <span
            style={{
              display: "inline-block",
              width: "6px",
              height: "6px",
              borderRadius: "50%",
              background: "rgba(0,229,255,0.7)",
              marginRight: "6px",
              verticalAlign: "middle",
              boxShadow: "0 0 4px rgba(0,229,255,0.5)",
            }}
          />
          {currentObj.description}
        </div>
      )}
      <div
        style={{
          marginTop: "6px",
          display: "flex",
          gap: "3px",
        }}
      >
        {definition.objectives.map((obj, idx) => (
          <div
            key={obj.id}
            style={{
              flex: 1,
              height: "2px",
              borderRadius: "1px",
              background:
                idx < quest.currentObjectiveIndex
                  ? "rgba(0,229,255,0.7)"
                  : idx === quest.currentObjectiveIndex
                    ? "rgba(255,210,0,0.7)"
                    : "rgba(255,255,255,0.1)",
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ── Main QuestHUD export ──────────────────────────────────────────────────────
export function QuestHUD({
  playerPosition,
  playerYaw,
  activeQuest,
}: QuestHUDProps) {
  const [logOpen, setLogOpen] = useState(false);
  const completionRewardRef = useRef<number | null>(null);
  const [completionBannerReward, setCompletionBannerReward] = useState<
    number | null
  >(null);
  const prevQuestRef = useRef<ActiveQuest | null>(activeQuest);

  const completedQuestIds = useGameStore((s) => s.completedQuestIds);
  const prevCompletedRef = useRef(completedQuestIds.length);

  // Detect quest completion
  useEffect(() => {
    if (completedQuestIds.length > prevCompletedRef.current) {
      const newId = completedQuestIds[completedQuestIds.length - 1];
      const def = getDefinition(newId);
      if (def) {
        completionRewardRef.current = def.reward;
        setCompletionBannerReward(def.reward);
        const t = window.setTimeout(
          () => setCompletionBannerReward(null),
          3000,
        );
        return () => window.clearTimeout(t);
      }
    }
    prevCompletedRef.current = completedQuestIds.length;
  }, [completedQuestIds]);

  // Keyboard shortcut: Tab or Q
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.code === "Tab" || e.code === "KeyQ") {
        e.preventDefault();
        setLogOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  prevQuestRef.current = activeQuest;

  const definition = activeQuest
    ? getDefinition(activeQuest.definitionId)
    : null;
  const currentObj = definition
    ? definition.objectives[activeQuest!.currentObjectiveIndex]
    : null;

  const showCompass =
    !!currentObj &&
    (currentObj.type === "reach" ||
      currentObj.type === "fetch" ||
      currentObj.type === "deliver") &&
    !!currentObj.targetPosition;

  return (
    <>
      {/* Compass bar — top-center */}
      {showCompass && currentObj?.targetPosition && (
        <CompassBar
          playerPosition={playerPosition}
          playerYaw={playerYaw}
          targetPosition={currentObj.targetPosition}
        />
      )}

      {/* Quest box — bottom-right */}
      {definition && activeQuest && (
        <div
          style={{
            position: "absolute",
            bottom: "56px",
            right: "16px",
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: "6px",
            pointerEvents: "none",
          }}
        >
          <QuestBox definition={definition} quest={activeQuest} />
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "8px",
              color: "rgba(255,255,255,0.2)",
              letterSpacing: "0.1em",
            }}
          >
            [Q] QUEST LOG
          </div>
        </div>
      )}

      {/* Quest completion banner */}
      {completionBannerReward !== null && (
        <CompletionBanner reward={completionBannerReward} />
      )}

      {/* Full-screen quest log */}
      {logOpen && <QuestLogPanel onClose={() => setLogOpen(false)} />}

      {/* Keyframe styles */}
      <style>{`
        @keyframes questBannerIn {
          from { opacity: 0; transform: translateX(-50%) translateY(-10px) scale(0.95); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
        }
      `}</style>
    </>
  );
}
