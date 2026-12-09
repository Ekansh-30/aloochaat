import { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Mic,
  MicOff,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GAME_STATES } from '../game/gameplay/GameConstants';
import { useGameStore } from '../store/gameStore';
import { clearAuraAutomation } from './AuraCommandProcessor';
import { AURA_STATES, getExpressionForState } from './AuraExpressions';
import { auraSpeech } from './AuraSpeech';
import { auraVoiceController } from './AuraVoiceController';
import { auraLiveChannel, useAuraStore } from './auraStore';
import './AuraAssistant.css';

const QUICK_COMMANDS = [
  { label: 'Khodo (Dig)', cmd: 'Aura khodo' },
  { label: 'Truck Bharo', cmd: 'Aura truck bharo' },
  { label: 'Auto Pilot', cmd: 'Aura auto mode' },
  { label: 'Horn!', cmd: 'Aura horn bajao' },
];

/**
 * Interactive Avatar-Style Mini Portrait synced with AURA's live state.
 */
function AuraMiniAvatar({ eyeColor, auraState }) {
  const isHappy = auraState === AURA_STATES.SUCCESS || auraState === AURA_STATES.MISSION_COMPLETE;
  const isListening = auraState === AURA_STATES.LISTENING;
  return (
    <div
      className="relative w-9 h-9 bg-[#3E2315] border-2 border-[#241A16] shadow-[0_2px_0_#241A16] flex items-center justify-center shrink-0 overflow-hidden"
      style={{
        boxShadow: isListening ? `0 0 10px ${eyeColor}` : undefined,
      }}
    >
      <svg viewBox="0 0 28 28" className="w-8 h-8" shapeRendering="crispEdges" aria-hidden="true">
        {/* Mini Hard Hat */}
        <rect x="6" y="2" width="16" height="4" fill="#FFC928" />
        <rect x="4" y="5" width="20" height="2" fill="#FF8A00" />
        {/* Head */}
        <rect x="5" y="7" width="18" height="15" fill="#FFF0C5" stroke="#241A16" strokeWidth="1.5" />
        {/* Visor */}
        <rect x="7" y="10" width="14" height="9" fill="#18120F" />
        {/* Expressive Eyes */}
        <rect x="9" y={isHappy ? 13 : 12} width="3" height={isHappy ? 2 : 4} fill={eyeColor} />
        <rect x="16" y={isHappy ? 13 : 12} width="3" height={isHappy ? 2 : 4} fill={eyeColor} />
        {/* Mouth */}
        <rect x="11" y="17" width="6" height="1.5" fill={eyeColor} />
        {/* Hover Glow */}
        <rect x="10" y="23" width="8" height="3" fill={eyeColor} opacity="0.7" />
      </svg>
    </div>
  );
}

/**
 * Enhanced AURA 2.0 Voice & Automation Panel integrated cleanly into GameHUD.
 * Understands English, Hinglish ("Aura khodo", "Truck bharo", "Horn bajao"), and Hindi.
 */
