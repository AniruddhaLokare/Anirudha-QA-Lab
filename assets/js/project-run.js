// Animated preview of the real lab test suites. This is a simulation of the
// run only — actual CI status is fetched live by live-ci.js.
(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('[data-run-card]').forEach((card) => {
    const btn = card.querySelector('[data-run-btn]');
    const lines = [...card.querySelectorAll('[data-run-line]')];
    const bar = card.querySelector('[data-run-bar]');
    const summary = card.querySelector('[data-run-summary]');
    if (!btn || !lines.length) return;
    const summaryText = summary ? summary.textContent : '';
    let running = false;

    function reset() {
      lines.forEach((line) => {
        line.classList.remove('done', 'running');
        const mark = line.querySelector('.run-mark');
        if (mark) mark.textContent = '○';
      });
      if (bar) bar.style.width = '0%';
      if (summary) summary.classList.remove('show');
    }

    function finish() {
      if (summary) {
        summary.textContent = summaryText + ' · all passing ✓';
        summary.classList.add('show');
      }
      btn.disabled = false;
      btn.textContent = '▶ Run again';
      running = false;
    }

    btn.addEventListener('click', () => {
      if (running) return;
      running = true;
      btn.disabled = true;
      btn.textContent = 'Running…';
      reset();

      if (reduced) {
        lines.forEach((line) => {
          line.classList.add('done');
          const mark = line.querySelector('.run-mark');
          if (mark) mark.textContent = '✓';
        });
        if (bar) bar.style.width = '100%';
        finish();
        return;
      }

      lines.forEach((line, i) => {
        setTimeout(() => {
          line.classList.add('running');
          const mark = line.querySelector('.run-mark');
          if (mark) mark.textContent = '◌';
        }, i * 550);
        setTimeout(() => {
          line.classList.remove('running');
          line.classList.add('done');
          const mark = line.querySelector('.run-mark');
          if (mark) mark.textContent = '✓';
          if (bar) bar.style.width = Math.round(((i + 1) / lines.length) * 100) + '%';
          if (i === lines.length - 1) finish();
        }, i * 550 + 450);
      });
    });
  });
})();
