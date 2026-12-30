const $=s=>document.querySelector(s),KEY='lz-habit-planner',D=['S','M','T','W','T','F','S'],DN=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const M=['January','February','March','April','May','June','July','August','September','October','November','December'];
const VERSION='2.5',SITE='https://looper-zone.github.io/',app=window.Android,view=$('#view'),dlg=$('#dlg');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const key=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const date=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const add=(k,n)=>{const d=date(k);d.setDate(d.getDate()+n);return key(d)};
const today=()=>key(new Date()),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const ic=d=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`,TICK=ic('M5 13l5 5L20 7'),L=ic('M15 5l-7 7 7 7'),R=ic('M9 5l7 7-7 7'),PLUS=ic('M12 5v14M5 12h14'),MINUS=ic('M5 12h14'),PLAY='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>',STOP='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1" fill="currentColor"/></svg>',STAR=ic('M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z'),MOON=ic('M19.500 14A8 8 0 1 1 10 4.500 6.500 6.500 0 0 0 19.500 14z'),LOCK=ic('M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3'),LOGO=`<svg viewBox="80 95 840 1065" fill="currentColor" aria-hidden="true"><path d="${LZ}"/></svg>`;
const EMPTY=()=>({v:2,habits:[],log:{},rest:{},todos:[],timer:null,set:{eve:'20:00',theme:'bw',look:'light',mark:1,cat:'Loopy',show:true,wear:'',best:0}});
const NOTE=app?'':'<p class="note" style="margin:6px 2px 10px">Notifications come only in the Android app.</p>';
let S=EMPTY(),tab='habits',ym=today().slice(0,7),tday=today(),seen=today();

function clean(o){
  if(!o||!Array.isArray(o.habits)||!Array.isArray(o.todos))throw 0;
  const isK=k=>/^\d{4}-\d\d-\d\d$/.test(k),out=EMPTY(),isT=t=>/^\d\d:\d\d$/.test(t);
  if(o.set&&(o.set.eve===''||isT(o.set.eve)))out.set.eve=o.set.eve;
  const q=o.set||{};if(THEMES[q.theme])out.set.theme=q.theme;if(q.look==='light'||q.look==='dark'||(q.look==='auto'&&q.mark))out.set.look=q.look;/* before 'mark', auto was the default and not a choice; the default is light now */if(typeof q.cat==='string')out.set.cat=q.cat.slice(0,14);if(q.show===false)out.set.show=false;if(isK(q.upd)||q.upd==='off')out.set.upd=q.upd;if(+q.best>0)out.set.best=Math.min(9999,Math.floor(+q.best));if(['cap','glasses','phones','crown'].includes(q.wear))out.set.wear=q.wear;
  for(const h of o.habits){if(!h||!h.id||!h.name)continue;const id=String(h.id).replace(/[^\w-]/g,'');
    const days=Array.isArray(h.days)?h.days.filter(d=>d>=0&&d<7&&Number.isInteger(d)):[];
    out.habits.push({id,name:String(h.name).slice(0,60),icon:ICONS[h.icon]?h.icon:OLD[h.emoji]||guess(String(h.name)),part:['am','pm','nt'].includes(h.part)?h.part:'',kind:['check','count','time'].includes(h.kind)?h.kind:+h.target>1?'count':'check',days:days.length?days:[0,1,2,3,4,5,6],target:Math.min(9999,Math.max(1,Math.round(+h.target)||1)),unit:String(h.unit||'').slice(0,16),time:/^\d\d:\d\d$/.test(h.time)?h.time:'',created:isK(h.created)?h.created:today()});
    const l=out.log[id]={},src=(o.log||{})[h.id]||{};for(const k in src)if(isK(k)&&+src[k]>0)l[k]=+src[k];const rs=(o.rest||{})[h.id]||{};for(const k in rs)if(isK(k))(out.rest[id]||(out.rest[id]={}))[k]=1}
  for(const t of o.todos)if(t&&t.text&&isK(t.date))out.todos.push({id:uid(),text:String(t.text).slice(0,200),date:t.date,done:!!t.done,time:isT(t.time)?t.time:'',star:t.star?1:0,doneAt:t.done?(isK(t.doneAt)?t.doneAt:t.date):'',items:(Array.isArray(t.items)?t.items:[]).filter(i=>i&&i.t).slice(0,50).map(i=>({t:String(i.t).slice(0,100),d:i.d?1:0}))});
  const T=o.timer;if(T&&isK(T.key)&&T.start>0&&T.start<=Date.now()&&out.habits.some(h=>h.id===T.id&&h.kind==='time'))out.timer={id:T.id,key:T.key,start:+T.start};
  return out}
function save(){
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Could not save. Phone storage may be full.')}
  if(app&&app.setReminders)app.setReminders(JSON.stringify(alarms()))}
const at=(k,t)=>{const d=date(k),[h,m]=t.split(':');d.setHours(+h,+m,0,0);return d.getTime()};
const some=(n,w)=>n+' '+w+(n===1?'':'s');
function alarms(){const t=today(),now=Date.now(),out=S.habits.filter(h=>h.time).map(h=>({id:h.id,name:h.name,text:'Time for your habit',time:h.time,days:h.days,done:done(h,t)||rest(h,t)?t:''}));
  S.todos.filter(x=>!x.done&&x.time&&at(x.date,x.time)>now).slice(0,100).forEach(x=>out.push({id:'t_'+x.id,name:x.text,text:'This task is not done yet',at:at(x.date,x.time)}));
  if(S.set.eve)for(let n=0;n<31;n++){const k=add(t,n),a=S.habits.filter(h=>act(h,k)&&!done(h,k)).length,b=S.todos.filter(x=>x.date===k&&!x.done).length;
    if((a||b)&&at(k,S.set.eve)>now)out.push({id:'eve_'+n,name:S.set.show?catName()+' says hi!':'Still to do today',text:[a?some(a,'habit'):'',b?some(b,'task'):''].filter(Boolean).join(' and ')+' left today',at:at(k,S.set.eve)})}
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
const goal=h=>h.kind==='time'?fmt(h.target):h.kind==='count'?h.target+' '+h.unit:'';
function stopT(){const T=S.timer;if(!T)return;const h=S.habits.find(x=>x.id===T.id),g=gone();S.timer=null;if(h)setVal(h,T.key,raw(h,T.key)+g);else save()}
function startT(h){stopT();hit=null;S.timer={id:h.id,key:today(),start:Date.now()};save();ask()}
const ask=()=>{if(app&&app.askNotify)app.askNotify()};
let hit=null,mn=-1;
function beat(){const T=S.timer,h=T&&S.habits.find(x=>x.id===T.id),bar=$('#run');const off=!h||(tab==='habits'&&tday===T.key);bar.hidden=off;document.body.classList.toggle('running',!off);if(!h){hit=null;return}
  const v=val(h,T.key);$('#rn').textContent=h.name;$('#rt').textContent=clock(v);
  const c=$('#clk');if(c&&c.dataset.k===h.id+'|'+T.key){c.textContent=clock(v);$('#pb').style.width=Math.min(100,v/h.target*100)+'%'}
  const lv=$('#live');if(lv)lv.textContent=clock(v)+' of '+fmt(h.target);
  const now=v>=h.target,was=hit,m=Math.floor(v),wm=mn;hit=now;mn=m;if(was===false&&now){toast(h.name+': goal reached');if(navigator.vibrate)navigator.vibrate(300);checkBest();if(tab!=='settings')render()}else if(m!==wm&&tab==='habits')render()}
setInterval(beat,1000);
function streak(h){let run=0,best=0;const t=today();for(let k=start(h);k<=t;k=add(k,1)){if(!due(h,k)||rest(h,k))continue;if(done(h,k))best=Math.max(best,++run);else if(k!==t)run=0}return{run,best}}
const monthDays=()=>{const[y,m]=ym.split('-').map(Number);return Array.from({length:new Date(y,m,0).getDate()},(_,i)=>ym+'-'+String(i+1).padStart(2,'0'))};
const shift=n=>{const[y,m]=ym.split('-').map(Number);ym=key(new Date(y,m-1+n,1)).slice(0,7)};
const monthBar=()=>`<div class="month"><button class="lz-icon" data-m="-1" aria-label="Previous month">${L}</button><h2>${M[+ym.slice(5)-1]} ${ym.slice(0,4)}</h2><button class="lz-icon" data-m="1" aria-label="Next month" ${ym>=today().slice(0,7)?'disabled':''}>${R}</button></div>`;

/* ---------- look ---------- */
const mq=matchMedia('(prefers-color-scheme: light)');
function paint(){const light=S.set.look==='light'||(S.set.look==='auto'&&mq.matches),v=themeVars(S.set.theme,light),r=document.documentElement;
  for(const k in v)r.style.setProperty('--'+k,v[k]);r.style.colorScheme=light?'light':'dark';$('meta[name=theme-color]').content=v.bg;
  if(app&&app.setBars)app.setBars(v.bg,v.card,light)}
mq.addEventListener('change',()=>paint());
const hood=()=>THEMES[S.set.theme].slice(7,10),catName=()=>S.set.cat||'Your cat';
let say='',squish=false,sayT;
const PAPER=['#ffd04a','#ff8f8f','#8fd3ff','#7fe0b8'];
function stage(mood,big,text){const cat=S.set.show,h=`<div class="lz-stage ${squish?'squish':''} ${cat?'':'nocat'}">${mood===2&&cat?Array.from({length:14},(_,i)=>`<i class="lz-paper" style="left:${i*7.2+1}%;background:${PAPER[i%4]};animation-delay:${(i*.37%1.6).toFixed(2)}s"></i>`).join(''):''}<p><b>${esc(big)}</b><span id="say">${esc(say||text)}</span></p>${cat?`<button data-cat aria-label="Pat ${esc(catName())}">${catSVG(mood,hood(),S.set.wear)}</button>`:''}</div>`;squish=false;return h}
function speak(t){say=t;clearTimeout(sayT);sayT=setTimeout(()=>{say='';if(tab!=='settings')render()},2600)}
const pick=a=>a[Math.floor(Math.random()*a.length)];

/* ---------- habits: rest days, parts, rewards ---------- */
const rest=(h,k)=>!!(S.rest[h.id]||{})[k],act=(h,k)=>due(h,k)&&!rest(h,k);
const weekOf=k=>{const s=add(k,-date(k).getDay());return Array.from({length:7},(_,i)=>add(s,i))};
const restLeft=(h,k)=>!weekOf(k).some(d=>rest(h,d));
function setRest(h,k,on){const r=S.rest[h.id]||(S.rest[h.id]={});if(on)r[k]=1;else delete r[k];save()}
const ring=(n,p)=>`<span class="lz-ring" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="23"/>${p>0?`<circle class="p" cx="26" cy="26" r="23" stroke-dasharray="${(Math.min(1,p)*144.5).toFixed(1)} 200"/>`:''}</svg>${icon(n)}</span>`,tile=n=>`<span class="em" aria-hidden="true">${icon(n)}</span>`;
const PARTS=[['','Any time'],['am','Morning'],['pm','Afternoon'],['nt','Night']];
const WEARS=[['cap','cap','Cap',3],['glasses','eyeglass-2','Glasses',7],['phones','headphones','Headphones',14],['crown','crown','Crown',30]];
function checkBest(){const b=S.habits.reduce((a,h)=>Math.max(a,streak(h).best),0);if(b<=S.set.best)return;
  const got=WEARS.filter(w=>w[3]>S.set.best&&w[3]<=b).pop();S.set.best=b;save();if(got)toast(`New: ${got[2]} for ${catName()}! See Progress.`)}
/* version 2.0 used emoji; this turns them into icons */
const OLD={"💧":"droplet","📚":"school","📖":"book","🏃":"run","🧘":"yoga","🙏":"pray","💪":"barbell","🚶":"walk","🛌":"bed","⏰":"alarm","💊":"pill","🥗":"salad","🍎":"apple","🦷":"dental","🚿":"bath","🧹":"bucket-droplet","🧺":"hanger","🍳":"chef-hat","📝":"pencil","💻":"device-laptop","🎨":"palette","🎵":"music","🎸":"guitar-pick","🗣️":"microphone","🧠":"brain","💰":"coin-rupee","🌱":"plant-2","🐶":"paw","☀️":"sun","🌙":"moon","❤️":"heart","📵":"device-mobile-off","🚭":"smoking-no","☕":"coffee","🚴":"bike","🏊":"swimming","⚽":"ball-football","✍️":"notebook","📞":"phone","⭐":"star"};
const GUESS=[[/water|drink|thanni/i,'droplet'],[/stud|exam|learn|class|padi/i,'school'],[/read|book/i,'book'],[/walk|step/i,'walk'],[/run|jog/i,'run'],[/gym|workout|exercise|push/i,'barbell'],[/yoga|medita/i,'yoga'],[/pray|temple|poojai|puja|quran|bible|namaz/i,'pray'],[/sleep|bed/i,'bed'],[/wake/i,'alarm'],[/medicine|tablet|vitamin|pill/i,'pill'],[/fruit/i,'apple'],[/eat|food|diet|salad/i,'salad'],[/brush|teeth/i,'dental'],[/bath|shower/i,'bath'],[/clean|sweep/i,'bucket-droplet'],[/cook/i,'chef-hat'],[/writ|journal|diary/i,'notebook'],[/code|coding|program/i,'device-laptop'],[/music|sing/i,'music'],[/draw|paint/i,'palette'],[/save|money/i,'coin-rupee'],[/plant|garden/i,'plant-2'],[/phone|screen|instagram/i,'device-mobile-off'],[/cycl/i,'bike'],[/swim/i,'swimming'],[/call/i,'phone']];
const guess=n=>(GUESS.find(g=>g[0].test(n))||[0,'star'])[1];

/* ---------- frame ---------- */
const dayName=k=>{const t=today(),d=date(k);return k===t?'Today':k===add(t,1)?'Tomorrow':k===add(t,-1)?'Yesterday':DN[d.getDay()].slice(0,3)+', '+d.getDate()+' '+M[d.getMonth()].slice(0,3)};
function head(){
  $('#ttl').textContent=tab==='habits'?(tday===today()?'Habits':dayName(tday)):{tasks:'Tasks',progress:'Progress',settings:'Settings'}[tab];
  $('#sum').textContent=tab==='habits'?'Things you do every day':tab==='tasks'?'Things you do once':'';
  $('#sum').hidden=!$('#sum').textContent;$('#back').hidden=tab!=='settings';$('#menu').hidden=$('#tabs').hidden=tab==='settings';document.body.classList.toggle('nonav',tab==='settings')}
function render(){
  head();beat();document.querySelectorAll('#tabs [data-tab]').forEach(b=>b.dataset.tab===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  const ae=document.activeElement,atts=ae&&view.contains(ae)?[...ae.attributes].filter(a=>a.name.startsWith('data-')):[],ti=$('#ti'),tv=ti?ti.value:'',tf=ti&&ti===ae;
  view.innerHTML={habits:vHabits,tasks:vTasks,progress:vProgress,settings:vSettings}[tab]();
  if($('#ti')){$('#ti').value=tv;if(tf)$('#ti').focus({preventScroll:true})}
  if(tab==='settings')bindSettings();
  if(atts.length){const e=view.querySelector(atts.map(a=>`[${a.name}="${CSS.escape(a.value)}"]`).join(''));if(e)e.focus({preventScroll:true})}}
function go(t){say='';prev=tab==='settings'?prev:tab;tab=t;if(t==='habits')tday=today();render();scrollTo(0,0)}
let prev='habits';

/* ---------- Habits tab ---------- */
const QUICK=[{name:'Drink water',icon:'droplet',part:'',kind:'count',target:8,unit:'glasses',d:'8 glasses a day'},{name:'Study',icon:'school',part:'nt',kind:'time',target:60,unit:'',d:'1 hour a day, with timer'},{name:'Walk 30 minutes',icon:'walk',part:'am',kind:'check',target:1,unit:'',d:'Tick once a day'},{name:'Read 10 pages',icon:'book',part:'nt',kind:'check',target:1,unit:'',d:'Tick once a day'}];
function card(h){const k=tday,t=today(),v=val(h,k),dn=done(h,k),rs=rest(h,k),run=S.timer&&S.timer.id===h.id&&S.timer.key===k,st=streak(h).run;
  const sub=rs?'Rest day, streak is safe':run?`<span id="live">${clock(v)} of ${fmt(h.target)}</span>`:h.kind==='time'?`${v>0&&v<1?'Under 1m':fmt(v)} of ${fmt(h.target)}`:h.kind==='count'?`${v} of ${esc(goal(h))}`:st>1?`${icon('flame','fl')}${st} day streak`:'';
  const [ico,lab]=rs?[MOON,'Rest day: ']:run?[STOP,'Stop timer for ']:dn?[TICK,'Done: ']:h.kind==='time'?[PLAY,'Start timer for ']:h.kind==='count'?[PLUS,'Add 1 to ']:['','Mark done: '];
  return`<div class="lz-card h">${ring(h.icon,rs?0:v/h.target)}<button class="open" data-open="${h.id}"><b>${esc(h.name)}</b>${sub?`<small>${sub}</small>`:''}</button><button class="lz-icon go ${dn||run?'on':ico?'':'ring'}" data-go="${h.id}" aria-label="${lab}${esc(h.name)}" ${h.kind==='check'?`aria-pressed="${dn}"`:''} ${k>t?'disabled':''}>${ico}</button></div>`}
function vHabits(){
  const t=today(),k=tday,hs=S.habits.filter(h=>due(h,k)),a=hs.filter(h=>act(h,k)),n=a.filter(h=>done(h,k)).length,left=a.length-n;
  const mood=!S.habits.length?1:!a.length?0:left===0?2:n||k!==t?1:0;
  const [big,text]=!S.habits.length?['Hi!',S.set.show?`I'm ${catName()}`:"Let's start"]:k>t?[some(a.length,'habit'),'Coming up']:!a.length?['Rest day',S.set.show?'Zzz...':'Enjoy it']:[`${n} of ${a.length}`,left===0?'All done! Party time!':!n&&k===t&&S.set.show?'Zzz... wake me with a habit':`${left} more to go!`];
  const week=weekOf(k).map((d,i)=>{const q=S.habits.filter(h=>act(h,d)),full=d<=t&&q.length&&q.every(h=>done(h,d));return`<button class="day ${d===k?'sel':''} ${d===t?'now':''} ${full?'full':''}" data-day="${d}" aria-label="${DN[i]} ${+d.slice(8)}${full?', all done':''}" ${d===k?'aria-current="date"':''}>${D[i]}<b>${+d.slice(8)}</b></button>`}).join('');
  const groups=[PARTS[1],PARTS[2],PARTS[3],PARTS[0]].map(([p,l])=>[l,hs.filter(h=>h.part===p)]).filter(g=>g[1].length);
  return stage(mood,big,text)+upCard()+`<div class="week"><button class="lz-icon" data-d="-7" aria-label="Previous week">${L}</button>${week}<button class="lz-icon" data-d="7" aria-label="Next week">${R}</button></div>
  ${k!==t?`<button class="lz-btn wide" data-day="${t}">Back to today</button>`:''}
  ${!S.habits.length?`<div class="empty"><h2>Pick your first habit</h2><p>Tap one to add it. You can change it later.</p><div class="chips">${QUICK.map((q,i)=>`<button class="lz-card" data-quick="${i}">${tile(q.icon)}<span>${q.name}<small>${q.d}</small></span>${PLUS}</button>`).join('')}</div></div>`
  :groups.map(([l,x])=>`<h2 class="sec sm">${l}</h2>${x.map(card).join('')}`).join('')||'<p class="note" style="margin-top:18px">No habits on this day.</p>'}`}

