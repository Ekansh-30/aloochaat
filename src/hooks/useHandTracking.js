import { useControlStore } from '../store/controlStore';

export function useHandTracking() {
  const isTracking = useControlStore((s) => s.isTracking);
  const hadTrackingOnce = useControlStore((s) => s.hadTrackingOnce);
  const handTooFar = useControlStore((s) => s.handTooFar);
  const gesture = useControlStore((s) => s.gesture);
  const isPinching = useControlStore((s) => s.isPinching);
  const isOpenPalm = useControlStore((s) => s.isOpenPalm);
  const confidence = useControlStore((s) => s.confidence);
  const normalizedPos = useControlStore((s) => s.normalizedPos);
  const modelLoaded = useControlStore((s) => s.modelLoaded);
  const modelError = useControlStore((s) => s.modelError);
  const calibrationVerified = useControlStore((s) => s.calibrationVerified);
  const setCalibrationVerified = useControlStore((s) => s.setCalibrationVerified);

  return {
    isTracking,
    hadTrackingOnce,
    handTooFar,
    gesture,
    isPinching,
    isOpenPalm,
    confidence,
    normalizedPos,
    modelLoaded,
    modelError,
    calibrationVerified,
    setCalibrationVerified,
  };
}
