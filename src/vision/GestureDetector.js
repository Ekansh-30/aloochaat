import { GESTURE_TYPES } from '../game/gameplay/GameConstants';
import { distance2D } from '../utils/helpers';

// MediaPipe 21-landmark indices
export const LANDMARK = {
  WRIST: 0,
  THUMB_CMC: 1,
  THUMB_MCP: 2,
  THUMB_IP: 3,
  THUMB_TIP: 4,
  INDEX_MCP: 5,
  INDEX_PIP: 6,
  INDEX_DIP: 7,
  INDEX_TIP: 8,
  MIDDLE_MCP: 9,
  MIDDLE_PIP: 10,
  MIDDLE_DIP: 11,
  MIDDLE_TIP: 12,
  RING_MCP: 13,
  RING_PIP: 14,
  RING_DIP: 15,
  RING_TIP: 16,
  PINKY_MCP: 17,
  PINKY_PIP: 18,
  PINKY_DIP: 19,
  PINKY_TIP: 20,
};

/**
 * Detects pinch (dual-threshold hysteresis + temporal stability), open palm hold,
 * and closed fist from 21 MediaPipe hand landmarks.
 */
export class GestureDetector {
  constructor({
    closeRatio = 0.38,
    openRatio = 0.56,
    pinchStartHoldMs = 45,
    pinchReleaseHoldMs = 75,
    openPalmHoldMs = 95,
    fistHoldMs = 90,
  } = {}) {
    this.closeRatio = closeRatio;
    this.openRatio = openRatio;
    this.pinchStartHoldMs = pinchStartHoldMs;
    this.pinchReleaseHoldMs = pinchReleaseHoldMs;
    this.openPalmHoldMs = openPalmHoldMs;
    this.fistHoldMs = fistHoldMs;
    this.reset();
  }

  reset() {
    this.isPinching = false;
    this.isOpenPalm = false;
    this.isFist = false;
    this.pinchCandidateSince = 0;
    this.releaseCandidateSince = 0;
    this.openPalmCandidateSince = 0;
    this.fistCandidateSince = 0;
  }

  /**
   * Computes scale-invariant pinch ratio using max(palmLength, palmWidth)
   * so hand tilt or depth changes do not cause false pinch transitions.
   */
  computePinchRatio(landmarks) {
    const wrist = landmarks[LANDMARK.WRIST];
    const indexMcp = landmarks[LANDMARK.INDEX_MCP];
    const middleMcp = landmarks[LANDMARK.MIDDLE_MCP];
    const pinkyMcp = landmarks[LANDMARK.PINKY_MCP];
    const thumbTip = landmarks[LANDMARK.THUMB_TIP];
    const indexTip = landmarks[LANDMARK.INDEX_TIP];

    const palmLength = distance2D(wrist, middleMcp);
    const palmWidth = distance2D(indexMcp, pinkyMcp);
    const palmScale = Math.max(palmLength, palmWidth, 0.05);
    const pinchDist = distance2D(thumbTip, indexTip);
    return pinchDist / palmScale;
  }

  isFingerExtended(landmarks, mcpIdx, pipIdx, tipIdx, factor = 1.15) {
    const wrist = landmarks[LANDMARK.WRIST];
    const mcp = landmarks[mcpIdx];
    const pip = landmarks[pipIdx];
    const tip = landmarks[tipIdx];
    return (
      distance2D(wrist, tip) > distance2D(wrist, pip) * factor &&
      distance2D(wrist, tip) > distance2D(wrist, mcp) * 1.42
    );
  }

  isFingerCurled(landmarks, mcpIdx, pipIdx, tipIdx) {
    const wrist = landmarks[LANDMARK.WRIST];
    const mcp = landmarks[mcpIdx];
    const pip = landmarks[pipIdx];
    const tip = landmarks[tipIdx];
    const tipToWrist = distance2D(wrist, tip);
    const pipToWrist = distance2D(wrist, pip);
    const mcpToWrist = distance2D(wrist, mcp);
    return tipToWrist < pipToWrist * 1.02 && tipToWrist < mcpToWrist * 1.25;
  }

