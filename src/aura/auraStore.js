import { create } from 'zustand';
import { AURA_STATES } from './AuraExpressions';

/**
 * High-frequency mutable channel read by Excavator.jsx / ExcavatorController
 * and AuraRobot / AuraMovementController in useFrame without React re-renders.
 */
export const auraLiveChannel = {
  // Short timed directional override from voice command
  activeMotion: null, // { turretInput, boomInput, dipperInput, bucketClosed?, expiresAt }
  // Closed-loop autonomous task executed directly by ExcavatorController + DiggingSystem
  autoTask: null, // { type: 'DIG_ONE' | 'UNLOAD_ONE' | 'FILL_ONE' | 'AUTO_PILOT', phase: string, startedAt: number, onComplete?: fn }
  // Autonomous 3D avatar waypoint target
  targetZone: 'IDLE', // 'IDLE' | 'EXCAVATOR' | 'DIG_ZONE' | 'UNLOAD_ZONE' | 'DUMP_TRUCK' | 'MISSION_COMPLETE'
  robotPosition: [-1.85, 2.35, -1.25],
  micLevel: 0,
  isSpeaking: false,
};

export function isAuraPiloting() {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (auraLiveChannel.autoTask) return true;
  if (auraLiveChannel.activeMotion && auraLiveChannel.activeMotion.expiresAt > now) return true;
  return false;
}

/**
 * Reactive UI/HUD state for AURA AI Copilot.
 */
export const useAuraStore = create((set) => ({
  auraState: AURA_STATES.IDLE,
  micEnabled: false,
  micPermission: 'prompt', // 'prompt' | 'granted' | 'denied' | 'unsupported'
  speechLang: 'en-IN', // 'en-IN' (English + Hinglish) | 'hi-IN' (Hindi Devanagari)
  speechRecognitionMode: 'ready', // 'ready' | 'active' | 'unsupported'
  statusMessage: 'Click Mic & say "Aura khodo", "Truck bharo", or "Horn bajao"',
  lastTranscript: '',
  lastIntent: null,
  lastResponse: 'Namaste operator! Call "Aura" anytime to automate digging or honk!',
  currentOperation: null,
  isMuted: false,
  minimized: false,
  waveformBins: new Array(12).fill(0.1),
  showCommandGuide: false,

  setAuraState: (auraState) => set({ auraState }),
  setMicEnabled: (micEnabled) => set({ micEnabled }),
  setMicPermission: (micPermission) => set({ micPermission }),
  setSpeechLang: (speechLang) => set({ speechLang }),
  setSpeechRecognitionMode: (speechRecognitionMode) => set({ speechRecognitionMode }),
  setStatusMessage: (statusMessage) => set({ statusMessage }),
  setLastTranscript: (lastTranscript) => set({ lastTranscript }),
  setLastIntent: (lastIntent) => set({ lastIntent }),
  setLastResponse: (lastResponse) => set({ lastResponse }),
  setCurrentOperation: (currentOperation) => set({ currentOperation }),
  setMuted: (isMuted) => set({ isMuted }),
  setMinimized: (minimized) => set({ minimized }),
  toggleMinimized: () => set((s) => ({ minimized: !s.minimized })),
  setWaveformBins: (waveformBins) => set({ waveformBins }),
  setShowCommandGuide: (showCommandGuide) => set({ showCommandGuide }),
  toggleCommandGuide: () => set((s) => ({ showCommandGuide: !s.showCommandGuide })),
}));
