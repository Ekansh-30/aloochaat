import { useEffect, useState } from 'react';
import { Activity, ArrowLeft, CheckCircle2, ChevronDown, ChevronUp, Play, Sliders } from 'lucide-react';
import { CameraPreview } from '../components/camera/CameraPreview';
import { GAME_STATES } from '../game/gameplay/GameConstants';
import { useCamera } from '../hooks/useCamera';
import { useGameControls } from '../hooks/useGameControls';
import { useHandTracking } from '../hooks/useHandTracking';
import { useControlStore } from '../store/controlStore';
import { useGameStore } from '../store/gameStore';
import { handLandmarkerManager } from '../vision/HandLandmarker';

export function CalibrationPage() {
  const setGameState = useGameStore((s) => s.setGameState);
  const startMission = useGameStore((s) => s.startMission);

  const { cameraActive, diagnostics, stopCamera } = useCamera();
  const { isTracking, isPinching, isOpenPalm, normalizedPos, confidence } = useHandTracking();
  const { sensitivity, deadZone, setSensitivity, setDeadZone } = useGameControls();
  const [showDiagnostics, setShowDiagnostics] = useState(import.meta.env.DEV);

  // Pre-warm MediaPipe Hand Landmarker on Calibration mount so startup is instant
  useEffect(() => {
    let active = true;
    const store = useControlStore.getState();
    if (!store.modelLoaded) {
      store.updateDiagnostics({ mediaPipeStatus: 'Loading' });
      handLandmarkerManager
        .initialize()
        .then(({ delegate }) => {
          if (!active) return;
          useControlStore.getState().setModelStatus({ modelLoaded: true, modelError: null });
          useControlStore.getState().updateDiagnostics({
            mediaPipeStatus: 'Initialized',
            mediaPipeDelegate: delegate,
          });
        })
        .catch((err) => {
          if (!active) return;
          const msg = err?.message || 'MediaPipe initialization failed.';
          useControlStore.getState().setModelStatus({ modelLoaded: false, modelError: msg });
          useControlStore.getState().updateDiagnostics({
            mediaPipeStatus: 'Failed',
            lastError: msg,
          });
        });
    }
    return () => {
      active = false;
    };
  }, []);

  const readyToStart = cameraActive && isTracking;

  const handleBack = () => {
    stopCamera();
    setGameState(GAME_STATES.HOME);
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-jcb-dark p-6 md:p-10">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <button
            onClick={handleBack}
            className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-gray-300 flex items-center gap-2 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="text-right">
            <div className="text-xs font-mono text-jcb-yellow uppercase">Pre-Flight Check</div>
            <h1 className="text-2xl font-black text-white">Hand Tracking Calibration</h1>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Live Webcam & Landmarks */}
          <div className="lg:col-span-7 space-y-3">
            <CameraPreview />
            <p className="text-xs text-gray-400">
              Position your hand comfortably in frame. Move up/down/left/right and test pinching
              your thumb and index finger together.
            </p>

            {/* Collapsible Sensor Diagnostics Panel */}
            <div className="hud-panel rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setShowDiagnostics((v) => !v)}
                className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-mono text-gray-300 hover:text-white transition"
              >
                <span className="flex items-center gap-2">
                  <Activity className="w-3.5 h-3.5 text-jcb-yellow" />
                  <span>SENSOR DIAGNOSTICS</span>
                </span>
                {showDiagnostics ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {showDiagnostics && (
                <div className="px-4 pb-3 pt-1 border-t border-white/10 grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] font-mono">
                  <div>
                    <span className="text-gray-500">Webcam: </span>
                    <span className={cameraActive ? 'text-emerald-400' : 'text-gray-300'}>
                      {cameraActive ? 'Active' : 'Inactive'} ({diagnostics.cameraSupport})
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">Permission: </span>
                    <span className="text-gray-200 uppercase">{diagnostics.permission}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Video: </span>
                    <span className={diagnostics.videoReady ? 'text-emerald-400' : 'text-amber-400'}>
                      {diagnostics.videoReady ? 'Ready' : 'Loading'} ({diagnostics.videoResolution})
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">MediaPipe: </span>
                    <span
                      className={
                        diagnostics.mediaPipeStatus === 'Initialized'
                          ? 'text-emerald-400'
                          : diagnostics.mediaPipeStatus === 'Failed'
                          ? 'text-red-400'
                          : 'text-amber-400'
                      }
                    >
                      {diagnostics.mediaPipeStatus}
                      {diagnostics.mediaPipeDelegate ? ` (${diagnostics.mediaPipeDelegate})` : ''}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">Hand: </span>
                    <span className={isTracking ? 'text-emerald-400' : 'text-gray-400'}>
                      {isTracking ? 'Detected' : 'Not detected'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">Hands / Landmarks: </span>
                    <span className="text-gray-200">
                      {diagnostics.detectedHands} / {diagnostics.landmarkCount}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">Detection FPS: </span>
                    <span className="text-gray-200">{diagnostics.detectionFps}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Confidence: </span>
                    <span className="text-gray-200">
                      {isTracking ? `${Math.round(confidence * 100)}%` : '0%'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">Pinch: </span>
                    <span className={isPinching ? 'text-emerald-400' : 'text-gray-200'}>
                      {isPinching ? 'PINCH DETECTED' : 'HAND OPEN'}
                    </span>
                  </div>
                  <div className="col-span-2 sm:col-span-3 truncate">
                    <span className="text-gray-500">Hand X/Y: </span>
                    <span className="text-gray-200">
                      {normalizedPos.x.toFixed(2)}, {normalizedPos.y.toFixed(2)}
                    </span>
                    <span className="text-gray-500"> | Error: </span>
                    <span className={diagnostics.lastError ? 'text-red-400' : 'text-gray-400'}>
                      {diagnostics.lastError || 'None'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Telemetry & Tuning */}
          <div className="lg:col-span-5 space-y-4">
            <div className="hud-panel rounded-2xl p-5 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-jcb-yellow font-mono">
                Live Sensor Telemetry
              </h2>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-white/5">
                  <div className="text-gray-400 mb-1">Hand Detection</div>
                  <div
                    className={`font-mono font-bold ${
                      isTracking ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {isTracking ? 'DETECTED' : 'WAITING'}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white/5">
                  <div className="text-gray-400 mb-1">Pinch Gesture</div>
                  <div
                    className={`font-mono font-bold ${
                      isPinching ? 'text-emerald-400' : 'text-gray-200'
                    }`}
                  >
                    {isPinching ? 'CLOSED (PINCH)' : 'OPEN'}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white/5">
                  <div className="text-gray-400 mb-1">Pose Mode</div>
                  <div className="font-mono font-bold text-sky-300">
                    {!isTracking ? '—' : isOpenPalm ? 'OPEN PALM (PAUSE)' : 'ACTIVE'}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white/5">
                  <div className="text-gray-400 mb-1">Confidence</div>
                  <div className="font-mono font-bold text-white">
                    {isTracking ? `${Math.round(confidence * 100)}%` : '0%'}
                  </div>
                </div>
              </div>

              {/* 2D Position Crosshair */}
              <div>
                <div className="flex justify-between text-xs text-gray-400 mb-1.5 font-mono">
                  <span>Normalized Hand Position</span>
                  <span>
                    X: {normalizedPos.x.toFixed(2)} | Y: {normalizedPos.y.toFixed(2)}
                  </span>
                </div>
                <div className="relative h-24 rounded-xl bg-black/50 border border-white/10 overflow-hidden">
                  <div className="absolute inset-x-0 top-1/2 h-px bg-white/10" />
                  <div className="absolute inset-y-0 left-1/2 w-px bg-white/10" />
                  <div
                    className="absolute w-4 h-4 -ml-2 -mt-2 rounded-full bg-jcb-yellow shadow-md transition-transform duration-75"
                    style={{
                      left: `${50 + normalizedPos.x * 45}%`,
                      top: `${50 - normalizedPos.y * 45}%`,
                    }}
                  />
                </div>
              </div>

              {/* Sensitivity & Deadzone */}
              <div className="space-y-3 pt-2 border-t border-white/10">
                <div className="flex items-center gap-2 text-xs font-semibold text-gray-300">
                  <Sliders className="w-3.5 h-3.5 text-jcb-yellow" />
                  <span>Control Tuning</span>
                </div>

                <div>
                  <div className="flex justify-between text-xs text-gray-400 mb-1">
                    <span>Sensitivity</span>
                    <span className="font-mono">{sensitivity.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.6"
                    max="1.8"
                    step="0.1"
                    value={sensitivity}
                    onChange={(e) => setSensitivity(parseFloat(e.target.value))}
                    className="w-full accent-[#F5B800]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-gray-400 mb-1">
                    <span>Center Dead Zone</span>
                    <span className="font-mono">{Math.round(deadZone * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.05"
                    max="0.25"
                    step="0.01"
                    value={deadZone}
                    onChange={(e) => setDeadZone(parseFloat(e.target.value))}
                    className="w-full accent-[#F5B800]"
                  />
                </div>
              </div>
            </div>

            {/* Start Mission CTA */}
            <button
              onClick={startMission}
              disabled={!readyToStart}
              className={`w-full py-4 rounded-xl font-black text-base flex items-center justify-center gap-2 transition ${
                readyToStart
                  ? 'bg-jcb-yellow text-black hover:bg-jcb-amber shadow-lg shadow-jcb-yellow/20'
                  : 'bg-white/10 text-gray-500 cursor-not-allowed'
              }`}
            >
              {readyToStart ? (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>START MISSION</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5" />
                  <span>ENABLE CAMERA & SHOW HAND TO START</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
