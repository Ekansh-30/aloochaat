import React from 'react';
import { GameHUD } from '../components/hud/GameHUD';
import { GameScene } from '../game/scene/GameScene';

export function GamePage() {
  return (
    <div className="relative w-full h-full overflow-hidden bg-jcb-dark">
      <GameScene previewMode={false} />
      <GameHUD />
    </div>
  );
}
