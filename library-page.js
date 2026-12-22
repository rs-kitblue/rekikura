function installLibrary(modules,assets){
modules["facilities/library/page.js"]=(()=>{
const {node,button,link,message}=modules["shared/ui.js"];
const {routeTo,request}=modules["shared/data.js"];
const dir='facilities/library/', shelf='#/library';
const paths={
 find:'M16 16l5 5 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
 back:'M20 12H4m7-7-7 7 7 7',prev:'m15 5-7 7 7 7',next:'m9 5 7 7-7 7',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',source:'M13 4h7v7M20 4 9 15M10 5H4v15h15v-6'
};
function icon(id){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(svg.namespaceURI,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');p.setAttribute('d',paths[id]);svg.append(p);return svg;
}
function action(id,label,fn,cls='lib-btn'){
 const b=button('',fn,cls);b.append(icon(id));b.title=label;b.setAttribute('aria-label',label);return b;
}
function art(name,alt=''){const im=new Image();im.src=assets[dir+name];im.alt=alt;im.draggable=false;return im}
function normalize(s){return s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[\s・.。年月号\/\-]/g,'')}
function tag(book){return node('span',book.type+'　／　'+book.pages+'ページ','lib-tag')}
function blobURL(bytes,type){return URL.createObjectURL(new Blob([bytes],{type}))}
let engine;
async function pdfjs(){
 if(!engine)engine=(async()=>{
  async function moduleURL(name){
    const p=dir+'pdfjs/'+name;
    return window.localRekikura?blobURL(await RK.binary(p),'text/javascript'):new URL(assets[p],location.href).href;
  }
  const main=await moduleURL('pdf.min.mjs');
  let lib;
  try{lib=await import(main)}finally{if(main.startsWith('blob:'))URL.revokeObjectURL(main)}
  lib.GlobalWorkerOptions.workerSrc=await moduleURL('pdf.worker.min.mjs');
  return lib;
 })().catch(e=>{engine=null;throw e});
 return engine;
}
async function readBytes(path,signal){return new Uint8Array(await RK.binary(path,signal))}
class LocalData{async fetch({filename}){return readBytes(dir+'pdfjs/'+filename)}}
const openingKey=b=>'rekikura.library.opening.v1.'+b.id;
const sessionOpenings=new Map();
function openingOf(book){
 const manual=sessionOpenings.get(book.id);
 if(manual)return manual;
 try{
  const saved=localStorage.getItem(openingKey(book));
  if(saved==='right'||saved==='left')return saved;
 }catch{}
 return book.binding==='right'?'right':'left';
}
function goBack(){
 if(history.state?.libraryReturn)history.back();
 else location.replace(shelf);
}
async function mount(ctx){
 const {root,route,remembered:mem,signal,motion,audio}=ctx;
 const {books,scope}=await request('./data/local-books.json',signal);
 if(signal.aborted)return;
 if(scope!=='local-review'||!books?.length)throw Error('書籍一覧を確認してください');
 if(route.item){
  const book=books.find(b=>b.id===route.item);
  if(!book)return message(root,'資料が見つかりません','',[link('本棚に戻る',shelf)]);
  if(mem.opening===book.id){history.replaceState({libraryReturn:true},'');delete mem.opening}
  return reader(ctx,book);
 }
 const view=node('section',null,'library-view'),world=node('div',null,'lib-world'),bg=art('room.webp');
 bg.className='lib-photo';world.append(bg);
 view.setAttribute('aria-label','図書館の円形本棚');root.append(view);view.append(world);
 const people=['reader','visitor'].map((name,i)=>{
  const im=new Image();im.alt='';im.className='lib-person '+(i?'right':'left');world.append(im);return im;
 });
 const portrait=matchMedia('(max-aspect-ratio: 2/3)');
 function animate(){const phone=portrait.matches;const file=phone?'portrait.webp':'room.webp';if(bg.dataset.art!==file){bg.src=assets[dir+file];bg.dataset.art=file} people.forEach((im,i)=>{if(!phone&&motion.enabled){im.hidden=false;im.src=assets[dir+(i?'visitor':'reader')+'.webp']}else{im.hidden=true;im.removeAttribute('src')}})}
 portrait.addEventListener('change',animate,{signal});animate();motion.onChange(animate,{signal});
 const search=action('find','書籍一覧・検索',catalog,'lib-glass lib-search'); search.append('書籍一覧・検索');
 const tip=node('aside',null,'lib-tip');tip.hidden=true;tip.id='book-detail';tip.setAttribute('aria-live','polite');
 view.append(tip,search);
 let current=null,busy=false,touch=false;
 const buttons=[];
 function hide(){tip.hidden=true;for(const b of buttons){b.classList.remove('picked');b.removeAttribute('aria-describedby')}current=null}
 function details(book,b,phone){
  if(busy)return;hide();current=b;touch=phone;
  b.classList.add('picked');b.setAttribute('aria-describedby',tip.id);tip.classList.toggle('touch',phone);
  const x=button('×',hide,'lib-dismiss');x.setAttribute('aria-label','紹介を閉じる');
  tip.replaceChildren(tag(book),node('b',book.title),node('p',book.description),x,button('この本を読む',()=>open(book,b),'lib-read'));
  tip.hidden=false;tip.style.left='';tip.style.top='';
  if(!phone){
   const rect=b.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
   const left=rect.x<innerWidth/2?rect.right+30:rect.left-w-30;
   tip.style.left=Math.max(10,Math.min(innerWidth-w-10,left))+'px';
   tip.style.top=Math.max(8,Math.min(innerHeight-h-8,rect.top+(rect.height-h)/2))+'px';
  }
 }
 function open(book,origin){
  if(busy)return;busy=true;hide();mem.selected=book.id;
  audio.effect('leaf');void pdfjs().catch(()=>{});
  const change=()=>{if(!signal.aborted){mem.opening=book.id;location.hash=routeTo('library',book.id)}};
  if(!motion.enabled){change();return}
  const layer=node('div',null,'lib-opening'),fly=node('div',null,'flying-book'),sheet=node('div',null,'lib-leaves');
  const right=openingOf(book)==='right';
  layer.classList.toggle('bound-right',right);
  fly.append(art(book.cover));const r=origin.getBoundingClientRect();view.append(layer);layer.append(sheet,fly);
  const h=Math.min(innerHeight*.73,innerWidth*.92,760),w=h*.707;
  const end={width:w+'px',height:h+'px',top:(innerHeight-h)/2+'px',left:(innerWidth-w)/2+'px'};
  Object.assign(fly.style,end);Object.assign(sheet.style,end);sheet.style.opacity=0;
  void motion.play(layer,[{opacity:0},{opacity:1}],{duration:255},signal);
  (async()=>{
   await motion.play(fly,[{width:r.width+'px',height:r.height+'px',top:r.top+'px',left:r.left+'px'},end],{duration:370,easing:'cubic-bezier(.21,.78,.25,1)'},signal);
   if(signal.aborted)return;
   sheet.style.opacity=1;
   await motion.play(fly,[{transform:'rotateY(0)'},{transform:right?'rotateY(154deg)':'rotateY(-154deg)'}],{duration:440,fill:'forwards',easing:'cubic-bezier(.38,.1,.3,1)'},signal);
   fly.hidden=true;change();
  })();
 }
 books.slice(0,2).forEach(book=>{
  let pointer='';
  const b=button('',e=>{
   if(e.detail===0||pointer==='mouse'||(!pointer&&matchMedia('(hover:hover)').matches))open(book,b);
   else details(book,b,true)
  },'lib-book');
  b.classList.toggle('bound-right',openingOf(book)==='right');
  b.setAttribute('aria-label',book.title+'を読む');b.append(art(book.cover));world.append(b);buttons.push(b);
  b.addEventListener('pointerdown',e=>pointer=e.pointerType);
  b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')details(book,b,false)});
  b.addEventListener('pointerleave',()=>{if(current===b&&!touch)hide()});
  b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))details(book,b,false)});
  b.addEventListener('blur',()=>{if(current===b&&!touch)hide()});
 });
 view.addEventListener('pointerdown',e=>{if(!e.target.closest('.lib-tip,.lib-book'))hide()});
 addEventListener('keydown',e=>{if(e.key==='Escape')hide()},{signal});
 addEventListener('resize',()=>{if(current&&!touch)hide()},{signal});
 const dlg=node('dialog',null,'book-catalog'),box=node('div'),header=node('header'),find=node('label',null,'lib-find'),input=node('input'),count=node('p',null,'lib-count'),list=node('div');
 const close=button('×',()=>dlg.close(),'');close.setAttribute('aria-label','一覧を閉じる');
 header.append(node('h2','書籍一覧'),close);dlg.setAttribute('aria-label','書籍一覧・検索');
 input.type='search';input.setAttribute('aria-label','書名・キーワードで検索');input.placeholder='書名・キーワードで検索';input.value=mem.query||'';
 find.append(icon('find'),input);count.setAttribute('role','status');box.append(header,find,count,list);dlg.append(box);view.append(dlg);
 dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
 function filter(){
  mem.query=input.value;const terms=input.value.trim().split(/\s+/).map(normalize);
  const hits=books.filter(b=>terms.every(t=>normalize([b.title,b.type,b.description,...b.keywords].join(' ')).includes(t)));
  count.textContent=hits.length?hits.length+'冊':'該当する資料がありません';list.replaceChildren();
  for(const book of hits){
   const im=art(book.cover),copy=node('span');
   copy.append(tag(book),node('b',book.title),node('small',book.description));
   const row=button('',()=>{
    const r=im.getBoundingClientRect();mem.fromSearch=true;dlg.close();open(book,{getBoundingClientRect:()=>r});
   },'lib-row');row.dataset.id=book.id;row.append(im,copy);list.append(row);
  }
  if(!hits.length)list.append(button('すべての本を見る',()=>{input.value='';filter();input.focus()},'lib-reset'));
 }
 input.addEventListener('input',filter);
 function catalog(){if(busy)return;hide();filter();dlg.showModal();input.focus()}
 if(mem.fromSearch){delete mem.fromSearch;catalog();list.querySelector('[data-id="'+mem.selected+'"]')?.focus()}
 else if(mem.selected){const idx=books.findIndex(b=>b.id===mem.selected);buttons[idx]?.focus({preventScroll:true})}
}

