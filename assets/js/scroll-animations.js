// Scroll animations: fade-up reveal (once), staggered cards, stats count-up.
// No-JS / reduced-motion: nothing is hidden and final values stay as authored.
(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('scroll-anim');

  // Stagger cards inside grids (crew section excluded so roaming/crew is untouched).
  ['#about .about-card','#projects .live-project','#skills .skill-card','#contact .contact-combined'].forEach(sel=>document.querySelectorAll(sel).forEach((el,i)=>{
    el.classList.add('stagger-item');
    el.style.setProperty('--d', `${(i % 4) * 0.12}s`);
    el.addEventListener('animationend', () => el.classList.remove('stagger-item'), { once: true });
  }));

  const countUp = el => {
    const raw = el.textContent.trim();
    const m = raw.match(/^([\d.]+)(.*)$/);
    if (!m) return;
    const target = parseFloat(m[1]), suffix = m[2] || '';
    const decimals = (m[1].split('.')[1] || '').length;
    const start = performance.now(), dur = 1100;
    const tick = now => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(tick); else el.textContent = raw;
    };
    requestAnimationFrame(tick);
  };

  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('inview');
      entry.target.querySelectorAll('.hero-stats b, .stat strong').forEach(countUp);
      io.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

  document.querySelectorAll('section.reveal, section#experience, .hero-stats').forEach(s => io.observe(s));
})();
