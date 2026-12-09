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
    const videoEl = videoRef.current;
    const canvasEl = canvasRef.current;
    // Only bind when this hook instance is actually mounted to a <video> element
    if (videoEl) {
      handTrackingService.attachElements(videoEl, canvasEl);
    }
    return () => {
      if (videoEl) {
        handTrackingService.detachElements(videoEl);
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (stopOnUnmount) {
        handTrackingService.stopCamera();
      }
    };
  }, [stopOnUnmount]);

  const startCamera = useCallback(async () => {
    if (videoRef.current) {
      handTrackingService.attachElements(videoRef.current, canvasRef.current);
    }
    return handTrackingService.startCamera();
  }, []);

  const stopCamera = useCallback(() => {
    handTrackingService.stopCamera();
  }, []);

  const retryCamera = useCallback(async () => {
    handTrackingService.stopCamera();
    if (videoRef.current) {
      handTrackingService.attachElements(videoRef.current, canvasRef.current);
    }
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
