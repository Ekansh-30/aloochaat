import { useEffect, useRef } from 'react';
import { liveControlBuffer, useControlStore } from '../../store/controlStore';

const MAX_TRAIL = 18;
const MAX_PARTICLES = 36;

/**
 * Full-viewport 60fps virtual hand controller & aura overlay.
 * Anchors directly to MediaPipe's mirrored index fingertip (landmark 8) and thumb tip (landmark 4)
 * from liveControlBuffer without causing React re-renders.
 */
export function VirtualHandOverlay({ enabled = true }) {
  const canvasRef = useRef(null);
  const cameraActive = useControlStore((s) => s.cameraActive);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const trail = [];
    const particles = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.45,
      size: 4,
      color: '#FFC928',
    }));

    let rafId = null;
    let lastTime = performance.now();
    let visibilityAlpha = 0;
    let prevPinching = false;
    let pinchPulse = 0;
    let detectedPulse = 0;
    let prevTracking = false;
    let lastPos = null;
    let spawnAccum = 0;

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      return { width: rect.width, height: rect.height, dpr };
    };

    const spawnParticle = (x, y, vx, vy, color, size = 4, maxLife = 0.5) => {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!p.active) {
          p.active = true;
          p.x = x;
          p.y = y;
          p.vx = vx;
          p.vy = vy;
          p.life = maxLife;
          p.maxLife = maxLife;
          p.size = size;
          p.color = color;
          return;
        }
      }
    };

    const render = (now) => {
      rafId = requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const { width, height, dpr } = syncSize();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const activeTracking = Boolean(
        cameraActive && liveControlBuffer.isTracking && liveControlBuffer.landmarks
      );

      if (activeTracking) {
        visibilityAlpha = Math.min(1, visibilityAlpha + dt * 9);
      } else {
        visibilityAlpha = Math.max(0, visibilityAlpha - dt * 5.5);
        if (visibilityAlpha <= 0.01) {
          trail.length = 0;
          lastPos = null;
          prevTracking = false;
          for (let i = 0; i < particles.length; i++) particles[i].active = false;
          return;
        }
      }

      const cx = liveControlBuffer.cursorX * width;
      const cy = liveControlBuffer.cursorY * height;
      const tx = liveControlBuffer.thumbX * width;
      const ty = liveControlBuffer.thumbY * height;
      const isPinching = Boolean(liveControlBuffer.bucketClosed);
      const isOpenPalm = Boolean(liveControlBuffer.isOpenPalm);

      if (activeTracking && !prevTracking) {
        detectedPulse = 1;
        for (let i = 0; i < 10; i++) {
          const ang = (i / 10) * Math.PI * 2;
          spawnParticle(
            cx,
            cy,
            Math.cos(ang) * (55 + Math.random() * 45),
            Math.sin(ang) * (55 + Math.random() * 45),
            '#FFC928',
            4.5,
            0.45
          );
        }
      }
      prevTracking = activeTracking;

      if (activeTracking && isPinching !== prevPinching) {
        prevPinching = isPinching;
        if (isPinching) {
          pinchPulse = 1;
          for (let i = 0; i < 12; i++) {
            const ang = (i / 12) * Math.PI * 2;
            spawnParticle(
              cx,
              cy,
              Math.cos(ang) * (70 + Math.random() * 55),
              Math.sin(ang) * (70 + Math.random() * 55),
              '#22C55E',
              5,
              0.42
            );
          }
        }
      }

      detectedPulse = Math.max(0, detectedPulse - dt * 2.4);
      pinchPulse = Math.max(0, pinchPulse - dt * 2.8);

      // Record fingertip trail anchored strictly to real landmark positions
      if (activeTracking) {
        trail.push({ x: cx, y: cy });
        if (trail.length > MAX_TRAIL) trail.shift();

        const moveDist = lastPos ? Math.hypot(cx - lastPos.x, cy - lastPos.y) : 0;
        lastPos = { x: cx, y: cy };

        spawnAccum += dt * (14 + Math.min(35, moveDist * 0.8));
        while (spawnAccum >= 1) {
          spawnAccum -= 1;
          const angle = Math.random() * Math.PI * 2;
          const speed = 14 + Math.random() * 28;
          const pColor = isPinching ? '#4ADE80' : isOpenPalm ? '#38BDF8' : '#FFC928';
          spawnParticle(
            cx + (Math.random() - 0.5) * 10,
            cy + (Math.random() - 0.5) * 10,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed - 12,
            pColor,
            isPinching ? 4.5 : 3.5,
            0.45 + Math.random() * 0.25
          );
        }
      }

      const mainColor = isPinching ? '#22C55E' : isOpenPalm ? '#38BDF8' : '#FFC928';
      const glowColor = isPinching
        ? 'rgba(34, 197, 94, 0.55)'
        : isOpenPalm
        ? 'rgba(56, 189, 248, 0.5)'
        : 'rgba(255, 201, 40, 0.55)';

      ctx.save();
      ctx.globalAlpha = visibilityAlpha;

      // 1. Soft light trail following actual fingertip movement
      if (trail.length >= 2) {
        for (let i = 1; i < trail.length; i++) {
          const t = i / trail.length;
          ctx.beginPath();
          ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
          ctx.lineTo(trail[i].x, trail[i].y);
          ctx.strokeStyle = isPinching
            ? `rgba(74, 222, 128, ${t * 0.58})`
            : isOpenPalm
            ? `rgba(56, 189, 248, ${t * 0.52})`
            : `rgba(255, 201, 40, ${t * 0.58})`;
          ctx.lineWidth = Math.max(2, t * 11);
          ctx.lineCap = 'round';
          ctx.stroke();
        }
      }

      // 2. Floating aura particles emitted from fingertip
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const alpha = (p.life / p.maxLife) * visibilityAlpha;
        const size = p.size * (0.4 + 0.6 * (p.life / p.maxLife));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.fillRect(p.x - size * 0.5, p.y - size * 0.5, size, size);
        ctx.restore();
      }

      // 3. Thumb-to-index pinch tether + thumb node (from real landmarks 4 & 8)
      if (activeTracking) {
        const thumbDist = Math.hypot(cx - tx, cy - ty);
        if (thumbDist < 190) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(cx, cy);
          ctx.strokeStyle = isPinching ? '#4ADE80' : 'rgba(255, 240, 197, 0.55)';
          ctx.lineWidth = isPinching ? 3.5 : 1.75;
          if (!isPinching) ctx.setLineDash([4, 4]);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(tx, ty, isPinching ? 6 : 4.5, 0, Math.PI * 2);
          ctx.fillStyle = isPinching ? '#22C55E' : '#FFF0C5';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#241A16';
          ctx.stroke();
          ctx.restore();
        }
      }

      // 4. Mini translucent hand skeleton anchor around cursor for Roblox controller feel
      const lms = liveControlBuffer.landmarks;
      if (activeTracking && lms && lms.length >= 21) {
        const idxTip = lms[8];
        const scale = 155;
        const chains = [
          [0, 1, 2, 3, 4],
          [0, 5, 6, 7, 8],
          [0, 9, 10, 11, 12],
          [0, 13, 14, 15, 16],
          [0, 17, 18, 19, 20],
        ];
        const toCursorLocal = (lm) => ({
          x: cx + (idxTip.x - lm.x) * scale,
          y: cy + (lm.y - idxTip.y) * scale,
        });

        ctx.save();
        ctx.globalAlpha = visibilityAlpha * 0.42;
        ctx.strokeStyle = mainColor;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        for (const chain of chains) {
          ctx.beginPath();
          const p0 = toCursorLocal(lms[chain[0]]);
          ctx.moveTo(p0.x, p0.y);
          for (let j = 1; j < chain.length; j++) {
            const pj = toCursorLocal(lms[chain[j]]);
            ctx.lineTo(pj.x, pj.y);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // 5. Outer glowing aura & rotating Roblox-style controller ring around index fingertip
      const baseRadius = isPinching ? 19 : 25;
      const pulseExtra = Math.max(detectedPulse, pinchPulse) * 18;
      const haloGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, baseRadius + 24 + pulseExtra);
      haloGrad.addColorStop(0, glowColor);
      haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius + 24 + pulseExtra, 0, Math.PI * 2);
      ctx.fill();

      // Rotating segmented controller ring
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(now * (isPinching ? 0.0042 : 0.0018));
      ctx.strokeStyle = mainColor;
      ctx.lineWidth = isPinching ? 3.5 : 2.5;
      ctx.shadowColor = mainColor;
      ctx.shadowBlur = 12;
      ctx.setLineDash(isPinching ? [10, 5] : [12, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, baseRadius + pulseExtra * 0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Crisp 3D-styled Roblox hand reticle core
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      ctx.arc(0, 0, isPinching ? 10 : 12, 0, Math.PI * 2);
      ctx.fillStyle = isPinching ? '#22C55E' : isOpenPalm ? '#38BDF8' : '#FFC928';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#241A16';
      ctx.stroke();

      // Inner crisp highlight dot
      ctx.beginPath();
      ctx.arc(-2.5, -2.5, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#FFF0C5';
      ctx.fill();

      // Action label badge attached beside cursor
      const badgeText = isPinching ? 'PINCH GRAB' : isOpenPalm ? 'HOLD' : 'HAND';
      ctx.font = 'bold 10px monospace';
      const tw = ctx.measureText(badgeText).width;
      const bx = 20;
      const by = -18;
      ctx.fillStyle = '#241A16';
      ctx.fillRect(bx - 1, by - 1, tw + 12, 17);
      ctx.fillStyle = isPinching ? '#64B947' : isOpenPalm ? '#39A9F5' : '#FFC928';
      ctx.fillRect(bx, by, tw + 10, 15);
      ctx.fillStyle = '#241A16';
      ctx.fillText(badgeText, bx + 5, by + 11);
      ctx.restore();

      ctx.restore();
    };

    rafId = requestAnimationFrame(render);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [cameraActive, enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 w-full h-full z-30"
    />
  );
}
