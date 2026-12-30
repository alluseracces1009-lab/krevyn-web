'use strict';
// The router can only select read-only handlers. No model can execute a write.
const agentTopics={
 schedule:'daily work and learning schedule, Monday reports',
 orchestrator:'shared plans, review and coordinated work',
 today:'personal priorities today, approvals, next actions',
 work:'team assignments, capacity, tasks and blockers',
 weekly:'weekly team performance report',
 sales:'customers, follow-ups, CRM and pipeline',
 finance:'balance, profit, runway, subscriptions, budget, affordability',
 research:'opportunities, business idea validation, pilots, market research',
 growth:'marketing, campaigns, conversion, acquisition',
 briefing:'news, intelligence, headlines, personal reading',
 resources:'resources, technical guidance, troubleshooting',
 library:'saved bookmarks or team notes',
 unknown:'unrelated, unclear, unsafe or unsupported'
};
const assistantPrompts=['Show my schedule','Show team plans','What should I do today?','What is blocking our team?','Which leads need follow-up?','How much can we spend?','Compare business ideas','How are campaigns doing?','Weekly team report','Top news for me','Find Python resources','Draft a new task'];
let assistantContext={},assistantEpoch=0,assistantCampaign=null,assistantBudget=null;
function resetAssistant(){
 assistantEpoch++;assistantContext={};assistantBudget=assistantCampaign=null;$('assistant').replaceChildren()
}
function routeQuestion(text,person,previous){
 const s=text.toLowerCase();
 if(/\b(delete|erase|transfer|approve|reject|publish|send|pay|refund|cancel|remove|mark as|sign in|password|secret|otp)\b/.test(s))return 'restricted';
 if(/\b(schedule|agenda|monday report|learning plan)\b/.test(s))return 'schedule';
 if(/\b(orchestrat\w*|team plans?|coordinate|workflows?)\b/.test(s))return 'orchestrator';
 if(/\b(bookmarks?|saved stories|team notes)\b/.test(s))return 'library';
 if(/\b(weekly|week in review|past week|last 7 days|team report)\b/.test(s))return 'weekly';
 if(/\b(overview|daily plan|start my day|what should i (work on|do)|my day|what needs my attention)\b/.test(s))return 'today';
 if(/\b(create|draft|prepare|assign|add|make)\b.*\b(task|assignment)\b/.test(s))return 'taskDraft';
 if(/\b(campaigns?|marketing|growth|conversion|acquisition|instagram|linkedin)\b/.test(s))return 'growth';
 if(/\b(afford|money|balance|budgets?|cash|finance|forecast|expenses?|costs?|profit|revenues?|runway|subscriptions?|bills?|spend|spending|payments?|planner|funds?|contributions?)\b|₹/.test(s))return 'finance';
 if(/\b(leads?|customers?|follow[ -]?ups?|follow up|deals?|pipeline|sales|crm|clients?|prospects?)\b/.test(s))return 'sales';
 if(/\b(ideas?|opportunit\w+|validat\w+|analyst|research|competitors?|swot|pilot|business|market size)\b/.test(s))return 'research';
 if(/\b(news|daily update|brief\w*|stories|headlines?|intelligence|updates|read)\b/.test(s))return 'briefing';
 if(/\b(resources?|tutorial|guide|troubleshoot|learn|help with|debug|how to|error)\b/.test(s))return 'resources';
 if(/\b(tasks?|working|block\w*|overdue|available|free|capacity|assigned|assignments?|workload|doing|busy|team work)\b/.test(s))return 'work';
 if(/\b(today|priorit\w+|what next|to[ -]?do|morning|approvals?|what should i|start my day)\b/.test(s))return 'today';
 if(previous&&previous!=='taskDraft'&&/^(and |what about|how about|just |only |mine|my |team|show more|same|who else|why|more detail)/.test(s))return previous;
 if(person)return 'work';
 return ''
}
async function deviceRoute(text){
 const lm=window.LanguageModel;
 if(!lm)return 'unknown';
 const abort=new AbortController();
 const timer=setTimeout(()=>abort.abort(),3500);
 let session;
 try{
  const options={expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]};
  if(await lm.availability(options)!=='available'||abort.signal.aborted)return 'unknown';
  session=await lm.create({...options,signal:abort.signal});
  const response=await session.prompt('Classify the question. Return a single key from '+JSON.stringify(agentTopics)+'. Question '+JSON.stringify(text),{signal:abort.signal});
  const key=response.trim().toLowerCase();
  return Object.hasOwn(agentTopics,key)?key:'unknown'
 }catch{return 'unknown'}finally{clearTimeout(timer);session?.destroy()}
}
const assistantFields={
 work_tasks:'id,assignee,title,category,state,due,hours,completed_at',
 work_profiles:'member,name,hours,skills,available_on',
 sales_leads:'id,owner_id,label,stage,amount,permission,follow_up,campaign_id',
 finance_entries:'id,state,member,kind,amount,day,project,plan_id,occurrence,lead_id',
 finance_plans:'id,state,member,due,amount,project,purpose,cadence,campaign_id',
 campaigns:'id,name,idea,owner_id,stage,reach,leads,buyers,target,channel',
 research_notes:'id,idea,kind,buyer',research_models:'idea,reach,conversion,price,variable,fixed,setup',
 research_ideas:'idea,brief'
};
async function assistantRows(table,epoch){
 const order={work_profiles:'member',research_models:'idea',research_ideas:'idea'}[table]||'id';
 const items=[];
 while(true){
  if(epoch!==assistantEpoch||!me)throw Error('Session changed');
  const batch=await rest(table+'?select='+assistantFields[table]+'&order='+order+'&limit=500&offset='+items.length);
  if(!Array.isArray(batch))throw Error('Missing records');
  items.push(...batch);
  if(batch.length<500)return items
 }
}
function drawAssistant(){
 const root=$('assistant');$('stats').textContent='Krevyn · Team assistant · v0.9.6';
 if(root.childElementCount){$('askInput').focus();return}
 const intro=el(root,'div','','askIntro');
 el(intro,'small','SIGNED IN AS '+me.display_name.toUpperCase());
 el(intro,'h2','What needs your attention?');
 el(intro,'p','Ask about the team, a business idea or your next decision. Review any draft in its own workspace.');
 const prompts=el(intro,'div','','askPrompts');
 const history=el(root,'div','','askHistory');history.setAttribute('aria-live','polite');
 const form=el(root,'form','','askForm');
 const input=el(form,'input','');Object.assign(input,{id:'askInput',placeholder:'Ask Krevyn…',maxLength:350,required:true,autocomplete:'off'});input.setAttribute('aria-label','Ask Krevyn');
 const ask=el(form,'button','Ask','primary');
 const foot=el(root,'div','','askFoot');
 el(foot,'small','Session only · No automatic changes. Keep passwords and private contact details out.');
 el(foot,'button','Clear chat').onclick=()=>{resetAssistant();drawAssistant()};
 function run(text){
  const q=text.trim();if(!q||ask.disabled)return;
  input.value='';const epoch=assistantEpoch;
  task(ask,async()=>{
   const turn=el(history,'section','','askTurn');
   el(turn,'p',q,'askUser');
   const out=el(turn,'div','','askReply');
   el(out,'p','Checking your workspace…');
   while(history.childElementCount>12)history.firstChild.remove();
   try{
    const result=await answerKrevyn(q,epoch,run);
    if(epoch!==assistantEpoch||!me)return;
    out.replaceChildren(result.node);
    attachContext(out,result.context.route,q);
    assistantContext=result.context
   }catch{
    if(epoch!==assistantEpoch)return;
    out.textContent='I couldn’t load the records needed for this answer. Refresh and try again. No changes were made.'
   }
   if(view==='Assistant'&&epoch===assistantEpoch){
    history.scrollTop+=turn.getBoundingClientRect().top-history.getBoundingClientRect().top;
    input.focus({preventScroll:true})
   }
  })
 }
 for(const title of assistantPrompts)el(prompts,'button',title).onclick=()=>run(title);
 form.onsubmit=e=>{e.preventDefault();run(input.value)}
}
async function answerKrevyn(q,epoch,run){
 const id=me.user_id,today=todayIST(),s=q.toLowerCase(),last=assistantContext;
 if(!/\b(schedule|learning plan)\b/.test(s)&&/\b(learn|lesson|lessons|coach|tutorial|transcript|knowledge|teach|github desktop|git push|pull request|clone repo)\b/.test(s))return coachAnswer(q);
 const who=people.find(p=>s.split(/[^a-z0-9]+/).includes(p.name.toLowerCase().split(' ')[0]));
 const follow=/^(and |what about|how about|just |only |mine|my |team|same|show more|who else|why|more detail)/.test(s);
 const mine=/\b(mine|my|for me|to me|i)\b/.test(s);
 let route=routeQuestion(q,who,last.route),device=false;
 if(!route&&memoryMode()==='auto'){route=await deviceRoute(q);device=route!=='unknown'}
 if(!route)route='unknown';
 const person=who?.member||(mine?id:follow&&!/\b(team|everyone|all|who else)\b/.test(s)?last.person:null);
 const node=document.createDocumentFragment(),body=el(node,'div',''),links=el(node,'div','','askLinks');
 const line=t=>el(body,'p',t),heading=t=>el(body,'h3',t);
 const button=(name,click)=>{el(links,'button',name).onclick=click};
 const go=(page,label='Open '+page)=>button(label,()=>choose(page));
 const again=text=>button(text,()=>run(text));
 const data=(...tables)=>Promise.all(tables.map(t=>assistantRows(t,epoch)));
 const dueOrder=(a,b)=>a.due.localeCompare(b.due);
 const amount=rows=>rows.reduce((n,r)=>n+Number(r.amount),0);
 let context={route,person};
 const newTask=(title='',skill='Other',owner='auto')=>{
  choose('Team work');const form=$('work').querySelectorAll('form')[1];form.parentNode.open=true;
  form.querySelector('input').value=title.slice(0,180);
  const [cat,assignee]=form.querySelectorAll('select');cat.value=skill;cat.dispatchEvent(new Event('input'));assignee.value=owner;
  form.scrollIntoView({block:'center'})
 };
 if(route==='schedule'){
  const [agenda,weekly]=await Promise.all([rest('daily_agendas?plan_day=eq.'+today+'&limit=1'),rest('weekly_digests?order=week_start.desc&limit=1')]);
  heading('Your schedule · IST');
  const day=agenda[0]?.content,report=weekly[0];
  if(day)line(day.blocks.length+' tasks in the prepared plan · '+day.reviews+' plans to review · '+(day.lesson?day.minutes+' min of '+day.path+' learning':'Recall practice'));
  else line('The daily snapshot is pending. Open Schedule for live priorities.');
  if(report)line('Week of '+report.week_start+' · '+report.content.finished+' completed · '+report.content.updates+' activity entries.');
  button('View current schedule',()=>openAgenda('day'));button('Browse reports',()=>openAgenda('week'))
 }else if(route==='orchestrator'){
  const plans=await rest('team_runs?state=in.(Review,Active)&order=created_at.desc');
  heading('Orchestrator · '+plans.length+' open plans');
  if(!plans.length)line('Choose a screened idea to draft four tasks for team review.');
  for(const p of plans.slice(0,5)){
   line(p.idea+' · '+(p.state==='Review'?(p.author===id?'Waiting for another member':'Ready for your review'):'Active')+' · due '+p.due);
   button('View plan · '+p.idea,()=>openFlow(p.idea))
  }
  go('Orchestrator')
 }else if(['today','work','weekly'].includes(route)){
  const daily=route==='today',weekly=route==='weekly';
  const [tasks,profiles,leads,plans,entries]=await data('work_tasks','work_profiles',...(daily?['sales_leads','finance_plans','finance_entries']:[]));
  const target=person||(daily?id:null);context.person=target;
  const name=target?memberName(target):'Team';
  const pool=tasks.filter(t=>!target||t.assignee===target);
  const open=pool.filter(t=>t.state!=='Done').sort(dueOrder);
  const blocked=open.filter(t=>t.state==='Blocked'),late=open.filter(t=>t.due<today);
  const done=pool.filter(t=>t.state==='Done'&&Date.parse(t.completed_at)>=Date.now()-604800000);
  const selected=weekly?[]:/block|stuck/.test(s)?blocked:/overdue|late tasks/.test(s)?late:open;
  heading(name+' · '+(daily?'Today’s priorities':weekly?'Last seven days':'Workload'));
  line(open.length+' open · '+blocked.length+' blocked · '+late.length+' overdue · '+done.length+' completed in seven days');
  if(weekly||/free|available|capacity|workload|busy|who can/.test(s)){
   for(const p of profiles.filter(p=>!target||p.member===target)){
    const free=capacity(p,tasks,today);
    line(p.name+' · '+done.filter(t=>t.assignee===p.member).length+' done · '+free.count+' open · '+(free.free===null?'availability unset':free.free+'h free today'))
   }
  }
  if(daily){
   const next=leads.filter(l=>l.owner_id===target&&openDeal(l)&&l.follow_up<=today);
   line(next.length?'Follow up or review internally · '+next.map(l=>l.label+(l.permission?'':' (internal only)')).slice(0,4).join(', '):'No sales follow-ups due.');
   const reviews=entries.filter(r=>r.member!==target&&pendingMoney(r)).length+plans.filter(r=>r.member!==target&&r.state==='Pending').length;
   line(reviews+' finance or planning items eligible for review.');
   if(reviews){go('Finance');go('Planner')}
   if(next.length)go('Sales')
  }
  const show=weekly?[...new Set([...blocked,...late])]:selected;
  if(!weekly&&!selected.length)line('No matching open tasks.');
  for(const t of show.slice(0,6))line(t.title+' · '+(t.assignee?memberName(t.assignee):'Unassigned')+' · '+t.state+' · due '+t.due);
  if(show.length>6)line((show.length-6)+' more on the board.');
  if(blocked.length)button('Help with first blocker',()=>openResources(blocked[0]));
  button('Open task board',()=>{filter=target===id?'Mine':'Open';choose('Team work')});
  if(weekly){
   go('Week in review');
   button('Download report',()=>{
    const url=URL.createObjectURL(new Blob([today+'\n'+body.innerText],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='Krevyn-week-'+today+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
   })
  }else again('Weekly team report')
 }else if(route==='sales'){
  const [leads,entries,campaigns]=await data('sales_leads','finance_entries','campaigns');
  const chosen=leads.filter(l=>!person||l.owner_id===person);
  const active=chosen.filter(openDeal).sort((a,b)=>a.follow_up.localeCompare(b.follow_up));
  const due=active.filter(l=>l.follow_up<=today);
  const receipts=entries.filter(r=>r.lead_id&&posted(r)&&chosen.some(l=>l.id===r.lead_id));
  heading((person?memberName(person):'Sales')+' · '+due.length+' follow-ups due');
  line(inr(amount(active))+' open · '+inr(amount(chosen.filter(l=>l.stage==='Won')))+' won · '+inr(amount(receipts))+' verified');
  if(!active.length)line('No open deals in this selection.');
  for(const l of active.slice(0,5))line(l.label+' · '+memberName(l.owner_id)+' · '+l.stage+' · '+l.follow_up+(!l.permission?' · Internal review only':''));
  const lead=active.find(l=>s.includes(l.label.toLowerCase()))||due[0]||active[0];
  if(lead){
   const draft=salesDraft(lead,campaigns.find(c=>c.id===lead.campaign_id));
   if(draft){line('For '+lead.label+' · '+draft.label);line(draft.body)}
   else line('Permission missing for '+lead.label+'. Keep follow-up internal.')
  }
  go('Sales');again('How are campaigns doing?')
 }else if(route==='finance'){
  const [rows,plans]=await data('finance_entries','finance_plans');
  const pending=/pending|requests|proposed/.test(s)&&!/exclude|without/.test(s);
  const {points,life,owed,bills,learned}=buildOutlook(rows,plans,today,pending);
  const current=ledgerTotals(rows.filter(r=>r.day.startsWith(today.slice(0,7))));
  heading('Team money · '+(pending?'with pending requests':'approved plans'));
  line(inr(life.cash)+' recorded cash · '+inr(owed)+' owed to teammates.');
  line('This month · '+inr(current.Revenue)+' received · '+inr(current.spend)+' spent · '+inr(current.profit)+' operating profit.');
  const match=q.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rupees|inr)/i);
  const carry=last.route==='finance'&&/pending|requests|what about|instead|same amount/.test(s);
  const cost=match?Math.round(Number((match[1]||match[2]).replaceAll(',',''))*100):carry?last.cost||0:0;
  const recurring=/month(ly)? subscription|every month|per month|monthly|\/mo\b/.test(s)||(carry&&last.recurring&&!/once|one.time/.test(s));
  context={route,cost,recurring};
  const gap=points.find((p,i)=>p.cash-cost*(recurring?i+1:1)<0);
  line('Estimated month-end cash '+inr(points[0].cash)+' after recorded obligations. '+learned.label+'.');
  if(cost>0&&Number.isSafeInteger(cost)){
   line('With an extra '+inr(cost)+(recurring?' each month':' once')+' starting now, month-end cash would be '+inr(points[0].cash-cost)+'.')
  }
  line(gap?'First projected shortage · '+gap.month:'No projected shortage over 12 months.');
  line('Assumes no new income. Check unrecorded bills and project limits before spending.');
  if(bills.length)line('Next bill · '+bills[0].plan.purpose+' · '+bills[0].day+' · '+inr(bills[0].amount));
  if(/contribut/.test(s))for(const p of people)line(p.name+' · '+inr(ledgerTotals(rows.filter(r=>r.member===p.member)).Contribution)+' contributed all time');
  if(current.Budget)line('Recorded monthly project limits total '+inr(current.Budget)+'. Limits are project-specific.');
  go('Finance');go('Planner');
  if(!pending)again('Include pending requests in the forecast');
  if(cost>0&&cost<=1e10)button('Draft spending request',()=>{assistantBudget={cost,recurring};choose('Planner')})
 }else if(route==='research'){
  const [cases,log,models]=await data('research_ideas','research_notes','research_models');
  const ranked=cases.map(({idea,brief})=>{
   const evidence=log.filter(n=>n.idea===idea),model=models.find(m=>m.idea===idea);
   const [,min,target]=experiment(idea);
   const v=verdict(evidence,model,min,target);
   return {idea,brief,...v,stage:decisionStage(evidence,model,v.total,v.willing,v.paid,min,target)}
  }).sort((a,b)=>Number(b.stage==='Go to pilot review')-Number(a.stage==='Go to pilot review')||Number(a.stage==='Hold')-Number(b.stage==='Hold')||b.paid-a.paid||b.willing-a.willing);
  heading('Idea comparison');
  if(!ranked.length)line('No screened opportunities yet.');
  else if(!ranked.some(r=>r.total))line('No buyer evidence yet. News coverage cannot establish demand.');
  else line('Pilot-ready ideas first, then unblocked ideas ordered by paid and willing buyers.');
  for(const r of ranked){
   line(r.idea+' · '+r.stage);
   line(r.total+' interviews · '+r.willing+' willing including '+r.paid+' paid. '+r.next[2]);
   const question=edition?.analyst?.drafts?.[r.idea]?.question;
   if(question)line('Qwen interview prompt · '+question);
   const group=el(body,'div','','askLinks');
   el(group,'button','Open analysis').onclick=()=>{researchTitle=r.idea;choose('Research');drawResearch('Analyst')};
   el(group,'button','Draft outreach').onclick=()=>{growthIdea=r.idea;choose('Growth')}
  }
  go('Opportunities')
 }else if(route==='growth'){
  const [campaigns,plans,entries,profiles,tasks,ideas]=await data('campaigns','finance_plans','finance_entries','work_profiles','work_tasks','research_ideas');
  heading('Campaign performance');
  const chosen=campaigns.filter(c=>!person||c.owner_id===person).sort((a,b)=>b.buyers-a.buyers||b.leads-a.leads);
  if(!chosen.length)line('No matching campaigns yet.');
  for(const c of chosen.slice(0,5)){
   const spent=entries.filter(r=>r.plan_id&&posted(r)&&plans.some(p=>p.id===r.plan_id&&p.campaign_id===c.id));
   line(c.name+' · '+memberName(c.owner_id)+' · '+c.stage+' · '+c.leads+'/'+c.target+' leads · '+c.buyers+' customers · '+(spent.length&&c.buyers?inr(Math.round(amount(spent)/c.buyers))+' cost per customer':'cost per customer unknown'))
  }
  const candidate=suggest(profiles,tasks,'Marketing',1,today);
  line(candidate?'Suggested for an hour of campaign work · '+candidate.name+' ('+(candidate.fit?'skill match':'available generalist')+', '+candidate.free+'h free).':'No confirmed capacity for an hour today. Check team availability.');
  const match=ideas.map(i=>({...i,n:overlap(keywords(q),i.idea).length})).sort((a,b)=>b.n-a.n)[0];
  if(match){
   line('Campaign starting point · '+match.idea);
   line(postDraft(match.brief,/instagram/.test(s)?'Instagram':'LinkedIn'));
   button('Review campaign draft',()=>{growthIdea=match.idea;assistantCampaign={owner:candidate?.member,channel:/instagram/.test(s)?'Instagram':'LinkedIn'};choose('Growth')})
  }
  go('Growth');again('Compare business ideas')
 }else if(route==='resources'){
  const terms=keywords(q),found=rankGuides(terms);
  heading('Resource suggestions');
  for(const g of found){link(body,g.title,g.url);line(g.check)}
  if(!found.length)line('No close guide match. Search the team archive with the task or tool name.');
  button('Continue in Resources',()=>{focusTask='';question=q.slice(0,150);choose('Resources')});
  again('What is blocking the team?')
 }else if(route==='briefing'){
  heading('Team edition · '+(edition?.stamp||'no edition'));
  const feed=edition?.groups?.Briefing||[],urls=edition?.readers?.[me.display_name]||[];
  const query=keywords(q).filter(t=>!['latest','top','today','news','headlines','briefing','updates','daily','stories','read','show'].includes(t));
  const pick=mine?feed.filter(r=>urls.includes(r.url)):feed;
  const found=query.length?pick.filter(r=>overlap(query,r.title+' '+r.topic).length):pick;
  if(!found.length)line('No matching stories in this edition.');
  for(const r of found.slice(0,4)){link(body,r.title,r.url);line(r.source+' · '+r.topic)}
  go('Briefing');go('For me')
 }else if(route==='library'){
  const privateList=/bookmark|saved/.test(s),rows=privateList?saves:notes;
  heading(privateList?'Your bookmarks':'Team notes');
  if(!rows.length)line('Nothing saved here yet.');
  for(const r of rows.slice(0,4)){link(body,r.title,r.url);if(!privateList)line(r.body)}
  go(privateList?'Bookmarks':'Team notes')
 }else if(route==='taskDraft'){
  const title=q.replace(/^.*?\b(?:task|assignment)\b\s*(?:to\b|for\b|[:–-])?\s*/i,'').trim();
  const skill=categories.find(k=>s.includes(k.toLowerCase()))||'Other';
  heading('Task draft');line(title||'Add a title on the task form.');
  line('Review the hours, skill and assignment before saving. No task created.');
  button('Review task draft',()=>newTask(title,skill,who?.member||'auto'))
 }else{
  heading(route==='restricted'?'This action needs a person':'What would you like to check?');
  line('I can look up team records and prepare drafts. I can’t send messages, approve changes or handle passwords. Nothing changed.');
  again('What should I do today?');again('Compare business ideas');again('How much can we spend?');
  context={}
 }
 el(node,'small',(device?'On-device routing · ':'Rules · ')+'Checked '+new Date().toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})+' IST · '+(agentTopics[route]||'Review required'));
 return {node,context}
}
