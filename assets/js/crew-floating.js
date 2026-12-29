// Floating crew: scroll-section glow + hide/show toggle (session only).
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
    toggle.textContent = hidden ? 'Show crew' : 'Hide crew';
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
