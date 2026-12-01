const d=window.PORTFOLIO_DATA;
const $=s=>document.querySelector(s);
$('#name').innerHTML=d.profile.name.replace(' ',' <span>')+'</span>';
$('#role').textContent=d.profile.role;$('#tagline').textContent=d.profile.tagline;$('#intro').textContent=d.profile.intro;$('#navStatus').textContent=d.profile.availability;$('#availability').textContent=d.profile.availability;$('#footerName').textContent=d.profile.name;$('#year').textContent=new Date().getFullYear();
$('#heroSkills').innerHTML=d.heroSkills.map(x=>`<span class="chip">${x}</span>`).join('');
$('#stats').innerHTML=d.stats.map(x=>`<div class="card stat"><strong>${x.value}</strong><div>${x.label}</div></div>`).join('');
$('#skillGroups').innerHTML=Object.entries(d.skills).map(([k,v])=>`<div class="card dashcard"><div class="kicker">${k.toUpperCase()}</div><div class="tags" style="margin-top:18px">${v.map(x=>`<span class="tag">${x}</span>`).join('')}</div></div>`).join('');

$('#pipeline').innerHTML=(d.pipeline||[]).map((x,i)=>{const name=typeof x==='string'?x:x.name;const icons=['◈','⚙','UI','API','✓','▤','●'];const icon=typeof x==='string'?icons[i%icons.length]:(x.icon||icons[i%icons.length]);return `<div class="card stage" data-stage="${i}"><div class="icon">${icon}</div><small>${name}</small></div>`}).join('');
$('#projectsGrid').innerHTML=(d.projects||[]).map(p=>`<article class="card project"><div class="type">${p.type||'QA AUTOMATION CASE'}</div><h3>${p.title}</h3><div class="tags">${(p.stack||[]).map(x=>`<span class="tag">${x}</span>`).join('')}</div><p>${p.description||''}</p>${p.result?`<div class="project-result"><span>IMPACT</span>${p.result}</div>`:''}${p.highlights?`<ul>${p.highlights.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}${p.link&&p.link!=='#'?`<a class="btn project-btn" href="${p.link}" target="_blank" rel="noreferrer">VIEW PROJECT ↗</a>`:''}</article>`).join('');
$('#architecture').innerHTML=(d.framework||['TEST SCENARIOS','PAGE OBJECT MODEL','PLAYWRIGHT / SELENIUM','API + SQL VALIDATION','TEST DATA','CI/CD PIPELINE','ALLURE REPORT']).map((x,i)=>`${i?'<div class="arrow">↓</div>':''}<div class="node">${x}</div>`).join('');
$('#bugline').innerHTML=d.bugLifecycle.map((x,i)=>`<div class="bug ${i===d.bugLifecycle.length-1?'done':''}">${x}</div>`).join('');
$('#linkedin').href=d.profile.linkedin;const github=$('#github');if(d.profile.github && d.profile.github!=='#'){github.href=d.profile.github}else{github.remove();}$('#email').href='mailto:'+d.profile.email;$('#email').textContent='Email';$('#resume').href=d.profile.resume;$('#resume').setAttribute('download','Aniruddha_Lokare_Resume.pdf');
function runTests(){const box=$('#testResults');box.innerHTML='';d.portfolioTests.forEach((t,i)=>{const row=document.createElement('div');row.className='testline';row.innerHTML=`<span class="check">○</span><span>test("${t}")</span><span style="margin-left:auto;color:var(--muted)">pending</span>`;box.appendChild(row);setTimeout(()=>{row.innerHTML=`<span class="check">✓</span><span>test("${t}")</span><span style="margin-left:auto;color:var(--green)">PASS</span>`},500+i*350)});setTimeout(()=>{const final=document.createElement('div');final.style.cssText='margin-top:20px;color:var(--green);font:12px ui-monospace,monospace';final.textContent=`${d.portfolioTests.length} passed · 0 failed · QUALITY STATUS: PASS`;box.appendChild(final)},700+d.portfolioTests.length*350)}

let portfolioTransitionActive = false;

function launchRealPortfolioTests() {
  const target = document.querySelector('#playwrightLab');

  if (!target || portfolioTransitionActive) return;

  portfolioTransitionActive = true;

  const start = window.scrollY;
  const offset = 90;
  const destination = Math.max(
    0,
    target.getBoundingClientRect().top + start - offset
  );

  const distance = destination - start;

  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  const duration = reducedMotion ? 0 : 1800;
  const startTime = performance.now();

  function animateScroll(currentTime) {
    const progress = duration === 0
      ? 1
      : Math.min((currentTime - startTime) / duration, 1);

    const ease = progress < 0.5
      ? 4 * progress * progress * progress
      : 1 - Math.pow(-2 * progress + 2, 3) / 2;

    window.scrollTo({
      top: start + distance * ease,
      behavior: 'instant'
    });

    if (progress < 1) {
      requestAnimationFrame(animateScroll);
    } else {
      if (!reducedMotion) {
        target.animate(
          [
            { opacity: 0.75 },
            { opacity: 1 }
          ],
          {
            duration: 500,
            easing: 'ease-out'
          }
        );
      }

      setTimeout(() => {
        portfolioTransitionActive = false;
        document.querySelector('#pwRun')?.click();
      }, reducedMotion ? 0 : 600);
    }
  }

  requestAnimationFrame(animateScroll);
}

$('#runTests').onclick = launchRealPortfolioTests;

if ($('#runTests2')) {
  $('#runTests2').onclick = launchRealPortfolioTests;
}

const observer=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.classList.add('show')}),{threshold:.12});document.querySelectorAll('.reveal').forEach(e=>observer.observe(e));
setInterval(()=>{const stages=[...document.querySelectorAll('.stage')];if(!stages.length)return;stages.forEach(x=>x.classList.remove('active'));stages[Math.floor(Date.now()/1200)%stages.length].classList.add('active')},1200);
