import { useControlStore } from '../store/controlStore';

export function useHandTracking() {
  const isTracking = useControlStore((s) => s.isTracking);
  const hadTrackingOnce = useControlStore((s) => s.hadTrackingOnce);
  const handTooFar = useControlStore((s) => s.handTooFar);
  const gesture = useControlStore((s) => s.gesture);
  const isPinching = useControlStore((s) => s.isPinching);
  const isOpenPalm = useControlStore((s) => s.isOpenPalm);
  const isFist = useControlStore((s) => s.isFist);
  const confidence = useControlStore((s) => s.confidence);
  const normalizedPos = useControlStore((s) => s.normalizedPos);
  const cursorPos = useControlStore((s) => s.cursorPos);
  const modelLoaded = useControlStore((s) => s.modelLoaded);
  const modelError = useControlStore((s) => s.modelError);
  const detectionFps = useControlStore((s) => s.diagnostics.detectionFps);
  const calibrationVerified = useControlStore((s) => s.calibrationVerified);
  const isNeutralCalibrated = useControlStore((s) => s.isNeutralCalibrated);
  const setCalibrationVerified = useControlStore((s) => s.setCalibrationVerified);

  return {
    isTracking,
    hadTrackingOnce,
    handTooFar,
    gesture,
    isPinching,
    isOpenPalm,
    isFist,
    confidence,
    normalizedPos,
    cursorPos,
    modelLoaded,
    modelError,
    detectionFps,
    calibrationVerified,
    isNeutralCalibrated,
    setCalibrationVerified,
  };
}
