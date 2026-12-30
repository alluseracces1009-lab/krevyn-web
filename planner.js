'use strict';
let planRun=0;
function resetPlanner(){planRun++;$('planner').replaceChildren()}
function moveMonth(day,offset){
 const [y,m,d]=day.split('-').map(Number);
 const last=new Date(Date.UTC(y,m+offset,0)).getUTCDate();
 return new Date(Date.UTC(y,m-1+offset,Math.min(d,last))).toISOString().slice(0,10)
}
const monthKey=day=>day.slice(0,7);
function openBills(plans,rows,through){
 const linked=new Map(rows.filter(r=>r.plan_id&&(posted(r)||r.state==='Pending')).map(r=>[r.plan_id+'|'+r.occurrence,r]));
 const bills=[];
 for(const plan of plans.filter(p=>p.state==='Stopped')){
  for(const receipt of linked.values()){
   if(receipt.plan_id===plan.id&&receipt.state==='Pending'&&monthKey(receipt.occurrence)<=through)
    bills.push({plan,day:receipt.occurrence,receipt,amount:receipt.amount})
  }
 }
 for(const plan of plans.filter(p=>p.state==='Approved')){
  for(let n=0;;n+=plan.cadence==='Yearly'?12:1){
   const day=moveMonth(plan.due,n);
   if(monthKey(day)>through)break;
   const receipt=linked.get(plan.id+'|'+day);
   if(!receipt||!posted(receipt))bills.push({plan,day,receipt,amount:receipt?.amount??plan.amount});
   if(plan.cadence==='Once')break
  }
 }
 return bills.sort((a,b)=>a.day.localeCompare(b.day))
}
function learnSpend(history){
 if(history.length<4)return {amount:0,label:'Scheduled costs only · need four completed months of expense history'};
 const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
 const models=[
  ['Three-month average',a=>mean(a.slice(-3))],
  ['Last month',a=>a.at(-1)],
  ['Linear trend',a=>{
   const center=(a.length-1)/2;
   const slope=a.reduce((s,v,i)=>s+v*(i-center),0)/a.reduce((s,v,i)=>s+(i-center)**2,0);
   return Math.max(0,Math.min(Math.max(...a)*1.5,mean(a)+slope*(a.length-center)))
  }]
 ];
 const scored=models.map(([label,fn])=>{
  const errors=history.slice(3).map((x,i)=>Math.abs(x-fn(history.slice(0,3+i))));
  return {label,amount:Math.round(fn(history)),error:Math.round(mean(errors))}
 });
 return scored.sort((a,b)=>a.error-b.error)[0]
}
function buildOutlook(rows,plans,today,includePending=false){
 const life=ledgerTotals(rows),current=monthKey(today);
 const months=Array.from({length:12},(_,i)=>monthKey(moveMonth(today,i)));
 const expenses=rows.filter(r=>posted(r)&&['Expense','Personal spend'].includes(r.kind));
 const variable=expenses.filter(r=>!r.plan_id);
 const first=expenses.map(r=>monthKey(r.day)).sort()[0];
 const sum=items=>items.reduce((s,r)=>s+r.amount,0);
 const history=Array.from({length:12},(_,i)=>monthKey(moveMonth(today,i-12))).filter(m=>m>=first)
  .map(m=>sum(variable.filter(r=>monthKey(r.day)===m)));
 const learned=learnSpend(history);
 const selected=plans.map(p=>includePending&&p.state==='Pending'?{...p,state:'Approved'}:p);
 const bills=openBills(selected,rows,months.at(-1));
 const owed=[...new Set(rows.map(r=>r.member))].reduce((s,id)=>s+Math.max(0,ledgerTotals(rows.filter(r=>r.member===id)).owing),0);
 let cash=life.cash-owed;
 const points=months.map(month=>{
  const scheduled=sum(bills.filter(b=>monthKey(b.day)===month||(month===current&&monthKey(b.day)<current)));
  const spent=sum(expenses.filter(r=>monthKey(r.day)===month));
  const flexible=Math.max(0,learned.amount-sum(variable.filter(r=>monthKey(r.day)===month)));
  const out=scheduled+flexible;
  cash-=out;
  return {month,cash,scheduled,spent,out,total:spent+out}
 });
 return {points,learned,bills,owed,life}
}
async function readPlanning(table){
 const rows=[];
 let cursor='';
 for(;;){
  const page=await rest(table+'?order=id.asc&limit=500'+cursor);
  rows.push(...page);
  if(page.length<500)return rows;
  cursor='&id=gt.'+page.at(-1).id
 }
}
async function drawPlanner(message=''){
 const proposed=assistantBudget;assistantBudget=null;
 const root=$('planner'),run=++planRun;
 root.replaceChildren();$('stats').textContent='Checking commitments…';
 try{
  const [plans,rows]=await Promise.all([readPlanning('finance_plans'),readPlanning('finance_entries')]);
  if(!me||view!=='Planner'||run!==planRun)return;
  const today=todayIST(),week=todayIST(Date.now()+7*86400000);
  const pending=plans.filter(p=>p.state==='Pending');
  const current=buildOutlook(rows,plans,today);
  const due=current.bills.filter(b=>b.day<=week&&!b.receipt);
  $('stats').textContent='Team planning · INR · '+due.length+' overdue or due within 7 days · v0.8.1';
  visualBars(root,'Spending requests',[['Pending',pending.length],['Approved',plans.filter(p=>p.state==='Approved').length],['Other',plans.filter(p=>!['Pending','Approved'].includes(p.state)).length]],plans.length?null:[1,3,0]);
  function refresh(msg){if(run===planRun&&view==='Planner')return drawPlanner(msg)}
  const menu=el(root,'div','','finActions');
  const add=el(menu,'button','Request spending','primary');
  el(menu,'button','Open ledger').onclick=()=>choose('Finance');
  const box=el(root,'div','');box.hidden=true;
  add.onclick=()=>{
   box.hidden=!box.hidden;add.textContent=box.hidden?'Request spending':'Hide request';
   if(!box.childNodes.length)planRequest(box,refresh,today)
  };
  if(proposed){
   add.click();
   box.querySelector('input[type=number]').value=proposed.cost/100;
   box.querySelector('select').value=proposed.recurring?'Monthly':'Once';
   box.querySelector('input[type=text]').focus()
  }
  const forecastBox=el(root,'section','','panel');
  const toggle=el(forecastBox,'button','Include pending requests ('+pending.length+')');
  toggle.disabled=!pending.length;
  const chart=el(forecastBox,'div','');
  let scenario=false;
  function render(){
   const data=scenario?buildOutlook(rows,plans,today,true):current;
   const {points,learned,bills,owed,life}=data;
   const short=points.find(p=>p.cash<0);
   chart.replaceChildren();
   toggle.setAttribute('aria-pressed',String(scenario));
   toggle.textContent=scenario?'Back to approved costs':'Include pending requests ('+pending.length+')';
   el(chart,'h3',scenario?'If all requests pass':'Approved spending outlook');
   const cards=el(chart,'div','','moneyCards');
   for(const [name,value] of [['After reimbursements',inr(life.cash-owed)],['Next month',inr(points[1].total)],['First cash gap',short?.month||'None in 12 months']]){
    const card=el(cards,'div','');el(card,'small',name);el(card,'strong',value)
   }
   if(!rows.some(posted)&&!bills.length)el(chart,'p','No approved costs or opening funds yet. Add a spending request or record the shared balance in Finance.','check');
   else if(short)el(chart,'p','Projected shortfall of '+inr(-short.cash)+' by '+short.month+'. Review optional renewals before approving new costs.','finWarn');
   else el(chart,'p','Three-month cushion · '+inr(points[2].cash)+' after known costs and estimated spending. Check missing bills before reinvesting.','check');
   el(chart,'p','No future income assumed. Overdue bills roll into this month. Approved payments already reduce cash. Pending linked receipts reserve their submitted amount.','help');
   el(chart,'p',learned.label+(learned.error!==undefined?' · '+inr(learned.amount)+' monthly unlinked costs · average test error '+inr(learned.error):''),'help');
   el(chart,'p','Estimates use unlinked expenses and treat missing months after the first expense as zero. Old unlinked subscriptions can inflate estimates.','help');
   const max=Math.max(1,...points.map(p=>p.total));
   const bars=el(chart,'div','','costBars');
   for(const p of points.slice(0,6)){
    const line=el(bars,'div','');el(line,'span',p.month);
    Object.assign(el(line,'progress',''),{max,value:p.total});
    el(line,'strong',inr(p.total))
   }
   const more=el(chart,'details','');el(more,'summary','12-month report and closing cash');
   el(more,'button','Download forecast CSV').onclick=()=>{
    const lines=[['Month','Spent INR','Scheduled INR','Other forecast INR','Closing cash INR','Scenario'],
     ...points.map(p=>[p.month,...[p.spent,p.scheduled,p.out-p.scheduled,p.cash].map(n=>(n/100).toFixed(2)),scenario?'With requests':'Approved'])];
    const url=URL.createObjectURL(new Blob([lines.map(r=>r.join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='Krevyn-plan-'+today+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
   };
   for(const p of points)el(more,'p',p.month+' · Spent '+inr(p.spent)+' · Bills '+inr(p.scheduled)+' · Other estimate '+inr(p.out-p.scheduled)+' · Cash '+inr(p.cash));
   const ai=plans.filter(p=>p.category==='AI'&&p.cadence!=='Once'&&(p.state==='Approved'||scenario&&p.state==='Pending'));
   if(ai.length){
    const annual=ai.reduce((s,p)=>s+p.amount*(p.cadence==='Monthly'?12:1),0);
    el(chart,'p','AI tools · '+inr(annual)+' annualised. Review usage before renewing '+ai.slice().sort((a,b)=>b.amount*(b.cadence==='Monthly'?12:1)-a.amount*(a.cadence==='Monthly'?12:1))[0].purpose+'.','check')
   }
   el(chart,'h3','Projects · actual profit and scheduled costs');
   const keys=new Map([...rows,...plans].map(r=>[fundKey(r),r.project]));
   if(!keys.size)el(chart,'p','Add a request or a ledger entry to compare projects.');
   for(const [key,name] of keys){
    const subset=rows.filter(r=>fundKey(r)===key);
    const card=el(chart,'div','','projectCheck');el(card,'strong',name+' · '+inr(ledgerTotals(subset).profit)+' all-time profit');
    for(const p of points.slice(0,2)){
     const actual=ledgerTotals(subset.filter(r=>monthKey(r.day)===p.month));
     const scheduled=bills.filter(b=>fundKey(b.plan)===key&&monthKey(b.day)<=p.month&&(p===points[0]||monthKey(b.day)===p.month)).reduce((s,b)=>s+b.amount,0);
     const used=actual.spend+scheduled;
     el(card,'p',p.month+' · '+inr(used)+' spent or scheduled'+(actual.Budget?' of '+inr(actual.Budget):' · No budget'),actual.Budget&&used>actual.Budget?'finWarn':'help')
    }
   }
  }
  toggle.onclick=()=>{scenario=!scenario;render()};render();
  el(root,'h3','Bills and reminders');
  el(root,'p','Check here for renewals. After payment, submit the actual cost here once. A teammate verifies it in Finance.','help');
  const upcoming=current.bills.filter(b=>b.day<=moveMonth(today,1)||b.receipt);
  if(!upcoming.length)el(root,'p','No open bills in the next month.');
  for(const b of upcoming){
   const card=el(root,'div','','panel');
   el(card,'small',b.day+' · '+b.plan.project+' · '+(b.receipt?'Awaiting ledger review':b.day<today?'Overdue':b.day<=week?'Due soon':'Upcoming'));
   el(card,'h3',b.plan.purpose+' · '+inr(b.amount));
   if(!b.receipt){
    const details=el(card,'details','');el(details,'summary','Record payment');
    paymentForm(details,b,refresh,today)
   }
  }
  el(root,'h3','Requests and subscriptions');
  if(!plans.length)el(root,'p','No spending requests yet.');
  for(const p of plans.sort((a,b)=>Number(b.state==='Pending')-Number(a.state==='Pending')||a.due.localeCompare(b.due))){
   const card=el(root,'div','','panel');
   el(card,'small',p.state+' · '+memberName(p.member)+' · '+p.project+' · '+p.category);
   el(card,'h3',p.purpose+' · '+inr(p.amount));
   el(card,'p',p.cadence+' from '+p.due+(p.reviewer?' · Reviewed by '+memberName(p.reviewer):''));
   const actions=el(card,'div','','finActions');
   function action(label,state){
    const button=el(actions,'button',label);
    button.onclick=()=>task(button,async()=>{
     if(!confirm(state==='Stopped'?'Stop all remaining reminders for this plan? This does not cancel the vendor subscription.':label+' · '+p.purpose+' · '+inr(p.amount)+' '+p.cadence+'?'))return;
     const result=await rest('finance_plans?id=eq.'+p.id+'&state=eq.'+p.state,'PATCH',{state},true);
     await refresh(result.length?'Plan updated.':'Another member updated this plan.')
    })
   }
   if(p.member!==me.user_id&&p.state==='Pending'){action('Approve request','Approved');action('Decline request','Rejected')}
   if(p.member===me.user_id&&['Pending','Approved'].includes(p.state))action('Stop plan','Stopped')
  }
  if(message)notify(message)
 }catch(e){if(run===planRun&&view==='Planner')$('stats').textContent=e.message}
}
function planRequest(box,refresh,today){
 const form=el(box,'form','','panel');
 el(form,'h3','Ask before spending');
 const grid=el(form,'div','','financeGrid');
 const purpose=field(grid,'Purchase or service','text','',{required:true,minLength:2,maxLength:160});
 const project=field(grid,'Project','text','General',{required:true,maxLength:64});
 const amount=field(grid,'Limit per payment ₹','number','',{min:.01,max:100000000,step:.01,required:true});
 const due=field(grid,'First due date · IST','date',today,{min:today,max:todayIST(Date.now()+730*86400000),required:true});
 const cadence=select(grid,'Frequency',['Once','Monthly','Yearly'].map(k=>[k,k]),'Once');
 const cat=select(grid,'Cost category',['AI','Hosting','Software','Marketing','Operations','Other'].map(k=>[k,k]),'Other');
 el(form,'p','One other teammate approves the limit. Set monthly project budgets under Finance → New entry → Budget.','help');
 const btn=el(form,'button','Send request','primary');
 form.onsubmit=e=>{e.preventDefault();task(btn,async()=>{
  if(!project.value.trim()||purpose.value.trim().length<2)return notify('Enter a project and purpose.');
  await rest('finance_plans','POST',{project:project.value.trim(),purpose:purpose.value.trim(),category:cat.value,amount:Math.round(amount.valueAsNumber*100),cadence:cadence.value,due:due.value});
  await refresh('Request sent for team review.')
 })}
}
function paymentForm(box,b,refresh,today){
 const form=el(box,'form',''),grid=el(form,'div','','financeGrid');
 const kind=select(grid,'Paid from',[['Expense','Shared fund'],['Personal spend','My own money']],'Expense');
 const day=field(grid,'Payment date','date',today,{min:'2000-01-01',max:today,required:true});
 const amount=field(grid,'Actual cost ₹','number',b.plan.amount/100,{min:.01,max:b.plan.amount/100,step:.01,required:true});
 const memo=field(form,'Receipt reference','text','',{required:true,minLength:2,maxLength:70});
 el(form,'p','One final payment per bill. If the price increased, replace the plan and seek approval first. Do not enter card or banking details.','help');
 const btn=el(form,'button','Submit payment record','primary');
 form.onsubmit=e=>{e.preventDefault();task(btn,async()=>{
  if(memo.value.trim().length<2)return notify('Enter a receipt reference.');
  await rest('finance_entries','POST',{plan_id:b.plan.id,occurrence:b.day,project:b.plan.project,kind:kind.value,category:b.plan.category,day:day.value,amount:Math.round(amount.valueAsNumber*100),memo:b.plan.purpose+' · '+memo.value.trim()});
  await refresh('Payment submitted. Review it in Finance.')
 })}
}