  detect(landmarks, smoothedPinchRatio, palmScale = 0.2, nowMs = null) {
    const now =
      typeof nowMs === 'number'
        ? nowMs
        : typeof performance !== 'undefined'
        ? performance.now()
        : Date.now();

    // 1. Pinch state with dual thresholds (closeRatio < openRatio) + temporal confirmation
    if (!this.isPinching) {
      if (smoothedPinchRatio <= this.closeRatio) {
        if (this.pinchCandidateSince === 0) this.pinchCandidateSince = now;
        if (now - this.pinchCandidateSince >= this.pinchStartHoldMs) {
          this.isPinching = true;
          this.pinchCandidateSince = 0;
          this.releaseCandidateSince = 0;
        }
      } else {
        this.pinchCandidateSince = 0;
      }
    } else {
      if (smoothedPinchRatio >= this.openRatio) {
        if (this.releaseCandidateSince === 0) this.releaseCandidateSince = now;
        if (now - this.releaseCandidateSince >= this.pinchReleaseHoldMs) {
          this.isPinching = false;
          this.releaseCandidateSince = 0;
          this.pinchCandidateSince = 0;
        }
      } else {
        this.releaseCandidateSince = 0;
      }
    }

    // 2. Open palm detection: all 4 fingers strongly extended, spread wide, thumb abducted
    const indexExt = this.isFingerExtended(
      landmarks,
      LANDMARK.INDEX_MCP,
      LANDMARK.INDEX_PIP,
      LANDMARK.INDEX_TIP,
      1.15
    );
    const middleExt = this.isFingerExtended(
      landmarks,
      LANDMARK.MIDDLE_MCP,
      LANDMARK.MIDDLE_PIP,
      LANDMARK.MIDDLE_TIP,
      1.15
    );
    const ringExt = this.isFingerExtended(
      landmarks,
      LANDMARK.RING_MCP,
      LANDMARK.RING_PIP,
      LANDMARK.RING_TIP,
      1.15
    );
    const pinkyExt = this.isFingerExtended(
      landmarks,
      LANDMARK.PINKY_MCP,
      LANDMARK.PINKY_PIP,
      LANDMARK.PINKY_TIP,
      1.14
    );

    const fingerSpread = distance2D(
      landmarks[LANDMARK.INDEX_TIP],
      landmarks[LANDMARK.PINKY_TIP]
    );
    const safeScale = Math.max(palmScale, 0.05);
    const isSplayedWide = fingerSpread > safeScale * 0.72;
    const isThumbAbducted = smoothedPinchRatio > 0.74;

    const rawOpenPalm =
      !this.isPinching &&
      indexExt &&
      middleExt &&
      ringExt &&
      pinkyExt &&
      isSplayedWide &&
      isThumbAbducted;

    if (rawOpenPalm) {
      if (this.openPalmCandidateSince === 0) this.openPalmCandidateSince = now;
      if (now - this.openPalmCandidateSince >= this.openPalmHoldMs) {
        this.isOpenPalm = true;
      }
    } else {
      this.openPalmCandidateSince = 0;
      this.isOpenPalm = false;
    }

    // 3. Closed fist detection: all 4 fingers tightly curled toward wrist/palm
    const indexCurled = this.isFingerCurled(
      landmarks,
      LANDMARK.INDEX_MCP,
      LANDMARK.INDEX_PIP,
      LANDMARK.INDEX_TIP
    );
    const middleCurled = this.isFingerCurled(
      landmarks,
      LANDMARK.MIDDLE_MCP,
      LANDMARK.MIDDLE_PIP,
      LANDMARK.MIDDLE_TIP
    );
    const ringCurled = this.isFingerCurled(
      landmarks,
      LANDMARK.RING_MCP,
      LANDMARK.RING_PIP,
      LANDMARK.RING_TIP
    );
    const pinkyCurled = this.isFingerCurled(
      landmarks,
      LANDMARK.PINKY_MCP,
      LANDMARK.PINKY_PIP,
      LANDMARK.PINKY_TIP
    );

    const rawFist = indexCurled && middleCurled && ringCurled && pinkyCurled;
    if (rawFist) {
      if (this.fistCandidateSince === 0) this.fistCandidateSince = now;
      if (now - this.fistCandidateSince >= this.fistHoldMs) {
        this.isFist = true;
      }
    } else {
      this.fistCandidateSince = 0;
      this.isFist = false;
    }

    let gesture = GESTURE_TYPES.ACTIVE_CONTROL;
    if (this.isPinching) {
      gesture = GESTURE_TYPES.PINCH;
    } else if (this.isOpenPalm) {
      gesture = GESTURE_TYPES.OPEN_PALM;
    } else if (this.isFist) {
      gesture = GESTURE_TYPES.FIST;
    }

    return {
      isPinching: this.isPinching,
      isOpenPalm: this.isOpenPalm,
      isFist: this.isFist,
      gesture,
    };
  }
}
