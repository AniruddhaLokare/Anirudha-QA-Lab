// Real test execution for both labs: passphrase modal -> POST trigger
// endpoint (Redis rate-limited backend) -> poll results endpoint for the
// actual GitHub Actions run status and test counts. The line animation is
// only a waiting state while the real workflow runs.
(() => {
  const modal = document.getElementById('passphraseModal');
  const cards = [...document.querySelectorAll('[data-real-card]')];
  if (!modal || !cards.length) return;
  const form = document.getElementById('passphraseForm');
  const input = document.getElementById('passphraseInput');
  const errorEl = document.getElementById('passphraseError');
  const cancelBtn = document.getElementById('passphraseCancel');
  const submitBtn = document.getElementById('passphraseSubmit');
  const titleEl = document.getElementById('passTitle');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let active = null; // card state currently using the modal

  function makeState(card) {
    return {
      card,
      btn: card.querySelector('[data-real-run-btn]'),
      statusEl: card.querySelector('[data-real-status]'),
      lines: [...card.querySelectorAll('[data-run-line]')],
      bar: card.querySelector('[data-run-bar]'),
      summary: card.querySelector('[data-run-summary]'),
      triggerUrl: card.dataset.triggerUrl,
      resultsUrl: card.dataset.resultsUrl,
      title: card.dataset.runTitle || 'Run real tests',
      summaryFallback: card.dataset.summaryFallback || '',
      polling: null,
      animTimer: null,
      triggeredAt: 0,
    };
  }

  function setStatus(st, html) { if (st.statusEl) st.statusEl.innerHTML = html; }

  function startWaitingAnimation(st) {
    st.lines.forEach((line) => {
      line.classList.remove('done');
      line.classList.add('running');
      const mark = line.querySelector('.run-mark');
      if (mark) mark.textContent = '◌';
    });
    if (st.summary) { st.summary.textContent = 'Real workflow running on GitHub Actions…'; st.summary.classList.remove('show'); }
    if (st.bar) st.bar.style.width = '35%';
    if (reduced) return;
    let pct = 35;
    st.animTimer = setInterval(() => {
      pct = Math.min(92, pct + 3);
      if (st.bar) st.bar.style.width = pct + '%';
    }, 4000);
  }

  function stopWaitingAnimation(st, passed) {
    if (st.animTimer) { clearInterval(st.animTimer); st.animTimer = null; }
    st.lines.forEach((line) => {
      line.classList.remove('running');
      if (passed) {
        line.classList.add('done');
        const mark = line.querySelector('.run-mark');
        if (mark) mark.textContent = '✓';
      }
    });
    if (st.bar) st.bar.style.width = passed ? '100%' : '0%';
  }

  function finish(st, html, passed, detail) {
    document.dispatchEvent(new CustomEvent('qa:real-run-complete', { detail: Object.assign({ passed, title: st.title }, detail || {}) }));
    if (st.polling) { clearInterval(st.polling); st.polling = null; }
    stopWaitingAnimation(st, passed);
    setStatus(st, html);
    st.btn.disabled = false;
    st.btn.textContent = '▶ Run real tests';
  }

  async function pollResults(st) {
    try {
      const res = await fetch(st.resultsUrl, { headers: { Accept: 'application/json' } });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 503) return finish(st, '⚠️ Execution service is not configured yet (missing server settings).', false);
        return; // transient: keep polling
      }
      const created = data.createdAt ? Date.parse(data.createdAt) : 0;
      const isNewRun = !st.triggeredAt || created >= st.triggeredAt - 15000;
      if (!isNewRun || data.status === 'queued' || data.status === 'waiting' || data.status === 'pending') {
        setStatus(st, '⏳ Queued on GitHub Actions…');
        return;
      }
      if (data.status !== 'completed') {
        setStatus(st, '▶ Running on GitHub Actions… (checking every 10s)');
        return;
      }
      const passed = data.conclusion === 'success';
      const counts = data.available
        ? `${data.passed}/${data.total} passed${data.failed ? ` · ${data.failed} failed` : ''}${data.skipped ? ` · ${data.skipped} skipped` : ''}`
        : (passed ? 'workflow passed' : `workflow ${data.conclusion || 'finished'}`);
      if (st.summary) {
        st.summary.textContent = data.available ? `${counts} · real run ✓` : st.summaryFallback;
        st.summary.classList.toggle('show', passed);
      }
      const link = data.htmlUrl ? ` · <a href="${data.htmlUrl}" target="_blank" rel="noopener noreferrer">view run ↗</a>` : '';
      finish(st, `${passed ? '✅' : '❌'} Real run #${data.runNumber || ''} ${passed ? 'passed' : data.conclusion} — ${counts}${link}`, passed, { counts, runNumber: data.runNumber });
    } catch {
      // network blip: keep polling
    }
  }

  function startPolling(st) {
    startWaitingAnimation(st);
    setStatus(st, '⏳ Queued on GitHub Actions…');
    pollResults(st);
    st.polling = setInterval(() => pollResults(st), 10000);
    setTimeout(() => {
      if (st.polling) finish(st, '⏱ Still running — check the CI status link above for the final result.', false);
    }, 10 * 60 * 1000);
  }

  cards.forEach((card) => {
    const st = makeState(card);
    if (!st.btn || !st.triggerUrl || !st.resultsUrl) return;
    st.btn.addEventListener('click', () => {
      active = st;
      if (titleEl) titleEl.textContent = st.title;
      errorEl.textContent = '';
      input.value = '';
      if (typeof modal.showModal === 'function') modal.showModal();
      else modal.setAttribute('open', '');
      input.focus();
    });
  });

  cancelBtn.addEventListener('click', () => modal.close());

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const st = active;
    if (!st) return;
    const passphrase = input.value;
    if (!passphrase) return;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Starting…';
    errorEl.textContent = '';
    try {
      st.triggeredAt = Date.now();
      const res = await fetch(st.triggerUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passphrase }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 202) {
        modal.close();
        st.btn.disabled = true;
        st.btn.textContent = 'Running…';
        startPolling(st);
      } else if (res.status === 401) {
        errorEl.textContent = 'Wrong passphrase — try again.';
        input.select();
      } else if (res.status === 409) {
        modal.close();
        st.btn.disabled = true;
        st.btn.textContent = 'Running…';
        st.triggeredAt = 0; // follow the already-active run
        startPolling(st);
        setStatus(st, '▶ A real execution is already running — following it…');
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
