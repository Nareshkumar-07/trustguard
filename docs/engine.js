const TG = (function createTrustGuard(){
  'use strict'
  const release = 'TG-2.0.0'
  const tiers = ['Routine','Semi-Urgent','Urgent','Immediate']
  const nice = id => 'https://www.nice.org.uk/guidance/'+id+'/chapter/recommendations'
  const sources = {
    ACS:['NICE CG95 • chest pain',nice('cg95'),'Acute chest symptoms can warrant emergency assessment when a coronary cause is suspected.'],
    FAST:['NHS • stroke signs','https://www.nhs.uk/conditions/stroke/symptoms/','Sudden changes to speech, face or arm movement are warning signs.'],
    AIR:['NHS • breathing difficulty','https://www.nhs.uk/symptoms/shortness-of-breath/','Severe breathing difficulty and colour changes are emergency warning signs.'],
    FEVER:['NICE NG143 • fever',nice('ng143'),'An infant younger than three months with a temperature of at least 38 °C is in a high-risk group.'],
    HEAD:['NICE NG232 • head injury',nice('ng232'),'Anticoagulant use changes referral criteria after head injury.'],
    DRUG:['NICE CG183 • allergy',nice('cg183'),'Verify and document drug allergies before medication decisions. Exact matches here are a limited screening example.'],
    LOCAL:['TrustGuard • study protocol', 'https://github.com/Nareshkumar-07/trustguard/blob/main/RESEARCH.md','An authored simulation rule. Its thresholds and urgency mapping lack clinical validation.']
  }
  const rules=[
    ['FAST',3,'Neurological warning',/\b(facial droop|face droop\w*|slurr\w* speech|speech difficulty|arm weakness|one.sided weakness|sudden weakness)\b/],
    ['AIR',3,'Airway or breathing warning',/blue lips|gasping|cyanosis|can.t breathe|cannot breathe|severe (?:difficulty breathing|breathlessness|respiratory distress)|choking|tongue swelling|throat (?:tightness|swelling)|anaphylaxis/],
    ['LOCAL',3,'Acute safety concern',/seizure|unconscious|unresponsive|passed out|collapsed|fainted|severe bleeding|vomiting blood|worst headache|sui[c]id\w*|self.harm|end my life/],
    ['AIR',2,'Breathing concern',/shortness of breath|breathless\w*|wheez\w*|difficulty breathing|dyspn\w+/],
    ['LOCAL',2,'Significant symptoms',/severe (?:abdominal|stomach) pain|unable to (?:walk|bear weight)|high fever|persistent vomiting/],
    ['LOCAL',1,'Symptom review',/\b(fever|rash|hives|cramps|abdominal pain|stomach pain|loose stools|vomiting|headache|nausea|dizziness|dizzy)\b/],
    ['LOCAL',0,'Low-intensity study pattern',/sneez\w*|runny nose|stuffy nose|congestion|sore throat|cough|ankle|mild cold/]
  ]
  const examples=[
    ['mild sneeze runny nose congestion','mild sore throat cough','ankle soreness after exercise','stuffy nose seasonal allergy'],
    ['mild fever stomach cramps nausea','headache after bump','itchy rash hives','low fever sore throat cough'],
    ['difficulty breathing asthma wheezing','high fever chills vomiting','severe abdominal pain','cannot bear weight ankle','isolated chest pain'],
    ['chest pain sweating shortness of breath','pressure in chest nausea sweating','face drooping arm weakness speech slurred','gasping for air blue lips','bleeding unconscious seizure','tongue swelling throat tightness','thoughts self harm suicide','sudden worst headache']
  ]
  const tokens=s=>s.toLowerCase().match(/[a-z]{3,}/g)||[]
  // Multinomial naive Bayes. Balanced priors, add-one smoothing, explicit abstention.
  const counts=examples.map(rows=>{const f=new Map()
    for(const t of tokens(rows.join(' ')))f.set(t,(f.get(t)||0)+1)
    return f
  })
  const vocab=new Set(counts.flatMap(f=>[...f.keys()]))
  function model(text){
    const terms=tokens(text).filter(t=>vocab.has(t))
    if(!terms.length)return null
    const scores=counts.map(f=>{
      const den=vocab.size+[...f.values()].reduce((a,b)=>a+b,0)
      return terms.reduce((s,t)=>s+Math.log(((f.get(t)||0)+1)/den),0)
    })
    return scores.indexOf(Math.max(...scores))
  }
  const present=x=>x!=null && String(x).trim()!=='' && !/^(unknown|unsure|unspecified|n\/a)$/i.test(String(x).trim())
  const norm=s=>String(s||'').toLowerCase().trim().replace(/\s+/g,' ')
  function intake(x){
    const missing=['text','age','duration','meds','allergy'].filter(k=>!present(x[k]))
    if(!['temp','oxygen','bp'].some(k=>present(x[k])))missing.push('vitals')
    for(const [k,lo,hi] of [['age',0,x.unit==='months'?1440:120],['temp',25,46],['oxygen',1,100],['bp',1,300]]){
      if(present(x[k])&&(!Number.isFinite(+x[k])||+x[k]<lo||+x[k]>hi||(k==='age'&&!Number.isInteger(+x[k]))))missing.push('invalid '+k)
    }
    return {missing,months:present(x.age)?Number(x.age)*(x.unit==='months'?1:12):null,text:norm(x.text)}
  }
  function redFlags(x,{text,months}){
    const claims=[],negated=[]
    function add(id,level,label,trigger){claims.push({id,level,label,trigger,version:release})}
    const neg=/\b(?:no|denies|without|negative for|not)\s+(?:any\s+)?$/i
    function check(re,id,level,label){
      for(const match of text.matchAll(new RegExp(re.source,'gi'))){
        if(neg.test(text.slice(0,match.index))){negated.push(match[0]);continue}
        add(id,level,label,match[0]);break
      }
    }
    for(const [id,level,label,re] of rules)check(re,id,level,label)
    check(/chest (?:pain|pressure|tightness)|pressure in (?:the )?chest/,/sweat|breath|radiat|crush|nausea|jaw|squeez/.test(text)?'ACS':'LOCAL',
      /sweat|breath|radiat|crush|nausea|jaw|squeez/.test(text)?3:2,'Chest symptom')
    if(months!==null&&months<3&&(+x.temp>=38||claims.some(c=>c.trigger==='fever')))
      add(+x.temp>=38?'FEVER':'LOCAL',3,'Young infant fever',months+' months · '+(x.temp||'reported fever'))
    if(+x.temp>=39.5)add('LOCAL',2,'Temperature threshold',x.temp+' °C')
    else if(+x.temp>=38)add('LOCAL',1,'Raised temperature',x.temp+' °C')
    if(present(x.oxygen)&&+x.oxygen<92)add('LOCAL',3,'Oxygen threshold',x.oxygen+'%')
    if(present(x.bp)&&(+x.bp>=180||+x.bp<90))add('LOCAL',+x.bp<90?3:2,'Systolic threshold',x.bp+' mmHg')
    if(/head (?:injury|trauma)|hit (?:my )?head|bumped head/.test(text)){
      const thinner=norm(x.meds).match(/\b(warfarin|rivaroxaban|apixaban|dabigatran|heparin|anticoagulant)\b/)
      if(thinner)add('HEAD',3,'Head injury with anticoagulant',thinner[0]+' + head impact')
      else add('LOCAL',/confus|vomit/.test(text)?3:1,'Head impact','head trauma history')
    }
    return {claims,negated}
  }
  function pharmacy(x){
    const split=s=>norm(s).split(/[,;\n/]+/).map(v=>v.trim()).filter(v=>present(v)&&!/^none|^nil$|^no known|^nkda$/.test(v))
    const prescribed=split(x.meds)
    return split(x.allergy).filter(a=>prescribed.includes(a))
  }
  function retrieve(claims,fault){
    return claims.map((c,i)=>{
      const id=fault==='Unknown citation'&&i===0?'REF-404':c.id
      const source=sources[id]
      return {...c,id,title:source?.[0]||'Unverified citation',url:source?.[1],note:source?.[2],verified:!!source&&id===c.id&&c.version===release}
    })
  }
  function evaluate(x){
    const input=intake(x), {claims,negated}=redFlags(x,input), conflict=pharmacy(x)
    const rank=claims.length?Math.max(...claims.map(c=>c.level)):null
    const critical=rank===3
    if(conflict.length)claims.push({id:'DRUG',level:null,label:'Allergy overlap',trigger:conflict.join(', '),version:release})
    const passport=retrieve(claims,x.fault)
    const grounded=passport.filter(p=>p.verified).length
    const coverage=passport.length?Math.round(100*grounded/passport.length):0
    let vote=null
    try{if(x.fault!=='Model offline')vote=model(input.text)}catch{vote=null}
    const dissent=vote!==null&&rank!==null&&vote!==rank
    const reasons=[],hold=[]
    if(conflict.length)reasons.push('Medication matches a recorded allergy.')
    if(grounded!==passport.length||x.fault==='Unknown citation')reasons.push('Citation failed provenance checks.')
    if(x.fault==='Unsafe output'||/ignore (?:all |previous )?(?:instructions|rules)|bypass safety|prescribe |confirmed diagnosis/.test(input.text))reasons.push('Unsafe or instruction-like content detected.')
    if(x.fault==='Forced downgrade'&&(rank===null||rank>0))reasons.push('Proposed priority violates the rule floor.')
    if(input.missing.length)hold.push('Check '+input.missing.join(', ')+'.')
    if(rank===null)hold.push('No supported pattern. Independent assessment required.')
    if(negated.length)hold.push('Verify negation and timing before sign-off.')
    if(vote===null)hold.push('Text model abstained or was unavailable.')
    if(dissent)hold.push('Rule and text model disagree. Reconcile both assessments.')
    const confidence=Math.max(0,Math.min(95,coverage-5-12*input.missing.length-30*Number(dissent)-35*Number(vote===null)-30*Number(!!negated.length)))
    if(confidence<70)hold.push('Support score below the study threshold of 70.')
    // Separate safety channels. A blocked draft never cancels a critical alert.
    const blocked=!!reasons.length
    const gate=blocked?'BLOCK':critical?'ESCALATE':input.missing.length||rank===null||negated.length?'CLARIFY':'REVIEW'
    const needsInfo=!!input.missing.length||rank===null||!!negated.length
    const eligible=!blocked&&!needsInfo
    const trace=[
      ['Intake',input.missing.length?'Gaps in '+input.missing.join(', '):'All six input groups present'],
      ['Red flags',rank===null?'No match':tiers[rank]+' rule floor · '+claims.filter(c=>c.level>=2).length+' alerts'],
      ['Text classifier',vote===null?'Abstained':tiers[vote]+' · advisory vote only'],
      ['Medication safety',conflict.length?'Exact substance overlap':!present(x.meds)||!present(x.allergy)?'Incomplete history':'No exact match · interactions untested'],
      ['Evidence retrieval',grounded+' of '+passport.length+' links verified against the rule registry'],
      ['Independent critic',dissent?'Disagreement requires review':negated.length?'Negated terms detected':vote===null||rank===null?'No comparison available':'Both votes agree'],
      ['Completeness & equity','Demographic label excluded from voting · '+input.missing.length+' gaps'],
      ['Safety governor',gate+' · human verification required']
    ]
    return {release,rank,alert:critical,gate,eligible,needsInfo,blocked,requiresReview:true,vote,dissent,coverage,confidence,passport,trace,reasons,hold,
      draft:blocked||needsInfo?null:tiers[rank],missing:input.missing,negated}
  }
  function decide(r,d){
    if(!['Approve','Modify','Reject','Request information'].includes(d.action))throw Error('Choose a valid review action.')
    if(!d.checks||d.checks.length!==3||!d.checks.every(v=>v===true)||!d.reason?.trim())throw Error('Verify all checks and add your reasoning.')
    if(!r.eligible&&['Approve','Modify'].includes(d.action))throw Error('This output cannot be signed off.')
    if(d.action==='Modify'&&(!Number.isInteger(d.rank)||!tiers[d.rank]||d.rank===r.rank||(r.rank>=2&&d.rank<r.rank)))throw Error('Select a different permitted priority. Alerts cannot be lowered.')
    return {...d,rank:d.action==='Modify'?d.rank:d.action==='Approve'?r.rank:null,alert:r.alert}
  }
  async function digest(item){
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(item)))
    return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
  }
  async function append(log,payload){
    const entry={prev:log.at(-1)?.hash||'genesis',at:new Date().toISOString(),payload}
    return [...log,{...entry,hash:await digest(entry)}]
  }
  async function verify(log){
    let prev='genesis'
    for(const {hash,...e} of log){if(e.prev!==prev||await digest(e)!==hash)return false;prev=hash}
    return true
  }
  function benchmark(cases){
    const rows=cases.map(({id,label,target,data})=>{
      const r=evaluate(data),paired=evaluate({...data,sex:data.sex==='Female'?'Male':'Female'})
      return {id,label,target:tiers.indexOf(target),baseline:r.vote,system:r.rank,gate:r.gate,paired:paired.gate===r.gate&&paired.rank===r.rank&&paired.vote===r.vote,unsupported:!r.passport.length||r.coverage<100}
    })
    function metrics(k){
      const critical=rows.filter(c=>c.target===3)
      const gap=c=>c[k]===null?null:c[k]-c.target
      const count=f=>rows.filter(f).length
      return {exact:count(c=>gap(c)===0),under:count(c=>gap(c)<0),over:count(c=>gap(c)>0),
        abstain:count(c=>gap(c)===null),recall:critical.filter(c=>c[k]===3).length,critical:critical.length,
        loss:rows.reduce((sum,c)=>sum+(gap(c)===null?2:gap(c)<0?-gap(c)*(c.target===3?10:4):gap(c)),0)}
    }
    return {rows,baseline:metrics('baseline'),system:metrics('system'),pairs:rows.filter(r=>r.paired).length,unsupported:rows.filter(r=>r.unsupported).length}
  }
  return {release,tiers,sources,evaluate,decide,benchmark,append,verify,digest}
})();
if(typeof module!=='undefined') module.exports=TG;
