// Floating crew: scroll-section glow, click-to-section navigation,
// hide/show toggle (session only).
(() => {
  const dock = document.getElementById('qaCrewDock');
  const lead = document.getElementById('aniLead');
  const toggle = document.getElementById('crewToggle');
  if (!dock || !lead || !toggle) return;

  const members = {
    Ani: lead,
    Astra: dock.querySelector('.crewBot.astra'),
    Hunter: dock.querySelector('.crewBot.hunter'),
    Pixel: dock.querySelector('.crewBot.pixel'),
  };

  // Which member glows for each section.
  const sectionMember = {
    about: 'Ani',
    projects: 'Pixel',
    experience: 'Ani',
    characters: 'Ani',
    caseStudies: 'Hunter',
    skills: 'Astra',
    contact: 'Ani',
  };

  function setActive(name) {
    Object.entries(members).forEach(([who, el]) => {
      if (el) el.classList.toggle('crew-active', who === name);
    });
    document.body.classList.add('crew-has-active');
  }
  setActive('Ani');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const name = sectionMember[entry.target.id];
      if (name) setActive(name);
    });
  }, { threshold: 0.35 });
  Object.keys(sectionMember).forEach((id) => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });

  // Hide/show floating crew; remembered for this session only.
  const KEY = 'qaCrewHidden';
  function applyHidden(hidden) {
    document.body.classList.toggle('crew-hidden', hidden);
    toggle.setAttribute('aria-pressed', String(hidden));
    toggle.setAttribute('aria-label', hidden ? 'Show floating QA crew' : 'Hide floating QA crew');
  }
  let hidden = false;
  try { hidden = sessionStorage.getItem(KEY) === '1'; } catch { /* private mode */ }
  applyHidden(hidden);
  toggle.addEventListener('click', () => {
    hidden = !hidden;
    applyHidden(hidden);
    try { sessionStorage.setItem(KEY, hidden ? '1' : '0'); } catch { /* ignore */ }
  });
})();

// Click a floating member -> scroll to their section.
(() => {
  const targets = { aniLead: 'about' };
  const dockTargets = { astra: 'skills', hunter: 'caseStudies', pixel: 'projects' };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function go(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', '#' + id);
  }
  function wire(el, id) {
    if (!el) return;
    el.addEventListener('click', () => go(id));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(id); }
    });
  }
  wire(document.getElementById('aniLead'), targets.aniLead);
  Object.entries(dockTargets).forEach(([cls, id]) =>
    wire(document.querySelector('#qaCrewDock .crewBot.' + cls), id));
})();
