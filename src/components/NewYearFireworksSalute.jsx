import React, { useEffect, useRef } from 'react';

export const NEW_YEAR_SALUTE_EVENT = 'voltinha:new-year-salute';

/**
 * Checks whether the New Year's firework salute should be active based on
 * America/Sao_Paulo date (Dec 31 or Jan 1) or ?fireworks=1 / ?fireworks=0 override.
 */
export function isNewYearSaluteActive(now = new Date(), search = typeof window !== 'undefined' ? window.location.search : '') {
  try {
    const params = new URLSearchParams(search || '');
    const override = params.get('fireworks');
    if (override === '1' || override === 'true') return true;
    if (override === '0' || override === 'false') return false;
  } catch {
    // ignore malformed query string
  }

  try {
    const spDate = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
    const mmdd = spDate.slice(5); // 'MM-DD'
    return mmdd === '12-31' || mmdd === '01-01';
  } catch {
    return false;
  }
}

/**
 * Dispatches a festive 5-burst New Year salute ("Salva") if currently within the active window.
 */
export function triggerNewYearSalute(reason = 'finish') {
  if (typeof window === 'undefined') return;
  if (!isNewYearSaluteActive()) return;
  window.dispatchEvent(new CustomEvent(NEW_YEAR_SALUTE_EVENT, { detail: { reason } }));
}

const PALETTE_LIGHT = [
  '#C88A16', // Warm Brazilian Gold
  '#15803D', // Emerald Green
  '#1D4ED8', // Cobalt Blue
  '#D95338', // Festive Coral
  '#B83280', // Bougainvillea Berry
];

const PALETTE_DARK = [
  '#FFD166', // Luminous Gold
  '#FFF3B0', // Champagne Starlight
  '#34D399', // Tropical Emerald
  '#60A5FA', // Copacabana Sky Blue
  '#FB7185', // Warm Coral Spark
];

/**
 * Subtle New Year's Firework Salute ("Salva" Mode):
 * - Fixed top-sky <canvas> (pointer-events: none, z-index: 60)
 * - Auto-stops requestAnimationFrame when idle (0% CPU while playing/typing)
 * - Honors prefers-reduced-motion: reduce
 * - Theme-aware palettes for Light & Dark modes, mixing fine starlight & subtle 16-bit pixel sparks
 * - Fires a brief 5-burst salute on page arrival ("Entrada") and on journey finish ("Fim")
 */