/* ---------- Tasks tab ---------- */
const byTask=(a,b)=>b.star-a.star||a.date.localeCompare(b.date)||(a.time||'99').localeCompare(b.time||'99');
function row(x,g){const when=[g==='late'?dayName(x.date):g==='later'?dayName(x.date):'',x.time?t12(x.time):'',x.items.length?`${x.items.filter(i=>i.d).length} of ${x.items.length} items`:''].filter(Boolean).join(', ');
  return`<div class="lz-card t ${x.done?'off':''} ${g==='late'?'late':''}"><div class="ln"><label><input type="checkbox" class="lz-check" data-t="${x.id}" ${x.done?'checked':''} aria-label="Done: ${esc(x.text)}"></label><button class="open" data-x="${x.id}" aria-label="Edit task ${esc(x.text)}"><b>${esc(x.text)}</b>${when&&!x.done?`<small>${when}</small>`:''}</button>${x.done?'':`<button class="lz-icon star ${x.star?'on':''}" data-star="${x.id}" aria-label="Important: ${esc(x.text)}" aria-pressed="${!!x.star}">${STAR}</button>`}</div>
  ${x.items.length&&!x.done?`<div class="items">${x.items.map((i,n)=>`<label><input type="checkbox" class="lz-check" data-item="${x.id}|${n}" ${i.d?'checked':''}><span>${esc(i.t)}</span></label>`).join('')}</div>`:''}</div>`}
