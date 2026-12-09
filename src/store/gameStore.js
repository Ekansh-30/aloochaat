import { create } from 'zustand';
import { GAME_STATES, MISSIONS, SCORING } from '../game/gameplay/GameConstants';

const initialMission = MISSIONS[0];

export const useGameStore = create((set, get) => ({
  gameState: GAME_STATES.HOME,
  previousActiveState: GAME_STATES.PLAYING,

  mission: initialMission,
  missionProgress: 0,
  bucketLoad: 0, // 0 = empty, 1 = full
  score: 0,
  totalMaterialTransported: 0,
  successfulDigs: 0,
  successfulUnloads: 0,
  elapsedTime: 0,

  // Zone feedback flags for HUD & 3D highlights
  inDigZone: false,
  inUnloadZone: false,
  lastFeedback: null, // { text, type, id }

  setGameState: (nextState) =>
    set((state) => ({
      gameState: nextState,
      previousActiveState:
        state.gameState === GAME_STATES.PLAYING || state.gameState === GAME_STATES.PAUSED
          ? state.gameState
          : state.previousActiveState,
    })),

  startMission: () =>
    set({
      gameState: GAME_STATES.PLAYING,
      mission: initialMission,
      missionProgress: 0,
      bucketLoad: 0,
      score: 0,
      totalMaterialTransported: 0,
      successfulDigs: 0,
      successfulUnloads: 0,
      elapsedTime: 0,
      inDigZone: false,
      inUnloadZone: false,
      lastFeedback: { id: Date.now(), text: 'MISSION STARTED — SCOOP SOIL FROM LEFT PILE', type: 'info' },
    }),

  pauseGame: () =>
    set((state) =>
      state.gameState === GAME_STATES.PLAYING ? { gameState: GAME_STATES.PAUSED } : state
    ),

  resumeGame: () =>
    set((state) =>
      state.gameState === GAME_STATES.PAUSED || state.gameState === GAME_STATES.TRACKING_LOST
        ? { gameState: GAME_STATES.PLAYING }
        : state
    ),

  handleTrackingLost: () =>
    set((state) =>
      state.gameState === GAME_STATES.PLAYING
        ? { gameState: GAME_STATES.TRACKING_LOST }
        : state
    ),

  setZoneStatus: (inDigZone, inUnloadZone) => set({ inDigZone, inUnloadZone }),

  recordDig: () => {
    const state = get();
    if (state.bucketLoad >= state.mission.bucketCapacity) return false;
    set({
      bucketLoad: state.mission.bucketCapacity,
      score: state.score + SCORING.DIG_SUCCESS,
      successfulDigs: state.successfulDigs + 1,
      lastFeedback: {
        id: Date.now(),
        text: `+${SCORING.DIG_SUCCESS} PTS — SOIL SCOOPED!`,
        type: 'dig',
      },
    });
    return true;
  },

  recordUnload: () => {
    const state = get();
    if (state.bucketLoad <= 0) return false;
    const nextProgress = state.missionProgress + state.bucketLoad;
    const completed = nextProgress >= state.mission.targetLoads;
    const bonus = completed ? SCORING.MISSION_COMPLETE : 0;

    set({
      bucketLoad: 0,
      missionProgress: nextProgress,
      totalMaterialTransported: state.totalMaterialTransported + 1,
      successfulUnloads: state.successfulUnloads + 1,
      score: state.score + SCORING.UNLOAD_SUCCESS + bonus,
      gameState: completed ? GAME_STATES.MISSION_COMPLETED : state.gameState,
      lastFeedback: {
        id: Date.now(),
        text: completed
          ? `+${SCORING.UNLOAD_SUCCESS + bonus} PTS — MISSION COMPLETE!`
          : `+${SCORING.UNLOAD_SUCCESS} PTS — SOIL UNLOADED!`,
        type: completed ? 'complete' : 'unload',
      },
    });
    return true;
  },

  tickTimer: (delta) =>
    set((state) =>
      state.gameState === GAME_STATES.PLAYING
        ? { elapsedTime: state.elapsedTime + delta }
        : state
    ),

  goToResults: () => set({ gameState: GAME_STATES.RESULTS }),
}));
