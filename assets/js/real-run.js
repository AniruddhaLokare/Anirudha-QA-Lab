// Real Playwright execution: passphrase modal -> POST /api/trigger-playwright
// (Redis rate-limited backend) -> poll /api/playwright-results for the actual
// GitHub Actions run status and test counts. The line animation is only a
// waiting state while the real workflow runs.
(() => {
  const card = document.querySelector('[data-real-card]');
  const modal = document.getElementById('passphraseModal');
  if (!card || !modal) return;
  const btn = card.querySelector('[data-real-run-btn]');
  const statusEl = card.querySelector('[data-real-status]');
  const lines = [...card.querySelectorAll('[data-run-line]')];
  const bar = card.querySelector('[data-run-bar]');
  const summary = card.querySelector('[data-run-summary]');
  const form = document.getElementById('passphraseForm');
  const input = document.getElementById('passphraseInput');
  const errorEl = document.getElementById('passphraseError');
  const cancelBtn = document.getElementById('passphraseCancel');
  const submitBtn = document.getElementById('passphraseSubmit');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let polling = null;
  let animTimer = null;
  let triggeredAt = 0;

  function setStatus(html) { if (statusEl) statusEl.innerHTML = html; }

  function startWaitingAnimation() {
    lines.forEach((line) => {
      line.classList.remove('done');
      line.classList.add('running');
      const mark = line.querySelector('.run-mark');
      if (mark) mark.textContent = '◌';
    });
    if (summary) { summary.textContent = 'Real workflow running on GitHub Actions…'; summary.classList.remove('show'); }
    if (bar) bar.style.width = '35%';
    if (reduced) return;
    let pct = 35;
    animTimer = setInterval(() => {
      pct = Math.min(92, pct + 3);
      if (bar) bar.style.width = pct + '%';
    }, 4000);
  }

  function stopWaitingAnimation(passed) {
    if (animTimer) { clearInterval(animTimer); animTimer = null; }
    lines.forEach((line) => {
      line.classList.remove('running');
      if (passed) {
        line.classList.add('done');
        const mark = line.querySelector('.run-mark');
        if (mark) mark.textContent = '✓';
      }
    });
    if (bar) bar.style.width = passed ? '100%' : '0%';
  }

  function finish(html, passed) {
    if (polling) { clearInterval(polling); polling = null; }
    stopWaitingAnimation(passed);
    setStatus(html);
    btn.disabled = false;
    btn.textContent = '▶ Run real tests';
  }

  async function pollResults() {
    try {
      const res = await fetch('/api/playwright-results', { headers: { Accept: 'application/json' } });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 503) return finish('⚠️ Execution service is not configured yet (missing server settings).', false);
        return; // transient: keep polling
      }
      const created = data.createdAt ? Date.parse(data.createdAt) : 0;
      const isNewRun = !triggeredAt || created >= triggeredAt - 15000;
      if (!isNewRun || data.status === 'queued' || data.status === 'waiting' || data.status === 'pending') {
        setStatus('⏳ Queued on GitHub Actions…');
        return;
      }
      if (data.status !== 'completed') {
        setStatus('▶ Running on GitHub Actions… (checking every 10s)');
        return;
      }
      const passed = data.conclusion === 'success';
      const counts = data.available
        ? `${data.passed}/${data.total} passed${data.failed ? ` · ${data.failed} failed` : ''}${data.skipped ? ` · ${data.skipped} skipped` : ''}`
        : (passed ? 'workflow passed' : `workflow ${data.conclusion || 'finished'}`);
      if (summary) {
        summary.textContent = data.available ? `${counts} · real run ✓` : '7 tests × 2 browsers';
        summary.classList.toggle('show', passed);
      }
      const link = data.htmlUrl ? ` · <a href="${data.htmlUrl}" target="_blank" rel="noopener noreferrer">view run ↗</a>` : '';
      finish(`${passed ? '✅' : '❌'} Real run #${data.runNumber || ''} ${passed ? 'passed' : data.conclusion} — ${counts}${link}`, passed);
    } catch {
      // network blip: keep polling
    }
  }

  function startPolling() {
    startWaitingAnimation();
    setStatus('⏳ Queued on GitHub Actions…');
    pollResults();
    polling = setInterval(pollResults, 10000);
    setTimeout(() => {
      if (polling) finish('⏱ Still running — check the CI status link above for the final result.', false);
    }, 10 * 60 * 1000);
  }

  btn.addEventListener('click', () => {
    errorEl.textContent = '';
    input.value = '';
    if (typeof modal.showModal === 'function') modal.showModal();
    else modal.setAttribute('open', '');
    input.focus();
  });
  cancelBtn.addEventListener('click', () => modal.close());

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const passphrase = input.value;
    if (!passphrase) return;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Starting…';
    errorEl.textContent = '';
    try {
      triggeredAt = Date.now();
      const res = await fetch('/api/trigger-playwright', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passphrase }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 202) {
        modal.close();
        btn.disabled = true;
        btn.textContent = 'Running…';
        startPolling();
      } else if (res.status === 401) {
        errorEl.textContent = 'Wrong passphrase — try again.';
        input.select();
      } else if (res.status === 409) {
        modal.close();
        btn.disabled = true;
        btn.textContent = 'Running…';
        triggeredAt = 0; // follow the already-active run
        startPolling();
        setStatus('▶ A real execution is already running — following it…');
      } else if (res.status === 429) {
        errorEl.textContent = data.error || 'Rate limit reached — please wait and try again.';
      } else if (res.status === 503) {
        errorEl.textContent = 'Execution service is not configured yet (missing server settings).';
      } else {
        errorEl.textContent = data.error || 'Could not start the workflow. Please try again.';
      }
    } catch {
      errorEl.textContent = 'Network error — please try again.';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = '▶ Run tests';
    }
  });
})();
