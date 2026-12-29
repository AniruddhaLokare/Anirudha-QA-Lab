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
 const NAMES=['Ani','Astra','Hunter','Pixel'];
 function sizeOf(who){const r=crew[who]?.getBoundingClientRect();return{w:r?.width||48,h:r?.height||64}}
 function rectAt(who,spot){const{w,h}=sizeOf(who);return{x:spot.x,y:spot.y,w,h}}
 function overlaps(a,b,pad=10){return a.x<b.x+b.w+pad&&a.x+a.w+pad>b.x&&a.y<b.y+b.h+pad&&a.y+a.h+pad>b.y}
 function spotFree(who,cand,ignore=[]){
   const r=rectAt(who,cand);
   return NAMES.every(n=>n===who||ignore.includes(n)||!spots[n]||!overlaps(r,rectAt(n,spots[n])));
 }
 function pathClear(who,from,to){
   // Sample the travel line so members do not pass through each other.
   const{w,h}=sizeOf(who);
   for(let t=.12;t<.92;t+=.08){
     const r={x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,w,h};
     if(NAMES.some(n=>n!==who&&spots[n]&&overlaps(r,rectAt(n,spots[n]),4)))return false;
   }
   return true;
 }
 function clampSpot(who,cand){
   const{w,h}=sizeOf(who);
   return{x:Math.max(6,Math.min(innerWidth-w-6,cand.x)),y:Math.max(84,Math.min(innerHeight-h-8,cand.y))};
 }
 function pickSpot(who){
   const{w,h}=sizeOf(who),mobile=innerWidth<=760,from=spots[who];
   const candidates=[];
   for(let i=0;i<28;i++){
     const leftSide=Math.random()<0.5;
     const x=leftSide?10+Math.random()*54:innerWidth-w-10-Math.random()*54;
     let y=mobile?innerHeight-h-44-Math.random()*110:96+Math.random()*Math.max(60,innerHeight-h-190);
     if(!leftSide&&y>innerHeight-h-118)y=innerHeight-h-118-Math.random()*60;
     candidates.push(clampSpot(who,{x,y}));
   }
   // Deterministic edge grid fallback: a free, non-overlapping spot always wins.
   for(let y=96;y<innerHeight-h-10;y+=72){candidates.push(clampSpot(who,{x:10,y}));candidates.push(clampSpot(who,{x:innerWidth-w-10,y}))}
   return candidates.find(c=>spotFree(who,c)&&(!from||pathClear(who,from,c)))
       || candidates.find(c=>spotFree(who,c))
       || clampSpot(who,from||{x:10,y:innerHeight-h-20});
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
 requestAnimationFrame(()=>{NAMES.forEach(n=>{const r=crew[n]?.getBoundingClientRect();if(r)spots[n]={x:r.left,y:r.top}})});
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

 let hide=0,busy=false,ambient=0,hovering=false,sleeping=false,sceneCount=0,lastActivity=Date.now();
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
 Object.values(crew).forEach(el=>{
   if(!el)return;
   el.addEventListener('mouseenter',()=>hovering=true);
   el.addEventListener('mouseleave',()=>hovering=false);
   el.addEventListener('focus',()=>hovering=true);
   el.addEventListener('blur',()=>hovering=false);
 });
 window.qaCrewSpeak=(who,msg,ms=3000)=>{wakeCrew();busy=true;clearTimeout(ambient);anchorBubble(who,msg,ms);clearTimeout(window.qaCrewResumeTimer);window.qaCrewResumeTimer=setTimeout(()=>{busy=false;schedule()},ms+300)};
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
 const CHATS=[
  ['Astra','API checks green ✓ 10 booking tests, CRUD + negative.','Hunter','Nice — UI side is clean too. Trace ready if anything blinks.'],
  ['Pixel','CI green. 14 executions, HTML report attached.','Ani','Evidence over vibes. That is the team rule.'],
  ['Hunter','Patrolled checkout twice. No bugs escaped.','Astra','And the API cleaned up its own test data. Tidy team.'],
  ['Ani','POM keeps selectors in one place — maintenance down ~30%.','Pixel','Which is why my pipeline stays boring. Boring is beautiful.'],
  ['Astra','Negative cases: bad auth, invalid ID — all rejected politely.','Ani','APIs lie; assertions do not. Good hunting.'],
  ['Hunter','A test failed in my head. Then I read the trace.','Pixel','Trace, video, screenshot — failure evidence on every run.']
 ];
 async function meet(a,b,lines){
   if(!crew[a]||!crew[b])return;
   if(reducedMotion){anchorBubble(a,lines[0],2200);await wait(2300);anchorBubble(b,lines[1],2200);await wait(2300);return}
   const wa=sizeOf(a).w,wb=sizeOf(b).w,pairW=wa+wb+10,mobile=innerWidth<=760;
   let placed=null;
   for(let i=0;i<24&&!placed;i++){
     const leftSide=Math.random()<0.5;
     const x=leftSide?12:innerWidth-pairW-12;
     const y=mobile?innerHeight-Math.max(sizeOf(a).h,sizeOf(b).h)-52-Math.random()*70
                   :120+Math.random()*Math.max(60,innerHeight-280);
     const sa=clampSpot(a,{x,y}),sb=clampSpot(b,{x:x+wa+10,y});
     if(spotFree(a,sa,[b])&&spotFree(b,sb,[a]))placed={sa,sb};
   }
   if(!placed){await roam(a,lines[0]);anchorBubble(b,lines[1],2200);await wait(2300);return}
   spots[a]=placed.sa;spots[b]=placed.sb; // reserve both before moving: no overlap
   moveTo(a,placed.sa);moveTo(b,placed.sb);
   await wait(1650);
   crew[a].classList.add('crew-chat');crew[b].classList.add('crew-chat');
   anchorBubble(a,lines[0],2300);await wait(2450);
   nudge(b);anchorBubble(b,lines[1],2400);await wait(2550);
   crew[a].classList.remove('crew-chat');crew[b].classList.remove('crew-chat');
 }
 async function standup(){
   const gap=10,widths=NAMES.map(n=>sizeOf(n).w);
   const total=widths.reduce((x,y)=>x+y,0)+gap*3;
   let x=Math.max(8,(innerWidth-total)/2);
   const y=innerHeight-Math.max(...NAMES.map(n=>sizeOf(n).h))-58;
   NAMES.forEach((n,i)=>{spots[n]=clampSpot(n,{x,y});x+=widths[i]+gap});
   if(!reducedMotion){NAMES.forEach(n=>moveTo(n,spots[n]));await wait(1650)}
   const lines={
     Ani:'Standup! Quality gate status, team.',
     Astra:'API Lab: 10 tests green, negative cases covered.',
     Hunter:'UI patrol done — login, cart, checkout all clean.',
     Pixel:'CI green, reports attached. Ship it with evidence.'
   };
   for(const n of NAMES){nudge(n);anchorBubble(n,lines[n],1900);await wait(2050)}
 }
 function celebrate(){
   if(reducedMotion||document.body.classList.contains('crew-hidden'))return;
   wakeCrew();
   NAMES.forEach((n,i)=>{crew[n]?.classList.add('crew-celebrate');crew[n]?.style.setProperty('--celebrate-delay',(i*0.09)+'s')});
   const layer=document.createElement('div');layer.className='crew-confetti';layer.setAttribute('aria-hidden','true');
   const colors={Ani:'#38bdf8',Astra:'#a78bfa',Hunter:'#fb923c',Pixel:'#34d399'};
   NAMES.forEach(n=>{
     const r=crew[n]?.getBoundingClientRect();if(!r)return;
     for(let i=0;i<10;i++){
       const piece=document.createElement('span');
       piece.style.left=(r.left+r.width/2)+'px';piece.style.top=(r.top+8)+'px';
       piece.style.background=colors[n];
       piece.style.setProperty('--dx',(Math.random()*110-55)+'px');
       piece.style.setProperty('--dy',(-40-Math.random()*70)+'px');
       piece.style.setProperty('--rot',(Math.random()*360-180)+'deg');
       layer.appendChild(piece);
     }
   });
   document.body.appendChild(layer);
   setTimeout(()=>{layer.remove();NAMES.forEach(n=>crew[n]?.classList.remove('crew-celebrate'))},1700);
 }
 document.addEventListener('qa:real-run-complete',e=>{if(e.detail?.passed)celebrate()});

 // Sleep after ~60s idle; wake on any activity.
 NAMES.forEach(n=>{
   if(!crew[n]||crew[n].querySelector('.crew-zzz'))return;
   const z=document.createElement('span');z.className='crew-zzz';z.textContent='💤';z.setAttribute('aria-hidden','true');
   crew[n].appendChild(z);
 });
 function sleepCrew(){
   if(reducedMotion||sleeping||busy||document.body.classList.contains('crew-hidden'))return;
   sleeping=true;document.body.classList.add('crew-sleeping');bubble.classList.remove('show');
 }
 function wakeCrew(){
   lastActivity=Date.now();
   if(!sleeping)return;
   sleeping=false;document.body.classList.remove('crew-sleeping');
 }
 ['mousemove','scroll','touchstart','keydown','click'].forEach(ev=>
   addEventListener(ev,()=>wakeCrew(),{passive:true}));
 setInterval(()=>{if(Date.now()-lastActivity>=60000)sleepCrew()},5000);
 window.qaCrewSleepNow=sleepCrew;
 window.qaCrewStandup=async()=>{wakeCrew();busy=true;clearTimeout(ambient);await standup();busy=false;schedule()};
 window.qaCrewMeet=async(a,b)=>{const c=CHATS.find(c=>(c[0]===a&&c[2]===b)||(c[0]===b&&c[2]===a))||CHATS[0];wakeCrew();busy=true;clearTimeout(ambient);await meet(c[0],c[2],[c[1],c[3]]);busy=false;schedule()};

 // Section reactions: the section's member hops and says a line.
 const REACTIONS={
   about:['Ani','5.6 years, banking & telecom — and yes, I still read the trace first.'],
   projects:['Pixel','These really run on GitHub Actions. Hit Run real tests — passphrase is in the hint.'],
   experience:['Ani','Playwright POM framework from scratch, ~30% less maintenance. Numbers inside.'],
   characters:['Ani',"That's us. We roam, we meet, we standup — click anyone to jump to their section."],
   caseStudies:['Hunter','Challenge, framework, outcome — HTML report evidence, not screenshots of hope.'],
   skills:['Astra','Playwright + TypeScript first; Selenium and UFT in the toolkit too.'],
   contact:['Ani',"Like the framework? Imagine it on your regression suite. Let's talk."]
 };
 let scrolledOnce=false,lastReact=0;const reactAt={};
 addEventListener('scroll',()=>{scrolledOnce=true},{once:true,passive:true});
 const reactObserver=new IntersectionObserver(entries=>{
   entries.forEach(entry=>{
     if(!entry.isIntersecting||!scrolledOnce||busy||sleeping||hovering||document.body.classList.contains('crew-hidden'))return;
     const r=REACTIONS[entry.target.id];if(!r)return;
     if(Date.now()-lastReact<9000||Date.now()-(reactAt[entry.target.id]||0)<30000)return;
     lastReact=Date.now();reactAt[entry.target.id]=Date.now();
     nudge(r[0]);anchorBubble(r[0],r[1],3200);
   });
 },{threshold:0.35});
 Object.keys(REACTIONS).forEach(id=>{const el=document.getElementById(id);if(el)reactObserver.observe(el)});
 function schedule(){
   clearTimeout(ambient);ambient=setTimeout(async()=>{
     if(!busy && !hovering && !sleeping && !document.hidden && !document.body.classList.contains('crew-hidden')){
       const scenes=[
        ()=>roam('Hunter','Patrolling the checkout flow… POM keeps this maintainable, no spaghetti selectors.'),
        ()=>roam('Astra','Booking API check: POST, GET, PUT, DELETE — all 10 tests accounted for.'),
        ()=>meet('Ani','Pixel',['Pixel, CI status?','GitHub Actions green. 7 UI tests × Chromium + Firefox = 14 executions.']),
        ()=>roam('Pixel','Just watched the pipeline. HTML report attached — evidence, not vibes.'),
        ()=>meet('Hunter','Ani',['A test failed. Panic?','Never. Trace, video and screenshot are retained on failure. Read the trace.']),
        ()=>roam('Astra','Negative cases covered: invalid booking ID, bad auth. APIs lie; assertions don\'t.'),
        ()=>meet('Pixel','Ani',['TypeScript caught a typo before runtime again.','That is why the framework is typed end to end.']),
        async()=>{think('Reviewing coverage and risk before the next execution...');await wait(2500);anchorBubble('Hunter','Login, sorting, cart, checkout — SauceDemo suite is tight.',2200)},
        ()=>roam('Ani','Framework from scratch, 3+ modules, ~30% less maintenance. Worth the walk.'),
        ()=>meet('Astra','Hunter',['Auth token generated, booking created, cleaned up in finally.','Isolated test data. No flaky leftovers on my watch.'])
       ];
       busy=true;sceneCount++; if(sceneCount%5===0){await standup()}else{await scenes[Math.floor(Math.random()*scenes.length)]()} busy=false; 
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
