import { GameHUD } from '../components/hud/GameHUD';
import { VirtualHandOverlay } from '../components/camera/VirtualHandOverlay';
import { CONTROL_MODES } from '../game/gameplay/GameConstants';
import { GameScene } from '../game/scene/GameScene';
import { useGameStore } from '../store/gameStore';

export function GamePage() {
  const crtEnabled = useGameStore((s) => s.crtEnabled);
  const controlMode = useGameStore((s) => s.controlMode);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#39A9F5] border-[4px] border-[#241A16]">
      <div className="absolute inset-0 w-full h-full">
        <GameScene previewMode={false} />
      </div>

      <VirtualHandOverlay enabled={controlMode === CONTROL_MODES.WEBCAM} />
      <GameHUD />

      {crtEnabled && (
        <>
          <div className="crt-scanlines absolute inset-0 z-40 pointer-events-none" />
          <div className="crt-vignette absolute inset-0 z-40 pointer-events-none" />
        </>
      )}
    </div>
  );
}
