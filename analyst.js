'use strict';
function decisionStage(log,m,total,willing,paid,min,target){
 const has=k=>log.some(n=>n.kind===k);
 if(has('risk'))return 'Hold';
 if(total>=min&&willing===0)return 'Reject current offer';
 if((m&&forecast(m).balance<=0)||(total>=min&&willing<target))return 'Revise';
 if(total>=min&&paid>=target&&m&&has('build')&&has('market')&&has('alternative'))return 'Go to pilot review';
 return 'Gather evidence'
}
function businessAnalyst(p,idea,log,m,next,total,willing,paid,min,target,tip){
 const model=edition?.analyst,scan=edition?.scout,report=scan?.reports?.[idea.title];
 const draft=model?.checked===scan?.checked&&model?.drafts?.[idea.title];
 const stage=decisionStage(log,m,total,willing,paid,min,target);
 const money=n=>'₹'+n.toLocaleString('en-IN',{maximumFractionDigits:2});
 const f=m&&forecast(m),issue=log.find(n=>n.kind==='risk');
 const title=el(p,'div','','panel');
 el(title,'small','TEAM DECISION  /  RULES');
 el(title,'h2',stage);
 const reason=stage==='Reject current offer'?'No buyer agreed after the interview target was reached. Change the offer and retest before spending.':
  stage==='Revise'&&f?.balance<=0?'The monthly scenario has no surplus. Test price and cost assumptions.':next[2];
 el(title,'p',reason);
 const proof=total+' of '+min+' target interviews · '+willing+' willing · '+paid+' of '+target+' target payments';
 el(title,'strong',proof);
 el(title,'p','Pilot review requires a paid target, positive monthly surplus, market and competitor sources, a delivery test and no open blockers. Check the entries together before committing funds.','help');
 el(title,'button','Draft campaign','primary').onclick=()=>{growthIdea=idea.title;choose('Growth')};
 const ai=el(p,'div','','panel analystNote');
 if(draft){
  el(ai,'small','AI HYPOTHESIS  /  '+model.model+' · '+todayIST(Date.parse(model.checked)));
  el(ai,'h3',draft.question);el(ai,'p',draft.risk);
  el(ai,'p','Follow up · Walk me through the last time this happened. What did you try, how long did it take and what did it cost?','check');
  el(ai,'small','Public inputs · verify the hypothesis with buyers');
  for(const url of draft.sources){
   const s=Object.values(report||{}).flat().find(r=>r?.url===url);
   if(s)link(ai,s.title,url)
  }
 }else{
  el(ai,'strong','No AI draft in this edition');
  el(ai,'p','Use this original interview prompt while waiting for the next scan. '+idea.problem)
 }
 const swot=el(p,'div','','panel');
 el(swot,'h3','SWOT · working assessment');
 const grid=el(swot,'div','','analysisGrid');
 const findings=[
  ['Strength',paid?paid+' buyers recorded as paid. Verify repeat demand.':log.some(n=>n.kind==='build')?'A delivery test is recorded. Review the result.':'No delivery advantage verified yet.'],
  ['Weakness',!m?'Delivery costs and price remain unknown.':!paid?'No recorded payment supports the price yet.':'Retention is still unmeasured.'],
  ['Opportunity',idea.customer+' · '+idea.product],
  ['Threat',issue?.body||draft?.risk||tip]
 ];
 for(const [k,v] of findings){const card=el(grid,'div','');el(card,'strong',k);el(card,'p',v)}
 const compare=el(p,'div','','panel');
 el(compare,'h3','Competitors and substitutes');
 el(compare,'p',tip);
 const alternatives=[...(report?.benchmark||[]),...(report?.tools||[]),...log.filter(n=>n.kind==='alternative').map(n=>({title:n.body,url:n.url,detail:'Team finding'}))];
 for(const a of alternatives){
  const line=el(compare,'div','','analysisGrid');link(line,a.title,a.url);
  el(line,'p',a.price||a.detail+' · Verify price and fit')
 }
 if(!alternatives.length)el(compare,'p','No reference found. Record the buyer’s current workaround.');
 const budget=el(p,'div','','panel');el(budget,'h3','Revenue and launch budget');
 const economics=m?'Monthly price '+money(m.price)+' × '+f.count+' projected buyers. Monthly surplus or loss '+money(f.balance)+'. Setup '+money(m.setup)+'.':'Enter a monthly scenario under Economics to estimate costs and revenue.';
 el(budget,'p',economics);
 let sensitivity='No cost baseline yet.';
 if(m){
  const half=forecast({...m,conversion:m.conversion/2});
  sensitivity='First month before receipts · '+money(m.setup+m.fixed+f.count*m.variable)+'. At half the conversion rate, monthly surplus or loss is '+money(half.balance)+'.';
  el(budget,'p',sensitivity,'check');
  el(budget,'p',f.margin<=0?'Rework delivery cost before offering a subscription.':'Compare a recurring monthly offer with a one-time trial. Track support time and renewals.');
 }
 const size=el(p,'div','','panel');
 el(size,'h3','Market size · annual scenario');
 let sizing='Market size unknown. Obtain comparable buyer counts and pricing.';
 const output=el(size,'p',sizing);
 if(m){
  el(size,'p','Use buyer counts for the same year and segment. Temporary inputs clear when this research file reloads.','help');
  const inputs=el(size,'div','','analysisGrid');
  const counts=['All potential buyers (TAM)','Buyers we can serve (SAM)'].map(s=>field(inputs,s,'number','',{min:1,max:1e9,step:1,required:true}));
  const source=field(size,'Buyer count source · HTTPS','url','',{required:true,pattern:'https://.+'});
  const update=()=>{
   const [all,served]=counts.map(i=>i.valueAsNumber);
   let safe=false;
   try{const u=new URL(source.value);safe=u.protocol==='https:'&&!u.username&&!u.password}catch{}
   if(!safe||![...counts,source].every(i=>i.validity.valid)||served>all||served<m.reach){
    sizing='Enter a source and counts where all buyers ≥ serviceable buyers ≥ reachable buyers ('+m.reach+').'
   }else{
    const annual=n=>money(n*m.price*12);
    sizing='TAM '+annual(all)+' · SAM '+annual(served)+' · SOM '+annual(f.count)+' from '+f.count+' projected paying buyers. Assumes constant monthly pricing and retention. Source supplied by team · '+source.value
   }
   output.textContent=sizing
  };
  size.oninput=update
 }
 const deck=el(p,'div','','panel');
 el(deck,'h3','Internal pitch deck');
 el(deck,'p','Six slides using this scenario and team counts. Review assumptions and source links before sharing.');
 el(deck,'button','Print or save PDF','primary').onclick=()=>{
  const pages=el(document.body,'div','','pitchPages');
  const slides=[
   ['The buyer',idea.customer,idea.problem],
   ['Our offer',idea.product,tip],
   ['Validation',proof,idea.pilot],
   ['Market and alternatives',sizing,alternatives.slice(0,3).map(a=>a.title+' · '+a.url).join('\n')],
   ['Business model',economics,sensitivity],
   ['Decision · '+stage,reason,draft?.question||idea.problem]
  ];
  slides.forEach(([name,one,two],i)=>{
   const page=el(pages,'section','');
   el(page,'small','KREVYN  /  INTERNAL DRAFT  /  '+todayIST()+'  /  '+(i+1)+' OF 6');
   el(page,'h1',name);el(page,'h2',idea.title);el(page,'p',one);el(page,'p',two)
  });
  try{window.print()}finally{pages.remove()}
 }
}
