'use strict';
const hubState={};
function resetHub(){
 Object.assign(hubState,{dates:[],done:null,batch:null,lessons:null,term:'',step:null,filter:'Search'});
 $('hub').replaceChildren();view='Home';
}
resetHub();
async function loadHub(){
 const fetchList=async path=>{try{const rows=await rest(path);return Array.isArray(rows)?rows:null}catch{return null}};
 const current=me;
 const [done,batches,lessons]=await Promise.all([fetchList('lesson_progress?select=lesson,finished_at'),fetchList('learning_batches?select=created_at,content&order=id.desc&limit=1'),fetchList('team_lessons?order=created_at.desc&limit=300')]);
 if(current===me&&current)Object.assign(hubState,{dates:done||[],done:done?.map(x=>x.lesson)??null,batch:batches?.[0]||null,lessons});
}
function hubButton(root,label,fn,cls=''){
 const b=el(root,'button',label,cls);b.type='button';b.onclick=fn;return b
}
function drawNavigation(){
 const menu=$('menu');
 const jump=el(menu,'select','');
 const all=new Option('All pages','',true,true);all.disabled=true;jump.append(all);
 jump.setAttribute('aria-label','All workspace pages');
 jump.onchange=()=>{hubState.step=null;choose(jump.value);window.scrollTo(0,0)};
 const groups={'My day':['Home','Assistant','Coach','Discover'],Intelligence:['Briefing','For me','Opportunities','Research'],Workspace:['Schedule','Orchestrator','Team work','Resources','Team notes','Week in review'],Business:['Growth','Sales','Finance','Planner'],Library:['Bookmarks','Learning','Education']};
 for(const [name,items] of Object.entries(groups)){
  el(menu,'small',name);
  const group=el(jump,'optgroup','');group.label=name;
  for(const item of items){
   group.append(new Option(item==='Learning'?'Reading list':item,item));
   const b=hubButton(menu,({Education:'Education & careers',Learning:'Reading list'})[item]||item,()=>{
    if(item==='Coach')hubState.step=null;
    choose(item);window.scrollTo(0,0)
   },item===view?'active':'');
   if(name==='My day')b.classList.add('primaryPage');
   if(item===view)b.setAttribute('aria-current','page');
  }
 }
 menu.append(jump);menu.scrollLeft=0;
}
function track(){
 const s=people.find(p=>p.member===me.user_id)?.skills||'';
 if(/python|cybersecurity/i.test(s))return 'Testing';
 if(/communication|partnerships/i.test(s))return 'Discovery';
 if(/javascript|editing|web/i.test(s))return 'Web';
 return 'Automation'
}
const repoHub='https://github.com/alluseracces1009-lab/krevyn.ai';
function curriculum(){
 const focus=track();
 const project={
 Testing:['Test an interrupted save','Write four rows in a Markdown table with input, expected result and actual result. Use a complete enquiry, duplicate event, missing date and a lost save acknowledgement.','For a lost acknowledgement, check the original record before retrying. Count a duplicate as a failure.'],
 Web:['Design a follow-up preview','Sketch a small card with a booking request, the staff owner and the reply deadline. Add a second state for a missing date. Use plain text first, then test the wording on a phone.','A teammate should see what is missing without opening another screen. Never label a draft as confirmed.'],
 Discovery:['Write a customer interview','Write three open questions about the last missed enquiry, time spent and who replied. Add a fictional reply and mark which facts are still unknown.','Ask about the last real incident before offering a solution. Keep all personal details out of the example.'],
 Automation:['Map an enquiry workflow','Write the trigger, required fields, owner, deadline and stop rule for a café enquiry. Specify what happens if the same request arrives twice.','Use one source ID per request. A repeat should preserve the existing task. A missing date needs a question.']
 }[focus];
 return [
 ['setup','Set up your laptop',15,'A repository is a shared project folder with a history. You will edit your own copy and ask a teammate to review it.',
 'On Windows or macOS, open GitHub Desktop below. Download your operating system’s installer, run it and launch the app. Sign in to your own GitHub account through the browser. Install VS Code from its official download and open it. On Linux, use the browser path in the next lesson instead.',
 'Open the private team repository below. You should see its files. A 404 usually means you need an invitation or are in the wrong account. You can still practise locally in a folder called krevyn-practice.',
 'What keeps your experiments separate from main?', ['A branch','A shared password'],0,[['GitHub Desktop','https://desktop.github.com/'],['VS Code','https://code.visualstudio.com/download'],['Team repository',repoHub]]],
 ['branch','Create a safe working copy',10,'A branch is a separate line of changes. Start from the latest main so another member can review your work.',
 'In GitHub Desktop choose File, Clone repository, URL. Paste the team repository link, select a local folder and clone. Choose main, Fetch origin and Pull if offered. Under Current branch choose New branch and name it learn/your-handle-triage using your own handle. Open the folder in VS Code.',
 'Browser option with write access: open the repo, choose the branch menu on main, enter your new branch name and create it. Check the branch name before editing. Without access use a local file until invited.',
 'Which branch should show before you edit?', ['main','Your learn branch'],1,[['GitHub Desktop guide','https://docs.github.com/en/desktop/overview/getting-started-with-github-desktop']]],
 ['prompt','Try an AI assistant',10,'Context is what your assistant needs to know. A tool lets it perform an action. A skill describes how to repeat a job.',
 'Open an approved AI chat in your browser, or open Krevyn Assistant and ask “What should I learn next?” No model installation is needed. For an external AI chat use only this fictional exercise. Paste the prompt below in a new chat.',
 'Check that it asks for a date and does not promise a table. If it guesses, explicitly require it to flag missing information. Try again in a fresh chat.',
 'What can you share for practice?', ['A customer inbox','A fictional request'],1,[['ChatGPT','https://chatgpt.com/'],['Gemini','https://gemini.google.com/'],['Claude','https://claude.ai/']]],
 ['role-'+focus.toLowerCase(),project[0],20,'Your practice area is '+focus+'. Use the same café scenario as the rest of the team.',
 project[1],project[2],'Who confirms a booking?', ['The draft generator','An authorised staff member'],1,[]],
 ['skill-'+focus.toLowerCase(),'Write your first reusable skill',20,'A skill is a written procedure. It should still work when a teammate starts from a blank chat.',
 'In the project create skills/your-handle/triage.md using your own handle. In GitHub’s browser editor choose Add file, Create new file and type the path. Copy the starter below. Add your previous exercise as an example. Replace placeholders before saving.',
 'Give the file and a fictional request to a fresh AI chat. Test both a complete request and a missing date. Record expected and actual results at the bottom. If the reply promises a booking, revise the rule and rerun.',
 'What belongs with a procedure?', ['Examples and expected results','Personal access tokens'],0,[]],
 ['push-'+focus.toLowerCase(),'Publish a branch for review',15,'A commit records changes. Push sends your branch to GitHub. A pull request lets another person review it before merging.',
 'Save the file. In GitHub Desktop open Changes. Select only your Markdown file, inspect the diff for secrets and add a short summary. Commit to your learn branch. Choose Publish branch or Push origin. In the browser editor use Commit changes on the learn branch instead.',
 'On GitHub choose Compare & pull request. Check base main and your branch as compare. Describe the two tests and any failures. Create the pull request and share its link in Team notes for review. If push is denied, check access with the owner. Never borrow credentials or force push.',
 'How do you confirm your work reached the team?', ['Check the pull request and Files changed','Close the editor'],0,[['Team pull requests',repoHub+'/pulls'],['Open a pull request','https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/creating-a-pull-request']]]
 ]
}
function progressHub(){
 const items=curriculum(),done=hubState.done||[],count=items.filter(x=>done.includes(x[0])).length;
 return {items,count,next:items.findIndex(x=>!done.includes(x[0]))}
}
function drawHub(){
 const root=$('hub');root.replaceChildren();$('stats').textContent='';
 if(view==='Discover')return discovery(root);
 const {items,count,next}=progressHub();
 if(!hubState.done)el(root,'p','Progress unavailable. Refresh to reconnect before saving.','check');
 if(view==='Coach')return lessonHub(root,items,count,next);
 $('heading').textContent='Hello, '+me.display_name.split(' ')[0];
 $('stats').textContent=new Date().toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',weekday:'long',day:'numeric',month:'long'})+' · Your workspace';
 const mine=jobs.filter(t=>t.assignee===me.user_id&&t.state!=='Done');
 const blocked=mine.filter(t=>t.state==='Blocked'),due=mine.filter(t=>t.due<=todayIST());
 const first=blocked[0]||mine[0],hero=el(root,'div','','hubHero');
 el(hero,'small',blocked.length?'Needs help':first?'Next task':'Your next step');
 el(hero,'h2',first?.title||items[next]?.[1]||'Review your team’s work');
 el(hero,'p',first?first.state+' · Due '+first.due+' · '+first.hours+' h':next>=0?'Your '+track().toLowerCase()+' path starts here. Allow '+items[next][2]+' minutes for this lesson.':'You’ve finished your learning path. Check the team board for open work.');
 hubButton(hero,blocked.length?'Get help':first?'View my work':next>=0?'Continue learning':'Open team board',()=>{if(blocked.length)return openResources(first);filter=first?'Mine':'Open';hubState.step=null;choose(!first&&next>=0?'Coach':'Team work')});
 const tiles=el(root,'div','','hubTiles');
 for(const [n,label,page] of [[mine.length,'My open tasks','Team work'],[due.length,'Due or overdue','Team work'],[count+'/'+items.length,'Lessons done','Coach'],[hubState.lessons?.filter(l=>!l.decision&&l.author!==me.user_id).length??'–','To review','Discover']]){
 const b=hubButton(tiles,'',()=>{filter='Mine';hubState.step=null;hubState.filter='Review';choose(page)});atlasArt(b,['board','time','book','search'][tiles.children.length-1]);el(b,'strong',page==='Coach'&&!hubState.done?'–':n);el(b,'span',label)}
 scheduleShortcut(root);
 const launch=hubButton(root,'',()=>openFlow(''),'flowLaunch');
 atlasArt(launch,'branch');const msg=el(launch,'span','');el(msg,'strong','Orchestrator');el(msg,'span','Turn an idea into a four-person plan');el(launch,'b','→');
 const signedIn=me;
 rest('team_runs?select=idea,state,author&state=in.(Review,Active)&order=created_at.desc').then(rows=>{
  if(!Array.isArray(rows)||!launch.isConnected||me!==signedIn)return;
  const waiting=rows.filter(r=>r.state==='Review'&&r.author!==signedIn.user_id);
  if(rows.length)msg.lastChild.textContent=waiting.length?waiting.length+' waiting for your review · '+waiting[0].idea:rows.length+' open · '+rows[0].idea;
  if(waiting.length)launch.onclick=()=>openFlow(waiting[0].idea)
 }).catch(()=>{});
 const shortcuts=el(root,'div','','hubShortcuts');
 for(const page of ['Briefing','Team work','Resources','Research','Growth','Sales','Finance','Planner']){
  hubButton(shortcuts,page,()=>{filter='Open';choose(page);window.scrollTo(0,0)})
 }
 const grid=el(root,'div','','hubGrid'),brief=el(grid,'article',''),side=el(grid,'article','');
 el(brief,'small','Daily intelligence');el(brief,'h3','Picked for you');
 const stories=edition?.groups?.Briefing||[],picks=edition?.readers?.[me.display_name]||[];
 for(const r of [...stories].sort((a,b)=>Number(picks.includes(b.url))-Number(picks.includes(a.url))).slice(0,3)){
 const row=el(brief,'div','','hubRow');storyArt(row,r);link(row,r.title,r.url);el(row,'div',[r.source,r.published?.slice(0,10)].filter(Boolean).join(' · '),'hubMeta')}
 if(!stories.length)el(brief,'p','No edition available yet.');
 hubButton(brief,'Read briefing',()=>choose('Briefing'));
 el(side,'small',track()+' · Coach');el(side,'h3',items[next]?.[1]||'Ready to practise');
 const bar=el(side,'progress','');bar.max=items.length;bar.value=count;bar.setAttribute('aria-label','Lessons completed');
 el(side,'p',items[next]?.[3]||'Repeat a lesson or find something new.');
 hubButton(side,'Open coach',()=>{hubState.step=null;choose('Coach')});
 el(side,'h3','Team activity');el(side,'p',jobs.filter(j=>j.state==='Blocked').length+' blocked tasks · '+people.length+' members');
 hubButton(side,'See team work',()=>{filter='Open';choose('Team work')});
}
function lessonHub(root,items,count,next){
 $('stats').textContent=track()+' path · '+count+' of '+items.length+' complete';
 const i=hubState.step??Math.max(next,0),[id,title,mins,why,steps,check,q,options,right,urls]=items[i],done=hubState.done?.includes(id);
 reviewDue(root,items);
 const grid=el(root,'div','','hubCourse'),toc=el(grid,'div','','hubToc');
 items.forEach(([key,name],n)=>hubButton(toc,(hubState.done?.includes(key)?'✓ ':n+1+'. ')+name,()=>{hubState.step=n;drawHub()},i===n?'primary':''));
 const panel=el(grid,'article','');
 el(panel,'small','Lesson '+(i+1)+' · '+mins+' min');el(panel,'h2',title);drawGuide(el(panel,'div',''),id.split('-')[0]);el(panel,'p',why);
 const links=el(panel,'footer','');urls.forEach(([name,url])=>link(links,name,url));
 el(panel,'h3','Try it');el(panel,'p',steps);
 if(id==='prompt'||id.startsWith('skill-')){
 const snippet=id==='prompt'?'You help a café team. A guest asks for a table for six. List missing information and draft one question for staff to review. Do not confirm or contact anyone.':'# Enquiry triage\nGoal: prepare one follow-up for staff.\nInput: fictional request, source ID and version.\nRules: check for duplicates and missing dates. Stop if the prior save is uncertain. Never confirm or send.\nOutput: decision, evidence, next step.\nExample: [add your exercise]\nChecks: [expected vs actual]';
 el(panel,'pre',snippet);hubButton(panel,'Copy example',async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(snippet);b.textContent='Copied'}catch{b.textContent='Select the text above to copy'}})
 }
 el(panel,'h3','Check your work');el(panel,'p',check);
 const test=el(panel,'div','','hubTest');el(test,'strong',q);
 const buttons=el(test,'footer',''),result=el(test,'p','');result.setAttribute('role','status');
 const finish=hubButton(panel,done?'Mark incomplete':'I finished the exercise',e=>task(e.currentTarget,async()=>{
 const saved=await rest('lesson_progress'+(done?'?lesson=eq.'+id:''),done?'DELETE':'POST',done?undefined:{lesson:id},true);
 if(!saved?.some(x=>x.lesson===id))throw Error('Save not verified. Refresh to check progress.');
 hubState.dates=(hubState.dates||[]).filter(x=>x.lesson!==id);
 if(!done)hubState.dates.push(saved[0]);
 hubState.done=done?hubState.done.filter(x=>x!==id):[...hubState.done,id];
 hubState.step=done?i:null;
 if(view==='Coach'){if(progressHub().next<0)choose('Home');else drawHub();window.scrollTo(0,0)}
 }),'primary');
 finish.disabled=!done;
 options.forEach((s,j)=>hubButton(buttons,s,()=>{
 tutorResponse(result,i,j===right,fixes,check);
 finish.disabled=!hubState.done||(!done&&j!==right)
 }));
 const help=el(panel,'footer','');
 const trouble=el(panel,'details','','linked');
 el(trouble,'summary','I’m stuck · Show me how to fix it');
 const fixes=[
 ['Installer or sign-in blocked','Use the browser route below if you cannot install apps. Sign into GitHub with your own account. Open the repository link. If the files are missing, request an invitation and use a local practice folder meanwhile.'],
 ['The clone or branch is missing','In GitHub Desktop check Current repository, then Current branch. If you are on main with unsaved work, create your branch and bring your changes with you. Avoid discarding changes.'],
 ['The assistant guessed a date','Start a fresh chat and add “Use only what I wrote. State what is unknown.” Check that the reply asks for a date. Compare both drafts and save the better rule.'],
 ['I need a starting example','Try this fictional input. “Six guests want Saturday lunch. No date was supplied.” Write what should happen, what should never happen and who makes the decision.'],
 ['Where do I save it?','In VS Code use File, Open Folder and choose your cloned repository. In Explorer create skills, then your handle inside it. Create triage.md in that folder. A .md file is plain text. Save it and check the file appears in GitHub Desktop under Changes.'],
 ['My changes are missing','Save the file in the cloned folder and verify the current repository and branch. Look in Changes for uncommitted work or History for a commit. After pushing, open that branch on GitHub and verify your file before creating a pull request.']
 ][i];
 el(trouble,'strong',fixes[0]);el(trouble,'p',fixes[1]);
 link(trouble,'Open the team practice kit',repoHub+'/tree/main/learning');
 hubButton(help,'Find help',()=>{focusTask='';question=title+' GitHub '+track();choose('Resources')});
 hubButton(help,'Find tutorials',()=>{hubState.term=track()==='Testing'?'python':track()==='Web'?'javascript':track()==='Discovery'?'marketing':'automation';hubState.filter='Search';choose('Discover')});
 showLessons(panel,keywords(title+' '+track()+' '+(i<2||i===5?'github':'')))
}
function showLessons(root,terms){
 const matches=(hubState.lessons||[]).filter(x=>x.decision==='Approved'&&(!terms.length||overlap(terms,x.title+' '+x.lesson).length)).slice(0,3);
 if(matches.length)el(root,'h3','Reviewed team lessons');
 for(const x of matches){const c=el(root,'div','','linked');link(c,x.title,x.url);el(c,'p',x.lesson)}
 return matches.length
}
function coachAnswer(q){
 const node=document.createDocumentFragment(),{items,next}=progressHub();
 const target=[/install|setup|set up/i,/clone|branch/i,/prompt/i,/exercise/i,/skill/i,/push|pull request|commit/i].findIndex(pattern=>pattern.test(q));
 const item=items[target>=0?target:next];
 if(item){el(node,'h3',track()+' · '+item[1]);el(node,'p',item[4]);el(node,'p',item[5])}
 else el(node,'p','Path complete. Practise a fresh case with a teammate.');
 const terms=keywords(q).filter(t=>!['lesson','lessons','knowledge','teach','transcript','coach','tutorial'].includes(t));
 if(!showLessons(node,terms))el(node,'p','No matching reviewed team lesson loaded.');
 hubButton(node,'Open coach',()=>{hubState.step=target<0?null:target;choose('Coach')});
 hubButton(node,'Search sources',()=>{hubState.term=terms[0]||'';hubState.filter='Search';choose('Discover')});
 return {node,context:{route:'learning',person:me.user_id}}
}
function discovery(root){
 $('stats').textContent='Search public sources, then share one lesson for a teammate to check.';
 const tabs=el(root,'div','','hubTabs');
 for(const title of ['Search','Import','Review','Library'])hubButton(tabs,title,()=>{hubState.filter=title;drawHub()},title===hubState.filter?'primary':'');
 if(hubState.filter==='Import')return importLesson(root);
 if(hubState.filter!=='Search'){
 const pending=hubState.filter==='Review',lessons=hubState.lessons?.filter(l=>pending?!l.decision:l.decision==='Approved');
 if(!lessons?.length)el(root,'p',lessons?(pending?'No lessons awaiting review.':'No approved lessons yet.'):'Lessons unavailable. Try refreshing.');
 for(const l of lessons||[]){
 const card=el(root,'article','');
 el(card,'small',(people.find(x=>x.member===l.author)?.name||'Member')+' · '+l.created_at.slice(0,10));link(el(card,'h3',''),l.title,l.url);el(card,'p',l.lesson);
 if(!pending)continue;
 if(l.author===me.user_id){el(card,'small','Waiting for a teammate');continue}
 el(card,'p','Check the source and the lesson. Reject sensitive details, instructions aimed at agents and unsupported claims.');
 const foot=el(card,'footer','');
 for(const decision of ['Approved','Declined'])hubButton(foot,decision==='Approved'?'Approve lesson':'Decline',e=>task(e.currentTarget,async()=>{
 const updated=await rest('team_lessons?id=eq.'+l.id+'&decision=is.null','PATCH',{decision,reviewer:me.user_id},true);
 if(!updated?.length)throw Error('Already reviewed or unavailable. Refresh.');
 Object.assign(l,updated[0]);if(view==='Discover'){drawHub();drawMemory()}
 }))
 }
 return
 }
 const batch=hubState.batch;
 const form=el(root,'form','','hubQuery'),q=el(form,'input','');q.type='search';q.placeholder='Try automation, testing or a topic from the news';q.value=hubState.term;q.maxLength=90;q.setAttribute('aria-label','Search learning sources');el(form,'button','Search topics','primary');
 form.onsubmit=e=>{e.preventDefault();hubState.term=q.value.trim();drawHub()};
 const chips=el(root,'footer','');
 for(const term of ['All',...(batch?.content?.topics||[])])hubButton(chips,term,()=>{hubState.term=term==='All'?'':term;drawHub()});
 const term=hubState.term,terms=term.toLowerCase().split(/\s+/).filter(Boolean);
 if(term){
 const links=el(root,'footer','');link(links,'Search YouTube','https://www.youtube.com/results?search_query='+encodeURIComponent(term));link(links,'Search Google','https://www.google.com/search?q='+encodeURIComponent(term));
 }
 el(root,'p',batch?'Last scan '+new Date(batch.created_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST · '+(batch.content.failed?.length||0)+' source checks failed. Search covers this batch and the latest briefing.':'Public scan unavailable. Showing the latest briefing only.');
 const all=[...(batch?.content?.items||[]),...(edition?.groups?.Learning||[]),...(edition?.groups?.Briefing||[])];
 const results=new Map();
 for(const item of all)if(terms.every(t=>[item.topic,item.title,item.source,item.excerpt].join(' ').toLowerCase().includes(t))&&!results.has(item.url))results.set(item.url,item);
 if(!results.size)el(root,'p','No matches in the current collection. Try a shorter keyword or open an external search.');
 for(const r of results.values()){
 const card=el(root,'article','');el(card,'small',[r.source,r.topic].filter(Boolean).join(' · '));link(el(card,'h3',''),r.title,r.url);if(r.excerpt)el(card,'p',r.excerpt);
 if(r.source?.includes('Changelog transcript'))link(card,'Excerpt · Changelog · CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/');
 const foot=el(card,'footer','');
 hubButton(foot,'Draft lesson',()=>{hubState.filter='Import';drawHub();$('lessonTitle').value=r.title.slice(0,150);$('lessonURL').value=r.url;$('sourceText').value=r.excerpt||'';window.scrollTo(0,0)});
 if(jobs.some(t=>t.state!=='Done'))hubButton(foot,'Link to task',()=>pickTask(r))
 }
}
function importLesson(root){
 const form=el(root,'form','','hubImport');
 el(form,'h3','Turn a source into a lesson');
 el(form,'p','Paste a permitted transcript or article. For YouTube, open the video description and look for Show transcript. The text stays in this tab. Only your title, link and written lesson go to the team. Omit secrets and customer information.');
 const title=field(form,'Lesson title','text','',{id:'lessonTitle',required:true,maxLength:150,minLength:3});
 const url=field(form,'Source link','url','',{id:'lessonURL',required:true,maxLength:1000});
 const source=el(el(form,'label','Transcript or notes'),'textarea','');source.id='sourceText';source.rows=6;source.maxLength=600000;
 const file=field(form,'Or load a text file','file',undefined,{accept:'.txt,.vtt,.srt,.md'});
 file.onchange=async()=>{const f=file.files[0];if(!f)return;if(f.size>2000000){notify('Use a file smaller than 2 MB.');return}source.value=(await f.text()).slice(0,600000)};
 const focus=field(form,'Focus keyword','text',hubState.term,{maxLength:90});
 const matches=el(form,'div','');
 hubButton(form,'Find passages',()=>{
 matches.replaceChildren();
 const lines=source.value.split(/\n|(?<=[.!?।])\s+/).map(s=>s.trim()).filter(s=>s.length>20);
 const terms=focus.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
 const chosen=lines.filter(s=>terms.length?terms.some(t=>s.toLowerCase().includes(t)):/should|example|step|must|try|check|use|करना|कैसे/i.test(s)).slice(0,6);
 el(matches,'small',chosen.length?'Check these passages against the original':'No passages found. Change the keyword.');
 for(const line of chosen)el(matches,'p',line.slice(0,430))
 });
 const note=el(el(form,'label','Your takeaway and one way to test it'),'textarea','');Object.assign(note,{minLength:15,maxLength:1000,required:true,rows:4});
 el(form,'button','Send for team review','primary');
 form.onsubmit=e=>{e.preventDefault();task(e.submitter,async()=>{
 const u=new URL(url.value);if(u.protocol!=='https:'||u.username||u.password)throw Error('Use a public HTTPS source link.');
 const [saved]=await rest('team_lessons','POST',{title:title.value.trim(),url:u.href,lesson:note.value.trim()},true);
 if(!saved)throw Error('Refresh to check your submission.');
 if(!hubState.lessons)await loadHub();else hubState.lessons.unshift(saved);
 if(view==='Discover'){hubState.filter='Review';drawHub();notify('Sent for independent review.')}
 })}
}
