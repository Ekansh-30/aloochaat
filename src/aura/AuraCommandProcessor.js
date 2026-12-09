import { GAME_STATES, MISSIONS } from '../game/gameplay/GameConstants';
import { useGameStore } from '../store/gameStore';
import { AURA_STATES } from './AuraExpressions';
import { AURA_INTENTS } from './AuraIntentEngine';
import { auraSpeech } from './AuraSpeech';
import { auraLiveChannel, useAuraStore } from './auraStore';

function setTimedMotion(motion, durationMs = 700) {
  auraLiveChannel.autoTask = null;
  auraLiveChannel.activeMotion = {
    ...motion,
    expiresAt: performance.now() + durationMs,
  };
}

export function clearAuraAutomation() {
  auraLiveChannel.activeMotion = null;
  auraLiveChannel.autoTask = null;
}

function startClosedLoopTask(type, label, initialZone) {
  auraLiveChannel.activeMotion = null;
  auraLiveChannel.targetZone = initialZone;
  auraLiveChannel.autoTask = {
    type, // 'DIG_ONE' | 'UNLOAD_ONE' | 'FILL_ONE' | 'AUTO_PILOT'
    phase: 'INIT',
    startedAt: performance.now(),
    onComplete: (message) => {
      const auraStore = useAuraStore.getState();
      auraStore.setAuraState(AURA_STATES.SUCCESS);
      auraStore.setCurrentOperation(null);
      auraStore.setLastResponse(message);
      auraStore.setStatusMessage('Automation complete! Ready for next command.');
      auraLiveChannel.targetZone = 'IDLE';
      auraSpeech.speak(message);
      setTimeout(() => {
        if (useAuraStore.getState().auraState === AURA_STATES.SUCCESS) {
          useAuraStore.getState().setAuraState(AURA_STATES.IDLE);
        }
      }, 2400);
    },
  };
  useAuraStore.getState().setCurrentOperation(label);
}

/**
 * Executes validated multilingual intents against gameStore and ExcavatorController.
 */
