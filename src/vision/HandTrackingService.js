import { isAuraPiloting } from '../aura/auraStore';
import { GAME_STATES } from '../game/gameplay/GameConstants';
import { liveControlBuffer, useControlStore } from '../store/controlStore';
import { useGameStore } from '../store/gameStore';
import { handLandmarkerManager } from './HandLandmarker';
import { LandmarkProcessor } from './LandmarkProcessor';

function classifyCameraError(err) {
  if (!err) return 'Unable to access webcam.';
  if (err.stage === 'INSECURE_CONTEXT') return err.message;
  if (err.stage === 'NO_MEDIA_DEVICES') return err.message;
  if (err.stage === 'VIDEO_PLAYBACK') return err.message;

  switch (err.name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return 'Camera permission was denied. Allow webcam access in your browser site settings and click Retry.';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'No webcam was found. Connect a camera device and click Retry.';
    case 'NotReadableError':
    case 'TrackStartError':
      return 'Camera is already in use by another application or browser tab. Close the other app/tab and click Retry.';
    case 'OverconstrainedError':
      return 'Camera does not support the requested resolution. Click Retry to use default settings.';
    case 'SecurityError':
      return 'Camera access is blocked by browser security policy (requires HTTPS or localhost).';
    case 'AbortError':
      return 'Camera initialization was interrupted. Click Retry.';
    default:
      return err.message || 'Unable to start webcam.';
  }
}

function waitForVideoReady(video, timeoutMs = 6000) {
  return new Promise((resolve, reject) => {
    if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
      resolve();
      return;
    }

    let settled = false;
    const cleanup = () => {
      video.removeEventListener('loadedmetadata', onReady);
      video.removeEventListener('loadeddata', onReady);
      video.removeEventListener('canplay', onReady);
      clearTimeout(timer);
    };

    const onReady = () => {
      if (settled) return;
      if (video.readyState >= 1 && video.videoWidth > 0 && video.videoHeight > 0) {
        settled = true;
        cleanup();
        resolve();
      }
    };

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        resolve();
      } else {
        const err = new Error('Video metadata timed out (videoWidth/videoHeight remained 0).');
        err.stage = 'VIDEO_PLAYBACK';
        reject(err);
      }
    }, timeoutMs);

    video.addEventListener('loadedmetadata', onReady);
    video.addEventListener('loadeddata', onReady);
    video.addEventListener('canplay', onReady);
  });
}

