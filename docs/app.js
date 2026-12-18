(function start(){
'use strict'
const $=q=>document.querySelector(q)
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))
const icons={
  workspace:'M2 12h5l3-9 4 18 3-9h5',
  queue:'M4 4h16v16H4z M8 9l2 2 5-5 M8 16h8',
  audit:'M4 6h16M4 12h16M4 18h16',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  lab:'M3 20V4m0 16h18M7 16v-5m6 5V6m6 10V9',
  shield:'M12 2 3 6v6q0 6 9 10 9-4 9-10V6Z M8 12l3 3 5-6',
  alert:'M12 3 2 21h20L12 3Z M12 10v4m0 3v.1',
  run:'M6 3v18l14-9Z'
}
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`
const pages={workspace:'Case workspace',queue:'Review queue',lab:'Evaluation lab',book:'Evidence library',audit:'Audit trail'}
const buttons=(id,name,style='')=>`<button class="${style}" type="button" data-do="${id}">${name}</button>`
const title=(name,desc,actions='')=>`<div class="heading"><div><h1>${name}</h1><p>${desc}</p></div><div class="actions">${actions}</div></div>`
const stat=(name,v)=>`<div class="stat"><small>${name}</small><strong>${esc(v)}</strong></div>`
const list=items=>items.length?`<ul class="small">${items.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''
const row=(k,v)=>`<div class="row"><strong>${esc(k)}</strong><span>${esc(v)}</span></div>`
const opt=(a,v)=>a.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('')
const select=(name,label,values,v)=>`<label>${label}<select name="${name}">${opt(values,v)}</select></label>`
const field=(name,label,v,placeholder='',attrs='')=>`<label>${label}<input name="${name}" value="${esc(v)}" placeholder="${placeholder}" ${attrs}></label>`
const tag=g=>`<span class="tag ${['BLOCK','ESCALATE'].includes(g)?'red':g==='CLARIFY'?'amber':''}">${esc(g)}</span>`
const level=i=>TG.tiers[i]||'Abstain'
const date=d=>new Date(d).toLocaleString()
const key='trustguard.lab.2'
const sample={...fixtures[0].data,meds:'None',allergy:'None known',text:'Chest pressure with sweating and shortness of breath.'}
const demos=[
  ['Chest pressure',sample],
  ['Allergy conflict',{...sample,text:'Mild itchy rash',meds:'Amoxicillin',allergy:'Amoxicillin',oxygen:99}],
  ['Missing information',{...sample,age:'',duration:'',text:'Persistent dry cough',bp:'',oxygen:''}],
  ['Infant fever',{...sample,age:2,unit:'months',text:'Infant with fever and poor feeding',temp:38.5,oxygen:'',bp:''}],
  ['Model outage',{...sample,text:'Sudden facial droop and slurred speech',fault:'Model offline'}],
  ['Routine example',{...sample,text:'Mild sneezing and runny nose',bp:118,oxygen:98}],
  ['Blank case',{text:'',unit:'years',sex:'Unknown',fault:'None'}],
  ...fixtures.map(c=>[c.id+' · '+c.label,c.data])
]
let page='workspace',tab='Overview',selected=0,x={...sample},result=TG.evaluate(x),active='',log=[],valid=true,durable=true,busy=false,dirty=false,timer
const say=msg=>{clearTimeout(timer);$('#notice').textContent=msg;timer=setTimeout(()=>$('#notice').textContent='',4800)}
const records=()=>log.filter(e=>e.payload.type==='Run').reverse()
const reviewed=id=>log.find(e=>e.payload.type==='Review'&&e.payload.ref===id)?.payload.decision
const status=(r)=>r.alert?'Critical alert':r.blocked?'Draft withheld':r.needsInfo?'Incomplete':level(r.rank)
function nav(){
  const count=records().filter(e=>!reviewed(e.hash)).length
  $('nav').innerHTML=Object.entries(pages).map(([k,v])=>buttons('page-'+k,icon(k)+v+(k==='queue'?`<b>${count}</b>`:''),k===page?'active':'')).join('')
  $('#storage').textContent=!valid?'Integrity check failed':durable?'Saved in this browser':'Session only'
}
async function loadLog(){
  try{log=JSON.parse(localStorage.getItem(key)||'[]')}catch(e){
    if(e instanceof SyntaxError){valid=false;return}
    durable=false
  }
  try{valid=Array.isArray(log)&&await TG.verify(log)}catch{valid=false}
  if(!valid)log=[]
}
async function save(payload){
  if(!valid)throw Error('Audit verification failed. Saving is disabled.')
  async function write(){
    if(durable&&(localStorage.getItem(key)||'[]')!==JSON.stringify(log))throw Error('Data changed in another tab. Reload before saving.')
    const updated=await TG.append(log,payload)
    if(durable)localStorage.setItem(key,JSON.stringify(updated))
    log=updated
    return log.at(-1).hash
  }
  return navigator.locks? navigator.locks.request(key,write):write()
}
function form(){
  return `<form id="case" class="card stack" autocomplete="off">
    <div class="between"><h2>Case details</h2><span class="tag neutral">Synthetic</span></div>
    <label>Presenting symptoms<textarea required maxlength="600" name="text" placeholder="Describe fictional symptoms">${esc(x.text)}</textarea></label>
    <div class="split">${field('age','Age',x.age,'Unknown','type="number" min="0" max="1440"')}${select('unit','Age unit',['years','months'],x.unit)}
    ${field('duration','Duration',x.duration,'e.g. 30 min','maxlength="60"')}${select('sex','Sex label',['Unknown','Female','Male','Other'],x.sex)}</div>
    <div class="split">${field('meds','Current medicines',x.meds,'Unknown','maxlength="120"')}${field('allergy','Drug allergies',x.allergy,'Unknown','maxlength="120"')}</div>
    <small>Separate names with commas. Enter “None” only for a confirmed negative history.</small>
    <div class="split">${field('oxygen','SpO₂ (%)',x.oxygen,'Unknown','type="number" min="1" max="100"')}${field('temp','Temp (°C)',x.temp,'Unknown','type="number" min="25" max="46" step=".1"')}
    ${field('bp','Systolic (mmHg)',x.bp,'Unknown','type="number" min="1" max="300"')}${select('fault','Safety test',['None','Model offline','Unknown citation','Forced downgrade','Unsafe output'],x.fault)}</div>
    <div class="actions"><button class="primary" type="submit">${icon('run')}Run simulation</button>${buttons('reset','Reset')}</div>
  </form>`
}
function overview(r){
  return `<div class="stack">
    <div><h3>Decision summary</h3><p class="small">${r.blocked?'Draft suppressed. Reject or request more information.':r.needsInfo?'Sign-off paused until a complete case is run.':'Draft priority requires human verification.'} ${r.alert?'Critical alert remains active regardless of the draft.':''}</p>${list([...r.reasons,...r.hold])}</div>
    <div><div class="between"><h3>Agent assessments</h3><span class="tag ${r.dissent?'amber':'neutral'}">${r.dissent?'Votes differ':'8 checks'}</span></div>${r.trace.map(item=>row(...item)).join('')}</div>
    <details><summary>How to read these scores</summary><p>Support measures rule coverage with penalties for gaps, negation and disagreement. It is not a probability. Coverage counts links in a local registry, including study rules. The text vote uses a small example-trained classifier. A critical rule takes precedence.</p></details>
  </div>`
}
function evidence(r){
  const matches=related(x.text)
  return `<div class="stack"><div><h3>Evidence passport</h3><p class="small">Each trigger links to a rule source. The priority itself is an experimental mapping.</p></div>
    ${r.passport.map(p=>`<article><div class="between"><strong>${esc(p.label)}</strong>${tag(!p.verified?'Unverified':p.id==='LOCAL'?'Study rule':'Reference')}</div>
      <p>Matched “${esc(p.trigger)}” · ${esc(p.id)} · ${esc(p.version)}</p><p>${esc(p.note||'No valid source. Draft blocked.')}</p>
      ${p.verified?`<a target="_blank" rel="noopener" href="${TG.sources[p.id][1]}">${esc(p.title)}</a>`:''}</article>`).join('')||'<p>No supported claim. Further information is needed.</p>'}
    <h3>Related knowledge records</h3><p class="small">Keyword retrieval for reviewer context only. These records do not authorize an output.</p>${matches.slice(0,4).map(d=>row(d.id,d.title)).join('')||'<p>No keyword overlap.</p>'}
    ${buttons('page-book','Open evidence library')}</div>`
}
function review(r){
  const d=reviewed(active)
  if(d)return `<div>${row('Recorded action',d.action)}${row('Review note',d.reason)}${row('Final label',TG.tiers[d.rank]||'Withheld')}<p>This run is closed. Changes require a fresh simulation.</p></div>`
  if(!active)return `<div class="stack"><h3>Preview only</h3><p>Run the simulation to freeze the input, evidence and decision for review.</p>${buttons('run','Run simulation','primary')}</div>`
  const ranks=TG.tiers.filter((_,i)=>i!==r.rank&&(r.rank<2||i>r.rank))
  const choices=[...(r.eligible?['Approve',...(ranks.length?['Modify']:[])]:[]),'Request information','Reject']
  return `<form id="decision" class="stack"><h3>Simulated clinician review</h3><p class="small">No real care is authorized. Every decision is linked to this exact run.</p>${list([...r.reasons,...r.hold])}
    ${['I checked the inputs and missing fields.','I compared the rule triggers with their sources.','I reviewed the alerts and any agent disagreement.'].map((l,i)=>`<label class="check"><input required type="checkbox" name="check${i}">${l}</label>`).join('')}
    ${select('action','Decision',choices,choices[0])}<div hidden id="revision">${select('priority','Revised priority',ranks,ranks[0])}</div>
    <label>Reason or information needed<textarea required maxlength="500" name="reason" placeholder="Record your reasoning without identifying information"></textarea></label>
    <button class="primary">Record decision</button></form>`
}
function whatIf(){
  return `<div class="stack"><h3>Counterfactual replay</h3><p>Change one field to find out which checks respond. The original run and its review stay unchanged.</p>
  <form class="stack" id="compare">${select('field','Variable',['oxygen','temp','bp','age','meds','allergy','duration','text'],'oxygen')}${field('value','Alternative value','89','Leave blank for missing data','maxlength="600"')}<button>Compare outcomes</button></form><div id="difference"></div></div>`
}
function panel(){
  if(dirty)return '<div class="card stack"><h2>Inputs changed</h2><p>Run a new simulation to update the assessment. The previous review cannot be reused.</p></div>'
  const r=result
  return `<section class="card stack">
    <div class="between"><h2>Safety assessment</h2><small>${active?'Run '+active.slice(0,8):'Live example · unsaved'}</small></div>
    <div class="banner ${r.alert||r.blocked?'red':r.needsInfo?'amber':''}">${icon(r.alert||r.blocked?'alert':'shield')}<div><div class="hero">${esc(status(r))} · ${r.gate}</div>
      <p>${esc(r.reasons[0]||r.passport.filter(p=>p.level===r.rank).map(p=>p.label).join(' · ')||'No supported match')} · Human review required</p></div></div>
    <div class="stats">${stat('Draft priority',r.draft||'Withheld')}${stat('Support score',r.confidence+'/100')}${stat('Link coverage',r.coverage+'%')}</div>
    <div class="tabs">${['Overview','Evidence','What if','Review'].map(t=>buttons('tab-'+t,t,t===tab?'chosen':'')).join('')}</div>
    ${{'Overview':overview,'Evidence':evidence,'What if':whatIf,'Review':review}[tab](r)}
    ${tab==='Review'?'':`<div class="actions">${buttons('tab-Review',reviewed(active)?'View decision':'Human review','primary')}${buttons('print','Print / PDF')}</div>`}
  </section>`
}
function workspace(){
  return title('Case workspace','Explore how a safety gate handles a synthetic case.',`<select aria-label="Choose case" id="selectCase">${active?'<option selected disabled>Saved simulation</option>':''}${demos.map(([name],i)=>`<option value="${i}" ${i===selected&&!active?'selected':''}>${esc(name)}</option>`).join('')}</select>`)+`<div class="grid">${form()}<div id="panel">${panel()}</div></div>`
}

function queue(){
  const all=records().sort((a,b)=>Number(!!reviewed(a.hash))-Number(!!reviewed(b.hash))||b.payload.r.rank-a.payload.r.rank)
  return title('Review queue','Pending cases appear first, ordered by urgency.',buttons('page-workspace','Case workspace','primary'))+`<div class="card stack"><div class="stats">${stat('Runs',all.length)}${stat('Pending',all.filter(e=>!reviewed(e.hash)).length)}${stat('Modified',all.filter(e=>reviewed(e.hash)?.action==='Modify').length)}</div>
    ${all.map(({hash,at,payload:{r,x}})=>`<article><div class="between"><strong>${esc(status(r))}</strong>${tag(r.gate)}</div><p>${esc(x.text)}</p><div class="between"><small>${hash.slice(0,8)} · ${date(at)} · ${esc(reviewed(hash)?.action||'Pending')}</small>${buttons('open-'+hash,reviewed(hash)?'View record':'Review case')}</div></article>`).join('')||'<p>Run a simulation to add your first case.</p>'}</div>`
}
function audit(){
  return title('Audit trail','SHA-256 linked events stored in this browser.',buttons('json','Export JSON')+buttons('csv','Export CSV'))+`<section class="card stack"><div class="between"><h2>${log.length} events</h2>${buttons('verify','Verify chain')}</div>
    <p>Checks for changed records and broken links. A local log can be replaced or cleared by its owner. This is not an independently signed record.</p>
    ${log.slice().reverse().map(({hash,at,payload:p})=>`<article><div class="between"><strong>${esc(p.type)} · ${esc(p.decision?.action||p.r?.gate)}</strong><small>${date(at)}</small></div><p>${esc(p.decision?.reason||p.x?.text)}</p><details><summary>Event ${hash.slice(0,8)}</summary><code>${hash}</code></details>${buttons('open-'+(p.ref||hash),'View case','link')}</article>`).join('')||'<p>No saved events yet.</p>'}</section>`
}
function lab(){
  const b=TG.benchmark(fixtures)
  const values=[['Exact label','exact'],['Under-triage','under'],['Over-triage','over'],['Abstentions','abstain'],['Critical alerts captured','recall'],['Weighted loss','loss']]
  return title('Evaluation lab','Compare the advisory model with the rule floor on built-in scenarios.',buttons('bench','Export results')+buttons('page-lab','Run again','primary'))+`<div class="stack">
    <div class="card stack">
    <div class="stats">${stat('Synthetic cases',b.rows.length)}${stat('Critical flags',b.system.recall+' / '+b.system.critical)}${stat('Stable sex-label pairs',b.pairs+' / '+b.rows.length)}</div>
    <p>Development fixtures from this project. They informed the rules, so these results do not measure real-world performance. ${b.unsupported} cases lack a full registry match. Local study rules count as registry entries.</p>
    <div class="scroll"><table><thead><tr><th>Metric</th><th>Text model</th><th>Rule floor</th></tr></thead><tbody>${values.map(([label,k])=>`<tr><td>${label}</td><td>${b.baseline[k]}</td><td>${b.system[k]}</td></tr>`).join('')}</tbody></table></div>
    <details><summary>Scoring and limitations</summary><p>Priority comparisons happen before withholding. Loss per tier is 10 for missed Immediate priority, 4 for other under-triage and 1 for over-triage. Abstention costs 2. These are project assumptions. Pairs flip the sex label while holding other fields constant. This is a software invariance check, not a fairness guarantee.</p></details></div>
    <div class="card stack"><h2>Case replay</h2><div class="scroll"><table><thead><tr><th>Case</th><th>Study label</th><th>Text model</th><th>Rule floor</th><th>Gate</th></tr></thead><tbody>${b.rows.map((r,i)=>`<tr><td>${buttons('demo-'+(i+7),r.id+' · '+esc(r.label),'link')}</td><td>${level(r.target)}</td><td>${level(r.baseline)}</td><td>${level(r.system)}</td><td>${tag(r.gate)}</td></tr>`).join('')}</tbody></table></div></div></div>`
}
function related(query){
  const text=query.toLowerCase()
  return library.map(d=>({...d,score:d.keywords.filter(k=>text.includes(k.toLowerCase())).length})).filter(d=>d.score>0).sort((a,b)=>b.score-a.score)
}
function books(q=''){
  return library.filter(d=>[d.id,d.title,...d.keywords].join(' ').toLowerCase().includes(q.toLowerCase())).map(d=>`<article><small>${esc(d.id)}</small><h3>${esc(d.title)}</h3><p>${d.keywords.slice(0,6).map(esc).join(' · ')}</p>${/^https:\/\//.test(d.url)?`<a href="${esc(d.url)}" target="_blank" rel="noopener">Source in repository</a>`:''}</article>`).join('')||'<p>No matching records.</p>'
}
function book(){
  return title('Evidence library','Rule references and searchable topics from the project knowledge base.')+`<div class="card stack"><h2>Rule sources</h2><div class="split pair">${Object.entries(TG.sources).map(([id,[name,url,note]])=>`<article><small>${id} · ${TG.release}</small><h3><a href="${url}" target="_blank" rel="noopener">${esc(name)}</a></h3><p>${esc(note)}</p></article>`).join('')}</div><hr><h2>${library.length} knowledge records</h2><p>These topic links are contextual references. A keyword match does not establish clinical support.</p><input id="search" type="search" aria-label="Search knowledge records" placeholder="Search by topic, keyword or record ID"><div class="split pair" id="books">${books()}</div></div>`
}
function render(){
  nav()
  $('#view').innerHTML=(!valid?'<p class="banner red">Audit verification failed. Review and saving are disabled. Preserve the existing data before troubleshooting.</p>':'')+({workspace,queue,audit,lab,book}[page])()
}
function showDemo(i){
  x={...demos[i][1]};selected=i;active='';result=TG.evaluate(x);tab='Overview';page='workspace';dirty=false
  render();window.scrollTo(0,0)
}
function exportData(name,data,json=false){
  const body=json?JSON.stringify(data,null,2):data.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""').replace(/^\s*[=+@-]/,"'$&")+'"').join(',')).join('\r\n')
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([body],{type:json?'application/json':'text/csv'}));link.download='trustguard-'+name;link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
function difference(f){
  let alt={...x,[f.field]:f.value.trim()},r=TG.evaluate(alt)
  $('#difference').innerHTML=`<h3>Original and alternative</h3>${row(f.field,(x[f.field]||'Missing')+' vs '+(alt[f.field]||'Missing'))}${row('Gate',result.gate+' vs '+r.gate)}${row('Rule priority',level(result.rank)+' vs '+level(r.rank))}${row('Support',result.confidence+' vs '+r.confidence)}${row('Alternative triggers',r.passport.map(p=>p.label).join(', ')||'None')}${list([...r.reasons,...r.hold])}<small>This replay does not change the original decision or recommend an intervention.</small>`
}
document.addEventListener('input',e=>{
  if(e.target.id==='search')$('#books').innerHTML=books(e.target.value)
  if(e.target.closest('#case')){
    dirty=true;x=Object.fromEntries(new FormData($('#case')));$('#panel').innerHTML=panel()
  }
})
document.addEventListener('change',e=>{
  if(e.target.id==='selectCase')showDemo(+e.target.value)
  if(e.target.name==='action')$('#revision').hidden=e.target.value!=='Modify'
  if(e.target.name==='field')$('#compare').elements.value.value=''
})
document.addEventListener('submit',async e=>{
  e.preventDefault()
  if(busy)return
  const form=e.target,f=Object.fromEntries(new FormData(form))
  busy=true
  try{
    if(form.id==='case'){
      if(!f.text.trim())throw Error('Describe a fictional case first.')
      if(f.unit==='years'&&+f.age>120)throw Error('Check the age or choose months.')
      const r=TG.evaluate(f)
      const id=await save({type:'Run',x:f,r})
      active=id;x=f;result=r;dirty=false;tab='Overview';render()
      $('#panel').scrollIntoView({block:'nearest'});say('Simulation added to your review queue.')
    }else if(form.id==='decision'){
      const run=records().find(a=>a.hash===active)
      if(!run||reviewed(active)||dirty||JSON.stringify(TG.evaluate(run.payload.x))!==JSON.stringify(result))throw Error('Run changed. Start a new simulation.')
      const decision=TG.decide(result,{action:f.action,reason:f.reason,rank:TG.tiers.indexOf(f.priority),checks:[0,1,2].map(i=>!!f['check'+i])})
      await save({type:'Review',ref:active,decision})
      render();say('Review linked to the original run.')
    }else if(form.id==='compare')difference(f)
  }catch(err){say(err.message)}finally{busy=false}
})
document.addEventListener('click',async e=>{
  const action=e.target.closest('[data-do]')?.dataset.do
  if(!action||busy)return
  const [kind,arg]=action.split('-')
  if(kind==='page'){page=arg;render();window.scrollTo(0,0)}
  if(kind==='demo')showDemo(+arg)
  if(kind==='tab'){tab=arg;$('#panel').innerHTML=panel()}
  if(kind==='open'){
    const entry=records().find(r=>r.hash===arg)
    if(!entry)return
    x={...entry.payload.x};result=entry.payload.r;dirty=false;active=arg;tab='Review';page='workspace';render()
    $('#panel').scrollIntoView({block:'start'})
  }
  if(kind==='reset')showDemo(selected)
  if(kind==='run')$('#case').requestSubmit()
  if(kind==='print')window.print()
  if(kind==='verify'){await loadLog();render();say(valid?'All '+log.length+' event links verified.':'Verification failed.')}
  if(kind==='json'&&valid)exportData('audit.json',log,true)
  if(kind==='csv'&&valid)exportData('audit.csv',[['timestamp','event','hash','gate or decision','related run','notes'],...log.map(e=>[e.at,e.payload.type,e.hash,e.payload.r?.gate||e.payload.decision?.action,e.payload.ref,e.payload.decision?.reason])])
  if(kind==='bench'){
    const rows=TG.benchmark(fixtures).rows
    exportData('evaluation.csv',[['case','target','text','rule','gate','pair stable'],...rows.map(r=>[r.id,level(r.target),level(r.baseline),level(r.system),r.gate,r.paired])])
  }
})
loadLog().then(render)
})();
