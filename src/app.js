const $=s=>document.querySelector(s),KEY='lz-habit-planner',D=['S','M','T','W','T','F','S'],DN=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const M=['January','February','March','April','May','June','July','August','September','October','November','December'];
const app=window.Android,view=$('#view'),dlg=$('#dlg');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const key=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const date=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const add=(k,n)=>{const d=date(k);d.setDate(d.getDate()+n);return key(d)};
const today=()=>key(new Date()),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const TICK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6"/></svg>',L='<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg>',R='<svg viewBox="0 0 24 24"><path d="M9 4l8 8-8 8"/></svg>';
const EMPTY=()=>({v:1,habits:[],log:{},todos:[],timer:null,set:{eve:'20:00'}});
let S=EMPTY(),tab='habits',ym=today().slice(0,7),tday=today(),seen=today(),centre=true;

function clean(o){
  if(!o||!Array.isArray(o.habits)||!Array.isArray(o.todos))throw 0;
  const isK=k=>/^\d{4}-\d\d-\d\d$/.test(k),out=EMPTY(),isT=t=>/^\d\d:\d\d$/.test(t);
  if(o.set&&(o.set.eve===''||isT(o.set.eve)))out.set.eve=o.set.eve;
  for(const h of o.habits){if(!h||!h.id||!h.name)continue;const id=String(h.id).replace(/[^\w-]/g,'');
    const days=Array.isArray(h.days)?h.days.filter(d=>d>=0&&d<7&&Number.isInteger(d)):[];
    out.habits.push({id,name:String(h.name).slice(0,60),kind:['check','count','time'].includes(h.kind)?h.kind:+h.target>1?'count':'check',days:days.length?days:[0,1,2,3,4,5,6],target:Math.min(9999,Math.max(1,Math.round(+h.target)||1)),unit:String(h.unit||'').slice(0,16),time:/^\d\d:\d\d$/.test(h.time)?h.time:'',created:isK(h.created)?h.created:today()});
    const l=out.log[id]={},src=(o.log||{})[h.id]||{};for(const k in src)if(isK(k)&&+src[k]>0)l[k]=+src[k]}
  for(const t of o.todos)if(t&&t.text&&isK(t.date))out.todos.push({id:uid(),text:String(t.text).slice(0,200),date:t.date,done:!!t.done,time:isT(t.time)?t.time:''});
  const T=o.timer;if(T&&isK(T.key)&&T.start>0&&T.start<=Date.now()&&out.habits.some(h=>h.id===T.id&&h.kind==='time'))out.timer={id:T.id,key:T.key,start:+T.start};
  return out}
try{const r=localStorage.getItem(KEY);if(r)S=clean(JSON.parse(r))}catch(e){}
function save(){
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Could not save. Phone storage may be full.')}
  if(app&&app.setReminders)app.setReminders(JSON.stringify(alarms()))}
const at=(k,t)=>{const d=date(k),[h,m]=t.split(':');d.setHours(+h,+m,0,0);return d.getTime()};
const some=(n,w)=>n+' '+w+(n===1?'':'s');
function alarms(){const t=today(),now=Date.now(),out=S.habits.filter(h=>h.time).map(h=>({id:h.id,name:h.name,text:'Time for your habit',time:h.time,days:h.days,done:done(h,t)?t:''}));
  S.todos.filter(x=>!x.done&&x.time&&at(x.date,x.time)>now).slice(0,100).forEach(x=>out.push({id:'t_'+x.id,name:x.text,text:'This task is not done yet',at:at(x.date,x.time)}));
  if(S.set.eve)for(let n=0;n<7;n++){const k=add(t,n),a=S.habits.filter(h=>due(h,k)&&!done(h,k)).length,b=S.todos.filter(x=>x.date===k&&!x.done).length;
    if((a||b)&&at(k,S.set.eve)>now)out.push({id:'eve_'+n,name:'Still to do today',text:[a?some(a,'habit'):'',b?some(b,'task'):''].filter(Boolean).join(' and ')+' left',at:at(k,S.set.eve)})}
  const T=S.timer,h=T&&S.habits.find(x=>x.id===T.id);
  if(h){const g=Math.round(T.start+(h.target-raw(h,T.key))*6e4);if(g>now)out.push({id:'timer',name:h.name,text:'Goal reached: '+fmt(h.target),at:g})}
  return out}
