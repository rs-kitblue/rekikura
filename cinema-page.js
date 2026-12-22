function installCinema(modules,assets){
modules["facilities/cinema/page.js"]=(()=>{
const { node, button, link, message }=modules["shared/ui.js"];
const { request, routeTo, assetPath }=modules["shared/data.js"];

const directory = 'facilities/cinema/';
const artPath = name => assets[directory + name];
const entrance = routeTo('cinema');
const handles = route => !!route.item && route.page === 1;

// Screen-space projection of tools/cinema.py's level 36 mm camera.
function rectangle(el, x, z, w, h, depth) {
  const factor = 7/(7-depth);
  const left = .5 + (x-w/2)*factor/9.2;
  const top = .5 + (1.47-z-h/2)*factor/7.8;
  const width = w*factor/9.2, height = h*factor/7.8;
  const pct = n => (n*100)+'%';
  Object.assign(el.style,{left:pct(left),top:pct(top),width:pct(width),height:pct(height)});
  return {left,top,width,height};
}
function image(name,css) {
  const img=node('img',null,css);
  img.alt='';img.draggable=false;img.src=artPath(name);
  return img;
}
// The transparent canvas has empty margins. Put the whole canvas beyond each edge.
// A full 24-frame stride travels 1.104 m at the scale of this foreground figure.
function walkPose(seconds,relativeWidth) {
  const speed=relativeWidth*1.104/(1.94*240/444);
  const crossing=(1+relativeWidth)/speed;
  const time=seconds%(crossing+3);
  const x=1+relativeWidth/2-Math.min(time,crossing)*speed;
  return {x,pose:24+Math.floor(time*24)%24,crossing};
}
function visitors(scene,view,motion,signal){
  const sheet=image('guests.webp','');
  const make=(parent,name)=>{
    const group=node('div',null,'guest '+name);
    group.setAttribute('aria-hidden','true');
    const canvas=node('canvas');
    canvas.width=240;canvas.height=444;
    const ctx=canvas.getContext('2d');
    group.append(canvas);parent.append(group);
    let last=-1;
    return function(frame,x){
      if(frame!==last){
        last=frame;
        ctx.clearRect(0,0,240,444);
        ctx.drawImage(sheet,240*(frame%14),444*Math.floor(frame/14),240,444,0,0,240,444);
      }
      const left=(x*100)+'%';if(group.style.left!==left)group.style.left=left;
    };
  };
  const look=make(scene,'viewer');
  const stroll=make(scene.parentElement,'passer');
  let elapsed=0,last=0,frameId=0,relativeWidth=.133;
  function draw(){
    if(!sheet.naturalWidth||signal.aborted)return;
    const still=!motion.enabled;
    look(still?0:Math.floor(elapsed*4)%24,.061);
    const step=walkPose(elapsed,relativeWidth);
    stroll(still?70:step.pose,still ? .926 : step.x);
  }
  function run(ms){
    if(last)elapsed+=Math.max(0,ms-last)/1000;
    last=ms;draw();
    if(!signal.aborted)frameId=requestAnimationFrame(run);
  }
  function sync(){
    cancelAnimationFrame(frameId);last=0;
    if(signal.aborted||document.hidden||!sheet.naturalWidth)return;
    draw();
    if(motion.enabled)frameId=requestAnimationFrame(run);
  }
  sheet.addEventListener('load',sync,{signal});
  document.addEventListener('visibilitychange',sync,{signal});
  motion.onChange(sync,{signal});
  signal.addEventListener('abort',()=>cancelAnimationFrame(frameId),{once:true});
  sync();
  return function position(width,w,h){
    relativeWidth=.133*width/w;
    view.style.setProperty('--walker-width',(.133*width)+'px');
    view.style.setProperty('--walker-feet',(h/2+.24*width*7.8/9.2)+'px');
    draw();
  };
}

function screening(ctx,film) {
  const {root,signal,audio,remembered}=ctx;
  audio.move(null);
  const wrap=node('section',null,'screening');
  wrap.setAttribute('aria-label',film.title);
  const auditorium=node('div',null,'auditorium');
  const movie=node('video',null,'projector');
  movie.controls=true;movie.playsInline=true;movie.preload='auto';
  movie.setAttribute('aria-label',film.title+'　語り '+film.speaker);
  audio.bindMedia(movie,signal);
  const bar=node('div',null,'film-bar');
  const title=node('h1',film.title);
  const back=button('廊下に戻る',leave,'control');
  bar.append(back,title,node('span','SCREEN '+film.number));
  const notice=node('div',null,'projection-note');
  notice.hidden=true;
  auditorium.append(image('theatre.webp','auditorium-bg'),movie);
  wrap.append(auditorium,bar,notice);
  root.replaceChildren(wrap);
  let local,leaving=false;
  async function leave(){
    if (leaving || signal.aborted) return;
    leaving=true; movie.pause();
    if (document.fullscreenElement) await document.exitFullscreen().catch(()=>{});
    if (signal.aborted) return;
    if (history.state?.fromCinema) history.back();
    else location.replace(entrance);
  }
  function play(){
    notice.hidden=true;
    movie.play().catch(error=>{
      if(signal.aborted || movie.error || leaving || error.name==='AbortError')return;
      notice.replaceChildren(button('上映を始める',play,'action'));
      notice.hidden=false;
    });
  }
  const choose=node('input'); choose.type='file';choose.accept='video/*';choose.hidden=true;
  wrap.append(choose);
  choose.addEventListener('change',()=>{
    const file=choose.files[0];if(!file)return;
    if(local)URL.revokeObjectURL(local);
    window.localRekikura?.releaseVideo?.(movie.src);local=URL.createObjectURL(file);movie.src=local;play();
  });
  movie.addEventListener('error',()=>{
    if(signal.aborted)return;
    notice.replaceChildren(node('p','動画を読み込めませんでした。動画付きのZIPを展開して開くか、この作品の動画を選んでください。'),
      button('動画を選ぶ',()=>choose.click(),'action'),button('廊下に戻る',leave,'action subtle'));
    notice.hidden=false;
  },{signal});
  movie.addEventListener('playing',()=>{notice.hidden=true;},{signal});
  movie.addEventListener('ended',leave,{signal});
  window.addEventListener('keydown',e=>{
    if (document.querySelector('dialog[open]') || document.fullscreenElement) return;
    if(e.key==='Escape')leave();
    if(e.code==='Space' && !['BUTTON','VIDEO','INPUT'].includes(e.target.tagName)){
      e.preventDefault();movie.paused?play():movie.pause();
    }
  },{signal});
  signal.addEventListener('abort',()=>{
    movie.pause();window.localRekikura?.releaseVideo?.(movie.src);movie.removeAttribute('src');movie.load();
    if(local)URL.revokeObjectURL(local);
  },{once:true});
  if(film.src==='media/02.mp4'){
    notice.replaceChildren(node('p','映像を読み込んでいます…'));notice.hidden=false
    const loadFilm=async()=>{
      try{
        const url=await RK.secondFilm(signal)
        if(!url||leaving||signal.aborted){if(url)URL.revokeObjectURL(url);return}
        local=url;movie.src=url;play()
      }catch(e){
        if(signal.aborted||leaving)return
        notice.replaceChildren(node('p','映像の読み込みに失敗しました。'),button('再読み込み',loadFilm,'action'),button('廊下に戻る',leave,'action subtle'))
      }
    }
    void loadFilm()
  }else{movie.src=assets[film.src];play()}
  remembered.returning=true;
}
async function mount(ctx){
  const {root,signal,motion,remembered,route,audio}=ctx;
  const data=await request('./data/local-program.json',signal);
  if (signal.aborted)return;
  const films=data.films;
  if(data.scope!=='local-review'||films.length!==2||films.some(f=>!assetPath(f.src)))throw Error('上映一覧を確認してください。');
  if(route.item){
    const film=films.find(f=>f.id===route.item);
    if(!film)return message(root,'作品が見つかりません','',[link('廊下に戻る',entrance)]);
    remembered.index=films.indexOf(film);
    if(remembered.fromHall){
      try {history.replaceState({fromCinema:true},'');} catch {}
      remembered.fromHall=false;
    }
    document.title=film.title+'｜レキクラ';
    document.querySelector('#announcer').textContent=film.title;
    return screening(ctx,film);
  }
  const view=node('section',null,'cinema');
  view.setAttribute('aria-label','映画館の廊下');
  const scene=node('div',null,'cinema-set');
  const pane=node('div',null,'cinema-camera');
  const art=image('corridor.webp','cinema-backdrop');
  const rail=node('div',null,'film-switch');
  rail.setAttribute('role','group');rail.setAttribute('aria-label','上映室を選択');
  const banner=node('div',null,'walk-in');
  const selectTitle=node('h1','映画館　上映作品','sr');
  const sign=image('corridor.webp','mobile-marquee');
  scene.append(art);pane.append(scene,sign);
  view.append(selectTitle,pane,rail,banner);
  root.append(view);
  const placeGuests=visitors(scene,view,motion,signal);
  let index=remembered.index||0, narrow, lock=false, selected=-1, touch=false, start, dragged=false;
  const rooms=[];
  const dismiss=()=>{
    if(lock)return;
    selected=-1;touch=false;
    for(const r of rooms){
      r.room.classList.remove('lit');
      r.poster.setAttribute('aria-expanded','false');
    }
  };
  function show(i,onTap=false) {
    if(lock || (selected===i && touch===onTap))return;
    dismiss();selected=i;touch=onTap;
    const r=rooms[i];
    r.room.classList.add('lit');
    r.poster.setAttribute('aria-expanded','true');
  }
  function layout(){
    if(lock)return;
    const w=view.clientWidth,h=view.clientHeight;
    narrow=w/h<1.02;
    view.classList.toggle('single',narrow);
    // Preserve the full height of each door across aspect ratios.
    const width=Math.min(narrow?Math.min(w*2.04,h*1.84):w,h*2.21);
    const offset=narrow?(index===0?1:-1)*width*2.04/9.2:0;
    Object.assign(sign.style,{width:width+'px',height:width*7.8/9.2+'px',left:(w-width)/2+'px',top:(h-width*7.8/9.2)/2+'px'});
    scene.style.width=width+'px';
    scene.style.left=(w-width)/2+offset+'px';
    scene.style.top=(h-width*7.8/9.2)/2+'px';
    placeGuests(width,w,h);
    // Enlarge the selected physical frame on small screens, keeping its centre on the wall.
    const original=width*1.29*7/6.863/9.2;
    const readable=Math.min(211,h*.525,w*.72);
    const active=Math.max(original,readable);
    view.style.setProperty('--read-width',active+'px');
    rail.hidden=!narrow;
    rooms.forEach(({room,selector,poster},i)=>{
      const center=(narrow ? w/2+(i===0?1:-1)*width*2.04/9.2 : w/2)+width*(-2.955+i*4.08)*7/6.863/9.2;
      const safe=Math.max(10+active/2,Math.min(w-10-active/2,center));
      poster.style.setProperty('--shift',(safe-center)+'px');
      room.inert=narrow && i!==index;
      selector.setAttribute('aria-pressed',i===index);
    });
  }
  function select(i){
    if(lock)return;
    dismiss();remembered.index=index=i;layout();
  }
  async function enter(i){
    if(lock || signal.aborted)return;
    dismiss();lock=true;remembered.index=i;
    const {door,leaf}=rooms[i];
    view.classList.add('departing');scene.inert=true;rail.inert=true;
    audio.move(null);audio.effect('door');
    const r=door.getBoundingClientRect(),v=view.getBoundingClientRect();
    const cx=r.left+r.width/2-v.left,cy=r.top+r.height/2-v.top;
    const dx=v.width/2-cx,dy=v.height/2-cy;
    const scale=Math.min(.86*v.height/r.height,.84*v.width/r.width);
    pane.style.transformOrigin=cx+'px '+cy+'px';
    const near='translate('+dx+'px,'+dy+'px) scale('+scale+')';
    if(motion.enabled){
      await motion.play(pane,[{transform:'none'},{transform:near}],{duration:narrow?380:620,easing:'cubic-bezier(.5,.04,.16,1)',fill:'forwards'},signal);
      if(signal.aborted)return;
      door.classList.add('opening');
      await Promise.all([
        motion.play(leaf,[{transform:'rotateY(0deg)'},{transform:'rotateY(-99deg)'}],{duration:520,easing:'ease-in-out',fill:'forwards'},signal),
        motion.play(pane,[{transform:near},{transform:near+' scale(2.55)'}],{delay:160,duration:510,easing:'ease-in',fill:'forwards'},signal),
        motion.play(banner,[{opacity:0},{opacity:1}],{delay:380,duration:300,fill:'forwards'},signal)
      ]);
    }
    if(!signal.aborted){remembered.fromHall=true;location.hash=routeTo('cinema',films[i].id);}
  }
  films.forEach((film,i)=>{
    const room=node('div',null,'cinema-room room-'+i);
    const poster=node('button',null,'print-hit');
    const door=node('button',null,'door-hit');
    const leaf=node('span',null,'door-leaf');
    const piece=image('corridor.webp','door-texture');
    const d=rectangle(door,-1.145+i*4.08,1.156,1.316,2.313,.111);
    Object.assign(piece.style,{width:100/d.width+'%',height:100/d.height+'%',left:-100*d.left/d.width+'%',top:-100*d.top/d.height+'%'});
    leaf.append(piece);door.append(leaf);
    rectangle(poster,-2.955+i*4.08,1.392,1.29,1.29*1110/720,.137);
    const frame=node('span',null,'poster-frame');
    const card=node('span',null,'film-tip');
    card.setAttribute('aria-hidden','true');
    const heading=node('strong',film.title);
    if(film.titleLines?.join('')===film.title){
      heading.replaceChildren(...film.titleLines.map(part=>node('span',part)));
    }
    const info=node('span',film.speaker+'　'+film.length,'film-credit');
    const blurb=node('span',film.description,'film-description');
    const play=node('span','上映室に入る','film-play');
    card.append(heading,info,blurb,play);
    frame.append(image('print-'+film.number+'.webp','film-print'),card);
    poster.append(frame);
    poster.setAttribute('aria-expanded','false');
    poster.setAttribute('aria-description',film.description);
    poster.setAttribute('aria-label',film.title+'　語り '+film.speaker+'　'+film.length);
    door.setAttribute('aria-label','上映室 '+film.number+'　'+film.title);
    const selector=button('SCREEN '+film.number,()=>select(i),'screen-select');
    rail.append(selector);scene.append(room);room.append(poster,door);
    rooms.push({room,selector,poster,door,leaf});
    for(const target of [poster,door]){
      target.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!touch)show(i);});
      target.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!touch)dismiss();});
      target.addEventListener('focus',()=>{if(target.matches(':focus-visible'))show(i);});
      target.addEventListener('blur',()=>{if(!touch)dismiss();});
      target.addEventListener('click',e=>{
        if(dragged && e.detail>0)return;
        const tapped=e.pointerType==='touch'||e.pointerType==='pen'||(e.detail && matchMedia('(hover: none)').matches);
        if(tapped && !(touch && selected===i))show(i,true);
        else enter(i);
      });
    }
  });
  pane.addEventListener('pointerdown',e=>{dragged=false;start=[e.clientX,e.clientY];if(!e.target.closest('.print-hit,.door-hit'))dismiss();});
  pane.addEventListener('pointerup',e=>{
    if(!narrow||!start)return;
    const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
    if(Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)){dragged=true;select(dx<0?1:0);}
  });
  window.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]')||lock)return;
    if(e.key==='Escape')dismiss();
    if(['ArrowRight','ArrowLeft'].includes(e.key)){
      e.preventDefault();select(e.key==='ArrowRight'?1:0);rooms[index].poster.focus({preventScroll:true});
    }
  },{signal});
  const resize=new ResizeObserver(layout);resize.observe(view);
  signal.addEventListener('abort',()=>resize.disconnect(),{once:true});
  layout();

  if(remembered.returning){
    remembered.returning=false;
    rooms[index].poster.focus({preventScroll:true});
    dismiss();
  }
  art.addEventListener('error',()=>message(root,'廊下を表示できませんでした','作品を選んで再生できます。',films.map(f=>link(f.title,routeTo('cinema',f.id)))),{once:true});
}

return {handles,walkPose,mount};})();

}
