import { liveControlBuffer, useControlStore } from '../store/controlStore';
import { useGameStore } from '../store/gameStore';
import { handLandmarkerManager } from './HandLandmarker';
import { drawHandLandmarks, LandmarkProcessor } from './LandmarkProcessor';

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
    if (video.readyState >= 1 && video.videoWidth > 0 && video.videoHeight > 0) {
      resolve();
      return;
    }

    let settled = false;
    const cleanup = () => {
      video.removeEventListener('loadedmetadata', onReady);
      video.removeEventListener('loadeddata', onReady);
      clearTimeout(timer);
    };

    const onReady = () => {
      if (settled) return;
      if (video.videoWidth > 0 && video.videoHeight > 0) {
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
  });
}

class HandTrackingService {
  constructor() {
    this.videoElement = null;
    this.canvasElement = null;
    this.stream = null;
    this.rafId = null;
    this.lastVideoTime = -1;
    this.lastTimestampMs = 0;
    this.lastUiSync = 0;
    this.fpsWindowStart = 0;
    this.fpsFrameCount = 0;
    this.currentFps = 0;
    this.processor = new LandmarkProcessor();
    this.isRunning = false;
    this.isStarting = false;
    this.isDetecting = false;

    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => this.stopCamera());
    }
  }

  attachElements(videoElement, canvasElement = null) {
    this.videoElement = videoElement;
    this.canvasElement = canvasElement;
    if (this.videoElement) {
      this.videoElement.muted = true;
      this.videoElement.playsInline = true;
      if (this.stream && this.videoElement.srcObject !== this.stream) {
        this.videoElement.srcObject = this.stream;
        this.videoElement.play().catch(() => {});
      }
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
      return await navigator.mediaDevices.getUserMedia(primaryConstraints);
    } catch (err) {
      if (err?.name === 'OverconstrainedError') {
        return await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      throw err;
    }
  }

  async startCamera() {
    const controlStore = useControlStore.getState();

    if (this.isStarting) return false;
    if (this.stream && this.isRunning) return true;

    this.isStarting = true;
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
        const err = new Error(
          'Webcam requires a secure HTTPS context (or localhost).'
        );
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

      controlStore.updateDiagnostics({
        permission: 'granted',
        streamActive: true,
      });

      if (this.videoElement) {
        this.videoElement.muted = true;
        this.videoElement.playsInline = true;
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
        const { delegate } = await handLandmarkerManager.initialize();
        controlStore.setModelStatus({ modelLoaded: true, modelError: null });
        controlStore.updateDiagnostics({
          mediaPipeStatus: 'Initialized',
          mediaPipeDelegate: delegate,
        });
      } catch (modelErr) {
        console.error('[HandTrackingService] MediaPipe init failed:', modelErr);
        const msg = modelErr?.message || 'MediaPipe initialization failed.';
        controlStore.setModelStatus({
          modelLoaded: false,
          modelError: msg,
        });
        controlStore.updateDiagnostics({
          mediaPipeStatus: 'Failed',
          lastError: msg,
        });
        return false;
      }

      this.startLoop();
      return true;
    } catch (err) {
      this.stopCamera();
      const message = classifyCameraError(err);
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
    this.lastVideoTime = -1;
    this.lastTimestampMs = 0;
    this.fpsWindowStart = performance.now();
    this.fpsFrameCount = 0;
    this.currentFps = 0;

    const tick = () => {
      if (!this.isRunning) return;
      this.rafId = requestAnimationFrame(tick);

      if (this.isDetecting) return;

      const video = this.videoElement;
      if (
        !video ||
        video.readyState < 2 ||
        video.paused ||
        video.videoWidth === 0 ||
        video.videoHeight === 0
      ) {
        return;
      }

      const perfNow = Math.floor(performance.now());

      // Cap inference to ~30 FPS; only deduplicate by currentTime when > 0
      // (MediaStream videos in some webviews report currentTime === 0 continuously)
      if (video.currentTime > 0 && video.currentTime === this.lastVideoTime) {
        return;
      }
      if (perfNow - this.lastTimestampMs < 30) {
        return;
      }
      this.lastVideoTime = video.currentTime;

      // Sync canvas dimensions to actual video resolution if needed
      if (
        this.canvasElement &&
        (this.canvasElement.width !== video.videoWidth ||
          this.canvasElement.height !== video.videoHeight)
      ) {
        this.canvasElement.width = video.videoWidth;
        this.canvasElement.height = video.videoHeight;
      }

      // MediaPipe VIDEO mode requires strictly monotonically increasing integer timestamps
      const nowMs = Math.max(this.lastTimestampMs + 1, perfNow);
      this.lastTimestampMs = nowMs;

      const { sensitivity, deadZone } = useControlStore.getState();
      this.processor.setConfig({ sensitivity, deadZone });

      this.isDetecting = true;
      let result = null;
      try {
        result = handLandmarkerManager.detectForVideo(video, nowMs);
      } catch (err) {
        console.warn('[HandTrackingService] Frame detection error:', err);
        useControlStore.getState().updateDiagnostics({
          lastError: err?.message || 'Frame detection error',
        });
        this.isDetecting = false;
        return;
      }
      this.isDetecting = false;

      // Compute detection FPS
      this.fpsFrameCount += 1;
      const elapsed = nowMs - this.fpsWindowStart;
      if (elapsed >= 500) {
        this.currentFps = Math.round((this.fpsFrameCount * 1000) / elapsed);
        this.fpsFrameCount = 0;
        this.fpsWindowStart = nowMs;
      }

      const control = this.processor.process(result);

      // Update high-frequency mutable buffer for 3D loop (no React re-render)
      liveControlBuffer.x = control.x;
      liveControlBuffer.y = control.y;
      liveControlBuffer.turretInput = control.turretInput;
      liveControlBuffer.boomInput = control.boomInput;
      liveControlBuffer.dipperInput = control.dipperInput;
      liveControlBuffer.bucketClosed = control.bucketClosed;
      liveControlBuffer.isOpenPalm = control.isOpenPalm;
      liveControlBuffer.isTracking = control.isTracking;
      liveControlBuffer.confidence = control.confidence;
      liveControlBuffer.gesture = control.gesture;
      liveControlBuffer.pinchDistance = control.pinchDistance;
      liveControlBuffer.timestamp = nowMs;

      // Render landmarks onto attached overlay canvas if present
      if (this.canvasElement) {
        const ctx = this.canvasElement.getContext('2d');
        if (ctx) {
          drawHandLandmarks(
            ctx,
            control.landmarks,
            this.canvasElement.width,
            this.canvasElement.height,
            {
              isPinching: control.bucketClosed,
              isOpenPalm: control.isOpenPalm,
            }
          );
        }
      }

      if (!control.isTracking) {
        useGameStore.getState().handleTrackingLost();
      }

      // Throttle React UI store updates to ~12 Hz to prevent re-render overhead
      if (nowMs - this.lastUiSync > 80) {
        this.lastUiSync = nowMs;
        const store = useControlStore.getState();
        store.updateTrackingSnapshot(control);
        store.updateDiagnostics({
          detectionFps: this.currentFps,
          videoReady: true,
          videoResolution: `${video.videoWidth}x${video.videoHeight}`,
        });
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  stopCamera() {
    this.isRunning = false;
    this.isDetecting = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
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
      detectionFps: 0,
    });
  }
}

export const handTrackingService = new HandTrackingService();
