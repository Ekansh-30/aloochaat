import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

const LOCAL_WASM = '/wasm';
const WASM_CDN =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm';

const LOCAL_MODEL_URL = '/models/hand_landmarker.task';
const REMOTE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

class HandLandmarkerManager {
  constructor() {
    this.landmarker = null;
    this.initPromise = null;
    this.activeDelegate = null;
    this.activeModelUrl = null;
  }

  async createWithOptions(vision, modelAssetPath, delegate) {
    console.info(`[JCB:MediaPipe] Creating HandLandmarker (delegate=${delegate}, model=${modelAssetPath})`);
    return HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath,
        delegate,
      },
      runningMode: 'VIDEO',
      numHands: 1,
      minHandDetectionConfidence: 0.25,
      minHandPresenceConfidence: 0.25,
      minTrackingConfidence: 0.25,
    });
  }

  async initialize() {
    if (this.landmarker) {
      return {
        landmarker: this.landmarker,
        delegate: this.activeDelegate,
        modelUrl: this.activeModelUrl,
      };
    }
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      let vision;
      try {
        console.info(`[JCB:MediaPipe] Loading WASM fileset from ${LOCAL_WASM}...`);
        vision = await FilesetResolver.forVisionTasks(LOCAL_WASM);
        console.info('[JCB:MediaPipe] Local WASM fileset resolved:', vision);
      } catch (localErr) {
        console.warn('[JCB:MediaPipe] Local /wasm failed, trying CDN:', localErr);
        try {
          vision = await FilesetResolver.forVisionTasks(WASM_CDN);
          console.info('[JCB:MediaPipe] CDN WASM fileset resolved:', vision);
        } catch (cdnErr) {
          const err = new Error(
            `WASM runtime failed to load (${cdnErr?.message || 'unknown error'})`
          );
          err.stage = 'WASM_LOAD';
          console.error('[JCB:MediaPipe] WASM_LOAD error:', err);
          throw err;
        }
      }

      const modelCandidates = [LOCAL_MODEL_URL, REMOTE_MODEL_URL];
      const delegateCandidates = ['CPU', 'GPU'];

      let lastError = null;
      for (const modelUrl of modelCandidates) {
        for (const delegate of delegateCandidates) {
          try {
            this.landmarker = await this.createWithOptions(vision, modelUrl, delegate);
            this.activeDelegate = delegate;
            this.activeModelUrl = modelUrl;
            console.info(`[JCB:MediaPipe] HandLandmarker READY (delegate=${delegate}, model=${modelUrl})`);
            return {
              landmarker: this.landmarker,
              delegate,
              modelUrl,
            };
          } catch (err) {
            lastError = err;
            console.warn(
              `[JCB:MediaPipe] Init failed for (${delegate}, ${modelUrl}):`,
              err?.message || err
            );
          }
        }
      }

      const finalErr = new Error(
        `Hand landmark model failed to load (${lastError?.message || 'unknown error'})`
      );
      finalErr.stage = 'MODEL_LOAD';
      console.error('[JCB:MediaPipe] MODEL_LOAD error:', finalErr);
      throw finalErr;
    })();

    try {
      return await this.initPromise;
    } catch (err) {
      this.initPromise = null;
      throw err;
    }
  }

  detectForVideo(videoElement, timestampMs) {
    if (!this.landmarker) return null;
    return this.landmarker.detectForVideo(videoElement, timestampMs);
  }

  dispose() {
    if (this.landmarker) {
      this.landmarker.close();
      this.landmarker = null;
    }
    this.initPromise = null;
    this.activeDelegate = null;
    this.activeModelUrl = null;
  }
}

export const handLandmarkerManager = new HandLandmarkerManager();
