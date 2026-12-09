import React from 'react';
import { GAME_STATES } from '../game/gameplay/GameConstants';
import { CalibrationPage } from '../pages/CalibrationPage';
import { GamePage } from '../pages/GamePage';
import { HomePage } from '../pages/HomePage';
import { ResultsPage } from '../pages/ResultsPage';
import { useGameStore } from '../store/gameStore';

export function App() {
  const gameState = useGameStore((s) => s.gameState);

  switch (gameState) {
    case GAME_STATES.HOME:
      return <HomePage />;
    case GAME_STATES.CAMERA_PERMISSION:
    case GAME_STATES.CALIBRATION:
    case GAME_STATES.READY:
      return <CalibrationPage />;
    case GAME_STATES.PLAYING:
    case GAME_STATES.PAUSED:
    case GAME_STATES.TRACKING_LOST:
    case GAME_STATES.MISSION_COMPLETED:
      return <GamePage />;
    case GAME_STATES.RESULTS:
      return <ResultsPage />;
    default:
      return <HomePage />;
  }
}

export default App;
