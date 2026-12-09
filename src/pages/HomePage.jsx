import { Camera, Gamepad2, Info, Play, Trophy } from 'lucide-react';
import {
  ArcadeFrame,
  PixelButton,
  PixelDumperSvg,
  PixelExcavatorSvg,
  PixelJcbLogo,
} from '../components/retro/ArcadeComponents';
import { GAME_STATES, MISSIONS } from '../game/gameplay/GameConstants';
import { GameScene } from '../game/scene/GameScene';
import { useGameStore } from '../store/gameStore';

export function HomePage() {
  const setGameState = useGameStore((s) => s.setGameState);
  const bestScores = useGameStore((s) => s.bestScores);
  const unlockedMissions = useGameStore((s) => s.unlockedMissions);
  const unlockedAchievements = useGameStore((s) => s.unlockedAchievements);

  const totalBest = Object.values(bestScores).reduce((sum, v) => sum + v, 0);

  return (
    <ArcadeFrame mode="room">
      <div className="relative w-full h-full overflow-hidden bg-[#39A9F5]">
        {/* Live Animated 3D Vibrant Construction Site Diorama */}
        <div className="absolute inset-0">
          <GameScene previewMode />
        </div>

        {/* Light Bottom Horizon Contrast Scrim (Keeps Sky Bright Blue!) */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(57,169,245,0.06) 0%, rgba(57,169,245,0.02) 45%, rgba(36,26,22,0.28) 100%)',
          }}
        />

        {/* Main Center Arcade Menu Inside the CRT Screen */}
        <div className="relative z-10 w-full h-full flex flex-col items-center justify-between px-3 sm:px-6 py-3 sm:py-5">
          {/* Top Arcade Status Strip */}
          <div className="w-full flex items-center justify-between gap-2 text-[10px] sm:text-xs font-arcade">
            <div className="px-3 py-1 bg-[#50301F]/95 border-[3px] border-[#241A16] shadow-[3px_3px_0_#241A16] text-[#FFC928] font-bold flex items-center gap-1.5">
              <span className="w-2 h-2 bg-[#64B947] border border-[#241A16] animate-pulse" />
              <span>1UP • CAM-READY</span>
            </div>
            <div className="px-3 py-1 bg-[#50301F]/95 border-[3px] border-[#241A16] shadow-[3px_3px_0_#241A16] flex items-center gap-2 text-[#FFF0C5] font-bold">
              <Trophy className="w-3.5 h-3.5 text-[#FFC928]" />
              <span>HI-SCORE {String(totalBest).padStart(5, '0')}</span>
            </div>
          </div>

          {/* Center Hero Logo + Stacked Arcade Menu Buttons */}
          <div className="flex flex-col items-center text-center my-auto py-1">
            <PixelJcbLogo />

            <div className="mt-4 sm:mt-5 w-60 sm:w-72 flex flex-col gap-2 sm:gap-2.5">
              <PixelButton
                variant="yellow"
                onClick={() => setGameState(GAME_STATES.MISSION_SELECT)}
                className="w-full py-3 sm:py-3.5 text-sm sm:text-base animate-play-cta"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>PLAY GAME</span>
              </PixelButton>

              <PixelButton
                variant="brown"
                onClick={() => setGameState(GAME_STATES.HOW_TO_PLAY)}
                className="w-full py-2 sm:py-2.5 text-xs sm:text-sm"
              >
                <Gamepad2 className="w-4 h-4 text-[#FFC928]" />
                <span>HOW TO PLAY</span>
              </PixelButton>

              <PixelButton
                variant="brown"
                onClick={() => setGameState(GAME_STATES.CALIBRATION)}
                className="w-full py-2 sm:py-2.5 text-xs sm:text-sm"
              >
                <Camera className="w-4 h-4 text-[#39A9F5]" />
                <span>CALIBRATE CAMERA</span>
              </PixelButton>

              <PixelButton
                variant="brown"
                onClick={() => setGameState(GAME_STATES.PRIVACY)}
                className="w-full py-2 sm:py-2.5 text-xs sm:text-sm"
              >
                <Info className="w-4 h-4 text-[#64B947]" />
                <span>PRIVACY & INFO</span>
              </PixelButton>
            </div>
          </div>

          {/* Compact Bottom Progress Strip */}
          <div className="w-full flex items-end justify-between gap-2">
            <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 bg-[#50301F]/95 border-[3px] border-[#241A16] shadow-[3px_3px_0_#241A16]">
              <PixelExcavatorSvg className="w-9 h-7" />
              <div className="text-left text-[9px] font-arcade leading-tight">
                <div className="text-[#FFC928] font-bold">WEBCAM + KEYBOARD</div>
                <div className="text-[#FFF0C5]/80">21-POINT HAND TRACKING</div>
              </div>
            </div>

            <div className="mx-auto sm:mx-0 px-3.5 py-1 bg-[#FFF0C5]/95 border-[3px] border-[#241A16] shadow-[3px_3px_0_#241A16] text-[10px] sm:text-xs font-arcade font-bold text-[#241A16] flex items-center gap-3">
              <span>
                MISSIONS:{' '}
                <strong className="text-[#B85D00]">
                  {unlockedMissions.length}/{MISSIONS.length}
                </strong>
              </span>
              <span className="text-[#754326]">|</span>
              <span>
                BADGES: <strong className="text-[#3A7D24]">{unlockedAchievements.length}/7</strong>
              </span>
            </div>

            <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 bg-[#50301F]/95 border-[3px] border-[#241A16] shadow-[3px_3px_0_#241A16]">
              <div className="text-right text-[9px] font-arcade leading-tight">
                <div className="text-[#86EFAC] font-bold">100% LOCAL</div>
                <div className="text-[#FFF0C5]/80">ZERO CLOUD UPLOADS</div>
              </div>
              <PixelDumperSvg className="w-9 h-7" />
            </div>
          </div>
        </div>
      </div>
    </ArcadeFrame>
  );
}
