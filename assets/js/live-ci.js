// Live GitHub Actions status for the two lab projects (real data, no simulation).
(() => {
  const projects = [
    { el: 'ciPlaywright', repo: 'AniruddhaLokare/Ani-Playwright-Automation-Lab' },
    { el: 'ciApi', repo: 'AniruddhaLokare/Ani-API-Automation-Lab' }
  ];
  const labels = { success: 'passing ✓', failure: 'failing ✗', cancelled: 'cancelled', timed_out: 'timed out', skipped: 'skipped' };

  async function load({ el, repo }) {
    const node = document.getElementById(el);
    if (!node) return;
    try {
      const res = await fetch(`https://api.github.com/repos/${repo}/actions/runs?per_page=1`,
        { headers: { Accept: 'application/vnd.github+json' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const run = (data.workflow_runs || [])[0];
      if (!run) { node.textContent = 'CI status: no runs yet'; return; }
      const state = run.status !== 'completed' ? 'running…' : (labels[run.conclusion] || run.conclusion || 'unknown');
      const when = run.run_started_at ? new Date(run.run_started_at).toLocaleDateString() : '';
      node.innerHTML = `Latest CI run: <strong>${state}</strong>${when ? ' · ' + when : ''} · <a href="${run.html_url}" target="_blank" rel="noopener noreferrer">view run ↗</a>`;
      node.classList.toggle('ci-ok', run.conclusion === 'success');
      node.classList.toggle('ci-bad', run.conclusion === 'failure');
    } catch {
      node.innerHTML = `CI status: <a href="https://github.com/${repo}/actions" target="_blank" rel="noopener noreferrer">view on GitHub Actions ↗</a>`;
    }
  }
  projects.forEach(load);
})();
