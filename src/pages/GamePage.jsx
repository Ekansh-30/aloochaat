import { GameHUD } from '../components/hud/GameHUD';
import { ArcadeFrame } from '../components/retro/ArcadeComponents';
import { GameScene } from '../game/scene/GameScene';

export function GamePage() {
  return (
    <ArcadeFrame mode="cabinet">
      <div className="relative w-full h-full overflow-hidden bg-[#39A9F5]">
        <GameScene previewMode={false} />
        <GameHUD />
      </div>
    </ArcadeFrame>
  );
}
