// Experience journey: Telecom -> Enterprise -> Next. Detail card shows top
// points first; "Show more" reveals every remaining highlight and the
// related impact achievements, so no existing data is lost.
window.addEventListener('DOMContentLoaded', () => {
  const d = window.PORTFOLIO_DATA;
  if (!d) return;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));

  const byDomain = domain => (d.experience || []).find(e =>
    e.domain.toLowerCase().includes(domain));
  const stops = [
    {
      key: 'telecom', icon: '📡', label: 'Telecom', meta: '2021 · UFT', years: '1.5 yrs',
      accent: 'telecom', entry: byDomain('telecom'),
      impact: ['100+ UFT cases', '3+ cases / sprint', 'Regression · PLT · E2E'],
      achievementIndexes: [4]
    },
    {
      key: 'enterprise', icon: '🏢', label: 'Enterprise', meta: '2023 · Playwright', years: '3+ yrs',
      accent: 'enterprise', entry: byDomain('enterprise'), domainLabel: 'Enterprise',
      impact: ['115+ test cases', '~30% less maintenance', '3+ modules'],
      achievementIndexes: [0, 1, 2, 3, 5, 6]
    }
  ].filter(stop => stop.entry);

  const journey = document.getElementById('experienceJourney');
  const detail = document.getElementById('experienceTimeline');
  if (!journey || !detail || !stops.length) return;

  journey.innerHTML = stops.map((stop, i) => `
    ${i ? '<span class="exp-journey-line" aria-hidden="true"></span>' : ''}
    <button type="button" class="exp-stop exp-stop--${stop.accent}" data-exp-stop="${stop.key}"
      aria-pressed="false" aria-controls="experienceDetailCard">
      <span class="exp-stop-icon" aria-hidden="true">${stop.icon}</span>
      <span class="exp-stop-label">${stop.label}</span>
      <span class="exp-stop-meta">${stop.meta}</span>
      <span class="exp-stop-years">${stop.years}</span>
    </button>`).join('') + `
    <span class="exp-journey-line exp-journey-line--next" aria-hidden="true"></span>
    <a class="exp-stop exp-stop--next" href="#contact" aria-label="Next stop: your team? Go to Contact">
      <span class="exp-stop-icon exp-stop-icon--ani" aria-hidden="true"><span class="exp-next-ani"><span class="crew-robot"><span class="crew-ant"></span><span class="crew-eye l"></span><span class="crew-eye r"></span><span class="crew-mouth"></span></span><span class="exp-next-crown">👑</span></span></span>
      <span class="exp-stop-label">Next</span>
      <span class="exp-stop-meta">Your team?</span>
    </a>`;

  const TOP_POINTS = 5;
  function render(stop) {
    const e = stop.entry;
    const top = e.highlights.slice(0, TOP_POINTS);
    const rest = e.highlights.slice(TOP_POINTS);
    const achievements = stop.achievementIndexes
      .map(i => (d.achievements || [])[i]).filter(Boolean);
    const extraCount = rest.length + achievements.length;
    detail.innerHTML = `
    <article class="exp-detail exp-detail--${stop.accent}" id="experienceDetailCard">
      <div class="exp-detail-head">
        <div>
          <h3>${esc(e.role)} · ${esc(e.company)}</h3>
          <div class="exp-detail-domain">${esc(stop.domainLabel || e.domain)} · ${esc(e.period)}</div>
        </div>
        <div class="exp-impact-pills" aria-label="Impact">
          ${stop.impact.map(x => `<span>${esc(x)}</span>`).join('')}
        </div>
      </div>
      <ul class="exp-points">${top.map(h => `<li>${esc(h)}</li>`).join('')}</ul>
      <div class="exp-tools">${e.tools.map(t => `<i>${esc(t)}</i>`).join('')}</div>
      ${extraCount ? `
      <div class="exp-more" id="experienceMore" hidden>
        ${rest.length ? `<ul class="exp-points">${rest.map(h => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
        ${achievements.length ? `<div class="exp-achievements">
          <b>Impact highlights</b>
          <ul class="exp-points">${achievements.map(a => `<li>${esc(a)}</li>`).join('')}</ul>
        </div>` : ''}
      </div>
      <button type="button" class="exp-more-btn" aria-expanded="false" aria-controls="experienceMore">
        Show more (${extraCount}) ↓
      </button>` : ''}
    </article>`;

    const moreBtn = detail.querySelector('.exp-more-btn');
    if (moreBtn) {
      moreBtn.addEventListener('click', () => {
        const more = detail.querySelector('#experienceMore');
        const open = more.hidden;
        more.hidden = !open;
        moreBtn.setAttribute('aria-expanded', String(open));
        moreBtn.textContent = open ? 'Show less ↑' : `Show more (${extraCount}) ↓`;
      });
    }
  }

  const buttons = [...journey.querySelectorAll('[data-exp-stop]')];
  function select(key, focus = false) {
    const stop = stops.find(s => s.key === key) || stops[stops.length - 1];
    buttons.forEach(btn => {
      const active = btn.dataset.expStop === stop.key;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
      if (active && focus) btn.focus();
    });
    render(stop);
  }
  buttons.forEach((btn, i) => {
    btn.addEventListener('click', () => select(btn.dataset.expStop));
    btn.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0
        : event.key === 'End' ? buttons.length - 1
        : (i + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
      select(buttons[next].dataset.expStop, true);
    });
  });
  select('enterprise'); // current role by default

  const ed = document.getElementById('educationMini');
  if (ed) (d.education || []).forEach(e => ed.insertAdjacentHTML('beforeend',
    `<div><b>${esc(e.qualification)} · ${esc(e.year)}</b><span>${esc(e.institute)} · ${esc(e.result)}</span></div>`));
});
