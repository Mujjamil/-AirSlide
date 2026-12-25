import { classifyHand } from './handPose.js';

export class GestureEngine {
  constructor({
    videoElement,
    canvasElement,
    onGesture,
    onGestureChange,
    onHandDetected,
    onLatchChange,
    holdMs = 280,
    cooldownMs = 420,
  }) {
    this.videoEl = videoElement;
    this.canvasEl = canvasElement;
    this.ctx = canvasElement ? canvasElement.getContext('2d') : null;
    this.onGesture = onGesture;
    this.onGestureChange = onGestureChange;
    this.onHandDetected = onHandDetected;
    this.onLatchChange = onLatchChange;
    this.holdMs = holdMs;
    this.cooldownMs = cooldownMs;

    this._hands = null;
    this._camera = null;
    this._running = false;

    this._resetTracking();
  }

  _resetTracking() {
    this._currentGesture = 'none';
    this._readings = [];
    this._lastFrame = null;
    this._neutralSince = null;
    this._neutralFrames = 0;
    this._lastFireTime = -Infinity;
    this._latched = 'none';
    this._handPresent = false;
    this._lastHandTime = -Infinity;
  }

  setElements(videoElement, canvasElement) {
    this.videoEl = videoElement || (typeof document !== 'undefined' ? document.querySelector('video') : null);
    this.canvasEl = canvasElement || (typeof document !== 'undefined' ? document.querySelector('canvas[aria-hidden="true"]') : null);
    this.ctx = this.canvasEl ? this.canvasEl.getContext('2d') : null;
  }

  async start() {
    if (this._running) return;
    if (!window.Hands || !window.Camera) {
      throw new Error('MediaPipe Hands or Camera is not loaded.');
    }
    if (!this.videoEl && typeof document !== 'undefined') {
      this.videoEl = document.querySelector('video');
    }
    if (!this.videoEl) throw new Error('Video element is not mounted yet. Retry after component renders.');

    this._running = true;
    try {
      await this._startCamera();
    } catch (err) {
      this.stop();
      throw err;
    }
  }

