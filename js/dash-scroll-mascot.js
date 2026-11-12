/**
 * 3D Flutter Dash Scroll-Rope Mascot & Site-Wide Section Sketch Observer
 */
(function initDashScrollMascot() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  function initSectionSketches() {
    const titles = document.querySelectorAll('section .section-title');
    if (!titles.length) return;

    const svgNS = 'http://www.w3.org/2000/svg';
    const underlines = [];

    titles.forEach((title) => {
      if (title.querySelector('.sketch-section-underline')) return;
      const svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('class', 'sketch-section-underline');
      svg.setAttribute('viewBox', '0 0 240 14');
      svg.setAttribute('aria-hidden', 'true');

      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute('d', 'M 2 9 Q 75 2 145 8 T 236 5');
      svg.appendChild(path);
      title.appendChild(svg);
      underlines.push(svg);
    });

    if (prefersReduced.matches) {
      underlines.forEach((el) => el.classList.add('is-drawn'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-drawn');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.25, rootMargin: '0px 0px -30px 0px' });

    underlines.forEach((el) => observer.observe(el));
  }

  function initDashRig() {
    const rig = document.getElementById('dash-scroll-rig');
    const rope = document.getElementById('dash-rope');
    const dashBtn = document.getElementById('dash-mascot-btn');
    if (!rig || !rope || !dashBtn) return;

    let currentY = 88;
    let targetY = 88;
    let currentSwing = 0;
    let lastScrollY = window.scrollY;
    let rafActive = false;
    let fastTimer = null;

    function computeTarget() {
      const doc = document.documentElement;
      const maxScroll = Math.max(doc.scrollHeight - window.innerHeight, 1);
      const progress = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
      const minY = 86;
      const maxY = Math.max(window.innerHeight - 115, minY + 40);
      return minY + progress * (maxY - minY);
    }

    function applyTransforms(y, swing, tilt) {
      const ropeHeight = Math.max(y - 52, 20);
      const ropeScale = ropeHeight / Math.max(window.innerHeight, 1);
      rope.style.setProperty('--rope-scale', ropeScale.toFixed(4));
      dashBtn.style.setProperty('--dash-y', `${y.toFixed(1)}px`);
      dashBtn.style.setProperty('--dash-swing', `${swing.toFixed(2)}deg`);
      dashBtn.style.setProperty('--dash-tilt', `${tilt.toFixed(2)}deg`);
    }

    function step() {
      const diff = targetY - currentY;
      currentY += diff * 0.16;

      const desiredSwing = Math.max(Math.min(diff * 0.28, 16), -16);
      currentSwing += (desiredSwing - currentSwing) * 0.18;
      const tilt = currentSwing * 1.3;

      applyTransforms(currentY, currentSwing, tilt);

      if (Math.abs(diff) > 0.25 || Math.abs(currentSwing) > 0.15) {
        requestAnimationFrame(step);
      } else {
        rafActive = false;
      }
    }

    function onScroll() {
      targetY = computeTarget();
      const delta = Math.abs(window.scrollY - lastScrollY);
      lastScrollY = window.scrollY;

      if (prefersReduced.matches) {
        applyTransforms(targetY, 0, 0);
        return;
      }

      if (delta > 3) {
        rig.classList.add('dash-mascot-rig-fast');
        clearTimeout(fastTimer);
        fastTimer = setTimeout(() => rig.classList.remove('dash-mascot-rig-fast'), 240);
      }

      if (!rafActive) {
        rafActive = true;
        requestAnimationFrame(step);
      }
    }

    dashBtn.addEventListener('click', () => {
      dashBtn.classList.add('is-cheering');
      setTimeout(() => dashBtn.classList.remove('is-cheering'), 650);
      window.scrollTo({
        top: 0,
        behavior: prefersReduced.matches ? 'auto' : 'smooth'
      });
    });

    targetY = computeTarget();
    currentY = targetY;
    applyTransforms(currentY, 0, 0);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initSectionSketches();
    initDashRig();
  });
})();