let tt;function toast(m){$('#toast').textContent=m;clearTimeout(tt);tt=setTimeout(()=>$('#toast').textContent='',3500)}

const raw=(h,k)=>(S.log[h.id]||{})[k]||0,gone=()=>S.timer?Math.min(720,Math.max(0,(Date.now()-S.timer.start)/6e4)):0;
const val=(h,k)=>raw(h,k)+(S.timer&&S.timer.id===h.id&&S.timer.key===k?gone():0),done=(h,k)=>val(h,k)>=h.target,due=(h,k)=>h.days.includes(date(k).getDay());
const start=h=>Object.keys(S.log[h.id]||{}).reduce((a,b)=>b<a?b:a,h.created);
function setVal(h,k,n){const l=S.log[h.id]||(S.log[h.id]={});if(n>0)l[k]=n;else delete l[k];save()}
const fmt=m=>{m=Math.floor(m+1e-6);return m<60?m+'m':Math.floor(m/60)+'h'+(m%60?' '+m%60+'m':'')};
const clock=m=>{const s=Math.floor(m*60+1e-6),p=n=>String(n).padStart(2,'0');return(s>=3600?Math.floor(s/3600)+':':'')+p(Math.floor(s/60)%60)+':'+p(s%60)};
const t12=t=>{const[h,m]=t.split(':');return(+h%12||12)+':'+m+(+h<12?' AM':' PM')};
const show=(h,v)=>h.kind!=='time'?Math.round(v):v<1?'<1m':v<60?Math.floor(v+1e-6)+'m':Math.floor(v/60)+':'+String(Math.floor(v+1e-6)%60).padStart(2,'0');
const goal=h=>h.kind==='time'?fmt(h.target):h.kind==='count'?h.target+' '+h.unit:'';
function stopT(){const T=S.timer;if(!T)return;const h=S.habits.find(x=>x.id===T.id),g=gone();S.timer=null;if(h)setVal(h,T.key,raw(h,T.key)+g);else save()}
function startT(h){stopT();hit=null;S.timer={id:h.id,key:today(),start:Date.now()};save();ask()}
const ask=()=>{if(app&&app.askNotify)app.askNotify()};
let hit=null,mn=-1;
function beat(){const T=S.timer,h=T&&S.habits.find(x=>x.id===T.id),bar=$('#run');bar.hidden=!h;document.body.classList.toggle('running',!!h);if(!h){hit=null;return}
  const v=val(h,T.key);$('#rn').textContent=h.name;$('#rt').textContent=clock(v);
  const c=$('#clk');if(c&&c.dataset.k===h.id+'|'+T.key){c.textContent=clock(v);$('#pb').style.width=Math.min(100,v/h.target*100)+'%'}
  const now=v>=h.target,was=hit,m=Math.floor(v),wm=mn;hit=now;mn=m;if(was===false&&now){toast(h.name+': goal reached');if(navigator.vibrate)navigator.vibrate(300);if(tab!=='todo')render();else head()}else if(m!==wm&&tab==='habits')render()}
setInterval(beat,1000);
function streak(h){let run=0,best=0;const t=today();for(let k=start(h);k<=t;k=add(k,1)){if(!due(h,k))continue;if(done(h,k))best=Math.max(best,++run);else if(k!==t)run=0}return{run,best}}
const monthDays=()=>{const[y,m]=ym.split('-').map(Number);return Array.from({length:new Date(y,m,0).getDate()},(_,i)=>ym+'-'+String(i+1).padStart(2,'0'))};
const shift=n=>{const[y,m]=ym.split('-').map(Number);ym=key(new Date(y,m-1+n,1)).slice(0,7);centre=true};
const monthBar=()=>`<div class="month"><button class="nav" data-m="-1" aria-label="Previous month">${L}</button><h2>${M[+ym.slice(5)-1]} ${ym.slice(0,4)}</h2><button class="nav" data-m="1" aria-label="Next month" ${ym>=today().slice(0,7)?'disabled':''}>${R}</button></div>`;

function head(){const t=today();
  const list=tab==='todo'?S.todos.filter(x=>x.date===tday).map(x=>x.done):S.habits.filter(h=>due(h,t)).map(h=>done(h,t));
  const n=list.filter(Boolean).length;
  $('#sum').textContent=!list.length?(tab==='todo'?'No tasks yet':S.habits.length?'Rest day':'Start your first habit'):n===list.length?'All '+n+' done':n+' of '+list.length+' done';
  $('#seg').innerHTML=list.sort((a,b)=>b-a).slice(0,40).map(d=>`<i class="${d?'on':''}"></i>`).join('')}
