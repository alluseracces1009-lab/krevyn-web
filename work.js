'use strict';
let people=[],jobs=[],filter='Open';
const todayIST=(now=Date.now())=>new Date(now+19800000).toISOString().slice(0,10);
const states=['To do','In progress','Blocked','Done'];
const categories=['AI','Web','Python','Security','Design','Content','Editing','Marketing','Business','Communication','Sales','Testing','Database','Automation','Other'];
function resetWork(){
 people=[];jobs=[];filter='Open';$('work').replaceChildren();
}
async function loadWork(){
 const [profiles,tasks,links,events]=await Promise.all([rest('work_profiles?order=name'),rest('work_tasks?order=due,created_at'),
  rest('task_resources?order=created_at.desc').catch(()=>null),rest('team_activity?order=created_at.desc&limit=500').catch(()=>null)]);
 if(me){people=profiles;jobs=tasks;attached=links;activity=Array.isArray(events)?events:null}
}
function capacity(person,all,today){
 const pending=all.filter(t=>t.assignee===person.member&&t.state!=='Done');
 const busy=pending.reduce((n,t)=>n+Number(t.hours),0);
 return {busy,free:person.available_on===today?Math.max(0,person.hours-busy):null,count:pending.length};
}
function suggest(profiles,tasks,category,hours,today){
 const options=profiles.map(p=>({...p,...capacity(p,tasks,today),
  fit:p.skills.toLowerCase().split(',').map(s=>s.trim()).includes(category.toLowerCase())}));
 return options.filter(p=>p.free!==null&&p.free>=hours&&p.free>0)
  .sort((a,b)=>Number(b.fit)-Number(a.fit)||b.free-a.free||a.count-b.count||a.name.localeCompare(b.name))[0];
}
function field(form,label,type,value,attrs={}){
 const parent=el(form,'label',label);
 const input=el(parent,type==='select'?'select':'input','');
 if(type!=='select')input.type=type;
 Object.assign(input,attrs);
 if(value!==undefined)input.value=value;
 return input;
}
function select(form,label,options,value){
 const input=field(form,label,'select');
 for(const [k,v] of options)input.add(new Option(v,k));
 input.value=value;return input;
}
function owners(){return [['','Unassigned'],...people.map(p=>[p.member,p.name])]}
function notify(message){
 $('message').textContent=message;
 $('message').scrollIntoView({block:'nearest'});
}
function submitWork(form,label,fn){
 const button=el(form,'button',label,'primary');
 form.onsubmit=e=>{
  e.preventDefault();task(button,async()=>{
   try{
    const result=await fn();await loadWork();
    if(me&&view==='Team work'){drawWork();notify(result)}
   }catch(e){notify(e.message)}
  })
 }
}
function drawWork(){
 const root=$('work');root.replaceChildren();
 const today=todayIST(),mine=people.find(p=>p.member===me.user_id);
 const open=jobs.filter(t=>t.state!=='Done');
 const completed=jobs.filter(t=>t.state==='Done'&&Date.parse(t.completed_at)>=Date.now()-7*86400000);
 $('stats').textContent=open.length+' open · '+open.filter(t=>t.state==='Blocked').length+' blocked · '+open.filter(t=>t.due<today).length+' overdue · '+completed.length+' completed in 7 days';
  visualBars(root,'Tasks by status',states.map(s=>[s,jobs.filter(t=>t.state===s).length]),jobs.length?null:[4,3,1,2]);
 const team=el(root,'section','','capacity');
 for(const p of people){
  const card=el(team,'div',''),cap=capacity(p,jobs,today);
  el(card,'strong',p.name);
  if(cap.free!==null){const bar=el(card,'progress','');bar.max=Math.max(1,p.hours,cap.busy);bar.value=cap.busy;bar.setAttribute('aria-label',p.name+' · '+cap.busy+' hours assigned of '+p.hours+' available')}
  else atlasArt(card,'time');
  el(card,'p',cap.free===null?'Hours not set':cap.free+'h free today');
  el(card,'span',cap.count+' open · '+cap.busy+'h of work')
 }
 const details=el(root,'details','','panel');details.open=mine.available_on!==today;
 el(details,'summary','My availability and skills');
 const form=el(details,'form','','fields');
 const hours=field(form,'Hours today · IST','number',mine.available_on===today?mine.hours:'',{required:true,min:0,max:24,step:.5});
 const skills=field(form,'Skills, separated by commas','text',mine.skills,{maxLength:400});
 submitWork(form,'Save availability',async()=>{
  const result=await rest('work_profiles?member=eq.'+me.user_id,'PATCH',{skills:skills.value.trim(),hours:Number(hours.value),available_on:todayIST()},true);
  if(!result.length)throw Error('Could not update availability.');
  return 'Availability updated for today.'
 });
 const add=el(root,'details','','panel');el(add,'summary','New task');
 const create=el(add,'form','','fields');
 const title=field(create,'Task title','text','',{required:true,maxLength:180,placeholder:'What needs doing?'});
 const cat=select(create,'Skill',categories.map(c=>[c,c]),'Other');
 const estimate=field(create,'Estimated hours','number',1,{min:.5,max:500,step:.5,required:true});
 const due=field(create,'Due date · IST','date',today,{required:true});
 const owner=select(create,'Assign to',[['auto','Use recommendation'],...owners()],'auto');
 const hint=el(create,'p','','check');
 function recommend(){
  const choice=suggest(people,jobs,cat.value,Number(estimate.value),todayIST());
  hint.textContent=choice?choice.name+' · '+(choice.fit?'Matching skill':'Available generalist')+' · '+choice.free+'h free after open work.':'No confirmed capacity today. Use a manual assignment or leave this task unassigned.';
  return choice?.member||null;
 }
 create.oninput=recommend;recommend();
 submitWork(create,'Create task',async()=>{
  if(!title.value.trim())throw Error('Add a task title.');
  const previous=recommend();await loadWork();const latest=recommend();
  if(owner.value==='auto'&&previous!==latest)throw Error('Capacity changed. Review the new suggestion and submit again.');
  const assignee=owner.value==='auto'?latest:owner.value||null;
  await rest('work_tasks','POST',{title:title.value.trim(),category:cat.value,hours:Number(estimate.value),due:due.value,assignee,campaign_id:create.dataset.campaign,lead_id:create.dataset.lead});
  filter='Open';return 'Task created · '+(people.find(p=>p.member===assignee)?.name||'Unassigned')
 });
 el(root,'p','Recommendations use today’s hours minus all unfinished estimates. Update remaining hours as work progresses. Refresh for team changes.','help');
 const toolbar=el(root,'div','','filters');
 for(const f of ['Open','Mine','Blocked','Overdue','Done','All']){
  const b=el(toolbar,'button',f);b.setAttribute('aria-pressed',f===filter);
  b.onclick=()=>{filter=f;drawWork()}
 }
 const visible=jobs.filter(t=>filter==='All'||(filter==='Mine'&&t.assignee===me.user_id&&t.state!=='Done')||
  (filter==='Overdue'&&t.due<today&&t.state!=='Done')||(filter==='Open'&&t.state!=='Done')||filter===t.state);
 if(!visible.length)el(root,'p',jobs.length?'No tasks in this view.':'Set your availability, then open New task to assign the first piece of work.');
 for(const t of visible){
  const card=el(root,'article','');
  const ownerName=people.find(p=>p.member===t.assignee)?.name||'Unassigned';
  el(card,'small',t.state+' · '+ownerName+' · '+t.category);
  el(card,'h3',t.title);
  el(card,'p',(t.state!=='Done'&&t.due<today?'Overdue · ':'Due ')+t.due+' · '+(t.state==='Done'?0:t.hours)+'h left');
  if(t.update_note)el(card,'p',t.update_note,'check');
  historyPanel(card,t);
  showAttached(card,t);
  if(t.state!=='Done')el(card,'button',t.state==='Blocked'?'Get help with blocker':'Find resources','find').onclick=()=>openResources(t);
  const panel=el(card,'details','');el(panel,'summary','Update task');
  const edit=el(panel,'form','','fields');
  const state=select(edit,'Status',states.map(s=>[s,s]),t.state);
  const who=select(edit,'Owner',owners(),t.assignee||'');
  const remaining=field(edit,'Hours left if open','number',t.hours,{min:.5,max:500,step:.5,required:true});
  const deadline=field(edit,'Due date','date',t.due,{required:true});
  const note=field(edit,'Progress, blocker or resource needed','text',t.update_note,{maxLength:600});
  submitWork(edit,'Save changes',async()=>{
   if(state.value==='Blocked'&&!note.value.trim())throw Error('Describe what is blocking the task.');
   const result=await rest('work_tasks?id=eq.'+t.id+'&updated_at=eq.'+encodeURIComponent(t.updated_at),'PATCH',
    {state:state.value,assignee:who.value||null,hours:Number(remaining.value),due:deadline.value,update_note:note.value.trim()},true);
   if(!result.length)throw Error('This task changed. Refresh before editing it again.');
   if(state.value==='Blocked'){filter='Blocked';return 'Blocked · Select Get help with blocker to find guides and teammates.'}
   return 'Task updated.'
  })
 }
}
