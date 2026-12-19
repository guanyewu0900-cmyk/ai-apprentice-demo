const $=s=>document.querySelector(s), main=$('main'), dialog=$('dialog')
const params=new URLSearchParams(location.search)
const lang='en'
let page=location.pathname, tid=+params.get('id'), db,project,cfg,node,saveTimer,saving=Promise.resolve(),noticeTimer,task,session,editing=false
const esc=(s='')=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const path=(p,id='')=>p+(id?'?id='+id:'')
const icons={
 logo:'<ellipse rx="10.7" ry="4" cx="12" cy="12" transform="rotate(-35 12 12)"/><ellipse rx="10.7" ry="4" cx="12" cy="12" transform="rotate(35 12 12)"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>',
 check:'<path d="m5 12 4 4 10-10"/>',arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 plus:'<path d="M12 4v16M4 12h16"/>',
 book:'<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
 robot:'<rect x="3" y="6" width="18" height="14" rx="5"/><path d="M12 6V3H9M8 11v3m8-3v3M1 12v3m22-3v3"/>',
 send:'<path d="m3 11 18-8-7 18-3-8-8-2Zm8 2L21 3"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 star:'<path d="M10 4q0 8-8 9 8 0 8 9 1-9 9-9-8-1-9-9ZM19 2v6m-3-3h6"/>',
 folder:'<path d="M2 5h8l2 3h10v12H2z"/>',
 copy:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M15 6V3H3v12h3"/>',
 globe:'<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/>'
}
const icon=k=>'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>'
const btn=(act,title,cls='',attrs='')=>'<button class="'+cls+'" data-do="'+act+'" '+attrs+'>'+title+'</button>'
const a=(href,title,cls='')=>'<a class="'+cls+'" href="'+esc(href)+'">'+title+'</a>'
const isGirl=v=>v?.gender==='Girl'
Object.assign(icons,{
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
 silent:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
 chat:'<path d="M21 13a5 5 0 0 1-5 5H9l-5 3 1-5a5 5 0 0 1-2-4V8a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5zM7 9h10M7 13h6"/>',
 replay:'<path d="M3 5v6h6M4 10a8.5 8.5 0 1 1 1.8 8"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 back:'<path d="M20 12H4l7-7m-7 7 7 7"/>'
})
let autoSpeak=localStorage.autoSpeak!=='off',voiceRun=0,speaking=false