function render(){
  head();beat();document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===tab));
  const f=document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.c,sc=$('#scroll'),x=sc?sc.scrollLeft:0;
  view.innerHTML={habits:vHabits,todo:vTodo,stats:vStats}[tab]();
  const s=$('#scroll');if(s){const n=s.querySelector('th.now');if(centre)s.scrollLeft=n?n.offsetLeft+n.offsetWidth+58-s.clientWidth:0;else s.scrollLeft=x;centre=false}
  if(f){const e=view.querySelector(`[data-c="${f}"]`);if(e)e.focus({preventScroll:true})}}

function vHabits(){
  if(!S.habits.length)return`<div class="empty"><h2>What do you want to do every day?</h2><p>Pick one to start, or add your own.</p><div class="chips">${['Walk 30 minutes','Drink water','Read','Study','Sleep by 11'].map(n=>`<button data-quick="${n}">${n}</button>`).join('')}</div><button class="lz-btn main wide" data-new>Add habit</button></div>`;
  const ds=monthDays(),t=today();
  return monthBar()+`<div id="scroll"><table><thead><tr><th></th>${ds.map(k=>`<th scope="col" class="${k===t?'now':''}">${D[date(k).getDay()]}<b>${+k.slice(8)}</b></th>`).join('')}</tr></thead><tbody>${S.habits.map(h=>`<tr><th scope="row"><button class="name" data-edit="${h.id}" aria-label="Edit ${esc(h.name)}"><span>${esc(h.name)}</span>${h.kind!=='check'?`<small>${esc(goal(h))}</small>`:''}</button></th>${ds.map(k=>{const v=val(h,k),dn=done(h,k),q=due(h,k);
    const cls=dn?'on':v?'part':!q?'rest':k===t?'now':'';
    return`<td><button class="c ${cls}" data-c="${h.id}|${k}" ${k>t||(!q&&!v)?'disabled':''} aria-label="${esc(h.name)}, ${+k.slice(8)} ${M[+k.slice(5,7)-1]}, ${dn?'done':v?show(h,v)+' of '+esc(goal(h)):'not done'}">${h.kind!=='check'&&v?show(h,v).toString().replace('<','&lt;'):dn?TICK:''}</button></td>`}).join('')}</tr>`).join('')}</tbody></table></div><button class="lz-btn main wide" data-new>Add habit</button>`}

function vTodo(){
  const t=today(),list=S.todos.filter(x=>x.date===tday).sort((a,b)=>a.done-b.done),late=S.todos.filter(x=>x.date<t&&!x.done).length,d=date(tday);
  const lab=tday===t?'Today':tday===add(t,1)?'Tomorrow':tday===add(t,-1)?'Yesterday':DN[d.getDay()].slice(0,3)+', '+d.getDate()+' '+M[d.getMonth()].slice(0,3);
  return`<div class="month"><button class="nav" data-d="-1" aria-label="Previous day">${L}</button><h2>${lab}</h2><button class="nav" data-d="1" aria-label="Next day">${R}</button></div>
  <form class="row" id="tf"><input class="lz-input" id="ti" maxlength="200" placeholder="Add a task" aria-label="New task" autocomplete="off"><button class="lz-btn main">Add</button></form>
  ${list.map(x=>`<div class="todo"><label><input type="checkbox" data-t="${x.id}" ${x.done?'checked':''}><span>${esc(x.text)}${x.time?`<small>${t12(x.time)}</small>`:''}</span></label><button class="x" data-x="${x.id}" aria-label="Edit task ${esc(x.text)}"><svg viewBox="0 0 24 24"><path d="M4 20l1-5L16 4l4 4L9 19z"/></svg></button></div>`).join('')}
  ${late&&tday===t?`<div class="late"><span>${late} unfinished from earlier days</span><button class="lz-btn" data-late>Move to today</button></div>`:''}`}

