import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  LogOut,
  Pause,
  Play,
  Trophy,
} from 'lucide-react';
import { GAME_STATES } from '../../game/gameplay/GameConstants';
import { useHandTracking } from '../../hooks/useHandTracking';
import { useGameStore } from '../../store/gameStore';
import { formatTime } from '../../utils/helpers';
import { CameraPreview } from '../camera/CameraPreview';

export function GameHUD() {
  const gameState = useGameStore((s) => s.gameState);
  const mission = useGameStore((s) => s.mission);
  const missionProgress = useGameStore((s) => s.missionProgress);
  const bucketLoad = useGameStore((s) => s.bucketLoad);
  const score = useGameStore((s) => s.score);
  const elapsedTime = useGameStore((s) => s.elapsedTime);
  const inDigZone = useGameStore((s) => s.inDigZone);
  const inUnloadZone = useGameStore((s) => s.inUnloadZone);
  const lastFeedback = useGameStore((s) => s.lastFeedback);

  const pauseGame = useGameStore((s) => s.pauseGame);
  const resumeGame = useGameStore((s) => s.resumeGame);
  const goToResults = useGameStore((s) => s.goToResults);
  const setGameState = useGameStore((s) => s.setGameState);

  const { isTracking, isPinching, isOpenPalm } = useHandTracking();

  const progressPct = Math.min(100, Math.round((missionProgress / mission.targetLoads) * 100));

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        {/* Mission & Progress */}
        <div className="hud-panel pointer-events-auto rounded-xl px-4 py-3 min-w-[260px]">
          <div className="flex items-center justify-between gap-4 mb-1">
            <span className="text-[11px] font-mono uppercase tracking-wider text-jcb-yellow">
              Mission Objective
            </span>
            <span className="text-xs font-mono text-gray-300">
              {missionProgress} / {mission.targetLoads} Loads
            </span>
          </div>
          <h2 className="text-sm font-bold text-white mb-2">{mission.title}</h2>
          <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-jcb-yellow transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Center Telemetry: Score, Bucket, Timer */}
        <div className="hud-panel pointer-events-auto rounded-xl px-5 py-2.5 flex items-center gap-6">
          <div>
            <div className="text-[10px] font-mono uppercase text-gray-400">Score</div>
            <div className="text-xl font-black font-mono text-jcb-yellow">{score}</div>
          </div>

          <div className="h-8 w-px bg-white/10" />

          <div>
            <div className="text-[10px] font-mono uppercase text-gray-400">Bucket</div>
            <div
              className={`text-sm font-bold font-mono ${
                bucketLoad > 0 ? 'text-amber-400' : 'text-gray-300'
              }`}
            >
              {bucketLoad > 0 ? 'SOIL LOADED' : 'EMPTY'}
            </div>
          </div>

          <div className="h-8 w-px bg-white/10" />

          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-gray-400" />
            <span className="text-lg font-mono font-bold text-white">
              {formatTime(elapsedTime)}
            </span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          {gameState === GAME_STATES.PLAYING ? (
            <button
              onClick={pauseGame}
              className="hud-panel px-3 py-2.5 rounded-xl flex items-center gap-1.5 text-xs font-semibold hover:border-jcb-yellow transition"
            >
              <Pause className="w-4 h-4 text-jcb-yellow" />
              <span>Pause</span>
            </button>
          ) : (
            <button
              onClick={resumeGame}
              className="px-3 py-2.5 rounded-xl bg-jcb-yellow text-black flex items-center gap-1.5 text-xs font-bold hover:bg-jcb-amber transition"
            >
              <Play className="w-4 h-4" />
              <span>Resume</span>
            </button>
          )}

          <button
            onClick={() => setGameState(GAME_STATES.HOME)}
            title="Exit to Home"
            className="hud-panel px-3 py-2.5 rounded-xl flex items-center gap-1.5 text-xs font-semibold text-gray-300 hover:text-white hover:border-red-400/60 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Contextual Zone / Action Prompt */}
      <div className="flex flex-col items-center gap-2">
        {inDigZone && bucketLoad === 0 && (
          <div className="px-4 py-1.5 rounded-full bg-emerald-500/90 text-black font-bold text-xs tracking-wide shadow-lg animate-bounce">
            IN DIG ZONE — PINCH THUMB & INDEX TO SCOOP SOIL
          </div>
        )}
        {inUnloadZone && bucketLoad > 0 && (
          <div className="px-4 py-1.5 rounded-full bg-sky-400/95 text-black font-bold text-xs tracking-wide shadow-lg animate-bounce">
            ABOVE DUMP TRUCK — RELEASE PINCH TO UNLOAD
          </div>
        )}
        {lastFeedback && !inDigZone && !inUnloadZone && (
          <div className="px-3.5 py-1 rounded-full bg-black/70 border border-jcb-yellow/40 text-jcb-yellow font-mono text-xs">
            {lastFeedback.text}
          </div>
        )}
      </div>

      {/* Bottom Row: Webcam Preview & Gesture Guide */}
      <div className="flex items-end justify-between gap-4">
        <div className="pointer-events-auto">
          <CameraPreview compact />
        </div>

        <div className="hud-panel rounded-xl px-4 py-3 text-xs space-y-1.5 max-w-xs">
          <div className="text-[10px] font-mono uppercase tracking-wider text-jcb-yellow mb-1">
            Hand Controls
          </div>
          <div className="flex justify-between gap-4 text-gray-300">
            <span>Move Left / Right</span>
            <span className="font-mono text-white">Swing Turret</span>
          </div>
          <div className="flex justify-between gap-4 text-gray-300">
            <span>Move Up / Down</span>
            <span className="font-mono text-white">Boom Height</span>
          </div>
          <div className="flex justify-between gap-4 text-gray-300">
            <span>Pinch / Release</span>
            <span className={`font-mono ${isPinching ? 'text-emerald-400' : 'text-white'}`}>
              {isPinching ? 'Bucket Closed' : 'Bucket Open'}
            </span>
          </div>
          <div className="flex justify-between gap-4 text-gray-300">
            <span>Open Palm</span>
            <span className={`font-mono ${isOpenPalm ? 'text-sky-400' : 'text-white'}`}>
              Hold / Neutral
            </span>
          </div>
        </div>
      </div>

      {/* Modal Overlays for PAUSED / TRACKING_LOST / MISSION_COMPLETED */}
      {(gameState === GAME_STATES.PAUSED ||
        gameState === GAME_STATES.TRACKING_LOST ||
        gameState === GAME_STATES.MISSION_COMPLETED) && (
        <div className="pointer-events-auto absolute inset-0 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="hud-panel rounded-2xl max-w-md w-full p-6 text-center space-y-4 border-2 border-jcb-yellow/50">
            {gameState === GAME_STATES.TRACKING_LOST && (
              <>
                <AlertTriangle className="w-12 h-12 text-amber-400 mx-auto" />
                <h3 className="text-xl font-black text-white">Hand Tracking Lost</h3>
                <p className="text-sm text-gray-300">
                  Excavator controls have been safely paused. Hold your hand clearly in front of
                  the webcam to continue.
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <button
                    onClick={resumeGame}
                    disabled={!isTracking}
                    className={`px-5 py-2.5 rounded-xl font-bold text-sm transition ${
                      isTracking
                        ? 'bg-jcb-yellow text-black hover:bg-jcb-amber'
                        : 'bg-white/10 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    {isTracking ? 'Resume Operation' : 'Waiting for Hand...'}
                  </button>
                </div>
              </>
            )}

            {gameState === GAME_STATES.PAUSED && (
              <>
                <Pause className="w-12 h-12 text-jcb-yellow mx-auto" />
                <h3 className="text-xl font-black text-white">Simulation Paused</h3>
                <p className="text-sm text-gray-300">
                  Excavator hydraulics are locked. Resume when ready.
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <button
                    onClick={resumeGame}
                    className="px-5 py-2.5 rounded-xl bg-jcb-yellow text-black font-bold text-sm hover:bg-jcb-amber transition"
                  >
                    Resume Mission
                  </button>
                  <button
                    onClick={() => setGameState(GAME_STATES.CALIBRATION)}
                    className="px-5 py-2.5 rounded-xl bg-white/10 text-white font-semibold text-sm hover:bg-white/20 transition"
                  >
                    Recalibrate
                  </button>
                </div>
              </>
            )}

            {gameState === GAME_STATES.MISSION_COMPLETED && (
              <>
                <Trophy className="w-14 h-14 text-jcb-yellow mx-auto" />
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-mono">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>OBJECTIVE COMPLETE</span>
                </div>
                <h3 className="text-2xl font-black text-white">Foundation Excavated!</h3>
                <p className="text-sm text-gray-300">
                  All {mission.targetLoads} loads of soil have been delivered to the dump truck.
                </p>
                <div className="text-3xl font-black font-mono text-jcb-yellow">{score} PTS</div>
                <button
                  onClick={goToResults}
                  className="w-full py-3 rounded-xl bg-jcb-yellow text-black font-bold text-sm hover:bg-jcb-amber transition"
                >
                  View Mission Results
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
