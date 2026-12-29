(()=>{
 const ani=document.getElementById('aniLead'),bubble=document.getElementById('crewSpeech'),
       bn=document.getElementById('crewSpeechName'),bt=document.getElementById('crewSpeechText');
 if(!ani)return;

 // IMPORTANT: locate the ORIGINAL v3 Astra/Hunter/Pixel instead of creating replacements.
 function findCrew(name){
   const index={Astra:0,Hunter:1,Pixel:2}[name];
   return document.querySelector('#qaCrewDock .crewBot[data-bot="'+name+'"]') || document.querySelectorAll('#characters .character .char')[index] || null;
 }
 const crew={Ani:ani,Astra:findCrew('Astra'),Hunter:findCrew('Hunter'),Pixel:findCrew('Pixel')};

 // Free-roaming crew: members wander the whole page and stay where they
 // land — no home spot to return to.
 Object.values(crew).forEach(e=>{if(e)e.classList.add('crew-free')});
 const offsets={Ani:{x:0,y:0},Astra:{x:0,y:0},Hunter:{x:0,y:0},Pixel:{x:0,y:0}};
 const spots={}; // desired viewport position per member
 const dock=document.getElementById('qaCrewDock');
 function dockScale(){
   if(!dock||!dock.offsetWidth)return 1;
   return dock.getBoundingClientRect().width/dock.offsetWidth||1;
 }
 function pickSpot(who){
   const e=crew[who],r=e.getBoundingClientRect(),w=r.width||48,h=r.height||64;
   const mobile=innerWidth<=760;
   let best=null;
   for(let i=0;i<10;i++){
     const leftSide=Math.random()<0.5;
     const x=leftSide?10+Math.random()*54:innerWidth-w-10-Math.random()*54;
     let y;
     if(mobile){ y=innerHeight-h-44-Math.random()*110; }
     else{ y=96+Math.random()*Math.max(60,innerHeight-h-190); }
     // Keep clear of the eye toggle (bottom-right corner).
     if(!leftSide&&y>innerHeight-h-118)y=innerHeight-h-118-Math.random()*60;
     const cand={x:Math.max(6,Math.min(innerWidth-w-6,x)),y:Math.max(84,Math.min(innerHeight-h-8,y))};
     const clash=Object.entries(spots).some(([n,sp])=>n!==who&&Math.abs(sp.x-cand.x)<86&&Math.abs(sp.y-cand.y)<96);
     best=cand;
     if(!clash)break;
   }
   return best;
 }
 function moveTo(who,spot){
   const e=crew[who];if(!e||reducedMotion)return;
   spot=spot||pickSpot(who);spots[who]=spot;
   const r=e.getBoundingClientRect(),off=offsets[who];
   const naturalLeft=r.left-off.x*(who==='Ani'?1:dockScale());
   const naturalTop=r.top-off.y*(who==='Ani'?1:dockScale());
   const scale=who==='Ani'?1:dockScale();
   off.x=(spot.x-naturalLeft)/scale;
   off.y=(spot.y-naturalTop)/scale;
   e.classList.add('crew-roaming');
   e.style.transform=`translate(${off.x}px,${off.y}px)`;
   setTimeout(()=>e.classList.remove('crew-roaming'),1600);
 }
 let resizeTimer=0;
 addEventListener('resize',()=>{
   clearTimeout(resizeTimer);
   resizeTimer=setTimeout(()=>{
     Object.keys(spots).forEach(who=>{
       const e=crew[who];if(!e)return;
       const r=e.getBoundingClientRect();
       const spot={x:Math.max(6,Math.min(innerWidth-r.width-6,spots[who].x)),
                   y:Math.max(84,Math.min(innerHeight-r.height-8,spots[who].y))};
       e.classList.add('crew-no-transition');
       moveTo(who,spot);
       requestAnimationFrame(()=>e.classList.remove('crew-no-transition'));
     });
   },200);
 });

 let hide=0,busy=false,ambient=0,hovering=false;
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
 Object.values(crew).forEach(el=>{
   if(!el)return;
   el.addEventListener('mouseenter',()=>hovering=true);
   el.addEventListener('mouseleave',()=>hovering=false);
   el.addEventListener('focus',()=>hovering=true);
   el.addEventListener('blur',()=>hovering=false);
 });
 window.qaCrewSpeak=(who,msg,ms=3000)=>{busy=true;clearTimeout(ambient);anchorBubble(who,msg,ms);clearTimeout(window.qaCrewResumeTimer);window.qaCrewResumeTimer=setTimeout(()=>{busy=false;schedule()},ms+300)};
 const wait=n=>new Promise(r=>setTimeout(r,n));

 function anchorBubble(who,msg,ms=2600){
   const e=crew[who]||ani,r=e.getBoundingClientRect();
   bn.textContent=who.toUpperCase();bt.textContent=msg;
   const color=who==='Astra'?'#a383ff':who==='Hunter'?'#ffc05d':who==='Pixel'?'#59ff9a':'#59e8ff';
   bubble.style.setProperty('--bubble-color',color);
   bubble.style.borderColor=color;
   // Measure the bubble first, then center it over the active speaker.
   bubble.style.visibility='hidden';bubble.classList.add('show');
   const br=bubble.getBoundingClientRect(), center=r.left+r.width/2;
   let left=center-br.width/2;
   left=Math.max(10,Math.min(innerWidth-br.width-10,left));
   let top=r.top-br.height-18;
   // If there is not enough room above, place it to the upper side of the speaker.
   if(top<10) top=Math.min(innerHeight-br.height-10,r.bottom+12);
   const tail=Math.max(14,Math.min(br.width-22,center-left-6));
   bubble.style.left=left+'px';bubble.style.top=top+'px';bubble.style.setProperty('--tail',tail+'px');
   bubble.style.visibility='visible';
   clearTimeout(hide);hide=setTimeout(()=>bubble.classList.remove('show'),ms);
 }
 function aniMove(){ moveTo('Ani'); }
 function nudge(who){
   const e=crew[who];if(!e||reducedMotion)return;
   e.classList.add('crew-hop');
   setTimeout(()=>e.classList.remove('crew-hop'),650);
 }
 // Free roaming: walk to a new edge spot anywhere on the page, report
 // from there, and stay — the next roam starts from wherever they are.
 async function roam(who,msg){
   const e=crew[who];if(!e)return;
   if(reducedMotion){anchorBubble(who,msg,2600);await wait(2700);return}
   moveTo(who);
   await wait(1650);
   anchorBubble(who,msg,3000);
   await wait(3150);
 }
 function think(msg){ani.classList.add('think');anchorBubble('Ani',msg,2300);setTimeout(()=>ani.classList.remove('think'),2500)}
 async function exchange(a,am,b,bm){
   moveTo(a);await wait(1650);anchorBubble(a,am,2300);await wait(2450);
   moveTo(b);await wait(1650);anchorBubble(b,bm,2400);await wait(2550);
 }
 function schedule(){
   clearTimeout(ambient);ambient=setTimeout(async()=>{
     if(!busy && !hovering && !document.hidden && !document.body.classList.contains('crew-hidden')){
       const scenes=[
        ()=>roam('Hunter','Patrolling the checkout flow… POM keeps this maintainable, no spaghetti selectors.'),
        ()=>roam('Astra','Booking API check: POST, GET, PUT, DELETE — all 10 tests accounted for.'),
        ()=>exchange('Ani','Pixel, CI status?','Pixel','GitHub Actions green. 7 UI tests × Chromium + Firefox = 14 executions.'),
        ()=>roam('Pixel','Just watched the pipeline. HTML report attached — evidence, not vibes.'),
        ()=>exchange('Hunter','A test failed. Panic?','Ani','Never. Trace, video and screenshot are retained on failure. Read the trace.'),
        ()=>roam('Astra','Negative cases covered: invalid booking ID, bad auth. APIs lie; assertions don\'t.'),
        ()=>exchange('Pixel','TypeScript caught a typo before runtime again.','Ani','That is why the framework is typed end to end.'),
        async()=>{think('Reviewing coverage and risk before the next execution...');await wait(2500);anchorBubble('Hunter','Login, sorting, cart, checkout — SauceDemo suite is tight.',2200)},
        ()=>roam('Ani','Framework from scratch, 3+ modules, ~30% less maintenance. Worth the walk.'),
        ()=>exchange('Astra','Auth token generated, booking created, cleaned up in finally.','Hunter','Isolated test data. No flaky leftovers on my watch.')
       ];
       await scenes[Math.floor(Math.random()*scenes.length)]();
     }
     schedule();
   },9000+Math.random()*6000)
 }
 schedule();
 setTimeout(()=>anchorBubble('Ani',"I'm Ani, Lead QA. We roam this whole page hunting bugs — click any of us to jump to our section.",3800),900);
 // Scatter across the page shortly after load, one member at a time.
 if(!reducedMotion){
   ['Hunter','Astra','Pixel','Ani'].forEach((who,i)=>{
     setTimeout(()=>{
       if(!hovering&&!document.hidden&&!document.body.classList.contains('crew-hidden'))moveTo(who);
     },2600+i*2400);
   });
 }

 // Automation Lab uses the original crew visually; no duplicate crew is created.
 const lab=document.getElementById('labRun');
 lab?.addEventListener('click',async()=>{
   if(busy)return;busy=true;clearTimeout(ambient);
   aniMove();await wait(1650);anchorBubble('Ani','Team, begin with requirements and risk analysis.',2300);
   await wait(2400);nudge('Astra');anchorBubble('Astra','I will prepare the UI automation and reusable checks.',2200);
   await wait(2350);nudge('Hunter');anchorBubble('Hunter','I will validate API behavior and investigate failures.',2200);
   await wait(2350);nudge('Pixel');anchorBubble('Pixel','I will monitor CI/CD, regression and reporting.',2200);
   await wait(2350);think('I will keep the quality gate blocked until defect verification and retest are complete.');
   await wait(2700);busy=false;schedule();
 });

 const portfolioRun=document.getElementById('runTests');
 portfolioRun?.addEventListener('click',()=>{
   busy=true;clearTimeout(ambient);aniMove();
   setTimeout(()=>anchorBubble('Ani','Astra, start the automated portfolio checks.'),1100);
   setTimeout(()=>{nudge('Astra');anchorBubble('Astra','Automation started. I am validating the UI flow.')},3600);
   setTimeout(()=>{nudge('Hunter');anchorBubble('Hunter','I found a failure. Reproducing it and collecting evidence.')},6500);
   setTimeout(()=>think('Failure confirmed. Quality gate remains blocked until the fix is retested.'),9100);
   setTimeout(()=>{nudge('Pixel');anchorBubble('Pixel','Corrected build received. Starting regression and retest.')},11700);
   setTimeout(()=>{
     anchorBubble('Ani','Retest verified. Good work team — quality gate can now pass.',3200);
     busy=false;schedule()
   },14500);
 });
})();