export function AuraAssistant() {
  const [commandInput, setCommandInput] = useState('');

  const auraState = useAuraStore((s) => s.auraState);
  const micEnabled = useAuraStore((s) => s.micEnabled);
  const speechLang = useAuraStore((s) => s.speechLang);
  const statusMessage = useAuraStore((s) => s.statusMessage);
  const lastTranscript = useAuraStore((s) => s.lastTranscript);
  const lastResponse = useAuraStore((s) => s.lastResponse);
  const currentOperation = useAuraStore((s) => s.currentOperation);
  const isMuted = useAuraStore((s) => s.isMuted);
  const minimized = useAuraStore((s) => s.minimized);
  const waveformBins = useAuraStore((s) => s.waveformBins);
  const showCommandGuide = useAuraStore((s) => s.showCommandGuide);

  const setMuted = useAuraStore((s) => s.setMuted);
  const toggleMinimized = useAuraStore((s) => s.toggleMinimized);
  const toggleCommandGuide = useAuraStore((s) => s.toggleCommandGuide);
  const setShowCommandGuide = useAuraStore((s) => s.setShowCommandGuide);

  const gameState = useGameStore((s) => s.gameState);
  const expr = getExpressionForState(
    gameState === GAME_STATES.MISSION_COMPLETED ? AURA_STATES.MISSION_COMPLETE : auraState
  );

  // Celebrate Mission Completion
  useEffect(() => {
    if (gameState === GAME_STATES.MISSION_COMPLETED) {
      clearAuraAutomation();
      const msg = 'Shabaash operator! Mission complete! Zabardast excavation!';
      useAuraStore.getState().setAuraState(AURA_STATES.MISSION_COMPLETE);
      useAuraStore.getState().setCurrentOperation('VICTORY');
      useAuraStore.getState().setLastResponse(msg);
      auraLiveChannel.targetZone = 'MISSION_COMPLETE';
      auraSpeech.speak(msg);
    }
  }, [gameState]);

  // Clean up mic & automation on unmount
  useEffect(() => {
    return () => {
      clearAuraAutomation();
      auraVoiceController.stopListening();
      auraSpeech.stop();
    };
  }, []);

  const handleToggleMic = async () => {
    if (micEnabled) {
      auraVoiceController.stopListening();
    } else {
      await auraVoiceController.startListening();
    }
  };

  const handleToggleLang = () => {
    const next = speechLang === 'en-IN' ? 'hi-IN' : 'en-IN';
    auraVoiceController.setLanguage(next);
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    setMuted(next);
    auraSpeech.setMuted(next);
  };

  const handleStopAuto = () => {
    clearAuraAutomation();
    useAuraStore.getState().setAuraState(AURA_STATES.IDLE);
    useAuraStore.getState().setCurrentOperation(null);
    useAuraStore.getState().setLastResponse('Automation stopped. Manual control active!');
    auraLiveChannel.targetZone = 'IDLE';
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!commandInput.trim()) return;
    auraVoiceController.handleCommandText(commandInput);
    setCommandInput('');
  };

  const isAutoRunning = Boolean(currentOperation && auraState === AURA_STATES.EXECUTING);

  return (
    <div className="aura-hud-container pointer-events-auto relative">
      {/* Command Guide Popover */}
      {showCommandGuide && (
        <div className="pixel-panel-gold p-3 mb-2 text-[11px] font-arcade text-[#FFF0C5] space-y-1.5">
          <div className="flex items-center justify-between border-b border-[#241A16] pb-1">
            <span className="text-[#FFC928] font-bold">AURA VOICE (EN + HINGLISH + हिंदी)</span>
            <button
              type="button"
              onClick={() => setShowCommandGuide(false)}
              className="text-[#FFF0C5] hover:text-[#FFC928] cursor-pointer"
              aria-label="Close command guide"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div>
            <span className="text-[#39A9F5] font-bold">Automate:</span> &ldquo;Aura khodo&rdquo;, &ldquo;Truck bharo&rdquo;, &ldquo;Unload soil&rdquo;, &ldquo;Auto mode&rdquo;, &ldquo;Ruko&rdquo;
          </div>
          <div>
            <span className="text-[#39A9F5] font-bold">Move:</span> &ldquo;Upar karo&rdquo;, &ldquo;Neeche karo&rdquo;, &ldquo;Baaye / Daaye&rdquo;, &ldquo;Band karo / Kholo&rdquo;
          </div>
          <div>
            <span className="text-[#39A9F5] font-bold">Fun &amp; Status:</span> &ldquo;Horn bajao&rdquo;, &ldquo;Kitna hua?&rdquo;, &ldquo;Pause&rdquo;, &ldquo;Restart&rdquo;
          </div>
        </div>
      )}

      {/* Main Retro-Wood AURA Copilot Panel */}
      <div className="pixel-panel px-3 py-2 space-y-2">
        {/* Header Row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <AuraMiniAvatar eyeColor={expr.eyeColor} auraState={auraState} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-pixel text-[10px] text-[#FFC928] tracking-wide">AURA AI</span>
                <span
                  className="aura-pulse-dot shrink-0"
                  style={{ backgroundColor: expr.eyeColor }}
                />
              </div>
              <div className="text-[10px] font-arcade font-bold text-[#39A9F5] truncate">
                {currentOperation || expr.label}
              </div>
            </div>
          </div>

          {/* Live Mic Waveform */}
          <div className="aura-waveform hidden sm:flex" aria-label="Voice waveform">
            {waveformBins.map((val, idx) => (
              <div
                key={idx}
                className={`aura-wave-bar ${micEnabled ? '' : 'inactive'}`}
                style={{ height: `${Math.max(3, Math.round(val * 18))}px` }}
              />
            ))}
          </div>

          {/* Controls: Mic, Lang, Mute, Help, Collapse */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onMouseDown={() => auraVoiceController.startPushToTalk()}
              onMouseUp={() => auraVoiceController.stopPushToTalk()}
              onMouseLeave={() => auraVoiceController.stopPushToTalk()}
              onTouchStart={() => auraVoiceController.startPushToTalk()}
              onTouchEnd={() => auraVoiceController.stopPushToTalk()}
              title="Hold to speak (or hold V key)"
              className="pixel-btn px-2 py-1 text-[10px] font-arcade font-bold bg-[#39A9F5] text-[#241A16] cursor-pointer"
            >
              HOLD (V)
            </button>

            <button
              type="button"
              onClick={handleToggleMic}
              title={micEnabled ? 'Stop Auto Voice Listening' : 'Start Hands-Free Voice Listening'}
              className={`pixel-btn px-2 py-1 text-[10px] font-arcade font-bold flex items-center gap-1 cursor-pointer ${
                micEnabled
                  ? 'bg-[#64B947] text-[#241A16]'
                  : 'bg-[#FFC928] text-[#241A16]'
              }`}
            >
              {micEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
              <span>{micEnabled ? 'LIVE' : 'MIC'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleLang}
              title="Switch Speech Language (EN/Hinglish vs Hindi)"
              className="px-1.5 py-1 bg-[#3E2315] hover:bg-[#50301F] border-2 border-[#241A16] text-[10px] font-arcade font-bold text-[#FFC928] cursor-pointer"
            >
              {speechLang === 'hi-IN' ? 'हिंदी' : 'EN/HI'}
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              title={isMuted ? 'Unmute AURA Voice' : 'Mute AURA Voice'}
              className="p-1 bg-[#3E2315] hover:bg-[#50301F] border-2 border-[#241A16] text-[#FFF0C5] cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="w-3.5 h-3.5 text-[#EF4444]" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-[#39A9F5]" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleCommandGuide}
              title="Hindi & English Voice Commands"
              className="p-1 bg-[#3E2315] hover:bg-[#50301F] border-2 border-[#241A16] text-[#FFC928] cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={toggleMinimized}
              title={minimized ? 'Expand AURA' : 'Minimize AURA'}
              className="p-1 bg-[#3E2315] hover:bg-[#50301F] border-2 border-[#241A16] text-[#FFF0C5] cursor-pointer"
            >
              {minimized ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {!minimized && (
          <>
            {/* Status + Transcript + Response Bubble */}
            <div className="wood-inset px-2.5 py-1.5 text-[11px] space-y-0.5">
              <div className="text-[10px] font-arcade text-[#FFF0C5]/70 truncate">
                {statusMessage}
              </div>
              {lastTranscript && (
                <div className="text-[10px] font-arcade text-[#FFC928] truncate">
                  You: &ldquo;{lastTranscript}&rdquo;
                </div>
              )}
              <div className="text-xs font-readable font-bold text-[#86EFAC] leading-snug">
                {lastResponse}
              </div>
            </div>

            {/* Text Command Input */}
            <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
              <input
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                placeholder='Say or type: "Aura khodo", "Truck bharo", "Horn"...'
                className="flex-1 bg-[#241A16] border-2 border-[#3E2315] px-2 py-1 text-[11px] text-[#FFF0C5] placeholder-[#FFF0C5]/45 focus:outline-none focus:border-[#FFC928] font-arcade"
              />
              <button
                type="submit"
                className="pixel-btn px-2 py-1 bg-[#FFC928] text-[#241A16] font-bold text-xs cursor-pointer"
                title="Send command to AURA"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>

            {/* Quick Automation Chips + Stop Auto */}
            <div className="flex flex-wrap items-center gap-1">
              {QUICK_COMMANDS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => auraVoiceController.handleCommandText(item.cmd)}
                  className="px-2 py-0.5 bg-[#3E2315] hover:bg-[#50301F] border border-[#241A16] text-[10px] font-arcade font-bold text-[#FFF0C5] hover:text-[#FFC928] cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
              {isAutoRunning && (
                <button
                  type="button"
                  onClick={handleStopAuto}
                  className="px-2 py-0.5 bg-[#EF4444] hover:bg-[#F87171] border border-[#241A16] text-[10px] font-arcade font-bold text-[#FFF0C5] flex items-center gap-1 cursor-pointer ml-auto"
                >
                  <Square className="w-2.5 h-2.5 fill-current" />
                  <span>STOP</span>
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
