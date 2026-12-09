import { interpretWithGroq, transcribeWithSarvam } from './AuraAIProvider';
import { processAuraIntent } from './AuraCommandProcessor';
import { AURA_STATES } from './AuraExpressions';
import { auraLiveChannel, useAuraStore } from './auraStore';
import { useGameStore } from '../store/gameStore';

const SPEECH_START_RMS = 0.032;
const SILENCE_HANGOVER_MS = 720;
const MAX_SEGMENT_MS = 5500;
const MIN_CLIP_MS = 320;

/**
 * Reliable Sarvam AI + Groq Voice Controller for AURA 2.0.
 * Captures clean microphone audio via MediaRecorder + Web Audio VAD (or instant Push-to-Talk),
 * transcribes Hindi/Hinglish/English with Sarvam saaras:v3, interprets via Groq pre-prompt,
 * and falls back cleanly to local rules if offline.
 */
class AuraVoiceController {
  constructor() {
    this.mediaStream = null;
    this.audioContext = null;
    this.analyser = null;
    this.timeData = null;
    this.freqData = null;
    this.rafId = null;
    this.lastWaveUpdate = 0;

    this.active = false;
    this.pushToTalkActive = false;
    this.isRecordingClip = false;
    this.mediaRecorder = null;
    this.recordedChunks = [];
    this.clipStartedAt = 0;
    this.lastVoiceAt = 0;
    this.peakRms = 0;
    this.isProcessingRequest = false;
  }