let doneOpen=false;
function vTasks(){const t=today(),m=add(t,1),o=S.todos.filter(x=>!x.done).sort(byTask),dn=S.todos.filter(x=>x.done).reverse();
  const g={late:o.filter(x=>x.date<t),now:o.filter(x=>x.date===t),tom:o.filter(x=>x.date===m),later:o.filter(x=>x.date>m)},left=g.late.length+g.now.length,fin=dn.some(x=>x.doneAt===t);
  return stage(left?1:fin?2:1,...(left?[some(left,'task'),'for today']:fin?['All clear','Time to relax!']:['No tasks','Nothing to do today']))
  +`<form class="row" id="tf"><input class="lz-input" id="ti" maxlength="200" placeholder="Add a task for today" aria-label="New task for today" autocomplete="off" enterkeyhint="done"><button class="lz-icon go" aria-label="Add task">${PLUS}</button></form>`
  +[['late','Earlier'],['now','Today'],['tom','Tomorrow'],['later','Later']].map(([k,l])=>g[k].length?`<h2 class="sec sm">${l}</h2>${g[k].map(x=>row(x,k)).join('')}${k==='late'?'<button class="lz-btn wide" data-late>Move these to today</button>':''}`:'').join('')
  +(dn.length?`<button class="fold" data-fold aria-expanded="${doneOpen}">Done (${dn.length})${ic('M6 9l6 6 6-6')}</button>${doneOpen?dn.slice(0,100).map(x=>row(x,'')).join('')+'<button class="link" data-wipe>Delete all done tasks</button>':''}`:'')}

