'use strict';
let activity=[],socket,pulse,pending,pollTimer,alertTimer,lastDay='',lastAlert='',live=false;
function memberName(id){return people.find(p=>p.member===id)?.name||'Member'}
function historyPanel(card,t){
 const events=activity?.filter(e=>e.task_id===t.id)||[];
 const box=el(card,'details','','timeline');
 el(box,'summary','Comments and history · '+events.length);
 if(!activity){el(box,'p','Activity unavailable. Refresh to retry.');return}
 const form=el(box,'form','');
 const note=field(form,'Comment for the team','text','',{maxLength:1200,required:true});
 const b=el(form,'button','Post comment');
 const list=el(box,'div','');
 function line(e){
  const entry=el(list,'div','');
  el(entry,'small',memberName(e.actor)+' · '+e.kind+' · '+new Date(e.created_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST');
  el(entry,'p',e.body);list.prepend(entry)
 }
 events.reverse().forEach(line);
 form.onsubmit=e=>{e.preventDefault();task(b,async()=>{
  const body=note.value.trim();if(!body)return;
  const [posted]=await rest('team_activity','POST',{task_id:t.id,body},true);
  if(me&&posted){activity?.unshift(posted);note.value='';line(posted);box.querySelector('summary').textContent='Comments and history · '+list.childElementCount}
 })}
}
function drawWeek(){
 const root=$('weekly');root.replaceChildren();
 const since=Date.now()-7*86400000,today=todayIST();
 const completed=jobs.filter(t=>t.state==='Done'&&Date.parse(t.completed_at)>=since);
 const blocked=jobs.filter(t=>t.state==='Blocked');
 const late=jobs.filter(t=>t.state!=='Done'&&t.due<today);
 const open=jobs.filter(t=>t.state!=='Done');
 $('stats').textContent='Past seven days · Current assignments · IST';
 hubButton(root,'View Monday reports',()=>openAgenda('week'));
 const tiles=el(root,'div','','capacity');
 for(const [label,value] of [['Completed',completed.length],['In progress',open.filter(t=>t.state==='In progress').length],['Blocked',blocked.length],['Overdue',late.length]]){
  const tile=el(tiles,'div','');el(tile,'small',label);el(tile,'h2',value)
 }
 const team=el(root,'article','');el(team,'h3','Work by teammate');
 for(const p of people){
  const c=capacity(p,jobs,today),done=completed.filter(t=>t.assignee===p.member).length;
  const row=el(team,'div','','person');el(row,'strong',p.name);
  el(row,'span',done+' done · '+c.count+' open · '+c.busy+'h remaining')
 }
 const next=el(root,'article','');el(next,'h3','Needs attention');
 const risks=[...new Set([...blocked,...late,...open.filter(t=>!t.assignee)])];
 if(!risks.length)el(next,'p','No blocked, overdue or unassigned work.');
 for(const t of risks){
  el(next,'strong',t.title);el(next,'p',[t.assignee?memberName(t.assignee):'Unassigned',t.state,'Due '+t.due,t.update_note].filter(Boolean).join(' · '));
  if(t.state==='Blocked')el(next,'button','Find help','find').onclick=()=>openResources(t)
 }
 el(next,'button','Open board').onclick=()=>{filter='Open';choose('Team work')};
 const last=el(root,'article','');el(last,'h3','Recent activity');
 const recent=(activity||[]).filter(e=>Date.parse(e.created_at)>=since).slice(0,12);
 if(!recent.length)el(last,'p','No recent updates recorded.');
 for(const e of recent){
  el(last,'small',memberName(e.actor)+' · '+e.kind+' · '+todayIST(Date.parse(e.created_at)));
  el(last,'p',(jobs.find(t=>t.id===e.task_id)?.title||'Task')+' — '+e.body)
 }
}
function setting(k,value){
 try{
  const id='krevyn:'+me.user_id+':'+k;
  if(value!==undefined)localStorage.setItem(id,value);
  return localStorage.getItem(id)
 }catch{return null}
}
function alertEnabled(){return me&&'Notification' in window&&Notification.permission==='granted'&&setting('alerts')==='on'}
function remind(){
 if(!alertEnabled()||$('desk').hidden)return;
 const day=todayIST(),due=jobs.filter(t=>t.assignee===me.user_id&&t.state!=='Done'&&t.due<=day).length;
 const id=day+'|'+edition?.stamp+'|'+due;
 if(setting('reminded')===id)return;
 try{
  const {items,next}=progressHub();
  const lesson=hubState.done&&next>=0?' Next lesson · '+items[next][1]:'';
  const monday=new Date(day+'T00:00:00Z').getUTCDay()===1?' Check Monday reports.':'';
  new Notification('Krevyn · Daily update',{tag:'daily-krevyn',body:due+' tasks due or overdue.'+lesson+monday});
  setting('reminded',id)
 }catch{$('message').textContent='Browser alerts unavailable here. Your deadlines are on the board.'}
}
$('remind').onclick=()=>task($('remind'),async()=>{
 if(!('Notification'in window))throw Error('Notifications are unavailable in this browser.');
 if(alertEnabled())setting('alerts','off');
 else{
  if(await Notification.requestPermission()!=='granted')throw Error('Notifications are off in browser settings.');
  if(!me)return;
  setting('alerts','on');remind()
 }
 $('remind').textContent=alertEnabled()?'Alerts on':'Enable alerts'
});
function stopSync(){
 clearInterval(pulse);clearInterval(pollTimer);clearInterval(alertTimer);clearTimeout(pending);
 live=false;alertTimer=null;
 if(socket){socket.onclose=socket.onmessage=socket.onopen=null;socket.close();socket=null}
 activity=[];$('changes').hidden=true
}
function incoming(){
 clearTimeout(pending);
 pending=setTimeout(async()=>{
  if(!me||$('desk').hidden)return;
  if(view==='Schedule'||view==='Orchestrator'||$('memory').open||view==='Discover'||view==='Coach'||view==='Assistant'||view==='Sales'||view==='Growth'||view==='Planner'||view==='Finance'||view==='Research'||playing||document.querySelector('#player audio')?.paused===false||document.querySelector('dialog[open]')||(view==='Team work'&&document.querySelector('#work details[open]'))||view==='Resources'||$('search').value||$('topic').value||document.activeElement?.matches('input,textarea,select')){
   $('changes').hidden=false;return
  }
  try{await openDesk()}catch{$('changes').hidden=false}
 },1100)
}
$('changes').onclick=()=>$('reload').click();
function startSync(){
 $('remind').textContent=alertEnabled()?'Alerts on':'Enable alerts';
 $('remind').title='Notify this browser about the daily edition and due tasks while the app is open';
 remind();
 if(alertTimer)return;
 alertTimer=setInterval(remind,60000);
 let attempt=0;
 function connect(){
  if(socket||!me||!token)return;
  const topic='realtime:team-work';
  let ref=0;
  const ws=new WebSocket(originURL.replace('https:','wss:')+'/realtime/v1/websocket?apikey='+encodeURIComponent(key)+'&vsn=1.0.0');
  socket=ws;
  function send(event,payload,channel=topic){
   if(ws.readyState===1)ws.send(JSON.stringify({event,topic:channel,payload,ref:String(++ref)}))
  }
  ws.onopen=()=>{
   send('phx_join',{config:{broadcast:{self:false},presence:{key:''},postgres_changes:['team_runs','team_activity','work_profiles','team_editions','team_notes'].map(table=>({event:'*',schema:'public',table}))},access_token:token});
   clearInterval(pulse);pulse=setInterval(()=>send('heartbeat',{},'phoenix'),24000)
  };
  ws.onmessage=e=>{
   const msg=JSON.parse(e.data);
   if(msg.event==='system'&&msg.payload?.extension==='postgres_changes'){
    live=msg.payload.status==='ok';$('sync').textContent=live?'Live updates':'Periodic updates'
   }
   if(msg.event==='postgres_changes')incoming();
   if(msg.event==='phx_error'||msg.payload?.status==='error')ws.close()
  };
  ws.onclose=()=>{live=false;socket=null;clearInterval(pulse);$('sync').textContent='Periodic updates'}
 }
 $('sync').textContent='Periodic updates';connect();
 pollTimer=setInterval(()=>{
  if(!me||document.hidden)return;
  if(!live||++attempt%5===0)incoming();
  if(!socket)connect()
 },60000)
}
function refreshChannel(){
 if(socket?.readyState===1)socket.send(JSON.stringify({event:'access_token',topic:'realtime:team-work',payload:{access_token:token},ref:'refresh'}))
}