const sum=(h,ks)=>ks.reduce((a,k)=>a+val(h,k),0);
function vStats(){
  if(!S.habits.length)return`<div class="empty"><h2>No stats yet</h2><p>Add a habit and tick it for a day. Your progress shows here.</p></div>`;
  const t=today(),ds=monthDays(),st=Object.fromEntries(S.habits.map(h=>[h.id,start(h)]));let all=0,ok=0,full=0;const per={};
  const cells=ds.map(k=>{const a=k>t?[]:S.habits.filter(h=>k>=st[h.id]&&due(h,k)),n=a.filter(h=>done(h,k)).length;
    a.forEach(h=>{const p=per[h.id]||(per[h.id]=[0,0]);p[1]++;if(done(h,k))p[0]++});
    all+=a.length;ok+=n;if(a.length&&n===a.length)full++;
    return`<div class="${k>t?'fu':a.length&&n===a.length?'a':n?'p':''}" aria-label="${+k.slice(8)}: ${n} of ${a.length} done">${+k.slice(8)}</div>`});
  return monthBar()+`<div class="big"><div><b>${all?Math.round(ok/all*100):0}%</b><span>completed</span></div><div><b>${full}</b><span>${full===1?'day':'days'} with everything done</span></div></div>
  <div class="cal">${D.map(x=>`<span>${x}</span>`).join('')}${'<i></i>'.repeat(date(ds[0]).getDay())}${cells.join('')}</div>
  ${S.habits.map(h=>{const p=per[h.id]||[0,0],s=streak(h);return`<div class="st"><div><b>${esc(h.name)}</b><span>${p[0]}/${p[1]}</span></div><div class="bar"><i style="width:${p[1]?p[0]/p[1]*100:0}%"></i></div><small>Streak ${s.run}, best ${s.best}</small>${h.kind==='time'?`<small class="hrs">Last 7 days <b>${fmt(sum(h,Array.from({length:7},(_,i)=>add(t,-i))))}</b>, this month <b>${fmt(sum(h,ds))}</b></small>`:''}</div>`}).join('')}`}

function openD(html){dlg.innerHTML=html;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function edit(h){
  const n=h||{name:'',days:[0,1,2,3,4,5,6],target:1,unit:'',time:'',kind:'check'};let kind=n.kind;
  openD(`<h2>${h?'Edit habit':'New habit'}</h2><form id="hf"><div class="f"><label for="hn">Name</label><input class="lz-input" id="hn" maxlength="60" value="${esc(n.name)}" autocomplete="off"></div>
  <div class="f"><p>Days</p><div class="days">${D.map((d,i)=>`<button type="button" data-day="${i}" aria-label="${DN[i]}" aria-pressed="${n.days.includes(i)}">${d}</button>`).join('')}</div></div>
  <div class="f"><p>Track by</p><div class="days kinds">${[['check','Tick'],['count','Count'],['time','Timer']].map(([k,l])=>`<button type="button" data-kind="${k}" aria-pressed="${k===kind}">${l}</button>`).join('')}</div></div>
  <div class="f row" id="gr"><div style="flex:1"><label for="hg" id="gl"></label><input class="lz-input" id="hg" type="number" inputmode="numeric" min="1" max="9999" value="${n.kind==='check'?'':n.target}"></div><div style="flex:1" id="ub"><label for="hu">Unit (optional)</label><input class="lz-input" id="hu" maxlength="16" placeholder="glasses, pages" value="${esc(n.unit)}"></div></div>
  <div class="f"><label for="ht">Reminder (optional)</label><input class="lz-input" id="ht" type="time" value="${n.time}">${app?'':'<p style="margin-top:6px">Reminders ring only in the Android app.</p>'}</div>
  <p class="err" id="he" role="alert"></p><div class="act">${h?'<button type="button" class="lz-btn danger" id="hd">Delete</button>':''}${h&&S.habits.indexOf(h)?'<button type="button" class="lz-btn" id="hu1">Move up</button>':''}<button type="button" class="lz-btn" data-close>Cancel</button><button class="lz-btn main">Save</button></div></form>`);
  const kset=k=>{kind=k;dlg.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===k));$('#gr').hidden=k==='check';$('#ub').hidden=k!=='count';$('#gl').textContent=k==='time'?'Minutes a day':'Times a day';if(!$('#hg').value)$('#hg').value=k==='time'?60:k==='count'?8:''};kset(kind);
  dlg.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{if(b.dataset.kind!==kind){$('#hg').value='';kset(b.dataset.kind)}});
  if($('#hu1'))$('#hu1').onclick=()=>{const i=S.habits.indexOf(h);if(i>0){S.habits.splice(i-1,0,S.habits.splice(i,1)[0]);save();render()}};
  $('#hf').onsubmit=e=>{e.preventDefault();const name=$('#hn').value.trim(),days=[...dlg.querySelectorAll('[data-day][aria-pressed=true]')].map(b=>+b.dataset.day),target=kind==='check'?1:Math.round(+$('#hg').value);
    if(!name){$('#he').textContent='Enter a name for the habit.';return $('#hn').focus()}
    if(!days.length)return $('#he').textContent='Choose at least one day.';
    if(!(target>=1&&target<=9999))return $('#he').textContent=(kind==='time'?'Minutes':'Times')+' a day must be 1 or more.';
    if(h&&h.kind!==kind){if(S.timer&&S.timer.id===h.id)stopT();if(Object.keys(S.log[h.id]||{}).length){const l=S.log[h.id];for(const k in l)l[k]=l[k]>=h.target?target:0;for(const k in l)if(!l[k])delete l[k]}}
    const o={name,days,kind,target,unit:kind==='count'?$('#hu').value.trim():'',time:$('#ht').value};
    if(h)Object.assign(h,o);else S.habits.push({id:uid(),created:today(),...o});
    save();ask();dlg.close();if(!h)centre=true;render()};
  if(h)$('#hd').onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete';return}
    S.habits=S.habits.filter(x=>x!==h);delete S.log[h.id];if(S.timer&&S.timer.id===h.id)S.timer=null;save();dlg.close();render()}}
