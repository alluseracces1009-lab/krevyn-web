'use strict';
function dailyScan(p,idea,log,m,next,total,willing,paid){
 const scan=edition?.scout, report=scan?.reports?.[idea.title];
 const panel=el(p,'div','','panel');
 el(panel,'small','DAILY SCAN  /  INDIA');
 if(!report){
  el(panel,'h3','No scan in this edition');
  el(panel,'p','Use Sources for the original reporting. The next collection will check supported ideas again.');
  return;
 }
 const day=todayIST(Date.parse(scan.checked));
 el(panel,'h3',idea.customer);
 el(panel,'p',idea.problem);
 const stale=Date.now()-Date.parse(scan.checked)>36*3600000;
 el(panel,'small',(stale?'Older scan · ':'Checked · ')+day+' IST · Public leads only');
 const groups=[
  ['benchmark','Compare the current workaround','Selected reference. Confirm terms and local pricing directly.'],
  ['complaints','Reported problems','Look for repeat incidents and identify who bore the cost.'],
  ['tools','Software alternatives','GitHub projects matching the search. Check fit, license and maintenance.'],
  ['indicator','India in context','National percentages cannot tell us how many local buyers will pay.'],
  ['news','Companies and market news','Check the original coverage for products and competing offers.'],
  ['discussions','Community discussions','Hacker News stories may be historical or outside India.']
 ];
 const seen=new Set(),refs=[],gaps=[],results=[];
 for(const [key,title,hint] of groups){
  const rows=report[key], items=[];
  for(const item of rows||[]){
   if(!item.url?.startsWith('https://')||seen.has(item.url))continue;
   seen.add(item.url);items.push(item);refs.push(item);
  }
  if(!items.length)gaps.push(title);
  results.push({key,title,hint,rows,items})
 }
 el(panel,'p',refs.length+' links · '+(6-gaps.length)+' of 6 areas with results','check');
 if(gaps.length)el(panel,'p','Needs a manual check · '+gaps.join(', '),'help');
 const memo=el(p,'details','','panel');
 el(memo,'summary','Business brief & pitch draft');
 const brief=el(memo,'div','');
 const f=m&&forecast(m);
 const statements=[
  ['Proposed offer',idea.product],
  ['Buyer and problem',idea.customer+' · '+idea.problem],
  ['Alternative to test',report.benchmark?.[0]?.detail||'Interview buyers about their current workaround.'],
  ['Team evidence',total+' interviews · '+willing+' willing including '+paid+' paid.'],
  ['Monthly scenario',m?'₹'+m.price+' per buyer × '+f.count+' buyers. Estimated surplus / loss ₹'+f.balance+' after variable and fixed costs. Setup ₹'+m.setup+'.':'Pricing and costs are still unknown. Fill in Economics.'],
  ['Feasibility',log.filter(n=>n.kind==='risk').length+' open blockers · '+log.filter(n=>n.kind==='build').length+' delivery tests. '+next[2]],
  ['Pilot proposal',idea.pilot]
 ];
 for(const [name,value] of statements){el(brief,'strong',name);el(brief,'p',value)}
 el(brief,'strong','Research leads · verify before pitching');
 for(const item of refs.slice(0,5))link(brief,item.title,item.url);
 const download=el(memo,'button','Download draft','find');
 download.onclick=()=>{
  const text=[idea.title+' · Internal draft · '+day,...statements.map(([k,v])=>k+'\n'+v),
   'Research leads · verify before pitching',...refs.map(r=>r.title+' · '+r.detail+'\n'+r.url)].join('\n\n');
  const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='Krevyn-'+day+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
 };
 for(const {key,title,hint,rows,items} of results){
  const box=el(p,'details','','panel scanGroup');
  box.open=['benchmark','complaints','indicator'].includes(key)&&items.length>0;
  el(box,'summary',title+' · '+(rows?items.length:'Unavailable'));
  el(box,'p',hint,'help');
  if(!items.length)el(box,'p',rows?'No distinct matches in this scan.':'The provider did not respond successfully. Check again next edition.');
  for(const item of items){
   const card=el(box,'div','','scanLead');link(card,item.title,item.url);
   el(card,'p',item.detail);if(item.price)el(card,'strong',item.price);
   if(['benchmark','tools','indicator','news'].includes(key)){
    const b=el(card,'button','Review for evidence','find');
    b.onclick=()=>{
     const form=p.parentElement.querySelector('form'),source=form.querySelector('input[type=url]');
     if((form.querySelector('textarea').value||source.value||form.querySelector('input').value)&&!confirm('Replace the unsaved evidence draft?'))return;
     form.reset();
     const kind=form.querySelector('select');kind.value=['benchmark','tools'].includes(key)?'alternative':'market';kind.onchange();
     source.value=item.url;
     const tabs=p.parentElement.previousElementSibling;
     Array.from(tabs.children).find(n=>n.textContent==='Evidence').click();
     form.querySelector('textarea').focus()
    }
   }
  }
 }
}
