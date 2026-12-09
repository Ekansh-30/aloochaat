import { Camera, CameraOff, RefreshCw, ShieldCheck } from 'lucide-react';
import { useCamera } from '../../hooks/useCamera';
import { useHandTracking } from '../../hooks/useHandTracking';

export function CameraPreview({ compact = false }) {
  const {
    videoRef,
    canvasRef,
    cameraActive,
    cameraLoading,
    cameraError,
    startCamera,
    stopCamera,
    retryCamera,
  } = useCamera();
  const { isTracking, isPinching, isOpenPalm, confidence, modelLoaded, modelError } =
    useHandTracking();

  const activeError = cameraError || modelError;

  return (
    <div
      className={`relative overflow-hidden rounded-xl border bg-jcb-dark ${
        isTracking ? 'border-jcb-yellow/70' : 'border-white/15'
      } ${compact ? 'w-56 h-40' : 'w-full aspect-[4/3]'}`}
    >
      {/* Mirrored Webcam Video */}
      <video
        ref={videoRef}
        playsInline
        muted
        className={`w-full h-full object-cover scale-x-[-1] ${
          cameraActive ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* 21-Landmark Overlay Canvas */}
      <canvas
        ref={canvasRef}
        width={640}
        height={480}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />

      {/* Inactive / Loading / Error State */}
      {(!cameraActive || modelError) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center bg-jcb-charcoal/95">
          <CameraOff className="w-8 h-8 text-gray-400 mb-2" />
          <p className="text-xs text-gray-300 mb-3 max-w-xs leading-relaxed">
            {cameraLoading
              ? 'Initializing webcam & MediaPipe...'
              : activeError || 'Webcam is currently off'}
          </p>
          {!cameraLoading && (
            <button
              onClick={activeError ? retryCamera : startCamera}
              className="px-3.5 py-1.5 rounded-lg bg-jcb-yellow text-black font-semibold text-xs hover:bg-jcb-amber transition inline-flex items-center gap-1.5"
            >
              {activeError && <RefreshCw className="w-3.5 h-3.5" />}
              <span>{activeError ? 'Retry Camera' : 'Enable Camera'}</span>
            </button>
          )}
        </div>
      )}

      {/* Top Status Badges */}
      <div className="absolute top-2 left-2 right-2 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-black/70 text-[11px] font-mono">
          <span
            className={`w-2 h-2 rounded-full ${
              cameraActive
                ? isTracking
                  ? 'bg-green-400 animate-pulse'
                  : 'bg-amber-400'
                : 'bg-red-500'
            }`}
          />
          <span>{cameraActive ? (isTracking ? 'TRACKING' : 'NO HAND') : 'CAM OFF'}</span>
        </div>

        {cameraActive && (
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/70 text-[10px] text-emerald-300 font-mono">
            <ShieldCheck className="w-3 h-3" />
            <span>LOCAL</span>
          </div>
        )}
      </div>

      {/* Bottom Gesture & Camera Toggle */}
      {cameraActive && !modelError && (
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2">
          <div className="px-2 py-0.5 rounded bg-black/75 text-[11px] font-mono text-gray-200 pointer-events-none">
            {!modelLoaded
              ? 'Loading AI Hand Model...'
              : !isTracking
              ? 'Show hand'
              : isPinching
              ? 'PINCH • CLOSED'
              : isOpenPalm
              ? 'PALM • PAUSED'
              : `ACTIVE • ${Math.round(confidence * 100)}%`}
          </div>

          <button
            onClick={stopCamera}
            title="Turn off camera"
            className="p-1.5 rounded-md bg-black/75 hover:bg-red-600/80 text-white transition"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
