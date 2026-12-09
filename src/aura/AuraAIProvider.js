import { AURA_INTENTS, recognizeIntent } from './AuraIntentEngine';

/* global __AURA_GROQ_MODEL__ */
const GROQ_MODEL =
  typeof __AURA_GROQ_MODEL__ !== 'undefined' ? __AURA_GROQ_MODEL__ : 'openai/gpt-oss-20b';

const VALID_INTENTS = new Set(Object.values(AURA_INTENTS));

const WHISPER_NOISE_PHRASES = new Set([
  'thank you',
  'thank you.',
  'thanks for watching',
  'thanks for watching.',
  'you',
  'bye',
  'bye.',
  'lalala',
  'la la la',
]);

function buildPrePrompt(gameContext) {
  return `You are AURA, the smart, energetic bilingual (English + Hinglish/Hindi) AI copilot inside the JCB Digger 3D construction game.
Live machine telemetry:
- gameState: ${gameContext.gameState}
- bucketFill: ${gameContext.bucketFill}%
- dumperFill: ${gameContext.dumperFill}% / ${gameContext.targetSoilUnits}%
- score: ${gameContext.score}
- inDigZone: ${gameContext.inDigZone}, inUnloadZone: ${gameContext.inUnloadZone}

Map the operator's voice command (English, Romanized Hindi/Hinglish, or Devanagari Hindi) to EXACTLY ONE intent from this list:
- START_DIGGING: dig, scoop soil, mitti khodo, khudai karo, khod do
- UNLOAD_SOIL: unload, dump soil, empty bucket, mitti daal do, khali karo, gira do
- FILL_TRUCK: fill truck, load dumper, ek load daalo, truck bharo, mitti bhar ke daal do
- AUTO_PILOT: autopilot, automate, do everything yourself, khud karo, poora bhar do, automatic chalao
- SOUND_HORN: horn, honk, beep, horn bajao, bhopu bajao
- RAISE_BOOM: raise arm, boom up, upar karo, upar uthao
- LOWER_BOOM: lower arm, boom down, neeche karo, niche lao
- EXTEND_DIPPER: extend arm, reach forward, aage karo, lamba karo
- RETRACT_DIPPER: retract arm, pull back, peeche karo, andar lao
- SWING_LEFT: swing left, go left, baaye ghumo, pit ki taraf
- SWING_RIGHT: swing right, go right, daaye ghumo, truck ki taraf
- OPEN_BUCKET: open bucket, release, kholo, chhodo
- CLOSE_BUCKET: close bucket, grab, band karo, pakdo
- STOP_OPERATION: stop auto, halt, ruko, ruk jao, bas karo
- PAUSE_GAME: pause game, roko
- RESUME_GAME: resume game, chalu karo
- RESTART_MISSION: restart mission, dobara shuru karo
- START_MISSION: start game, mission shuru karo
- NEXT_MISSION: next mission, agla level
- STATUS_REPORT: status, progress, score, kitna hua
- GREET_AURA: hey aura, hello, namaste, sun rahi ho
- UNKNOWN: unrelated noise or unclear speech

Respond ONLY with strict JSON:
{"intent":"<INTENT_NAME>","reply":"<short punchy Hinglish/English reply under 15 words>"}`;
}

async function transcribeWithGroqWhisper(audioBlob) {
  const form = new FormData();
  const ext = audioBlob.type.includes('wav') ? 'wav' : 'webm';
  form.append('file', audioBlob, `command.${ext}`);
  form.append('model', 'whisper-large-v3-turbo');
  form.append('response_format', 'json');
  form.append(
    'prompt',
    'Aura khodo, mitti khod do, truck bharo, unload soil, auto mode, horn bajao, upar karo, neeche karo, baaye, daaye, ruko.'
  );

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch('/api/groq/audio/transcriptions', {
      method: 'POST',
      body: form,
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Groq Whisper HTTP ${res.status}`);
    const data = await res.json();
    const text = (data?.text || '').trim();
    if (WHISPER_NOISE_PHRASES.has(text.toLowerCase())) return '';
    return text;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Transcribes recorded audio via Sarvam AI STT (saaras:v3 codemix) with
 * automatic fast fallback to Groq Whisper (whisper-large-v3-turbo).
 */
export async function transcribeWithSarvam(audioBlob, languageCode = 'hi-IN') {
  const form = new FormData();
  const ext = audioBlob.type.includes('wav') ? 'wav' : 'webm';
  form.append('file', audioBlob, `command.${ext}`);
  form.append('model', 'saaras:v3');
  form.append('mode', 'codemix');
  if (languageCode) {
    form.append('language_code', languageCode);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch('/api/sarvam/speech-to-text', {
      method: 'POST',
      body: form,
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Sarvam STT HTTP ${res.status}`);
    }
    const data = await res.json();
    const text = (data?.transcript || '').trim();
    if (WHISPER_NOISE_PHRASES.has(text.toLowerCase())) return '';
    return text;
  } catch (err) {
    console.warn('[AURA:SarvamSTT] Falling back to Groq Whisper:', err?.message || err);
    return await transcribeWithGroqWhisper(audioBlob);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Understands natural English/Hindi/Hinglish text using Groq + pre-prompt,
 * with automatic instant fallback to local AuraIntentEngine if offline/error.
 */
export async function interpretWithGroq(transcript, gameContext) {
  const clean = (transcript || '').trim();
  if (!clean) {
    return { status: 'UNKNOWN', confidence: 0, message: 'Kuch sunai nahi diya operator!' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch('/api/groq/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: GROQ_MODEL,
        reasoning_effort: 'low',
        temperature: 0.1,
        max_tokens: 260,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: buildPrePrompt(gameContext) },
          { role: 'user', content: clean },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`Groq HTTP ${res.status}`);
    }
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('Empty Groq response');
    }

    const parsed = JSON.parse(content);
    const intent = String(parsed?.intent || '').trim().toUpperCase();
    const reply = typeof parsed?.reply === 'string' ? parsed.reply.trim() : '';

    if (VALID_INTENTS.has(intent) && intent !== 'UNKNOWN') {
      return {
        status: 'MATCH',
        intent,
        label: intent.replace(/_/g, ' '),
        confidence: 0.96,
        aiReply: reply,
        raw: clean,
        source: 'groq',
      };
    }

    const localCheck = recognizeIntent(clean);
    if (localCheck.status === 'MATCH') {
      return { ...localCheck, source: 'local' };
    }

    return {
      status: 'UNKNOWN',
      confidence: 0,
      message: reply || 'Samajh nahi aaya operator! Try "Khodo", "Truck bharo", or "Horn bajao".',
      raw: clean,
    };
  } catch (err) {
    console.warn('[AURA:Groq] Fallback to local intent engine:', err?.message || err);
    return recognizeIntent(clean);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Generates natural Indian voice audio via Sarvam AI TTS (bulbul:v3).
 * Returns a base64 WAV string or null on failure.
 */
export async function synthesizeWithSarvam(text, languageCode = 'hi-IN') {
  const clean = (text || '').trim();
  if (!clean) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch('/api/sarvam/text-to-speech', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        text: clean.slice(0, 450),
        target_language_code: languageCode,
        model: 'bulbul:v3',
        speaker: 'shubh',
        speech_sample_rate: 22050,
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.audios?.[0] || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