function reader(ctx,book){
 // Positive means the next page is on the right, negative means it is on the left.
 let side=openingOf(book)==='right'?-1:1;
 const {root,route,audio,motion,signal}=ctx;
 let doc,task,job,seq=0,page=route.page,zoom=1,timer,url;
 const view=node('section',null,'lib-reader'),head=node('header',null,'lib-head'),sheet=node('div',null,'lib-sheet'),bar=node('div',null,'lib-bar'),pages=node('div',null,'lib-pages'),tools=node('div',null,'lib-tools');
 const status=node('div','読み込み中…','lib-loading'),fail=node('div',null,'lib-fail');
 const back=action('back','本棚に戻る',goBack,'lib-return');back.append(node('span','本棚に戻る'));
 const original=link('', '#','lib-btn lib-source');original.title='元のPDFを開く';original.setAttribute('aria-label',original.title);original.target='_blank';original.rel='noopener';original.append(icon('source'));original.hidden=true;
 const binding=button('',()=>{
  if(!fail.hidden)return;
  cancelFlip();side*=-1;
  const value=side<0?'right':'left';
  sessionOpenings.set(book.id,value);
  try{localStorage.setItem(openingKey(book),value)}catch{}
  setOpening();
  document.querySelector('#announcer').textContent=(side<0?'右開き。左':'左開き。右')+'へ読み進みます。';
 },'lib-btn lib-binding');
 head.append(node('h1',book.title),binding,back);
 const prev=action('prev','前のページ',()=>turn(page-1)),next=action('next','次のページ',()=>turn(page+1)),field=node('input'),total=node('span');
 field.inputMode='numeric';field.setAttribute('aria-label','ページ番号');field.autocomplete='off';

 const minus=action('minus','縮小',()=>magnify(zoom-.25)),plus=action('plus','拡大',()=>magnify(zoom+.25)),reset=button('100%',()=>magnify(1),'lib-zoom');
 reset.title='全体を表示';reset.setAttribute('aria-label',reset.title);tools.append(minus,reset,plus,original);
 status.setAttribute('role','status');fail.setAttribute('role','alert');fail.hidden=true;
 // The canvas stays intact while browsing. Only the final selection goes to PDF.js.
 const desk=node('div',null,'lib-desk'),strip=node('div',null,'flip-strip'),cache=new Map();
 const dock=node('div',null,'flip-dock'),track=node('div',null,'flip-track'),range=node('input'),hint=node('div',null,'flip-hint');
 let drag=null,preview=null,queued=0,wheelTimer=0,delta=0;
 const limit=n=>Math.max(1,Math.min(doc?.numPages||book.pages,n));
 const cells=[-1,0,1].map(i=>{const cell=node('div',null,'flip-cell');strip.append(cell);return cell});
 strip.setAttribute('aria-hidden','true');strip.hidden=true;
 desk.append(sheet,strip);range.type='range';range.min=1;range.step=1;range.max=book.pages;
 range.setAttribute('aria-label','ページを探す');range.title='ドラッグで全ページを早送り・早戻し';
 const first=node('span','1'),last=node('span',book.pages);
 track.append(first,range,last);dock.append(track,bar);bar.prepend(hint);
 function setOpening(){
  const right=side<0,label=right?'右開き':'左開き',other=right?'左開き':'右開き';
  view.dataset.binding=right?'right':'left';
  binding.replaceChildren(...(right?[icon('back'),label]:[label,icon('back')]));
  binding.title=other+'に切り替える';
  binding.setAttribute('aria-label',label+'。'+binding.title);
  track.dir=range.dir=right?'rtl':'ltr';
  range.title=right?'左へ進む・右へ戻る':'右へ進む・左へ戻る';
  prev.replaceChildren(icon(right?'next':'prev'));next.replaceChildren(icon(right?'prev':'next'));
  pages.replaceChildren(right?next:prev,field,total,right?prev:next);
  delete hint.dataset.mode;
  setHint();
  if(doc)updatePosition(page);
 }
 hint.id='flip-hint';sheet.setAttribute('aria-describedby',hint.id);
 function updatePosition(n){
  range.value=n;range.setAttribute('aria-valuetext',n+'ページ');
  range.style.setProperty('--filled',100*(n-1)/Math.max(1,Number(range.max)-1)+'%');
  field.value=n;
 }
 function setHint(){
  const on=preview!==null;
  desk.classList.toggle('can-flip',zoom<=1);
  if(hint.dataset.mode===(on?'flip':String(zoom)))return;
  hint.dataset.mode=on?'flip':String(zoom);
  hint.textContent=on?'離すとこのページを表示':zoom<=1?(side<0?'右にドラッグで次のページへ':'左にドラッグで次のページへ'):'拡大中は下のバーでページ移動';

  view.classList.toggle('flipping',on);
 }
 function warm(n){
  if(!book.previewDir||n<1||n>doc.numPages)return null;
  if(cache.has(n))return cache.get(n);
  const im=art(book.previewDir+'/'+n+'.webp');
  im.dataset.page=n;im.decoding='sync';
  im.onerror=()=>{im.hidden=true;im.parentElement?.classList.add('no-preview')};
  cache.set(n,im);
  return im;
 }
 function near(n){
  if(!doc||!book.previewDir)return;
  for(const k of [0,1,-1,2,-2,3,-3])warm(n+k);
  for(const k of cache.keys())if(Math.abs(k-n)>5)cache.delete(k);
 }
 function paint(){
  queued=0;
  if(preview===null||signal.aborted)return;
  const n=preview;
  const previous=Number(cells[1].dataset.page);
  for(const i of [1,0,2]){
   const k=n+(i-1)*side,box=cells[i];
   box.hidden=k<1||k>doc.numPages;
   if(box.hidden){delete box.dataset.page;box.replaceChildren();continue}
   if(box.dataset.page===String(k)&&box.firstElementChild)continue;
   const im=warm(k);box.dataset.page=k;
   box.classList.toggle('no-preview',!im||im.hidden);
   box.replaceChildren(...(im?[im]:[]));
  }
  if(motion.enabled&&previous&&Math.abs(n-previous)===1){
   const card=cells[1];card.getAnimations().forEach(a=>a.cancel());
   card.animate([{transform:'translateX('+Math.sign(n-previous)*side*8+'px)'},{transform:'none'}],{duration:95,easing:'ease-out'});
  }
  near(n);
 }
 function show(n){
  n=limit(n);
  if(n===preview)return;
  preview=n;updatePosition(n);setHint();
  if(!queued)queued=requestAnimationFrame(paint);
  strip.hidden=false;desk.classList.add('previewing');
 }
 function reveal(){
  strip.hidden=true;desk.classList.remove('previewing');
 }
 function endPreview(commit){
  clearTimeout(wheelTimer);wheelTimer=0;delta=0;
  const n=preview;
  if(n===null)return;
  if(queued){cancelAnimationFrame(queued);paint()}
  preview=null;setHint();
  if(commit&&n!==page){
   const dir=Math.sign(n-page);page=n;draw(dir,true);
  }else{reveal();updatePosition(page)}
 }
 function stopDrag(){
  const id=drag?.id;drag=null;
  if(id!=null&&sheet.hasPointerCapture(id))sheet.releasePointerCapture(id);
  desk.classList.remove('dragging');
 }
 function cancelFlip(){stopDrag();endPreview(false)}
 function stepSize(){return Math.min(33,Math.max(16,sheet.clientWidth/27))}
 sheet.addEventListener('pointerdown',e=>{
  if(!e.isPrimary){cancelFlip();return}
  if(!doc||e.button!==0||!fail.hidden||!sheet.querySelector('canvas'))return;
  if(zoom>1&&e.pointerType!=='mouse')return;
  if(preview!==null)endPreview(true);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,base:page,step:stepSize(),pan:zoom>1,sx:sheet.scrollLeft,sy:sheet.scrollTop};
  sheet.setPointerCapture(e.pointerId);
 });
 function move(e){
  if(!drag||drag.id!==e.pointerId)return;
  let x=drag.x-e.clientX,y=drag.y-e.clientY;
  if(drag.pan){sheet.scrollTo(drag.sx+x,drag.sy+y);desk.classList.add('dragging');return}
  if(!drag.active){
   if(Math.abs(y)>9&&Math.abs(y)>Math.abs(x)){stopDrag();return}
   if(Math.abs(x)<9||Math.abs(x)<Math.abs(y)*1.12)return;
   drag.active=true;desk.classList.add('dragging');
  }
  const off=side*x/drag.step;
  const next=drag.base+Math.sign(off)*Math.floor(Math.abs(off)+.5);
  if(next>doc.numPages||next<1){drag.x=e.clientX;drag.base=limit(next)}
  show(next);
 }
 // Keep a one-finger page flick from consuming the following tap as a scroll stop.
 sheet.addEventListener('touchmove',e=>{
  if(zoom<=1&&e.touches.length===1&&e.cancelable)e.preventDefault();
 },{passive:false});
 sheet.addEventListener('pointermove',move);
 sheet.addEventListener('pointerup',e=>{
  if(drag?.id!==e.pointerId)return;
  move(e);stopDrag();endPreview(true);
 });
 for(const event of ['pointercancel','lostpointercapture'])sheet.addEventListener(event,e=>{if(drag?.id===e.pointerId)cancelFlip()});
 sheet.addEventListener('wheel',e=>{
  if(!doc||drag||zoom>1||e.ctrlKey||!fail.hidden)return;
  const dx=e.shiftKey&&!e.deltaX?e.deltaY:e.deltaX;
  if(!dx||(!e.shiftKey&&Math.abs(dx)<Math.abs(e.deltaY)*1.2))return;
  e.preventDefault();
  delta+=side*dx*(e.deltaMode===1?14:e.deltaMode===2?110:1);
  const count=Math.trunc(delta/42);
  if(count){delta-=count*42;show((preview??page)+count)}
  clearTimeout(wheelTimer);wheelTimer=setTimeout(()=>endPreview(true),155);
 },{passive:false});
 range.addEventListener('input',()=>{if(doc)show(Number(range.value))});
 range.addEventListener('change',()=>endPreview(true));
 range.addEventListener('pointerup',()=>endPreview(true));
 range.addEventListener('pointercancel',cancelFlip);
 range.addEventListener('blur',()=>endPreview(true));
 addEventListener('blur',cancelFlip,{signal});
 signal.addEventListener('abort',()=>{clearTimeout(wheelTimer);cancelAnimationFrame(queued);for(const im of cache.values())if(!im.complete)im.removeAttribute("src");cache.clear()},{once:true});

 bar.append(pages,tools);view.append(head,desk,dock,status,fail);root.append(view);
 document.title=book.title+'｜図書館｜レキクラ';sheet.tabIndex=0;sheet.setAttribute('aria-label','本文');
 function sync(){
  range.disabled=!doc;range.max=doc?.numPages||book.pages;last.textContent=range.max;
  updatePosition(page);setHint();field.disabled=!doc;prev.disabled=!doc||page<=1;next.disabled=!doc||page>=doc.numPages;
  total.textContent='/ '+(doc?.numPages||book.pages);
  reset.textContent=Math.round(zoom*100)+'%';minus.disabled=!doc||zoom<=.75;plus.disabled=!doc||zoom>=4;reset.disabled=!doc;
  if(doc)history.replaceState(history.state,'',routeTo('library',book.id,page));
 }
 function problem(e){
  if(signal.aborted)return;
  cancelFlip();reveal();console.warn('PDF',e);status.hidden=true;fail.hidden=false;sheet.replaceChildren();
  fail.replaceChildren(node('div','資料を読み込めませんでした。'),button('もう一度読み込む',()=>doc?draw():load(),''),button('本棚に戻る',goBack,''));
 }
 async function load(){
  fail.hidden=true;status.hidden=false;sync();
  try{
   const [lib,raw]=await Promise.all([pdfjs(),readBytes(dir+book.file,signal)]);
   if(signal.aborted)return;
   if(!url)url=blobURL(raw,'application/pdf');original.href=url;original.hidden=false;
   task=lib.getDocument({data:raw,BinaryDataFactory:LocalData,useWorkerFetch:false,useSystemFonts:true,isEvalSupported:false,useWasm:false});
   doc=await task.promise;if(signal.aborted)return;
   page=Math.min(doc.numPages,page);draw();
  }catch(e){problem(e)}
 }
 async function draw(direction=0,fromFlip=false){
  const id=++seq;job?.cancel();fail.hidden=true;sync();status.hidden=fromFlip;
  const before=sheet.querySelector('canvas');
  const sx=(sheet.scrollLeft+sheet.clientWidth/2)/sheet.scrollWidth,sy=(sheet.scrollTop+sheet.clientHeight/2)/sheet.scrollHeight;
  try{
   const pdfpage=await doc.getPage(page);
   if(signal.aborted||id!==seq)return;
   const v=pdfpage.getViewport({scale:1}),pad=parseFloat(getComputedStyle(sheet).paddingLeft)*2;
   const scale=Math.max(.08,Math.min((sheet.clientWidth-pad)/v.width,(sheet.clientHeight-pad)/v.height))*zoom;
   const width=v.width*scale,height=v.height*scale,ratio=Math.min(2.2,Math.max(1.55,devicePixelRatio),Math.sqrt(13500000/(width*height)),7900/Math.max(width,height));
   const canvas=node('canvas');canvas.width=Math.ceil(width*ratio);canvas.height=Math.ceil(height*ratio);
   canvas.style.width=Math.floor(width)+'px';canvas.style.height=Math.floor(height)+'px';
   canvas.setAttribute('aria-label',book.title+'　'+page+'ページ');canvas.setAttribute('role','img');
   if(page===1&&book.firstPage){
    const photo=art(book.firstPage);await photo.decode();
    canvas.getContext('2d').drawImage(photo,0,0,canvas.width,canvas.height);
   }else{
    job=pdfpage.render({canvas,viewport:pdfpage.getViewport({scale:scale*ratio})});await job.promise;
   }
   if(signal.aborted||id!==seq)return;
   sheet.replaceChildren(canvas);status.hidden=true;
   if(preview===null){reveal();near(page)}
   sheet.scrollLeft=direction||!before?(side<0?sheet.scrollWidth:0):sx*sheet.scrollWidth-sheet.clientWidth/2;
   sheet.scrollTop=direction?0:sy*sheet.scrollHeight-sheet.clientHeight/2;
   if(direction&&before){
    audio.effect('leaf');
    if(!fromFlip)void motion.play(canvas,[{opacity:.58,transform:'translateX('+direction*side*14+'px) rotateY('+direction*side*9+'deg)'},{opacity:1,transform:'none'}],{duration:220},signal);
   }
   document.querySelector('#announcer').textContent=book.title+'　'+page+'ページ';
   pdfpage.cleanup();
  }catch(e){if(id===seq&&e.name!=='RenderingCancelledException')problem(e)}
 }
 function turn(n){if(!doc)return;cancelFlip();const next=Math.max(1,Math.min(doc.numPages,n));const dir=Math.sign(next-page);page=next;if(dir)draw(dir);else sync()}
 function magnify(n){if(!doc)return;cancelFlip();zoom=Math.max(.75,Math.min(n,4));draw()}
 field.addEventListener('focus',()=>field.select());
 field.addEventListener('blur',()=>{const val=field.value.normalize('NFKC').trim();if(/^\d+$/.test(val))turn(Number(val));else sync()});
 field.addEventListener('keydown',e=>{if(e.key==='Enter')field.blur();if(e.key==='Escape'){e.stopPropagation();field.value=page;field.blur()}});
 addEventListener('keydown',e=>{
  if(e.key==='Escape'&&(preview!==null||drag)){e.preventDefault();cancelFlip();return}
  if(e.ctrlKey||e.altKey||e.metaKey||e.target===field)return;
  if(e.target===range&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  const actions={Escape:goBack,ArrowLeft:()=>turn(page-side),ArrowRight:()=>turn(page+side),Home:()=>turn(1),End:()=>turn(doc?.numPages),'+':()=>magnify(zoom+.25),'-':()=>magnify(zoom-.25)};
  if(actions[e.key]){e.preventDefault();actions[e.key]()}
 },{signal});
 addEventListener('resize',()=>{cancelFlip();clearTimeout(timer);timer=setTimeout(()=>{if(doc&&!signal.aborted)draw()},130)},{signal});
 signal.addEventListener('abort',()=>{clearTimeout(timer);job?.cancel();task?.destroy().catch(()=>{});if(url)URL.revokeObjectURL(url);for(const c of sheet.querySelectorAll('canvas'))c.width=c.height=0},{once:true});
 setOpening();load();
}
return {mount,handles:()=>true};
})();

}