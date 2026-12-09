import { GESTURE_TYPES } from '../game/gameplay/GameConstants';
import { distance2D } from '../utils/helpers';

// MediaPipe 21-landmark indices
export const LANDMARK = {
  WRIST: 0,
  THUMB_TIP: 4,
  INDEX_PIP: 6,
  INDEX_TIP: 8,
  MIDDLE_MCP: 9,
  MIDDLE_PIP: 10,
  MIDDLE_TIP: 12,
  RING_PIP: 14,
  RING_TIP: 16,
  PINKY_PIP: 18,
  PINKY_TIP: 20,
};

/**
 * Detects pinch (with hysteresis) and open-palm neutral pose from 21 hand landmarks.
 */
export class GestureDetector {
  constructor({ closeRatio = 0.42, openRatio = 0.58 } = {}) {
    this.closeRatio = closeRatio;
    this.openRatio = openRatio;
    this.isPinching = false;
  }

  reset() {
    this.isPinching = false;
  }

  /**
   * Computes scale-invariant pinch ratio = dist(thumbTip, indexTip) / palmSize.
   */
  computePinchRatio(landmarks) {
    const wrist = landmarks[LANDMARK.WRIST];
    const middleMcp = landmarks[LANDMARK.MIDDLE_MCP];
    const thumbTip = landmarks[LANDMARK.THUMB_TIP];
    const indexTip = landmarks[LANDMARK.INDEX_TIP];

    const palmSize = Math.max(distance2D(wrist, middleMcp), 0.04);
    const pinchDist = distance2D(thumbTip, indexTip);
    return pinchDist / palmSize;
  }

  isFingerExtended(landmarks, pipIdx, tipIdx) {
    const wrist = landmarks[LANDMARK.WRIST];
    const pip = landmarks[pipIdx];
    const tip = landmarks[tipIdx];
    return distance2D(wrist, tip) > distance2D(wrist, pip) * 1.12;
  }

  detect(landmarks, smoothedPinchRatio) {
    // Hysteresis for pinch state
    if (!this.isPinching && smoothedPinchRatio < this.closeRatio) {
      this.isPinching = true;
    } else if (this.isPinching && smoothedPinchRatio > this.openRatio) {
      this.isPinching = false;
    }

    const indexExt = this.isFingerExtended(landmarks, LANDMARK.INDEX_PIP, LANDMARK.INDEX_TIP);
    const middleExt = this.isFingerExtended(landmarks, LANDMARK.MIDDLE_PIP, LANDMARK.MIDDLE_TIP);
    const ringExt = this.isFingerExtended(landmarks, LANDMARK.RING_PIP, LANDMARK.RING_TIP);
    const pinkyExt = this.isFingerExtended(landmarks, LANDMARK.PINKY_PIP, LANDMARK.PINKY_TIP);

    const isOpenPalm = !this.isPinching && indexExt && middleExt && ringExt && pinkyExt;

    let gesture = GESTURE_TYPES.ACTIVE_CONTROL;
    if (this.isPinching) {
      gesture = GESTURE_TYPES.PINCH;
    } else if (isOpenPalm) {
      gesture = GESTURE_TYPES.OPEN_PALM;
    }

    return {
      isPinching: this.isPinching,
      isOpenPalm,
      gesture,
    };
  }
}