function soundLabel(){return icon(autoSpeak?'sound':'silent')+'<span>'+(autoSpeak?'Voice on':'Muted')+'</span>'}
function voiceState(active){
 speaking=active
 if(active&&session?.turns.length===1)main.classList.add('greeting')
 if(!active)mouthStop()
 main.classList.toggle('speaking',active)
 let b=$('[data-do="replay"]')
 if(b)b.textContent=active?('Stop'):('Replay')
 const demo=$('[data-do="sample"]')
 if(demo)demo.textContent=active?('Stop preview'):('Preview voice')
}
let audioContext,playing,voiceButton,voiceRequest
function stopVoice(){
 voiceRun++
 voiceRequest?.abort()
 voiceRequest=null
 if(playing){playing.onended=null;playing.stop();playing=null}
 if(voiceButton){voiceButton.textContent='Play Stefan';voiceButton=null}
 voiceState(false)
}
async function readLine(preview=false,exampleButton=null){
 stopVoice()
 const stamp=voiceRun
 const button=exampleButton||$(preview?'[data-do="sample"]':'[data-do="replay"]')
 const line=exampleButton?exampleButton.closest('.example-round').querySelector('.spoken').textContent:
   preview?'If the forces are equal, why does the little car slow down so much more?':session.turns.at(-1).text
 const data=exampleButton?{op:'exampleVoice',round:+exampleButton.dataset.index}:
            preview?{op:'sample',gender:cfg.gender}:{op:'voice',sid:session.id}
 voiceButton=exampleButton
 const request=voiceRequest=new AbortController()
 if(button)button.textContent='Loading…'
 try{
   audioContext??=new AudioContext()
   await audioContext.resume()
   if(stamp!==voiceRun)return
   const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:request.signal})
   if(!res.ok)throw Error()
   const bytes=await res.arrayBuffer()
   const levels=wavLevels(bytes)
   const audio=await audioContext.decodeAudioData(bytes)
   if(stamp!==voiceRun)return
   playing=audioContext.createBufferSource()
   playing.buffer=audio
   playing.connect(audioContext.destination)
   playing.onended=()=>{if(stamp===voiceRun){playing=null;stopVoice()}}
   const start=audioContext.currentTime
   playing.start()
   if(exampleButton)exampleButton.textContent='Stop'
   else{
    voiceState(true)
    mouthStart(line,{get currentTime(){return audioContext.currentTime-start}},levels)
   }
 }catch(e){
   if(stamp!==voiceRun)return
   stopVoice()
   notify('Voice unavailable. Check audio permissions or try replaying the line.')
 }
}
dialog.addEventListener('close',()=>{if(voiceButton)stopVoice()})
window.addEventListener('pagehide',stopVoice)
function header(){
 document.documentElement.lang=lang;document.title=('AI Apprentice · Physics Lab')
 $('header').innerHTML='<nav>'+a(path('/'),icon('logo')+('AI Apprentice'),'brand')+a(path('/learn'),('Learning space'),page==='/learn'?'on':'')+a(path('/workspace'),('Workspace'),page==='/workspace'?'on':'')+'</nav>'
}
async function api(op,data={}){
 const r=await fetch('/api',{method:'POST',body:JSON.stringify({lang,op,...data}),headers:{'Content-Type':'application/json'}})
 const out=await r.json()
 if(!r.ok)throw Error(out.error);return out
}
function notify(message){
 const el=$('#notice');(dialog.open?dialog:document.body).append(el);el.textContent=message;el.className='show';clearTimeout(noticeTimer)
 noticeTimer=setTimeout(()=>el.className='',4500)
}
function error(e){notify(e instanceof TypeError?('Connection failed. Check the server.'):e.message)}
function popup(title,content){
 if(speaking||voiceRequest)stopVoice()
 if(dialog.contains($('#notice')))document.body.append($('#notice'))
 dialog.innerHTML='<div class="row"><h2>'+esc(title)+'</h2>'+btn('close','×','plain')+'</div>'+content
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0
}
function home(){
 main.className="landing"
 main.innerHTML=`<section class="hero"><div class="heroText"><div class="kicker"><i></i>${('PHYSICS LEARNING LAB')}</div>
 <h1>${('Teach physics to ')}<br><em>${('an AI apprentice')}</em></h1>
 <p>${('Meet Stefan, your AI apprentice. Listen to his idea, explain the physics in your own words, and answer his follow-up questions.')}</p>
 <div class="actions">${a(path('/learn'),('Start teaching')+icon('arrow'),'button mint')}${a(path('/workspace'),icon('plus')+('Build an apprentice'),'button glass')}</div></div>
 <div class="heroArt">${portrait()}</div></section>
 <div class="features">${['book','search','user','send'].map((k,i)=>'<div>'+icon(k)+'<span>0'+(i+1)+'</span><h3>'+steps[i]+'</h3><p>'+(['Start with a physics topic','Research or enter an idea','Set a voice and a question style','Invite students with a link'][i])+'</p></div>').join('')}</div>`
}
const steps=(['Physics topic','Misconception','Learner profile','Review & publish'])
const prev=('Back'), next=('Continue')
const status=()=>project?db.tasks.find(x=>x.pid===project.id&&x.live):null
function choose(pid){
 project=db.projects.find(x=>x.id===pid)||db.projects[0];cfg=project?.cfg;node=cfg?.step||0;if(project&&db.projects.length===1&&!localStorage['project'+lang])node=0
 if(project)localStorage['project'+lang]=project.id
 render()
}
async function studio(pid){
 db=await api('studio');choose(pid||+localStorage['project'+lang])
}
function render(){
 stopVoice()
 main.className='workspace'
 main.innerHTML=`<aside><div class="row"><h3>${('My projects')}</h3><small>${db.projects.length}</small></div>
 ${btn('new',icon('plus')+('New project'),'new')}
 <section class="projects">${db.projects.map(p=>`<div data-pid="${p.id}" class="project ${p===project?'active':''}">${btn('project',icon('folder')+'<span>'+esc(p.name)+'</span>','plain')}${btn('menu','···','plain more','aria-label="'+('Manage project')+'"')}</div>`).join('')}</section>
 <small>${('Right-click to rename or delete')}</small></aside>
 <section class="desk"><div class="connection">${btn("checkApi",icon("star")+"Test API","text")}</div>${project?`<div class="row title"><div><div class="kicker">${('APPRENTICE WORKFLOW')}</div><h2>${esc(project.name)}</h2></div><small id="saved">${icon('check')+('Saved')}</small></div>
 <div class="graph">${steps.map((s,i)=>`${i?icon('arrow'):''}<button class="node ${i===node?'current':''} ${i<cfg.step?'done':''}" data-do="node" data-index="${i}" ${i>cfg.step?'disabled':''}>
 <span>${icon(i<cfg.step?'check':['book','search','user','send'][i])}</span><div><small>0${i+1}</small>${s}</div></button>`).join('')}</div>
 <div class="columns"><article class="panel"><div class="eyeline">0${node+1} / 04</div><h2>${steps[node]}</h2>
 ${[topicForm,ideasForm,profileForm,publishForm][node]()}
 <div class="foot">${node?btn('back',prev,'plain'):'<span></span>'}${node<3?btn('next',next+icon('arrow'),'primary'):btn('publish',icon('send')+(status()?('Publish update'):('Publish')),'primary')}</div></article>
 <div class="summary">${summary()}</div></div>${historyPanel()}`:`<div class="empty">${portrait()}<h2>${('Build your first apprentice')}</h2>${btn('new',icon('plus')+('New project'),'primary')}</div>`}</section>`
}
function summary(){
 return `<section class="identity"><div class="row"><div class="kicker">${('LEARNER PREVIEW')}</div>${icon('logo')}</div>
 ${portrait(cfg)}<h2>${esc(cfg.name)}</h2><div class="traits">${esc(cfg.age)+(' yrs')} · ${esc(cfg.level)} · ${esc(cfg.tone)}</div>
 <p>${esc(cfg.opening||cfg.idea||('Choose a misconception to give me a starting idea.'))}</p></section>
 ${status()?'<div class="live">'+icon('check')+('A version is live')+btn('share',('Share'),'text','data-id="'+status().id+'"')+'</div>':''}`
}
function historyPanel(){
 const tasks=db.tasks.filter(x=>x.pid===project.id)
 if(!tasks.length)return ''
 return '<section class="panel history"><h3>Release history</h3>'+tasks.map(v=>`<div class="row"><span>v${v.version} · ${esc(v.topic)} · ${esc(v.name)}</span>
 <div class="actions">${btn('reports','Sessions ('+v.count+')','text','data-id="'+v.id+'"')}${v.live?btn('share','Share','text','data-id="'+v.id+'"')+btn('hide','Unpublish','plain','data-id="'+v.id+'"'):'<small>Offline</small>'}</div></div>
 ${v.example?exampleCard(v.id):''}`).join('')+'</section>'
}
function exampleCard(id){
 return `<button class="example-card" data-do="example" data-id="${id}">${icon('chat')}<span>Stefan and the truck collision<small>Example from Figure 1 · 3 rounds</small></span><span>View dialogue</span>${icon('arrow')}</button>`
}
async function showExample(id){
 stopVoice()
 const rounds=await api('example',{tid:id})
 const body=rounds.map(([question,answer],i)=>`<section class="example-round">
 <div class="round-title"><span>0${i+1} · ${['Initial idea','First follow-up','Second follow-up'][i]}</span>${btn('playExample','Play Stefan','text','data-index="'+i+'"')}</div>
 <div class="bubble ai"><small>Stefan</small><span class="spoken">${esc(question)}</span></div>
 <div class="bubble student"><small>Student</small>${esc(answer)}</div></section>`).join('')
 popup("Newton’s third law",'<div class="case-note">Figure 1 · Original demonstration<br>The authors scripted the student’s replies. The platform generated Stefan’s two follow-up questions.</div>'+body)
}
function field(key,label,placeholder='',rows=0,extra=''){
 let attrs=' data-field="'+key+'" placeholder="'+esc(placeholder)+'" '+extra
 return '<label>'+label+(rows?'<textarea rows="'+rows+'"'+attrs+'>'+esc(cfg[key])+'</textarea>':'<input'+attrs+' value="'+esc(cfg[key])+'">')+'</label>'
}
function topicForm(){
 return `<p>${('Pick a topic or type your own. Demo data is temporary. Use anonymous examples only.')}</p>${field('topic',('Physics topic'),('e.g. Image formation by a converging lens'))}
 <label>${('Suggested topics')}</label><div class="topics">${db.topics.map((v,i)=>btn("topic",icon(['logo','star','grid','book','send','search'][i])+esc(v),cfg.topic===v?'picked':'','data-index="'+i+'"')).join('')}</div>`
}
const sourceTag=s=>s&&/^https:\/\//i.test(s.url)?a(s.url,esc(s.title)+' ↗','ref').replace('<a ','<a target="_blank" rel="noreferrer" '):''
function ideasForm(){
 const ai=cfg.mode==='ai',r=cfg.results
 return `<p>${('Choose one idea your learner starts with.')}</p>
 <div class="tabs">${btn('ai',icon('search')+('Find with AI'),ai?'picked':'')}${btn('manual',('My observations'),!ai?'picked':'')}</div>
 ${ai?`<div class="actions">${btn('research',icon('star')+(r?('Search again'):('Research ideas')),'secondary')}${db.topics.includes(cfg.topic)?btn('local',('Use library example'),'text'):''}</div>
 ${r?`<details><summary>${r.library?('Library and search results'):('Abstracts retrieved')} · ${r.papers.length}</summary>${r.papers.map(sourceTag).join('')}</details>
 ${r.items.map((x,i)=>btn('adopt','<small>'+(x.source?('Based on a source · verify'):('AI suggestion · unverified'))+'</small><div>'+esc(x.idea)+'</div>',cfg.idea===x.idea?'idea picked':'idea','data-index="'+i+'"')+sourceTag(x.source)+(x.source?.quote?'<details><summary>'+(x.source.kind==='library'?('Adapted library example'):('View abstract excerpt'))+'</summary>'+esc(x.source.quote)+'</details>':'' )).join('')}`:'<small>'+('Uses curated readings or searches OpenAlex abstracts for custom topics.')+'</small>'}`:'<small>'+('Enter a common idea without using a student’s name.')+'</small>'}
 ${field('idea',('Initial idea and reason'),('In a learner’s own words…'),2)}
 ${sourceTag(cfg.source)}
 ${btn('prepare',icon('star')+('Draft a question and explanation'),'text')}
 ${field('question',('Question for the student'),'',2)}
 ${field('correct',('Reference · shown after three rounds'),'',3)}
 <small>${('Check that the question, idea and explanation match before continuing.')}</small>`
}
function select(k,label,opts){
 return '<label>'+label+'<select data-field="'+k+'">'+opts.map(v=>'<option '+(cfg[k]===v?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
}
function profileForm(){
 return `<p>${('Set the vocabulary, voice and kind of question your learner will use.')}</p><div class="pair">
 ${field('name',('Nickname'))}
 ${field('age',('Age'),'',0,'type="number" min="6" max="20"')}
 ${select('gender',('Gender'),(['Unspecified','Girl','Boy']))}
 ${select('level',('Knowledge level'),(['Beginner','Knows the basics','Can reason with concepts']))}
 </div><div class="voiceSample"><span>${icon('sound')}<span id="voiceLabel">${isGirl(cfg)?('Girl voice'):('Boy voice')}</span></span>${btn('sample',('Preview voice'),'secondary')}</div>
 ${select('tone',('Personality'),(['Curious','Shy and cautious','Skeptical','Outgoing']))}
 ${select('probe',('Follow-up style'),(['Ask about a familiar example','Ask about an observation','Ask why something happens','Change one condition']))}`
}
function publishForm(){
 return `<p>${('After saying hello, the apprentice shares an idea and asks two follow-up questions based on the student’s replies. After three rounds, the apprentice sums up and the student can review feedback.')}</p>
 <div class="question">${esc(cfg.question)}</div>
 ${field('opening',('Idea after greeting · editable'),'',3)}
 ${btn('preview',icon('star')+('Try this voice'),'secondary')}
 <details><summary>${('Review profile and reference answer')}</summary>
 <p>${[cfg.topic,cfg.name,cfg.age,cfg.gender,cfg.level,cfg.tone,cfg.probe].map(esc).join(' · ')}</p><p>${esc(cfg.idea)}</p><p>${esc(cfg.correct)}</p>${sourceTag(cfg.source)}</details>
 ${status()?'<small>'+('Updating retires the previous link but keeps its records.')+'</small>':''}`
}
function flush(){
 clearTimeout(saveTimer)
 if(editing){
  editing=false
  const p=project, snapshot=structuredClone(cfg)
  saving=saving.catch(()=>{}).then(()=>api('save',{pid:p.id,cfg:snapshot})).then(()=>{
   if(p===project&&!editing&&$('#saved'))$('#saved').innerHTML=icon('check')+('Saved')
  }).catch(e=>{if(p===project){editing=true;if($('#saved'))$('#saved').textContent=('Unsaved')}throw e})
 }
 return saving
}
function mark(){
 editing=true;clearTimeout(saveTimer)
 if($('#saved'))$('#saved').textContent=('Saving…')
 saveTimer=setTimeout(()=>flush().catch(error),400)
}
function change(key,value){
 if(cfg[key]===value)return
 if(key==='topic')Object.assign(cfg,{results:null,source:null,idea:'',question:'',correct:''})
 if(key==='idea'){cfg.source=null;document.querySelectorAll('.panel>.ref').forEach(el=>el.remove())}
 if(key!=='opening')delete cfg.opening
 cfg[key]=value;cfg.step=Math.min(node,cfg.step);mark()
}
main.addEventListener('input',e=>{
 let key=e.target.dataset.field;if(!key)return
 if(node===2)stopVoice()
 change(key,e.target.value)
 if(key==='gender')$('#voiceLabel').textContent=isGirl(cfg)?('Girl voice'):('Boy voice')
 document.querySelectorAll('.node').forEach((el,i)=>{el.disabled=i>cfg.step;if(i>=cfg.step)el.classList.remove('done')})
 if(key==='topic')document.querySelectorAll('.topics button').forEach((el,i)=>el.classList.toggle('picked',db.topics[i]===cfg.topic))
 $('.summary').innerHTML=summary()
})
window.addEventListener('pagehide',()=>{if(editing&&project)navigator.sendBeacon('/api',JSON.stringify({lang,op:'save',pid:project.id,cfg}))})
function manage(id){
 const p=db.projects.find(x=>x.id===id)
 popup(('Manage project'),'<input id="pname" value="'+esc(p.name)+'"><div class="foot">'+btn('delete',('Delete project'),'danger','data-id="'+id+'"')+btn('rename',('Rename'),'primary','data-id="'+id+'"')+'</div>')
}
main.oncontextmenu=e=>{let p=e.target.closest('[data-pid]');if(p){e.preventDefault();manage(+p.dataset.pid)}}
function share(id){
 const u=location.origin+path('/learn',id)
 popup(('Apprentice published'),'<p>'+('Share this temporary link with a reviewer. Demo data may reset when the server sleeps.')+'</p><input readonly id="link" value="'+esc(u)+'"><div class="foot">'+btn('copy',icon('copy')+('Copy link'),'secondary')+a(path('/learn',id),('Open task')+icon('arrow'),'button primary')+'</div>')
}
async function learning(){
 main.className='learn'
 if(!tid){
  let items=await api('list')
  main.innerHTML='<div class="kicker">'+('TEACHING TASKS')+'</div><h1>'+('Learning space')+'</h1><p>'+('Choose an apprentice and help them understand a physics problem. This is a temporary demo. Do not enter personal information.')+'</p><div class="cards">'+items.map((v,i)=>a(path('/learn',v.id),'<div class="cover">'+portrait(v)+'<span>'+esc(v.name)+' · '+v.age+(' yrs')+'</span></div><div class="desc"><h2>'+esc(v.topic)+'</h2><p>'+esc(v.question)+'</p><strong>'+('Start teaching')+icon('arrow')+'</strong></div>','task')).join('')+'<div class="slot"></div>'.repeat(Math.max(0,6-items.length))+'</div>';return
 }
 task=await api('task',{tid})

 if(localStorage['session'+tid]){try{session=await api('resume',{sid:localStorage['session'+tid]})}catch{localStorage.removeItem('session'+tid)}}
 chat()
}
function transcript(r,name){
 return r.turns.map(v=>'<div class="bubble '+v.role+'"><small>'+esc(v.role==='ai'?name:('Student'))+'</small>'+esc(v.text)+'</div>').join('')+
 (r.report?'<div class="question"><h3>'+('Feedback')+'</h3><p>'+('Your words')+'<br>“'+esc(r.report.quote)+'”</p><p>'+('Teacher’s reference')+'<br>'+esc(r.report.reference)+'</p>'+esc(r.report.prompt)+'</div>':'')
}
function chat(read=false){
 main.className='scene'
 const n=session?.turns.filter(turn=>!turn.social).length||0,last=session?.turns.at(-1),name=esc(task.name)
 const stage=!n?('Say hello'):n===1?('My idea'):n===3?('First follow-up'):n===5?('Second follow-up'):n===7?('Retelling'):('Discussion')
 const wave='<div class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>'
 const controls=btn('sound',soundLabel(),'hudBtn')+(session?btn('log',icon('chat')+'<span>'+('History')+'</span>','hudBtn')+btn('restart',icon('replay')+'<span>'+('Restart')+'</span>','hudBtn'):'')
 const intro=`<div class="nameplate">${name}<small>${task.age+(' yrs')} · ${esc(task.tone)}</small></div>
 <p class="introText">${('After school in the physics lab')}</p>
 <div class="composer"><input id="nick" aria-label="${('Nickname')}" placeholder="${('Use an alias (optional)')}" autocomplete="off">${btn('begin',('Meet '+name)+icon('arrow'),'mint')}</div>`
 const reply=session?`<div class="nameplate">${name}${wave}<small>${stage}</small>${btn('replay',('Replay'),'replay')}</div>
 <p class="line" aria-live="polite">${esc(last.text)}</p>
 ${session.report?'<div class="actions">'+btn('log',('Review feedback'),'mint')+btn('restart',('Try again'),'glass')+'</div>':
 `<div class="composer"><textarea rows="1" id="answer" aria-label="${('Your explanation')}" placeholder="${(!n?('Say hello to '+name+'…'):('Talk to '+name+'…'))}"></textarea>${btn('answer',('Send')+icon('send'),'mint')}</div>
 <div class="hint"><span>${('Enter to send · Shift + Enter for a new line')}</span>${n>=7?btn('feedback',('Finish & review')+icon('arrow'),'endTask'):''}</div>`}`:''
 main.innerHTML=`<div class="landscape">${portrait(task)}</div>
 <div class="hud">${a(path('/learn'),icon('back')+('All tasks'),'hudBtn')}<div>${controls}</div></div>
 <section class="mission" ${!n?'hidden':''}><div class="kicker"><i></i>${('PHYSICS TASK')}</div><h2>${esc(task.topic)}</h2><p>${esc(task.question)}</p></section>
 <section class="dialogue">${session?reply:intro}</section>`
 main.classList.toggle('meeting',!n)
 if(read&&session.turns.length===1&&!autoSpeak)main.classList.add('greeting')
 if(read&&autoSpeak)readLine()
}
main.addEventListener('keydown',e=>{
 if(e.key!=='Enter'||e.shiftKey||e.isComposing||e.keyCode===229)return
 const op={nick:'begin',answer:'answer'}[e.target.id]
 if(op){e.preventDefault();main.querySelector('[data-do="'+op+'"]').click()}
})
main.addEventListener('input',e=>{
 if(e.target.id==='answer'){main.classList.toggle('listening',!!e.target.value.trim());e.target.style.height='auto';e.target.style.height=Math.min(110,e.target.scrollHeight)+'px'}
})
function must(value,msg){if(!String(value??'').trim())throw Error(msg)}
async function act(b){
 let op=b.dataset.do,i=+b.dataset.index,id=+b.dataset.id,pid=+b.closest('[data-pid]')?.dataset.pid
 if(op==='close'){dialog.close();return}
 if(op==='project'){await flush();choose(pid);return}
 if(op==='menu')return manage(pid)
 if(op==='new'){
  popup(('New project'),'<label>'+('Project name')+'<input id="pname" maxlength="70" placeholder="'+('e.g. Grade 8 · Buoyancy')+'"></label><div class="foot"><span></span>'+btn('create',('Create project'),'primary')+'</div>')
  $('#pname').focus();return
 }
 if(['create','rename','delete'].includes(op)){
  await flush()
  if(op==='delete'&&!confirm(('Delete this project, its tasks and learning records?')))return
  let result=await api(op==='create'?'new':op,{name:$('#pname').value,pid:id})
  dialog.close();return studio(op==='create'?result:id)
 }
 if(op==='topic'){change('topic',db.topics[i]);render();return}
 if(op==='node'||op==='back'){node=op==='node'?i:node-1;render();return}
 if(op==='next'){
  let keys=[['topic'],['idea','question','correct'],['name','age','level','gender','tone','probe']][node]
  for(let k of keys)must(cfg[k],('Fill in this step before continuing.'))
  if(node===2){
   if(!Number.isInteger(+cfg.age)||cfg.age<6||cfg.age>20)throw Error(('Enter an age from 6 to 20.'))
   if(!cfg.opening)cfg.opening=cfg.idea
  }
  node++;cfg.step=Math.max(node,cfg.step);mark();await flush();render();return
 }
 if(op==='ai'||op==='manual'){
  if(cfg.mode!==op){cfg.mode=op;mark();render()}return
 }
 if(op==='research'){
  cfg.results=await api('research',{topic:cfg.topic});mark();render();return
 }
 if(['adopt','local','prepare'].includes(op)){
  let x=op==='adopt'?cfg.results.items[i]:op==='local'?await api('local',{topic:cfg.topic}):await api('prepare',{topic:cfg.topic,idea:cfg.idea})
  if(!x)throw Error(('No example found.'))
  if(op!=='prepare')cfg.source=x.source||null
  Object.assign(cfg,x);delete cfg.opening;cfg.step=1;mark();render();return
 }
 if(op==='preview'){change('opening',await api('preview',{cfg}));render();return}
 if(op==='publish'){
  must(cfg.opening,('Enter a starting idea.'))
  await flush();const v=await api('publish',{pid:project.id,opening:cfg.opening})
  await studio(project.id);share(v);return
 }
 if(op==='share')return share(id)
 if(op==='hide'){
  if(confirm(('Retire this link and keep the records?'))){
   await api('hide',{tid:id});await studio(project.id)
  }return
 }
 if(op==='example')return showExample(id)
 if(op==='playExample'){if(voiceButton===b)stopVoice();else void readLine(false,b);return}
 if(op==='reports'){
  let list=await api('reports',{tid:id})
  const release=db.tasks.find(v=>v.id===id)
  const example=release.example?exampleCard(id)+'<h3>Recorded sessions ('+list.length+')</h3>':''
  popup('Sessions',example+(list.map((r,j)=>'<details><summary>'+esc(r.nick||('Anonymous'))+' · '+(j+1)+'</summary>'+transcript(r,db.tasks.find(v=>v.id===id).name)+'</details>').join('')||'<p>'+('No sessions yet.')+'</p>'));return
 }
 if(op==='copy'){
  try{await navigator.clipboard.writeText($('#link').value)}catch{$('#link').select();if(!document.execCommand('copy'))return notify(('Press Ctrl+C to copy.'))}
  notify(('Copied'));return
 }
 if(op==='checkApi'){
  const result=await api('checkApi')
  popup(('Connection successful'),'<p>ChatAnywhere · '+esc(result.model)+'</p><p>'+('Key source')+' '+esc(result.source)+'</p>')
  return
 }
 if(op==='sample'){if(speaking||voiceRequest)stopVoice();else void readLine(true);return}
 if(op==='sound'){
  autoSpeak=!autoSpeak;localStorage.autoSpeak=autoSpeak?'on':'off'
  b.innerHTML=soundLabel()
  if(!autoSpeak)stopVoice();else if(session)readLine()
  return
 }
 if(op==='replay'){if(speaking||voiceRequest)stopVoice();else readLine();return}
 if(op==='log'){popup(('Conversation'),transcript(session,task.name));return}
 if(op==='restart'){stopVoice();session=null;localStorage.removeItem('session'+tid);chat();return}
 if(op==='begin'){
  if(autoSpeak&&window.AudioContext){audioContext??=new AudioContext();void audioContext.resume()}
  session=await api('begin',{tid,nick:$('#nick').value});localStorage['session'+tid]=session.id;chat(true);return
 }
 if(op==='answer'||op==='feedback'){
  const value=$('#answer').value.trim()
  if(op==='answer')must(value,('Enter your message first.'))
  if(op==='feedback'&&value&&!confirm(('Finish without sending your draft?')))return
  stopVoice()
  main.classList.remove('greeting','listening');main.classList.add('thinking')
  try{session=await api(op,{sid:session.id,length:session.turns.length,text:value})}finally{main.classList.remove('thinking')}
  chat(op==='answer')
  if(op==='feedback'){popup(('Feedback'),transcript(session,task.name));dialog.scrollTop=dialog.scrollHeight}
 }
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-do]'),link=e.target.closest('a')
 if(!b){
  if(link&&editing&&!link.target){e.preventDefault();try{await flush();location.assign(link.href)}catch(ex){error(ex)}}
  return
 }
 let old=b.innerHTML,lock=['checkApi','research','preview','prepare','answer','feedback','publish','local','next'].includes(b.dataset.do)
 b.disabled=true
 if(lock){main.inert=true;b.innerHTML='<i class="spinner"></i>'+('Working…')}
 try{await act(b)}catch(ex){error(ex)}finally{b.disabled=false;if(lock)b.innerHTML=old;if(lock)main.inert=false}
})
dialog.onkeydown=e=>{if(e.key==='Enter'&&e.target.id==='pname')dialog.querySelector('.primary').click()}
header()
;(page==='/workspace'?studio():page==='/learn'?learning():Promise.resolve(home())).catch(e=>{main.innerHTML='<div class="empty">'+esc(e.message)+'</div>'})
