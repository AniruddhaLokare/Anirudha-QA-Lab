// Crew jobs: each member does real work on the page.
// Pixel announces real test results, Astra reports live API CI status on
// hover, Ani gives framework tips while scrolling. Clicking a floating
// member navigates to their section (see crew-floating.js).
(() => {
  const speak = (who, msg, ms) => window.qaCrewSpeak && window.qaCrewSpeak(who, msg, ms);

  // Pixel: announce real GitHub Actions run results.
  document.addEventListener('qa:real-run-complete', (event) => {
    const d = event.detail || {};
    const counts = d.counts ? ' — ' + d.counts : '';
    speak('Pixel', d.passed
      ? `Real run #${d.runNumber || ''} passed${counts}. Pipeline green ✓`
      : `Real run finished with issues${counts}. Check the run link for evidence.`, 4500);
  });

  // Astra: live API Lab CI status (cached 60s).
  let astraCache = { at: 0, text: '' };
  async function astraStatus() {
    if (Date.now() - astraCache.at < 60000 && astraCache.text) return astraCache.text;
    try {
      const res = await fetch('https://api.github.com/repos/AniruddhaLokare/Ani-API-Automation-Lab/actions/runs?per_page=1',
        { headers: { Accept: 'application/vnd.github+json' } });
      const data = await res.json();
      const run = (data.workflow_runs || [])[0];
      astraCache = { at: Date.now(), text: !run ? 'API Lab: no CI runs yet.'
        : run.status !== 'completed' ? `API Lab CI is ${run.status} right now…`
        : `API Lab latest CI: ${run.conclusion === 'success' ? 'passing ✓' : run.conclusion} (run #${run.run_number}).` };
    } catch {
      astraCache = { at: Date.now(), text: 'API Lab CI status is on GitHub Actions — see the Live Projects card.' };
    }
    return astraCache.text;
  }
  const astraDock = document.querySelector('#qaCrewDock .crewBot.astra');
  let astraSpokeAt = 0;
  astraDock?.addEventListener('mouseenter', async () => {
    if (Date.now() - astraSpokeAt < 30000) return;
    astraSpokeAt = Date.now();
    speak('Astra', await astraStatus(), 4200);
  });
  const astraAvatar = document.querySelector('.crew-avatar.astra .crew-bubble');
  document.querySelector('.crew-avatar.astra')?.addEventListener('mouseenter', async () => {
    if (astraAvatar) astraAvatar.innerHTML = '<b>Astra</b>' + await astraStatus();
  });

  // Ani: section tips while scrolling (throttled, only after first scroll).
  const tips = {
    about: '5.6 years, banking & telecom — and yes, I still read the trace first.',
    projects: 'These really run on GitHub Actions. Hit Run real tests — passphrase is in the hint.',
    experience: 'Playwright POM framework from scratch, ~30% less maintenance. Numbers inside.',
    characters: "That's us. We roam, we hunt bugs, we click through to our sections.",
    caseStudies: 'Challenge, framework, outcome — with HTML report evidence, not screenshots of hope.',
    skills: 'Playwright + TypeScript first, Selenium and UFT in the toolkit too.',
    contact: 'Like the framework? Imagine what it does for your regression suite. Let\'s talk.',
  };
  let lastTip = 0, scrolled = false;
  addEventListener('scroll', () => { scrolled = true; }, { once: true, passive: true });
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting || !scrolled) return;
      const tip = tips[entry.target.id];
      if (!tip || Date.now() - lastTip < 25000) return;
      lastTip = Date.now();
      speak('Ani', tip, 3400);
    });
  }, { threshold: 0.35 });
  Object.keys(tips).forEach((id) => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });
})();
