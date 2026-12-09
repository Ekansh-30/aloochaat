import { liveControlBuffer, useControlStore } from '../store/controlStore';
import { useGameStore } from '../store/gameStore';
import { handLandmarkerManager } from './HandLandmarker';
import { drawHandLandmarks, LandmarkProcessor } from './LandmarkProcessor';

class HandTrackingService {
  constructor() {
    this.videoElement = null;
    this.canvasElement = null;
    this.stream = null;
    this.rafId = null;
    this.lastVideoTime = -1;
    this.lastUiSync = 0;
    this.processor = new LandmarkProcessor();
    this.isRunning = false;
  }

  attachElements(videoElement, canvasElement = null) {
    this.videoElement = videoElement;
    this.canvasElement = canvasElement;
    if (this.videoElement && this.stream) {
      this.videoElement.srcObject = this.stream;
      this.videoElement.play().catch(() => {});
    }
  }

  async startCamera() {
    const controlStore = useControlStore.getState();
    if (this.stream && this.isRunning) {
      return true;
    }

    controlStore.setCameraStatus({ cameraLoading: true, cameraError: null });

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Webcam API (getUserMedia) is not supported in this browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
        audio: false,
      });

      this.stream = stream;
      if (this.videoElement) {
        this.videoElement.srcObject = stream;
        await this.videoElement.play();
      }

      controlStore.setCameraStatus({
        cameraActive: true,
        cameraLoading: false,
        cameraError: null,
      });

      // Initialize MediaPipe Hand Landmarker locally in the browser
      await handLandmarkerManager.initialize();
      controlStore.setModelStatus({ modelLoaded: true, modelError: null });

      this.startLoop();
      return true;
    } catch (err) {
      this.stopCamera();
      const message =
        err?.name === 'NotAllowedError'
          ? 'Camera permission was denied. Please allow webcam access to control the excavator.'
          : err?.message || 'Unable to start webcam or hand tracking model.';
      controlStore.setCameraStatus({
        cameraActive: false,
        cameraLoading: false,
        cameraError: message,
      });
      return false;
    }
  }

  startLoop() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastVideoTime = -1;

    const tick = (now) => {
      if (!this.isRunning) return;
      this.rafId = requestAnimationFrame(tick);

      const video = this.videoElement;
      if (!video || video.readyState < 2 || video.paused) return;

      // Avoid processing stale/duplicate video frames
      if (video.currentTime === this.lastVideoTime) return;
      this.lastVideoTime = video.currentTime;

      const { sensitivity, deadZone } = useControlStore.getState();
      this.processor.setConfig({ sensitivity, deadZone });

      const result = handLandmarkerManager.detectForVideo(video, now);
      const control = this.processor.process(result);

      // Update high-frequency mutable buffer for 3D loop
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
      liveControlBuffer.timestamp = now;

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

      // Notify game store if tracking is lost during active gameplay
      if (!control.isTracking) {
        useGameStore.getState().handleTrackingLost();
      }

      // Throttle React UI store updates to ~12 Hz to prevent re-render overhead
      if (now - this.lastUiSync > 80) {
        this.lastUiSync = now;
        useControlStore.getState().updateTrackingSnapshot(control);
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  stopCamera() {
    this.isRunning = false;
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
  }
}

export const handTrackingService = new HandTrackingService();