/* ---------- Progress tab ---------- */
const sum=(h,ks)=>ks.reduce((a,k)=>a+val(h,k),0);
function vProgress(){
  const t=today(),ds=monthDays(),st=Object.fromEntries(S.habits.map(h=>[h.id,start(h)])),per={};let all=0,ok=0,full=0;
  const cells=ds.map(k=>{const a=k>t?[]:S.habits.filter(h=>k>=st[h.id]&&act(h,k)),n=a.filter(h=>done(h,k)).length;
    a.forEach(h=>{const p=per[h.id]||(per[h.id]=[0,0]);p[1]++;if(done(h,k))p[0]++});all+=a.length;ok+=n;if(a.length&&n===a.length)full++;
    return`<button data-cal="${k}" class="${a.length&&n===a.length?'a':n?'p':''}" ${k>t?'disabled':''} aria-label="${+k.slice(8)} ${M[+k.slice(5,7)-1]}: ${n} of ${a.length} habits done">${+k.slice(8)}</button>`});
  const run=S.habits.reduce((a,h)=>Math.max(a,streak(h).run),0),tasks=S.todos.filter(x=>x.done&&x.doneAt.slice(0,7)===ym).length;
  return stage(1,...(run>1?[`${run} days`,'in a row!']:["Let's go",'Every day counts!']))+monthBar()
  +`<div class="cal">${D.map(x=>`<span>${x}</span>`).join('')}${'<i></i>'.repeat(date(ds[0]).getDay())}${cells.join('')}</div>
  <div class="big"><div class="lz-card"><b>${all?Math.round(ok/all*100):0}%</b><span>habits done</span></div><div class="lz-card"><b>${full}</b><span>perfect ${full===1?'day':'days'}</span></div><div class="lz-card"><b>${tasks}</b><span>${tasks===1?'task':'tasks'} done</span></div></div>
  ${S.habits.map(h=>{const p=per[h.id]||[0,0],s=streak(h);return`<div class="lz-card st">${ring(h.icon,p[1]?p[0]/p[1]:0)}<div><p><b>${esc(h.name)}</b><span>${p[0]}/${p[1]}</span></p><small>Streak ${s.run}, best ${s.best}</small>${h.kind==='time'?`<small>Last 7 days <b>${fmt(sum(h,Array.from({length:7},(_,i)=>add(t,-i))))}</b>, this month <b>${fmt(sum(h,ds))}</b></small>`:''}</div></div>`}).join('')}
  ${S.set.show?`<h2 class="sec">Dress up ${esc(catName())}</h2>${WEARS.map(([w,e,l,n])=>{const got=S.set.best>=n,on=S.set.wear===w;return`<div class="lz-card wear">${tile(e)}<div>${l}<small>${got?'Unlocked':`Keep a ${n} day streak`}</small></div>${got?`<button class="lz-btn ${on?'main':''}" data-wear="${w}" aria-pressed="${on}">${on?'Wearing':'Wear'}</button>`:`<span class="lock">${LOCK}</span>`}</div>`}).join('')}`:''}`}

