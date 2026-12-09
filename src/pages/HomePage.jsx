import React from 'react';
import { Camera, Hand, Play, ShieldCheck } from 'lucide-react';
import { GAME_STATES } from '../game/gameplay/GameConstants';
import { GameScene } from '../game/scene/GameScene';
import { useGameStore } from '../store/gameStore';

export function HomePage() {
  const setGameState = useGameStore((s) => s.setGameState);

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Live 3D Excavator Preview Background */}
      <div className="absolute inset-0">
        <GameScene previewMode />
      </div>

      {/* Gradient Scrim for Readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#141619]/95 via-[#141619]/75 to-transparent pointer-events-none" />

      {/* Main Content */}
      <div className="relative z-10 h-full max-w-4xl flex flex-col justify-between p-8 md:p-12">
        {/* Top Badge */}
        <div className="flex items-center gap-3">
          <span className="px-3 py-1 rounded-md bg-jcb-yellow text-black font-mono font-bold text-xs tracking-wider">
            PS1 • SENSOR PLAYGROUND
          </span>
          <span className="text-xs font-mono text-gray-300">
            YOUR HAND IS THE CONTROLLER
          </span>
        </div>

        {/* Hero Title & CTA */}
        <div className="space-y-6 max-w-xl">
          <div>
            <h1 className="text-5xl md:text-6xl font-black tracking-tight text-white">
              JCB <span className="text-jcb-yellow">DIGGER</span>
            </h1>
            <p className="mt-3 text-base md:text-lg text-gray-300 leading-relaxed">
              Hand-Controlled 3D Construction Simulator. Operate an articulated excavator in
              real time using only your webcam and natural hand gestures.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={() => setGameState(GAME_STATES.CALIBRATION)}
              className="px-7 py-4 rounded-xl bg-jcb-yellow text-black font-black text-base flex items-center gap-2.5 hover:bg-jcb-amber transition shadow-lg shadow-jcb-yellow/20"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>START GAME</span>
            </button>
          </div>

          {/* How to Play */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="hud-panel rounded-xl p-3.5">
              <Hand className="w-5 h-5 text-jcb-yellow mb-1.5" />
              <div className="text-xs font-bold text-white">Move Hand</div>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Up/Down raises boom. Left/Right swings turret.
              </p>
            </div>
            <div className="hud-panel rounded-xl p-3.5">
              <Camera className="w-5 h-5 text-jcb-yellow mb-1.5" />
              <div className="text-xs font-bold text-white">Pinch to Scoop</div>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Pinch thumb & index in the soil pile to close bucket.
              </p>
            </div>
            <div className="hud-panel rounded-xl p-3.5">
              <ShieldCheck className="w-5 h-5 text-emerald-400 mb-1.5" />
              <div className="text-xs font-bold text-white">Release to Unload</div>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Open your pinch over the dump truck to score.
              </p>
            </div>
          </div>
        </div>

        {/* Privacy Notice */}
        <div className="hud-panel rounded-xl px-4 py-3 max-w-xl flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <p className="text-xs text-gray-300 leading-relaxed">
            <strong className="text-white">Privacy First:</strong> All hand tracking runs 100%
            locally in your browser via MediaPipe. No webcam frames, landmarks, or recordings
            are ever uploaded or stored.
          </p>
        </div>
      </div>
    </div>
  );
}
