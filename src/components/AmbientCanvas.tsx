import React, { useEffect, useRef } from 'react';
import type { BgEffectId, CursorEffectId } from '../types';

interface AmbientCanvasProps {
  effect: BgEffectId;
  cursorEffect: CursorEffectId;
  accentHex?: string;
}

export const AmbientCanvas: React.FC<AmbientCanvasProps> = ({
  effect,
  cursorEffect,
  accentHex = '#58a6ff',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || (effect === 'none' && cursorEffect === 'none')) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = width;
      canvas.height = height;
    };
    resize();
    window.addEventListener('resize', resize);

    const count =
      effect === 'rain'
        ? 95
        : effect === 'stars'
          ? 85
          : effect === 'constellation'
            ? 56
            : effect === 'embers'
              ? 55
              : effect === 'matrix'
                ? 0
                : effect === 'none'
                  ? 0
                  : 52;

    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * (width || 1200),
      y: Math.random() * (height || 800),
      r: effect === 'fireflies' || effect === 'embers' ? 1.4 + Math.random() * 2.4 : 0.9 + Math.random() * 1.9,
      vx:
        effect === 'rain'
          ? -1.1
          : effect === 'embers'
            ? (Math.random() - 0.5) * 0.7
            : (Math.random() - 0.5) * 0.5,
      vy:
        effect === 'rain'
          ? 7.5 + Math.random() * 5.5
          : effect === 'snow'
            ? 0.7 + Math.random() * 1.3
            : effect === 'embers'
              ? -(0.7 + Math.random() * 1.5)
              : (Math.random() - 0.5) * 0.45,
      phase: Math.random() * Math.PI * 2,
    }));

    // Matrix rain columns
    const colSize = 18;
    const cols = Math.max(20, Math.floor((width || 1200) / colSize));
    const drops = Array.from({ length: cols }, () => Math.random() * -40);
    const matrixChars = '01アイウエオカキクケコABCDEF#$*+';

    // Cursor trails & signature .rip falling fairy sparkles
    const trail: { x: number; y: number; vx: number; vy: number; size: number; life: number; rot: number }[] = [];
    let pointer = { x: -200, y: -200, active: false };
    let smoothRing = { x: -200, y: -200 };

    const handleMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      pointer = { x, y, active: true };

      if (cursorEffect === 'sparkles') {
        for (let k = 0; k < 2; k += 1) {
          trail.push({
            x: x + (Math.random() - 0.5) * 10,
            y: y + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 0.9,
            vy: 0.6 + Math.random() * 1.2,
            size: 2.5 + Math.random() * 3.5,
            life: 1,
            rot: Math.random() * Math.PI,
          });
        }
        if (trail.length > 48) trail.splice(0, trail.length - 48);
      } else if (cursorEffect === 'trail') {
        trail.push({ x, y, vx: 0, vy: 0, size: 4.5, life: 1, rot: 0 });
        if (trail.length > 26) trail.shift();
      }
    };

    if (cursorEffect !== 'none' || effect === 'constellation') {
      window.addEventListener('mousemove', handleMove, { passive: true });
    }

    const drawStar4 = (x: number, y: number, r: number, rot: number, alpha: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = accentHex;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      for (let i = 0; i < 4; i += 1) {
        const angle = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
        ctx.lineTo(Math.cos(angle + Math.PI / 4) * (r * 0.28), Math.sin(angle + Math.PI / 4) * (r * 0.28));
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    let frame = 0;
    const tick = () => {
      frame += 1;

      if (effect === 'matrix') {
        ctx.fillStyle = 'rgba(6, 11, 8, 0.14)';
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = '#34d399';
        ctx.font = '13px "JetBrains Mono", monospace';
        if (frame % 2 === 0) {
          for (let i = 0; i < drops.length; i += 1) {
            const ch = matrixChars[Math.floor(Math.random() * matrixChars.length)];
            ctx.globalAlpha = 0.28;
            ctx.fillText(ch, i * colSize, drops[i] * colSize);
            if (drops[i] * colSize > height && Math.random() > 0.975) {
              drops[i] = 0;
            }
            drops[i] += 0.85;
          }
          ctx.globalAlpha = 1;
        }
      } else {
        ctx.clearRect(0, 0, width, height);
      }

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.phase += 0.032;

        if (p.y > height + 12) p.y = -12;
        if (p.y < -12) p.y = height + 12;
        if (p.x > width + 12) p.x = -12;
        if (p.x < -12) p.x = width + 12;

        if (effect === 'rain') {
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 2.6, p.y + 16);
          ctx.stroke();
        } else if (effect === 'embers') {
          const alpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(p.phase));
          ctx.save();
          ctx.fillStyle = i % 3 === 0 ? '#fef08a' : '#f59e0b';
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 10;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(p.x + Math.sin(p.phase) * 0.8, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (effect === 'fireflies') {
          const alpha = 0.2 + 0.6 * (0.5 + 0.5 * Math.sin(p.phase));
          ctx.save();
          ctx.fillStyle = accentHex;
          ctx.shadowColor = accentHex;
          ctx.shadowBlur = 12;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (effect === 'stars') {
          const alpha = 0.16 + 0.62 * (0.5 + 0.5 * Math.sin(p.phase));
          ctx.fillStyle = `rgba(241, 245, 249, ${alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (effect === 'snow') {
          ctx.fillStyle = 'rgba(248, 250, 252, 0.55)';
          ctx.beginPath();
          ctx.arc(p.x + Math.sin(p.phase) * 0.8, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (effect === 'constellation') {
          ctx.fillStyle = accentHex;
          ctx.globalAlpha = 0.55;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
          ctx.fill();
          for (let j = i + 1; j < particles.length; j += 1) {
            const q = particles[j];
            const dist = Math.hypot(p.x - q.x, p.y - q.y);
            if (dist < 115) {
              ctx.strokeStyle = accentHex;
              ctx.globalAlpha = (1 - dist / 115) * 0.18;
              ctx.lineWidth = 0.9;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(q.x, q.y);
              ctx.stroke();
            }
          }
          if (pointer.active) {
            const pDist = Math.hypot(p.x - pointer.x, p.y - pointer.y);
            if (pDist < 150) {
              ctx.strokeStyle = accentHex;
              ctx.globalAlpha = (1 - pDist / 150) * 0.32;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(pointer.x, pointer.y);
              ctx.stroke();
            }
          }
          ctx.globalAlpha = 1;
        }
      }

      // Cursor VFX
      if (cursorEffect === 'ring' && pointer.active) {
        smoothRing.x += (pointer.x - smoothRing.x) * 0.2;
        smoothRing.y += (pointer.y - smoothRing.y) * 0.2;
        ctx.save();
        ctx.strokeStyle = accentHex;
        ctx.shadowColor = accentHex;
        ctx.shadowBlur = 10;
        ctx.globalAlpha = 0.6;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(smoothRing.x, smoothRing.y, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (cursorEffect === 'crosshair' && pointer.active) {
        ctx.save();
        ctx.strokeStyle = accentHex;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pointer.x - 12, pointer.y);
        ctx.lineTo(pointer.x - 4, pointer.y);
        ctx.moveTo(pointer.x + 4, pointer.y);
        ctx.lineTo(pointer.x + 12, pointer.y);
        ctx.moveTo(pointer.x, pointer.y - 12);
        ctx.lineTo(pointer.x, pointer.y - 4);
        ctx.moveTo(pointer.x, pointer.y + 4);
        ctx.lineTo(pointer.x, pointer.y + 12);
        ctx.stroke();
        ctx.restore();
      } else if (cursorEffect === 'sparkles') {
        for (let i = trail.length - 1; i >= 0; i -= 1) {
          const pt = trail[i];
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.rot += 0.06;
          pt.life -= 0.026;
          if (pt.life <= 0) {
            trail.splice(i, 1);
            continue;
          }
          drawStar4(pt.x, pt.y, pt.size * pt.life, pt.rot, pt.life * 0.9);
        }
      } else if (cursorEffect === 'trail') {
        for (let i = trail.length - 1; i >= 0; i -= 1) {
          const pt = trail[i];
          pt.life -= 0.05;
          if (pt.life <= 0) {
            trail.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.fillStyle = accentHex;
          ctx.shadowColor = accentHex;
          ctx.shadowBlur = 10;
          ctx.globalAlpha = pt.life * 0.55;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.life * 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      animId = window.requestAnimationFrame(tick);
    };

    animId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      if (cursorEffect !== 'none' || effect === 'constellation') {
        window.removeEventListener('mousemove', handleMove);
      }
    };
  }, [effect, cursorEffect, accentHex]);

  if (effect === 'none' && cursorEffect === 'none') return null;

  return <canvas ref={canvasRef} className="profile-ambient-canvas" aria-hidden="true" />;
};
