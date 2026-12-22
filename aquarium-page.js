function installAquarium(modules,assets){
 const T=window.THREE,dir='facilities/aquarium/',src=p=>assets[dir+p]||dir+p
 async function geometry(signal){
  const bytes=await RK.binary(dir+'fauna.glb',signal)
  const len=new DataView(bytes).getUint32(12,true),d=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,len)))
  function read(i,idx=false){let a=d.accessors[i],off=d.bufferViews[a.bufferView].byteOffset+28+len
   return new T.BufferAttribute(idx?new Uint32Array(bytes,off,a.count):new Float32Array(bytes,off,a.count*3),idx?1:3)}
  let bank={}
  for(let n of d.nodes){
   let p=d.meshes[n.mesh].primitives[0],a=p.attributes,g=new T.BufferGeometry()
   const index=read(p.indices,true)
   // Reserve the fixed primitive restart sentinel. No position/colour quantization.
   g.setIndex(d.accessors[a.POSITION].count<65536?new T.Uint16BufferAttribute(index.array,1):index)
   g.setAttribute('position',read(a.POSITION));g.setAttribute('normal',read(a.NORMAL));g.setAttribute('color',read(a.COLOR_0));bank[n.name]=g
  }return bank
 }
 async function mount({root,signal,audio,motion,settings,facility,remembered,previous}){
 const [db,bank]=await Promise.all([modules['shared/data.js'].request('./data/aquarium.json',signal),geometry(signal)])
 if(signal.aborted)return
 const {tanks,species,stories,sources}=db,keys=Object.keys(species),saveKey='rekikura.aquarium.discoveries.1'
 const el=(p,c='',s='',tag='div')=>{let a=document.createElement(tag);a.className=c;a.textContent=s;p.append(a);return a}
 const btn=(p,s,fn,c='')=>{let a=el(p,c,s,'button');a.onclick=fn;return a}
 const link=(p,s,url)=>{let a=el(p,'aqLink',s+' ↗','a');a.href=url;if(url.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer'}else a.onclick=()=>remembered.resume=k;return a}
 const listen=(p,n,f)=>p.addEventListener(n,f,{signal})
 const app=el(root,'aq'),view=el(app,'aqView'),stage=el(view,'aqStage'),cn=el(stage,'aqOcean','','canvas'),hall=el(stage,'aqHall'),cast=el(hall,'aqCast','','canvas'),ctx=cast.getContext('2d')
 const controls=el(app,'aqUI'),dock=el(controls,'aqDock'),bar=el(controls,'aqBar'),note=el(controls,'aqNote'),panel=el(controls,'aqPanel')
 let k=-1,time=0,started=0,last=0,raf=0,dirty=true,closed=false,current='',selected=0,worldW,worldH,rects,auto=true,busy=false,idleTimer,discovered=[],stored=true
 const state={mode:'',follow:-1,step:0,bare:false,auto:false,still:false,guide:''}
 let small=matchMedia('(max-width:810px)').matches||navigator.hardwareConcurrency<=4
 try{discovered=JSON.parse(localStorage.getItem(saveKey)||'[]').filter(q=>keys.includes(q))}catch{stored=false}
 function persist(){try{localStorage.setItem(saveKey,JSON.stringify(discovered))}catch{stored=false}}
 let sea
 try{sea=createSea(T,cn,bank,small)}catch(e){console.error(e);el(app,'aqAlert','水槽を表示するには WebGL 2 が必要です。ブラウザのグラフィック設定をご確認ください。');return}
 const sprite=new Image();sprite.onload=()=>dirty=true;sprite.src=src('p.webp')
 cast.width=1920;cast.height=1080
 // Project the curved glazing into the render from the same eye as lagoon.py.
 // Descriptors contain the side sign and the dimensions of the glass in metres.
 const panes=[[0,9.94,6.02,3.59,.48],[-1,3.39,4.52,3.32,.34],[1,3.39,4.52,3.32,.34]]
 function project([side,width,height,centerZ,r],u,z){
  const angle=55*Math.PI/180,run=u+width/2
  const x=side?side*(5.63+Math.cos(angle)*run):u
  const y=side?-Math.sin(angle)*run:0,scale=16/(16+y)
  return [.5+x*scale/20,.5+(2.32-z-centerZ)*scale/11.25]
 }
 const windows=panes.map(pane=>{
  const [side,w,h,z,r]=pane,poly=[]
  for(let i=0;i<4;i++)for(let j=0;j<=18;j++){
   const theta=(i+j/18)*Math.PI/2
   poly.push(project(pane,(i===0||i===3?1:-1)*(w*.5-r)+r*Math.cos(theta),
      (i<2?1:-1)*(h*.5-r)+r*Math.sin(theta)))
  }
  const [ax,ay]=project(pane,-w/2,h/2),[bx,by]=project(pane,w/2,h/2)
  const bottom=project(pane,w/2,-h/2)[1]
  return {poly,x:Math.min(ax,bx),y:Math.min(ay,by),w:Math.abs(ax-bx),h:bottom-Math.min(ay,by)}
 })
 const signs=[.5,.2055,.7815]
 const NS='http://www.w3.org/2000/svg',svgFrame=document.createElementNS(NS,'svg')
 svgFrame.setAttribute('viewBox','0 0 1280 720');svgFrame.setAttribute('preserveAspectRatio','none')
 svgFrame.setAttribute('aria-hidden','true');svgFrame.classList.add('aqRims');hall.prepend(svgFrame)
 windows.forEach(({poly,x,y,w,h},i)=>{
  const a=btn(hall,'',()=>move(i),'aqWindow')
  a.setAttribute('aria-label',tanks[i][0])
  a.style.cssText='left:'+100*x+'%;top:'+100*y+'%;width:'+100*w+'%;height:'+100*h+'%'
  a.style.clipPath='polygon('+poly.map(([X,Y])=>(X-x)*100/w+'% '+(Y-y)*100/h+'%').join(',')+')'
  const rim=document.createElementNS(NS,'path')
  rim.setAttribute('d','M'+poly.map(([X,Y])=>X*1280+' '+Y).join('L')+'Z');svgFrame.append(rim)
  let lab=btn(hall,'',()=>move(i),'aqLabel');lab.style.left=signs[i]*100+'%'
  el(lab,'','0'+(i+1)+'   /   '+tanks[i][2],'small');el(lab,'',tanks[i][0],'strong')
  for(let item of [a,lab]){
   item.onpointerenter=item.onfocus=()=>rim.classList.add('glow')
   item.onpointerleave=item.onblur=()=>rim.classList.remove('glow')
  }
 })
 let earlier=-1
 function guests(){
  const frame=Math.floor(time*6)%60
  if(!dirty&&earlier===frame)return
  earlier=frame;ctx.clearRect(0,0,1920,1080)
  if(sprite.naturalWidth){
   ;[148,576,656,1222,1488].forEach((x,j)=>ctx.drawImage(sprite,frame%5*1060+j*212,Math.floor(frame/5)*276,212,276,x,578,212,276))
  }
 }
 let bgName=''
 function layout(){
  let w=app.clientWidth,h=app.clientHeight,wide=k===-1
  // Always fit all three windows. On tall screens the extra ceiling and floor fill the view.
  worldW=w;worldH=wide?Math.min(h,Math.max(w*9/16,Math.min(w*.69,h*.70))):h
  if(wide&&w/h>2)worldH=h
  const overscan=wide&&h>worldH+.1
  const bg=wide?(overscan?'tall.webp':'evening.webp'):''
  if(bg!==bgName){bgName=bg;view.style.backgroundImage=bg?'url("'+src(bg)+'")':'none'}
  const bh=overscan?worldH*8/3:worldH
  view.style.backgroundSize='100% '+bh+'px'
  view.style.maskImage=bh<h?'linear-gradient(transparent '+((h-bh)/2)+'px,black '+((h-bh)/2+56)+'px,black '+((h+bh)/2-49)+'px,transparent '+((h+bh)/2)+'px)':'none'
  stage.style.width=worldW+'px';stage.style.height=worldH+'px';stage.style.top=(h-worldH)/2+'px'
  stage.style.setProperty('--unit',worldW/1280+'px')
  rects=wide?windows.map(({x,y,w,h},j)=>[x*worldW,y*worldH,w*worldW,h*worldH,j]):[[0,0,w,h,k]]
  if(wide){
   const path=windows.map(({poly})=>'M'+poly.map(([x,y])=>x*worldW+' '+y*worldH).join('L')+'Z').join(' ')
   cn.style.clipPath='path("'+path+'")'
  }else cn.style.clipPath='none'
  dirty=true
 }
 let ambience=null,fa=0,desired='',activated=navigator.userActivation?.hasBeenActive||false
 function sound(){
  let n=k===1&&!(state.mode==='life'&&state.step===3)?'stream':'deep'
  desired=activated&&settings.value.sfx&&!document.hidden&&!closed?n:''
  if(fa)return
  function fade(){
   fa=0
   if(ambience&&ambience.track!==desired){
    ambience.volume=Math.max(0,ambience.volume-.013)
    if(!ambience.volume){ambience.pause();ambience.removeAttribute('src');ambience.load();ambience=null}
   }else if(desired){
    if(!ambience){ambience=new Audio(src(desired+'.wav'));ambience.track=desired;ambience.volume=0;ambience.loop=true;ambience.play().catch(()=>{})}
    ambience.volume=Math.min(.26,ambience.volume+.009)
    if(ambience.volume>=.26)return
   }else return
   fa=requestAnimationFrame(fade)
  }fade()
 }
 function silence(){
  cancelAnimationFrame(fa);fa=0;desired=''
  if(ambience){ambience.pause();ambience.removeAttribute('src');ambience.load();ambience=null}
 }
 listen(document,'visibilitychange',()=>{
  cancelAnimationFrame(raf);dirty=true
  if(document.hidden)silence()
  else{sound();last=0;raf=requestAnimationFrame(update)}
 })
 listen(window,'pointerdown',()=>{if(!activated||ambience?.paused){activated=true;if(ambience?.paused)ambience=null;sound()}})
 listen(app,'click',e=>{if(e.target.closest('button'))audio.effect('drop')})
 settings.onChange(()=>{sound();dirty=true},{signal})
 motion.onChange(()=>{dirty=true;app.classList.toggle('frozen',!motion.enabled)},{signal})
 // Do not add another redundant frame behind two *unfinished* GPU frames.
 // This is not a timer or an fps setting. UI, resize and mode changes bypass it.
 // Advance the simulation clock even while the GPU is catching up.
 const gl=cn.getContext('webgl2'),pending=[]
 function saturated(){
  while(pending.length){
   const fence=pending[0]
   if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)break
   gl.deleteSync(pending.shift())
  }
  return pending.length>=2
 }
 function update(now){
  if(closed)return
  raf=requestAnimationFrame(update)
  if(document.hidden||(!dirty&&(!motion.enabled||now-last<(small?32:15))))return
  if(motion.enabled&&last)time+=Math.min(.14,(now-last)/1000)
  last=now;state.still=!motion.enabled;if(state.auto)state.autoTime=(state.autoTime||0)+Math.min(.1,(now-(state.autoLast||now))/1000);state.autoLast=now
  if(saturated()&&!dirty){
   // Continue updating camera easing and swimming while earlier draws finish.
   sea.advance(rects,time,state,time-started)
   if(k===-1)guests()
   return
  }
  sea.draw(worldW,worldH,rects,time,state,time-started)
  if(motion.enabled){
   const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
   if(fence)pending.push(fence)
  }
  if(k===-1)guests()
  dirty=false
 }
 function clearMode(){Object.assign(state,{mode:'',guide:'',follow:-1,step:0,bare:false,auto:false});dirty=true;note.hidden=true;sound()}
 async function move(i){
  if(busy)return;busy=true
  hidePanel()
  if(i>=0&&k<0){
   let [x,y,w,h]=rects[i],cx=x+w*.5-view.scrollLeft,cy=y+h*.5+stage.offsetTop,dx=app.clientWidth/2-cx,dy=app.clientHeight/2-cy
   let scale=Math.max(app.clientWidth/w,app.clientHeight/h)
   view.style.transformOrigin=cx+'px '+cy+'px'
   await motion.play(view,[{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')',opacity:.25}],{duration:710,easing:'cubic-bezier(.58,.07,.22,1)'},signal)
  }
  if(closed)return
  k=i;clearMode();hall.hidden=k>=0;app.classList.toggle('inside',k>=0);layout();menu();busy=false
  void motion.play(view,[{opacity:.32},{opacity:1}],{duration:380},signal)
 }
 function closeup(mode){
  hidePanel();clearMode();state.mode=mode;started=time;sound();menu()
 }
 const svg='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg>'
 function menu(){
  dock.replaceChildren();bar.replaceChildren();note.replaceChildren();note.hidden=true
  let book=btn(dock,'',guide,'aqBook');book.innerHTML=svg+' 生き物図鑑 <b>'+discovered.length+' / '+keys.length+'</b>'
  if(k<0){
   let nav=el(bar,'aqMini');[1,0,2].forEach((j,a)=>btn(nav,['古宇川','神恵内湾','赤石'][a],()=>move(j)));return
  }
  btn(dock,'‹　館内へ',()=>move(-1),'aqBack')
  if(state.mode==='watch'){
   dock.replaceChildren();btn(bar,auto?'自動移動を停止':'自動移動を再開',()=>{auto=!auto;state.auto=auto;menu()}).disabled=!motion.enabled
   btn(bar,'鑑賞を終える',exitWatch,'aqPri');return
  }
  if(state.mode){
   let mode=state.mode,j=state.step,life=mode==='life'
   note.hidden=false
   el(note,'aqOver',(life?'サケの一生　0'+(j+1)+' / 06':tanks[k][0])+'　・　再現CG')
   if(mode==='track'){note.hidden=true;btn(bar,'追跡を終える',()=>closeup(''));return}
   const [label,title,desc,more,refs]=life?['',...db.life[j],'',[7,14]]:stories[mode]
   el(note,'',title,'h3');el(note,'',desc,'p');if(more)el(note,'',more,'p')
   if(mode==='change')btn(note,state.bare?'豊かな藻場に戻す':'磯焼けの海底を見る',()=>{state.bare=!state.bare;dirty=true;menu()},'aqPri')
   if(k===0)for(let a of ['spawn','shore','eggs'])if(a!==mode)btn(note,stories[a][0],()=>closeup(a))
   if(k===2)link(note,'博物館でブルーカーボンを見る','#/museum?fromSea=carbon')
   refsBlock(note,refs)
   if(life){
    if(j)btn(bar,'‹ 前へ',()=>{state.step--;dirty=true;sound();menu()})
    btn(bar,j===5?'もう一度':'次へ ›',()=>{state.step=(j+1)%6;dirty=true;sound();menu()},'aqPri')
   }
   btn(bar,'水槽に戻る',()=>closeup(''));return
  }
  btn(bar,'生き物を選ぶ',choose)
  const prime=['spawn','life','forest'][k]
  btn(bar,k===1?'サケの一生を見る':stories[prime][0],()=>closeup(prime),'aqPri')
  btn(bar,'展示ガイド',more)
  btn(bar,'鑑賞モード',watch)
 }
 function refsBlock(p,refs){
  let details=el(p,'aqRef','','details');el(details,'','出典・記録を見る','summary')
  refs.forEach(j=>link(details,...sources[j]))
 }
 let stopModel=null
 function hidePanel(){if(stopModel)stopModel();stopModel=null;panel.replaceChildren();panel.hidden=true;current='';app.classList.remove('panelOpen')}
 function sheet(label,title){
  hidePanel();current=title;panel.hidden=false;app.classList.add('panelOpen');panel.scrollTop=0
  let b=btn(panel,'×',hidePanel,'aqX');b.setAttribute('aria-label','閉じる')
  el(panel,'aqOver',label);el(panel,'',title,'h2')
 }
 function choose(){
  sheet('水槽の中から探す',tanks[k][0])
  for(let id of tanks[k][3])btn(panel,species[id].name+(discovered.includes(id)?'　✓':'　›'),()=>inspect(id,0,true),'aqRow')
  if(k===2)el(panel,'','岩陰に見えるのは、だれの腕でしょう。北海道の海の参考種を含みます。','p')
 }
 function more(){
  sheet(tanks[k][0]+'　／　再現CG',tanks[k][1])
  let list=[['spawn','shore','eggs'],['life','compare','release','farm','village'],['forest','change','protect']][k]
  for(let a of list)btn(panel,(a==='life'?'サケの一生を見る':stories[a][0])+'　›',()=>closeup(a),'aqRow')
  if(k===0){
   el(panel,'aqOver','レキクラの記録');link(panel,'ニシン漁の話を聞く','#/cinema/nishin')
   el(panel,'','映画館「ニシンで栄えた神恵内村」五十嵐 浩二さん。昔の漁についての聞き書きです。','p')
   link(panel,'博物館｜ニシン漁の木造船','#/museum?fromSea=boat');link(panel,'博物館｜袋澗（ふくろま）','#/museum?fromSea=inlet')
  }
  if(k===1)btn(panel,'サケの生態　›',()=>inspect('salmon',0,true),'aqRow')
  if(k===2)link(panel,'博物館｜FUTURE MAP OF KAMOENAI・ブルーカーボン','#/museum?fromSea=carbon')
 }
 let preview,scene,camera,model,mat,thumb={}
 function pose(id,x,y,z){
  if(!preview){
   preview=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
   preview.setSize(636,384,false);scene=new T.Scene();camera=new T.PerspectiveCamera(35,636/384,.05,15);camera.position.z=2.04
   mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:21})
   model=new T.Mesh(bank.herring,mat);scene.add(model,new T.HemisphereLight(0xffffff,0x779abd,1.8))
   let sun=new T.DirectionalLight(0xffefc9,2.06);sun.position.set(-3,6,4);scene.add(sun)
   let rim=new T.DirectionalLight(0x71defe,2.9);rim.position.set(1,2,-4);scene.add(rim)
  }
  model.geometry=bank[id];model.rotation.set(x,y,0,'XYZ');model.scale.setScalar(z);preview.render(scene,camera)
 }
 const startPitch=id=>['star','crab'].includes(id)?1.13:.18
 function guide(){
  sheet('神恵内の海を、のぞいてみよう。','神恵内の生き物図鑑')
  el(panel,'',discovered.length===keys.length?'すべての生き物と出会いました。':discovered.length+' / '+keys.length+' 種を発見。水槽か名前の一覧から探せます。','p')
  let grid=el(panel,'aqGrid')
  keys.forEach(id=>{
   let seen=discovered.includes(id),j=tanks.findIndex(t=>t[3].includes(id))
   let b=btn(grid,'',()=>{if(seen)inspect(id,0,false);else{hidePanel();if(k===j){closeup('');choose()}else move(j)}},seen?'':'unknown')
   if(!thumb[id]){pose(id,startPitch(id),-.34,id==='kelp'?1:1.37);thumb[id]=preview.domElement.toDataURL('image/png')}
   el(b,'','','img').src=thumb[id];el(b,'',seen?species[id].name:['神恵内湾','古宇川','赤石'][j]+'で探す','span')
  })
  if(!stored)el(panel,'','保存できないため、この画面を開いている間だけ記録します。','p')
  let reset=btn(panel,'発見状況をリセット',()=>{reset.hidden=true;let c=el(panel,'','この端末の発見記録を消しますか？');btn(c,'消す',()=>{discovered=[];persist();menu();guide()});btn(c,'やめる',guide);c.scrollIntoView({block:'nearest'})},'aqReset')
 }
 function inspect(id,index,found){
  let rec=species[id],first=found&&!discovered.includes(id)
  if(first){discovered.push(id);persist();menu()}
  sheet(first?'新しく図鑑に登録しました':rec.kana,rec.name)
  if(first)el(panel,'',rec.kana,'small')
  let rot=startPitch(id),yaw=-.24,z=id==='kelp'?1:1.39,pointers=new Map(),dist=0,kind=id
  const render=()=>pose(kind,rot,yaw,z)
  render();let surface=el(panel,'aqModel');surface.append(preview.domElement);surface.title='ドラッグで回転、ホイールやピンチで拡大';el(surface,'aqDrag','ドラッグで回転')
  function zoom(a){z=Math.min(3.7,Math.max(.51,z*a));render()}
  surface.onpointerdown=e=>{surface.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);surface.querySelector('.aqDrag').hidden=true;dist=0}
  surface.onpointermove=e=>{
   let p=pointers.get(e.pointerId);if(!p)return;pointers.set(e.pointerId,e)
   if(pointers.size===2){let [a,b]=pointers.values(),n=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(dist)zoom(n/dist);dist=n}
   else{rot+=(e.clientY-p.clientY)*.013;yaw+=(e.clientX-p.clientX)*.014;render()}
  }
  surface.onpointercancel=surface.onpointerup=e=>pointers.delete(e.pointerId)
  surface.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015))}
  let tools=el(panel,'aqTools');btn(tools,'−',()=>zoom(.8));btn(tools,'初期位置',()=>{rot=startPitch(id);yaw=-.24;z=id==='kelp'?1:1.39;render()});btn(tools,'＋',()=>zoom(1.25))
  if(id==='salmon')btn(tools,'稚魚／成魚',()=>{kind=kind==='fry'?id:'fry';render()})
  if(k===0&&id==='herring')btn(panel,'このニシンを追いかける',()=>{closeup('track');state.follow=index;dirty=true},'aqPri')
  if(k===2&&['star','crab','octopus','urchin'].includes(id))btn(panel,'岩場で観察する',()=>{closeup('');state.guide=id;dirty=true;btn(bar,'引いて見る',()=>closeup(''))},'aqPri')
  el(panel,'',rec.life,'p')
  for(let [field,label] of Object.entries({size:'大きさ',habitat:'すむ場所',food:'食べ物',local:'神恵内との関係',fishery:'漁と食文化',fact:'豆知識'})){el(panel,'aqOver',label);el(panel,'',rec[field],'p')}
  refsBlock(panel,rec.refs);btn(panel,'図鑑を開く',guide,'aqRow')
 }
 function wake(){
  if(state.mode!=='watch')return
  app.classList.remove('quiet');clearTimeout(idleTimer)
  idleTimer=setTimeout(()=>{if(state.mode==='watch'&&!document.querySelector('#overlay').open)app.classList.add('quiet')},3000)
 }
 function watch(){
  closeup('watch');state.auto=auto;audio.move(null);app.classList.add('watching','quiet');dirty=true
 }
 function exitWatch(){
  clearTimeout(idleTimer);app.classList.remove('watching','quiet');audio.move(facility.bgm);closeup('')
 }
 listen(app,'pointermove',wake)
 listen(cn,'click',e=>{
  if(k<0||busy)return
  if(state.mode==='watch'){wake();return}
  if(current){hidePanel();return}
  if(state.mode==='shore')return
  let r=cn.getBoundingClientRect(),h=sea.hit(k,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
  if(h)inspect(h[0],h[1],true)
 })
 listen(window,'keydown',e=>{
  if(document.querySelector('#overlay').open)return
  if(state.mode==='watch')wake()
  if(e.key!=='Escape')return
  if(current)hidePanel();else if(state.mode==='watch')exitWatch();else if(state.mode||state.guide)closeup('');else if(k>=0)move(-1)
 })
 let obs=new ResizeObserver(layout);obs.observe(app)
 signal.addEventListener('abort',()=>{closed=true;clearTimeout(idleTimer);obs.disconnect();cancelAnimationFrame(raf);silence();sprite.onload=null;cast.width=cast.height=0;for(const fence of pending)gl.deleteSync(fence);pending.length=0;sea.dispose();mat?.dispose();if(preview){const gl=preview.getContext();preview.dispose();retireAquariumGL(gl)}},{once:true})
 app.classList.toggle('frozen',!motion.enabled);panel.hidden=true;sound();menu();layout();update(performance.now())
 if(previous==='entrance')delete remembered.resume
 if(remembered.resume!==undefined){let j=remembered.resume;delete remembered.resume;move(j)}
 }
 modules['facilities/aquarium/page.js']={mount}
}