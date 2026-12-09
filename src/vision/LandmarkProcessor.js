import { GESTURE_TYPES } from '../game/gameplay/GameConstants';
import { CoordinateMapper } from './CoordinateMapper';
import { GestureDetector, LANDMARK } from './GestureDetector';
import { MovementSmoother } from './MovementSmoother';

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

export class LandmarkProcessor {
  constructor() {
    this.mapper = new CoordinateMapper();
    this.smoother = new MovementSmoother(0.3);
    this.gestureDetector = new GestureDetector();
  }

  setConfig({ deadZone, sensitivity }) {
    this.mapper.setConfig({ deadZone, sensitivity });
  }

  reset() {
    this.smoother.reset();
    this.gestureDetector.reset();
  }

  /**
   * Processes MediaPipe HandLandmarkerResult into a clean control payload.
   */
  process(result) {
    if (!result || !result.landmarks || result.landmarks.length === 0) {
      this.reset();
      return {
        isTracking: false,
        x: 0,
        y: 0,
        turretInput: 0,
        boomInput: 0,
        dipperInput: 0,
        bucketClosed: false,
        isOpenPalm: false,
        confidence: 0,
        gesture: GESTURE_TYPES.NONE,
        pinchDistance: 1,
        landmarks: null,
      };
    }

    const landmarks = result.landmarks[0];
    const handednessScore = result.handednesses?.[0]?.[0]?.score ?? 0.9;

    // Use palm center (average of wrist and middle MCP) for stable hand position
    const wrist = landmarks[LANDMARK.WRIST];
    const middleMcp = landmarks[LANDMARK.MIDDLE_MCP];
    const anchorX = (wrist.x + middleMcp.x) * 0.5;
    const anchorY = (wrist.y + middleMcp.y) * 0.5;

    const rawPinchRatio = this.gestureDetector.computePinchRatio(landmarks);
    const mapped = this.mapper.map(anchorX, anchorY);
    const smoothed = this.smoother.update(mapped.x, mapped.y, rawPinchRatio);
    const gestureState = this.gestureDetector.detect(landmarks, smoothed.pinchRatio);

    // Open palm acts as neutral/pause: freeze movement axes while keeping bucket state safe
    const turretInput = gestureState.isOpenPalm ? 0 : smoothed.x;
    const boomInput = gestureState.isOpenPalm ? 0 : smoothed.y;
    // Slight coupled dipper extension/retraction when moving horizontally or vertically
    const dipperInput = gestureState.isOpenPalm ? 0 : smoothed.x * 0.35;

    return {
      isTracking: true,
      x: smoothed.x,
      y: smoothed.y,
      turretInput,
      boomInput,
      dipperInput,
      bucketClosed: gestureState.isPinching,
      isOpenPalm: gestureState.isOpenPalm,
      confidence: Number(handednessScore.toFixed(2)),
      gesture: gestureState.gesture,
      pinchDistance: smoothed.pinchRatio,
      landmarks,
    };
  }
}

/**
 * Draws mirrored 21 hand landmarks onto a 2D overlay canvas for calibration & HUD.
 */
export function drawHandLandmarks(ctx, landmarks, width, height, { isPinching, isOpenPalm }) {
  ctx.clearRect(0, 0, width, height);
  if (!landmarks) return;

  ctx.save();
  // Mirror horizontally to match mirrored video preview
  ctx.translate(width, 0);
  ctx.scale(-1, 1);

  const lineColor = isPinching ? '#22c55e' : isOpenPalm ? '#38bdf8' : '#F5B800';
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 2.5;

  for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
    const start = landmarks[startIdx];
    const end = landmarks[endIdx];
    ctx.beginPath();
    ctx.moveTo(start.x * width, start.y * height);
    ctx.lineTo(end.x * width, end.y * height);
    ctx.stroke();
  }

  for (let i = 0; i < landmarks.length; i++) {
    const lm = landmarks[i];
    const isPinchTip = i === LANDMARK.THUMB_TIP || i === LANDMARK.INDEX_TIP;
    ctx.beginPath();
    ctx.arc(lm.x * width, lm.y * height, isPinchTip ? 6 : 3.5, 0, Math.PI * 2);
    ctx.fillStyle = isPinchTip ? (isPinching ? '#22c55e' : '#ffffff') : '#F5B800';
    ctx.fill();
    if (isPinchTip) {
      ctx.strokeStyle = '#141619';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  ctx.restore();
}
