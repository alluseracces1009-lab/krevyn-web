'use strict';
let growthRun=0,growthIdea='';
function resetGrowth(){growthRun++;growthIdea='';$('growth').replaceChildren()}
function safeCampaignDraft(idea){
 const draft=edition?.outreach?.[idea.title]||{hook:edition?.analyst?.drafts?.[idea.title]?.question||'',invitation:'Walk us through the last incident. What did you try first?'};
 if(!draft||/lending-app/i.test(idea.title)||/identity|password|bank details|account number|guarantee|sign up|download/i.test(draft.hook+' '+draft.invitation))return null;
 const terms=idea.title.toLowerCase().match(/[a-z]{5,}/g)||[];
 return terms.some(t=>draft.hook.toLowerCase().includes(t.slice(0,5)))?draft:null
}
function postDraft(idea,channel){
 const draft=safeCampaignDraft(idea);
 const hook=draft?.hook||(/lending-app/i.test(idea.title)?'How did you check which company ran the last lending app you reviewed?':idea.problem),invite=draft?.invitation||'Would you share what happened the last time you faced this?';
 const audience=idea.customer;
 return ({
  LinkedIn:hook+'\n\nWe’re interviewing '+audience+' about how they handle this today. '+invite,
  Instagram:hook+'\n\n'+invite+'\nPlease leave out private details.',
  'Direct outreach':'Hi, we’re talking to '+audience+' for a research project. '+hook+' '+invite,
  Website:hook+'\n\nFor '+audience+'\n'+invite+'\nJoin a research conversation.'
 })[channel]
}
async function drawGrowth(msg=''){
 const proposed=assistantCampaign;assistantCampaign=null;
 const root=$('growth'),run=++growthRun;
 root.replaceChildren();$('stats').textContent='Checking campaigns…';
 try{
  const [ideas,campaigns,plans,entries,tasks,leads]=await Promise.all([rest('research_ideas?order=last_seen.desc,idea'),...['campaigns','finance_plans','finance_entries','work_tasks','sales_leads'].map(readPlanning)]);
  if(run!==growthRun||view!=='Growth'||!me)return;
  const refresh=m=>run===growthRun&&view==='Growth'&&drawGrowth(m);
  campaigns.sort((a,b)=>a.launch.localeCompare(b.launch));
  $('stats').textContent='Marketing & growth · '+campaigns.filter(c=>c.stage==='Running').length+' running · '+campaigns.length+' total · v0.9';
  visualBars(root,'Campaign totals',[['Reach','reach'],['Leads','leads'],['Buyers','buyers']].map(([label,k])=>[label,campaigns.reduce((n,c)=>n+Number(c[k]||0),0)]),campaigns.length?null:[100,20,4]);
  const creation=el(root,'details','','panel');
  el(creation,'summary','New campaign');
  creation.open=!!growthIdea||!campaigns.length;
  if(ideas.length)growthForm(creation,ideas,refresh,proposed);
  else el(creation,'p','A screened business opportunity is needed to start.');
  growthIdea='';
  const toolbar=el(root,'div','','financeGrid');
  const status=select(toolbar,'Campaigns',['All','Mine','Draft','Running','Finished'].map(s=>[s,s]),'All');
  const list=el(root,'div','');
  for(const c of campaigns){
   const card=el(list,'section','','panel growthCard');
   const linked=plans.filter(p=>p.campaign_id===c.id);
   const plan=linked.find(p=>p.state==='Approved'||p.state==='Pending');
   const receipts=entries.filter(e=>linked.some(p=>p.id===e.plan_id)&&posted(e));
   const cost=ledgerTotals(receipts).spend;
   const active=c.stage==='Running';
   el(card,'small',c.launch+' · '+c.channel+' · '+memberName(c.owner_id)+' · '+c.stage);
   el(card,'h2',c.name);el(card,'p',c.idea+' · '+c.audience);
   const progress=el(card,'progress','');progress.max=c.target;progress.value=Math.min(c.leads,c.target);
   el(card,'strong',c.leads+' / '+c.target+' leads · '+c.buyers+' customers');
   el(card,'p',c.reach?'Reached '+c.reach+' · '+(100*c.leads/c.reach).toFixed(1)+'% became leads':'Reach not recorded');
   const paid=receipts.length>0;
   el(card,'p','Promotion · '+(paid?inr(cost)+' recorded':c.budget?inr(c.budget)+' · '+(plan?.state||'No active approval'):'Organic')+' · Cost per customer '+(paid&&c.buyers?inr(Math.round(cost/c.buyers)):'unavailable'),'check');
   if(active&&c.budget&&!plan&&!paid)el(card,'p','Approval stopped. Pause promotion and review the plan.','finWarn');
   el(card,'p',!c.reach?'Choose one audience and record the first results.':!c.leads?'Try a more specific question. Keep the channel fixed for comparison.':!c.buyers?'Ask interested people what prevents a trial.':c.leads>=c.target?'Lead goal reached. Review buyer feedback before increasing spend.':'Compare lead quality with your last outreach.','help');
   const deals=leads.filter(l=>l.campaign_id===c.id);
   const sales=entries.filter(e=>e.lead_id&&posted(e)&&deals.some(l=>l.id===e.lead_id));
   el(card,'p','CRM · '+deals.length+' records · '+deals.filter(l=>l.stage==='Won').length+' won · '+inr(ledgerTotals(sales).Revenue)+' verified revenue. Shown separately from manually entered totals.','help');
   const actions=el(card,'div','','finActions');
   el(actions,'button','Add sales lead').onclick=()=>{salesSource=c.id;choose('Sales')};
   el(actions,'button','View analyst').onclick=()=>{researchTitle=c.idea;choose('Research');drawResearch('Analyst')};
   if(c.stage==='Draft'&&c.budget&&!plan&&!paid){
    const b=el(actions,'button','Request budget');
    b.onclick=()=>task(b,async()=>{
     if(!confirm('Send a one-time '+inr(c.budget)+' request to Planner for '+c.name+'?'))return;
     await rest('finance_plans','POST',{campaign_id:c.id,project:c.name.slice(0,64).trim(),purpose:'Promotion · '+c.name,category:'Marketing',amount:c.budget,due:c.launch<todayIST()?todayIST():c.launch,cadence:'Once'});
     await refresh('Submitted. A different member reviews this in Planner.')
    })
   }
   if(plan)el(actions,'button','Open Planner').onclick=()=>choose('Planner');
   const work=el(card,'details','');el(work,'summary','Team tasks and content calendar');
   for(const t of tasks.filter(t=>t.campaign_id===c.id))el(work,'p',t.due+' · '+t.title+' · '+memberName(t.assignee)+' · '+t.state);
   for(const [title,skill,offset] of [['Prepare copy','Content',-2],['Check claims','Testing',-1],['Publish manually','Marketing',0],['Review results','Business',7]]){
    const date=new Date(Date.parse(c.launch)+offset*86400000).toISOString().slice(0,10);
    const b=el(work,'button',date+' · '+title,'find');
    b.onclick=()=>{
     choose('Team work');const f=$('work').querySelectorAll('form')[1];f.parentNode.open=true;
     f.dataset.campaign=c.id;f.querySelector('input').value=title+' · '+c.name;
     const category=f.querySelector('select');category.value=skill;category.dispatchEvent(new Event('input'));
     f.querySelector('input[type=date]').value=date<todayIST()?todayIST():date;
     el(f,'p','Linked to '+c.name+' · Review the suggested teammate before creating.','check');f.scrollIntoView({block:'center'})
    }
   }
   const details=el(card,'details','');el(details,'summary','Review copy and update results');
   const form=el(details,'form','');
   const copy=copyField(form,c.copy);
   const grid=el(form,'div','','financeGrid');
   const owner=select(grid,'Owner',people.map(p=>[p.member,p.name]),c.owner_id);
   const launch=field(grid,'Launch date','date',c.launch,{required:true});
   const stages=c.stage==='Draft'?['Draft','Running']:active?['Running','Finished']:['Finished'];
   const stage=select(grid,'Status',stages.map(s=>[s,s]),c.stage);
   if(c.stage==='Draft'&&c.budget&&plan?.state!=='Approved'){
    stage.options[1].disabled=true;el(form,'p','Get approval in Planner before marking this campaign Running.')
   }
   const metrics=['reach','leads','buyers'].map(k=>field(grid,k==='buyers'?'New customers':k==='reach'?'People reached':'Leads','number',c[k],{required:true,min:0,max:2147483647,step:1}));
   el(form,'p','Enter cumulative totals for this campaign only. Count distinct people. Cost per customer uses approved linked payments only. Last edit by '+memberName(c.editor)+'.','help');
   const save=el(form,'button','Save campaign changes','primary');
   form.onsubmit=e=>{e.preventDefault();task(save,async()=>{
    const [reach,leads,buyers]=metrics.map(i=>i.valueAsNumber);
    if(leads>reach||buyers>leads)return notify('Reach must cover all leads, and leads must cover all customers.');
    const rows=await rest('campaigns?id=eq.'+c.id+'&version=eq.'+c.version,'PATCH',{owner_id:owner.value,launch:launch.value,copy:copy.value.trim(),stage:stage.value,reach,leads,buyers},true);
    if(!rows.length)return notify('A teammate updated this draft. Copy your changes and refresh.');
    await refresh('Campaign saved. No posts were sent.')
   })}
  }
  status.onchange=()=>Array.from(list.children).forEach((card,i)=>card.hidden=!(status.value==='All'||(status.value==='Mine'?campaigns[i].owner_id===me.user_id:campaigns[i].stage===status.value)));
  if(msg)notify(msg)
 }catch(e){if(run===growthRun&&view==='Growth')$('stats').textContent=e.message}
}
function copyField(form,value){
 const input=el(el(form,'label','Post draft'),'textarea','');
 Object.assign(input,{required:true,minLength:5,maxLength:2000,rows:5,value});return input
}
function growthForm(parent,ideas,refresh,proposed){
 const form=el(parent,'form','');
 const topic=select(form,'Research idea',ideas.map(i=>[i.idea,i.idea]),growthIdea||ideas[0].idea);
 const context=el(form,'p','','check');
 const grid=el(form,'div','','financeGrid');
 const name=field(grid,'Campaign / project','text','',{required:true,minLength:2,maxLength:64});
 const owner=select(grid,'Owner',people.map(p=>[p.member,p.name]),me.user_id);
 const channel=select(grid,'Channel',['LinkedIn','Instagram','Direct outreach','Website'].map(k=>[k,k]),'LinkedIn');
 const launch=field(grid,'Launch date','date',todayIST(Date.now()+3*86400000),{required:true,min:todayIST(),max:todayIST(Date.now()+730*86400000)});
 const target=field(grid,'Target leads','number',5,{required:true,min:1,max:10000000});
 const budget=field(grid,'One-time promotion ₹','number',0,{required:true,min:0,max:100000000,step:.01});
 if(proposed){
  if(proposed.owner)owner.value=proposed.owner;
  channel.value=proposed.channel;
  name.value=(proposed.channel+' · '+topic.value).slice(0,64);
 }
 const audience=field(form,'Audience','text','',{required:true,minLength:2,maxLength:200});
 const copy=copyField(form,'');
 const advice=el(form,'p','','help');
 let previous='',oldTopic=topic.value,oldChannel=channel.value;
 function suggestPost(){
  if(previous&&previous!==copy.value&&!confirm('Replace your edited copy with the new channel draft?')){
   topic.value=oldTopic;channel.value=oldChannel;return
  }
  const idea=ideas.find(i=>i.idea===topic.value).brief;
  if(!previous||oldTopic!==topic.value)audience.value=idea.customer;
  previous=copy.value=postDraft(idea,channel.value);
  oldTopic=topic.value;oldChannel=channel.value;
  context.textContent='Pilot · '+idea.pilot+' '+(edition?.analyst?.drafts?.[topic.value]?.risk||idea.problem);
  const keywords=idea.title.toLowerCase().split(/\s+/).filter(s=>s.length>3).slice(0,4);
  advice.textContent=(safeCampaignDraft(idea)?'AI-assisted draft':'Template draft')+' · Review facts and consent before posting. Suggested search terms from the idea title · '+keywords.join(', ')+'. Zero budget means organic outreach.'
 }
 topic.onchange=channel.onchange=suggestPost;suggestPost();
 const b=el(form,'button','Save campaign draft','primary');
 form.onsubmit=e=>{e.preventDefault();task(b,async()=>{
  const data={idea:topic.value,name:name.value.trim(),owner_id:owner.value,channel:channel.value,launch:launch.value,target:target.valueAsNumber,budget:Math.round(budget.valueAsNumber*100),audience:audience.value.trim(),copy:copy.value.trim()};
  if(data.name.length<2||data.copy.length<5||data.audience.length<2)return notify('Check the campaign name, audience and copy.');
  await rest('campaigns','POST',data);await refresh('Draft shared with your team. Nothing published.')
 })}
}