/* ---------- Settings ---------- */
function vSettings(){return`<h2 class="sec">Theme</h2><div class="themes">${Object.entries(THEMES).map(([k,x])=>`<button class="lz-card" data-theme="${k}" aria-pressed="${k===S.set.theme}"><i style="background:${k==='bw'?'linear-gradient(90deg,#17181a 50%,#fff 50%)':x[7]};color:${x[9]}">${k===S.set.theme&&k!=='bw'?TICK:''}</i>${x[0]}</button>`).join('')}</div>
  <h2 class="sec">Look</h2><div class="lz-seg">${[['light','Light'],['dark','Dark'],['auto','Same as phone']].map(([k,l])=>`<button data-look="${k}" aria-pressed="${k===S.set.look}">${l}</button>`).join('')}</div>
  <h2 class="sec">Your cat</h2><label class="lz-card set"><span style="flex:none">Name</span><input class="lz-input" id="cn" maxlength="14" value="${esc(S.set.cat)}" autocomplete="off"></label>
  <label class="lz-card set"><span>Show the cat</span><input type="checkbox" class="lz-switch" id="cs" ${S.set.show?'checked':''}></label>
  <h2 class="sec">Reminders</h2><label class="lz-card set"><span>Evening check<small>Only if something is left that day</small></span><input type="checkbox" class="lz-switch" id="eo" ${S.set.eve?'checked':''}></label>
  <label class="lz-card set" ${S.set.eve?'':'hidden'} id="ew"><span style="flex:none">Time</span>${WHEN.time('et',S.set.eve||'20:00','Evening check')}</label>${NOTE}
  <h2 class="sec">Backup</h2><p class="note" style="margin:0 2px 10px">Your data stays only on this phone. Save a backup before you change phones. Restoring replaces everything now in the app.</p><div class="act"><button class="lz-btn main" id="bs">Save backup</button><button class="lz-btn" id="br">Restore</button></div>
  <h2 class="sec">About</h2><div class="lz-card set" style="cursor:default">${LOGO}<span>Made by Looper Zone<small>Free, no ads, no login. Version ${VERSION}</small></span></div><a class="lz-card set site" href="${SITE}" ${app?'':'target="_blank" rel="noopener"'}><span>Visit our website<small>${SITE.replace(/^https:\/\/|\/$/g,'')}</small></span>${ic('M7 17L17 7M9 7h8v8')}</a>${app?`<a class="lz-card set site" href="${upURL()}"><span>Check for a new version<small>Opens our website</small></span>${ic('M7 17L17 7M9 7h8v8')}</a><label class="lz-card set"><span>Remind me to check<small>Every 2 months</small></span><input type="checkbox" class="lz-switch" id="uo" ${S.set.upd==='off'?'':'checked'}></label>`:''}`}
/* the Android app has no internet, so it cannot know about a new version: the website can tell */
const upURL=()=>SITE+'habit-planner/?v='+VERSION,upCard=()=>app&&S.set.upd&&S.set.upd<=today()?`<div class="lz-card up"><span><b>Is there a new version?</b><small>Your habits stay as they are</small></span><a class="lz-btn main" href="${upURL()}" data-upx>Check</a><button class="lz-icon" data-upx aria-label="Not now">${ic('M6 6l12 12M18 6L6 18')}</button></div>`:'';
function bindSettings(){
  if($('#uo'))$('#uo').onchange=e=>{S.set.upd=e.target.checked?add(today(),60):'off';save()};
  $('#cn').oninput=e=>{S.set.cat=e.target.value.trim();save()};$('#cs').onchange=e=>{S.set.show=e.target.checked;save()};
  $('#eo').onchange=$('#et').onchange=()=>{const on=$('#eo').checked;S.set.eve=on?$('#et').value||'20:00':'';$('#ew').hidden=!on;save();if(on)ask()};
  $('#br').onclick=()=>$('#file').click();
  $('#bs').onclick=()=>{const n='habit-planner-'+today()+'.json',t=JSON.stringify({...S,timer:null});if(app&&app.saveFile)return app.saveFile(n,t);
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'application/json'}));a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)}}
$('#file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let n;try{n=clean(JSON.parse(await f.text()))}catch(_){return toast('That file is not a Habit Planner backup.')}
  S=n;save();paint();render();toast('Backup restored');/* a new phone has not been asked yet */if(alarms().length)ask()};

