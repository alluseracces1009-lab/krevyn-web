'use strict';
let salesSource='',salesRun=0;
const salesStages=['New','Contacted','Qualified','Proposal','Won','Lost'];
const openDeal=l=>!['Won','Lost'].includes(l.stage);
function resetSales(){salesSource='';salesRun++;$('sales').replaceChildren()}
function salesDraft(lead,campaign){
 if(!lead.permission||!openDeal(lead))return null;
 const idea=campaign?.idea;
 const key=['New','Contacted'].includes(lead.stage)?'discovery':'pilot';
 const question=edition?.sales?.[idea]?.[key];
 const safe=question&&!(idea?.includes('lending-app')&&/identity|borrower details|verify yourself/i.test(question));
 const ask=safe?question:key==='discovery'?'What happened the last time you faced this problem, and how did you handle it?':'What outcome would make a short trial worthwhile for you?';
 const intro={New:'Thanks for being open to a conversation.',Contacted:'Thanks for your time. May I follow up on our conversation?',Qualified:'I’d like to understand what you need before suggesting a trial.',Proposal:'Did you have a chance to review our proposal?'}[lead.stage];
 return {label:safe?'AI-assisted question · Qwen':'Template question',body:'Hi,\n\n'+intro+' '+ask+'\n\nIf you prefer no further follow-up, please let me know.\nKrevyn'}
}
function leadFields(form,l={}){
 const g=el(form,'div','','financeGrid');
 const label=field(g,'Business or lead alias','text',l.label||'',{minLength:2,maxLength:100,required:true});
 const owner=select(g,'Lead owner',people.map(p=>[p.member,p.name]),l.owner_id||me.user_id);
 const contact=field(g,'Business contact (optional)','text',l.contact||'',{maxLength:140});
 const amount=field(g,'Deal value ₹','number',(l.amount||0)/100,{required:true,min:0,max:100000000,step:.01});
 const due=field(g,'Follow-up date · IST','date',l.follow_up||todayIST(),{required:true});
 const allowed=field(g,'Permission to follow up','checkbox',undefined,{checked:!!l.permission});
 return {amount,due,read:()=>({label:label.value.trim(),owner_id:owner.value,contact:contact.value.trim(),amount:Math.round(amount.valueAsNumber*100),follow_up:due.disabled?null:due.value,permission:allowed.checked})}
}
async function drawSales(msg=''){
 const root=$('sales'),run=++salesRun,today=todayIST();
 root.replaceChildren();$('stats').textContent='Loading deals…';
 try{
  const [leads,notes,groups,tasks,ledger]=await Promise.all(['sales_leads','sales_notes','campaigns','work_tasks','finance_entries'].map(readPlanning));
  if(run!==salesRun||!me||view!=='Sales')return;
  const refresh=m=>run===salesRun&&view==='Sales'&&drawSales(m);
  const receipts=ledger.filter(e=>e.lead_id&&(posted(e)||e.state==='Pending'));
  const open=leads.filter(openDeal),won=leads.filter(l=>l.stage==='Won');
  const due=l=>openDeal(l)&&l.follow_up<=today;
  const sum=items=>items.reduce((s,r)=>s+r.amount,0);
  $('stats').textContent='Sales & CRM · '+open.length+' open · '+open.filter(due).length+' due or overdue · v0.9.1';
  visualBars(root,'Leads by stage',salesStages.map(stage=>[stage,leads.filter(l=>l.stage===stage).length]),leads.length?null:[5,4,3,2,1,0]);
  const cards=el(root,'div','','moneyCards');
  for(const [name,value] of [['Open pipeline',sum(open)],['Won value',sum(won)],['Revenue verified',sum(receipts.filter(posted))]]){
   const box=el(cards,'div','');el(box,'small',name);el(box,'strong',inr(value))
  }
  el(root,'p','Team totals · A won deal counts as revenue only after Finance verifies payment. Every record is visible to all four members.','help');
  const box=el(root,'details','','panel');el(box,'summary','New lead');
  box.open=!leads.length||!!salesSource;
  const form=el(box,'form','');
  const source=select(form,'Lead source',[['','Direct / referral'],...groups.map(c=>[c.id,c.name+' · '+c.channel])],salesSource||'');
  salesSource='';
  const project=field(form,'Finance project','text','General',{required:true,maxLength:64});
  source.onchange=()=>{project.disabled=!!source.value;project.value=groups.find(c=>c.id===source.value)?.name.slice(0,64).trim()||'General'};
  source.onchange();
  const inputs=leadFields(form);
  el(form,'p','One record per deal. Use only necessary business contact details. Leave out personal financial information.','help');
  const create=el(form,'button','Save lead','primary');
  form.onsubmit=e=>{e.preventDefault();task(create,async()=>{
   const data=inputs.read();
   if(data.label.length<2||!project.value.trim())return notify('Add a business name and project.');
   if(leads.some(l=>l.label.toLowerCase()===data.label.toLowerCase()&&openDeal(l))&&!confirm('This alias already has an open deal. Add a separate deal?'))return;
   await rest('sales_leads','POST',{...data,project:project.value.trim(),campaign_id:source.value||null});
   await refresh('Lead added. No message sent.')
  })};
  const filters=el(root,'div','','financeGrid');
  const search=field(filters,'Find lead or project','search','');
  const status=select(filters,'Pipeline',['All','Open','Due','Awaiting payment',...salesStages].map(k=>[k,k]),'All');
  const member=select(filters,'Assigned to',[['','Whole team'],...people.map(p=>[p.member,p.name])],'');
  const list=el(root,'div','');
  leads.sort((a,b)=>(a.follow_up||'z').localeCompare(b.follow_up||'z'));
  const cardsByLead=leads.map(l=>{
   const campaign=groups.find(c=>c.id===l.campaign_id);
   const receipt=receipts.find(e=>e.lead_id===l.id);
   const card=el(list,'section','','panel deal');
   el(card,'small',l.stage+' · '+memberName(l.owner_id)+' · '+(campaign?.name||'Direct / '+l.project));
   el(card,'h3',l.label+' · '+inr(l.amount));
   const payment=receipt?(posted(receipt)?'Payment verified':'Receipt awaiting review'):'Awaiting payment';
   const tip={New:'Understand the problem',Contacted:'Record feedback',Qualified:'Confirm pilot scope',Proposal:'Review the offer',Won:payment,Lost:'Record the reason for closing'}[l.stage];
   el(card,'p',tip+(openDeal(l)?' · '+(due(l)?'Due ':'Next ')+l.follow_up:''),due(l)?'finWarn':'check');
   if(openDeal(l)&&!l.permission)el(card,'p','No permission recorded. Keep follow-up internal.','help');
   const details=el(card,'details','');el(details,'summary','Edit deal and follow-up');
   const edit=el(details,'form','');
   const stage=select(edit,'Deal stage',salesStages.map(k=>[k,k]),l.stage);
   const controls=leadFields(edit,l);
   stage.disabled=controls.amount.disabled=!!receipt;
   stage.onchange=()=>{controls.due.disabled=['Won','Lost'].includes(stage.value);controls.amount.min=stage.value==='Won'?0.01:0};stage.onchange();
   el(edit,'p','Last edited by '+memberName(l.editor)+'. Clear the contact field to remove contact details. Resolve any active receipt before changing the deal value or stage.','help');
   const save=el(edit,'button','Update deal','primary');
   edit.onsubmit=e=>{e.preventDefault();task(save,async()=>{
    const data=controls.read();if(data.label.length<2)return notify('Enter a business or alias.');
    const saved=await rest('sales_leads?id=eq.'+l.id+'&version=eq.'+l.version,'PATCH',{...data,stage:stage.value},true);
    if(!saved.length)return notify('Someone updated this lead. Copy your changes and refresh.');
    await refresh('Deal updated.')
   })};
   const draft=salesDraft(l,campaign);
   if(draft){
    const writing=el(card,'details','');el(writing,'summary','Prepare follow-up');
    el(writing,'p',draft.label+' · Review and send manually. Edits to this draft are temporary.','help');
    const area=el(writing,'textarea','');area.rows=7;area.value=draft.body;area.setAttribute('aria-label','Follow-up draft');
    el(writing,'button','Select message').onclick=()=>{area.focus();area.select()}
   }
   const history=notes.filter(n=>n.lead_id===l.id).sort((a,b)=>b.created_at.localeCompare(a.created_at));
   const log=el(card,'details','');el(log,'summary','Customer feedback · '+history.length);
   const note=el(log,'form','');
   const body=field(note,'Call outcome or objection','text','',{required:true,maxLength:600,minLength:2});
   const post=el(note,'button','Save feedback');
   note.onsubmit=e=>{e.preventDefault();task(post,async()=>{
    if(body.value.trim().length<2)return;
    await rest('sales_notes','POST',{lead_id:l.id,body:body.value.trim()});await refresh('Feedback saved.')
   })};
   for(const n of history){
    el(log,'small',todayIST(Date.parse(n.created_at))+' · '+memberName(n.author));el(log,'p',n.body);
    if(n.author===me.user_id){
     const del=el(log,'button','Remove my note');
     del.onclick=()=>{if(confirm('Remove this note?'))task(del,async()=>{await rest('sales_notes?id=eq.'+n.id,'DELETE');await refresh('Note removed.')})}
    }
   }
   const work=tasks.filter(t=>t.lead_id===l.id);
   for(const t of work)el(card,'p',t.title+' · '+t.state+' · '+t.due+' · '+memberName(t.assignee),'help');
   if(openDeal(l)){
    const existing=work.some(t=>t.state!=='Done');
    el(card,'button',existing?'Open team tasks':'Draft follow-up task','find').onclick=()=>{
     choose('Team work');if(existing)return;
     const f=$('work').querySelectorAll('form')[1];f.parentNode.open=true;
     f.dataset.lead=l.id;if(l.campaign_id)f.dataset.campaign=l.campaign_id;
     f.querySelector('input').value=(l.permission?'Follow up · ':'Review internally · ')+l.label;
     const cat=f.querySelector('select');cat.value='Sales';cat.dispatchEvent(new Event('input'));
     f.querySelectorAll('select')[1].value=l.owner_id;f.querySelector('input[type=date]').value=l.follow_up<today?today:l.follow_up;
     el(f,'p','Linked to sales record '+l.id.slice(0,8)+'. Check current permission in Sales before contacting anyone.','check');f.scrollIntoView({block:'center'})
    }
   }
   if(l.stage==='Won'){
    if(receipt)el(card,'button','Open Finance').onclick=()=>choose('Finance');
    else{
     const paid=el(card,'details','');el(paid,'summary','Record full payment');
     el(paid,'p','Only after receiving '+inr(l.amount)+' in the shared fund. Do not repeat this in Finance.','help');
     const f=el(paid,'form','');
     const date=field(f,'Received on','date',today,{required:true,min:'2000-01-01',max:today});
     const memo=field(f,'Invoice or receipt reference','text','',{required:true,minLength:2,maxLength:100});
     const send=el(f,'button','Submit revenue for review','primary');
     f.onsubmit=e=>{e.preventDefault();task(send,async()=>{
      if(memo.value.trim().length<2)return notify('Enter a receipt reference.');
      await rest('finance_entries','POST',{lead_id:l.id,kind:'Revenue',amount:l.amount,category:'Other',project:l.project,day:date.value,memo:memo.value.trim()});
      await refresh('Receipt submitted. Another member reviews it in Finance.')
     })}
    }
   }
   return {card,l,receipt}
  });
  const empty=el(list,'p',leads.length?'No matches.':'Add your first lead here or open a campaign in Growth.');
  function filterSales(){
   const q=search.value.toLowerCase().trim(),s=status.value;
   for(const {card,l,receipt} of cardsByLead){
    const match=s==='All'||s===l.stage||(s==='Open'&&openDeal(l))||(s==='Due'&&due(l))||(s==='Awaiting payment'&&l.stage==='Won'&&!receipt);
    card.hidden=!match||(member.value&&member.value!==l.owner_id)||!(l.label+' '+l.project).toLowerCase().includes(q)
   }
   empty.hidden=cardsByLead.some(x=>!x.card.hidden)
  }
  search.oninput=status.onchange=member.onchange=filterSales;filterSales();
  if(msg)notify(msg)
 }catch(e){if(run===salesRun&&view==='Sales')$('stats').textContent=e.message}
}