  getBestMimeType() {
    if (typeof MediaRecorder === 'undefined') return '';
    const candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/ogg;codecs=opus',
      'audio/mp4',
    ];
    for (const mime of candidates) {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    }
    return '';
  }

  setLanguage(lang) {
    const store = useAuraStore.getState();
    store.setSpeechLang(lang);
    store.setStatusMessage(
      lang === 'hi-IN'
        ? 'Language: हिंदी + Hinglish (Sarvam + Groq ready)'
        : 'Language: EN + Hinglish (Sarvam + Groq ready)'
    );
  }

  async ensureMicOpen() {
    if (this.mediaStream && this.active) return true;
    const store = useAuraStore.getState();

    if (!navigator?.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      store.setMicPermission('unsupported');
      store.setSpeechRecognitionMode('unsupported');
      store.setStatusMessage('Mic/Recorder unavailable — use text box or quick buttons.');
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      this.mediaStream = stream;
      this.active = true;
      store.setMicPermission('granted');
      store.setMicEnabled(true);
      store.setSpeechRecognitionMode('sarvam-groq');
      store.setAuraState(AURA_STATES.LISTENING);

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.audioContext = new AudioCtx();
        const source = this.audioContext.createMediaStreamSource(stream);
        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = 128;
        this.analyser.smoothingTimeConstant = 0.7;
        source.connect(this.analyser);
        this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
        this.timeData = new Uint8Array(this.analyser.fftSize);
        this.startAudioMonitorLoop();
      }

      store.setStatusMessage('Sarvam + Groq LIVE — Speak "Aura khodo" or hold TALK!');
      return true;
    } catch (err) {
      const denied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
      store.setMicPermission(denied ? 'denied' : 'unsupported');
      store.setMicEnabled(false);
      store.setAuraState(AURA_STATES.ERROR);
      store.setStatusMessage(
        denied
          ? 'Mic permission denied. Allow mic in browser settings.'
          : 'Could not access microphone.'
      );
      return false;
    }
  }

  async startListening() {
    return this.ensureMicOpen();
  }

  async startPushToTalk() {
    if (this.pushToTalkActive) return;
    this.pushToTalkActive = true;
    const ok = await this.ensureMicOpen();
    if (!ok) {
      this.pushToTalkActive = false;
      return;
    }
    if (!this.isRecordingClip && !this.isProcessingRequest) {
      this.beginClipRecording(true);
    }
  }

  stopPushToTalk() {
    if (!this.pushToTalkActive) return;
    this.pushToTalkActive = false;
    if (this.isRecordingClip) {
      this.finishClipRecording(true);
    }
  }

  beginClipRecording(manualPtt = false) {
    if (!this.mediaStream || this.isRecordingClip || this.isProcessingRequest) return;
    try {
      const mimeType = this.getBestMimeType();
      const recorder = mimeType
        ? new MediaRecorder(this.mediaStream, { mimeType })
        : new MediaRecorder(this.mediaStream);

      this.recordedChunks = [];
      this.clipStartedAt = performance.now();
      this.lastVoiceAt = this.clipStartedAt;
      this.peakRms = manualPtt ? 0.1 : 0;
      this.isRecordingClip = true;
      this.mediaRecorder = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          this.recordedChunks.push(e.data);
        }
      };

      recorder.onstop = () => {
        const chunks = this.recordedChunks;
        this.recordedChunks = [];
        this.isRecordingClip = false;
        this.mediaRecorder = null;

        const duration = performance.now() - this.clipStartedAt;
        if (!this.active || chunks.length === 0 || duration < MIN_CLIP_MS || this.peakRms < 0.025) {
          if (this.active && !auraLiveChannel.autoTask) {
            useAuraStore.getState().setAuraState(AURA_STATES.LISTENING);
            useAuraStore.getState().setStatusMessage('Sarvam + Groq LIVE — Speak anytime!');
          }
          return;
        }

        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        this.processAudioClip(blob);
      };

      recorder.start(120);
      useAuraStore.getState().setAuraState(AURA_STATES.LISTENING);
      useAuraStore.getState().setStatusMessage(
        manualPtt ? 'Listening (Hold)... release when done' : 'Hearing speech...'
      );
    } catch (err) {
      this.isRecordingClip = false;
      console.warn('[AURA:Voice] MediaRecorder start failed:', err?.message || err);
    }
  }

  finishClipRecording(force = false) {
    if (!this.isRecordingClip || !this.mediaRecorder) return;
    if (force) {
      this.peakRms = Math.max(this.peakRms, 0.08);
    }
    try {
      if (this.mediaRecorder.state !== 'inactive') {
        this.mediaRecorder.stop();
      }
    } catch {
      this.isRecordingClip = false;
    }
  }

  async processAudioClip(blob) {
    if (this.isProcessingRequest) return;
    this.isProcessingRequest = true;

    const store = useAuraStore.getState();
    store.setAuraState(AURA_STATES.THINKING);
    store.setStatusMessage('Sarvam AI transcribing...');

    try {
      const lang = store.speechLang || 'hi-IN';
      const transcript = await transcribeWithSarvam(blob, lang);
      if (!transcript) {
        store.setStatusMessage('Kuch sunai nahi diya — speak slightly louder!');
        if (this.active) store.setAuraState(AURA_STATES.LISTENING);
        return;
      }
      await this.handleCommandText(transcript);
    } catch (err) {
      console.warn('[AURA:SarvamSTT] Error:', err?.message || err);
      store.setStatusMessage('Sarvam STT timeout — try speaking again or type.');
      if (this.active) store.setAuraState(AURA_STATES.LISTENING);
    } finally {
      this.isProcessingRequest = false;
    }
  }

  startAudioMonitorLoop() {
    const tick = (now) => {
      if (!this.active || !this.analyser || !this.freqData || !this.timeData) return;

      this.analyser.getByteFrequencyData(this.freqData);
      this.analyser.getByteTimeDomainData(this.timeData);

      // Compute RMS voice energy
      let sqSum = 0;
      for (let i = 0; i < this.timeData.length; i++) {
        const centered = (this.timeData[i] - 128) / 128;
        sqSum += centered * centered;
      }
      const rms = Math.sqrt(sqSum / this.timeData.length);

      // Update HUD waveform at ~15fps
      if (now - this.lastWaveUpdate > 66) {
        this.lastWaveUpdate = now;
        const bins = [];
        let sum = 0;
        for (let i = 0; i < 12; i++) {
          const v = (this.freqData[i] || 0) / 255;
          const clamped = Math.max(0.1, Math.min(1, v * 1.6));
          bins.push(clamped);
          sum += clamped;
        }
        auraLiveChannel.micLevel = sum / 12;
        useAuraStore.getState().setWaveformBins(bins);
      }

      // Auto-VAD utterance segmentation (skipped while Aura is speaking or PTT is held)
      if (!this.pushToTalkActive && !this.isProcessingRequest && !auraLiveChannel.isSpeaking) {
        if (!this.isRecordingClip) {
          if (rms >= SPEECH_START_RMS) {
            this.beginClipRecording(false);
            this.peakRms = rms;
          }
        } else {
          this.peakRms = Math.max(this.peakRms, rms);
          if (rms >= SPEECH_START_RMS * 0.78) {
            this.lastVoiceAt = now;
          }
          const clipElapsed = now - this.clipStartedAt;
          const silenceElapsed = now - this.lastVoiceAt;
          if (silenceElapsed >= SILENCE_HANGOVER_MS || clipElapsed >= MAX_SEGMENT_MS) {
            this.finishClipRecording(false);
          }
        }
      }

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  stopListening() {
    this.active = false;
    this.pushToTalkActive = false;

    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    if (this.isRecordingClip && this.mediaRecorder) {
      try {
        this.mediaRecorder.onstop = null;
        if (this.mediaRecorder.state !== 'inactive') this.mediaRecorder.stop();
      } catch {
        // Ignore recorder stop errors
      }
    }
    this.isRecordingClip = false;
    this.mediaRecorder = null;
    this.recordedChunks = [];

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }

    if (this.audioContext) {
      try {
        this.audioContext.close();
      } catch {
        // Ignore close errors
      }
      this.audioContext = null;
    }

    this.analyser = null;
    this.freqData = null;
    this.timeData = null;
    auraLiveChannel.micLevel = 0;

    const store = useAuraStore.getState();
    store.setMicEnabled(false);
    store.setWaveformBins(new Array(12).fill(0.1));
    if (!auraLiveChannel.autoTask) {
      store.setAuraState(AURA_STATES.IDLE);
    }
    store.setStatusMessage('Mic off — click MIC or hold TALK (V) to command AURA.');
  }

  async handleCommandText(rawText) {
    const trimmed = (rawText || '').trim();
    if (!trimmed) return;

    const store = useAuraStore.getState();
    store.setLastTranscript(trimmed);
    store.setAuraState(AURA_STATES.THINKING);
    store.setStatusMessage('Groq AI understanding...');

    const gs = useGameStore.getState();
    const recognitionResult = await interpretWithGroq(trimmed, {
      gameState: gs.gameState,
      bucketFill: gs.bucketFill,
      dumperFill: gs.dumperFill,
      targetSoilUnits: gs.mission?.targetSoilUnits || 400,
      score: gs.score,
      inDigZone: gs.inDigZone,
      inUnloadZone: gs.inUnloadZone,
    });

    processAuraIntent(recognitionResult, {
      onStopListening: () => this.stopListening(),
    });
  }
}

export const auraVoiceController = new AuraVoiceController();
