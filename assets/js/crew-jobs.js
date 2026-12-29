// Crew jobs: each member does real work on the page.
// Pixel announces real test results, Astra reports live API CI status,
// Hunter runs a bug-hunt game, Ani gives section tips while scrolling.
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
  astraDock?.addEventListener('click', async () => speak('Astra', await astraStatus(), 4200));
  const astraAvatar = document.querySelector('.crew-avatar.astra .crew-bubble');
  document.querySelector('.crew-avatar.astra')?.addEventListener('mouseenter', async () => {
    if (astraAvatar) astraAvatar.innerHTML = '<b>Astra</b>' + await astraStatus();
  });

  // Hunter: bug-hunt game — 3 bugs hide on the page, click to catch.
  const hunterDock = document.querySelector('#qaCrewDock .crewBot.hunter');
  let huntActive = false;
  hunterDock?.addEventListener('click', () => {
    const remaining = document.querySelectorAll('.hidden-bug').length;
    if (huntActive && remaining) { speak('Hunter', `${remaining} bug${remaining > 1 ? 's' : ''} still hiding — keep hunting!`, 3200); return; }
    huntActive = true;
    let found = 0;
    const spots = [
      { left: '8%', top: '22%' }, { left: '86%', top: '38%' }, { left: '45%', top: '78%' },
    ];
    spots.forEach((spot) => {
      const bug = document.createElement('button');
      bug.className = 'hidden-bug';
      bug.type = 'button';
      bug.textContent = '🐛';
      bug.setAttribute('aria-label', 'Hidden bug — click to catch');
      bug.style.left = spot.left;
      bug.style.top = spot.top;
      bug.addEventListener('click', () => {
        bug.remove();
        found += 1;
        speak('Hunter', found < 3 ? `Bug caught! ${found}/3 — ${3 - found} to go.` : 'All 3 bugs caught! Quality gate passed ✓', 3600);
        if (found === 3) huntActive = false;
      });
      document.body.appendChild(bug);
    });
    speak('Hunter', 'I hid 3 bugs on this page. Find and click them!', 3800);
  });

  // Ani: section tips while scrolling (throttled, only after first scroll).
  const tips = {
    about: "That's my story — 5.6 years across banking & telecom.",
    projects: 'These projects really run — hit Run real tests and watch.',
    experience: 'Experience & impact — the numbers behind the work.',
    characters: "That's us, the QA crew. Click anyone!",
    caseStudies: 'Case studies: challenge, framework, measurable outcome.',
    skills: 'My automation toolkit — Playwright first.',
    contact: "Like what you see? Let's talk.",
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