  async _startCamera() {
    this._hands = new window.Hands({
      locateFile: (file) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4/${file}`,
    });

    this._hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.72,
      minTrackingConfidence: 0.55,
    });

    const hands = this._hands;
    hands.onResults(results => {
      if (this._running && this._hands === hands) this._processResults(results);
    });

    this._camera = new window.Camera(this.videoEl, {
      onFrame: async () => {
        if (this._running && this._hands && this.videoEl) {
          try {
            await this._hands.send({ image: this.videoEl });
          } catch (_) {}
        }
      },
      width: 640,
      height: 480,
    });

    await this._camera.start();
  }

  stop() {
    this._resetTracking();
    if (this.ctx) this.ctx.clearRect(0, 0, this.canvasEl.width, this.canvasEl.height);
    this._running = false;
    if (this._camera) {
      try {
        this._camera.stop();
      } catch (_) {}
      this._camera = null;
    }
    if (this._hands) {
      try {
        this._hands.close();
      } catch (_) {}
      this._hands = null;
    }
  }

  _classify(landmarks) {
    const video = this.videoEl;
    const aspect = video?.videoWidth && video.videoHeight ? video.videoWidth / video.videoHeight : 4/3;
    return classifyHand(landmarks, aspect);
  }

  _showGesture(gesture) {
    if (gesture === this._currentGesture) return;
    this._currentGesture = gesture;
    this.onGestureChange?.(gesture);
  }

  _processResults(results, now = performance.now()) {
    const hand = results.multiHandLandmarks?.[0];
    const hasHand = hand?.length === 21 && hand.every(p => Number.isFinite(p?.x) && Number.isFinite(p?.y));
    this._drawOverlay(hasHand ? results : {});
    // Smooth the indicator only. Missing frames never vote for a gesture.
    if (hasHand) this._lastHandTime = now;
    const present = now - this._lastHandTime < 150;
    if (present !== this._handPresent) {
      this._handPresent = present;
      this.onHandDetected?.(present);
    }

    const gesture = hasHand ? this._classify(hand) : 'none';
    // Never carry a partial hold across a stalled camera or suspended tab.
    if (this._lastFrame !== null && now - this._lastFrame > 250) {
      this._readings = [];
      this._neutralSince = null;
      this._neutralFrames = 0;
    }
    this._lastFrame = now;

    if (gesture === 'none') {
      this._neutralSince ??= now;
      this._neutralFrames++;
      const neutralMs = now - this._neutralSince;
      if (neutralMs >= 100) {
        this._readings = [];
        this._showGesture('none');
      } else if (this._readings.length) {
        this._readings.push({gesture, now});
      }
      // Require a real release before repeating the same command.
      if (this._latched !== 'none' && this._neutralFrames >= 3 &&
          neutralMs >= (hasHand ? 240 : 380)) {
        this._latched = 'none';
        this.onLatchChange?.('none');
      }
      return;
    }

    const gap = this._neutralSince === null ? 0 : now - this._neutralSince;
    this._neutralSince = null;
    this._neutralFrames = 0;
    const jump = gesture === 'first' || gesture === 'last';
    const required = jump ? Math.max(500, this.holdMs) : this.holdMs;

    // Count recent evidence, including uncertain frames in the denominator.
    // A different positive pose starts a fresh hold, never a blended command.
    if (gap > 120 || this._readings[0]?.gesture !== gesture) this._readings = [];
    const readings = this._readings;
    readings.push({gesture, now});
    while (readings[0].now < now - required - 250 || readings[0].gesture === 'none') {
      readings.shift();
    }
    const matches = readings.reduce((n, r) => n + Number(r.gesture === gesture), 0);
    const elapsed = now - readings[0].now;
    const support = matches / readings.length;
    if (matches < 3 || elapsed < 100 || support < .7) return;
    this._showGesture(gesture);
    if (gesture === this._latched || elapsed < required || matches < 4 ||
        support < (jump ? .85 : .7) || now - this._lastFireTime < this.cooldownMs) return;
    this._latched = gesture;
    this._lastFireTime = now;
    this.onLatchChange?.(gesture);
    this.onGesture?.(gesture);
  }

  _drawOverlay(results) {
    if (!this.ctx || !this.canvasEl) {
      if (this.canvasEl) {
        this.ctx = this.canvasEl.getContext('2d');
      }
      if (!this.ctx) return;
    }

    const W = this.canvasEl.width;
    const H = this.canvasEl.height;
    this.ctx.clearRect(0, 0, W, H);
    if (!results.multiHandLandmarks?.length) return;

    const CONNECTIONS = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 5], [5, 6], [6, 7], [7, 8],
      [5, 9], [9, 10], [10, 11], [11, 12],
      [9, 13], [13, 14], [14, 15], [15, 16],
      [13, 17], [17, 18], [18, 19], [19, 20],
      [0, 17],
    ];

    for (const lm of results.multiHandLandmarks) {
      // Match the blue hand guide in the camera panel.
      this.ctx.strokeStyle = 'rgba(177, 216, 255, 0.82)';
      this.ctx.lineWidth = 1.75;
      this.ctx.lineCap = 'round';
      this.ctx.lineJoin = 'round';

      for (const [a, b] of CONNECTIONS) {
        this.ctx.beginPath();
        this.ctx.moveTo(lm[a].x * W, lm[a].y * H);
        this.ctx.lineTo(lm[b].x * W, lm[b].y * H);
        this.ctx.stroke();
      }

      // Elegant joints with outer delicate ring and solid core
      for (let i = 0; i < lm.length; i++) {
        const p = lm[i];
        const x = p.x * W;
        const y = p.y * H;
        const isFingertip = [4, 8, 12, 16, 20].includes(i);

        // Subtle outer glow ring on fingertips
        if (isFingertip) {
          this.ctx.beginPath();
          this.ctx.arc(x, y, 6, 0, Math.PI * 2);
          this.ctx.strokeStyle = 'rgba(207, 232, 255, 0.45)';
          this.ctx.lineWidth = 1;
          this.ctx.stroke();
        }

        this.ctx.beginPath();
        this.ctx.arc(x, y, isFingertip ? 3.5 : 2.5, 0, Math.PI * 2);
        this.ctx.fillStyle = isFingertip ? '#FFFFFF' : '#BBDEFF';
        this.ctx.fill();
      }
    }
  }

  getCurrentGesture() {
    return this._currentGesture;
  }
}
