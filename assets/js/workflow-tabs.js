/* Compact, keyboard-accessible QA workflow explorer. Uses existing portfolio data. */
(() => {
 const tabs=[...document.querySelectorAll('[data-workflow]')];
 const panels={framework:document.getElementById('panelFramework'),defects:document.getElementById('panelDefects'),simulation:document.getElementById('panelSimulation')};
 const descriptions={
  architecture:[
   'Define positive, negative and end-to-end scenarios that cover critical user journeys.',
   'Keep reusable page interactions separate from test assertions and business flows.',
   'Execute reliable automated checks with Playwright and Selenium as appropriate.',
   'Validate UI behavior alongside service responses and database state where applicable.',
   'Manage input variations and reusable datasets for repeatable test execution.',
   'Run automated regression checks within continuous integration pipelines.',
   'Review execution summaries, logs and evidence to investigate failures.'
  ],
  defects:[
   'A potential issue is discovered during exploratory or automated testing.',
   'Investigate impact, environment and likely causes before reporting.',
   'Reproduce the behavior consistently and capture evidence.',
   'Create a defect record with steps, expected/actual behavior and severity.',
   'The development team implements and reviews the correction.',
   'QA verifies the fix using the original reproduction steps.',
   'Run related regression checks to detect unintended side effects.',
   'Close the defect once verification and required checks succeed.'
  ]
 };
 const arch=document.getElementById('architecture');
 const bugs=document.getElementById('bugline');
 const archLabels=[...arch.querySelectorAll('.node')].map(n=>n.textContent.trim());
 const bugLabels=[...bugs.querySelectorAll('.bug')].map(n=>n.textContent.trim());
 function makeSteps(container,labels,type){
  container.innerHTML='';
  labels.forEach((label,i)=>{
   const button=document.createElement('button');button.type='button';
   button.className='workflow-step'+(i===0?' selected':'');
   button.setAttribute('aria-pressed',String(i===0));
   button.innerHTML='<span class="workflow-number">'+String(i+1).padStart(2,'0')+'</span><span class="workflow-name"></span><span class="workflow-chevron">›</span>';
   button.querySelector('.workflow-name').textContent=label;
   button.addEventListener('click',()=>selectStep(container,labels,type,i));
   container.appendChild(button);
  });
  selectStep(container,labels,type,0);
 }
 function selectStep(container,labels,type,index){
  [...container.children].forEach((b,i)=>{b.classList.toggle('selected',i===index);b.setAttribute('aria-pressed',String(i===index));});
  const detail=document.getElementById(type==='architecture'?'architectureDetail':'defectDetail');
  const detailText=descriptions[type][index] || 'This step supports a consistent, auditable QA process.';
  detail.innerHTML='<span class="workflow-detail-label">STEP '+String(index+1).padStart(2,'0')+' / '+String(labels.length).padStart(2,'0')+'</span><h3></h3><p></p><div class="workflow-detail-foot">'+(type==='architecture'?'⚙️ Automation engineering':'🐞 Defect management')+'</div>';
  detail.querySelector('h3').textContent=labels[index];detail.querySelector('p').textContent=detailText;
 }
 function activate(name,focus=false){
  tabs.forEach(t=>{const active=t.dataset.workflow===name;t.classList.toggle('active',active);t.setAttribute('aria-selected',String(active));t.tabIndex=active?0:-1;if(active&&focus)t.focus();});
  Object.entries(panels).forEach(([key,panel])=>panel.hidden=key!==name);
 }
 tabs.forEach((tab,i)=>{
  tab.addEventListener('click',()=>activate(tab.dataset.workflow));
  tab.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const delta=e.key==='ArrowRight'?1:-1;activate(tabs[(i+delta+tabs.length)%tabs.length].dataset.workflow,true);}});
 });
 makeSteps(arch,archLabels,'architecture');makeSteps(bugs,bugLabels,'defects');
 activate('framework');
 window.showQaWorkflowTab=activate;
})();
