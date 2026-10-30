/* Interactive portfolio simulation — no network requests or remote test execution. */
(() => {
  const host = document.querySelector('#playwrightLab');
  if (!host) return;
  const $ = id => host.querySelector('#' + id);
  const scenarios = ['Valid login', 'Invalid login', 'Locked-out user', 'Product price sorting', 'Cart add / remove', 'End-to-end checkout', 'Checkout field validation'];
  let timer = null;
  const buttons = [$('pwRun'), $('pwFail'), $('pwReset')];
  function counts(total, passed, failed, skipped) {
    $('pwTotal').textContent = total; $('pwPassed').textContent = passed;
    $('pwFailed').textContent = failed; $('pwSkipped').textContent = skipped;
  }
  function reset() {
    if (timer) clearInterval(timer);
    timer = null; buttons.forEach(b => b.disabled = false);
    counts(14, 14, 0, 0); $('pwProgress').style.width = '100%';
    $('pwConsole').textContent = '> Ready. Select an execution mode to explore the framework.\n> These controls replay illustrative results; they do not run remote tests.';
  }
  function simulate(failure) {
    if (timer) clearInterval(timer);
    buttons.forEach((b, i) => b.disabled = i !== 2);
    const events = failure
      ? ['[chromium] DEMO: Product price validation — FAIL (expected $999.99; actual $29.99)', '[chromium] DEMO: Discount coupon validation — SKIPPED']
      : ['[chromium] ' + scenarios[0], '[firefox] ' + scenarios[0], ...scenarios.slice(1).flatMap(name => ['[chromium] ' + name, '[firefox] ' + name])];
    let index = 0;
    counts(failure ? 2 : 14, 0, 0, 0);
    $('pwProgress').style.width = '0%';
    $('pwConsole').textContent = '> ' + (failure ? 'Intentional failure demo' : 'Standard regression demo') + ' — SIMULATED\n';
    timer = setInterval(() => {
      if (index < events.length) {
        $('pwConsole').textContent += (failure ? (index === 0 ? '✗ ' : '○ ') : '✓ ') + events[index] + '\n';
        index++;
        counts(failure ? 2 : 14, failure ? 0 : index, failure && index >= 1 ? 1 : 0, failure && index >= 2 ? 1 : 0);
        $('pwProgress').style.width = Math.round(100 * index / events.length) + '%';
        $('pwConsole').scrollTop = $('pwConsole').scrollHeight;
      } else {
        clearInterval(timer); timer = null;
        $('pwConsole').textContent += failure ? '> Demo complete: 1 failed · 1 skipped (intentional)\n' : '> Demo complete: 14 passed · 0 failed\n';
        buttons.forEach(b => b.disabled = false);
      }
    }, failure ? 850 : 240);
  }
  $('pwRun').addEventListener('click', () => simulate(false));
  $('pwFail').addEventListener('click', () => simulate(true));
  $('pwReset').addEventListener('click', reset);
})();
