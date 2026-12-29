'use strict';
let voiceRun=0,quiet=()=>{},playing=false;
function stopDaily(){
 $('player').querySelector('audio')?.pause();
 voiceRun++;if(playing&&window.speechSynthesis)window.speechSynthesis.cancel();
 playing=false;quiet();quiet=()=>{}
}
function drawIdea(card,item){
 card.classList.add('idea');el(card,'small',item.evidence.length+' publishers · Idea to validate');
 el(card,'h3',item.title);el(card,'strong',item.customer);
 el(card,'p',item.problem);el(card,'p',item.product);
 const test=el(card,'div','','experiment');el(test,'small','First customer test');el(test,'p',item.pilot);
 const details=el(card,'details','');el(details,'summary','See the evidence');
 for(const e of item.evidence){
  const row=el(details,'p','');el(row,'small',e.source+' · '+e.published.slice(0,10));el(row,'br','');link(row,e.title,e.url)
 }
 el(details,'p','Reports may cover the same event. The buyer and service are hypotheses, not statements from these publishers.','help');
 el(card,'button','Research idea','primary').onclick=()=>{researchTitle=item.title;choose('Research')};
 el(card,'button','Plan a pilot','find').onclick=()=>{
  choose('Team work');const form=$('work').querySelectorAll('form')[1];form.parentNode.open=true;
  form.querySelector('input').value=('Test · '+item.title).slice(0,180);
  const skill=form.querySelector('select');skill.value='Business';skill.dispatchEvent(new Event('input'));
  el(form,'p',item.pilot,'check');form.scrollIntoView({block:'center'})
 }
}
function narration(r,language){
 if(language!=='en'&&r[language])return r[language];
 if(r.evidence)return [r.title+'.',r.problem,r.product,r.pilot].join(' ');
 return [r.source+' reports on '+r.topic+'.',r.title.replace(/([^.!?])$/,'$1.'),
  r.excerpt&&r.excerpt!==r.title?r.excerpt:'This is a headline only.',
  r.other?'You can compare this with coverage from '+r.other.source+'.':''].join(' ').trim()
}
function drawDaily(items){
 stopDaily();
 const host=$('player');host.replaceChildren();
 host.hidden=!items.length||!['Briefing','For me','Opportunities'].includes(view);
 if(host.hidden)return;
 const ideas=(edition.groups.Opportunities||[]).filter(r=>r.evidence?.length>=2).length;
 const personal=(edition.readers[me.display_name]||[]).length;
 const mine=jobs.filter(t=>t.assignee===me.user_id&&t.state!=='Done').length;
 if(view==='Briefing'){
  const jump=el(host,'div','','jump');
  for(const [n,title,page] of [[personal,'Picked for me','For me'],[ideas,'Business ideas','Opportunities'],[mine,'My open tasks','Team work']]){
   const b=el(jump,'button','');el(b,'strong',n);el(b,'span',title);
   b.onclick=()=>{if(page==='Team work')filter='Mine';choose(page)}
  }
 }
 let container=host;
 if(view==='Briefing'){
  const digest=el(host,'section','','digest');
  el(digest,'h2',items.length>=3?'Three things to know':'At a glance');
  for(const item of items.slice(0,3)){
   el(digest,'small',item.topic+' · '+item.source);
   link(digest,item[$('lang').value]||item.title,item.url);
   if($('lang').value==='en'&&item.excerpt&&item.excerpt!==item.title){
    const first=item.excerpt.split(/(?<=[.!?])\s+/)[0];
    el(digest,'p',first.length>180?first.slice(0,177).replace(/\s+\S*$/,'')+'…':first,'help')
   }
  }
  const recording=edition.summaryAudio;
  if(recording?.mp3&&recording.lines.every((line,i)=>items[i]?.title.startsWith(line))){
   el(digest,'small','English highlights · '+recording.seconds+' seconds · AI voice');
   const audio=el(digest,'audio','');audio.controls=true;audio.preload='metadata';
   audio.src='data:audio/mpeg;base64,'+recording.mp3;
   audio.onplay=()=>{if(playing)halt()};
   audio.onerror=()=>{audio.hidden=true;el(digest,'p','Audio unavailable. Read the headlines above.')};
  }
  container=el(host,'details','');el(container,'summary','Full story player · optional device voice')
 }
 const hero=el(container,'div','','broadcast');
 const rail=el(hero,'div','','rail'),label=el(rail,'small','');
 const wave=el(rail,'span','','wave');wave.setAttribute('aria-hidden','true');
 for(let k=0;k<32;k++)el(wave,'b','');
 const text=el(hero,'h2',''),spoken=el(hero,'p','','spoken');
 const controls=el(hero,'div','','controls');
 const play=el(controls,'button','Play briefing','listen'),prev=el(controls,'button','Previous'),next=el(controls,'button','Next'),end=el(controls,'button','Stop');
 const speed=el(controls,'select','');speed.setAttribute('aria-label','Playback speed');
 for(const rate of [.85,1,1.25,1.5])speed.add(new Option(rate+'×',rate));speed.value='1';
 const progress=el(hero,'progress','');progress.max=items.length;
 const status=el(hero,'div','','voiceStatus');status.setAttribute('role','status');
 const ask=el(container,'div','','prompts'),answer=el(container,'div','','answer');answer.setAttribute('aria-live','polite');
 const synth=window.speechSynthesis;
 let index=0,paused=false;
 const language=()=>!$('lang').hidden&&items[index][$('lang').value]?$('lang').value:'en';
 function script(){
  const lang=language(),r=items[index];
  if(lang!=='en')return narration(r,lang);
  const intro=index===0&&view==='Briefing'?'Here’s your Krevyn update. '+items.length+' stories, '+personal+' picked for you and '+ideas+' business ideas to explore. ':'';
  return intro+(index?'Next up. ':'')+narration(r,lang)
 }
 function update(){
  const r=items[index];label.textContent=(r.evidence?'Business lab':'Daily audio')+' · '+(index+1)+' of '+items.length;
  text.textContent=r.title;
  spoken.textContent=language()!=='en'?r[language()]:r.evidence?r.problem:(r.excerpt||'Headline only · '+r.source);
  progress.value=index+1;prev.disabled=!index;next.disabled=index===items.length-1;
  answer.replaceChildren();ask.replaceChildren();
  el(ask,'button','Read transcript').onclick=()=>{answer.textContent=script()};
  el(ask,'button',r.evidence?'Why this idea?':'What’s the source?').onclick=()=>{
   answer.replaceChildren();
   for(const e of r.evidence||[r])link(el(answer,'p',''),e.source+' · '+e.title,e.url);
   if(r.other)link(el(answer,'p',''),'Related coverage · '+r.other.source,r.other.href)
  };
  if(r.evidence)el(ask,'button','How could we test it?').onclick=()=>{answer.textContent=r.pilot};
  el(ask,'button','Ask Resources').onclick=()=>{focusTask='';question=r.title.slice(0,150);choose('Resources')};
 }
 function reset(){
  paused=false;playing=false;play.textContent='Play briefing';hero.classList.remove('on');end.disabled=true;status.textContent=''
 }
 function halt(){
  voiceRun++;if(synth&&playing){synth.cancel();synth.resume()}reset()
 }
 function speak(){
  host.querySelector('audio')?.pause();
  halt();const run=voiceRun,r=items[index],lang=language();
  const utterance=new SpeechSynthesisUtterance(script());
  utterance.lang=({kn:'kn-IN',hi:'hi-IN',en:'en-IN'})[lang];utterance.rate=Number(speed.value);
  const voices=synth.getVoices().filter(v=>v.lang.toLowerCase().startsWith(lang));
  if(lang!=='en'&&!voices.length){status.textContent='No matching voice installed. Choose English or read the transcript.';return}
  const voice=voices.find(v=>v.localService&&v.lang===utterance.lang)||voices.find(v=>v.localService)||voices[0];
  if(voice)utterance.voice=voice;
  playing=true;play.textContent='Pause';end.disabled=false;hero.classList.add('on');
  status.textContent='Playing · '+(voice?.name||'Browser voice');
  utterance.onend=()=>{if(run!==voiceRun)return;reset();if(index+1<items.length){index++;update();speak()}else status.textContent='Briefing complete.'};
  utterance.onerror=()=>{if(run!==voiceRun)return;reset();status.textContent='Voice unavailable. Open the transcript or try a different voice on your device.'};
  synth.speak(utterance)
 }
 function move(step){const resume=playing&&!paused;halt();index+=step;update();if(resume)speak()}
 next.onclick=()=>move(1);prev.onclick=()=>move(-1);end.onclick=halt;
 speed.onchange=()=>{if(playing)speak()};
 play.onclick=()=>{
  if(!playing){speak();return}
  if(paused)synth.resume();else synth.pause();
  paused=!paused;play.textContent=paused?'Resume':'Pause';status.textContent=paused?'Paused':'Playing';hero.classList.toggle('on',!paused)
 };
 quiet=reset;reset();update();
 if(!synth||!window.SpeechSynthesisUtterance){play.disabled=true;status.textContent='Voice unavailable on this browser. Open the transcript.'}
}
