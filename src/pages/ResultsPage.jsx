import React from 'react';
import { RotateCcw, Trophy, Home } from 'lucide-react';
import { GAME_STATES } from '../game/gameplay/GameConstants';
import { useCamera } from '../hooks/useCamera';
import { useGameStore } from '../store/gameStore';
import { formatTime } from '../utils/helpers';

export function ResultsPage() {
  const score = useGameStore((s) => s.score);
  const mission = useGameStore((s) => s.mission);
  const missionProgress = useGameStore((s) => s.missionProgress);
  const totalMaterialTransported = useGameStore((s) => s.totalMaterialTransported);
  const successfulDigs = useGameStore((s) => s.successfulDigs);
  const successfulUnloads = useGameStore((s) => s.successfulUnloads);
  const elapsedTime = useGameStore((s) => s.elapsedTime);

  const startMission = useGameStore((s) => s.startMission);
  const setGameState = useGameStore((s) => s.setGameState);
  const { stopCamera } = useCamera();

  const accuracy =
    successfulDigs > 0 ? Math.min(100, Math.round((successfulUnloads / successfulDigs) * 100)) : 0;

  const handleHome = () => {
    stopCamera();
    setGameState(GAME_STATES.HOME);
  };

  return (
    <div className="w-full h-full flex items-center justify-center bg-jcb-dark p-6">
      <div className="hud-panel rounded-3xl max-w-lg w-full p-8 text-center space-y-6 border-2 border-jcb-yellow/40">
        <Trophy className="w-16 h-16 text-jcb-yellow mx-auto" />

        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-emerald-400">
            Mission Accomplished
          </div>
          <h1 className="text-3xl font-black text-white mt-1">{mission.title}</h1>
        </div>

        <div className="py-4 rounded-2xl bg-black/40 border border-white/10">
          <div className="text-xs font-mono uppercase text-gray-400">Final Score</div>
          <div className="text-5xl font-black font-mono text-jcb-yellow mt-1">{score}</div>
        </div>

        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-white/5">
            <div className="text-gray-400">Loads</div>
            <div className="text-lg font-bold font-mono text-white mt-0.5">
              {missionProgress}/{mission.targetLoads}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-white/5">
            <div className="text-gray-400">Time</div>
            <div className="text-lg font-bold font-mono text-white mt-0.5">
              {formatTime(elapsedTime)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-white/5">
            <div className="text-gray-400">Efficiency</div>
            <div className="text-lg font-bold font-mono text-emerald-400 mt-0.5">{accuracy}%</div>
          </div>
        </div>

        <div className="text-xs text-gray-400 font-mono">
          Total Soil Transported: {totalMaterialTransported} m³
        </div>

        <div className="flex gap-3 pt-2">
          <button
            onClick={startMission}
            className="flex-1 py-3.5 rounded-xl bg-jcb-yellow text-black font-black text-sm flex items-center justify-center gap-2 hover:bg-jcb-amber transition"
          >
            <RotateCcw className="w-4 h-4" />
            <span>REPLAY</span>
          </button>

          <button
            onClick={handleHome}
            className="px-5 py-3.5 rounded-xl bg-white/10 text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-white/20 transition"
          >
            <Home className="w-4 h-4" />
            <span>HOME</span>
          </button>
        </div>
      </div>
    </div>
  );
}
