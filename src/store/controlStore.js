import { create } from 'zustand';
import { GESTURE_TYPES } from '../game/gameplay/GameConstants';

/**
 * High-frequency mutable control state read directly by the 3D loop (useFrame)
 * and HandTrackingOverlay without triggering React component re-renders.
 */
export const liveControlBuffer = {
  x: 0,
  y: 0,
  turretInput: 0,
  boomInput: 0,
  dipperInput: 0,
  bucketClosed: false,
  isOpenPalm: false,
  isTracking: false,
  confidence: 0,
  gesture: GESTURE_TYPES.NONE,
  pinchDistance: 1,
  palmScale: 0,
  landmarks: null,
  detectedHands: 0,
  landmarkCount: 0,
  timestamp: 0,
};

const hasMediaDevices =
  typeof navigator !== 'undefined' &&
  Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

/**
 * Low-frequency reactive store for UI/HUD indicators, camera lifecycle, diagnostics, and settings.
 */
export const useControlStore = create((set) => ({
  cameraActive: false,
  cameraLoading: false,
  cameraError: null,
  modelLoaded: false,
  modelError: null,

  // Discrete / throttled status for UI display
  isTracking: false,
  hadTrackingOnce: false,
  handTooFar: false,
  gesture: GESTURE_TYPES.NONE,
  isPinching: false,
  isOpenPalm: false,
  confidence: 0,
  normalizedPos: { x: 0, y: 0 },

  // Diagnostic telemetry (updated at low frequency)
  diagnostics: {
    cameraSupport: hasMediaDevices ? 'Available' : 'Unavailable',
    permission: 'unknown',
    streamActive: false,
    videoReady: false,
    videoResolution: '0x0',
    mediaPipeStatus: 'Uninitialized',
    mediaPipeDelegate: null,
    detectedHands: 0,
    landmarkCount: 0,
    detectionFps: 0,
    lastError: null,
  },

  // Calibration & tuning parameters
  sensitivity: 1.0,
  deadZone: 0.12,
  pinchThresholdClose: 0.055,
  pinchThresholdOpen: 0.078,
  calibrationVerified: false,

  setCameraStatus: (partial) => set(partial),
  setModelStatus: (partial) => set(partial),

  updateDiagnostics: (partial) =>
    set((state) => ({
      diagnostics: { ...state.diagnostics, ...partial },
    })),

  updateTrackingSnapshot: (snapshot) =>
    set((state) => ({
      isTracking: snapshot.isTracking,
      hadTrackingOnce: state.hadTrackingOnce || snapshot.isTracking,
      handTooFar: snapshot.isTracking && snapshot.palmScale < 0.12,
      gesture: snapshot.gesture,
      isPinching: snapshot.bucketClosed,
      isOpenPalm: snapshot.isOpenPalm,
      confidence: snapshot.confidence,
      normalizedPos: { x: snapshot.x, y: snapshot.y },
    })),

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
    liveControlBuffer.palmScale = 0;
    liveControlBuffer.landmarks = null;
    liveControlBuffer.detectedHands = 0;
    liveControlBuffer.landmarkCount = 0;
    set({
      isTracking: false,
      hadTrackingOnce: false,
      handTooFar: false,
      gesture: GESTURE_TYPES.NONE,
      isPinching: false,
      isOpenPalm: false,
      confidence: 0,
      normalizedPos: { x: 0, y: 0 },
    });
  },
}));
