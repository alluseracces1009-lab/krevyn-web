'use strict';
let privateGoals=null;
const attempts=new Map();
const areasByRoute={schedule:'Schedule',orchestrator:'Orchestrator',today:'Home',work:'Team work',weekly:'Week in review',sales:'Sales',finance:'Finance',research:'Research',growth:'Growth',briefing:'Briefing',resources:'Resources',library:'Bookmarks',learning:'Coach',taskDraft:'Team work'};
function clearMemory(){
 privateGoals=null;attempts.clear();$('memory').ontoggle=null;$('memory').replaceChildren();$('memory').open=false
}
async function loadMemory(){
 const owner=me;
 try{
  const rows=await rest('agent_memory?select=area,body');
  if(owner===me&&owner)privateGoals=new Map(rows.map(r=>[r.area,r.body]))
 }catch{if(owner===me)privateGoals=null}
}
const memoryMode=()=>privateGoals?.get('_routing')==='auto'?'auto':'rules';
async function storeGoal(area,body){
 const cache=privateGoals;
 if(!cache)throw Error('Refresh to reconnect to your private goals.');
 const method=!body?'DELETE':cache.has(area)?'PATCH':'POST';
 const url='agent_memory'+(method==='POST'?'':'?area=eq.'+encodeURIComponent(area));
 const saved=await rest(url,method,method==='POST'?{area,body}:body?{body}:undefined,true);
 if(cache!==privateGoals||saved?.[0]?.area!==area||body&&saved[0].body!==body)throw Error('Refresh to check your saved goal.');
 if(body)cache.set(area,body);else cache.delete(area);
 // Remove stale private context even if an answer was still loading.
 resetAssistant();if(view==='Assistant')drawAssistant();
}
function useSkill(parent,row){
 const card=el(parent,'details','','procedure');
 el(card,'summary',row.title);link(card,'Check source',row.url);
 for(const step of row.lesson.split('\n').filter(Boolean)){
  const label=el(card,'label','');el(label,'input','').type='checkbox';el(label,'span',step)
 }
 el(card,'small','Practice only · resets when you leave')
}
function approvedSkills(area){
 return (hubState.lessons||[]).filter(r=>r.decision==='Approved'&&r.title.startsWith('['+area+'] '))
}
function attachContext(root,route,q){
 const area=route==='finance'&&/budget|plan|runway/i.test(q)?'Planner':route==='briefing'&&/for me/i.test(q)?'For me':route==='research'&&/opportunit/i.test(q)?'Opportunities':areasByRoute[route];
 if(!area)return;
 const goal=privateGoals?.get(area)||privateGoals?.get('Assistant');
 if(goal)el(root,'p','Your saved focus · '+goal,'focusLine');
 const skills=approvedSkills(area);
 const terms=keywords(q);
 const best=skills.sort((a,b)=>overlap(terms,b.lesson+' '+b.title).length-overlap(terms,a.lesson+' '+a.title).length)[0];
 if(best)useSkill(root,best)
}
function drawMemory(message=''){
 const area=view,root=$('memory');
 root.replaceChildren();root.open=!!message;
 const skills=approvedSkills(area),goal=privateGoals?.get(area);
 const top=el(root,'summary','');
 el(top,'strong','Memory & skills');el(top,'span',(goal?'Focus saved · ':'')+skills.length+' reviewed · v0.9.6');
 if(goal)el(root,'p',goal,'focusLine');
 root.ontoggle=()=>{
  if(!root.open||root.querySelector('.memoryBody'))return;
  const box=el(root,'div','','memoryBody');
  if(message)el(box,'p',message,'check').setAttribute('role','status');
  const controls=el(box,'div','','memoryTabs'),panel=el(box,'div','','memoryPanel');
  function personal(){
   el(panel,'h3','Private focus · '+area);
   el(panel,'p','Save one goal for this page. Only you can read it in the app. Keep credentials and customer details out.');
   if(!privateGoals){el(panel,'p','Private memory unavailable. Refresh to reconnect.');return}
   const note=el(el(panel,'label','My goal'),'textarea',goal||'');
   note.maxLength=240;note.placeholder='Example — interview two shop owners this week';
   hubButton(panel,'Save focus',e=>task(e.currentTarget,async()=>{
    if(!note.value.trim())throw Error('Write a goal before saving.');
    await storeGoal(area,note.value.trim());if(view===area)drawMemory('Private focus saved.')
   }),'primary');
   if(goal)hubButton(panel,'Forget focus',e=>task(e.currentTarget,async()=>{
    await storeGoal(area,'');if(view===area)drawMemory('Private focus removed.')
   }));
   if(area==='Home'||area==='Assistant'){
    for(const [name,body] of privateGoals)if(name!==area&&name!=='_routing'){
     const line=el(panel,'div','','focusLine');hubButton(line,name+' goal',()=>choose(name));el(line,'span',body)
    }
   }
  }
  function library(){
   el(panel,'h3','Team skills · '+area);
   if(!hubState.lessons){el(panel,'p','Refresh to reconnect to the library.');return}
   for(const row of skills)useSkill(panel,row);
   if(!skills.length)el(panel,'p','No reviewed checklists here yet. Teach the team a repeatable task.');
   hubButton(panel,'Review submissions',()=>{hubState.filter='Review';choose('Discover')});
   const draft=el(panel,'details','');el(draft,'summary','Propose a skill');
   el(draft,'p','Shared with all four members. Another member must approve it in Discover. Use public sources and fictional examples.');
   const form=el(draft,'form','');
   const title=field(form,'Skill name','text','',{required:true,maxLength:100});
   const source=field(form,'Public source','url','',{required:true,maxLength:1000});
   const inputs=['Starting information','Steps to follow','How to check success'].map(name=>field(form,name,'text','',{required:true,maxLength:260}));
   el(form,'button','Submit skill for review','primary');
   form.onsubmit=e=>{
    e.preventDefault();task(e.submitter,async()=>{
     const url=new URL(source.value);
     if(url.protocol!=='https:'||url.username||url.password||url.href.length>1000)throw Error('Enter an HTTPS link without credentials.');
     if(!title.value.trim()||inputs.some(n=>!n.value.trim()))throw Error('Complete each field.');
     const owner=me;
     const [row]=await rest('team_lessons','POST',{title:'['+area+'] '+title.value.trim(),url:url.href,lesson:inputs.map((n,i)=>['Start','Do','Check'][i]+' · '+n.value.trim()).join('\n')},true);
     if(owner!==me||!row)throw Error('Refresh to check the submission.');
     hubState.lessons?.unshift(row);if(view===area)drawMemory('Skill sent for teammate review.')
    })
   }
  }
  function models(){
   el(panel,'h3','Assistant routing');
   el(panel,'p','Rules handle known questions and calculations. Auto can classify an unclear question on this device. Only the question and topic labels go to the local model. No cloud model or paid API.');
   const choice=el(el(panel,'label','Routing preference'),'select','');
   choice.add(new Option('Rules only','rules'));choice.add(new Option('Auto · rules + local AI','auto'));choice.value=memoryMode();
   const status=el(panel,'p','Checking local support…');
   async function check(){
    let ready=false;
    try{ready=await window.LanguageModel?.availability({expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]})==='available'}catch{}
    status.textContent=ready?'English model available on this device.':'Local model unavailable here. Rules remain active.'
   }
   check();
   hubButton(panel,'Save routing',e=>task(e.currentTarget,async()=>{
    await storeGoal('_routing',choice.value);if(view===area)drawMemory('Routing preference saved.')
   }),'primary').disabled=!privateGoals;
   el(panel,'p','Verified team access required. Saving preferences or goals clears Assistant chat. Team skills are reference text and cannot execute actions.')
  }
  const tabs=[['My focus',personal],['Shared skills',library],['AI & privacy',models]].map(([label,fn])=>hubButton(controls,label,e=>{
   tabs.forEach(b=>b.setAttribute('aria-pressed',String(b===e.currentTarget)));panel.replaceChildren();fn()
  }));
  tabs[0].click()
 }
 if(root.open)root.ontoggle()
}
// Missteps are transient. Only explicit lesson completions persist.
function tutorResponse(result,i,correct,fixes,check){
 const key=curriculum()[i][0],n=attempts.get(key)||0;
 result.replaceChildren();
 if(correct){
  el(result,'strong',n?'You got it. Teach it back.':'Correct. Try a new case.');
  el(result,'span',' '+(n?'Explain what changed in your own words. ':[
   'How would you work without installing anything?',
   'What if the current branch still says main?',
   'What would you change if the assistant invented a date?',
   'Try your solution with two identical enquiries.',
   'Ask a teammate to follow the steps with one missing input.',
   'How would you catch an unrelated change before review?'
  ][i])+' Complete the hands-on exercise before marking it done.');
  attempts.delete(key);return
 }
 attempts.set(key,n+1);
 el(result,'strong',n?'Worked example · '+fixes[0]:'Hint · try again');
 el(result,'span',' '+(n?fixes[1]:check))
}
function reviewDue(root,items){
 const old=(hubState.dates||[]).filter(x=>Date.parse(x.finished_at)<=Date.now()-86400000)
  .sort((a,b)=>Date.parse(a.finished_at)-Date.parse(b.finished_at))
  .map(row=>items.find(x=>x[0]===row.lesson)).filter(Boolean);
 if(!old.length)return;
 const review=el(root,'details','','recall');el(review,'summary','Recall practice · '+old.length+' completed at least a day ago');
 let n=0;
 const body=el(review,'div','');
 function show(){
  const item=old[n];body.replaceChildren();
  el(body,'small',(n+1)+' / '+old.length+' · '+item[1]);el(body,'h3',item[6]);
  hubButton(body,'Reveal answer',e=>{
   e.currentTarget.remove();el(body,'p',item[7][item[8]]+' · '+item[5]);
   hubButton(body,'Practise again',()=>{hubState.step=items.indexOf(item);drawHub()});
   hubButton(body,'I remembered',()=>{if(++n<old.length)show();else body.textContent='Practice complete. Your saved lesson progress is unchanged.'})
  })
 }
 show()
}