function counter(h,k){let v=val(h,k);
  openD(`<h2>${esc(h.name)}</h2><div class="step"><button data-s="-1" aria-label="Less">−</button><b id="cv" aria-live="polite">${v}</b><button data-s="1" aria-label="More">+</button></div><p style="text-align:center;margin-bottom:16px;color:var(--muted)">Goal: ${h.target} ${esc(h.unit)}</p><div class="act"><button class="lz-btn" id="cg">Fill goal</button><button class="lz-btn main" data-close>Done</button></div>`);
  const put=n=>{v=Math.min(99999,Math.max(0,n));$('#cv').textContent=v;setVal(h,k,v);render()};
  dlg.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>put(v+ +b.dataset.s));$('#cg').onclick=()=>put(h.target)}
function timer(h,k){const now=k===today(),id=h.id+'|'+k,on=()=>S.timer&&S.timer.id===h.id&&S.timer.key===k;
  openD(`<h2>${esc(h.name)}</h2><p id="clk" class="clk" data-k="${id}"></p><div class="bar"><i id="pb"></i></div><p class="mid">Goal: ${fmt(h.target)}</p>${now||on()?'<button class="lz-btn main wide" id="go"></button>':''}<div class="act" style="margin-top:10px"><button class="lz-btn" data-a="-5">−5 min</button><button class="lz-btn" data-a="5">+5 min</button><button class="lz-btn" data-close style="flex:1">Close</button></div>${now?'<p class="mid" style="margin:14px 0 0">The timer keeps running when you close the app.</p>':''}`);
  const up=()=>{const v=val(h,k);$('#clk').textContent=clock(v);$('#pb').style.width=Math.min(100,v/h.target*100)+'%';if($('#go'))$('#go').textContent=on()?'Stop':v?'Continue':'Start';render()};up();
  if($('#go'))$('#go').onclick=()=>{on()?stopT():startT(h);if(!now&&!on())dlg.close();else up()};
  dlg.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const g=+b.dataset.a;if(on()){const run=gone();S.timer.start=Date.now();setVal(h,k,Math.max(0,raw(h,k)+run+g))}else setVal(h,k,Math.max(0,raw(h,k)+g));up()})}
function task(x){
  openD(`<h2>Edit task</h2><form id="xf"><div class="f"><label for="xt">Task</label><input class="lz-input" id="xt" maxlength="200" value="${esc(x.text)}" autocomplete="off"></div><div class="f row"><div style="flex:1"><label for="xd">Day</label><input class="lz-input" id="xd" type="date" value="${x.date}"></div><div style="flex:1"><label for="xc">Remind at</label><input class="lz-input" id="xc" type="time" value="${x.time}"></div></div>${NOTE}<p class="err" id="xe" role="alert"></p><div class="act"><button type="button" class="lz-btn danger" id="xx">Delete</button><button type="button" class="lz-btn" data-close>Cancel</button><button class="lz-btn main">Save</button></div></form>`);
  $('#xx').onclick=()=>{S.todos=S.todos.filter(t=>t!==x);save();dlg.close();render()};
  $('#xf').onsubmit=e=>{e.preventDefault();const text=$('#xt').value.trim();if(!text)return $('#xe').textContent='Enter the task.';if(!$('#xd').value)return $('#xe').textContent='Choose a day.';
    Object.assign(x,{text,date:$('#xd').value,time:$('#xc').value});save();ask();dlg.close();render()}}
