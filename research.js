'use strict';
let researchTitle='', researchRun=0;
function resetResearch(){
 researchTitle='';researchRun++;$('research').replaceChildren();
}
function experiment(title){
 const cases=[
  [/payment disruption/i,5,2,['upi','outage','payment'],'Compare provider status pages with a cashier’s current fallback. Test false alarms using simulated outages only.'],
  [/lending-app/i,3,1,['lending','nbfc','fraud'],'Compare time to check a public example manually. A company listing cannot establish app safety.'],
  [/delivery cost/i,3,2,['delivery','returns','merchant'],'Benchmark the second report against a seller’s spreadsheet. Include refunds and redaction time.'],
  [/ingredient/i,5,2,['vegetable','grocery','inflation'],'Compare the same basket, units and dates with supplier quotes.'],
  [/shift travel/i,3,1,['traffic','congestion','bengaluru'],'Compare a second week with existing route alerts. Avoid personal location data.'],
  [/invoice/i,5,2,['msme','overdue','invoice'],'Compare follow-up time against spreadsheet reminders using synthetic invoices.'],
  [/feature inventory/i,3,1,['ai','compliance','regulation'],'Compare setup time against a shared register. Check for missing owners.']
 ];
 return cases.find(c=>c[0].test(title))||[null,5,2,['business'],'Compare the current workaround with a manual service.'];
}
const evidenceTypes=[['pain','Problem confirmed'],['no','No problem'],['commit','Agreed to buy'],['paid','Paid'],['alternative','Competitor or workaround'],['market','Market size or growth'],['build','Feasibility test'],['risk','Open blocker']];
function forecast(m){
 const margin=Math.round((m.price-m.variable)*100)/100;
 const count=Math.floor(m.reach*Math.round(m.conversion*100)/10000);
 const balance=Math.round((count*margin-m.fixed)*100)/100;
 return {count,margin,balance,threshold:margin>0?Math.ceil(Math.round(m.fixed*100)/Math.round(margin*100)):null,
  months:m.setup===0?0:balance>0?Math.ceil(Math.round(m.setup*100)/Math.round(balance*100)):null};
}
function verdict(log,m,min,target){
 const has=k=>log.some(n=>n.kind===k), buyers=log.filter(n=>n.buyer);
 const paid=buyers.filter(n=>n.kind==='paid').length;
 const willing=paid+buyers.filter(n=>n.kind==='commit').length;
 const checks=[
  [has('risk'),'On hold','Resolve the open blockers before spending.'],
  [buyers.length<min,'Interview buyers','Ask '+(min-buyers.length)+' more about the last incident, lost time and current workaround.'],
  [willing<target,'Revisit the offer','Ask why buyers declined. Test a narrower problem or different price.'],
  [!has('alternative'),'Compare alternatives','Record a competitor’s price or the cost of the current workaround with a source.'],
  [!has('market'),'Check market reach','Source a count of relevant buyers in the target area and check its date.'],
  [!m,'Estimate costs','Model monthly revenue, delivery costs and upfront spending.'],
  [m&&forecast(m).balance<=0,'Revise pricing','Projected income does not cover costs with a surplus. Reduce costs or retest pricing.'],
  [!has('build'),'Check feasibility','Run a manual delivery test. Record the skills, time and data permissions needed. Flag failures as blockers.'],
  [paid<target,'Test payment','Ask committed buyers to pay for a limited trial. Record actual payments separately from promises.']
 ];
 return {paid,willing,total:buyers.length,next:checks.find(c=>c[0])||[true,'Review pilot','Review the evidence together. Check repeat purchases and delivery costs before expanding.']};
}
async function drawResearch(tab='Daily scan',notice=''){
 const root=$('research'),run=++researchRun;
 root.replaceChildren();$('stats').textContent='Loading research…';
 try{
  const cases=await rest('research_ideas?order=last_seen.desc,idea');
  if(!me||run!==researchRun||view!=='Research')return;
  if(!cases.length){$('stats').textContent='The first screened business idea will appear here.';return}
  const row=cases.find(c=>c.idea===researchTitle)||cases[0],idea=row.brief;
  researchTitle=row.idea;
  const query='?idea=eq.'+encodeURIComponent(row.idea);
  const [log,[m]]=await Promise.all([rest('research_notes'+query+'&order=created_at.desc&limit=1000'),rest('research_models'+query)]);
  if(!me||run!==researchRun||view!=='Research')return;
  if(log.length>=1000)throw Error('Evidence may be incomplete. Review the archive before scoring.');
  $('stats').textContent='Business research · '+cases.length+' archived ideas · v0.7.4';
  const pick=select(root,'Shared research file',cases.map(c=>[c.idea,c.idea]),row.idea);
  pick.onchange=()=>{researchTitle=pick.value;drawResearch()};
  hubButton(root,'Coordinate this idea',()=>openFlow(row.idea));
  const [,min,target,terms,tip]=experiment(row.idea);
  const {paid,willing,total,next}=verdict(log,m,min,target);
  const hero=el(root,'div','','decision');
  el(hero,'small','NEXT STEP  /  '+todayIST(Date.parse(row.last_seen))+' edition');
  el(hero,'h2',next[1]);el(hero,'p',next[2]);
  const bar=el(hero,'div','','meters');
  for(const [name,num,goal] of [['Interviews',total,min],['Willing incl. paid',willing,target],['Paid',paid,target]]){
   const box=el(bar,'div','');el(box,'strong',num+' / '+goal);el(box,'div',name);
   Object.assign(el(box,'progress',''),{max:goal,value:Math.min(goal,num)});
  }
  el(root,'p',idea.pilot,'check');
  el(root,'p','Screening guide only. One outcome per buyer. The team checks delivery, repeat demand and evidence quality.','help');
  const tabs=el(root,'div','','switches'),body=el(root,'div','');
  function saveRefresh(msg){if(run===researchRun&&view==='Research')drawResearch(tab,msg)}
  function section(name,fn){
   const b=el(tabs,'button',name);
   b.onclick=()=>{
    tab=name;for(const child of tabs.children)child.setAttribute('aria-pressed',String(child===b));
    for(const child of body.children)child.hidden=child!==page;
   };
   const page=el(body,'div','');page.hidden=true;fn(page);
   if(tab===name)b.click()
  }
  section('Daily scan',p=>dailyScan(p,idea,log,m,next,total,willing,paid));
  section('Analyst',p=>businessAnalyst(p,idea,log,m,next,total,willing,paid,min,target,tip));
  section('Sources',p=>{
   const info=el(p,'div','','panel');
   el(info,'small',idea.customer);el(info,'h3',idea.problem);el(info,'p',idea.product);
   el(info,'strong','What to compare');el(info,'p',tip);
   if(/payment disruption/i.test(row.idea)){
    link(info,'Razorpay status · compare incident coverage','https://status.razorpay.com/');
    link(info,'NPCI · UPI activity measures transactions, not buyer demand','https://www.npci.org.in/what-we-do/upi/upi-ecosystem-statistics');
   }
   if(/lending-app/i.test(row.idea))link(info,'RBI · check registered entities','https://www.rbi.org.in/Scripts/BS_NBFCList.aspx');
   const sources=el(p,'div','','panel');el(sources,'h3','Why this idea surfaced');
   const seen=new Set();
   function source(s){if(!s.url||seen.has(s.url))return;seen.add(s.url);link(sources,s.title,s.url);el(sources,'small',s.source+' · '+String(s.published).slice(0,10))}
   idea.evidence.forEach(source);
   el(sources,'h3','Related reporting');const status=el(sources,'p','Checking the intelligence archive…','help');
   rest('rpc/find_resources','POST',{terms}).then(items=>{
    const before=seen.size;items.forEach(source);
    status.textContent=seen.size>before?'Keyword matches only. Verify relevance before citing.':'No additional matches yet.'
   }).catch(()=>status.textContent='Archive unavailable. Try refreshing later.')
  });
  section('Evidence',p=>evidencePanel(p,row.idea,log,saveRefresh));
  section('Economics',p=>modelPanel(p,row.idea,query,m,saveRefresh));
  section('30-day plan',p=>planPanel(p,idea,tip,next));
  if(notice)notify(notice)
 }catch(e){if(run===researchRun&&view==='Research')$('stats').textContent=e.message}
}
function evidencePanel(p,idea,log,refresh){
 const form=el(p,'form','','panel');
 el(form,'h3','Record a finding');
 el(form,'p','Agree on a unique code per buyer. Leave out names, contacts and financial details. To replace your outcome, remove it below and reuse the code.','help');
 const kind=select(form,'Evidence type',evidenceTypes,'pain');
 const buyer=field(form,'Anonymous buyer code','text','',{placeholder:'SHOP-01',maxLength:24,pattern:'[A-Za-z0-9\\-]{2,24}'});
 const label=el(form,'label','Finding and date');
 const note=el(label,'textarea','');Object.assign(note,{required:true,maxLength:900,minLength:3,rows:3});
 const url=field(form,'Source link · HTTPS','url','',{maxLength:1500,pattern:'https://.+'});
 kind.onchange=()=>{
  buyer.required=['pain','no','commit','paid'].includes(kind.value);
  buyer.parentNode.hidden=!buyer.required;
  url.required=['market','alternative'].includes(kind.value);
  note.placeholder=({market:'Compare two periods with the same units and area. Include buyer counts and dates.',alternative:'Name, price, limitation and date checked',build:'What worked, required skills, time and ongoing maintenance',risk:'What blocks the test and how to resolve it'})[kind.value]||'Date, current workaround, cost and response to the offer';
  url.placeholder=url.required?'Required for this finding':'Optional';
 };kind.onchange();
 const button=el(form,'button','Save evidence','primary');
 form.onsubmit=e=>{
  e.preventDefault();task(button,async()=>{
   const code=buyer.required?buyer.value.toUpperCase():null;
   if(code&&log.some(n=>n.buyer===code))return notify('That buyer is already counted. Review the existing outcome.');
   if(note.value.trim().length<3)return notify('Describe the finding.');
   if(url.value){const u=new URL(url.value);if(u.username||u.password||!u.hostname)return notify('Use a public link without credentials.')}
   await rest('research_notes','POST',{idea,kind:kind.value,buyer:code,body:note.value.trim(),url:url.value||null});
   refresh('Evidence saved.')
  })
 };
 el(p,'h3','Team findings · '+log.length);
 for(const n of log){
  const card=el(p,'div','','panel');
  el(card,'small',memberName(n.author)+' · '+todayIST(Date.parse(n.created_at)));
  el(card,'h3',evidenceTypes.find(([k])=>k===n.kind)?.[1]+(n.buyer?' · '+n.buyer:''));
  el(card,'p',n.body);if(n.url)link(card,'Open source',n.url);
  if(n.author===me.user_id){
   const del=el(card,'button','Remove my entry');
   del.onclick=()=>{if(confirm('Remove this finding from team research?'))task(del,async()=>{
    await rest('research_notes?id=eq.'+n.id,'DELETE');refresh('Finding removed.')
   })}
  }
 }
}
function modelPanel(p,idea,query,m,refresh){
 const form=el(p,'form','','panel');
 el(form,'h3','Monthly scenario in INR');
 el(form,'p','Use one time period. Include staff time and support. Convert weekly offers to monthly estimates.','help');
 const inputs={},grid=el(form,'div','','numbers');
 for(const [key,label,max] of [['reach','Reachable buyers',1e7],['conversion','Expected conversion %',100],['price','Price per buyer ₹',1e7],['variable','Cost per buyer ₹',1e7],['fixed','Fixed costs ₹',1e8],['setup','One-time setup ₹',1e8]]){
  inputs[key]=field(grid,label,'number',m?.[key]??'',{required:true,min:key==='reach'?1:0,max,step:key==='reach'?1:0.01})
 }
 const basis=field(form,'What supports these estimates?','text',m?.basis||'',{required:true,minLength:3,maxLength:500});
 const result=el(form,'div','','check'),button=el(form,'button','Save shared scenario','primary');
 const values=()=>Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.valueAsNumber]));
 form.oninput=()=>{
  if(!Object.values(inputs).every(i=>i.validity.valid)){result.textContent='Fill all six numbers to preview the estimate.';return}
  const data=values(),f=forecast(data),money=n=>'₹'+n.toLocaleString('en-IN',{maximumFractionDigits:2});
  result.replaceChildren();el(result,'strong','Forecast · '+f.count+' buyers · '+money(f.balance)+' monthly surplus / loss');
  el(result,'p','Revenue '+money(data.price*f.count)+' · Contribution per buyer '+money(f.margin));
  el(result,'p',f.threshold===null?'No positive contribution. Revisit price or delivery costs.':'Break-even · '+f.threshold+' buyers'+(f.threshold>data.reach?' (beyond reach)':''));
  el(result,'p',f.months===null?'Setup cost cannot be recovered at this rate.':'Setup payback · '+f.months+' months at constant sales.');
 };form.oninput();
 form.onsubmit=e=>{
  e.preventDefault();task(button,async()=>{
   if(basis.value.trim().length<3)return notify('Describe the assumptions.');
   const data={...values(),basis:basis.value.trim()};
   if(m){
    const saved=await rest('research_models'+query+'&version=eq.'+m.version,'PATCH',{...data,version:crypto.randomUUID()},true);
    if(!saved.length)return notify('Another teammate edited the scenario. Copy your changes and refresh before saving.')
   }else await rest('research_models','POST',{idea,...data});
   refresh('Scenario saved. Estimates are shared across the team.')
  })
 }
}
function planPanel(p,idea,tip,next){
 el(p,'p','Start today · Drafts use the team’s availability and skills. Review the owner and due date before creating a task.','help');
 const steps=[
  [7,'Interview buyers','Communication',idea.customer+' · '+idea.problem],
  [14,'Benchmark alternatives','Business',tip+' Source the local buyer count and compare pricing.'],
  [21,'Test manual delivery','Testing',idea.product+' Check data access and measure minutes per customer.'],
  [30,'Review pilot decision','Sales',idea.pilot+' Review blockers and costs before proceeding.']
 ];
 for(const [day,name,skill,description] of steps){
  const card=el(p,'div','','panel'),title=name+' · '+idea.title;
  el(card,'small','Day '+day+' · '+skill);el(card,'h3',name);el(card,'p',description);
  const job=jobs.find(j=>j.title===title);
  if(job)el(card,'strong',job.state+' · '+(job.assignee?memberName(job.assignee):'Unassigned')+' · '+job.due);
  else el(card,'button','Draft task','find').onclick=()=>{
   choose('Team work');const f=$('work').querySelectorAll('form')[1];f.parentNode.open=true;
   f.querySelector('input').value=title.slice(0,180);
   f.querySelector('input[type=date]').value=todayIST(Date.now()+(day-1)*86400000);
   const cat=f.querySelector('select');cat.value=skill;cat.dispatchEvent(new Event('input'));
   el(f,'p',description+' Current guidance · '+next[2],'check');f.scrollIntoView({block:'center'})
  }
 }
}