class HandTrackingService {
  constructor() {
    this.videoElement = null;
    this.canvasElement = null;
    this.stream = null;
    this.rafId = null;
    this.lastTimestampMs = 0;
    this.lastDetectAtMs = 0;
    this.adaptiveIntervalMs = 32;
    this.lastUiSync = 0;
    this.lastLogTime = 0;
    this.lastSkipLogTime = 0;
    this.fpsWindowStart = 0;
    this.fpsFrameCount = 0;
    this.currentFps = 0;
    this.processor = new LandmarkProcessor();
    this.isRunning = false;
    this.isStarting = false;
    this.isDetecting = false;
    this.prevTracked = false;
    this.prevPinching = false;
    this.lostSinceMs = 0;
    this.steadyFrames = 0;
    this.prevRawAnchor = null;

    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => this.stopCamera());
    }
  }

  attachElements(videoElement, canvasElement = null) {
    if (!videoElement) return;
    this.videoElement = videoElement;
    this.canvasElement = canvasElement;
    this.videoElement.muted = true;
    this.videoElement.playsInline = true;
    this.videoElement.autoplay = true;

    if (this.stream) {
      if (this.videoElement.srcObject !== this.stream) {
        this.videoElement.srcObject = this.stream;
      }
      this.videoElement.play().catch((e) => {
        console.warn('[JCB:Cam] attachElements video.play() warning:', e?.message || e);
      });
    }
  }

  detachElements(videoElement) {
    if (videoElement && this.videoElement === videoElement) {
      this.videoElement = null;
      this.canvasElement = null;
    }
  }

  async queryPermissionState() {
    try {
      if (navigator.permissions && navigator.permissions.query) {
        const status = await navigator.permissions.query({ name: 'camera' });
        return status.state;
      }
    } catch {
      // Safari/Firefox may not support camera permission query
    }
    return 'unknown';
  }

  async acquireStream() {
    const primaryConstraints = {
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        frameRate: { ideal: 30, max: 60 },
        facingMode: 'user',
      },
      audio: false,
    };

    try {
      console.info('[JCB:Cam] Calling getUserMedia with constraints:', primaryConstraints);
      return await navigator.mediaDevices.getUserMedia(primaryConstraints);
    } catch (err) {
      if (err?.name === 'OverconstrainedError') {
        console.warn('[JCB:Cam] OverconstrainedError, retrying with { video: true }');
        return await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      throw err;
    }
  }

  async startCamera() {
    const controlStore = useControlStore.getState();

    if (this.isStarting) {
      console.info('[JCB:Cam] startCamera ignored: already starting');
      return false;
    }
    if (this.stream && this.isRunning) {
      console.info('[JCB:Cam] startCamera: already active and running');
      return true;
    }

    this.isStarting = true;
    console.info('[JCB:Cam] startCamera initiated...');
    controlStore.setCameraStatus({ cameraLoading: true, cameraError: null });
    controlStore.setModelStatus({ modelError: null });

    const permBefore = await this.queryPermissionState();
    controlStore.updateDiagnostics({
      cameraSupport:
        navigator.mediaDevices && navigator.mediaDevices.getUserMedia
          ? 'Available'
          : 'Unavailable',
      permission: permBefore,
      lastError: null,
    });

    try {
      const isLocalhost =
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

      if (typeof window !== 'undefined' && !window.isSecureContext && !isLocalhost) {
        const err = new Error('Webcam requires a secure HTTPS context (or localhost).');
        err.stage = 'INSECURE_CONTEXT';
        throw err;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        const err = new Error(
          'Webcam API (navigator.mediaDevices.getUserMedia) is unavailable in this browser.'
        );
        err.stage = 'NO_MEDIA_DEVICES';
        throw err;
      }

      const stream = await this.acquireStream();
      this.stream = stream;
      const track = stream.getVideoTracks()[0];
      if (track) {
        track.onended = () => {
          console.warn('[JCB:Cam] Video track ended externally');
          if (this.stream === stream) {
            this.stopCamera();
          }
        };
      }

      controlStore.updateDiagnostics({
        permission: 'granted',
        streamActive: true,
      });

      if (this.videoElement) {
        this.videoElement.muted = true;
        this.videoElement.playsInline = true;
        this.videoElement.autoplay = true;
        this.videoElement.srcObject = stream;
        try {
          await this.videoElement.play();
        } catch (playErr) {
          const err = new Error(`Video playback failed: ${playErr?.message || 'autoplay blocked'}`);
          err.stage = 'VIDEO_PLAYBACK';
          throw err;
        }

        await waitForVideoReady(this.videoElement);

        const res = `${this.videoElement.videoWidth}x${this.videoElement.videoHeight}`;
        console.info('[JCB:Cam] Video ready:', {
          resolution: res,
          readyState: this.videoElement.readyState,
        });

        if (this.canvasElement) {
          this.canvasElement.width = this.videoElement.videoWidth;
          this.canvasElement.height = this.videoElement.videoHeight;
        }
        controlStore.updateDiagnostics({
          videoReady: true,
          videoResolution: res,
        });
      }

      controlStore.setCameraStatus({
        cameraActive: true,
        cameraLoading: false,
        cameraError: null,
      });

      // Initialize MediaPipe Hand Landmarker locally in the browser
      controlStore.updateDiagnostics({ mediaPipeStatus: 'Loading' });
      try {
        const { delegate, modelUrl } = await handLandmarkerManager.initialize();
        console.info('[JCB:MediaPipe] Ready:', { delegate, modelUrl });
        controlStore.setModelStatus({ modelLoaded: true, modelError: null });
        controlStore.updateDiagnostics({
          mediaPipeStatus: 'Initialized',
          mediaPipeDelegate: delegate,
        });
      } catch (modelErr) {
        console.error('[JCB:MediaPipe] Init failed:', modelErr);
        const msg = modelErr?.message || 'MediaPipe initialization failed.';
        controlStore.setModelStatus({
          modelLoaded: false,
          modelError: msg,
        });
        controlStore.updateDiagnostics({
          mediaPipeStatus: 'Failed',
          lastError: msg,
        });
        this.stopCamera();
        return false;
      }

      this.startLoop();
      return true;
    } catch (err) {
      this.stopCamera();
      const message = classifyCameraError(err);
      console.error('[JCB:Cam] startCamera failed:', err?.name, message);
      const permAfter =
        err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError'
          ? 'denied'
          : await this.queryPermissionState();

      controlStore.setCameraStatus({
        cameraActive: false,
        cameraLoading: false,
        cameraError: message,
      });
      controlStore.updateDiagnostics({
        permission: permAfter,
        streamActive: false,
        videoReady: false,
        lastError: message,
      });
      return false;
    } finally {
      this.isStarting = false;
    }
  }

  startLoop() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTimestampMs = 0;
    this.lastDetectAtMs = 0;
    this.adaptiveIntervalMs = 32;
    this.lastLogTime = 0;
    this.lastSkipLogTime = 0;
    this.fpsWindowStart = performance.now();
    this.fpsFrameCount = 0;
    this.currentFps = 0;
    this.prevTracked = false;
    this.prevPinching = false;
    this.lostSinceMs = 0;
    this.steadyFrames = 0;
    this.prevRawAnchor = null;

    console.info('[JCB:Loop] Starting real-time MediaPipe detection loop');

    const tick = () => {
      if (!this.isRunning) return;
      this.rafId = requestAnimationFrame(tick);

      if (this.isDetecting) return;

      const perfNow = Math.floor(performance.now());
      const video = this.videoElement;
      if (
        !video ||
        video.readyState < 2 ||
        video.paused ||
        video.videoWidth === 0 ||
        video.videoHeight === 0
      ) {
        if (video && video.srcObject === this.stream && video.paused) {
          video.play().catch(() => {});
        }
        if (perfNow - this.lastSkipLogTime > 3000) {
          this.lastSkipLogTime = perfNow;
          console.info('[JCB:Loop] Waiting for video element readiness...');
        }
        return;
      }

      // Adaptive throttling: keeps detection up to ~30fps, reduces frequency if inference is heavy
      if (perfNow - this.lastDetectAtMs < this.adaptiveIntervalMs) {
        return;
      }
      this.lastDetectAtMs = perfNow;

      // Sync canvas dimensions to actual video resolution
      if (
        this.canvasElement &&
        (this.canvasElement.width !== video.videoWidth ||
          this.canvasElement.height !== video.videoHeight)
      ) {
        this.canvasElement.width = video.videoWidth;
        this.canvasElement.height = video.videoHeight;
      }

      // Strictly monotonically increasing integer timestamp required by MediaPipe VIDEO mode
      const nowMs = Math.max(this.lastTimestampMs + 1, perfNow);
      this.lastTimestampMs = nowMs;

      const storeState = useControlStore.getState();
      this.processor.setConfig({
        sensitivity: storeState.sensitivity,
        deadZone: storeState.deadZone,
        neutralX: storeState.neutralX,
        neutralY: storeState.neutralY,
        neutralPalmScale: storeState.neutralPalmScale,
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
      });

      this.isDetecting = true;
      const detectStart = performance.now();
      let result = null;
      try {
        result = handLandmarkerManager.detectForVideo(video, nowMs);
      } catch (err) {
        console.error('[JCB:Detect] Frame detection error:', err);
        useControlStore.getState().updateDiagnostics({
          lastError: err?.message || 'Frame detection error',
        });
        this.isDetecting = false;
        return;
      }
      const detectDuration = performance.now() - detectStart;
      this.isDetecting = false;

      // Adaptively throttle if CPU inference runs slow so UI & 3D scene stay responsive
      if (detectDuration > 28) {
        this.adaptiveIntervalMs = Math.min(85, Math.round(detectDuration * 1.45));
      } else {
        this.adaptiveIntervalMs = 32;
      }

      // Compute detection FPS
      this.fpsFrameCount += 1;
      const elapsed = nowMs - this.fpsWindowStart;
      if (elapsed >= 500) {
        this.currentFps = Math.round((this.fpsFrameCount * 1000) / elapsed);
        this.fpsFrameCount = 0;
        this.fpsWindowStart = nowMs;
      }

      const control = this.processor.process(result, nowMs);

      // Update high-frequency mutable buffer for 3D loop, VirtualHandOverlay & HandTrackingOverlay
      liveControlBuffer.x = control.x;
      liveControlBuffer.y = control.y;
      liveControlBuffer.cursorX = control.cursorX;
      liveControlBuffer.cursorY = control.cursorY;
      liveControlBuffer.thumbX = control.thumbX;
      liveControlBuffer.thumbY = control.thumbY;
      liveControlBuffer.rawAnchorX = control.rawAnchorX;
      liveControlBuffer.rawAnchorY = control.rawAnchorY;
      liveControlBuffer.turretInput = control.turretInput;
      liveControlBuffer.boomInput = control.boomInput;
      liveControlBuffer.dipperInput = control.dipperInput;
      liveControlBuffer.bucketClosed = control.bucketClosed;
      liveControlBuffer.isOpenPalm = control.isOpenPalm;
      liveControlBuffer.isFist = control.isFist;
      liveControlBuffer.isTracking = control.isTracking;
      liveControlBuffer.confidence = control.confidence;
      liveControlBuffer.gesture = control.gesture;
      liveControlBuffer.pinchDistance = control.pinchDistance;
      liveControlBuffer.palmScale = control.palmScale;
      liveControlBuffer.landmarks = control.landmarks;
      liveControlBuffer.detectedHands = control.detectedHands;
      liveControlBuffer.landmarkCount = control.landmarkCount;
      liveControlBuffer.fps = this.currentFps;
      liveControlBuffer.timestamp = nowMs;

      // Auto-calibrate neutral resting position once when user holds hand steady initially
      if (control.isTracking && !storeState.isNeutralCalibrated) {
        if (this.prevRawAnchor) {
          const shift = Math.hypot(
            control.rawAnchorX - this.prevRawAnchor.x,
            control.rawAnchorY - this.prevRawAnchor.y
          );
          if (shift < 0.028) {
            this.steadyFrames += 1;
            if (this.steadyFrames >= 10) {
              useControlStore.getState().captureNeutralPose();
              this.steadyFrames = 0;
              console.info('[JCB:Calibrate] Neutral hand pose auto-calibrated');
            }
          } else {
            this.steadyFrames = 0;
          }
        }
        this.prevRawAnchor = { x: control.rawAnchorX, y: control.rawAnchorY };
      } else if (!control.isTracking) {
        this.steadyFrames = 0;
        this.prevRawAnchor = null;
      }

      // Discrete event logs
      if (control.isTracking !== this.prevTracked) {
        this.prevTracked = control.isTracking;
        console.info(
          control.isTracking
            ? `[JCB:Detect] HAND DETECTED (landmarks=${control.landmarkCount}, conf=${control.confidence})`
            : '[JCB:Detect] TRACKING LOST'
        );
      }
      if (control.isTracking && control.bucketClosed !== this.prevPinching) {
        this.prevPinching = control.bucketClosed;
        console.info(
          control.bucketClosed
            ? `[JCB:Gesture] PINCH ACTIVE (ratio=${control.pinchDistance.toFixed(2)})`
            : `[JCB:Gesture] PINCH RELEASED (ratio=${control.pinchDistance.toFixed(2)})`
        );
      }

      // 2-second heartbeat log
      if (nowMs - this.lastLogTime >= 2000) {
        this.lastLogTime = nowMs;
        console.info(
          `[JCB:Heartbeat] fps=${this.currentFps} | res=${video.videoWidth}x${video.videoHeight} | tracking=${control.isTracking} | xy=(${control.x.toFixed(2)}, ${control.y.toFixed(2)}) | cursor=(${control.cursorX.toFixed(2)}, ${control.cursorY.toFixed(2)}) | gesture=${control.gesture}`
        );
      }

      // Tracking-lost safety & seamless auto-recovery (do not pause while AURA AI is piloting)
      const gameStore = useGameStore.getState();
      if (!control.isTracking && !isAuraPiloting()) {
        if (this.lostSinceMs === 0) {
          this.lostSinceMs = nowMs;
        } else if (nowMs - this.lostSinceMs >= 280) {
          gameStore.handleTrackingLost();
        }
      } else {
        this.lostSinceMs = 0;
        if (gameStore.gameState === GAME_STATES.TRACKING_LOST) {
          gameStore.resumeGame();
        }
      }

      // Throttle React UI store updates to ~14 Hz to prevent re-render overhead
      if (nowMs - this.lastUiSync > 70) {
        this.lastUiSync = nowMs;
        const store = useControlStore.getState();
        store.updateTrackingSnapshot(control);
        store.updateDiagnostics({
          detectionFps: this.currentFps,
          detectedHands: control.detectedHands,
          landmarkCount: control.landmarkCount,
          videoReady: true,
          videoResolution: `${video.videoWidth}x${video.videoHeight}`,
        });
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  stopCamera() {
    console.info('[JCB:Cam] stopCamera called — cleaning up stream & loop');
    this.isRunning = false;
    this.isDetecting = false;
    this.lostSinceMs = 0;
    this.steadyFrames = 0;
    this.prevRawAnchor = null;

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    if (this.stream) {
      this.stream.getTracks().forEach((track) => {
        track.onended = null;
        track.stop();
      });
      this.stream = null;
    }

    if (this.videoElement) {
      this.videoElement.srcObject = null;
    }

    if (this.canvasElement) {
      const ctx = this.canvasElement.getContext('2d');
      ctx?.clearRect(0, 0, this.canvasElement.width, this.canvasElement.height);
    }

    this.processor.reset();
    const controlStore = useControlStore.getState();
    controlStore.resetTracking();
    controlStore.setCameraStatus({ cameraActive: false, cameraLoading: false });
    controlStore.updateDiagnostics({
      streamActive: false,
      videoReady: false,
      videoResolution: '0x0',
      detectedHands: 0,
      landmarkCount: 0,
      detectionFps: 0,
    });
  }
}

export const handTrackingService = new HandTrackingService();
