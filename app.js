'use strict';
const originURL='https://kewwpzjljdwpensqpqya.supabase.co', key='sb_publishable_tZdKWxMyXwizQQJKoyv0lA_WkRJym5_';
const $=id=>document.getElementById(id);
for(let i=0;i<32;i++){
 const p=document.createElementNS('http://www.w3.org/2000/svg','path');
 p.setAttribute('d','M-20 '+(407+i*5)+' Q148 '+(303+i*4)+' 330 '+(352+i*6)+' T760 '+(172+i*9));
 $('hills').append(p);
}
let token='',me,edition,saves=[],notes=[],view='Briefing',selected,expires;
function clearSession(message=''){
 resetFactor();resetWork();resetResources();
 clearTimeout(expires);
 token='';me=edition=selected=null;saves=[];notes=[];
 $('compose').close();$('list').replaceChildren();$('desk').hidden=true;
 for(const f of document.forms)f.reset();
 $('entry').hidden=false;$('login').hidden=false;$('change').hidden=true;$('alert').textContent=message;
 $('name').textContent='';$('search').value='';$('lang').value='en';
}
async function request(path,method='GET',payload,represent=false){
 const before=token;
 const headers={apikey:key,'Content-Type':'application/json'};
 if(token)headers.Authorization='Bearer '+token;
 if(represent)headers.Prefer='return=representation';
 const res=await fetch(originURL+path,{method,headers,body:JSON.stringify(payload),cache:'no-store',credentials:'omit'});
 if(before!==token)throw Error('Session changed.');
 if(!res.ok){
  if(token&&res.status===401)clearSession('Sign in again to continue.');
  throw Error(path.includes('/factors/')?'Verification failed. Try the newest code or sign in again.':
   path.includes('token?')?'Sign-in failed. Check your details and try again.':
   path.endsWith('/user')?'Choose another strong password and try again.':'Could not complete the request. Refresh and try again.');
 }
 const body=await res.text();return body?JSON.parse(body):null;
}
const rest=(path,...args)=>request('/rest/v1/'+path,...args);
async function task(button,fn){
 if(button.disabled)return;
 button.disabled=true;$('message').textContent=$('alert').textContent='';
 try{await fn()}catch(e){$($('desk').hidden?'alert':'message').textContent=e.message}
 finally{button.disabled=false}
}
async function logout(){
 try{await request('/auth/v1/logout?scope=local','POST')}finally{clearSession()}
}
function passwordScreen(){
 $('desk').hidden=true;$('entry').hidden=false;$('login').hidden=true;
 $('change').hidden=false;$('next').focus();
}
$('logout').onclick=$('cancel').onclick=()=>logout().catch(()=>clearSession('Signed out locally.'));
$('reset').onclick=passwordScreen;
$('login').onsubmit=e=>{
 e.preventDefault();
 task(e.submitter,async()=>{
  const password=$('password').value;$('password').value='';
  const auth=await request('/auth/v1/token?grant_type=password','POST',{email:$('email').value.trim(),password});
  await startVerification(auth);
 })
};
$('change').onsubmit=e=>{
 e.preventDefault();task(e.submitter,async()=>{
  if($('next').value!==$('again').value)throw Error('The passwords do not match.');
  await request('/auth/v1/user','PUT',{password:$('next').value,data:{starter:false}});
  await logout().catch(()=>clearSession());
  $('alert').textContent='Password saved. Sign in with your new password.';
 })
};
function el(parent,tag,txt,cls=''){
 const n=document.createElement(tag);n.className=cls;n.textContent=txt;parent.append(n);return n;
}
function link(parent,title,url){
 try{const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password)throw Error();
 const a=el(parent,'a',title);a.href=u.href;a.target='_blank';a.rel='noopener noreferrer'}
 catch{el(parent,'span',title)}
}
async function openDesk(){
 const [latest,bookmarks,threads]=await Promise.all([
 rest('team_editions?select=content&order=created_at.desc&limit=1'),
 rest('my_bookmarks?select=url,title&order=created_at.desc'),
 rest('team_notes?select=owner_id,body,url,title,created_at&order=created_at.desc&limit=100'),loadWork()]);
 if(!me)return;
 edition=latest[0]?.content;saves=bookmarks;notes=threads;
 $('name').textContent=me.display_name;
 $('stamp').textContent=edition?.stamp||'Awaiting first edition';
 $('entry').hidden=true;$('desk').hidden=false;choose(view)
}
$('reload').onclick=e=>task(e.currentTarget,openDesk);
function rows(){
 if(view==='Bookmarks')return saves;
 if(view==='Team notes')return notes;
 if(!edition)return [];
 if(view==='For me')return (edition.readers[me.display_name]||[]).map(url=>edition.groups.Briefing.find(r=>r.url===url)).filter(Boolean);
 return edition.groups[view]||[];
}
function choose(name){
 view=name;$('search').value='';$('menu').replaceChildren();
 for(const label of ['Briefing','For me','Team work','Resources','Opportunities','Learning','Bookmarks','Team notes']){
  const b=el($('menu'),'button',label,label===view?'active':'');b.onclick=()=>choose(label)
 }
 $('heading').textContent=view==='Briefing'?'Team briefing':view;
 $('message').textContent='';
 $('work').hidden=view!=='Team work';
 $('resources').hidden=view!=='Resources';
 document.querySelector('.bar').hidden=$('list').hidden=['Team work','Resources'].includes(view);
 if(view==='Resources'){drawResources();return}
 searchRun++;
 if(view==='Team work'){drawWork();return}
 $('topic').replaceChildren(new Option('All topics',''));
 for(const t of [...new Set(rows().map(r=>r.topic).filter(Boolean))].sort())$('topic').add(new Option(t,t));
 $('topic').hidden=$('lang').hidden=['Team notes','Bookmarks'].includes(view);
 render();
}
function render(){
 const q=$('search').value.trim().toLowerCase();
 const filtered=rows().filter(r=>(!$('topic').value||$('topic').value===r.topic)&&[r.title,r.body,r.topic,r.source,r.kn,r.hi].join(' ').toLowerCase().includes(q));
 const details={'Bookmarks':'Private to your account','Team notes':'Shared with the team · latest 100 notes','For me':'Matched to your interests','Opportunities':'Check eligibility and closing dates before applying'};
 $('stats').textContent=filtered.length+' shown · '+(details[view]||(edition?edition.count+' links from '+edition.feeds+' feeds':'No edition yet'));
 const list=$('list');list.replaceChildren();
 if(!filtered.length)el(list,'p',q?'No results. Try a different search.':view==='Bookmarks'?'Use Save privately on any story to find it here.':view==='Team notes'?'Share a note on a story to start the conversation.':'No matching stories in this edition.');
 for(const r of filtered){
  const card=el(list,'article','');
  if(r.source)el(card,'small',[r.topic,r.source,r.published?.slice(0,10)].filter(Boolean).join(' · '));
  if(r.body)el(card,'small',(r.owner_id===me.user_id?'You':people.find(p=>p.member===r.owner_id)?.name||'Team member')+' · '+new Date(r.created_at).toLocaleString());
  link(el(card,'h3',''),r.title,r.url);
  const lang=$('lang').value;
  if(lang!=='en'&&r.source)el(card,'p',r[lang]?'Machine translation · '+r[lang]:'Translation unavailable.').lang=lang;
  if(r.body||r.excerpt)el(card,'p',r.body||r.excerpt);
  if(r.check)el(card,'p',r.check,'check');
  if(r.other)link(card,'Related coverage · '+r.other.source,r.other.href);
  const foot=el(card,'footer',''),saved=saves.some(x=>x.url===r.url);
  const b=el(foot,'button',saved?'Remove bookmark':'Save privately');
  b.onclick=()=>task(b,async()=>{
   if(saved){
    await rest('my_bookmarks?url=eq.'+encodeURIComponent(r.url),'DELETE');
    saves=saves.filter(x=>x.url!==r.url)
   }else{
    const item={url:r.url,title:r.title};await rest('my_bookmarks','POST',item);saves.unshift(item)
   }
   render();
  });
  if(jobs.some(t=>t.state!=='Done'))el(foot,'button','Link to task').onclick=()=>pickTask(r);
  el(foot,'button','Share a note').onclick=()=>{
   selected=r;$('story').textContent=r.title;$('body').value='';$('compose').showModal()
  };
 }
}
$('dismiss').onclick=()=>$('compose').close();
$('note').onsubmit=e=>{
 e.preventDefault();task(e.submitter,async()=>{
  const body=$('body').value.trim();if(!body)return;
  $('compose').close();
  await rest('team_notes','POST',{title:selected.title,url:selected.url,body});
  view='Team notes';await openDesk();
 })
};
for(const id of ['search','topic','lang'])$(id).oninput=render;
window.addEventListener('pagehide',()=>clearSession());