/* ---------- sheets ---------- */
function openD(html){dlg.innerHTML=html;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function restBtn(h,k){if(k>today()||!due(h,k)||done(h,k))return'';if(rest(h,k))return'<button class="lz-btn" id="rd">Cancel rest day</button>';
  return restLeft(h,k)?'<button class="lz-btn" id="rd">Rest day</button>':''}
function bindRest(h,k){if($('#rd'))$('#rd').onclick=()=>{const on=!rest(h,k);if(on&&S.timer&&S.timer.id===h.id&&S.timer.key===k)stopT();setRest(h,k,on);dlg.close();if(on)toast('Rest day set. Your streak is safe.');render()};if($('#ed'))$('#ed').onclick=()=>edit(h)}
const title=h=>`<h2 class="tl">${tile(h.icon)}<span>${esc(h.name)}</span></h2>`;
function sheet(h,k){const s=streak(h),dn=done(h,k),fut=k>today();
  openD(`${title(h)}<p class="note" style="margin-bottom:16px">Streak ${s.run}, best ${s.best}. You can take 1 rest day a week.</p><div class="stack">${fut?'':`<button class="lz-btn main" id="md">${dn?'Mark as not done':'Mark as done'}</button>`}${restBtn(h,k)}<button class="lz-btn" id="ed">Edit habit</button><button class="lz-btn" data-close>Close</button></div>`);
  if($('#md'))$('#md').onclick=()=>{dlg.close();if(rest(h,k))setRest(h,k,false);setVal(h,k,dn?0:1);after(h,k,dn)};bindRest(h,k)}
function counter(h,k){let v=val(h,k);const b0=done(h,k);
  openD(`${title(h)}<div class="step"><button data-s="-1" aria-label="Less">${MINUS}</button><b id="cv" aria-live="polite">${v}</b><button data-s="1" aria-label="More">${PLUS}</button></div><p class="mid">Goal: ${h.target} ${esc(h.unit)}</p><div class="act"><button class="lz-btn" id="cg">Fill goal</button>${restBtn(h,k)}<button class="lz-btn" id="ed">Edit habit</button></div><button class="lz-btn main wide" data-close style="margin-top:10px">Close</button>`);
  const put=n=>{v=Math.min(99999,Math.max(0,n));$('#cv').textContent=v;if(v&&rest(h,k))setRest(h,k,false);setVal(h,k,v);after(h,k,b0)};
  dlg.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>put(v+ +b.dataset.s));$('#cg').onclick=()=>put(h.target);bindRest(h,k)}
function timer(h,k){const now=k===today(),id=h.id+'|'+k,on=()=>S.timer&&S.timer.id===h.id&&S.timer.key===k;
  openD(`${title(h)}<p id="clk" class="clk" data-k="${id}"></p><div class="lz-bar"><i id="pb"></i></div><p class="mid">Goal: ${fmt(h.target)}</p>${now||on()?'<button class="lz-btn main wide" id="go"></button>':''}<div class="act" style="margin-top:10px"><button class="lz-btn" data-a="-5">−5 min</button><button class="lz-btn" data-a="5">+5 min</button>${restBtn(h,k)}<button class="lz-btn" id="ed">Edit habit</button></div>${now?'<p class="mid" style="margin:14px 0 0">The timer keeps running when you close the app.</p>':''}<button class="lz-btn wide" data-close style="margin-top:14px">Close</button>`);
  const up=()=>{const v=val(h,k);$('#clk').textContent=clock(v);$('#pb').style.width=Math.min(100,v/h.target*100)+'%';if($('#go'))$('#go').textContent=on()?'Stop':v?'Continue':'Start';checkBest();render()};up();bindRest(h,k);
  if($('#go'))$('#go').onclick=()=>{if(on())stopT();else{if(rest(h,k))setRest(h,k,false);startT(h)}if(!now&&!on())dlg.close();else up()};
  dlg.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const g=+b.dataset.a;if(g>0&&rest(h,k))setRest(h,k,false);if(on()){const run=gone();S.timer.start=Date.now();setVal(h,k,Math.max(0,raw(h,k)+run+g))}else setVal(h,k,Math.max(0,raw(h,k)+g));up()})}
