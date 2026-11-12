/**
 * Hand-Drawn Stylus / Mouse Sketch Intro Controller
 * Measures live Hero element bounds, draws SVG blueprint strokes,
 * and moves the animated designer cursor along each path at 60fps.
 */
(function initSketchIntroModule() {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let rafId = null;
  let isPlaying = false;

  const dom = { overlay: null, svg: null, cursor: null, skipBtn: null, replayBtn: null };

  function cacheDom() {
    dom.overlay = document.getElementById('sketch-overlay');
    dom.svg = document.getElementById('sketch-svg');
    dom.cursor = document.getElementById('sketch-cursor');
    dom.skipBtn = document.getElementById('sketch-skip-btn');
    dom.replayBtn = document.getElementById('replay-intro-btn');
    return Boolean(dom.overlay && dom.svg && dom.cursor);
  }

  function roundedRectPath(r, pad = 4, rad = 12) {
    const x = r.left - pad;
    const y = r.top - pad;
    const w = r.width + pad * 2;
    const h = r.height + pad * 2;
    const rx = Math.min(rad, w / 2, h / 2);
    return [
      `M ${x + rx} ${y}`,
      `L ${x + w - rx} ${y}`,
      `Q ${x + w} ${y} ${x + w} ${y + rx}`,
      `L ${x + w} ${y + h - rx}`,
      `Q ${x + w} ${y + h} ${x + w - rx} ${y + h}`,
      `L ${x + rx} ${y + h}`,
      `Q ${x} ${y + h} ${x} ${y + h - rx}`,
      `L ${x} ${y + rx}`,
      `Q ${x} ${y} ${x + rx} ${y} Z`
    ].join(' ');
  }

  function circlePath(r, pad = 8) {
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const rad = Math.max(r.width, r.height) / 2 + pad;
    return [
      `M ${cx} ${cy - rad}`,
      `A ${rad} ${rad} 0 1 1 ${cx - 0.1} ${cy - rad} Z`
    ].join(' ');
  }

  function signatureSwashPath(r) {
    const x1 = r.left;
    const x2 = r.left + Math.min(r.width, 320);
    const y = r.bottom + 4;
    const mid = (x1 + x2) / 2;
    return `M ${x1} ${y + 6} Q ${mid} ${y - 10} ${x2} ${y + 2} Q ${mid + 20} ${y + 10} ${x1 + 24} ${y + 12}`;
  }

  function buildSketchSteps() {
    const specs = [
      { key: 'logo', selector: '[data-sketch="logo"]', type: 'rect', rad: 10, cls: 'sketch-path', ms: 260 },
      { key: 'eyebrow', selector: '[data-sketch="eyebrow"]', type: 'rect', rad: 20, cls: 'sketch-path sketch-path--teal', ms: 320 },
      { key: 'title', selector: '[data-sketch="title"]', type: 'swash', cls: 'sketch-path sketch-path--accent2', ms: 420 },
      { key: 'portrait', selector: '[data-sketch="portrait"]', type: 'circle', cls: 'sketch-path sketch-path--teal', ms: 520 },
      { key: 'player', selector: '[data-sketch="player"]', type: 'rect', rad: 16, cls: 'sketch-path', ms: 400 },
      { key: 'actions', selector: '[data-sketch="actions"]', type: 'rect', rad: 12, cls: 'sketch-path sketch-path--accent2', ms: 340 }
    ];

    // Batch all DOM reads before any DOM writes
    const measured = specs
      .map(spec => {
        const el = document.querySelector(spec.selector);
        if (!el) return null;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return null;
        return { spec, el, rect };
      })
      .filter(Boolean);

    dom.svg.innerHTML = '';

    return measured.map(({ spec, el, rect }) => {
      const d = spec.type === 'circle'
        ? circlePath(rect)
        : spec.type === 'swash'
          ? signatureSwashPath(rect)
          : roundedRectPath(rect, 5, spec.rad);

      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', d);
      path.setAttribute('class', spec.cls);
      dom.svg.appendChild(path);

      const length = path.getTotalLength();
      path.style.strokeDasharray = `${length}`;
      path.style.strokeDashoffset = `${length}`;

      return { el, path, length, ms: spec.ms };
    });
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function finishIntro() {
    isPlaying = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    document.querySelectorAll('[data-sketch]').forEach(el => el.classList.add('sketch-revealed'));
    document.documentElement.classList.remove('sketch-intro-active');
    document.documentElement.classList.add('sketch-intro-done');

    if (dom.cursor) dom.cursor.classList.remove('is-visible', 'is-drawing');
    if (dom.overlay) dom.overlay.classList.add('is-done');
    if (dom.skipBtn) dom.skipBtn.classList.add('is-hidden');
  }

  function runIntro() {
    if (!cacheDom()) return;
    if (prefersReducedMotion.matches) {
      finishIntro();
      return;
    }

    if (rafId) cancelAnimationFrame(rafId);
    isPlaying = true;

    document.documentElement.classList.remove('sketch-intro-done');
    document.documentElement.classList.add('sketch-intro-active');
    document.querySelectorAll('[data-sketch]').forEach(el => el.classList.remove('sketch-revealed'));

    dom.overlay.classList.remove('is-done');
    if (dom.skipBtn) dom.skipBtn.classList.remove('is-hidden');

    const steps = buildSketchSteps();
    if (!steps.length) {
      finishIntro();
      return;
    }

    dom.cursor.classList.add('is-visible', 'is-drawing');
    let stepIndex = 0;
    let stepStart = performance.now();

    function tick(now) {
      if (!isPlaying) return;
      const current = steps[stepIndex];
      const elapsed = now - stepStart;
      const rawT = Math.min(elapsed / current.ms, 1);
      const eased = easeInOutCubic(rawT);
      const drawn = current.length * eased;

      current.path.style.strokeDashoffset = `${current.length - drawn}`;
      const pt = current.path.getPointAtLength(drawn);
      dom.cursor.style.transform = `translate3d(${pt.x}px, ${pt.y}px, 0)`;

      if (rawT >= 1) {
        current.el.classList.add('sketch-revealed');
        stepIndex += 1;
        stepStart = now;
        if (stepIndex >= steps.length) {
          setTimeout(finishIntro, 260);
          return;
        }
      }
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!cacheDom()) return;

    dom.skipBtn?.addEventListener('click', finishIntro);
    dom.replayBtn?.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion.matches ? 'auto' : 'smooth' });
      setTimeout(runIntro, 180);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isPlaying) finishIntro();
    });

    // Wait for fonts/layout stabilization before measuring bounds
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => requestAnimationFrame(runIntro));
    } else {
      requestAnimationFrame(runIntro);
    }
  });
})();