const NOTE=app?'':'<p class="mid" style="text-align:left">Notifications come only in the Android app.</p>';
function backup(){openD(`<h2>Settings</h2><div class="stack"><label class="ev"><input type="checkbox" class="tk" id="eo" ${S.set.eve?'checked':''}><span>Remind me in the evening if something is not done</span></label><input class="lz-input" id="et" type="time" aria-label="Evening reminder time" value="${S.set.eve||'20:00'}">${NOTE}<h2 style="margin:14px 0 0">Backup</h2><p>Your data stays only on this phone. Save a backup file before you change phones.</p><button class="lz-btn main" id="bs">Save backup</button><button class="lz-btn" id="br">Restore from file</button><p>Restoring replaces everything now in the app.</p><button class="lz-btn" data-close>Close</button></div>`);
  $('#eo').onchange=$('#et').onchange=()=>{S.set.eve=$('#eo').checked?$('#et').value||'20:00':'';save();if(S.set.eve)ask()};
  $('#br').onclick=()=>$('#file').click();
  $('#bs').onclick=()=>{const n='habit-planner-'+today()+'.json',t=JSON.stringify({...S,timer:null});if(app&&app.saveFile)return app.saveFile(n,t);
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'application/json'}));a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)}}
$('#file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{S=clean(JSON.parse(await f.text()));save();dlg.close();centre=true;render();toast('Backup restored')}catch(_){toast('That file is not a Habit Planner backup.')}};

view.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.c){const[id,k]=d.c.split('|'),h=S.habits.find(x=>x.id===id);if(h.kind==='time')timer(h,k);else if(h.kind==='count')counter(h,k);else{setVal(h,k,done(h,k)?0:1);render()}}
  else if(d.edit)edit(S.habits.find(x=>x.id===d.edit));
  else if('new'in d)edit();
  else if(d.quick){S.habits.push({id:uid(),name:d.quick,days:[0,1,2,3,4,5,6],target:1,unit:'',time:'',kind:'check',created:today()});save();ask();centre=true;render()}
  else if(d.m){shift(+d.m);render()}
  else if(d.d){tday=add(tday,+d.d);render()}
  else if(d.x)task(S.todos.find(x=>x.id===d.x));
  else if('late'in d){S.todos.forEach(x=>{if(x.date<today()&&!x.done)x.date=today()});save();render()}};
view.onchange=e=>{const id=e.target.dataset.t;if(id){S.todos.find(x=>x.id===id).done=e.target.checked;save();render()}};
view.onsubmit=e=>{e.preventDefault();const t=$('#ti').value.trim();if(!t)return $('#ti').focus();S.todos.push({id:uid(),text:t,date:tday,done:false,time:''});save();ask();render();$('#ti').focus()};
dlg.onclick=e=>{const b=e.target.closest('button');if(e.target===dlg||(b&&'close'in b.dataset))dlg.close();else if(b&&b.dataset.day)b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true')};
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(b){tab=b.dataset.tab;centre=true;render();scrollTo(0,0)}};
$('#menu').onclick=backup;
$('#rs').onclick=()=>{stopT();if(dlg.open)dlg.close();render()};
$('#rn').onclick=()=>{const T=S.timer,h=T&&S.habits.find(x=>x.id===T.id);if(h)timer(h,T.key)};
window.lzBack=()=>{if(dlg.open){dlg.close();return true}if(tab!=='habits'){tab='habits';centre=true;render();return true}return false};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)beat();if(!document.hidden&&seen!==today()){seen=tday=today();ym=seen.slice(0,7);centre=true;save();render()}});
render();save();
if(!app&&'serviceWorker'in navigator&&document.querySelector('link[rel=manifest]'))navigator.serviceWorker.register('sw.js').catch(()=>{});
