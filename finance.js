'use strict';
let financeRun=0,financeMonth='',financeProject='';
const inr=paise=>(paise/100).toLocaleString('en-IN',{style:'currency',currency:'INR'});
const fundKey=r=>r.project.toLowerCase();
const posted=r=>['Approved','Correction'].includes(r.state);
const pendingMoney=r=>['Pending','Correction'].includes(r.state);
const moneyKinds={
 Contribution:'Money you put into the shared fund. Excluded from revenue.',
 Revenue:'Customer income received in the shared fund.',
 Expense:'Paid directly from the shared fund.',
 'Personal spend':'You paid a team cost yourself. This increases expenses and the amount owed to you.',
 Reimbursement:'The fund repaid you for a personal spend. Record only after receipt.',
 Payout:'Profit distribution you actually received. Excluded from operating costs.',
 Budget:'Monthly expense limit for this project. Use one approved limit per month.'
};
function resetFinance(){
 financeRun++;financeMonth=financeProject='';$('finance').replaceChildren();
}
function ledgerTotals(rows){
 const amounts=Object.fromEntries(Object.keys(moneyKinds).map(k=>[k,0]));
 for(const r of rows)if(posted(r))amounts[r.kind]+=Number(r.amount);
 const spend=amounts.Expense+amounts['Personal spend'];
 const profit=amounts.Revenue-spend;
 const owing=amounts['Personal spend']-amounts.Reimbursement;
 const cash=amounts.Contribution+amounts.Revenue-amounts.Expense-amounts.Reimbursement-amounts.Payout;
 return {...amounts,spend,profit,owing,cash,retained:profit-amounts.Payout}
}
async function drawFinance(msg=''){
 const root=$('finance'),run=++financeRun,rows=[];
 root.replaceChildren();$('stats').textContent='Loading shared records…';
 try{
  let cursor='';
  while(true){
   const batch=await rest('finance_entries?order=id.asc&limit=500'+cursor);
   if(run!==financeRun||!me||view!=='Finance')return;
   if(!batch.length)break;
   rows.push(...batch);
   if(batch.length<500)break;
   cursor='&id=gt.'+batch.at(-1).id
  }
  rows.sort((a,b)=>b.day.localeCompare(a.day)||b.created_at.localeCompare(a.created_at));
  const projects=new Map(rows.map(r=>[fundKey(r),r.project]));
  if(!projects.has(financeProject))financeProject='';
  const months=[...new Set([todayIST().slice(0,7),...rows.map(r=>r.day.slice(0,7))])].sort().reverse();
  const reviews=rows.filter(r=>pendingMoney(r)&&r.member!==me.user_id);
  $('stats').textContent='Shared ledger · INR · '+reviews.length+' for you to review · v0.8.1';
  visualBars(root,'Ledger entries · all periods',[['Posted',rows.filter(posted).length],['Pending',rows.filter(r=>r.state==='Pending').length],['Other',rows.filter(r=>!posted(r)&&r.state!=='Pending').length]],rows.length?null:[6,2,1]);
  const top=el(root,'div','','finFilters');
  const month=select(top,'Period',[['','All time'],...months.map(v=>[v,v])],financeMonth);
  const project=select(top,'Project',[['','All projects'],...projects],financeProject);
  const add=el(top,'button','New entry','primary');
  const formBox=el(root,'div','');formBox.hidden=true;
  add.onclick=()=>{
   formBox.hidden=!formBox.hidden;add.textContent=formBox.hidden?'New entry':'Close form';
   if(!formBox.childNodes.length)financeForm(formBox,projects,run)
  };
  const summary=el(root,'div','');
  function render(){
   financeMonth=month.value;financeProject=project.value;
   summary.replaceChildren();
   const scope=rows.filter(r=>!financeProject||fundKey(r)===financeProject);
   const period=scope.filter(r=>r.day.startsWith(financeMonth));
   const life=ledgerTotals(scope),t=ledgerTotals(period);
   const cards=el(summary,'div','','moneyCards');
   for(const [label,n] of [['Cash · all time',life.cash],['Contributions',t.Contribution],['Revenue',t.Revenue],['Expenses',t.spend],['Operating profit',t.profit],['Paid out',t.Payout]]){
    const box=el(cards,'div','');el(box,'small',label);el(box,'strong',inr(n),n<0?'negative':'')
   }
   el(summary,'p','Cash covers the selected project across all dates. Other figures use the selected period. Only approved entries count. A correction stays in totals until voided.','help');
   const advisory=el(summary,'div','','panel');
   el(advisory,'h3','Finance check');
   const warnings=[];
   if(life.cash<0)warnings.push('Negative recorded cash. Check missing contributions and payments.');
   if(life.retained<0)warnings.push('Cumulative loss or payouts above profit · '+inr(-life.retained));
   let reserved=0;
   for(const person of people){
    const own=ledgerTotals(scope.filter(r=>r.member===person.member));
    if(own.owing>0){
     reserved+=own.owing;
     warnings.push('Owed to '+person.name+' · '+inr(own.owing)+' all time.')
    }
    if(own.owing<0)warnings.push(person.name+' has excess reimbursements of '+inr(-own.owing)+'. Check the records.')
   }
   const available=Math.max(0,Math.min(life.retained,life.cash-reserved));
   const share=people.length?Math.floor(available/people.length):0;
   el(advisory,'strong','Equal split preview · '+inr(share)+' each');
   el(advisory,'p','All time · '+inr(available)+' available after recorded payouts and personal costs, capped by cash. '+inr(available-share*people.length)+' left over. No money moves.','help');
   const buckets=new Map();
   for(const r of period.filter(posted)){
    const key=r.day.slice(0,7)+' · '+fundKey(r);
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(r)
   }
   for(const [key,items] of buckets){
    const b=ledgerTotals(items);
    if(!b.Budget){if(b.spend)warnings.push(key+' · '+inr(b.spend)+' spent without a budget.');continue}
    const ratio=b.spend/b.Budget;
    el(advisory,'p',key+' · '+inr(b.spend)+' of '+inr(b.Budget));
    Object.assign(el(advisory,'progress',''),{max:b.Budget,value:Math.min(b.Budget,b.spend)});
    if(ratio>=.8)warnings.push(key+(ratio>1?' · Over budget by '+inr(b.spend-b.Budget):' · '+Math.floor(ratio*100)+'% of budget used.'))
   }
   for(const w of warnings)el(advisory,'p',w,'finWarn');
   if(!period.some(posted))el(advisory,'p','No approved entries here yet. Start with a contribution or a monthly budget.');
   el(summary,'h3','Member breakdown');
   const team=el(summary,'div','','moneyPeople');
   for(const person of people){
    const d=ledgerTotals(period.filter(r=>r.member===person.member));
    const card=el(team,'div','');el(card,'strong',person.name);
    for(const [k,n] of [['Contributed',d.Contribution],['Paid personally',d['Personal spend']],['Reimbursed',d.Reimbursement],['Payouts',d.Payout]]){
     const line=el(card,'div','');el(line,'span',k);el(line,'span',inr(n))
    }
   }
   const cats=new Map();
   for(const r of period.filter(r=>posted(r)&&['Expense','Personal spend'].includes(r.kind)))cats.set(r.category,(cats.get(r.category)||0)+r.amount);
   if(cats.size)el(summary,'p',[...cats].map(([k,n])=>k+' '+inr(n)).join(' · '),'check');
   const bar=el(summary,'div','','finFilters');
   const state=select(bar,'Ledger',[['','All entries'],['review','Needs my review'],['Pending','Pending'],['Approved','Approved'],['Correction','Corrections'],['Rejected','Rejected'],['Voided','Voided']],'');
   const owner=select(bar,'Recorded by',[['','All members'],...people.map(p=>[p.member,p.name])],'');
   const csv=el(bar,'button','Export CSV');
   const list=el(summary,'div','');
   function show(){
    list.replaceChildren();
    const shown=period.filter(r=>(!owner.value||r.member===owner.value)&&(!state.value||(state.value==='review'?reviews.includes(r):r.state===state.value)));
    csv.disabled=!shown.length;csv.onclick=()=>financeExport(shown);
    if(!shown.length)el(list,'p','No matching entries.');
    for(const r of shown)financeRow(list,r,run)
   }
   state.onchange=owner.onchange=show;show()
  }
  month.onchange=project.onchange=render;render();
  if(msg)notify(msg)
 }catch(e){if(run===financeRun&&view==='Finance')$('stats').textContent=e.message}
}
function financeForm(parent,projects,run){
 const form=el(parent,'form','','panel');
 el(form,'h3','Record for '+me.display_name);
 el(form,'p','Use one entry per event. Record only completed payments. Leave out bank details, passwords and card numbers. A teammate must review each entry.','help');
 const grid=el(form,'div','','financeGrid');
 const kind=select(grid,'Entry type',Object.keys(moneyKinds).map(k=>[k,k]),'Contribution');
 const amount=field(grid,'Amount in INR','number','',{min:.01,max:100000000,step:.01,required:true});
 const day=field(grid,'Date · IST','date',todayIST(),{min:'2000-01-01',max:todayIST(),required:true});
 const project=field(grid,'Project name','text',projects.get(financeProject)||'General',{maxLength:64,required:true});
 const choices=el(grid,'datalist','');choices.id='moneyProjects';project.setAttribute('list',choices.id);
 for(const name of projects.values())choices.append(new Option(name,name));
 const cat=select(grid,'Expense category',['AI','Hosting','Software','Marketing','Operations','Other'].map(k=>[k,k]),'Other');
 const memo=field(form,'Purpose or receipt reference','text','',{minLength:2,maxLength:240,required:true});
 const desc=el(form,'p','','check');
 kind.onchange=()=>{
  day.max=kind.value==='Budget'?todayIST(Date.now()+730*86400000):todayIST();
  desc.textContent=moneyKinds[kind.value]+(['Expense','Personal spend'].includes(kind.value)?' For an approved request use Planner → Record payment instead.':'');
  cat.parentNode.hidden=!['Expense','Personal spend'].includes(kind.value)
 };kind.onchange();
 const btn=el(form,'button','Submit for review','primary');
 form.onsubmit=e=>{
  e.preventDefault();task(btn,async()=>{
   if(project.value.trim()===''||memo.value.trim().length<2)return notify('Add a project and purpose.');
   const data={day:day.value,project:project.value.trim(),amount:Math.round(amount.valueAsNumber*100),kind:kind.value,category:cat.parentNode.hidden?'Other':cat.value,memo:memo.value.trim()};
   await rest('finance_entries','POST',data);
   if(run===financeRun&&view==='Finance'){financeMonth=financeProject='';await drawFinance('Submitted. Another member can review it in Finance.')}
  })
 }
}
function financeRow(list,r,run){
 const card=el(list,'div','','panel finRow');
 el(card,'small',r.day+' · '+r.project+' · '+memberName(r.member)+' · '+r.state);
 el(card,'h3',r.kind+' · '+inr(r.amount)+(r.category==='Other'?'':' · '+r.category));
 el(card,'p',r.memo);
 if(r.lead_id)el(card,'small','Sales receipt · '+r.lead_id.slice(0,8));
 if(r.plan_id)el(card,'small','Linked to planned bill · '+r.occurrence);
 if(r.reviewer)el(card,'small','Reviewed by '+memberName(r.reviewer)+' · '+todayIST(Date.parse(r.reviewed_at)));
 if(r.void_by)el(card,'p','Correction requested by '+memberName(r.void_by)+' · '+r.void_reason);
 if(r.void_reviewer)el(card,'small','Correction reviewed by '+memberName(r.void_reviewer)+' · '+todayIST(Date.parse(r.void_date)));
 const actions=el(card,'div','','finActions');
 function action(label,state){
  const btn=el(actions,'button',label,['Approved','Voided'].includes(state)?'primary':'');
  btn.onclick=()=>task(btn,async()=>{
   const payload={state};
   if(state==='Correction'){
    const reason=prompt('Why should this entry be voided?')?.trim();if(!reason)return;
    if(reason.length<3||reason.length>200)return notify('Use 3 to 200 characters for the reason.');
    payload.void_reason=reason
   }else if(!confirm(label+' · '+r.kind+' · '+inr(r.amount)+' for '+memberName(r.member)+'?'))return;
   const result=await rest('finance_entries?id=eq.'+r.id+'&state=eq.'+r.state,'PATCH',payload,true);
   if(run===financeRun&&view==='Finance')await drawFinance(result.length?'Review updated.':'Already changed by a teammate. Totals refreshed.')
  })
 }
 if(r.member!==me.user_id&&r.state==='Pending'){
  if(r.kind==='Budget')el(card,'p','Only one approved budget per project and month. Void a previous limit before replacing it.','help');
  action('Approve','Approved');action('Reject','Rejected')
 }
 if(r.member===me.user_id&&r.state==='Approved')action('Request correction','Correction');
 if(r.member!==me.user_id&&r.state==='Correction'){action('Void entry','Voided');action('Keep entry','Approved')}
}
function financeExport(rows){
 const quote=value=>{
  const s=String(value??'');
  return '"'+(/^[\s]*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'
 };
 const lines=[['Date','Project','Member','Type','Category','INR','Purpose','Status','Reviewer','Reviewed UTC','Correction','Correction reviewer','Correction UTC','Entry ID'],
  ...rows.map(r=>[r.day,r.project,memberName(r.member),r.kind,r.category,(r.amount/100).toFixed(2),r.memo,r.state,r.reviewer?memberName(r.reviewer):'',r.reviewed_at,r.void_reason,r.void_reviewer?memberName(r.void_reviewer):'',r.void_date,r.id])];
 const url=URL.createObjectURL(new Blob(['\ufeff'+lines.map(line=>line.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='Krevyn-finance-'+todayIST()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
