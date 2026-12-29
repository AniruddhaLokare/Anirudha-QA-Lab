// Renders editable content from content/data.js into the page.
(() => {
  const d = window.PORTFOLIO_DATA;
  if (!d) return;
  const $ = s => document.querySelector(s);
  const set = (sel, text) => { const el = $(sel); if (el) el.textContent = text; };

  set('#role', d.profile.role);
  set('#tagline', d.profile.tagline);
  set('#intro', d.profile.intro);
  set('#navStatus', d.profile.availability);
  set('#availability', d.profile.availability);
  set('#footerName', d.profile.name);
  set('#year', String(new Date().getFullYear()));

  const heroSkills = $('#heroSkills');
  if (heroSkills) heroSkills.innerHTML = d.heroSkills.map(x => `<span class="chip">${x}</span>`).join('');

  const stats = $('#stats');
  const statIcons = ['🚀', '✅', '⚡', '🛰️'];
  if (stats) stats.innerHTML = d.stats.map((x, i) =>
    `<div class="card stat stat-${i}"><span class="stat-icon" aria-hidden="true">${statIcons[i % statIcons.length]}</span><strong>${x.value}</strong><div>${x.label}</div></div>`).join('');

  const skillGroups = $('#skillGroups');
  const skillAccents = ['automation', 'languages', 'cicd', 'tools'];
  if (skillGroups) skillGroups.innerHTML = Object.entries(d.skills).map(([k, v], i) =>
    `<article class="card skill-card skill-card--${skillAccents[i] || 'tools'}"><h3>${k}</h3><ul class="skill-list">${v.map(x => `<li>${x}</li>`).join('')}</ul></article>`).join('');

  const linkedin = $('#linkedin'); if (linkedin) linkedin.href = d.profile.linkedin;
  const github = $('#github');
  if (github) { if (d.profile.github && d.profile.github !== '#') github.href = d.profile.github; else github.remove(); }
  const email = $('#email');
  if (email) { email.href = 'mailto:' + d.profile.email; email.textContent = 'Email'; }
  for (const sel of ['#resume', '#navResume', '#heroResume']) {
    const el = $(sel);
    if (el) { el.href = d.profile.resume; el.setAttribute('download', 'Aniruddha_Lokare_Resume.pdf'); }
  }

  const observer = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) e.target.classList.add('show');
  }), { threshold: .12 });
  document.querySelectorAll('.reveal').forEach(e => observer.observe(e));
})();
