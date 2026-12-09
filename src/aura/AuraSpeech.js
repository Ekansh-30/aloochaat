import { synthesizeWithSarvam } from './AuraAIProvider';
import { auraLiveChannel } from './auraStore';

/**
 * Dual-tier Voice Output for AURA:
 * 1) Sarvam AI TTS (bulbul:v3) for crisp, natural Indian English / Hindi / Hinglish voice
 * 2) Browser SpeechSynthesis fallback if Sarvam proxy is unavailable
 */
class AuraSpeechService {
  constructor() {
    this.muted = false;
    this.currentAudio = null;
    this.speakSeq = 0;
    this.englishVoice = null;
    this.hindiVoice = null;
    this.supported =
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined';

    if (this.supported) {
      this.pickVoices();
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', () => this.pickVoices());
      }
    }
  }

  pickVoices() {
    if (!this.supported) return;
    const voices = window.speechSynthesis.getVoices() || [];
    if (voices.length === 0) return;

    this.englishVoice =
      voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
      voices.find((v) => v.lang.startsWith('en') && v.localService) ||
      voices.find((v) => v.lang.startsWith('en')) ||
      voices[0] ||
      null;

    this.hindiVoice =
      voices.find((v) => v.lang.toLowerCase() === 'hi-in') ||
      voices.find((v) => v.lang.startsWith('hi')) ||
      this.englishVoice;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) {
      this.stop();
    }
  }

  isMuted() {
    return this.muted;
  }

  stop() {
    this.speakSeq += 1;
    auraLiveChannel.isSpeaking = false;
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.src = '';
      } catch {
        // Ignore audio cleanup errors
      }
      this.currentAudio = null;
    }
    if (this.supported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synthesis cancel errors
      }
    }
  }

  async speak(text, languageCode = 'hi-IN') {
    if (this.muted || !text) return false;
    this.stop();
    const seq = this.speakSeq;

    // 1. Try Sarvam Bulbul v3 TTS first
    try {
      auraLiveChannel.isSpeaking = true;
      const b64Audio = await synthesizeWithSarvam(text, languageCode);
      if (seq !== this.speakSeq || this.muted) {
        auraLiveChannel.isSpeaking = false;
        return false;
      }

      if (b64Audio) {
        const audio = new Audio(`data:audio/wav;base64,${b64Audio}`);
        audio.volume = 0.92;
        this.currentAudio = audio;
        audio.onended = () => {
          if (this.currentAudio === audio) this.currentAudio = null;
          setTimeout(() => {
            if (seq === this.speakSeq) auraLiveChannel.isSpeaking = false;
          }, 260);
        };
        audio.onerror = () => {
          if (this.currentAudio === audio) this.currentAudio = null;
          auraLiveChannel.isSpeaking = false;
        };
        await audio.play();
        return true;
      }
    } catch {
      // Fall through to browser SpeechSynthesis
    }

    // 2. Fallback to browser SpeechSynthesis
    if (!this.supported || seq !== this.speakSeq || this.muted) {
      auraLiveChannel.isSpeaking = false;
      return false;
    }

    try {
      const hasDevanagari = /[\u0900-\u097F]/.test(text);
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = hasDevanagari ? this.hindiVoice : this.englishVoice;
      utterance.lang = hasDevanagari ? 'hi-IN' : 'en-IN';
      utterance.rate = 1.06;
      utterance.pitch = 1.08;
      utterance.volume = 0.9;

      utterance.onstart = () => {
        auraLiveChannel.isSpeaking = true;
      };
      utterance.onend = () => {
        setTimeout(() => {
          if (seq === this.speakSeq) auraLiveChannel.isSpeaking = false;
        }, 220);
      };
      utterance.onerror = () => {
        auraLiveChannel.isSpeaking = false;
      };

      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      auraLiveChannel.isSpeaking = false;
      return false;
    }
  }
}

export const auraSpeech = new AuraSpeechService();
