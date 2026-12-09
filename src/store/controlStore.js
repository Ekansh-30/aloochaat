import { create } from 'zustand';
import { GESTURE_TYPES } from '../game/gameplay/GameConstants';
import { clamp } from '../utils/helpers';

/**
 * High-frequency mutable control state read directly by the 3D loop (useFrame),
 * VirtualHandOverlay, and HandTrackingOverlay without triggering React re-renders.
 */
export const liveControlBuffer = {
  x: 0,
  y: 0,
  cursorX: 0.5,
  cursorY: 0.5,
  thumbX: 0.5,
  thumbY: 0.5,
  rawAnchorX: 0.5,
  rawAnchorY: 0.5,
  turretInput: 0,
  boomInput: 0,
  dipperInput: 0,
  bucketClosed: false,
  isOpenPalm: false,
  isFist: false,
  isTracking: false,
  confidence: 0,
  gesture: GESTURE_TYPES.NONE,
  pinchDistance: 1,
  palmScale: 0,
  landmarks: null,
  detectedHands: 0,
  landmarkCount: 0,
  fps: 0,
  timestamp: 0,
  // Keyboard fallback & calibration rig test overrides
  keyboard: {
    turret: 0,
    boom: 0,
    dipper: 0,
    bucketClosed: false,
    active: false,
  },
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
  isFist: false,
  confidence: 0,
  normalizedPos: { x: 0, y: 0 },
  cursorPos: { x: 0.5, y: 0.5 },
  palmScale: 0,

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
  sensitivity: 1.15,
  deadZone: 0.1,
  neutralX: 0.5,
  neutralY: 0.5,
  neutralPalmScale: 0.22,
  isNeutralCalibrated: false,
  calibrationSteps: {
    handDetected: false,
    boomTested: false,
    swingTested: false,
    pinchTested: false,
  },
  calibrationVerified: false,

  setCameraStatus: (partial) => set(partial),
  setModelStatus: (partial) => set(partial),

  updateDiagnostics: (partial) =>
    set((state) => ({
      diagnostics: { ...state.diagnostics, ...partial },
    })),

  updateTrackingSnapshot: (snapshot) =>
    set((state) => {
      const steps = { ...state.calibrationSteps };
      if (snapshot.isTracking) {
        steps.handDetected = true;
        if (Math.abs(snapshot.y) > 0.18) steps.boomTested = true;
        if (Math.abs(snapshot.x) > 0.18) steps.swingTested = true;
        if (snapshot.bucketClosed) steps.pinchTested = true;
      }
      const verified =
        state.calibrationVerified ||
        (steps.handDetected && steps.boomTested && steps.swingTested && steps.pinchTested);

      return {
        isTracking: snapshot.isTracking,
        hadTrackingOnce: state.hadTrackingOnce || snapshot.isTracking,
        handTooFar: snapshot.isTracking && snapshot.palmScale < 0.1,
        gesture: snapshot.gesture,
        isPinching: snapshot.bucketClosed,
        isOpenPalm: snapshot.isOpenPalm,
        isFist: Boolean(snapshot.isFist),
        confidence: snapshot.confidence,
        normalizedPos: { x: snapshot.x, y: snapshot.y },
        cursorPos: { x: snapshot.cursorX ?? 0.5, y: snapshot.cursorY ?? 0.5 },
        palmScale: snapshot.palmScale,
        calibrationSteps: steps,
        calibrationVerified: verified,
      };
    }),

  captureNeutralPose: () =>
    set((state) => {
      if (!liveControlBuffer.isTracking) return state;
      return {
        neutralX: clamp(liveControlBuffer.rawAnchorX, 0.28, 0.72),
        neutralY: clamp(liveControlBuffer.rawAnchorY, 0.28, 0.72),
        neutralPalmScale:
          liveControlBuffer.palmScale > 0.08
            ? liveControlBuffer.palmScale
            : state.neutralPalmScale,
        isNeutralCalibrated: true,
      };
    }),

  captureNeutralDepth: () =>
    set((state) => {
      if (!liveControlBuffer.isTracking) return state;
      return {
        neutralX: clamp(liveControlBuffer.rawAnchorX, 0.28, 0.72),
        neutralY: clamp(liveControlBuffer.rawAnchorY, 0.28, 0.72),
        neutralPalmScale:
          liveControlBuffer.palmScale > 0.08
            ? liveControlBuffer.palmScale
            : state.neutralPalmScale,
        isNeutralCalibrated: true,
      };
    }),

  resetNeutralPose: () =>
    set({
      neutralX: 0.5,
      neutralY: 0.5,
      neutralPalmScale: 0.22,
      isNeutralCalibrated: false,
    }),

  resetCalibrationSteps: () =>
    set({
      calibrationSteps: {
        handDetected: false,
        boomTested: false,
        swingTested: false,
        pinchTested: false,
      },
      calibrationVerified: false,
      neutralX: 0.5,
      neutralY: 0.5,
      neutralPalmScale: 0.22,
      isNeutralCalibrated: false,
    }),

  setCalibrationVerified: (verified) => set({ calibrationVerified: verified }),
  setSensitivity: (sensitivity) => set({ sensitivity }),
  setDeadZone: (deadZone) => set({ deadZone }),
  setKeyboardBucketClosed: (bucketClosed) => set({ isPinching: bucketClosed }),

  resetTracking: () => {
    liveControlBuffer.x = 0;
    liveControlBuffer.y = 0;
    liveControlBuffer.cursorX = 0.5;
    liveControlBuffer.cursorY = 0.5;
    liveControlBuffer.thumbX = 0.5;
    liveControlBuffer.thumbY = 0.5;
    liveControlBuffer.rawAnchorX = 0.5;
    liveControlBuffer.rawAnchorY = 0.5;
    liveControlBuffer.turretInput = 0;
    liveControlBuffer.boomInput = 0;
    liveControlBuffer.dipperInput = 0;
    liveControlBuffer.bucketClosed = false;
    liveControlBuffer.isOpenPalm = false;
    liveControlBuffer.isFist = false;
    liveControlBuffer.isTracking = false;
    liveControlBuffer.confidence = 0;
    liveControlBuffer.gesture = GESTURE_TYPES.NONE;
    liveControlBuffer.palmScale = 0;
    liveControlBuffer.landmarks = null;
    liveControlBuffer.detectedHands = 0;
    liveControlBuffer.landmarkCount = 0;
    liveControlBuffer.fps = 0;
    set({
      isTracking: false,
      hadTrackingOnce: false,
      handTooFar: false,
      gesture: GESTURE_TYPES.NONE,
      isPinching: false,
      isOpenPalm: false,
      isFist: false,
      confidence: 0,
      normalizedPos: { x: 0, y: 0 },
      cursorPos: { x: 0.5, y: 0.5 },
      palmScale: 0,
    });
  },
}));
