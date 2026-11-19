/* API scenario explorer is illustrative; GitHub Actions data is real. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  if (!$('apiAutomationLab')) return;
  const cases = {
    GET: {endpoint:'/booking/{id}',status:'200 expected',title:'Retrieve a booking and verify details',description:'Create a booking, retrieve by ID, validate the data, then clean up.',assertions:['Create → GET chaining','HTTP 200','Booking data assertions','Cleanup in finally'],code:`const bookingClient = new BookingClient(request);
const bookingData = createBookingData();
const created = await bookingClient.createBooking(bookingData);
expect(created.status()).toBe(200);
const { bookingid } = await created.json();
try {
  const response = await bookingClient.getBooking(bookingid);
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({ ...bookingData });
} finally {
  const token = await new AuthClient(request).generateToken();
  await bookingClient.deleteBooking(bookingid, token);
}`},
    POST: {endpoint:'/booking',status:'200 expected',title:'Create a booking and validate the response',description:'Submit booking details and assert the created booking ID and returned payload.',assertions:['POST request','HTTP 200','Booking ID validation','Response body assertions'],code:`const bookingClient = new BookingClient(request);
const bookingData = createBookingData();
const response = await bookingClient.createBooking(bookingData);
expect(response.status()).toBe(200);
const body = await response.json();
expect(body.bookingid).toBeTruthy();
expect(body.booking).toMatchObject(bookingData);
// Clean up the created booking after verification.`},
    PUT: {endpoint:'/booking/{id}',status:'200 expected',title:'Update an authenticated booking',description:'Create a booking, authenticate, update the booking and validate its new values.',assertions:['Auth token','PUT request','HTTP 200','Updated payload assertions'],code:`const bookingClient = new BookingClient(request);
const authClient = new AuthClient(request);
const token = await authClient.generateToken();
const bookingData = createBookingData();
const created = await bookingClient.createBooking(bookingData);
const { bookingid } = await created.json();
try {
  const updatedData = { ...bookingData, firstname: 'Updated' };
  const response = await bookingClient.updateBooking(bookingid, updatedData, token);
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject(updatedData);
} finally {
  await bookingClient.deleteBooking(bookingid, token);
}`},
    DELETE: {endpoint:'/booking/{id}',status:'201 expected',title:'Delete a booking with authentication',description:'Create a booking, delete it with an auth token, then verify the resource is gone.',assertions:['Auth token','DELETE request','HTTP 201','Follow-up GET validation'],code:`const bookingClient = new BookingClient(request);
const token = await new AuthClient(request).generateToken();
const created = await bookingClient.createBooking(createBookingData());
const { bookingid } = await created.json();
const deleted = await bookingClient.deleteBooking(bookingid, token);
expect(deleted.status()).toBe(201);
const lookup = await bookingClient.getBooking(bookingid);
expect(lookup.status()).toBe(404);`}
  };
  let current='GET';
  function show(method){
    current=method;const item=cases[method];
    $('apiMethodLabel').textContent=method;$('apiEndpointLabel').textContent=item.endpoint;
    $('apiExpectedStatus').textContent=item.status;$('apiScenarioTitle').textContent=item.title;
    $('apiScenarioDescription').textContent=item.description;$('apiCodeExample').textContent=item.code;
    $('apiAssertions').replaceChildren(...item.assertions.map(t=>{const s=document.createElement('span');s.textContent='✓ '+t;return s;}));
    document.querySelectorAll('[data-api-method]').forEach(b=>{const selected=b.dataset.apiMethod===method;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));});
  }
  document.querySelectorAll('[data-api-method]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.apiMethod)));
  $('apiCopyCode').addEventListener('click',async()=>{const b=$('apiCopyCode');try{await navigator.clipboard.writeText(cases[current].code);b.textContent='Copied ✓';}catch{b.textContent='Select code to copy';}setTimeout(()=>b.textContent='Copy code',1800);});
  show(current);

  const repo='AniruddhaLokare/Ani-API-Automation-Lab';
  const base=`https://api.github.com/repos/${repo}`;
  const workflowPage=`https://github.com/${repo}/actions`;
  const resultNames={success:'passing',failure:'failing',cancelled:'cancelled',timed_out:'timed out',skipped:'skipped',neutral:'neutral',action_required:'action needed'};
  let busy=false;
  async function refresh(){
    if(busy)return;busy=true;
    $('apiFetchState').textContent='Checking GitHub…';
    try{
      const response=await fetch(`${base}/actions/runs?per_page=15`,{headers:{Accept:'application/vnd.github+json'},cache:'no-store'});
      if(!response.ok)throw new Error(response.status===403?'API rate limit reached':`GitHub API HTTP ${response.status}`);
      const data=await response.json();
      const runs=data.workflow_runs||[];
      const run=runs.find(r=>/api|playwright/i.test(`${r.name||''} ${r.path||''}`));
      if(!run){$('apiRunResult').textContent='no runs';$('apiRunStatus').textContent='No API workflow run found';$('apiRunBranch').textContent='';$('apiRunStarted').textContent='';$('apiRunDetails').textContent='';}
      else{
        const active=run.status!=='completed';
        $('apiRunResult').textContent=active?'running':(resultNames[run.conclusion]||'unknown');
        $('apiRunResult').style.background=active?'#245a78':run.conclusion==='success'?'#13a852':run.conclusion==='failure'?'#a53746':'#394e62';
        $('apiRunResult').style.color='#fff';
        $('apiRunStatus').textContent=`Run #${run.run_number} · ${run.status}`;
        $('apiRunBranch').textContent=`Branch: ${run.head_branch||'—'}`;
        $('apiRunStarted').textContent=run.run_started_at?`Started: ${new Date(run.run_started_at).toLocaleString()}`:'';
        $('apiRunDetails').textContent=`Trigger: ${run.event||'—'}`;
        if(run.html_url?.startsWith(`https://github.com/${repo}/actions/runs/`))$('apiViewRun').href=run.html_url;
        if(run.path){const workflowFile=run.path.split('/').pop();if(workflowFile)$('apiRunWorkflow').href=`https://github.com/${repo}/actions/workflows/${encodeURIComponent(workflowFile)}`;}
      }
      $('apiFetchState').textContent=`Verified · ${new Date().toLocaleTimeString()}`;
      $('apiLiveDot').classList.add('live');
    }catch(err){$('apiRunResult').textContent='unavailable';$('apiRunResult').style.background='#394e62';$('apiRunStatus').textContent='Open GitHub Actions for verified results';$('apiFetchState').textContent=err.message;$('apiLiveDot').classList.remove('live');}
    finally{busy=false;}
  }
  $('apiRefresh').addEventListener('click',refresh);
  $('apiRunWorkflow').href=workflowPage;
  refresh();setInterval(()=>{if(!document.hidden)refresh();},30000);
})();