export function processAuraIntent(recognitionResult, { onStopListening } = {}) {
  const auraStore = useAuraStore.getState();
  const gameStore = useGameStore.getState();
  const aiReply = recognitionResult?.aiReply;

  const respond = (text, nextState = AURA_STATES.SUCCESS, operation = null, zone = null) => {
    const finalReply =
      nextState !== AURA_STATES.ERROR && aiReply ? aiReply : text;
    auraStore.setLastResponse(finalReply);
    auraStore.setAuraState(nextState);
    if (operation !== undefined) {
      auraStore.setCurrentOperation(operation);
    }
    if (zone) {
      auraLiveChannel.targetZone = zone;
    }
    auraSpeech.speak(finalReply, auraStore.speechLang || 'hi-IN');

    if (nextState === AURA_STATES.SUCCESS || nextState === AURA_STATES.ERROR) {
      setTimeout(() => {
        const current = useAuraStore.getState().auraState;
        if (current === nextState && !auraLiveChannel.autoTask) {
          useAuraStore.getState().setAuraState(AURA_STATES.IDLE);
          useAuraStore.getState().setCurrentOperation(null);
          if (useGameStore.getState().gameState !== GAME_STATES.MISSION_COMPLETED) {
            auraLiveChannel.targetZone = 'IDLE';
          }
        }
      }, 2600);
    }

    return { ok: nextState !== AURA_STATES.ERROR, text };
  };

  if (!recognitionResult || recognitionResult.status === 'UNKNOWN') {
    auraStore.setStatusMessage('Command not recognized — try again.');
    return respond(
      recognitionResult?.message || 'Samajh nahi aaya operator! Try "Khodo", "Truck bharo", or "Horn bajao".',
      AURA_STATES.ERROR,
      null
    );
  }

  const { intent, label } = recognitionResult;
  auraStore.setLastIntent(label);
  auraStore.setStatusMessage(`Executing: ${label}`);

  // If tracking was lost and user speaks an automation command, resume smoothly!
  if (
    gameStore.gameState === GAME_STATES.TRACKING_LOST &&
    intent !== AURA_INTENTS.PAUSE_GAME &&
    intent !== AURA_INTENTS.STOP_LISTENING
  ) {
    gameStore.resumeGame();
  }

  const currentGameState = useGameStore.getState().gameState;
  const isPlaying = currentGameState === GAME_STATES.PLAYING;
  const requirePlaying = () => {
    if (!isPlaying) {
      return respond(
        'Mission active nahi hai! Say "Start mission" or "Resume" first.',
        AURA_STATES.ERROR,
        null
      );
    }
    return null;
  };

  switch (intent) {
    // --- Horn ---
    case AURA_INTENTS.SOUND_HORN:
      gameStore.triggerHorn();
      return respond('Peep peep! JCB horn blasted!', AURA_STATES.SUCCESS, 'Horn', 'EXCAVATOR');

    // --- AURA Interaction ---
    case AURA_INTENTS.GREET_AURA:
      return respond(
        'Haan operator! Boliye — "Khodo", "Truck bharo", "Auto mode", ya "Horn bajao"!',
        AURA_STATES.SUCCESS,
        null,
        'EXCAVATOR'
      );

    case AURA_INTENTS.CHECK_PRESENCE:
      return respond('Haan, main yahin hoon operator! Ready to automate!', AURA_STATES.SUCCESS, null, 'EXCAVATOR');

    case AURA_INTENTS.HELP_COMMANDS:
      auraStore.setShowCommandGuide(true);
      return respond(
        'Say Khodo, Truck bharo, Auto mode, Upar, Neeche, Baaye, Daaye, Horn bajao, or Ruko!',
        AURA_STATES.SUCCESS,
        null
      );

    case AURA_INTENTS.STATUS_REPORT: {
      const target = Math.max(1, gameStore.mission?.targetSoilUnits || 400);
      const pct = Math.min(100, Math.round((gameStore.dumperFill / target) * 100));
      return respond(
        `Dumper ${pct}% full hai, bucket ${gameStore.bucketFill}% bhara hai, aur score ${gameStore.score} points!`,
        AURA_STATES.SUCCESS,
        null
      );
    }

    case AURA_INTENTS.SOIL_COUNT: {
      const target = Math.max(1, gameStore.mission?.targetSoilUnits || 400);
      const pct = Math.min(100, Math.round((gameStore.dumperFill / target) * 100));
      return respond(
        `Dumper ${pct}% bhar chuka hai (${gameStore.dumperFill} of ${target}%). Bucket is at ${gameStore.bucketFill}%.`,
        AURA_STATES.SUCCESS,
        null
      );
    }

    case AURA_INTENTS.STOP_LISTENING:
      if (typeof onStopListening === 'function') {
        onStopListening();
      }
      return respond('Mic band kar diya. Click Mic anytime to call me!', AURA_STATES.IDLE, null);

    // --- Mission Management ---
    case AURA_INTENTS.START_GAME:
    case AURA_INTENTS.START_MISSION:
      if (isPlaying) {
        return respond('Mission pehle se chal raha hai! Say "Auto mode" or "Restart".', AURA_STATES.SUCCESS, null);
      }
      gameStore.startMission();
      return respond('Mission shuru! Ready to dig!', AURA_STATES.SUCCESS, 'Start Mission', 'DIG_ZONE');

    case AURA_INTENTS.NEXT_MISSION: {
      clearAuraAutomation();
      const currentIdx = MISSIONS.findIndex((m) => m.id === gameStore.mission?.id);
      const nextIdx = currentIdx >= 0 ? (currentIdx + 1) % MISSIONS.length : 0;
      const nextMission = MISSIONS[nextIdx];
      gameStore.startMission(nextMission.id);
      return respond(
        `Next mission loaded: ${nextMission.title}!`,
        AURA_STATES.SUCCESS,
        'Next Mission',
        'EXCAVATOR'
      );
    }

    case AURA_INTENTS.PAUSE_GAME:
      if (!isPlaying) {
        return respond('Game pehle se paused hai.', AURA_STATES.ERROR, null);
      }
      clearAuraAutomation();
      gameStore.pauseGame();
      return respond('Game paused! Hydraulics locked.', AURA_STATES.SUCCESS, null);

    case AURA_INTENTS.RESUME_GAME:
      if (
        currentGameState !== GAME_STATES.PAUSED &&
        currentGameState !== GAME_STATES.TRACKING_LOST
      ) {
        return respond('Game pehle se chal raha hai!', AURA_STATES.SUCCESS, null);
      }
      gameStore.resumeGame();
      return respond('Chalu kar diya! Back in action!', AURA_STATES.SUCCESS, null);

    case AURA_INTENTS.RESTART_MISSION:
      clearAuraAutomation();
      gameStore.startMission();
      return respond('Mission restart kar diya! Back to the soil pit!', AURA_STATES.SUCCESS, 'Restart', 'DIG_ZONE');

    case AURA_INTENTS.STOP_OPERATION:
      clearAuraAutomation();
      return respond('Ruk gaya operator! Manual controls active.', AURA_STATES.SUCCESS, null, 'IDLE');

    // --- Direct Directional Commands ---
    case AURA_INTENTS.RAISE_BOOM: {
      const blocked = requirePlaying();
      if (blocked) return blocked;
      setTimedMotion({ turretInput: 0, boomInput: 0.95, dipperInput: 0 }, 700);
      return respond('Boom upar utha rahi hoon!', AURA_STATES.EXECUTING, 'Raise Boom', 'EXCAVATOR');
    }

    case AURA_INTENTS.LOWER_BOOM: {
      const blocked = requirePlaying();
      if (blocked) return blocked;
      setTimedMotion({ turretInput: 0, boomInput: -0.95, dipperInput: 0 }, 700);
      return respond('Boom neeche la rahi hoon!', AURA_STATES.EXECUTING, 'Lower Boom', 'EXCAVATOR');
    }

    case AURA_INTENTS.EXTEND_DIPPER: {
      const blocked = requirePlaying();
      if (blocked) return blocked;
      setTimedMotion({ turretInput: 0, boomInput: 0, dipperInput: 0.95 }, 700);
      return respond('Arm aage badha rahi hoon!', AURA_STATES.EXECUTING, 'Extend Arm', 'EXCAVATOR');
    }

    case AURA_INTENTS.RETRACT_DIPPER: {
      const blocked = requirePlaying();
      if (blocked) return blocked;
      setTimedMotion({ turretInput: 0, boomInput: 0, dipperInput: -0.95 }, 700);
      return respond('Arm peeche la rahi hoon!', AURA_STATES.EXECUTING, 'Retract Arm', 'EXCAVATOR');
    }

    case AURA_INTENTS.SWING_LEFT: {
      const blocked = requirePlaying();
      if (blocked) return blocked;
      setTimedMotion({ turretInput: -1.0, boomInput: 0, dipperInput: 0 }, 750);
      return respond('Baaye ghoom rahi hoon — soil pit ki taraf!', AURA_STATES.EXECUTING, 'Swing Left', 'DIG_ZONE');
    }

    case AURA_INTENTS.SWING_RIGHT: {
      const blocked = requirePlaying();
      if (blocked) return blocked;
      setTimedMotion({ turretInput: 1.0, boomInput: 0, dipperInput: 0 }, 750);
      return respond('Daaye ghoom rahi hoon — dumper ki taraf!', AURA_STATES.EXECUTING, 'Swing Right', 'DUMP_TRUCK');
    }

    case AURA_INTENTS.OPEN_BUCKET: {
      const blocked = requirePlaying();
      if (blocked) return blocked;
      setTimedMotion({ turretInput: 0, boomInput: 0, dipperInput: 0, bucketClosed: false }, 600);
      return respond('Bucket khol diya!', AURA_STATES.EXECUTING, 'Open Bucket', 'EXCAVATOR');
    }

    case AURA_INTENTS.CLOSE_BUCKET: {
      const blocked = requirePlaying();
      if (blocked) return blocked;
      setTimedMotion({ turretInput: 0, boomInput: 0, dipperInput: 0, bucketClosed: true }, 650);
      return respond('Bucket band kar diya!', AURA_STATES.EXECUTING, 'Close Bucket', 'DIG_ZONE');
    }

    // --- Real Closed-Loop Autonomous Operations ---
    case AURA_INTENTS.START_DIGGING:
    case AURA_INTENTS.COLLECT_SOIL: {
      const blocked = requirePlaying();
      if (blocked) return blocked;
      if (gameStore.bucketFill >= 100) {
        return respond(
          'Bucket 100% full hai! Say "Truck bharo" or "Unload" to dump soil!',
          AURA_STATES.SUCCESS,
          null,
          'DUMP_TRUCK'
        );
      }
      startClosedLoopTask('DIG_ONE', 'Auto Digging', 'DIG_ZONE');
      return respond(
        'Theek hai! Mitti khodna shuru kar rahi hoon!',
        AURA_STATES.EXECUTING,
        'Auto Digging',
        'DIG_ZONE'
      );
    }

    case AURA_INTENTS.UNLOAD_SOIL: {
      const blocked = requirePlaying();
      if (blocked) return blocked;
      if (gameStore.bucketFill <= 0) {
        startClosedLoopTask('FILL_ONE', 'Auto Dig & Dump', 'DIG_ZONE');
        return respond(
          'Bucket khali tha — khod kar dumper mein daal rahi hoon!',
          AURA_STATES.EXECUTING,
          'Auto Dig & Dump',
          'DIG_ZONE'
        );
      }
      startClosedLoopTask('UNLOAD_ONE', 'Auto Unloading', 'DUMP_TRUCK');
      return respond(
        'Dumper ke upar jaakar mitti daal rahi hoon!',
        AURA_STATES.EXECUTING,
        'Auto Unloading',
        'DUMP_TRUCK'
      );
    }

    case AURA_INTENTS.FILL_TRUCK: {
      const blocked = requirePlaying();
      if (blocked) return blocked;
      const startZone = gameStore.bucketFill >= 100 ? 'DUMP_TRUCK' : 'DIG_ZONE';
      startClosedLoopTask('FILL_ONE', 'Auto Loading Truck', startZone);
      return respond(
        'Chalo! Mitti khod kar dumper mein load kar rahi hoon!',
        AURA_STATES.EXECUTING,
        'Auto Loading Truck',
        startZone
      );
    }

    case AURA_INTENTS.AUTO_PILOT: {
      const blocked = requirePlaying();
      if (blocked) return blocked;
      const startZone = gameStore.bucketFill >= 100 ? 'DUMP_TRUCK' : 'DIG_ZONE';
      startClosedLoopTask('AUTO_PILOT', 'Auto Pilot ON', startZone);
      return respond(
        'Auto Pilot on! Poora dumper apne aap bhar rahi hoon — say "Ruko" anytime to stop!',
        AURA_STATES.EXECUTING,
        'Auto Pilot ON',
        startZone
      );
    }

    default:
      return respond(
        'Samajh nahi aaya operator! Try "Khodo", "Truck bharo", or "Horn bajao".',
        AURA_STATES.ERROR,
        null
      );
  }
}
