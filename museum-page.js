function installMuseum(modules,assets){
 const {request}=modules['shared/data.js'],dir='facilities/museum/',file=n=>assets[dir+n]||dir+n
 const T=window.THREE, V=(...a)=>new T.Vector3(...a),clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
 // Read the bundled uncompressed GLBs. Each named node owns one coloured mesh.
 async function readModel(id,signal,climate){
  if(id==='future'){
   const [,town,art,data]=await Promise.all([RK.village(),RK.binary('drive/town.glb',signal),RK.binary('drive/exhibits.glb',signal),request('./data/drive.json',signal)])
   signal.throwIfAborted?.()
   return window.KDDiorama(town,art,data,climate)
  }
  const raw=await RK.binary(dir+id+'.glb',signal)
  const data=new DataView(raw),len=data.getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,len))),root=new T.Group()
  for(let node of doc.nodes){
   const geom=new T.BufferGeometry(),attrs=doc.meshes[node.mesh].primitives[0].attributes
   for(let [name,index] of Object.entries(attrs)){
    let a=doc.accessors[index],v=doc.bufferViews[a.bufferView]
    geom.setAttribute({POSITION:'position',COLOR_0:'color',NORMAL:'normal'}[name],new T.BufferAttribute(new Float32Array(raw,28+len+v.byteOffset,a.count*3),3))
   }
   const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.78})
   if(node.name==='water'||id==='boat'&&/hull|deck|stern|stem/.test(node.name)){
    const wet=node.name==='water',moment={value:0}
    m.userData.moment=moment
    m.customProgramCacheKey=()=>wet?'ripple':'timber'
    m.onBeforeCompile=shader=>{
     shader.uniforms.moment=moment
     shader.vertexShader='varying vec3 pointRK;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npointRK=position;')
     const tint=wet?`
      vec2 p=pointRK.xz;
      float f=p.y*29.+3.*sin(p.x*4.+moment*.65)+1.6*sin(11.*p.y+3.*p.x-moment);
      float q=sin(f+moment*2.)+sin(4.*p.x-17.*p.y+moment*1.6);
      diffuseColor.rgb*=.945+.052*q+.103*sin(p.y*1.5+p.x*.8+moment*.6);
      diffuseColor.rgb+=vec3(.30,.32,.35)*smoothstep(1.83,2.,q);`:`
      vec3 p=pointRK;
      float f=268.*(p.y-.67*pow(abs(p.x)*.251,4.))+4.*sin(p.x*2.8+p.y*28.)+sin(p.x*5.+p.z*13.);
      diffuseColor.rgb*=.971+.056*sin(f)+.029*sin(f*2.34)+.04*cos(p.z*76.+p.x*.54);`
     shader.fragmentShader='varying vec3 pointRK;uniform float moment;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+tint)
    }
   }
   const o=new T.Mesh(geom,m);o.name=node.name;o.position.fromArray(node.translation);o.castShadow=o.receiveShadow=true
   if(o.name==='water'){m.transparent=true;m.opacity=.8;m.depthWrite=false;o.castShadow=false;m.roughness=.29}
   if(o.name==='ripples'||o.name==='net'||o.name.startsWith('cloud'))o.castShadow=false

   if(id==='boat'||/^(static|trees|windows|lamps|breakwater|net)$/.test(o.name)){
    o.updateMatrix();o.matrixAutoUpdate=false
   }
   root.add(o)
  }
  return root
 }
 async function mount({root,signal,settings,audio,motion,facility}){
  const [{exhibits:db},timeline,positions]=await Promise.all(['exhibits','timeline','guests'].map(n=>request('./data/'+n+'.json',signal)))
  if(signal.aborted)return
  const el=(p,cls='',txt='',tag='div')=>{const v=document.createElement(tag);v.className=cls;if(txt)v.textContent=txt;p.append(v);return v}
  const btn=(p,cls,txt,fn,title)=>{let v=el(p,cls,txt,'button');v.onclick=fn;if(title){v.title=title;v.setAttribute('aria-label',title)}return v}
  let app=el(root,'rk-m'),hall=el(app,'mhall'),photo=el(hall,'mphoto'),sceneImg=el(photo,'mimage','','img')
  sceneImg.src=file('room.webp');sceneImg.alt='海を望む展示室。左に木造船、右手前に袋澗、奥に未来の神恵内の模型。'
  let chooser=el(app,'mchooser'),studio=el(app,'mstudio'),stage=el(studio,'mview'),sun=el(stage,'msun'),canvas=el(stage,'','','canvas'),markers=el(stage,'mpoints'),hud=el(studio,'mhud'),title=el(hud,'mtitle'),bar=el(hud,'mbar'),back=btn(hud,'mback','‹　展示室へ',leave),tools=el(hud,'mtools'),panel=el(studio,'msheet'),art=el(app,'mart'),busy=el(app,'mbusy','模型を準備しています…')
  canvas.tabIndex=0;canvas.setAttribute('aria-label','立体模型。ドラッグか矢印キーで回転、ホイールかピンチで拡大')
  const icon=(d)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
  const X='M6 6l12 12M18 6 6 18'
  const closeButton=(p,fn)=>btn(p,'mx','',fn,'閉じる').innerHTML=icon(X)
  const frame=el(art,'mpaper'),print=el(frame,'','','img');print.alt='FUTURE MAP OF KAMOENAI リーフレット1ページ目'
  btn(art,'mexit','原画を閉じる',()=>art.hidden=true)
  print.onclick=()=>frame.classList.toggle('large')
  studio.hidden=art.hidden=busy.hidden=panel.hidden=true
  let active=-1,current,mode='',renderer,camera,world,model,parts,fill,key,ground,weather,selection=-1,category=-1,step=-1,focused=-1
  let time=0,relative=0,phi=0,theta=0,dist=1,shiftX=0,shiftY=0,dest,aim,goal=V(),rc=new T.Raycaster(),seq=0,idle=0,width=0,height=0,anim,ready=false,paused=false
  const env={day:1,season:1,sky:0,wind:4},mobile=()=>innerWidth<720||innerHeight<510,hot=[],labels=[],hands=new Map()
  const specs=[[.066,.491,.514,.427,.345,.69],[.588,.602,.322,.362,.766,.744],[.574,.136,.29,.431,.721,.445]]
  function highlight(i){hot.forEach((o,k)=>o.classList.toggle('lit',k===i))}
  db.forEach((item,i)=>{
   let [x,y,w,h,u,v]=specs[i],edge=el(photo,'medge','','img');edge.src=file('edge'+i+'.webp');edge.alt=''
   let zone=btn(photo,'mhit','',e=>{if(e.detail&&matchMedia('(hover:none)').matches&&!zone.classList.contains('chosen')){hot.forEach(z=>z.classList.remove('chosen'));zone.classList.add('chosen');highlight(i);hall.scrollTo({left:photo.offsetWidth*u-hall.clientWidth/2,behavior:motion.enabled?'smooth':'instant'})}else enter(i)},item.title)
   zone.removeAttribute('title')
   Object.assign(zone.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'})
   let spot=el(zone,'mspot','＋','span');spot.style.left=(u-x)/w*100+'%';spot.style.top=(v-y)/h*100+'%'
   let tip=el(spot,'mtip','','span');el(tip,'',item.title,'b');el(tip,'',item.desc,'small');el(tip,'mdecide','じっくり見る　›','span')
   zone.onmouseenter=zone.onfocus=()=>highlight(i)
   zone.onmouseleave=zone.onblur=()=>{highlight(-1);zone.classList.remove('chosen')}
   hot.push(zone);btn(chooser,'',i===0?'木造船':i===1?'袋澗':'未来マップ',()=>enter(i))
  })
  const visitors=positions.map(([x,y,w,h],i)=>{
   const v=el(photo,'mguest','','img');v.alt=''
   Object.assign(v.style,{left:x/19.2+'%',top:y/10.8+'%',width:w/19.2+'%',height:h/10.8+'%'})
   return v
  })
  function refreshGuests(){
   visitors.forEach((v,i)=>{const type=motion.enabled?'guest':'still'
    if(v.dataset.type!==type){v.dataset.type=type;v.src=file(type+i+'.webp')}
   })
  }
  refreshGuests();motion.onChange(refreshGuests,{signal})
  const chronology=el(app,'mchronology','','dialog')
  chronology.setAttribute('aria-labelledby','timeline-name')
  const heading=el(chronology,'mhistoryhead')
  const historyLabel=el(heading,'')
  el(historyLabel,'mhperiod','1872   —   2012')
  el(historyLabel,'',timeline.title,'h2').id='timeline-name'
  closeButton(heading,()=>chronology.close())
  const tabrow=el(chronology,'mperiods')
  const sheetYears=el(chronology,'mrecords')
  sheetYears.tabIndex=0
  let eraIndex=0
  function eraPage(n){
   eraIndex=n
   const era=timeline.eras[n]
   ;[...tabrow.children].forEach((t,k)=>t.setAttribute('aria-pressed',k===n?'true':'false'))
   sheetYears.replaceChildren()
   el(sheetYears,'',era.subtitle,'h3')
   const tbl=el(sheetYears,'','','table')
   const headings=el(el(tbl,'','','thead'),'','','tr')
   for(const label of ['西暦','和暦','出来事'])el(headings,'',label,'th').scope='col'
   const body=el(tbl,'','','tbody')
   for(const entry of era.events){
    const row=el(body,'','','tr')
    for(const [j,text] of entry.entries())el(row,'',text,j===0?'th':'td')
   }
   const moves=el(sheetYears,'mmoves')
   if(n)btn(moves,'','‹　'+timeline.eras[n-1].era,()=>eraPage(n-1))
   if(n<3)btn(moves,'mforward',timeline.eras[n+1].era+'　›',()=>eraPage(n+1))
   sheetYears.scrollTop=0
  }
  function openYears(n=0){
   eraPage(n);chronology.showModal()
   if(motion.enabled)chronology.animate([{opacity:0,transform:'translate(-14%, -7%) scale(.68)'},{opacity:1,transform:'none'}],{duration:340,easing:'ease-out'})
  }
  timeline.eras.forEach((e,k)=>btn(tabrow,'',e.era,()=>eraPage(k)))
  chronology.onclick=e=>{if(e.target===chronology){const r=chronology.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)chronology.close()
  }}
  chronology.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();eraPage(clamp(eraIndex+(e.key==='ArrowRight'?1:-1),0,3))}}
  const years=btn(photo,'myears','',()=>openYears(),timeline.title+'を読む')
  const tag=el(years,'myearlabel','','span')
  tag.innerHTML=icon('M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14M15 15l6 6')
  el(tag,'','年表を読む','span')
  btn(chooser,'','年表',()=>openYears())
  function fitHall(){
   let w=Math.max(app.clientWidth,app.clientHeight*16/9),h=w*9/16
   if(app.clientWidth/app.clientHeight>1.91){w=app.clientWidth;h=app.clientWidth/1.91}
   photo.style.width=w+'px';photo.style.height=h+'px';photo.style.top=(app.clientHeight-h)/2+'px'
   if(!hall.hidden)hall.scrollLeft=(w-app.clientWidth)*(app.clientWidth<720?.293:.41)
  }
  fitHall()
  let loading
  const dispose=()=>{
   loading?.abort();loading=null;cancelAnimationFrame(anim);
   renderer?.renderLists?.dispose();
   world?.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();o.shadow?.dispose()});model=world=parts=camera=ground=weather=fill=key=null
   hands.clear();labels.length=0;ready=false
  }
  signal.addEventListener('abort',()=>{seq++;dispose();renderer?.dispose();renderer?.forceContextLoss()},{once:true})
  function reset(){
   idle=0;studio.classList.remove('reading')
   category=selection=step=-1;mode='';panel.hidden=true;goal.set(0,[.89,.28,.55][active],0)
   dest={theta:[.21,-.24,innerWidth<720&&innerHeight>innerWidth?1.20:-.085][active],phi:[.34,.654,innerWidth<720&&innerHeight>innerWidth?1.02:.77][active],scale:1}
   labels.length=0;markers.replaceChildren();bar.querySelectorAll('button').forEach(b=>b.classList.remove('sel'))
   if(model){lights();mark();center()}
  }
  function center(){goal.set(0,[.89,.28,.55][active],0);dest.scale=1}
  function leave(){
   if(active<0)return
   const old=active;seq++;dispose();busy.hidden=studio.hidden=art.hidden=true;hall.hidden=chooser.hidden=false;active=-1;photo.style.transform='';highlight(-1);hot.forEach(z=>z.classList.remove('chosen'));fitHall()
   hall.scrollLeft=specs[old][4]*photo.offsetWidth-app.clientWidth/2
   if(motion.enabled)photo.animate([{transform:'scale(1.48)',opacity:.36},{transform:'scale(1)',opacity:1}],{duration:450,easing:'ease-out'})
  }
  async function enter(i){
   if(active!==-1)return
   let token=++seq
   active=i;current=db[i];time=relative=shiftX=shiftY=0;paused=false;idle=0;reset();chooser.hidden=true;highlight(-1)
   photo.style.transformOrigin=specs[i][4]*100+'% '+specs[i][5]*100+'%'
   const transition=motion.play(photo,[{transform:'scale(1)'},{transform:'scale(1.85)',opacity:.45}],{duration:650,easing:'cubic-bezier(.55,.06,.29,1)',fill:'forwards'},signal)
   let timer=setTimeout(()=>{if(token===seq)busy.hidden=false},770)
   try{
    loading=new AbortController()
    let [mesh]=await Promise.all([readModel(current.id,loading.signal,env),transition])
    if(token!==seq)return
    hall.hidden=true;studio.hidden=false;studio.dataset.id=current.id
    photo.getAnimations().forEach(a=>a.cancel());model=mesh
    if(active===2)current={...current,ideas:current.ideas.map(([name,story],i)=>[name,story,model.village.anchors[i]])}
    init();controls();reset()
    theta=dest.theta;phi=dest.phi;dist=motion.enabled?1.17:1;aim=goal.clone();resize()
    suspended=false;ready=true;canvas.focus({preventScroll:true});last=performance.now();tick(last)
    void motion.play(studio,[{opacity:0},{opacity:1}],{duration:310},signal)
   }catch(e){
    if(token!==seq)return
    console.warn(e);leave();photo.getAnimations().forEach(a=>a.cancel())
    const err=el(app,'merror','模型を表示できません。WebGL 2 が使えるブラウザで開いてください。');closeButton(err,()=>err.remove())
   }finally{clearTimeout(timer);if(token===seq)busy.hidden=true}
  }
  function init(){
   renderer??=window.KDRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'},env)
   renderer.shadowMap.enabled=!mobile();renderer.shadowMap.type=T.PCFSoftShadowMap
   camera=new T.PerspectiveCamera(36,1,.04,150)
   world=new T.Scene();world.add(model)
   parts=Object.fromEntries(model.children.map(o=>[o.name,o]))
   fill=new T.HemisphereLight(0xfffafa,0xffe1ce,1.82);world.add(fill)
   key=new T.DirectionalLight(0xffefcc,2.18);key.position.set(-5,9,5)
   key.castShadow=true;key.shadow.mapSize.set(1024,1024)
   Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.2,far:38});key.shadow.normalBias=.015;key.shadow.bias=-.00038;world.add(key)
   const rim=new T.DirectionalLight(0xd4eaff,.76);rim.position.set(2,3,-6);world.add(rim);parts.rim=rim
   if(active===2){
    if(!renderer.isWebGLRenderer)model.village.softwareTerrain()
    key.shadow.mapSize.set(2048,2048)
    key.shadow.normalBias=.004;key.shadow.bias=-.00012
    Object.assign(key.shadow.camera,{left:-7.6,right:7.6,top:7.6,bottom:-7.6})
    key.shadow.camera.updateProjectionMatrix()
   }
   ground=new T.Mesh(new T.PlaneGeometry(40,40),new T.ShadowMaterial({opacity:.16}))
   ground.rotation.x=-Math.PI/2;ground.position.y=active?-.589:-.003;ground.receiveShadow=true;world.add(ground)
   const shadow=new T.Mesh(new T.PlaneGeometry(active?active===1?10:15:9,active?active===1?7.2:10:3.5),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){vec2 d=abs(v*2.-1.);gl_FragColor=vec4(.07,.12,.14,.28*(1.-smoothstep(.14,1.,pow(d.x,4.)+pow(d.y,4.))));}'}))
   shadow.rotation.x=-Math.PI/2;shadow.position.y=ground.position.y+.001;world.add(shadow)
   if(active===2){
    let points=new Float32Array((mobile()?180:630)*3)
    for(let i=0;i<points.length;i+=3){points[i]=Math.random()*12-6;points[i+1]=Math.random()*5;points[i+2]=Math.random()*8-4}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(points,3));weather=new T.Points(geo,new T.PointsMaterial({size:.047,color:0xffffff,transparent:true,opacity:.9}));world.add(weather)
   }
  }
  function resize(){
   fitHall();idle=0;if(!model)return
   width=stage.clientWidth;height=stage.clientHeight
   const ratio=Math.min(mobile()?1.35:1.85,devicePixelRatio)
   if(renderer.getPixelRatio?.()!==ratio)renderer.setPixelRatio(ratio)
   if(!renderer.isWebGLRenderer||canvas.width!==Math.floor(width*ratio)||canvas.height!==Math.floor(height*ratio))renderer.setSize(width,height,false)
   camera.aspect=width/height;camera.updateProjectionMatrix()
  }
  newResize()
  function newResize(){let obs=new ResizeObserver(resize);obs.observe(app);signal.addEventListener('abort',()=>obs.disconnect(),{once:true})}
  function lights(){
   if(!model)return
   sun.hidden=active!==2;studio.classList.remove('mnight')
   studio.style.background=active===0?'radial-gradient(ellipse at 45% 28%,#fffdf5,#f0e4d1 66%,#cbb99d)':'radial-gradient(ellipse at 48% 25%,#f7fffb,#badce1 70%,#91b9c8)'
   if(active!==2)return
   const d=env.day,s=env.sky,k=env.season,night=d===3,snow=k===3||s===3
   const skies=[['#ffd4a1','#fff3d8'],['#ceddea','#f6f6f4'],['#ec9377','#ffe3ac'],['#112345','#315679']]
   studio.classList.toggle('mnight',night)
   let [a,c]=skies[d]
   if(s){a=night?'#111a2e':['','#9cb7c5','#6c889e','#b6c4d3'][s];c=night?'#2b3b55':s===2?'#bdcdd6':'#eaf2f7'}
   studio.style.background='linear-gradient('+a+','+c+' 83%)'
   sun.style.left=[16,62,81,72][d]+'%';sun.style.top=[27,12,31,16][d]+'%';sun.style.opacity=s?.17:.91
   key.position.set([-8,-4,9,2][d],[5,11,4,9][d],5);key.color.set([0xffd7a0,0xffffff,0xffaa6c,0x779afc][d]);key.intensity=(s?.78:2.17)*(night?.5:1)
   fill.intensity=night?.58:(s===2?1.18:1.72);fill.color.set(night?0x9dbaff:0xffffff);parts.rim.intensity=night?.25:.68
   model.village.refresh()
   weather.visible=s>1;weather.material.size=s===3?.069:.036;weather.material.color.set(s===3?0xffffff:0xbeeaff)
  }
  let driving=false
  async function launchDrive(){
   if(driving||!ready||active!==2||!art.hidden)return
   const previous={...dest},point=goal.clone(),launcher=bar.querySelector('.mride')
   const restore={mode,category,selection}
   const modules=RK.drive().then(()=>null,e=>e)
   studio.classList.add('mdepart')
   driving=true
   studio.inert=true
   hands.clear()
   reset()
   audio.move(null)
   if(motion.enabled){
    goal.fromArray(model.village.start);dest.phi=.84;dest.scale=.11;dest.theta=-.43
    await new Promise(r=>setTimeout(r,560))
   }
   if(signal.aborted)return
   cancelAnimationFrame(anim)
   function returnToExhibit(){
    if(!driving)return
    studio.classList.remove('mdepart')
    driving=false
    studio.inert=false
    if(signal.aborted)return
    suspended=false;audio.move(facility.bgm);reset();lights();resize();last=performance.now();tick(last)
    if(restore.mode){
     mode=restore.mode
     bar.querySelector('[data-action="'+mode+'"]')?.classList.add('sel')
     if(mode==='ideas')ideas(restore.category,restore.selection)
     if(mode==='climate')climate()
     if(mode==='about')about()
    }
    dest=previous;goal.copy(point);idle=0
    launcher.focus({preventScroll:true})
   }
   try{
    const failure=await modules;if(signal.aborted)return;if(failure)throw failure
    await window.KamoenaiDrive.start({env:{...env},enabled:settings.value.sfx,signal,motion:motion.enabled,exit:returnToExhibit})
   }catch(error){
    console.error(error);returnToExhibit()
    if(!signal.aborted){
     const msg=el(app,'merror','ゲームを開始できませんでした。もう一度「ドライブする」を押してください。')
     closeButton(msg,()=>msg.remove())
    }
   }
  }
  function controls(){
   title.replaceChildren();bar.replaceChildren();tools.replaceChildren()
   el(title,'mnum','0'+(active+1)+'　/　'+(active===2?'FUTURE MAP OF KAMOENAI':current.en))
   el(title,'',active===2?'未来の神恵内':current.title,'h1')
   el(title,'mstatus',current.status)
   const action=(name,text,fn)=>{let b=btn(bar,'',text,()=>{if(mode===name){reset();return}reset();mode=name;b.classList.add('sel');fn()});b.dataset.action=name}
   if(active===2){
    const ride=btn(bar,'mride','ドライブする',launchDrive)
    ride.setAttribute('aria-label','ドライブする')
    ride.title='このジオラマの世界をSUVで走る'
    ride.insertAdjacentHTML('afterbegin',`<svg aria-hidden="true" viewBox="0 0 54 32">
      <g stroke="#14394b" stroke-linejoin="round" stroke-width="1.65">
       <path fill="#fff5de" d="M10 16V7Q10 4 14 4H31Q34 4 36 7L42 15Z"/>
       <path d="M14 8H23V14H14ZM26 8H33L38 14H26Z" fill="#74c5db" stroke="none"/>
       <path d="M6 15H41L49 18V25H6Z" fill="#ff922d"/>
       <rect x="4" y="13" width="6" height="10" rx="2" fill="#32536a"/>
       <path d="M46 19H49M13 19H15" stroke="#fff8bc" stroke-width="3"/>
       <path d="M23 17V23M27 18H30M15 2H31" stroke="#305168"/>
       <circle cx="16" cy="25" r="5.5" fill="#183443"/><circle cx="40" cy="25" r="5.5" fill="#183443"/>
       <path d="M16 25h.01M40 25h.01" stroke="#f7efdc" stroke-width="4.5"/>
      </g></svg>`)
   }
   action('about','解説',about)
   if(!active)action('parts','船の各部を見る',()=>mark())
   if(active===1)action('guide','袋澗の仕組みを見る',()=>guide(0))
   if(active===2){
    action('ideas','5つのテーマ',()=>ideas(0))
    action('climate','環境を変える',climate)
    btn(bar,'','原画',()=>{print.src=file('map.jpg');art.hidden=false;frame.classList.remove('large')})
   }
   const tool=(label,d,fn)=>btn(tools,'','',fn,label).innerHTML=icon(d)
   tool('拡大','M5 12h14M12 5v14',()=>zoom(.8))
   tool('縮小','M5 12h14',()=>zoom(1.25))
   tool('最初の視点に戻す','M3 11a9 9 0 1 1 3 8M3 4v7h7',reset)
   if(active){let p=btn(tools,'','',()=>{paused=!paused;toggle()});function toggle(){p.title=paused?'動かす':'動きを止める';p.setAttribute('aria-label',p.title);p.innerHTML=icon(paused?'M6 4l13 8-13 8Z':'M8 5v14M16 5v14')}toggle()}
  }
  function sheet(kicker,name){
   studio.classList.add("reading");idle=0
   panel.replaceChildren();panel.hidden=false;panel.scrollTop=0
   closeButton(panel,reset);el(panel,'mnum',kicker);el(panel,'',name,'h2')
  }
  function about(){
   sheet(current.status,current.desc);el(panel,'',current.body,'p')
   if(current.more){
    for(let [h,text] of current.more){
     const part=el(panel,'mmore','','details')
     el(part,'',h,'summary');el(part,'',text,'p')
     part.ontoggle=()=>{if(part.open){for(let other of panel.querySelectorAll('.mmore'))if(other!==part)other.open=false
      requestAnimationFrame(()=>{if(part.open)panel.scrollTop=Math.max(0,part.offsetTop-46)})}}
    }
    btn(panel,'myearlink','神恵内村のあゆみを読む　›',()=>openYears(active))
   }
   el(panel,'mnote',current.note,'p')
   if(current.credit)el(panel,'mcredit',current.credit)
   if(current.film){let a=el(panel,'mprimary','映画館で聞く　›','a');a.href='#/cinema/'+current.film.id;el(panel,'mcredit',current.film.title+'　'+current.film.speaker)}
  }
  function focusAt(pos,ratio,angle=.7){
   goal.set(...pos);dest.scale=ratio;dest.phi=angle;dest.theta=active===0?.13:0
  }
  function boatPart(j){
   let v=current.parts[j];selection=j;mode='parts';sheet('参考模型　/　'+(j+1)+'・6',v[0]);el(panel,'',v[1],'p')
   btn(panel,'mprimary','次の部位　›',()=>boatPart((j+1)%6));focusAt(v[2],.53,.385);mark()
  }
  function guide(j){
   step=j;relative=0;const row=current.steps[j];sheet('袋澗の仕組み　/　0'+(j+1)+' — 03',row[0]);el(panel,'',row[1],'p')
   let rowBtns=el(panel,'mrow');if(j)btn(rowBtns,'','前へ',()=>guide(j-1))
   btn(rowBtns,'mprimary',j===2?'鑑賞に戻る':'次へ　›',()=>j===2?reset():guide(j+1))
   el(panel,'mcredit','参考模型による模式図です。')
   focusAt(row[2].map(n=>n*(j===0?.49:.88)),[.88,.77,.62][j],1.009);mark()
  }
  function ideas(j,index=-1){
   category=j;selection=index
   sheet(current.english[j]+'　/　未来の構想','5つのテーマ')
   let tabs=el(panel,'mtabs');current.themes.forEach((text,k)=>btn(tabs,k===j?'sel':'',text,()=>ideas(k)))
   for(let k=j*3;k<j*3+3;k++){
    let item=current.ideas[k],b=btn(panel,'midea'+(index===k?' sel':''),'',()=>ideas(j,k===index?-1:k))
    el(b,'',String(k+1).padStart(2,'0'),'b');el(b,'',item[0],'span')
    if(index===k)el(panel,'mstory',item[1],'p')
   }
   if(index===-1){center();dest.phi=width<720&&height>width?1.02:.758;dest.theta=width<720&&height>width?1.2:.04}
   if(index>=0&&panel.scrollHeight>panel.clientHeight){const chosen=panel.querySelector('.midea.sel');panel.scrollTop=Math.max(0,chosen.offsetTop-85)}
   if(index!==-1){
    const p=model.village.spots[index]
    focusAt(current.ideas[index][2],.045*p.scale,.62)
    dest.theta=p.angle+.31
    dest.theta+=Math.round((theta-dest.theta)/(2*Math.PI))*2*Math.PI
   }
   mark()
  }
  function climate(){
   sheet('FUTURE MAP','環境を変える')
   for(let [prop,label,opts] of [['day','時間',['朝','昼','夕方','夜']],['season','季節',['春','夏','秋','冬']],['sky','天気',['晴れ','曇り','雨','雪']]]){
    el(panel,'msub',label);let r=el(panel,'moptions')
    opts.forEach((text,k)=>btn(r,k===env[prop]?'sel':'',text,()=>{env[prop]=k;[...r.children].forEach((b,l)=>b.classList.toggle('sel',l===k));lights()}))
   }
   let wind=el(panel,'msub','風速　'+env.wind+' m/s'),range=el(panel,'','','input');range.type='range';range.min=0;range.max=16;range.value=env.wind;range.setAttribute('aria-label','風速')
   range.oninput=()=>{env.wind=+range.value;wind.textContent='風速　'+env.wind+' m/s'}
   el(panel,'mcredit','風速や積雪はイメージです。')
  }
  function mark(){
   markers.replaceChildren();labels.length=0
   if(active===2&&selection>=0)return
   function pin(pos,text,fn,sel,title){
    if(title&&title!==text&&active===0)title=text+'　'+title
    const b=btn(markers,'mpin'+(sel?' sel':''),text,fn,title);labels.push([b,V(...pos)])
   }
   if(mode==='parts')current.parts.forEach(([n,_,p],j)=>pin(p,mobile()?String(j+1):n.split('（')[0],()=>boatPart(j),j===selection,n))
   if(mode==='guide')pin(current.steps[step][2],['石積み','入口','網の中'][step],()=>guide((step+1)%3),true)
   if(mode==='ideas')current.ideas.forEach(([n,_,p],j)=>{
    if(Math.floor(j/3)===category && (selection<0||selection===j))pin(p,j+1,()=>ideas(category,j),j===selection,n)
   })
   if(active===2&&!mode)for(let j of [2,3,7,10,13])pin(current.ideas[j][2],current.themes[Math.floor(j/3)],()=>{mode='ideas';ideas(Math.floor(j/3),j)},false)
  }
  function animate(dt){
   if(active===0)return
   time+=dt;relative+=dt
   let t=time,w=active===1?4:env.wind
   if(active===1){
   parts.water.material.userData.moment.value=t*(.52+w*.106)
   parts.ripples.position.x=.067*Math.sin(t*1.45);parts.ripples.position.y=.006*Math.cos(t)
   parts.water.position.y=(.004+w*.0009)*Math.sin(t*(1+w*.16))
   parts.water.rotation.z=.0016*Math.cos(t*1.33)
   const boat=parts.skiff
   boat.rotation.x=.048*Math.sin(t*1.47);boat.rotation.z=.026*Math.sin(t*2);boat.position.y=.081+.017*Math.sin(t*1.8)
    parts.school.position.x=-.63+.158*Math.sin(t*1.18);parts.school.position.z=-.12+.125*Math.cos(t*.91);parts.school.rotation.y=.093*Math.sin(t)
    let v=step===1?(motion.enabled?.5-.5*Math.cos(Math.min(relative/3,1)*Math.PI):1):0
    boat.position.set(step===1?0:.42+.083*Math.sin(t*.77),boat.position.y,step===1?2.12-v*1.59:1.99)
    boat.rotation.y=step===1?Math.PI/2:.09*Math.sin(t*.53)
    for(let [j,name] of ['breakwater','skiff','net'].entries())parts[name].material.emissive.set(j===step?0xad6c10:0).multiplyScalar(.76+.22*Math.sin(t*3))
    parts.school.material.emissive.set(step===2?0x237588:0)
   }else{
    model.village.update(t,dt,w,selection)
    if(weather.visible&&dt){let p=weather.geometry.attributes.position
     for(let k=0;k<p.count;k++){p.setY(k,(p.getY(k)+5-dt*(env.sky===2?5.7:.85))%5);p.setX(k,(p.getX(k)+6+dt*w*.09)%12-6)}
     p.needsUpdate=true
    }
   }
  }
  let last=0,suspended=false
  document.addEventListener('visibilitychange',()=>{
   if(!ready||driving)return
   if(document.hidden){suspended=true;cancelAnimationFrame(anim)}
   else if(suspended){suspended=false;cancelAnimationFrame(anim);last=performance.now();tick(last)}
  },{signal})
  function tick(now){
   if(!ready||signal.aborted)return
   anim=requestAnimationFrame(tick)
   if(now-last<(mobile()?31:15)&&now!==last)return
   const dt=Math.min(.09,(now-last)/1000);last=now
   let easing=motion.enabled?1-Math.exp(-dt*8):1
   const move=motion.enabled&&!paused&&art.hidden&&!chronology.open&&!document.querySelector('#overlay').open
   if(move||idle<3)animate(move?dt:0)
   const portrait=width<720&&height>width
   const right=panel.hidden?0:portrait?0:Math.min(368,width*.38)+22
   const bottom=panel.hidden?0:portrait?Math.min(panel.offsetHeight+36,height*.46):0
   shiftX+=(right-shiftX)*easing;shiftY+=(bottom-shiftY)*easing
   let w=width-shiftX,h=height-shiftY
   let gap=mobile()?32:76,framing=Math.max([8.97,9.92,14.6][active]*height/Math.max(120,w-gap),[5.41,8.74,11.16][active]*height/Math.max(140,h-(portrait?146:98)))*1.54
   if(active===2){
    const safeW=Math.max(150,w-(portrait?22:112)),safeH=Math.max(130,h-(portrait?(panel.hidden?375:110):148))
    framing=1.54*height*Math.max((portrait?14.05:14.96)/safeW,(portrait?14.55:9.44)/safeH)
   }
   let moving=Math.abs(right-shiftX)+Math.abs(bottom-shiftY)+Math.abs(theta-dest.theta)+Math.abs(phi-dest.phi)+Math.abs(dist-dest.scale)+aim.distanceTo(goal)
   if((!move||!active)&&moving<.00006&&idle++>4&&width===canvas.clientWidth)return
   if(moving>.00006)idle=0
   theta+=(dest.theta-theta)*easing;phi+=(dest.phi-phi)*easing;dist+=(dest.scale-dist)*easing;aim.lerp(goal,easing)
   let r=dist*framing
   if(active===2&&dist<.18){
    const close=1.54*height*13.5/Math.max(150,Math.min(w-36,h-(portrait?120:162)))
    r=dist*(framing+(close-framing)*clamp((.18-dist)/.10,0,1))
   }
   camera.position.copy(aim).add(V(Math.sin(theta)*Math.cos(phi),Math.sin(phi),Math.cos(theta)*Math.cos(phi)).multiplyScalar(r))
   camera.lookAt(aim);camera.setViewOffset(width,height,shiftX/2+(active===2&&portrait&&!panel.hidden?16:0),shiftY/2+(active===2?(portrait?(panel.hidden?54:0):height*.055*clamp(dist,0,1)):(portrait?12:3)),width,height);camera.updateMatrixWorld()

   const occupied=[]
   for(let [b,p] of labels){

    let v=p.clone().project(camera),px=(v.x+1)*width/2,py=(1-v.y)*height/2
    if(!b.hidden){let original=py,size=b.offsetWidth;for(let d=0;d<5&&occupied.some(([x,y,k])=>Math.abs(y-py)<34&&Math.abs(x-px)<(k+size)/2+3);d++)py-=34;occupied.push([px,py,size]);if(active===2)b.style.setProperty('--leader',14+original-py+'px')}
    b.style.left=px+'px';b.style.top=py+'px'
    b.hidden=v.z>1||v.z< -1||v.x<-.96||v.x>.96||v.y>.9||v.y<-.88
    if(active===2 && selection>=0)b.hidden=true
   }
   tools.lastChild.hidden=active>0&&!motion.enabled
   renderer.render(world,camera)
  }
  function zoom(f){idle=0;dest.scale=clamp(dest.scale*f,active===2?.029:.183,1.75)}
  function pick(e){
   const p=new T.Vector2(e.clientX/width*2-1,1-e.clientY/height*2)
   rc.setFromCamera(p,camera)
   let hit=rc.intersectObjects(model.children,active===2)[0];if(!hit)return
   if(!active){const j=current.parts.findIndex(v=>hit.object.name.startsWith(v[3]));if(j>=0)boatPart(j)}
   if(active===2){
    let j=model.village.pick(hit)
    if(j>=0){mode='ideas';ideas(Math.floor(j/3),j)}
   }
  }
  let drag=false,pinch=0
  function span(){let [a,b]=hands.values();return Math.hypot(a.x-b.x,a.y-b.y)}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);hands.set(e.pointerId,{x:e.clientX,y:e.clientY});drag=hands.size>1;if(drag)pinch=span()}
  canvas.onpointermove=e=>{
   let p=hands.get(e.pointerId);if(!p)return
   const dx=e.clientX-p.x,dy=e.clientY-p.y;if(!drag&&Math.abs(dx)+Math.abs(dy)<4)return
   drag=true;p.x=e.clientX;p.y=e.clientY
   if(hands.size>1){let l=span();zoom(pinch/Math.max(1,l));pinch=l}
   else{dest.theta-=dx*.008;dest.phi=clamp(dest.phi+dy*.007,.035,1.519)}
  }
  canvas.onpointerup=e=>{hands.delete(e.pointerId);if(!drag)pick(e)}
  canvas.onpointercancel=e=>{hands.delete(e.pointerId);drag=true}
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-150,150)*.0016))}
  canvas.onkeydown=e=>{
   if(e.key==='ArrowLeft')dest.theta+=.2
   if(e.key==='ArrowRight')dest.theta-=.2
   if(e.key==='ArrowUp'||e.key==='ArrowDown')dest.phi=clamp(dest.phi+(e.key==='ArrowUp'?.15:-.15),.035,1.519)
   if(['+','=','-'].includes(e.key))zoom(e.key==='-'?1.22:.82)
  }
  settings.onChange(()=>{idle=0},{signal})
  window.addEventListener('keydown',e=>{if(!driving&&e.key==='Escape'&&!chronology.open&&!document.querySelector('#overlay').open){if(!art.hidden)art.hidden=true;else if(mode)reset();else leave()}},{signal})
  app.addEventListener('click',()=>{idle=0})
  app.addEventListener('input',()=>{idle=0})
  // Optional exhibit link from the aquarium. The normal museum opening is unchanged.
  const marineTarget = new URLSearchParams(location.hash.split('?')[1]||'').get('fromSea')
  if(['boat','inlet','carbon'].includes(marineTarget)){
   const i=['boat','inlet','carbon'].indexOf(marineTarget)
   await enter(i)
   if(!signal.aborted && model && active===i && i===2){mode='ideas';ideas(2,6)}
  }
 }
 modules['facilities/museum/page.js']={mount}
}
