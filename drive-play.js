(()=>{
'use strict'
function sounds(enabled){
 let ac,out,motor,hum,air,surf,call=9,t=0
 function init(){
 if(ac)return
 ac=new AudioContext();out=ac.createGain();out.gain.value=0;out.connect(ac.destination)
 motor=ac.createOscillator();motor.type='triangle';hum=ac.createGain();motor.connect(hum).connect(out);motor.start()
 let buf=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),a=buf.getChannelData(0)
 for(let j=0;j<a.length;j++)a[j]=Math.random()*2-1
 function noise(hz){let src=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=.72;src.buffer=buf;src.loop=true;src.connect(filter).connect(gain).connect(out);src.start();return gain}
 air=noise(390);surf=noise(1040)
 }
 function set(v){enabled=v;if(enabled)try{init();ac.resume()}catch{enabled=false}
 if(out)out.gain.setTargetAtTime(enabled?.34:0,ac.currentTime,.03);return enabled}
 function tone(f,h,d,delay,v){if(!enabled||!ac)return
 let a=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay;a.frequency.value=f;a.frequency.setValueAtTime(f,t);a.frequency.exponentialRampToValueAtTime(h,t+d*.78);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.041);g.gain.exponentialRampToValueAtTime(.0001,t+d);a.connect(g).connect(out);a.start(t);a.stop(t+d+.04)}
 set(enabled)
 return {set,get enabled(){return enabled},play(full){(full?[523,659,784,1047,1319,1568]:[784,1047]).forEach((f,i)=>tone(f,f,.49,i*.108,.21))},
 update(dt,s,w,pause){if(!enabled||!ac)return
 let a=Math.abs(s.v),q=Math.min(1,Math.max(0,(s.z+4)/35));t+=dt
 motor.frequency.setTargetAtTime(54+a*9,ac.currentTime,.065);hum.gain.value=pause?0:.014+a*.004
 air.gain.value=.014+w*.004+a*.004;surf.gain.value=q*(.055+.039*Math.sin(t*1.3))
 if(t>call&&q>.6&&!pause){call=t+12+Math.random()*11;tone(1230,639,.49,0,.055);tone(1170,730,.38,.36,.039)}},
 visible(){if(ac){if(document.hidden)ac.suspend();else if(enabled)ac.resume()}},close(){ac?.close()}}
}
const paths={
 camera:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 settings:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h6m4 0h8 M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M13 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 mute:'M3 9h4l5-5v16l-5-5H3z M16 10l5 5m-5 0 5-5',
 sound:'M3 9h4l5-5v16l-5-5H3z M16 9q3 3 0 6m3-9q6 6 0 12',
 back:'M10 5l-7 7 7 7m-7-7h18',
 reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6',
 pin:'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13zM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 close:'M5 5l14 14M5 19 19 5',left:'M16 4l-8 8 8 8',right:'M8 4l8 8-8 8',up:'M4 16l8-8 8 8',down:'M4 8l8 8 8-8'
}
const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[n]+'"/></svg>'
async function start({env={day:1,season:1,sky:0,wind:4},enabled=false,signal,exit,motion=true,source=window.localRekikura,standalone=false}={}){
 const host=document.createElement('div');host.style.cssText='position:fixed;inset:0;z-index:2147483630;background:#83cbdd;isolation:isolate'
 const root=host.attachShadow({mode:'open'}),control=new AbortController(),opt={signal:control.signal}
 let world,raf,dead=false,sound=sounds(enabled),now,paused=false,near=null,keys={},touch={},final=false,time=0,inspect=null,timer,first=true
 const on=(o,k,fn)=>o.addEventListener(k,fn,opt)
 function quit(){if(dead)return;if(world?.state.vista)leaveView();dead=true;clearTimeout(timer);cancelAnimationFrame(raf);sound.close();control.abort();world?.dispose();host.remove();exit?.()}
 signal?.addEventListener('abort',quit,{once:true,signal:control.signal})
 document.body.append(host)
 root.innerHTML='<style>'+window.KDStyle+'</style><main><canvas id="view" tabindex="0" aria-label="神恵内村の未来をドライブ"></canvas><div id="pins"></div><div id="here" hidden>▼</div><div class="brand glass"><svg viewBox="0 0 53 42"><circle cx="31" cy="16" r="13" fill="#ffae26"/><path fill="#126091" d="M1 31 20 6l9 13 5-5 17 17-22-5-10 4z"/><path fill="white" d="m13 20 7-10 6 9-6-3z"/><path d="M3 35Q8 39 16 35T30 35T46 35" stroke="#00a2ab" stroke-width="4" fill="none" stroke-linecap="round"/></svg><div>KAMOENAI <i>DRIVE</i><small>FUTURE MAP OF KAMOENAI</small></div></div><button class="glass" id="progress" title="スポット一覧">'+icon('pin')+'<b>0</b> / 15</button><nav class="glass"><button id="cam" title="カメラ切替 C">'+icon('camera')+'</button><button id="set" title="設定・一時停止 Esc">'+icon('settings')+'</button><button id="audio" title="サウンド"></button><button id="end" aria-label="'+(standalone?'終了':'展示に戻る')+'">'+icon('back')+'<span>'+(standalone?'終了':'展示に戻る')+'</span></button></nav><button id="map" class="glass" title="全体マップ"><canvas width="560" height="360"></canvas></button><div id="meter" class="glass"><strong>0</strong> km/h <b>D</b></div><div class="drivekeys left"><button data-key="left">'+icon('left')+'</button><button data-key="right">'+icon('right')+'</button></div><div class="drivekeys right"><button data-key="down">'+icon('down')+'ブレーキ</button><button data-key="up">'+icon('up')+'アクセル</button></div><div id="hint" class="glass"><span><kbd>W A S D</kbd> 運転　<kbd>C</kbd> 視点　<kbd>R</kbd> 復帰　<kbd>Esc</kbd> 設定</span><em>横画面がおすすめです</em></div><button id="prompt" hidden></button><div id="toast" class="glass" hidden></div><div id="shade" hidden><article class="glass" role="dialog" aria-modal="true"></article></div><div id="postcard" hidden><div><b></b><span></span></div><button id="backView">運転に戻る</button></div><div id="boot">海辺の道を準備しています…</div></main>'
 const $=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)],canvas=$('#view'),panel=$('article'),prompt=$('#prompt'),layer=$('#shade')
 host.dataset.game='kamoenai'
 if(motion)host.animate([{opacity:0},{opacity:1}],{duration:420})
 try{
 let data=source?.data['./data/drive.json']||await (await fetch(window.RK?.src('./data/drive.json')||'data/drive.json',opt)).json()
 async function binary(key){
  let path='drive/'+key+'.glb';if(window.RK)return RK.binary(path,control.signal);let url=source?.assets[path]||path
  if(url.startsWith('data:')){let bytes=atob(url.split(',')[1]),buf=new Uint8Array(bytes.length);for(let i=0;i<bytes.length;i++)buf[i]=bytes.charCodeAt(i);return buf.buffer}
  const response=await fetch(url,opt);if(!response.ok)throw Error(path);return response.arrayBuffer()
 }
 let [raw,art]=await Promise.all([binary('town'),binary('exhibits')])
 if(dead)return
 world=window.KDWorld(canvas,raw,data,env,art,motion)
 let s=world.state,storage='rekikura.drive.visits.v1',seen=new Set()
 try{seen=new Set(JSON.parse(localStorage.getItem(storage)||'[]').filter(i=>data.spots.some(p=>p.id===i)))}catch{}
 let destinations=[...data.spots,...data.extra,...data.vistas],beforeView=null
 function marker(p){return typeof p.id==='string'?'☀':p.id>15?['A','B','C'][p.id-16]:String(p.id)}
 let pins=destinations.map(p=>{let el=document.createElement('button');el.className='pin';el.title=p.title;el.textContent=marker(p);if(typeof p.id==='string')el.classList.add('gold');else if(p.id>15)el.classList.add('bonus');el.onclick=()=>near===p?open(p):toast(marker(p)+'　'+p.title+'　｜　近くまで走ろう');$('#pins').append(el);return el})
 function progress(){$('#progress b').textContent=seen.size;pins.forEach((el,i)=>el.classList.toggle('done',seen.has(i+1)))}
 function toast(msg){clearTimeout(timer);$('#toast').hidden=false;$('#toast').textContent=msg;timer=setTimeout(()=>$('#toast').hidden=true,2350)}
 function release(){keys={};touch={};all('.pressed').forEach(b=>b.classList.remove('pressed'))}
 function modal(html){panel.classList.remove('study');release();paused=true;s.v=0;layer.hidden=false;panel.innerHTML='<button id="close" title="閉じる">'+icon('close')+'</button>'+html;panel.scrollTop=0;$('#close').onclick=resume;$('#close').focus({preventScroll:true})}
 function resume(){
 if(s.story){delete s.story;$('main').classList.remove('reading','arrived');panel.classList.remove('study')}
 if(final){final=false;complete();return}inspect=null;layer.hidden=true;paused=false;canvas.focus({preventScroll:true})}
 function doneBtn(text='運転に戻る'){return '<button class="primary" id="resume">'+text+'</button>'}
 function complete(){
 sound.play(true);modal('<div class="finish"><small>15 / 15　・　COMPLETE</small><h1>未来の村をひと巡り！</h1><p>海と森、家と仕事。15のアイデアの中で、君が神恵内で試してみたいのはどれかな？</p>'+doneBtn('もう少し走る')+'</div>')
 $('#resume').onclick=resume
 for(let i=0;i<52;i++){let b=document.createElement('i');b.className='confetti';b.style.cssText='left:'+Math.random()*100+'%;background:'+['#ff8654','#ffc532','#139daa','#fff'][i%4]+';animation-delay:'+Math.random()*.9+'s';layer.append(b);b.onanimationend=()=>b.remove()}
 }
 function open(p){
 if(!p||paused)return;inspect=p
 if(typeof p.id==='string'){viewAt(p);return}
 if(p.id<=15&&!seen.has(p.id)){seen.add(p.id);sound.play(false);final=seen.size===15;try{localStorage.setItem(storage,JSON.stringify([...seen]))}catch{toast('このブラウザでは訪問履歴を保存できません')}progress()}
 let link=data.links[p.id-1],pictures=p.art.split(' ')
 let artHTML=pictures.map((key,i)=>'<img alt="'+(link[0].split(' × ')[i]||link[0])+'の原画">').join('')
 modal('<header><b>'+marker(p)+'</b><small>'+p.theme+'</small></header><h1>'+p.title+'</h1><div class="idea">未来の構想</div><p>'+p.text+'</p><aside><div class="art">'+artHTML+'</div><div class="term"><b>'+link[0]+'</b><p>'+link[1]+'</p></div></aside><footer>FUTURE MAP OF KAMOENAI　原画 2ページより</footer>'+doneBtn())
 panel.classList.add('study')
 all('article .art img').forEach((el,i)=>{let path='drive/cards/'+pictures[i]+'.png';el.src=source?.assets[path]||window.RK?.src(path)||path})
 s.story=p;$('main').classList.add('reading')
 if(!motion)$('main').classList.add('arrived')
 $('#resume').onclick=resume
 }
 function viewAt(v){
 beforeView={day:env.day,sky:env.sky}
 release();s.v=0;s.vista=v;s.mode=3;s.zoom=1
 Object.assign(s,{x:v.x,z:v.z,yaw:v.yaw})
 env.day=2;env.sky=0;env.sunAngle=v.dir;world.sunset();world.refresh();resume()
 $('#postcard').hidden=false;$('#postcard b').textContent=v.title;$('#postcard span').textContent=v.caption
 $('main').classList.add('photo')
 }
 function leaveView(){if(!s.vista)return;delete s.vista;delete env.sunAngle;Object.assign(env,beforeView);s.mode=0;release();world.refresh();$('main').classList.remove('photo');$('#postcard').hidden=true;canvas.focus()}
 $('#backView').onclick=leaveView
 function chooseView(){modal('<small>SUNSET　/　夕日の名所</small><h1>どこで夕日を見る？</h1>'+data.vistas.map((v,i)=>'<button class="scenic" data-view="'+i+'">☀　'+v.title+'　›</button>').join('')+'<p>車ごと移動して、晴れた日の夕方を鑑賞します。運転に戻ると元の時間帯・天気に戻ります。</p>'+doneBtn());all('[data-view]').forEach(b=>b.onclick=()=>viewAt(data.vistas[+b.dataset.view]));$('#resume').onclick=resume}

 function list(){modal('<small>FUTURE MAP　/　'+seen.size+' of 15</small><h1>スポット一覧</h1>'+destinations.map((p,i)=>'<button data-spot="'+(i+1)+'" class="row"><b>'+(seen.has(p.id)?'✓':marker(p))+'</b>'+p.title+'</button>').join('')+doneBtn())
 all('[data-spot]').forEach(b=>b.onclick=()=>{resume();s.mode=2;let id=+b.dataset.spot;pins[id-1].animate([{scale:1},{scale:1.6},{scale:1}],{duration:750,iterations:4});toast(marker(destinations[id-1])+'　'+destinations[id-1].title)})
 $('#resume').onclick=resume}
 function settings(){
 let opts=[['day','時間帯','朝 昼 夕方 夜'],['season','季節','春 夏 秋 冬'],['sky','天候','晴れ 曇り 雨 雪']]
 modal('<small>KAMOENAI DRIVE</small><h1>ドライブ設定</h1>'+opts.map(([key,title,items])=>'<section>'+title+'<div>'+items.split(' ').map((v,i)=>'<button data-env="'+key+'" value="'+i+'" class="'+(env[key]===i?'active':'')+'">'+v+'</button>').join('')+'</div></section>').join('')+'<section>風速<input type="range" aria-label="風速" min="0" max="16" value="'+env.wind+'"><output>'+env.wind+' m/s</output></section><div class="pair"><button id="sunset">夕日を見る</button><button id="reset">'+icon('reset')+'車を戻す</button></div><details><summary>操作方法</summary><p>W／↑ 加速　S／↓ ブレーキ・後退<br>A D／← → 旋回　Space ハンドブレーキ<br>E スポットを読む　C 視点　R 復帰<br>ホイールで拡大・縮小　Esc 設定・戻る<br>タッチでは左右とペダルを同時に押せます。番号に近づいて案内をタップ。全体図は左下の地図から開きます。</p></details>'+doneBtn())
 all('[data-env]').forEach(b=>b.onclick=()=>{let k=b.dataset.env;env[k]=+b.value;all('[data-env="'+k+'"]').forEach(o=>o.classList.toggle('active',o===b));world.refresh()})
 $('input').oninput=e=>{env.wind=+e.target.value;$('output').textContent=env.wind+' m/s';world.refresh()}
 $('#sunset').onclick=chooseView;
 $('#reset').onclick=()=>{world.reset();resume()};$('#resume').onclick=resume
 }
 function cam(){s.mode=(s.mode+1)%4;s.zoom=1;toast(['俯瞰','後方から追従','全体マップ','海を望む視点'][s.mode])}
 function audioIcon(){$('#audio').innerHTML=icon(sound.enabled?'sound':'mute');$('#audio').setAttribute('aria-pressed',sound.enabled)}
 audioIcon();progress()
 $('#cam').onclick=cam;$('#progress').onclick=list;$('#map').onclick=()=>{s.mode=s.mode===2?0:2};$('#audio').onclick=()=>{sound.set(!sound.enabled);audioIcon();toast(sound.enabled?'サウンド ON':'サウンド OFF')};$('#set').onclick=settings;$('#end').onclick=quit;prompt.onclick=()=>open(near)
 layer.onclick=e=>{if(e.target===layer)resume()}
 const codes={KeyW:'up',ArrowUp:'up',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyS:'down',ArrowDown:'down',Space:'stop'}
 function handle(e){
 if(e.code==='Tab'&&e.type==='keydown'){
  let v=all(paused?'article button,article input,article summary':'main>button, nav button').filter(b=>b.getClientRects().length)
  let i=v.indexOf(root.activeElement)
  if(v.length){v[(i+(e.shiftKey?-1:1)+v.length)%v.length].focus();e.preventDefault()}return
 }
 
 let k=e.code;if(s.vista){if(['Escape','KeyE','KeyC','Enter'].includes(k)&&e.type==='keydown'&&!e.repeat)leaveView();e.preventDefault();e.stopImmediatePropagation();return}if(k==='Escape'){e.stopImmediatePropagation();e.preventDefault();if(e.type==='keydown'&&!e.repeat)paused?resume():settings();return}
 if(paused)return
 if(!codes[k]&&!['KeyC','KeyE','KeyR'].includes(k))return
 e.stopImmediatePropagation();e.preventDefault()
 if(codes[k])keys[codes[k]]=e.type==='keydown'
 else if(e.type==='keydown'&&!e.repeat){if(k==='KeyC')cam();if(k==='KeyE')open(near);if(k==='KeyR'){world.reset();release();toast('港のスタート地点に戻りました')}}
 }
 for(let k of ['keydown','keyup'])window.addEventListener(k,handle,{...opt,capture:true})
 on(window,'blur',release);on(document,'visibilitychange',()=>{release();sound.visible();if(document.hidden&&!paused&&!s.vista)settings();cancelAnimationFrame(raf);if(!document.hidden){now=performance.now();raf=requestAnimationFrame(frame)}})
 on(window,'resize',world.resize)
 on(canvas,'wheel',e=>{e.preventDefault();if(paused||s.vista)return;s.zoom=Math.max(.55,Math.min(2.1,s.zoom*Math.exp(e.deltaY*.001)))})
 all('[data-key]').forEach(b=>{
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touch[e.pointerId]=b.dataset.key;b.classList.add('pressed')}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{delete touch[e.pointerId];b.classList.remove('pressed')}
 })
 let lastX,lastZ,lastYaw,lastCount=-1
 const speedLabel=$('#meter strong'),gearLabel=$('#meter b')
 function mini(){
 if(s.x===lastX&&s.z===lastZ&&s.yaw===lastYaw&&seen.size===lastCount)return
 lastX=s.x;lastZ=s.z;lastYaw=s.yaw;lastCount=seen.size
 let c=$('#map canvas').getContext('2d');c.fillStyle='#3897b4';c.fillRect(0,0,560,360);c.save()
 let scale=2.16;c.translate(242,193);c.scale(scale,scale);c.drawImage(world.mini,-150,-100,300,200)
 for(let [z,x] of data.bridges){c.fillStyle='#fff9d5';c.fillRect(x-10,z-2.5,20,5)}
 for(let p of destinations){c.beginPath();c.arc(p.x,p.z,typeof p.id==='string'?5.6:3.4,0,Math.PI*2);c.strokeStyle='#fff';c.lineWidth=1.25;c.fillStyle=typeof p.id==='string'?'#ee6934':p.id>15?'#2e67ae':seen.has(p.id)?'#119289':'#ff9325';c.fill();c.stroke()}
 c.translate(s.x,s.z);c.rotate(-s.yaw);c.beginPath();c.moveTo(0,-11);c.lineTo(-8,8);c.lineTo(0,5);c.lineTo(8,8);c.closePath();c.fillStyle='#10365e';c.strokeStyle='#fff';c.lineWidth=2;c.fill();c.stroke();c.restore()
 }
 function frame(ts){
 if(dead)return
 let dt=Math.min(.125,Math.max(0,(ts-now)/1000));now=ts;time+=dt
 let input={...keys};Object.values(touch).forEach(k=>input[k]=true)
 world.frame(dt,s.vista?{}:input,paused,motion?Math.pow(Math.max(0,1-time/1.15),3):0)
 if(first){first=false;$('#boot').remove()}
 sound.update(dt,s,env.wind,paused)
 if(s.story){if(s.approached)$('main').classList.add('arrived');raf=requestAnimationFrame(frame);return}
 let old=near,best=Infinity;near=null
 let W=innerWidth,H=innerHeight,wide=s.mode===2
 destinations.forEach((p,i)=>{
 let d=Math.hypot(p.x-s.x,p.z-s.z),point=world.project(p.x,wide?6:p.height?p.height+.89:3.54,p.z),b=pins[i]
 if(d<(p.scale?11.35:8.35)&&d<best){near=p;best=d}
 b.hidden=point.z>1||point.z< -1||Math.abs(point.x)>.97||Math.abs(point.y)>.91||(!wide&&d>50)||(s.mode===3&&d>12)
 if(!b.hidden){b.style.left=(point.x+1)*W*.5+'px';b.style.top=(1-point.y)*H*.5+'px';b.classList.toggle('tiny',wide||d>28)}
 })
 let here=$('#here');here.hidden=!wide
 if(wide){let v=world.project(s.x,3,s.z);here.style.left=(v.x+1)*W*.5+'px';here.style.top=(1-v.y)*H*.5+'px'}
 if(near!==old){prompt.hidden=!near;if(near)prompt.innerHTML='<b>'+marker(near)+'</b><span>'+near.title+'</span><kbd>E</kbd> '+(typeof near.id==='string'?'眺める':'説明を読む')}
 $('#hint').hidden=!!s.mode||!!near||time>8||Math.abs(s.v)>1.2
 const speed=String(Math.round(Math.abs(s.v)*3.6)),gear=s.v<-.05?'R':'D'
 if(speedLabel.textContent!==speed)speedLabel.textContent=speed
 if(gearLabel.textContent!==gear)gearLabel.textContent=gear
 mini();raf=requestAnimationFrame(frame)
 }
 now=performance.now();frame(now);canvas.focus({preventScroll:true})
 }catch(e){if(!dead){console.error(e);$('#boot').textContent='3Dを開けませんでした。WebGL 2 を有効にしてください。';$('#boot').onclick=quit}}
 return quit
}
window.KamoenaiDrive={start}
})()
