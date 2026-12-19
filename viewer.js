'use strict';
const $=id=>document.getElementById(id);
const video=$('video');
const icons={
 wave:'M3 10v4M7 6v12M12 3v18M17 7v10M21 10v4',
 menu:'M3 6h18M3 12h18M3 18h18',close:'M6 6l12 12M6 18L18 6',chart:'M4 20V9h3v11zM11 20V4h3v16zM18 20v-7h3v7z',
 check:'M5 12l4 4L19 6',search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',
 share:'M9 14l6-6M10 7l2-2a5 5 0 0 1 7 7l-2 2M14 17l-2 2a5 5 0 0 1-7-7l2-2',
 video:'M3 5h13v14H3zM16 10l5-3v10l-5-3',play:'M7 4l13 8-13 8z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',
 back:'M5 5v14M19 5L9 12l10 7z',forward:'M19 5v14M5 5l10 7-10 7z',loop:'M4 13V9a3 3 0 0 1 3-3h12l-3-3M19 6l-3 3M20 11v4a3 3 0 0 1-3 3H5l3 3M5 18l3-3',
 full:'M4 9V4h5M15 4h5v5M4 15v5h5M15 20h5v-5',list:'M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1',text:'M4 4h16v16H4zM8 9h8M8 13h6',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5M12 8h.01',download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4'
};
function svg(name){
 const fill=['play','pause','back','forward'].includes(name)?'currentColor':'none';
 return `<svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" fill="${fill}"><path d="${icons[name]}"/></svg>`;
}
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',svg(el.dataset.icon)));
const suites={libero_spatial:'Spatial',libero_object:'Object',libero_goal:'Goal',libero_10:'Long'};
const names={
 libero_spatial:['盘子和小碗之间','小碗旁','桌子中央','饼干盒上','木柜上层抽屉里','小碗上','饼干盒旁','炉灶上','盘子旁','木柜上'].map(x=>'将'+x+'的黑碗放到盘子上'),
 libero_object:['字母汤罐头','奶油奶酪','沙拉酱','烧烤酱','番茄酱','番茄调味汁','黄油','牛奶','巧克力布丁','橙汁'].map(x=>'将'+x+'放进篮子'),
 libero_goal:['打开柜子中间的抽屉','将碗放到炉灶上','将酒瓶放到柜顶','打开上层抽屉并放入碗','将碗放到柜顶','将盘子推到炉灶前方','将奶油奶酪放进碗里','打开炉灶','将碗放到盘子上','将酒瓶放到架子上'],
 libero_10:['将字母汤罐头和番茄调味汁放进篮子','将奶油奶酪和黄油放进篮子','打开炉灶并放上摩卡壶','将黑碗放进下层抽屉并关上','将白杯放到右侧盘子上，黄白杯放到左侧盘子上','将书放入收纳架后格','将白杯放到盘子上，巧克力布丁放到盘子左侧','将字母汤罐头和奶油奶酪放进篮子','将两只摩卡壶放到炉灶上','将黄白杯放入微波炉并关门']
};
const pad=x=>String(x).padStart(2,'0');
const time=x=>pad(Math.floor(x/60))+':'+pad(Math.floor(x%60));
const key=r=>r.id.split('-i')[0];
const title=r=>names[r.suite][r.task];
let runs=[],groups=[],suite='',run,turns=[],current=-1,request,tab='actions',generation=0;
let lastKey='',timer,movie;
function error(msg=''){$('error').hidden=!msg;$('error').textContent=msg}
function openLib(show){$('library').classList.toggle('open',show);$('shade').hidden=!show}
$('menu').onclick=()=>openLib(true);
$('closeLib').onclick=$('shade').onclick=()=>openLib(false);
function filtered(){
 const q=$('query').value.toLowerCase().trim();
 return groups.filter(g=>{
  const r=g[0];
  return (!suite||suite===r.suite)&&[title(r),r.instruction,suites[r.suite]+' '+pad(r.task),key(r),'#'+pad(r.task),...g.map(x=>x.id)].join(' ').toLowerCase().includes(q);
 });
}
function renderLibrary(jump=false){
 const shown=filtered();
 $('count').textContent=shown.length+' 个任务';
 $('suites').innerHTML=Object.entries({'':'全部',...suites}).map(([k,n])=>`<button data-suite="${k}" class="${suite===k?'on':''}">${n}</button>`).join('');
 $('tasks').innerHTML=shown.map(g=>{
  const r=g[0];
  return `<button data-id="${r.id}" class="${run&&key(r)===key(run)?'on':''}"><img alt="" src="${r.thumbnail}"><span><strong>${title(r)}</strong><small>${suites[r.suite]} · #${pad(r.task)}　${g.length} 条轨迹</small></span></button>`;
 }).join('')||'<p class="empty">没有匹配的成功轨迹</p><button id="reset">清除筛选</button>';
 if(jump)reveal($('tasks'),$('tasks').querySelector('.on'));
 position();
}
function reveal(parent,node){
 if(!node)return;
 const top=node.getBoundingClientRect().top-parent.getBoundingClientRect().top;
 if(top<0||top+node.offsetHeight>parent.clientHeight)parent.scrollTop+=top-parent.clientHeight/3;
}
$('suites').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 suite=b.dataset.suite;renderLibrary();$('tasks').scrollTop=0;
};
$('query').oninput=()=>{renderLibrary();$('tasks').scrollTop=0};
$('tasks').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='reset'){suite='';$('query').value='';renderLibrary();return}
 choose(b.dataset.id);openLib(false);
};
function pool(){
 const list=filtered().flat();
 return list.includes(run)?list:runs;
}
function position(){
 const arr=pool(),idx=arr.indexOf(run);
 $('position').textContent=(idx+1)+' / '+arr.length;
 $('prev').disabled=idx<=0;$('next').disabled=idx>=arr.length-1;
}
function skip(offset){
 const arr=pool(),r=arr[arr.indexOf(run)+offset];if(r)choose(r.id);
}
$('next').onclick=()=>skip(1);$('prev').onclick=()=>skip(-1);
function fitTrials(){
 const strip=$('trials'),active=strip.querySelector('.on');
 if(!active||!strip.clientWidth)return;
 const gap=parseFloat(getComputedStyle(strip).columnGap);
 const width=strip.clientWidth-6+gap;
 const visible=Math.max(1,Math.floor(width/((gap===4?28:38)+gap)));
 const step=width/visible;
 strip.style.setProperty('--trial-width',(step-gap)+'px');
 strip.scrollLeft=step*Math.max(0,[...strip.children].indexOf(active)-Math.floor(visible/2));
}
new ResizeObserver(fitTrials).observe($('trials'));
$('pickTrial').onchange=e=>choose(e.target.value);
$('trials').onclick=e=>{if(e.target.dataset.id)choose(e.target.dataset.id)};
function route(){
 const [id,n,mode,at]=location.hash.slice(1).split('/');
 choose(id,Number(n)||0,mode==='live'?'live':'actions',Number(at));
}
window.addEventListener('hashchange',route);
async function choose(id,n=0,mode=tab,at){
 stopLive();liveRequest++;timing=null;liveTime=0;
 setTab(mode);
 const g=++generation;
 const selected=runs.find(x=>x.id===id)||runs[0];
 const same=run&&key(run)===key(selected);
 run=selected;
 video.pause();error();request?.abort();request=new AbortController();
 const group=groups.find(x=>key(x[0])===key(run));
 turns=[];current=-1;lastKey='';
 $('sequence').replaceChildren();$('response').replaceChildren();$('marks').replaceChildren();
 $('taskID').textContent=suites[run.suite]+'  /  任务 '+pad(run.task);
 $('title').textContent=title(run);$('instruction').textContent=run.instruction;
 document.title=title(run)+' · PEAR 回放';
 const fastest=group.reduce((a,b)=>a.duration<=b.duration?a:b);
 $('allTrials').textContent='全部 '+group.length;
 $('pickTrial').replaceChildren(...group.map(r=>new Option(
  '初态 '+pad(r.trial)+' · '+time(r.duration)+' · '+r.steps+' 步'+(r===fastest&&group.length>1?' · 最快':''),r.id,false,r===run)));
 $('trials').innerHTML=group.map(r=>`<button title="初始状态 ${r.trial} · ${time(r.duration)} · ${r.steps} 步" data-id="${r.id}" class="${r===run?'on':''}">${pad(r.trial)}</button>`).join('');
 fitTrials();
 $('facts').innerHTML=[['控制步数',run.steps],['动作轮次',run.turns],['输出 tokens',run.tokens.toLocaleString('en-US')],['采集耗时',time(run.duration)]].map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('');
 if(!same)renderLibrary(true);else position();
 history.replaceState(null,'','#'+run.id+(n?'/'+n:''));
 video.removeAttribute('src');video.load();if(movie)URL.revokeObjectURL(movie);
 $('roundInfo').textContent='加载中…';$('clock').textContent='00:00';$('scrub').value=0;
 try{
  const get=async(file,type)=>{
   const res=await fetch('media/'+file,{signal:request.signal});
   if(!res.ok)throw Error();
   return res[type]();
  };
  const [record,clip]=await Promise.all([get(run.id+'.json','json'),get(run.id+'.webm','blob')]);
  if(g!==generation)return;
  movie=URL.createObjectURL(clip);video.src=movie;video.playbackRate=+fastSpeed;
  turns=record;
  setTimeline(false);
  $('sequence').innerHTML=turns.map((t,i)=>{
   const [verb,detail]=describe(t);
   return `<button data-n="${i}"><span class="index">${pad(i+1)}</span><span><strong>${verb}</strong><small>${detail}</small></span><time>${(t.frame/20).toFixed(2)} s</time></button>`;
  }).join('');
  if(isLive()){
   setRound(turns[n]?n:0);
   await enterLive(current,false,at);
  }else if(n&&turns[n])video.addEventListener('loadedmetadata',()=>{if(g===generation)seekTurn(n)},{once:true});else sync();
 }catch(e){if(e.name!=='AbortError')error('载入轨迹失败，请刷新页面重试。')}
}
function describe(t){
 const a=t.action.arm,w=t.action.gripper.width;
 const changes=['x','y','z'].filter(k=>a[k]);
 const rotation=['roll','pitch','yaw'].filter(k=>a[k]);
 const verb=[];
 if(changes.length)verb.push(changes.length===1&&a.z?(a.z>0?'抬升机械臂':'下移机械臂'):'移动机械臂');
 if(rotation.length)verb.push('调整姿态');
 if(w)verb.push(w>0?'打开夹爪':'闭合夹爪');
 const fmt=k=>k.toUpperCase()+' '+(a[k]>0?'+':'')+a[k];
 const details=[];
 if(changes.length)details.push(changes.map(fmt).join(' · ')+' cm');
 if(rotation.length)details.push(rotation.map(fmt).join(' · ')+' rad');
 if(!details.length)details.push('夹爪宽度 '+t.state.gripper.width+' → '+t.after.gripper.width+' cm');
 return [verb.join(' · ')||'保持姿态',details.join(' / ')];
}
// The live clock follows capture time. The video remains paused and serves as
// an indexed frame store, including during long waits between model calls.
let timing=null,liveTime=0,livePlaying=false,liveTick=0,liveFrame=-1,liveRAF=0;
let fastSpeed='1',streamSpeed='1',liveRequest=0,shownCount=-1,shownRound=-1;
const isLive=()=>tab==='live';
function upperBound(stamps,seconds){
 let lo=0,hi=stamps.length;
 while(lo<hi){
  const m=(lo+hi)>>>1;
  if(stamps[m]<=seconds)lo=m+1;else hi=m;
 }
 return lo;
}
function setTimeline(live){
 const length=live?run.duration:(turns.at(-1).last+1)/20;
 $('scrub').max=length;
 $('marks').innerHTML=turns.slice(1).map(t=>{
  const stamp=live?timing.frames[t.frame]:t.frame/20;
  return '<i style="left:'+100*stamp/length+'%"></i>';
 }).join('');
}
function controls(){
 $('center').hidden=livePlaying||(liveTime>0&&liveTime<run.duration);
 $('play').innerHTML=svg(livePlaying?'pause':'play');
}
function stopLive(){
 cancelAnimationFrame(liveRAF);
 livePlaying=false;
 if(isLive()&&run)controls();
}
function liveAdvance(now){
 if(!livePlaying)return;
 const target=liveTime+Math.max(0,now-liveTick)/1000*Number($('speed').value);
 liveTick=now;
 if(target>=run.duration&&!video.loop){
  renderLive(run.duration);
  stopLive();
  return;
 }
 renderLive(target%run.duration);
 liveRAF=requestAnimationFrame(liveAdvance);
}
function startLive(){
 if(!timing||livePlaying||!isLive())return;
 if(liveTime>=run.duration)renderLive(0);
 livePlaying=true;liveTick=performance.now();controls();
 liveRAF=requestAnimationFrame(liveAdvance);
}
function seekLive(value){
 if(!timing||!isLive())return;
 liveTick=performance.now();
 renderLive(Math.min(run.duration,Math.max(0,value)));
 controls();
}
function renderLive(value){
 liveTime=value;
 const frame=Math.max(0,upperBound(timing.frames,value)-1);
 if(frame!==liveFrame){
  liveFrame=frame;
  // Seek inside the requested frame to avoid rounding at 50 ms boundaries.
  video.currentTime=(frame+.1)/20;
 }
 $('scrub').value=value;
 $('scrub').style.setProperty('--p',value/run.duration*100+'%');
 $('clock').textContent=time(value)+' / '+time(run.duration);
 const idx=turns.findLastIndex(t=>t.frame<=frame);
 if(idx!==current)setRound(idx);
 const t=turns[idx],c=timing.clocks[idx],count=upperBound(c.at,value);
 const complete=value>=t.generated;
 const phase=value>=run.duration?'回放结束':value>=t.execute?'执行动作':complete?'生成完成':count?'生成中':'等待输出';
 $('phase').textContent=phase;
 $('progress').textContent=count?c.tokens[count].toLocaleString('en-US')+' / '+t.tokens.toLocaleString('en-US')+' tokens':'还需 '+(c.at[0]-value).toFixed(1)+' s';
 $('toText').textContent=count?'重看输出':'跳到输出';
 $('toAction').textContent=value>=t.execute?'重看动作':'跳到动作';
 const changed=shownRound!==idx;
 const marker=complete?-2:count;
 if(!changed&&shownCount===marker)return;
 shownRound=idx;shownCount=marker;
 $('waiting').hidden=!!count;
 $('waiting').textContent='等待模型返回首段文字，可点击下方“跳到输出”。';
 $('partial').classList.toggle('writing',!!count&&!complete);
 $('partial').textContent=complete?t.text:t.text.slice(0,c.ends[count]);
 const panel=$('transcript');
 if($('follow').getAttribute('aria-pressed')==='true')panel.scrollTop=panel.scrollHeight;
 else if(changed)panel.scrollTop=0;
}
async function enterLive(index,play,at){
 const seq=++liveRequest;
 video.pause();stopLive();
 $('phase').textContent='加载中';$('progress').textContent='';
 $('waiting').hidden=false;$('waiting').textContent='正在读取时间戳…';
 $('partial').textContent='';$('partial').classList.remove('writing');
 liveFrame=shownRound=shownCount=-1;
 try{
  if(!timing){
   const res=await fetch('media/'+run.id+'.timing.bin',{signal:request.signal});
   if(!res.ok)throw Error();
   const data=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json();
   if(seq!==liveRequest||!isLive())return;
   timing=data;
  }
  if(!video.readyState)await new Promise(resolve=>video.addEventListener('loadedmetadata',resolve,{once:true}));
  if(seq!==liveRequest||!isLive())return;
  setTimeline(true);
  seekLive(Number.isFinite(at)?at:timing.frames[turns[index].frame]);
  if(play)startLive();
 }catch(e){
  if(e.name!=='AbortError'&&seq===liveRequest){
   $('phase').textContent='读取失败';
   $('waiting').textContent='点击“实时输出”重试，或切回快速回放。';
  }
 }
}
function liveLayout(live){
 $('player').classList.toggle('real',live);
 $('liveHint').hidden=!live;$('fastHint').hidden=live;
 const speed=$('speed');
 if(live&&!speed.querySelector('[data-extra]')){
  for(const v of [8,16,32]){
   const option=new Option(v+'×',String(v));option.dataset.extra='true';speed.add(option);
  }
 }
 if(!live)speed.querySelectorAll('[data-extra]').forEach(x=>x.remove());
 speed.value=live?streamSpeed:fastSpeed;
}
$('follow').onclick=()=>{
 const on=$('follow').getAttribute('aria-pressed')!=='true';
 $('follow').setAttribute('aria-pressed',String(on));
 if(on)$('transcript').scrollTop=$('transcript').scrollHeight;
};
$('transcript').onscroll=()=>{
 const p=$('transcript');
 if(p.scrollTop+p.clientHeight<p.scrollHeight-28&&$('follow').getAttribute('aria-pressed')==='true')
  $('follow').setAttribute('aria-pressed','false');
};
$('toText').onclick=()=>{if(timing)seekLive(timing.clocks[current].at[0])};
$('toAction').onclick=()=>{if(timing)seekLive(turns[current].execute)};

