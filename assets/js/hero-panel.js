// Hero code panel: subtle typing reveal + sequential CI pipeline.
// Static when the user prefers reduced motion.
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var code = document.getElementById('heroCode');
  var steps = Array.prototype.slice.call(document.querySelectorAll('.pipe-step[data-step]'));
  if (reduced || !code) return;

  // Typing: reveal the code character by character, preserving markup
  // by fading lines in one at a time (keeps syntax colours intact).
  var lines = code.innerHTML.split('\n');
  code.innerHTML = lines.map(function (l) {
    return '<span class="code-line">' + (l || ' ') + '</span>';
  }).join('\n');
  var lineEls = code.querySelectorAll('.code-line');
  lineEls.forEach(function (el, i) {
    el.style.opacity = '0';
    setTimeout(function () {
      el.style.transition = 'opacity .45s ease';
      el.style.opacity = '1';
    }, 350 + i * 420);
  });

  // Pipeline: light steps up sequentially, then settle.
  var labels = ['✓ Build', '✓ Test', 'Deploy…', 'Report'];
  steps.forEach(function (s) { s.className = 'pipe-step pipe-pending'; });
  steps.forEach(function (s, i) {
    setTimeout(function () {
      s.textContent = labels[i].replace('✓ ', '').replace('…', '…');
      s.className = 'pipe-step pipe-active';
      setTimeout(function () {
        if (i < 2) { s.textContent = '✓ ' + labels[i].replace('✓ ', ''); s.className = 'pipe-step pipe-done'; }
        if (i === 2) { s.textContent = 'Deploy…'; }
      }, 650);
    }, 900 + i * 800);
  });
})();
