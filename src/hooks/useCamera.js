import { useCallback, useEffect, useRef } from 'react';
import { useControlStore } from '../store/controlStore';
import { handTrackingService } from '../vision/HandTrackingService';

export function useCamera({ stopOnUnmount = false } = {}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const cameraActive = useControlStore((s) => s.cameraActive);
  const cameraLoading = useControlStore((s) => s.cameraLoading);
  const cameraError = useControlStore((s) => s.cameraError);
  const diagnostics = useControlStore((s) => s.diagnostics);

  useEffect(() => {
    handTrackingService.attachElements(videoRef.current, canvasRef.current);
  }, [cameraActive]);

  useEffect(() => {
    return () => {
      if (stopOnUnmount) {
        handTrackingService.stopCamera();
      }
    };
  }, [stopOnUnmount]);

  const startCamera = useCallback(async () => {
    handTrackingService.attachElements(videoRef.current, canvasRef.current);
    return handTrackingService.startCamera();
  }, []);

  const stopCamera = useCallback(() => {
    handTrackingService.stopCamera();
  }, []);

  const retryCamera = useCallback(async () => {
    handTrackingService.stopCamera();
    handTrackingService.attachElements(videoRef.current, canvasRef.current);
    return handTrackingService.startCamera();
  }, []);

  return {
    videoRef,
    canvasRef,
    cameraActive,
    cameraLoading,
    cameraError,
    diagnostics,
    startCamera,
    stopCamera,
    retryCamera,
  };
}
