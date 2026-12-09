import { useEffect, useRef } from 'react';
import { liveControlBuffer } from '../../store/controlStore';
import { drawHandLandmarks } from '../../vision/LandmarkProcessor';

/**
 * Dedicated canvas overlay synchronized with the webcam video element
 * and liveControlBuffer. Renders 21 landmarks, palm structure, outer contour,
 * and pinch indicators at display refresh rate without React re-renders.
 */
export function HandTrackingOverlay({ videoRef, canvasRef, cameraActive }) {
  const rafRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef?.current;
    const video = videoRef?.current;
    if (!canvas) return;

    const syncDimensions = () => {
      if (video && video.videoWidth > 0 && video.videoHeight > 0) {
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }
      }
    };

    const observer = new ResizeObserver(() => syncDimensions());
    observer.observe(canvas);
    if (video) observer.observe(video);

    const renderFrame = () => {
      rafRef.current = requestAnimationFrame(renderFrame);
      syncDimensions();
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (!cameraActive || !liveControlBuffer.isTracking || !liveControlBuffer.landmarks) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }

      drawHandLandmarks(ctx, liveControlBuffer.landmarks, canvas.width, canvas.height, {
        isPinching: liveControlBuffer.bucketClosed,
        isOpenPalm: liveControlBuffer.isOpenPalm,
      });
    };

    rafRef.current = requestAnimationFrame(renderFrame);

    return () => {
      observer.disconnect();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [videoRef, canvasRef, cameraActive]);

  return (
    <canvas
      ref={canvasRef}
      width={640}
      height={480}
      className="absolute inset-0 w-full h-full object-cover pointer-events-none"
    />
  );
}
