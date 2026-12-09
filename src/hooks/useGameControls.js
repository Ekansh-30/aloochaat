import { liveControlBuffer, useControlStore } from '../store/controlStore';

export function useGameControls() {
  const sensitivity = useControlStore((s) => s.sensitivity);
  const deadZone = useControlStore((s) => s.deadZone);
  const setSensitivity = useControlStore((s) => s.setSensitivity);
  const setDeadZone = useControlStore((s) => s.setDeadZone);

  return {
    sensitivity,
    deadZone,
    setSensitivity,
    setDeadZone,
    getLiveControl: () => liveControlBuffer,
  };
}