function edit(h){
  const n=h||{name:'',icon:'star',part:'',days:[0,1,2,3,4,5,6],target:1,unit:'',time:'',kind:'check'};let kind=n.kind,ico=n.icon,part=n.part,own=!!h;
  openD(`<h2>${h?'Edit habit':'New habit'}</h2><form id="hf"><div class="f"><label for="hn">Name</label><div class="row"><button type="button" class="em" id="eb" aria-label="Choose icon" aria-expanded="false"></button><input class="lz-input" id="hn" maxlength="60" value="${esc(n.name)}" placeholder="Drink water, study..." autocomplete="off"></div><div class="lz-card" id="eg" hidden>${Object.keys(ICONS).map(e=>`<button type="button" data-e="${e}" aria-label="${ICONS[e][0]}">${icon(e)}</button>`).join('')}</div></div>
  <div class="f"><p>When</p><div class="lz-seg" id="ps">${PARTS.map(([k,l])=>`<button type="button" data-part="${k}" aria-pressed="${k===part}" style="font-size:13px">${l}</button>`).join('')}</div></div>
  <div class="f"><p>Track by</p><div class="lz-seg">${[['check','Tick'],['count','Count'],['time','Timer']].map(([k,l])=>`<button type="button" data-kind="${k}">${l}</button>`).join('')}</div></div>
  <div class="f row" id="gr"><div style="flex:1"><label for="hg" id="gl"></label><input class="lz-input" id="hg" type="number" inputmode="numeric" min="1" max="9999" value="${n.kind==='check'?'':n.target}"></div><div style="flex:1" id="ub"><label for="hu">Unit (optional)</label><input class="lz-input" id="hu" maxlength="16" placeholder="glasses, pages" value="${esc(n.unit)}"></div></div>
  <div class="f"><p>Days</p><div class="days">${D.map((d,i)=>`<button type="button" data-day="${i}" aria-label="${DN[i]}" aria-pressed="${n.days.includes(i)}">${d}</button>`).join('')}</div></div>
  <div class="f"><label for="ht-b">Reminder (optional)</label>${WHEN.time('ht',n.time,'Reminder',{none:'No reminder'})}${NOTE}</div>
  <p class="err" id="he" role="alert"></p><div class="act">${h?'<button type="button" class="lz-btn danger" id="hd">Delete</button>':''}${h&&S.habits.indexOf(h)?'<button type="button" class="lz-btn" id="hu1">Move up</button>':''}<button type="button" class="lz-btn" data-close>Cancel</button><button class="lz-btn main">Save</button></div></form>`);
  const all=q=>dlg.querySelectorAll(q),mark=(q,f)=>all(q).forEach(b=>b.setAttribute('aria-pressed',f(b.dataset)));
  const setE=e=>{ico=e;$('#eb').innerHTML=icon(e);mark('[data-e]',d=>d.e===e)};setE(ico);
  $('#eb').onclick=()=>{const g=$('#eg');g.hidden=!g.hidden;$('#eb').setAttribute('aria-expanded',!g.hidden)};
  all('[data-e]').forEach(b=>b.onclick=()=>{own=true;setE(b.dataset.e);$('#eg').hidden=true;$('#eb').setAttribute('aria-expanded',false)});
  $('#hn').oninput=()=>{if(!own)setE(guess($('#hn').value))};
  all('[data-part]').forEach(b=>b.onclick=()=>{part=b.dataset.part;mark('[data-part]',d=>d.part===part)});
  const kset=k=>{kind=k;mark('[data-kind]',d=>d.kind===k);$('#gr').hidden=k==='check';$('#ub').hidden=k!=='count';$('#gl').textContent=k==='time'?'Minutes a day':'Times a day';if(!$('#hg').value)$('#hg').value=k==='time'?60:k==='count'?8:''};kset(kind);
  all('[data-kind]').forEach(b=>b.onclick=()=>{if(b.dataset.kind!==kind){$('#hg').value='';kset(b.dataset.kind)}});
  if($('#hu1'))$('#hu1').onclick=()=>{const i=S.habits.indexOf(h);if(i>0){S.habits.splice(i-1,0,S.habits.splice(i,1)[0]);save();render();toast('Moved up')}};
  $('#hf').onsubmit=e=>{e.preventDefault();const name=$('#hn').value.trim(),days=[...all('[data-day][aria-pressed=true]')].map(b=>+b.dataset.day),target=kind==='check'?1:Math.round(+$('#hg').value),bad=m=>{$('#he').textContent=m;$('#he').scrollIntoView({block:'nearest'})};
    if(!name){bad('Enter a name for the habit.');return $('#hn').focus()}
    if(!days.length)return bad('Choose at least one day.');
    if(!(target>=1&&target<=9999))return bad((kind==='time'?'Minutes':'Times')+' a day must be 1 or more.');
    if(h&&h.kind!==kind){if(S.timer&&S.timer.id===h.id)stopT();const l=S.log[h.id]||{};for(const k in l){if(l[k]>=h.target)l[k]=target;else delete l[k]}}
    const o={name,icon:ico,part,days,kind,target,unit:kind==='count'?$('#hu').value.trim():'',time:$('#ht').value};
    if(h)Object.assign(h,o);else S.habits.push({id:uid(),created:today(),...o});
    save();ask();dlg.close();if(tab!=='habits'&&!h)go('habits');else render();if(!h)toast('Habit added')};
  if(h)$('#hd').onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete';return}
    S.habits=S.habits.filter(x=>x!==h);delete S.log[h.id];delete S.rest[h.id];if(S.timer&&S.timer.id===h.id)S.timer=null;save();dlg.close();render()}}
function task(x){const n=x||{text:'',date:today(),time:'',star:0,items:[]};let items=n.items.map(i=>({...i}));
  openD(`<h2>${x?'Edit task':'New task'}</h2><form id="xf"><div class="f"><label for="xt">Task</label><input class="lz-input" id="xt" maxlength="200" value="${esc(n.text)}" placeholder="Pay a bill, call someone..." autocomplete="off"></div>
  <div class="f row"><div style="flex:1;min-width:0"><label for="xd-b">Day</label>${WHEN.date('xd',n.date,'Day')}</div><div style="flex:1;min-width:0"><label for="xc-b">Remind at</label>${WHEN.time('xc',n.time,'Remind at',{none:'No reminder'})}</div></div>${NOTE}
  <label class="lz-card set"><span>Important<small>Shows at the top with a star</small></span><input type="checkbox" class="lz-switch" id="xs" ${n.star?'checked':''}></label>
  <div class="f"><label for="xi">Checklist (optional)</label><div id="xl"></div><div class="row"><input class="lz-input" id="xi" maxlength="100" placeholder="Milk, rice, soap..." autocomplete="off" enterkeyhint="enter"><button type="button" class="lz-icon go" id="xa" aria-label="Add item">${PLUS}</button></div></div>
  <p class="err" id="xe" role="alert"></p><div class="act">${x?'<button type="button" class="lz-btn danger" id="xx">Delete</button>':''}<button type="button" class="lz-btn" data-close>Cancel</button><button class="lz-btn main">Save</button></div></form>`);
  const list=()=>{$('#xl').innerHTML=items.map((i,n)=>`<div class="lz-card ci"><span>${esc(i.t)}</span><button type="button" class="lz-icon" data-rm="${n}" aria-label="Remove ${esc(i.t)}">${ic('M6 6l12 12M18 6L6 18')}</button></div>`).join('');dlg.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{items.splice(+b.dataset.rm,1);list()})};list();
  const more=()=>{const t=$('#xi').value.trim();if(t&&items.length<50){items.push({t,d:0});$('#xi').value='';list()}};
  $('#xa').onclick=()=>{more();$('#xi').focus()};$('#xi').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();more()}};
  if(x)$('#xx').onclick=()=>{S.todos=S.todos.filter(t=>t!==x);save();dlg.close();render()};
  $('#xf').onsubmit=e=>{e.preventDefault();more();const text=$('#xt').value.trim();if(!text){$('#xe').textContent='Enter the task.';return $('#xt').focus()}if(!$('#xd').value)return $('#xe').textContent='Choose a day.';
    const o={text,date:$('#xd').value,time:$('#xc').value,star:$('#xs').checked?1:0,items};
    if(x)Object.assign(x,o);else S.todos.push({id:uid(),done:false,doneAt:'',...o});save();ask();dlg.close();if(tab!=='tasks')go('tasks');else render();if(!x)toast('Task added')}}