export default function NewYearFireworksSalute({ theme = 'board' }) {
  const canvasRef = useRef(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (!isNewYearSaluteActive()) return undefined;

    const reducedMotionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (reducedMotionQuery?.matches) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = null;
    let lastTs = 0;
    let particles = [];
    const pendingTimers = new Set();
    let width = 0;
    let height = 0;
    let dpr = 1;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = Math.min(Math.round(window.innerHeight * 0.44), 380);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });

    function getPalette() {
      const activeTheme =
        themeRef.current ||
        document.documentElement.getAttribute('data-theme') ||
        'board';
      return activeTheme === 'dark' ? PALETTE_DARK : PALETTE_LIGHT;
    }

    function spawnBurst(xFrac, yFrac, colorIndexOffset = 0) {
      if (reducedMotionQuery?.matches) return;
      const palette = getPalette();
      const baseColor = palette[colorIndexOffset % palette.length];
      const accentColor = palette[(colorIndexOffset + 1) % palette.length];
      const cx = width * xFrac;
      const cy = height * yFrac;
      const count = width < 480 ? 26 : 36;

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.24;
        const speed = 42 + Math.random() * 98;
        const isPixel = i % 3 === 0;
        const life = 0.85 + Math.random() * 0.55;
        particles.push({
          x: cx,
          y: cy,
          prevX: cx,
          prevY: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 12,
          age: 0,
          life,
          size: isPixel ? (Math.random() < 0.5 ? 3 : 4) : 1.5 + Math.random() * 1.3,
          color: i % 4 === 0 ? accentColor : baseColor,
          isPixel,
          twinklePhase: Math.random() * Math.PI * 2,
        });
      }

      // Soft central starlight flash
      particles.push({
        x: cx,
        y: cy,
        prevX: cx,
        prevY: cy,
        vx: 0,
        vy: 0,
        age: 0,
        life: 0.28,
        size: 14,
        color: baseColor,
        isFlash: true,
        twinklePhase: 0,
      });

      startLoop();
    }

    function fireSalute() {
      if (reducedMotionQuery?.matches) return;
      if (document.visibilityState === 'hidden') return;

      // Clear any previous queued bursts so overlapping triggers stay crisp & brief
      for (const t of pendingTimers) clearTimeout(t);
      pendingTimers.clear();

      // 5 graceful bursts spread across the top sky (~2.1s total launch span)
      const bursts = [
        { delay: 80, x: 0.22, y: 0.34, c: 0 },
        { delay: 420, x: 0.76, y: 0.28, c: 1 },
        { delay: 820, x: 0.49, y: 0.24, c: 2 },
        { delay: 1260, x: 0.31, y: 0.42, c: 3 },
        { delay: 1680, x: 0.68, y: 0.38, c: 4 },
      ];

      const jitter = Math.floor(Math.random() * 5);
      for (const b of bursts) {
        const timer = setTimeout(() => {
          pendingTimers.delete(timer);
          spawnBurst(
            Math.max(0.12, Math.min(0.88, b.x + (Math.random() - 0.5) * 0.06)),
            Math.max(0.16, Math.min(0.62, b.y + (Math.random() - 0.5) * 0.06)),
            b.c + jitter
          );
        }, b.delay);
        pendingTimers.add(timer);
      }
    }

    function tick(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      ctx.clearRect(0, 0, width, height);

      const nextParticles = [];
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.age += dt;
        if (p.age >= p.life) continue;

        const progress = p.age / p.life;
        const alpha = Math.max(0, 1 - progress * progress);

        if (p.isFlash) {
          ctx.save();
          ctx.globalAlpha = alpha * 0.32;
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * (1 + progress * 1.4));
          grad.addColorStop(0, p.color);
          grad.addColorStop(1, 'transparent');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 + progress * 1.4), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          nextParticles.push(p);
          continue;
        }

        p.prevX = p.x;
        p.prevY = p.y;
        p.vx *= Math.pow(0.92, dt * 60);
        p.vy = p.vy * Math.pow(0.93, dt * 60) + 58 * dt; // Gentle gravity
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const twinkle = 0.72 + 0.28 * Math.sin(p.age * 18 + p.twinklePhase);
        ctx.save();
        ctx.globalAlpha = alpha * twinkle * 0.88;
        ctx.fillStyle = p.color;

        if (p.isPixel) {
          // Subtle 16-bit crisp pixel spark
          const px = Math.round(p.x);
          const py = Math.round(p.y);
          ctx.fillRect(px, py, p.size, p.size);
        } else {
          // Fine starlight streak + pinpoint glow
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1, p.size * 0.7);
          ctx.beginPath();
          ctx.moveTo(p.prevX, p.prevY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        nextParticles.push(p);
      }

      particles = nextParticles;

      if (particles.length > 0) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        // Fully stop RAF when idle for 0% CPU
        ctx.clearRect(0, 0, width, height);
        rafId = null;
        lastTs = 0;
      }
    }

    function startLoop() {
      if (rafId == null) {
        lastTs = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    }

    const onSaluteEvent = () => {
      fireSalute();
    };
    window.addEventListener(NEW_YEAR_SALUTE_EVENT, onSaluteEvent);

    // "Entrada": brief 5-burst salute on initial page arrival
    const entradaTimer = setTimeout(() => {
      pendingTimers.delete(entradaTimer);
      fireSalute();
    }, 350);
    pendingTimers.add(entradaTimer);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener(NEW_YEAR_SALUTE_EVENT, onSaluteEvent);
      for (const t of pendingTimers) clearTimeout(t);
      pendingTimers.clear();
      if (rafId != null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      particles = [];
    };
  }, []);

  if (typeof window !== 'undefined' && !isNewYearSaluteActive()) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="new-year-fireworks-salute"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '44vh',
        maxHeight: '380px',
        pointerEvents: 'none',
        zIndex: 60,
      }}
    />
  );
}
