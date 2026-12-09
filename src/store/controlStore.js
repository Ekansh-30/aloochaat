import { create } from 'zustand';
import { GESTURE_TYPES } from '../game/gameplay/GameConstants';

/**
 * High-frequency mutable control state read directly by the 3D loop (useFrame)
 * without triggering React component re-renders on every webcam frame.
 */
export const liveControlBuffer = {
  // Normalized hand position in [-1, 1] (x: left/right, y: down/up)
  x: 0,
  y: 0,
  // Target mechanical deltas/commands derived by GestureDetector
  turretInput: 0, // -1..1 (left/right swing)
  boomInput: 0, // -1..1 (down/up)
  dipperInput: 0, // -1..1 (retract/extend)
  bucketClosed: false,
  isOpenPalm: false,
  isTracking: false,
  confidence: 0,
  gesture: GESTURE_TYPES.NONE,
  pinchDistance: 1,
  timestamp: 0,
};

/**
 * Low-frequency reactive store for UI/HUD indicators, camera lifecycle, and settings.
 */
export const useControlStore = create((set) => ({
  cameraActive: false,
  cameraLoading: false,
  cameraError: null,
  modelLoaded: false,
  modelError: null,

  // Discrete / throttled status for UI display
  isTracking: false,
  gesture: GESTURE_TYPES.NONE,
  isPinching: false,
  isOpenPalm: false,
  confidence: 0,
  normalizedPos: { x: 0, y: 0 },

  // Calibration & tuning parameters
  sensitivity: 1.0,
  deadZone: 0.12,
  pinchThresholdClose: 0.055,
  pinchThresholdOpen: 0.078,
  calibrationVerified: false,

  setCameraStatus: (partial) => set(partial),
  setModelStatus: (partial) => set(partial),

  updateTrackingSnapshot: (snapshot) =>
    set({
      isTracking: snapshot.isTracking,
      gesture: snapshot.gesture,
      isPinching: snapshot.bucketClosed,
      isOpenPalm: snapshot.isOpenPalm,
      confidence: snapshot.confidence,
      normalizedPos: { x: snapshot.x, y: snapshot.y },
    }),

  setCalibrationVerified: (verified) => set({ calibrationVerified: verified }),
  setSensitivity: (sensitivity) => set({ sensitivity }),
  setDeadZone: (deadZone) => set({ deadZone }),

  resetTracking: () => {
    liveControlBuffer.x = 0;
    liveControlBuffer.y = 0;
    liveControlBuffer.turretInput = 0;
    liveControlBuffer.boomInput = 0;
    liveControlBuffer.dipperInput = 0;
    liveControlBuffer.bucketClosed = false;
    liveControlBuffer.isOpenPalm = false;
    liveControlBuffer.isTracking = false;
    liveControlBuffer.confidence = 0;
    liveControlBuffer.gesture = GESTURE_TYPES.NONE;
    set({
      isTracking: false,
      gesture: GESTURE_TYPES.NONE,
      isPinching: false,
      isOpenPalm: false,
      confidence: 0,
      normalizedPos: { x: 0, y: 0 },
    });
  },
}));