function addNew(){openD(`<h2>Add new</h2><div class="stack"><button class="lz-card pick" id="ah">${tile('repeat')}<span>Habit<small>Something you do every day, like study or walk</small></span></button><button class="lz-card pick" id="at">${tile('checkbox')}<span>Task<small>Something you do once, like pay a bill</small></span></button><button class="lz-btn" data-close>Cancel</button></div>`);$('#ah').onclick=()=>edit();$('#at').onclick=()=>task()}

/* ---------- actions ---------- */
const buzz=()=>{if(navigator.vibrate)navigator.vibrate(15)};
function after(h,k,was){squish=true;if(!was&&done(h,k)&&S.habits.some(x=>act(x,k)&&!done(x,k)))speak(pick(['Yay! Nice one!','You did it!','Purrfect!','Great job!']));else say='';checkBest();render()}
function press(h){const k=tday,t=today(),was=done(h,k);if(k>t)return;if(rest(h,k))return h.kind==='check'?sheet(h,k):h.kind==='time'?timer(h,k):counter(h,k);
  if(h.kind==='check')setVal(h,k,was?0:1);
  else if(h.kind==='count'){if(was)return counter(h,k);setVal(h,k,raw(h,k)+1)}
  else{const run=S.timer&&S.timer.id===h.id&&S.timer.key===k;if(run)stopT();else if(k!==t||was)return timer(h,k);else{startT(h);speak('Focus time! I will wait.')}}
  buzz();if(h.kind==='time'){squish=true;checkBest();render()}else after(h,k,was)}
view.onclick=e=>{if(e.target.closest('[data-upx]')){S.set.upd=add(today(),60);save();setTimeout(render,300);return}const b=e.target.closest('button');if(!b)return;const d=b.dataset,H=id=>S.habits.find(x=>x.id===id),X=id=>S.todos.find(x=>x.id===id);
  if(d.go)press(H(d.go));
  else if(d.open){const h=H(d.open);tday>today()||h.kind==='check'?sheet(h,tday):h.kind==='time'?timer(h,tday):counter(h,tday)}
  else if('cat'in d){squish=true;speak(pick(['Purrr...','Hehe, that tickles!',`I'm ${catName()}!`,'Meow! Keep going!']));buzz();render()}
  else if(d.quick){const{d:_,...q}=QUICK[d.quick];S.habits.push({id:uid(),days:[0,1,2,3,4,5,6],time:'',created:today(),...q});save();ask();render()}
  else if(d.m){shift(+d.m);render()}
  else if(d.day){tday=d.day;say='';render()}
  else if(d.d){tday=add(tday,+d.d);say='';render()}
  else if(d.cal){tab='habits';tday=d.cal;render();scrollTo(0,0)}
  else if(d.x)task(X(d.x));
  else if(d.star){const x=X(d.star);x.star=x.star?0:1;save();render()}
  else if('late'in d){S.todos.forEach(x=>{if(x.date<today()&&!x.done)x.date=today()});save();render()}
  else if('fold'in d){doneOpen=!doneOpen;render()}
  else if('wipe'in d){if(!d.sure){d.sure=1;b.textContent='Tap again to delete them';return}S.todos=S.todos.filter(x=>!x.done);doneOpen=false;save();render()}
  else if(d.wear){S.set.wear=S.set.wear===d.wear?'':d.wear;squish=true;save();render()}
  else if(d.theme){S.set.theme=d.theme;save();paint();render()}
  else if(d.look){S.set.look=d.look;save();paint();render()}};
view.onchange=e=>{const d=e.target.dataset;
  if(d.t){const x=S.todos.find(x=>x.id===d.t);x.done=e.target.checked;x.doneAt=x.done?today():'';if(!x.done&&x.date<today())x.date=today();if(x.done){S.todos=S.todos.filter(y=>y!==x);S.todos.push(x);squish=true;speak(pick(['One less thing!','Done and dusted!','Nice work!']));buzz()}save();render()}
  else if(d.item){const[id,n]=d.item.split('|'),i=S.todos.find(x=>x.id===id).items[n];i.d=e.target.checked?1:0;save();render()}};
view.onsubmit=e=>{e.preventDefault();const t=$('#ti').value.trim();if(!t)return $('#ti').focus();S.todos.push({id:uid(),text:t,date:today(),done:false,doneAt:'',time:'',star:0,items:[]});$('#ti').value='';save();ask();render();$('#ti').focus()};
dlg.onclick=e=>{const b=e.target.closest('button');if(e.target===dlg||(b&&'close'in b.dataset))dlg.close();else if(b&&b.dataset.day)b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true')};
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='new')tab==='habits'?edit():tab==='tasks'?task():addNew();else go(b.dataset.tab)};
$('#menu').onclick=()=>go('settings');$('#back').onclick=()=>{tab=prev;render();scrollTo(0,0)};
$('#rs').onclick=()=>{stopT();if(dlg.open)dlg.close();checkBest();render()};
$('#rn').onclick=()=>{const T=S.timer,h=T&&S.habits.find(x=>x.id===T.id);if(h)timer(h,T.key)};
window.lzBack=()=>{if(WHEN.close())return true;if(dlg.open){dlg.close();return true}if(tab==='settings'){tab=prev;render();return true}if(tab!=='habits'||tday!==today()){go('habits');return true}return false};
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;beat();if(seen!==today()){seen=tday=today();ym=seen.slice(0,7);save();if(tab!=='settings')render()}});
try{const r=localStorage.getItem(KEY);if(r)S=clean(JSON.parse(r))}catch(e){}
if(!S.set.upd)S.set.upd=add(today(),60);paint();checkBest();render();save();
if(!app&&'serviceWorker'in navigator&&document.querySelector('link[rel=manifest]'))navigator.serviceWorker.register('sw.js').catch(()=>{});
