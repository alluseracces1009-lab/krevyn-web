'use strict';
const plates={
 board:'M19 12H60V51H19Z M26 21l3 3 5-6M39 22h14M26 32l3 3 5-6M39 33h14M26 43h27',
 time:'M40 10a21 21 0 1 0 .1 0M40 17v15l10 6M27 8l-9 8M53 8l9 8',
 book:'M40 20Q26 10 13 15V46Q26 41 40 51Q54 41 67 46V15Q54 10 40 20V51M20 24l12 3M20 32l12 3M48 27l12-3M48 35l12-3',
 search:'M34 10a17 17 0 1 0 .1 0M46 40l14 13M26 26l6 6 10-11',
 chat:'M14 13H65V43H39L24 54V43H14Z M23 24h31M23 33h16',
 news:'M13 14H58V44Q58 51 63 51H20Q13 51 13 44ZM58 23H68V45Q68 51 63 51M21 22h13v12H21ZM42 23h9M42 31h9M21 42h30',
 shop:'M18 29V51H62V29M13 24L21 11H59L67 24Q60 36 53 24Q47 36 40 24Q33 36 27 24Q20 36 13 24ZM27 24l3-13M40 24V11M53 24l-3-13M26 51V36H38V51M47 37h8',
 money:'M12 15H68V47H12ZM40 21a10 10 0 1 0 .1 0M20 30h2M58 30h2M19 53h42',
 chart:'M15 51V36H26V51ZM35 51V28H46V51ZM55 51V20H66V51ZM15 25L32 15L41 19L59 7M50 7h9v9',
 laptop:'M18 43V12H62V43ZM10 43H70L63 51H17ZM30 22l-6 6 6 6M50 22l6 6-6 6M43 19l-6 17',
 branch:'M25 10a5 5 0 1 0 .1 0M25 20v22M25 42a5 5 0 1 0 .1 0M55 10a5 5 0 1 0 .1 0M55 20Q55 34 40 34T25 42',
 send:'M11 29L68 9L50 54L37 38L25 48V35ZM25 35L68 9L37 38',
 team:'M40 10a9 9 0 1 0 .1 0M22 51Q22 33 40 33T58 51ZM17 19a6 6 0 1 0 .1 0M63 19a6 6 0 1 0 .1 0M9 48Q9 36 20 36M71 48Q71 36 60 36',
 sound:'M15 26v10M23 19v24M31 10v42M39 24v14M47 15v32M55 21v20M63 27v8',
 bulb:'M33 43C33 34 23 35 23 23A17 17 0 0 1 57 23C57 35 47 34 47 43ZM34 49h12M37 55h6M40 43V30L33 24M40 30l7-6'
};
function atlasArt(parent,key){
 const node=el(parent,'span','','plate');
 node.setAttribute('aria-hidden','true');
 const color=['#d5edaf','#ffcf9d','#bfe6de','#d9d6ff','#ffe890'][Object.keys(plates).indexOf(key)%5];
 node.innerHTML='<svg viewBox="0 0 80 62" focusable="false"><rect width="80" height="62" rx="12" fill="'+color+'"/><circle cx="53" cy="22" r="19" fill="white" opacity=".5"/><path d="'+plates[key]+'" fill="none" stroke="#133f39" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function storyArt(root,r){
 const t=r.topic||'';
 atlasArt(root,r.evidence?'shop':r.body?'chat':/econom|financ|money/i.test(t)?'money':/tech|AI|cyber/i.test(t)?'laptop':/market|business/i.test(t)?'chart':/learn|educat/i.test(t)?'book':'news')
}
// Each chapter has three actions, a retrieval question and a worked answer.
const chapters={
 Assistant:'chat Ask|search Verify|board Act|Ask “What is blocking me today?”|Compare the answer with the owner and date on the task.|Agree on one next action with its owner.|An answer lists an old deadline. Which date do you use?|Check the current task with its owner before rescheduling.',
 Discover:'search Find|book Extract|team Review|Search one specific skill, like Python testing.|Write a step you tried in your own words. Include the source.|Ask another member to repeat it from your instructions.|When is a tutorial ready for the team?|When a teammate can reproduce the result and explain its limits.',
 Briefing:'sound Listen|news Inspect|chat Discuss|Play the edition or skip to one story with Next.|Open the original report and check its date and location.|Share one consequence for a Bengaluru business.|Do two articles always mean two sources?|Both could quote the same announcement. Trace each to its origin.',
 'For me':'news Pick|board Connect|book Save|Choose a headline connected to your work.|Name a task that might change because of it.|Bookmark the source for your next work session.|What makes a story useful today?|You can identify a specific decision it changes.',
 Opportunities:'bulb Signal|shop Buyer|chat Test|Look for repeated friction, like missed orders.|Identify who loses time or money when it happens.|Ask about the last missed order and what they did.|Is positive feedback enough to build?|Ask for a concrete pilot commitment and agree on a success measure.',
 Research:'search Evidence|money Costs|board Pilot|Trace a claim back to an independent source.|Subtract delivery costs from the proposed pilot price.|Define a target and a stop condition before you build.|A ₹900 trial costs ₹700 to deliver. What remains?|₹200 before overhead and any uncounted work. Include team time.',
 'Team work':'time Hours|team Assign|board Finish|Save the time you can actually give today.|Match the task to skills and free hours. Agree on one owner.|Attach proof of completion or flag the missing input.|Two hours free and a four-hour job. What fits?|Split off a two-hour result that someone can check today.',
 Resources:'board Blocker|search Find|laptop Try|Name the specific step that failed. Remove private data.|Find a guide or teammate who covers that step.|Repeat the step on a small example and record the fix.|What makes a help request easier to solve?|Include what you tried, the expected result and a redacted error.',
 'Team notes':'news Source|chat Insight|team Handoff|Open a story and choose the team note action.|Explain the impact in one sentence.|Ask a teammate to check one assumption.|What belongs in a shared note?|A source, a consequence and a concrete question. Keep private details out.',
 'Week in review':'board Results|time Delays|bulb Improve|Find one deliverable completed this week.|Identify the handoff that took the longest.|Pick one change to test next week.|How will you know the change helped?|Compare time spent waiting on the same handoff next week.',
 Growth:'shop Audience|send Test|chart Measure|Choose one audience, such as café owners.|Test one message with a clear offer and a small limit.|Compare qualified replies with the number reached.|Three qualified replies from 60 contacts. What rate is that?|3 ÷ 60 = 5%. Compare campaigns using the same definition of qualified.',
 Sales:'chat Qualify|board Follow up|money Collect|Record the need and who decides.|Agree on the next conversation and set a date.|Check payment evidence before recording money received.|A buyer accepts a quote. Is cash available?|Only count it as received when payment arrives. Check for duplicates.',
 Finance:'money Classify|board Record|search Reconcile|Separate member contributions, customer receipts and expenses.|Record the amount once with its date and supporting reference.|Check totals against actual receipts with a teammate.|A member adds ₹500. How much did sales increase?|₹0. A contribution adds funds without creating customer revenue.',
 Planner:'money Funds|chart Allocate|time Review|Start from confirmed funds for this period.|Reserve essentials before choosing a test budget.|Check the remaining limit before any new spend.|₹2,000 available, ₹1,200 committed and ₹300 reserved. What is free?|₹500 remains for discretionary work. Try the numbers in your own plan.',
 Bookmarks:'news Save|search Revisit|chat Explain|Save a story privately from your briefing.|Come back tomorrow and recall its main point before opening it.|Share your takeaway separately if it helps the team.|Does bookmarking tell the team?|Bookmarks are personal. Write a team note to share a takeaway.',
 Learning:'book Read|laptop Apply|chat Teach|Pick one technique from your reading list.|Use it on a tiny practice task without following along.|Explain the result to a teammate from memory.|What should you revisit tomorrow?|Repeat the hardest step with the article closed, then check your work.',
 Education:'search Explore|time Check|board Prepare|Choose an opportunity that matches a skill gap.|Verify eligibility and the deadline on the official page.|Prepare a checklist of documents and milestones.|A listing has no date. What comes first?|Confirm the current application window with the organiser.',
 setup:'laptop Install|team Sign in|book Open repo',
 branch:'laptop Clone|branch Branch|search Check name',
 prompt:'chat Context|board Rules|search Check output',
 role:'shop Request|laptop Prototype|team Review',
 skill:'book Write|laptop Run|search Compare',
 push:'board Commit|send Push|team Pull request'
};
function drawGuide(root,key){
 root.replaceChildren();root.hidden=!chapters[key];if(root.hidden)return;
 const [a,b,c,...tips]=chapters[key].split('|');
 root.className='atlas';
 if(tips.length)el(root,'small','Visual guide · choose a step');
 const strip=el(root,'div','','atlasSteps');
 const tip=el(root,'div','','atlasTip');tip.setAttribute('aria-live','polite');
 const steps=[a,b,c].map((item,i)=>{
  const [icon,...label]=item.split(' ');
  const button=el(strip,tips.length?'button':'div','','atlasStep');
  atlasArt(button,icon);el(button,'span',(i+1)+' · '+label.join(' '));
  if(tips.length)button.onclick=()=>{steps.forEach(s=>s.setAttribute('aria-pressed',String(s===button)));tip.textContent=tips[i]};
  return button
 });
 if(!tips.length)return;
 steps[0].click();
 const drill=el(root,'details','','atlasDrill');el(drill,'summary','Quick check · '+tips[3]);
 el(drill,'p',tips[4])
}
function visualBars(root,title,rows,demo){
 const box=el(root,'div','','visualBars');
 el(box,'small',title);
 const grid=el(box,'div','','barGrid');
 function draw(values){
  grid.replaceChildren();
  const max=Math.max(1,...values);
  rows.forEach(([label],i)=>{
   const col=el(grid,'div','');el(col,'strong',values[i].toLocaleString('en-IN'));
   const chart=el(col,'meter','');chart.max=max;chart.value=values[i];chart.setAttribute('aria-label',label+' · '+values[i]);
   el(col,'span',label)
  })
 }
 const values=rows.map(r=>r[1]);draw(values);
 if(demo){
  let practice=false;
  const b=hubButton(box,'Try sample numbers',()=>{
   practice=!practice;draw(practice?demo:values);
   b.textContent=practice?'Sample only · return to team data':'Try sample numbers';
   box.classList.toggle('practice',practice)
  })
 }
}
