'use strict';
let agendaEpoch=0,agendaView='day';
function resetAgenda(){agendaEpoch++;agendaView='day';$('agenda').replaceChildren()}
function openAgenda(tab){agendaView=tab;choose('Schedule');window.scrollTo(0,0)}
function scheduleShortcut(root){
 const b=hubButton(root,'',()=>openAgenda('day'),'agendaLaunch');
 atlasArt(b,'time');const msg=el(b,'span','');el(msg,'strong','My schedule');
 const next=progressHub().next;
 el(msg,'span',(jobs.filter(t=>t.assignee===me.user_id&&t.state!=='Done').length)+' open · '+(hubState.done&&next>=0?curriculum()[next][2]+' min lesson':'Open Coach')+' · Monday reports');
 el(b,'b','→')
}
function agendaDate(day,offset=0){
 const d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+offset);
 return d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
}
function preparedAt(t){
 return new Date(t).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'})+' IST'
}
function timePlan(day,person,tasks,learner){
 const available=person?.available_on===day?Math.max(0,Math.floor(Number(person.hours)*60)):null;
 let left=available;
 const mine=tasks.filter(t=>t.state!=='Done'&&t.assignee===person?.member);
 mine.sort((a,b)=>Number(b.state==='Blocked')-Number(a.state==='Blocked')||a.due.localeCompare(b.due)||Number(b.state==='In progress')-Number(a.state==='In progress')||a.id.localeCompare(b.id));
 const blocks=mine.map(t=>{
  const blocked=t.state==='Blocked',needed=blocked?10:Math.ceil(Number(t.hours)*60);
  const slot=left===null?null:Math.min(left,needed);
  if(left!==null)left-=slot;
  return {t,blocked,slot,needed}
 });
 const study=learner&&(left===null||learner.minutes<=left);
 if(study&&left!==null)left-=learner.minutes;
 return {blocks,available,left,study,queued:blocks.filter(b=>b.slot!==null&&b.slot<b.needed).length}
}
function studyChoice(day){
 if(!hubState.done)return null;
 const {items,next}=progressHub();
 const due=(hubState.dates||[]).filter(x=>Date.parse(x.finished_at)<=Date.now()-86400000&&items.some(i=>i[0]===x.lesson));
 due.sort((a,b)=>a.lesson.localeCompare(b.lesson));
 const recall=due.length?due[Math.floor(Date.parse(day)/86400000)%due.length].lesson:null;
 const review=recall&&(next<0||new Date(day+'T00:00:00Z').getUTCDay()===0);
 const index=review?items.findIndex(x=>x[0]===recall):next;
 if(index<0)return {title:'Teach a teammate one step',minutes:5,index:0,review:true};
 const item=items[index];
 return {title:item[1],minutes:review?5:item[2],index,review:!!review}
}
function agendaLink(page){
 if(page==='Team work')filter='Mine';
 choose(page);window.scrollTo(0,0)
}
function dailyAgenda(root,days,reviews){
 const day=todayIST(),snapshot=days?.find(r=>r.plan_day===day),person=people.find(p=>p.member===me.user_id);
 const lesson=studyChoice(day),plan=timePlan(day,person,jobs,lesson);
 const {blocks,available,left,study,queued}=plan;
 const hero=el(root,'div','','dayHero');
 el(hero,'small',agendaDate(day)+' · India');
 el(hero,'h2',available===null?'How much time do you have?':available===0?'No hours available today':(available-left)+' min planned');
 el(hero,'p',available===null?'The order is ready. Add today’s hours to get time blocks.':left+' min left of '+available+' min · '+queued+' tasks need more time.');
 if(available>0){
  const bar=el(hero,'progress','');bar.max=available;bar.value=available-left;bar.setAttribute('aria-label','Minutes planned');
 }
 hubButton(hero,available===null?'Set today’s hours':'Adjust hours',()=>{
  choose('Team work');const panel=$('work').querySelector('details');panel.open=true;panel.scrollIntoView({block:'center'})
 });
 el(root,'p',snapshot?'Prepared '+preparedAt(snapshot.prepared_at)+'. The list below reflects the latest board and Coach progress.':days?'Today’s saved plan is pending. Showing live priorities.':'Could not load saved plans. Showing live priorities.','help');
 const steps=el(root,'div','','agendaSteps');
 function step(icon,tag,title,copy,action,fn){
  const node=el(steps,'div','','dayStep');atlasArt(node,icon);
  const body=el(node,'div','');el(body,'small',tag);el(body,'h3',title);el(body,'p',copy);
  if(action)hubButton(body,action,fn)
 }
 if(reviews?.length)step('branch','Team decision · '+reviews.length+' waiting',reviews[0].idea,'Review before tasks are created.','Review proposal',()=>openFlow(reviews[0].idea));
 if(!reviews)el(root,'p','Review queue unavailable. Check Orchestrator.','help');
 if(!blocks.length)step('board','Work','No open tasks assigned','Check the team board for unassigned work or prepare a business plan.','Check team plans',()=>openFlow(''));
 for(const {t,slot,needed,blocked} of blocks){
  const timing=slot===null?needed+' min estimate':slot===0?'Backlog':slot+' min'+(slot<needed?' · partial':'');
  const label=t.due<day?'Overdue':t.due===day?'Due today':'Due '+agendaDate(t.due);
  step(blocked?'search':'board',label+' · '+timing,t.title,
   blocked?'Blocked · Use this time to find help. '+(t.update_note||''):t.state+(slot!==null&&slot<needed?' · '+(needed-slot)+' min still needed.':''),
   blocked?'Get blocker help':'My task board',()=>blocked?openResources(t):agendaLink('Team work'))
 }
 if(lesson)step('book',track()+' · '+lesson.minutes+' min'+(!study?' · waiting for time':available===null?' · suggested':''),lesson.title,
  lesson.review?'Recall the steps aloud, then check yourself in Coach.':'Complete the exercise and knowledge check. Your next plan will reflect your progress.',
  lesson.review?'Practise in Coach':'Start lesson',()=>{hubState.step=lesson.index;agendaLink('Coach')});
 else el(root,'p','Learning progress unavailable. Refresh before selecting a lesson.');
 const reading=el(root,'div','','dayLinks');
 hubButton(reading,'Today’s briefing',()=>agendaLink('Briefing'));hubButton(reading,'Find learning sources',()=>agendaLink('Discover'));
 const archive=el(root,'details','','dayArchive');el(archive,'summary','Saved daily plans · '+(days?.length||0));
 const items=curriculum();
 for(const row of days||[]){
  const c=row.content,details=el(archive,'details','');
  el(details,'summary',agendaDate(row.plan_day)+' · '+c.blocks.length+(c.blocks.length===1?' task':' tasks'));
  el(details,'p','Prepared '+preparedAt(row.prepared_at)+' · '+c.reviews+' team reviews · '+c.path);
  for(const b of c.blocks)el(details,'p',(jobs.find(t=>t.id===b.id)?.title||'Task no longer on board')+' · '+(b.blocked?'Find help · ':'')+(b.minutes===null?'Unscheduled':b.minutes+' min'));
  el(details,'p',c.lesson?'Suggested · '+(items.find(x=>x[0]===c.lesson)?.[1]||c.lesson)+' · '+c.minutes+' min':'Practice and recall');
  if(c.recall)el(details,'p','Recall · '+(items.find(x=>x[0]===c.recall)?.[1]||c.recall))
 }
}
function weeklyArchive(root,rows){
 if(!rows?.length){
  el(root,'p',rows?'No closed weeks yet. The first report is due Monday.':'Reports unavailable. Refresh to retry.');
  hubButton(root,'See rolling seven days',()=>agendaLink('Week in review'));return
 }
 const chooseWeek=select(root,'Reporting week',rows.map(r=>[r.week_start,agendaDate(r.week_start)+' – '+agendaDate(r.week_start,6)]),rows[0].week_start);
 const pane=el(root,'div','');
 function draw(){
  const row=rows.find(r=>r.week_start===chooseWeek.value),w=row.content;
  pane.replaceChildren();
  const hero=el(pane,'div','','dayHero');
  el(hero,'small','Team report · Monday to Sunday');
  el(hero,'h2',w.finished+' completed · '+w.updates+' updates');
  el(hero,'p',w.blocked?'Start by finding help for '+w.blocked+' blocked tasks.':w.late?'Review '+w.late+' overdue tasks before adding work.':w.unassigned?'Find owners for '+w.unassigned+' unassigned tasks.':w.pending?'Check capacity for '+w.pending+' open tasks.':'No open tasks at report time. Pick one idea to validate.');
  hubButton(hero,'Review current board',()=>{filter='Open';choose('Team work')});
  el(pane,'p','Prepared '+preparedAt(row.prepared_at)+'. Completions and updates cover the selected week. Open work, owners and blockers reflect report time.','help');
  const stats=el(pane,'div','','weekGrid');
  for(const [n,label] of [[w.pending,'Open'],[w.blocked,'Blocked'],[w.late,'Overdue'],[w.unassigned,'Unassigned']]){
   const card=el(stats,'div','');el(card,'strong',n);el(card,'span',label)
  }
  el(pane,'h3','Work by teammate');
  const max=Math.max(1,...w.team.map(p=>p.finished));
  for(const p of w.team){
   const card=el(pane,'div','','weekPerson');
   el(card,'strong',p.name);el(card,'span',p.finished+' done · '+p.pending+' open · '+p.blocked+' blocked · '+p.late+' late');
   const bar=el(card,'progress','');bar.max=max;bar.value=p.finished;bar.setAttribute('aria-label',p.name+' · '+p.finished+' completed')
  }
  hubButton(pane,'See rolling seven days',()=>agendaLink('Week in review'))
 }
 chooseWeek.onchange=draw;draw()
}
async function drawAgenda(){
 const epoch=++agendaEpoch,root=$('agenda'),current=me;
 root.replaceChildren();$('stats').textContent='Daily at 7 AM · Reports on Mondays · IST · v0.9.6';
 const nav=el(root,'div','','dayLinks');
 for(const [key,label] of [['day','My day'],['week','Monday reports'],['clock','Automation times']]){
  const b=hubButton(nav,label,()=>{agendaView=key;drawAgenda()});
  b.setAttribute('aria-pressed',String(key===agendaView))
 }
 const body=el(root,'div','');body.textContent='Checking the latest schedule…';
 const safe=async path=>{try{const r=await rest(path);return Array.isArray(r)?r:null}catch{return null}};
 const active=()=>epoch===agendaEpoch&&current===me&&view==='Schedule';
 if(agendaView==='week'){
  const weeks=await safe('weekly_digests?order=week_start.desc&limit=52');
  if(!active())return;body.replaceChildren();weeklyArchive(body,weeks);return
 }
 if(agendaView==='clock'){
  body.replaceChildren();
  for(const [time,title,detail] of [
   ['06:15','Daily intelligence','Collect sources and prepare the briefing.'],
   ['06:25','Learning sources','Gather tutorials for Discover.'],
   ['07:00','Private day plans','Prioritise blocked tasks, then deadlines. Fit the next lesson into remaining time.'],
   ['Mon · 07:00','Shared report','Summarise the previous calendar week for all four members.'],
   ['08:00','Retry','Fill missing daily plans and, on Mondays, a missing report. Existing snapshots stay unchanged.']
  ]){
   const line=el(body,'div','','clockStep');el(line,'strong',time);
   const words=el(line,'div','');el(words,'h3',title);el(words,'p',detail)
  }
  el(body,'p','All times are IST. Jobs run on the server. Optional browser alerts need the app open. Nothing is emailed, assigned or marked complete. Refresh to see new records.','help');return
 }
 try{
  const [days,reviews]=await Promise.all([safe('daily_agendas?order=plan_day.desc&limit=14'),safe('team_runs?state=eq.Review&author=neq.'+encodeURIComponent(me.user_id)+'&order=created_at.asc'),loadWork(),loadHub()]);
  if(!active())return;
  body.replaceChildren();dailyAgenda(body,days,reviews)
 }catch{if(active())body.textContent='Could not refresh the team board. Refresh to retry.'}
}