function sync(){
 if(!turns.length||isLive())return;
 const v=video.currentTime,max=Number($('scrub').max);
 $('scrub').value=v;$('scrub').style.setProperty('--p',(v/max*100)+'%');
 $('clock').textContent=v.toFixed(1)+' / '+max.toFixed(1)+' s';
 const idx=turns.findLastIndex(t=>t.frame<=v*20+.001);
 if(idx>=0&&idx!==current)setRound(idx);
}
function setRound(idx){
 current=idx;
 $('roundInfo').textContent='第 '+(current+1)+' / '+turns.length+' 轮';
 $('earlier').disabled=$('back').disabled=current===0;
 $('later').disabled=$('forward').disabled=current===turns.length-1;
 const node=$('sequence').children[current];
 $('sequence').querySelector('.on')?.classList.remove('on');
 node.classList.add('on');
 if(tab==='actions')reveal($('sequence'),node);
 else if(tab==='output')showText();
}
function showText(){
 if(!turns[current]||lastKey===run.id+':'+current)return;
 lastKey=run.id+':'+current;
 const t=turns[current];
 $('response').innerHTML=`<small>本轮输出 ${t.tokens.toLocaleString('en-US')} tokens · 生成及等待 ${(t.generated-t.start).toFixed(1)} s</small><pre id="command"></pre><b>模型原文</b><pre id="thought"></pre>`;
 $('command').textContent=JSON.stringify(t.action,null,2);
 $('thought').textContent=t.text;
 $('response').scrollTop=0;
}
function setTab(which){
 tab=which;
 for(const id of ['actions','output','live']){
  $(id).classList.toggle('on',id===tab);
  $(id).setAttribute('aria-pressed',String(id===tab));
 }
 $('sequence').hidden=tab!=='actions';$('response').hidden=tab!=='output';
 $('stream').hidden=!isLive();liveLayout(isLive());
}
function switchTab(which){
 if(!turns.length)return;
 const wasLive=isLive(),idx=Math.max(0,current);
 if(wasLive&&which==='live'&&timing)return;
 stopLive();liveRequest++;
 setTab(which);
 if(isLive()){enterLive(idx,true);return}
 if(wasLive){
  setTimeline(false);
  video.playbackRate=+fastSpeed;
  seekTurn(idx);paused();
 }
 if(tab==='output')showText();else reveal($('sequence'),$('sequence').children[current]);
}
for(const id of ['actions','output','live'])$(id).onclick=()=>switchTab(id);
function seekTurn(i){
 if(!turns[i])return;
 if(isLive()){
  stopLive();
  if(timing)seekLive(timing.frames[turns[i].frame]);
  return;
 }
 video.pause();video.currentTime=turns[i].frame/20;sync();
}
$('sequence').onclick=e=>{const b=e.target.closest('button');if(b)seekTurn(Number(b.dataset.n))};
$('earlier').onclick=$('back').onclick=()=>seekTurn(current-1);
$('later').onclick=$('forward').onclick=()=>seekTurn(current+1);
$('scrub').oninput=e=>{
 if(isLive())seekLive(Number(e.target.value));
 else{video.currentTime=Number(e.target.value);sync()}
};
$('speed').onchange=e=>{
 if(isLive())streamSpeed=e.target.value;
 else{fastSpeed=e.target.value;video.playbackRate=Number(fastSpeed)}
};
$('loop').onclick=()=>{$('loop').setAttribute('aria-pressed',String(video.loop=!video.loop))};
$('views').onclick=e=>{
 if(!e.target.dataset.view)return;
 $('canvas').dataset.view=e.target.dataset.view;
 for(const el of $('views').children)el.classList.toggle('on',e.target===el);
};
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else if($('player').requestFullscreen)await $('player').requestFullscreen();else video.webkitEnterFullscreen()}
 catch{error('此浏览器不支持全屏。')}
};
$('canvas').onclick=$('play').onclick=()=>{
 if(isLive()){if(livePlaying)stopLive();else startLive();return}
 if(video.paused)video.play().catch(e=>{if(e.name!=='AbortError')error('视频播放失败，请使用支持 WebM 的浏览器。')});
 else video.pause();
};
let raf;
function animate(){sync();if(!video.paused)raf=requestAnimationFrame(animate)}
video.onplay=()=>{$('center').hidden=true;$('play').innerHTML=svg('pause');cancelAnimationFrame(raf);animate()};
function paused(){cancelAnimationFrame(raf);if(isLive())return;$('play').innerHTML=svg('play');$('center').hidden=video.currentTime>0&&!video.ended}
video.onpause=video.onended=paused;
video.onloadeddata=()=>{paused();sync()};
video.ontimeupdate=sync;video.onseeked=()=>{if(video.paused)paused();sync()};
video.onerror=()=>error('无法载入视频，请刷新页面或使用支持 WebM 的浏览器。');
$('share').onclick=async()=>{
 const address=location.href.split('#')[0]+'#'+run.id+'/'+Math.max(0,current)+(isLive()?'/live/'+liveTime.toFixed(4):'');
 try{await navigator.clipboard.writeText(address);$('share').innerHTML=svg('check')+'已复制';clearTimeout(timer);timer=setTimeout(()=>$('share').innerHTML=svg('share')+'复制链接',1700)}
 catch{prompt('复制当前轨迹和轮次的链接',address)}
};
$('overview').onclick=()=>{video.pause();stopLive();$('stats').showModal()};
$('dismiss').onclick=()=>$('stats').close();
document.onkeydown=e=>{
 if($('stats').open)return;
 if(e.key==='Escape')openLib(false);
 if(e.target.matches('input,select')||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.key==='/'){e.preventDefault();if(matchMedia('(max-width:930px)').matches)openLib(true);$('query').focus()}
 if(e.key==='ArrowRight')seekTurn(current+1);
 if(e.key==='ArrowLeft')seekTurn(current-1);
 if(e.code==='Space'&&!e.target.matches('button')){e.preventDefault();$('play').click()}
};
async function init(){
 const res=await fetch('catalog.json?v=filtered2');
 runs=await res.json();
 const rows=[],missing=[];
 for(const [s,name] of Object.entries(suites)){
  const list=runs.filter(r=>r.suite===s);
  let count=0;
  for(let i=0;i<10;i++){
   const g=list.filter(r=>r.task===i);
   if(g.length){groups.push(g);count++}else missing.push(name+' #'+pad(i));
  }
  rows.push(`<tr><td>${name}</td><td>${count} / 10</td><td>${list.length}</td></tr>`);
 }
 runs=groups.flat();
 $('totals').innerHTML=`<b>${runs.length}</b> 条成功轨迹　·　覆盖 <b>${groups.length} / 40</b> 个任务`;
 $('summary').innerHTML=`<p>Qwen3.8-27B-PEAR-LIBERO_only · xhigh</p><table><thead><tr><th>套件</th><th>覆盖任务</th><th>成功轨迹</th></tr></thead><tbody>${rows.join('')}</tbody><tfoot><tr><th>合计</th><th>${groups.length} / 40</th><th>${runs.length}</th></tr></tfoot></table><p>两批合计 1,085 条成功轨迹，每个任务的同一初始状态只保留一条。选择「全部」可查看当前任务的所有初态和耗时。耗时包括推理和等待。</p><b>尚无成功轨迹</b><p>${missing.join('、')}</p>`;
 route();
}
init().catch(()=>error('无法读取轨迹清单，请通过 HTTP 打开站点并刷新。'));
