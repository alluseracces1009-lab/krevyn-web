'use strict';
let attached=[],focusTask='',question='',searchRun=0;
let conversation=[],contextTerms=[],contextId='';
function clearChat(){conversation=[];contextTerms=[];contextId=''}
const ignoreWords=new Set('the a an how to can i we this that of for and or as is be my with on from in at your need needs help resources resource get work task fix create build trying setup cannot not working using please new other issue when into find guide our learn use any why me about setting up set want it do does what problems problem has have'.split(' '));
function keywords(s){
 return [...new Set(s.toLowerCase().match(/[a-z0-9]+/g)||[])].filter(w=>!ignoreWords.has(w)&&w.length>=2&&w.length<=32&&!/^\d+$/.test(w)).slice(0,12)
}
function overlap(terms,text){
 const words=new Set(text.toLowerCase().match(/[a-z0-9]+/g)||[]);
 return terms.filter(word=>words.has(word));
}
function rankGuides(terms){
 return guides.map(g=>({...g,hits:overlap(terms,g.tags+' '+g.title)}))
  .filter(g=>g.hits.length).sort((a,b)=>b.hits.length-a.hits.length).slice(0,3)
}
function resetResources(){
 searchRun++;attached=[];focusTask=question='';$('resources').replaceChildren();
 $('chooseTask')?.remove()
}
function openResources(t){
 focusTask=t.id;question='';choose('Resources');$('heading').scrollIntoView()
}
function showAttached(card,t){
 const links=attached?.filter(r=>r.task_id===t.id);
 if(!links){el(card,'p','Task links unavailable. Refresh to retry.');return}
 if(!links.length)return;
 const group=el(card,'div','','linked');el(group,'small','Team resources');
 for(const r of links){
  const line=el(group,'div','');link(line,r.title,r.url);
  el(line,'span',' · '+(people.find(p=>p.member===r.added_by)?.name||'Member'));
  if(r.added_by===me.user_id){
   const remove=el(line,'button','Unlink');remove.type='button';
   remove.onclick=()=>task(remove,async()=>{
    await rest('task_resources?task_id=eq.'+t.id+'&url=eq.'+encodeURIComponent(r.url),'DELETE');
    if(!me)return;
    attached=attached.filter(x=>x!==r);line.remove();
    if(!group.querySelector('div'))group.remove();
   })
  }
 }
}
async function attach(t,r){
 if(!t||!attached)throw Error('Refresh to load task links.');
 if(attached.some(a=>a.task_id===t.id&&a.url===r.url))return;
 const [saved]=await rest('task_resources','POST',{task_id:t.id,url:r.url,title:r.title},true);
 if(me&&saved)attached.unshift(saved)
}
function pickTask(r){
 const dialog=el(document.body,'dialog','');dialog.id='chooseTask';
 const form=el(dialog,'form','');el(form,'h2','Link to task');el(form,'p',r.title);
 const available=jobs.filter(t=>t.state!=='Done');
 const which=select(form,'Visible to all members',available.map(t=>[t.id,t.title]),available[0].id);
 const button=el(form,'button','Attach resource','primary');
 const cancel=el(form,'button','Cancel');cancel.type='button';cancel.onclick=()=>dialog.close();
 dialog.onclose=()=>dialog.remove();
 form.onsubmit=e=>{
  e.preventDefault();dialog.close();
  task(button,async()=>{await attach(available.find(t=>t.id===which.value),r);notify('Resource linked to the task.')})
 };
 dialog.showModal()
}
function resourceCard(root,r,t,label,why){
 const card=el(root,'article','');
 el(card,'small',label);link(el(card,'h3',''),r.title,r.url);
 if(why)el(card,'p',why,'help');
 if(r.check)el(card,'p',r.check,'check');
 const foot=el(card,'footer','');
 if(t){
  const linked=attached?.some(a=>a.task_id===t.id&&a.url===r.url);
  const add=el(foot,'button',linked?'Linked to task':'Attach to task');
  add.disabled=!!linked||!attached;
  add.onclick=()=>task(add,async()=>{
   await attach(t,r);if(!me)return;
   add.textContent='Linked to task';add.onclick=null;notify('The team can now open this link from the task.')
  })
 }
 const b=el(foot,'button',saves.some(s=>s.url===r.url)?'Bookmarked':'Save privately');
 b.disabled=saves.some(s=>s.url===r.url);
 b.onclick=()=>task(b,async()=>{
  const item={title:r.title,url:r.url};await rest('my_bookmarks','POST',item);
  if(me){saves.unshift(item);b.textContent='Bookmarked';b.onclick=null}
 })
}
function teammate(root,terms,t){
 const choices=people.filter(p=>p.member!==me.user_id&&p.member!==t?.assignee)
  .map(p=>({...p,hits:overlap(terms,p.skills),free:capacity(p,jobs,todayIST()).free}))
  .filter(p=>p.hits.length&&p.free!==0)
  .sort((a,b)=>b.hits.length-a.hits.length||(b.free||0)-(a.free||0));
 const p=choices[0];
 if(p)return el(root,'p','Ask '+p.name+' about '+p.hits.join(', ')+' · '+(p.free===null?'availability not set':p.free+'h free today')+'. No message sent.','check').textContent
}
function drawResources(){
 const root=$('resources');root.replaceChildren();searchRun++;
 const pending=jobs.filter(t=>t.state!=='Done');
 const blocked=pending.filter(t=>t.state==='Blocked');
 $('stats').textContent=blocked.length+' blocked · '+guides.length+' reference guides · Team intelligence archive';
 const form=el(root,'form','','panel');
 if(!pending.some(t=>t.id===focusTask))focusTask='';
 const which=select(form,'Task context',[['','Independent search'],...pending.map(t=>[t.id,t.state+' · '+t.title])],focusTask);
 const active=pending.find(t=>t.id===focusTask);
 if(active){
  if(active.update_note)el(form,'p',active.update_note,'check');
  showAttached(form,active);
 }
 if(contextId!==focusTask){clearChat();contextId=focusTask}
 const chat=el(form,'div','','chat');chat.setAttribute('aria-live','polite');
 const input=field(form,'What do you need help with?','search',question,{maxLength:160,placeholder:'Try Python import error or Google OAuth'});
 const go=el(form,'button','Find resources','primary');
 const actions=el(form,'div','','prompts');
 el(form,'p','Answers use guides and the news archive. Search terms go to Supabase. Keep passwords, codes and customer details out.','help');
 function showChat(){
  chat.replaceChildren();actions.replaceChildren();
  for(const [q,a] of conversation.slice(-3)){
   el(chat,'p',q,'question');el(chat,'p',a,'reply')
  }
  if(!conversation.length)return;
  for(const prompt of ['What should I try first?','Any related news?','Who can help?','Start over']){
   const b=el(actions,'button',prompt);b.type='button';
   b.onclick=()=>{
    if(prompt==='Start over'){clearChat();focusTask=question='';drawResources();return}
    input.value=prompt;form.requestSubmit(go)
   }
  }
 }
 which.onchange=()=>{focusTask=which.value;question='';drawResources()};
 const result=el(root,'div','');result.setAttribute('aria-live','polite');
 const search=async()=>{
  const run=++searchRun;result.replaceChildren();question=input.value.trim();$('message').textContent='';
  const ask=question||[active?.update_note,active?.title,active?.category].filter(Boolean).join(' ');
  const follow=contextTerms.length&&/^(what should|any related|who can|how about|what about|and |why|next|explain|more|can you)/i.test(ask);
  const terms=follow?[...new Set([...contextTerms,...keywords(ask).filter(k=>!['any','related','news','should','try','first','who'].includes(k))])].slice(0,12):keywords(ask);
  contextTerms=terms;
  if(!terms.length){
   if(question){el(result,'p','Try a tool name, skill or error type.');return}
   if(blocked.length){
    el(result,'h3','Resolve a blocker');
    for(const task of blocked)el(result,'button',task.title,'find').onclick=()=>openResources(task)
   }
   el(result,'h3','Browse reference guides');
   for(const g of guides)resourceCard(result,g,active,new URL(g.url).hostname,'');
   return
  }
  el(result,'p','Searching for · '+terms.join(' · '),'help');
  const helper=teammate(result,terms,active);
  const top=rankGuides(terms);
  showLessons(result,terms);
  if(top.length)el(result,'h3','Start with these guides');
  for(const g of top)resourceCard(result,g,active,new URL(g.url).hostname,'Matched '+g.hits.join(', '));
  const heading=el(result,'h3','Searching team intelligence…');
  const known=new Map();
  for(const r of [...(edition?.groups?.Learning||[]),...(edition?.groups?.Briefing||[])]){
   const hits=overlap(terms,r.title+' '+(r.excerpt||''));
   if(hits.length)known.set(r.url,{...r,matches:hits.length,current:true})
  }
  let offline=false;
  try{
   const found=await rest('rpc/find_resources','POST',{terms});
   for(const r of found)if(!known.has(r.url))known.set(r.url,r)
  }catch{offline=true}
  if(run!==searchRun||!me)return;
  const ranked=[...known.values()].sort((a,b)=>b.matches-a.matches||Number(!!b.current)-Number(!!a.current)||b.published.localeCompare(a.published)).slice(0,6);
  const guide=top[0],news=ranked[0];
  const reading=news?'From '+news.source+' · '+news.title:'I couldn’t find a matching headline in this edition or the available archive.';
  const reply=/^who can/i.test(ask)?(helper||'No teammate with matching skills and spare or unconfirmed time. Add a request in the task comments.'):
   /^any related/i.test(ask)?reading:guide?guide.check+' See “'+guide.title+'” below.':
   news?reading+' I found background coverage, but no step-by-step guide.':'I don’t have enough evidence. Which tool, error message or customer problem are you working on?';
  conversation.push([ask,reply]);conversation=conversation.slice(-4);showChat();input.value='';input.placeholder='Ask a follow-up or enter a new topic';
  heading.textContent=ranked.length?'Related intelligence':'No matching headlines';
  if(offline)el(result,'p','Archive unavailable. Only the current edition was checked. Try again later.');
  if(!ranked.length&&!top.length)el(result,'p','No strong match. Try a shorter query or add the exact tool name to the blocker.');
  for(const r of ranked)resourceCard(result,r,active,r.source+' · '+r.published.slice(0,10),
   (r.current?'Current edition':'Archive')+' · Background reading. Check the original before using it.')
 };
 form.onsubmit=e=>{e.preventDefault();task(go,search)};
 task(go,search)
}
