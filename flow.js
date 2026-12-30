'use strict';
let flowEpoch=0,flowIdea='';
function resetFlow(){flowEpoch++;flowIdea='';$('flow').replaceChildren()}
function openFlow(idea){flowIdea=idea;choose('Orchestrator');window.scrollTo(0,0)}
const flowName=id=>people.find(p=>p.member===id)?.name||(id?'Former member':'Unassigned');
function flowBrief(idea,log,model,entries,plans,campaigns,leads){
 const [,min,target,,tip]=experiment(idea);
 const {total,willing,paid,next}=verdict(log,model,min,target);
 const stage=decisionStage(log,model,total,willing,paid,min,target);
 const budget=buildOutlook(entries,plans,todayIST(),true).points[0].cash;
 const channels=campaigns.filter(c=>c.idea===idea);
 const pipeline=leads.filter(l=>channels.some(c=>l.campaign_id===c.id)&&openDeal(l));
 const due=pipeline.filter(l=>l.follow_up<=todayIST()).length;
 const gap=next[1],hold=stage==='Hold',revise=['Revise','Reject current offer'].includes(stage);
 const taskList=[
  ['Communication',hold?'Document the blocker and who can resolve it':revise?'Summarise why the offer failed and propose one change':total<min?'Draft interview questions for '+(min-total)+' more buyers':'Review commitments against payment evidence'],
  ['Testing',hold?'Reproduce the blocker with fictional data':log.some(n=>n.kind==='build')?'Audit delivery time and repeatability':'Test a manual prototype with fictional inputs'],
  ['Business',budget<0?'Identify a no-spend alternative and review commitments':model?'Check projected surplus against delivery costs':'Estimate price, setup costs and monthly expenses'],
  [due?'Sales':'Marketing',hold?'List claims to withhold until the risk is resolved':due?'Review '+due+' due follow-ups and contact permissions':channels.length?'Compare campaign results with qualified leads':'Draft a buyer message for internal review']
 ];
 return {stage,gap,tip,total,min,paid,target,budget,channels,pipeline,next:next[2],taskList}
}
function flowDraft(d,idea,profiles,tasks){
 const remaining=[...profiles],picks=[];
 // Reserve matching skills before filling gaps with available generalists.
 for(const exact of [true,false])d.taskList.forEach(([category],i)=>{
  if(picks[i])return;
  const pick=suggest(remaining,tasks,category,1,todayIST());
  if(!pick||(exact&&!pick.fit))return;
  remaining.splice(remaining.findIndex(p=>p.member===pick.member),1);
  picks[i]=pick.member
 });
 return d.taskList.map(([category,title],i)=>{
  const owner=picks[i]||null;
  return {title:(title+' · '+idea).slice(0,180),category,owner,hours:1}
 })
}
function flowWarnings(steps,due){
 const issues=[];
 if(!due||due<todayIST())issues.push('Choose a date from today onward.');
 for(const p of people){
  const hours=steps.filter(s=>s.owner===p.member).reduce((a,b)=>a+b.hours,0);
  const free=capacity(p,jobs,todayIST()).free;
  if(hours&&(free===null||free<hours))issues.push(p.name+' needs '+hours+'h, '+(free===null?'availability unknown':free+'h free')+'.')
 }
 if(steps.some(s=>s.owner&&!people.some(p=>p.member===s.owner)))issues.push('A member is no longer available.');
 return issues
}
async function drawFlow(note=''){
 const root=$('flow'),epoch=++flowEpoch;
 const active=()=>epoch===flowEpoch&&me&&view==='Orchestrator';
 root.replaceChildren();$('stats').textContent='Checking research, budgets and team capacity…';
 try{
  const [ideas,runs,entries,plans,campaigns,leads]=await Promise.all([
   rest('research_ideas?order=last_seen.desc,idea'),readPlanning('team_runs'),
   ...['finance_entries','finance_plans','campaigns','sales_leads'].map(readPlanning),loadWork()
  ]);
  if(!active())return;
  runs.sort((a,b)=>b.created_at.localeCompare(a.created_at));
  const open=runs.filter(r=>['Review','Active'].includes(r.state));
  const titles=[...new Set([...open.map(r=>r.idea),...ideas.map(r=>r.idea)])];
  $('stats').textContent=open.filter(p=>p.state==='Review'&&p.author!==me.user_id).length+' awaiting your review · '+open.filter(p=>p.state==='Active').length+' active · v0.9.6';
  if(note)el(root,'p',note,'check').setAttribute('role','status');
  if(!titles.length){
   el(root,'p','No screened ideas yet. Check intelligence for the next opportunity.');
   hubButton(root,'Explore opportunities',()=>choose('Opportunities'));return
  }
  const unavailable=flowIdea&&!titles.includes(flowIdea);
  if(unavailable)el(root,'p','That idea is not in the research archive. Showing another idea below.','check');
  const idea=flowIdea=titles.includes(flowIdea)?flowIdea:titles[0];
  const selected=ideas.find(i=>i.idea===idea),run=open.find(r=>r.idea===idea);
  const picker=select(root,'Choose a business idea',titles.map(t=>[t,(open.find(x=>x.idea===t)?.state||'Draft')+' · '+t]),idea);
  picker.onchange=()=>openFlow(picker.value);
  const q='?idea=eq.'+encodeURIComponent(idea);
  const [log,[m]]=await Promise.all([rest('research_notes'+q+'&order=created_at.desc&limit=1000'),rest('research_models'+q)]);
  if(!active())return;
  if(log.length>=1000)throw Error('Too many evidence rows');
  const d=flowBrief(idea,log,m,entries,plans,campaigns,leads);
  const hero=el(root,'div','','flowHero');
  el(hero,'small','Business analyst · '+d.stage);el(hero,'h2',idea);
  el(hero,'strong',d.gap);el(hero,'p',d.next);
  const progress=el(hero,'progress','');progress.max=d.min;progress.value=Math.min(d.min,d.total);progress.setAttribute('aria-label','Interviews completed');
  el(hero,'span',d.total+' / '+d.min+' interviews · '+d.paid+' / '+d.target+' paid trials');
  const strip=el(root,'div','','flowStrip');
  const visit=(page)=>{choose(page);window.scrollTo(0,0)};
  const research=()=>{researchTitle=idea;visit('Research')};
  for(const [icon,title,value,action] of [
   ['search','Evidence',log.length+' findings',selected?research:()=>visit('Opportunities')],
   ['money','Month end',inr(d.budget),()=>visit('Planner')],
   ['chart','Campaigns',d.channels.length+' linked',()=>{growthIdea=selected?idea:'';visit('Growth')}],
   ['shop','Sales',d.pipeline.length+' open leads',()=>{salesSource=d.channels.length===1?d.channels[0].id:'';visit('Sales')}]
  ]){
   const b=hubButton(strip,'',action);atlasArt(b,icon);el(b,'span',title);el(b,'strong',value)
  }
  el(root,'p','Month end estimates team cash including pending requests. Campaigns and leads are linked to this idea. Approval only creates internal tasks.','help');
  const guide=el(root,'details','','flowGuide');el(guide,'summary','Evidence, resources and agent links');
  el(guide,'p',d.tip);
  for(const src of selected?.brief?.evidence||[])link(el(guide,'p',''),src.title,src.url);
  hubButton(guide,'Find related guides',()=>{focusTask='';question=idea.slice(0,150);visit('Resources')});
  for(const page of ['Briefing','For me','Opportunities','Research','Finance','Planner','Growth','Sales','Team work','Team notes','Week in review','Assistant','Coach','Discover','Bookmarks','Learning','Education']){
   hubButton(guide,'Open '+(page==='Learning'?'reading list':page),()=>page==='Research'?research():visit(page))
  }
  const box=el(root,'div','','flowBox');
  async function change(button,state,payload){
   if(!active())return;
   button.disabled=true;
   const group=button.closest('.flowActions')||button.parentNode;
   group.querySelectorAll('button').forEach(b=>b.disabled=true);
   try{
    const result=await rest('team_runs'+(run?'?id=eq.'+run.id+'&state=eq.'+run.state:''),run?'PATCH':'POST',payload||{state},true);
    if(!active())return;
    if(result?.[0]?.state!==state)throw Error('Changed');
    await drawFlow(({Review:'Shared for review. No tasks created yet.',Active:'Four tasks added to Team work.',Returned:'Plan returned. You can draft a new version.',Complete:'Plan closed. Review the results with the team.'})[state])
   }catch{
    if(!active())return;
    group.querySelectorAll('button').forEach(b=>b.disabled=false);
    notify('Could not confirm this change. Refresh before retrying. Check for an existing plan, changed capacity or a decision by another member.')
   }
  }
  if(!run)draftFlow(box,d,idea,change);
  else inspectFlow(box,run,d,change);
  const history=runs.filter(p=>p.idea===idea&&['Complete','Returned'].includes(p.state));
  if(history.length){
   const past=el(root,'details','','flowGuide');el(past,'summary','Previous plans · '+history.length);
   for(const p of history){
    el(past,'h3',p.state+' · '+p.created_at.slice(0,10));
    el(past,'p',flowName(p.author)+' · '+(p.reviewer?'Reviewed by '+flowName(p.reviewer):'Withdrawn')+' · '+p.stage);
    for(const s of p.steps)el(past,'p',s.title+' · '+flowName(s.owner))
   }
  }
 }catch{
  if(active()){$('stats').textContent='Could not load the full plan. Refresh to check the latest data.';el(root,'p','Planning is paused until the linked records are available.','check')}
 }
}
function draftFlow(box,d,idea,change){
 el(box,'small','1 · Draft → 2 · Teammate review → 3 · Track');
 el(box,'h2','Divide the work');
 el(box,'p','Start with one hour each. Suggestions favour matching skills and available time. Leave an owner blank if today’s hours are unknown.');
 const team=el(box,'div','','flowTeam');
 for(const p of people){
  const card=el(team,'div',''),free=capacity(p,jobs,todayIST()).free;
  el(card,'strong',p.name);el(card,'span',free===null?'Hours unknown':free+'h free');
  el(card,'span',p.skills||'Skills not set')
 }
 if(people.some(p=>capacity(p,jobs,todayIST()).free===null)){
  el(box,'p','Set today’s hours before editing. Switching pages discards unshared changes.','help');
  hubButton(box,'Set my availability',()=>{choose('Team work');const panel=$('work').querySelector('details');panel.open=true;panel.scrollIntoView({block:'center'})})
 }
 const form=el(box,'form','');
 const due=field(form,'Team deadline · IST','date',todayIST(Date.now()+3*86400000),{min:todayIST(),required:true});
 const grid=el(form,'div','','flowGrid');
 const fields=flowDraft(d,idea,people,jobs).map((step,i)=>{
  const card=el(grid,'div','','flowCard');el(card,'small',(i+1)+' · '+['Buyer evidence','Feasibility','Budget','Market test'][i]);
  const title=el(el(card,'label','Deliverable'),'textarea',step.title);
  Object.assign(title,{required:true,minLength:3,maxLength:180,rows:3});
  const category=select(card,'Skill needed',categories.map(c=>[c,c]),step.category);
  const owner=select(card,'Task owner',owners(),step.owner||'');
  const hours=field(card,'Hours','number',step.hours,{min:.5,max:8,step:.5,required:true});
  return ()=>({title:title.value.trim(),category:category.value,owner:owner.value||null,hours:Number(hours.value)})
 });
 const hint=el(form,'p','','flowHint');hint.setAttribute('role','status');
 const actions=el(form,'div','','flowActions');
 const send=el(actions,'button','Share plan for review','primary');
 function check(){
  const steps=fields.map(f=>f()),issues=flowWarnings(steps,due.value);
  const unassigned=steps.filter(s=>!s.owner).length;
  send.disabled=!!issues.length||steps.some(s=>s.title.length<3);
  hint.textContent=issues.join(' ')||steps.reduce((n,s)=>n+s.hours,0)+'h planned · '+unassigned+' unassigned · Another member must approve.'
  return steps
 }
 form.oninput=check;check();
 form.onsubmit=e=>{e.preventDefault();const steps=check();if(!send.disabled)change(send,'Review',{idea,steps,due:due.value,stage:d.stage})}
}
function inspectFlow(box,run,d,change){
 const review=run.state==='Review',mine=run.author===me.user_id;
 el(box,'small',run.state+' · Due '+run.due);
 el(box,'h2',review?(mine?'Waiting for a teammate':'Review the proposed work'):'Team progress');
 el(box,'p','Proposed by '+flowName(run.author)+(review?'':' · Approved by '+flowName(run.reviewer)));
 const linked=run.task_ids.map(id=>jobs.find(t=>t.id===id));
 const done=linked.filter(t=>t?.state==='Done').length;
 if(!review){
  const bar=el(box,'progress','');bar.value=done;bar.max=4;bar.setAttribute('aria-label','Tasks completed');
  el(box,'strong',done+' / 4 done · '+linked.filter(t=>t?.state==='Blocked').length+' blocked')
 }
 const grid=el(box,'div','','flowGrid');
 run.steps.forEach((s,i)=>{
  const t=linked[i],card=el(grid,'div','','flowCard'),owner=t?t.assignee:s.owner;
  el(card,'small',(i+1)+' · '+(review?s.category:t?.state||'Task unavailable'));
  el(card,'h3',s.title);
  el(card,'p',flowName(owner)+(owner===me.user_id?' · You':'')+' · '+(t?.state==='Done'?0:t?.hours??s.hours)+'h · '+(t?.due||run.due));
  if(t?.update_note)el(card,'p',t.update_note,'check');
  if(t?.state==='Blocked')hubButton(card,'Resolve blocker',()=>openResources(t))
 });
 const actions=el(box,'div','','flowActions');
 if(review){
  const warnings=flowWarnings(run.steps,run.due);
  if(d.stage!==run.stage)warnings.push('The analyst verdict changed from '+run.stage+'. Return this plan for a new review.');
  if(warnings.length)el(box,'p',warnings.join(' '),'check');
  if(!mine)hubButton(actions,'Approve and create 4 tasks',e=>change(e.currentTarget,'Active'),'primary').disabled=!!warnings.length;
  hubButton(actions,mine?'Withdraw proposal':'Return for changes',e=>change(e.currentTarget,'Returned'))
 }else{
  hubButton(actions,'View task board',()=>{filter='All';choose('Team work')},'primary');
  hubButton(actions,'Close completed plan',e=>change(e.currentTarget,'Complete')).disabled=done!==4
 }
}
