(()=>{
'use strict'
const T=window.THREE,pi=Math.PI,V=(...a)=>new T.Vector3(...a),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t
function parse(raw){
 let len=new DataView(raw).getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,len)))
 function attr(i){let a=doc.accessors[i],b=doc.bufferViews[a.bufferView],C=({5126:Float32Array,5125:Uint32Array,5121:Uint8Array})[a.componentType],n={VEC3:3,VEC4:4,SCALAR:1}[a.type]
 return new T.BufferAttribute(new C(raw,28+len+b.byteOffset,n*a.count),n,!!a.normalized)}
 return doc.nodes.map(o=>{let p=doc.meshes[o.mesh].primitives[0],g=new T.BufferGeometry()
 for(let [k,i] of Object.entries(p.attributes))g.setAttribute(({POSITION:'position',NORMAL:'normal',COLOR_0:'color'})[k],attr(i))
 const index=attr(p.indices)
 // Store exact integers in the narrowest safe format, reserving 65535 for restart.
 g.setIndex(g.attributes.position.count<65536?new T.Uint16BufferAttribute(index.array,1):index)
 let m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}));m.name=o.name;m.castShadow=m.receiveShadow=true;return m})
}
function inside(poly,x,z){
 let ok=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){let [a,b]=poly[i],[c,d]=poly[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)ok=!ok}
 return ok
}
function surface(data,season,mini=false){
 const u=mini?2:12,cv=document.createElement('canvas');cv.width=300*u;cv.height=200*u
 let c=cv.getContext('2d'),winter=season===3
 c.scale(u,u);c.translate(150,100)
 function line(r,w,col,d=[]){c.beginPath();for(let p of r)c.lineTo(...p);c.lineWidth=w;c.strokeStyle=col;c.setLineDash(d);c.stroke()}
 function rect(x,z,w,d,col){c.fillStyle=col;c.fillRect(x-w/2,z-d/2,w,d)}
 function shade(x,z,w,d,op){c.save();c.translate(x,z);c.scale(w,d);let a=c.createRadialGradient(0,0,0,0,0,.68);a.addColorStop(0,'rgba(26,54,56,'+op+')');a.addColorStop(1,'rgba(26,54,56,0)');rect(0,0,1.4,1.4,a);c.restore()}
 if(mini){rect(0,0,300,200,'#3897b4');c.beginPath();for(let poly of data.land){c.moveTo(...poly[0]);poly.slice(1).forEach(p=>c.lineTo(...p));c.closePath()}c.clip()}
 rect(0,0,300,200,mini?'#88be95':['#b4d76c','#97cd6b','#dcbc68','#eff8ff'][season])
 if(!mini){
 let seed=339,rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<5600;i++)rect(rnd()*278-135,rnd()*144-93,.22+rnd()*.46,.11+rnd()*.24,i%2?'#ffffed4d':'#30704522')
 for(let p of data.land){let r=p.concat([p[0]]);line(r,6.2,'#dfd6ba');line(r,2.1,'#f7ebd3');line(r,.6,'#82979f')}
 line([[-45,21],[-25,43],[-14,55]],15,winter?"#c9deea":"#c5bba8")
 for(let [x,z,w,d,t] of data.pads)if(t==='stone'){rect(x,z,w,d,winter?'#dbe9f2':'#e4d6ba');shade(x,z,w*1.57,d*1.6,.64)}
 for(let [x,z,w,d,t] of data.pads)if(t==='shade')shade(x+.35,z+.15,w*1.3,d*1.22,.5)
 }
 c.lineCap='round';c.lineJoin='round'
 for(let [w,col] of mini?[[5,'#faf4dd']]:[[12.5,winter?'#d5e4f1':'#e3d8c5'],[10.3,'#abb1ac'],[9.96,'#fffce8'],[9.48,'#676e78'],[9.17,winter?'#99a9b8':'#737e87']])for(let r of data.roads)line(r,w,col)
 if(!mini){
 c.lineCap='butt'
 for(let r of data.roads)line(r,.16,'#fffae6',[2.27,2.03])
 for(let [x,z,a] of [[37,27,0],[54,27,0],[42,-44,0],[110,16,1.68],[-61,2.6,.06],[-35,12,-.74]]){
 c.save();c.translate(x,z);c.rotate(a);for(let i=-4;i<=4;i++)rect(0,i*.92,2.62,.45,'#fff9ed');c.restore()}
 for(let p of data.vistas){c.beginPath();c.arc(p.x,p.z,3.45,0,pi*2);c.fillStyle='#f2a649';c.fill();c.fillStyle='white';c.font='bold 4px Arial';c.textAlign='center';c.fillText('P',p.x,p.z+1.4)}

 for(let [x,z,w,d] of data.blocks)if(w>2)shade(x,z,2.9*w,3.1*d,.48)
 for(let p of data.spots)shade(p.x+.2,p.z+.3,6.8*p.scale,6.8*p.scale,.8)
 for(let p of data.extra){c.beginPath();c.arc(p.x,p.z,1.69,0,pi*2);c.fillStyle='#ffeebc5c';c.fill();c.lineWidth=.17;c.setLineDash([.71,.22]);c.strokeStyle='#fff7cf';c.stroke()}
 }
 return cv
}
function environment(scene){
 let uniforms={tm:{value:0},hi:{value:new T.Color()},lo:{value:new T.Color()},deep:{value:new T.Color()},shallow:{value:new T.Color()},sun:{value:new T.Color()},sd:{value:V()},strength:{value:1},wind:{value:4}}
 const vertexShader='varying vec3 wp;void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}'
 const common=`varying vec3 wp;uniform vec3 hi,lo,deep,shallow,sun,sd;uniform float tm,strength,wind;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
 `
 function mesh(g,code){let o=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader,side:T.DoubleSide,fragmentShader:common+'void main(){vec3 v=normalize(wp-cameraPosition);'+code+'\n#include <colorspace_fragment>\n}'}));scene.add(o);return o}
 let sky=mesh(new T.SphereGeometry(750,40,22),`
 float d=length(v-sd);
 vec3 col=mix(lo,hi,smoothstep(-.04,.38,v.y));
 col+=strength*sun*(.28*exp(-d*4.)+.55*exp(-d*14.));
 col=mix(col,sun*vec3(1.7,1.5,1.2),strength*(1.-smoothstep(.055,.058,d)));
 gl_FragColor=vec4(col,1.);`)
 let sea=mesh(new T.PlaneGeometry(1220,1220),`
 vec2 p=wp.xz;float t=tm*(.52+wind*.05);
 float f=noise(p*.076+vec2(t*.13,0.));
 float wave=noise(p*vec2(.52,2.78)+vec2(t,-t)+f*3.);
 float q=sin(p.y*2.2+f*9.+t)+sin(p.x*.95+p.y*1.47+wave*.58-t);
 float d=length(wp-cameraPosition);
 vec3 col=mix(shallow,deep,smoothstep(26.,107.,p.y+f*20.+max(-p.x-88.,0.)+wave*4.));
 col*=.86+f*.22+q*.045;
 col+=vec3(.41,.58,.62)*smoothstep(1.88,1.99,q)*(.32+strength*.68);
 float ray=length(normalize(v.xz)-normalize(sd.xz));
 float glint=exp(-max(.0,ray-.03)*9.)*smoothstep(.24,.67,wave+q*.07);
 col=mix(col,lo,smoothstep(75.,430.,d)*.86);
 col+=strength*sun*glint*1.72;
 gl_FragColor=vec4(col,1.);`)
 sky.renderOrder=-5;sky.material.depthWrite=false;sea.rotation.x=-pi/2;sea.position.y=-.92
 let sunsetTime=0,lastTime=0,previousDay=-1;let key=new T.DirectionalLight(0xfff6de,2.22),hemi=new T.HemisphereLight(0xfffaff,0xffecd0,1.78)
 key.castShadow=true;key.shadow.mapSize.set(1536,1536);Object.assign(key.shadow.camera,{left:-49,right:49,top:49,bottom:-49,near:.2,far:200});key.shadow.normalBias=.058;key.shadow.bias=-.00036;key.shadow.radius=3
 scene.add(key,hemi,key.target);scene.fog=new T.Fog(0xbce8ef,83,243)
 function set({day:d,sky:s,wind:w}){
 let night=d===3,dim=s>0;if(previousDay!==d){sunsetTime=lastTime;previousDay=d}
 let arr=[[0x68bae4,0xffe5ab,0x337cba,0x4ac4ce,0xffda94],[0x52b8f3,0xc9f2fd,0x1576b4,0x1ac4cb,0xfffcd3],[0x6452a3,0xff9259,0x764c76,0xba7282,0xffbc5c],[0x091636,0x344d77,0x102450,0x164966,0xc6e7ff]][d]
 ;['hi','lo','deep','shallow','sun'].forEach((k,i)=>uniforms[k].value.set(arr[i]).lerp(new T.Color(night?0x1e3152:s===2?0x7995b0:0xc7d5e1),dim?.52:0))
 uniforms.sd.value.set(d===0?.58:-.31,[.22,.71,.069,.43][d],1).normalize()
 uniforms.strength.value=dim?.12:night?.47:d===2?1:.51;uniforms.wind.value=w
 key.color.set(arr[4]);key.intensity=(dim?.7:2.15)*(night?.27:1);key.castShadow=!dim&&!night
 hemi.color.set(night?0x869ddb:d===2?0xffe0de:0xfffcff);hemi.groundColor.set(night?0x56678e:0xf9e6db);hemi.intensity=night?.86:dim?1.55:1.72
 scene.fog.color.copy(uniforms.lo.value)
 }
 return {key,set,restart(){sunsetTime=lastTime},update(cam,car,t,env,wide){let d=env.day;uniforms.tm.value=t;lastTime=t;if(d===2){let k=(1-Math.cos(Math.min(1,(t-sunsetTime)/95)*pi))/2;uniforms.sd.value.set(Math.sin(env.sunAngle??-.30),.068-k*.099,Math.cos(env.sunAngle??-.30)).normalize()}sky.position.copy(cam.position)
 key.position.copy(car).add(V(d===0?41:-46,d===2?36:71,d===2?68:-30));key.target.position.copy(car)
 scene.fog.near=wide?Math.max(310,cam.position.length()+90):env.sky===2?43:77;scene.fog.far=wide?Math.max(610,cam.position.length()+380):env.sky===2?145:240}}
}
// The three large town meshes cover the entire map. Test contiguous triangle
// ranges separately for the eye and the directional shadow camera. Never reuse
// the eye mask for the shadow map: off-screen trees still cast visible shadows.
function townVisibility(models,camera,key){
 const vp=new T.Matrix4(),eye=new T.Frustum(),point=V()
 function prepare(mesh){
  const g=mesh.geometry,src=g.index.array,xyz=g.attributes.position
  const ranges=[],step=3*48
  for(let start=0;start<src.length;start+=step){
   const end=Math.min(start+step,src.length),bounds=new T.Box3()
   for(let j=start;j<end;j++)bounds.expandByPoint(point.fromBufferAttribute(xyz,src[j]))
   const windScale=mesh===models.trees ? .002*Math.max(Math.abs(bounds.min.y),Math.abs(bounds.max.y)):0
   const box=bounds.applyMatrix4(mesh.matrix).expandByScalar(.08)
   ranges.push({start,end,box,windScale,min:box.min.x,max:box.max.x})
  }
  // One stable buffer, two disjoint ranges. Change only the pass whose mask changed.
  const packed=new T.BufferAttribute(new src.constructor(src.length*2),1).setUsage(T.DynamicDrawUsage)
  g.setIndex(packed)
  function pass(offset){
   const mask=new Uint8Array(ranges.length)
   let length=0
   function select(frustum){
    let changed=false
    for(let j=0;j<ranges.length;j++){
     let visible=+frustum.intersectsBox(ranges[j].box)
     if(visible!==mask[j]){mask[j]=visible;changed=true}
    }
    if(!changed)return
    length=0
    for(let j=0;j<ranges.length;j++){
     if(!mask[j])continue
     const start=ranges[j].start
     while(mask[j+1])j++
     const end=ranges[j].end
     packed.array.set(src.subarray(start,end),offset+length)
     length+=end-start
    }
    if(length){packed.addUpdateRange(offset,length);packed.needsUpdate=true}
   }
   return {select,bind(){g.setDrawRange(offset,length)}}
  }
  const main=pass(0),shadow=pass(src.length)
  mesh.onBeforeShadow=shadow.bind
  mesh.onBeforeRender=main.bind
  let lastWind
  return wind=>{
   packed.clearUpdateRanges()
   if(mesh===models.trees&&wind!==lastWind){
    lastWind=wind
    for(const r of ranges){
     const dx=r.windScale*Math.abs(wind)
     r.box.min.x=r.min-dx;r.box.max.x=r.max+dx
    }
   }
   main.select(eye)
   if(key.castShadow)shadow.select(key.shadow.getFrustum())
  }
 }
 const selectors=[models.town,models.trees,models.trunks].filter(m=>m&&!m.matrixAutoUpdate).map(prepare)
 return wind=>{
  eye.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  if(key.castShadow){
   key.updateMatrixWorld();key.target.updateMatrixWorld()
   // Mirror the renderer's projection refresh when allocating its first shadow map.
   if(!key.shadow.map)key.shadow.camera.updateProjectionMatrix()
   key.shadow.updateMatrices(key)
  }
  for(const select of selectors)select(wind)
 }
}
// Retiring a busy context synchronously can block the navigation thread.
// Release Three.js resources now. Wait for the final GPU fence off the frame path.
function retireGL(gl){
 if(!gl||gl.isContextLost())return
 const lose=gl.getExtension('WEBGL_lose_context')
 if(!lose)return
 const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
 if(!fence){lose.loseContext();return}
 gl.flush()
 const limit=performance.now()+30000
 function poll(){
  if(gl.isContextLost())return
  if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED&&performance.now()<limit){
   setTimeout(poll,100);return
  }
  gl.deleteSync(fence)
  lose.loseContext()
 }
 setTimeout(poll,80)
}
function buildVillage(scene,raw,data,art,env){
 const car=new T.Group(),body=new T.Group(),models={},wheels=[],rotors=[],boats=[],glass=[],lots=[],trees={time:{value:0},wind:{value:0}}
 scene.add(car);car.add(body)
 for(let o of parse(raw)){
 let k=o.name;models[k]=o
 if(data.motion[k]){let [x,y,z,r]=data.motion[k];o.position.set(x,y,z);o.rotation.y=r}
 if(k.startsWith('wheel')){wheels.push(o);o.rotation.order='YXZ';car.add(o);continue}
 if(['suv','head','brake'].includes(k)){body.add(o);continue}
 if(k.startsWith('boat'))boats.push(o)
 if(k.startsWith('rotor'))rotors.push(o)
 if(k.endsWith('_glass')||k==='lamps')glass.push(o)
 if(k==='trees'){o.material.onBeforeCompile=shader=>{Object.assign(shader.uniforms,trees);shader.vertexShader='uniform float time,wind;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=.002*wind*position.y*sin(position.x*.57+time*2.2+position.z*.3);')}}
 if(!/^(boat|rotor|bottle)/.test(k)){o.updateMatrix();o.matrixAutoUpdate=false}
 scene.add(o)
 }
 const exhibits=parse(art)
 for(let [i,obj] of exhibits.entries()){
  let p=data.spots[i]
  obj.position.set(p.x,.024,p.z);obj.rotation.y=p.angle;obj.scale.setScalar(p.scale)
  obj.updateMatrix();obj.matrixAutoUpdate=false
  obj.geometry.computeBoundingBox();obj.geometry.computeBoundingSphere()
  p.height=obj.geometry.boundingBox.max.y*p.scale
  obj.material.emissive.setRGB(.025,.021,.016)
  scene.add(obj)
 }
 for(let k of Object.keys(models))if(/^lot\d+$/.test(k)||k.startsWith('tunnel')){
 let parts=[models[k],models[k+'_roof'],models[k+'_glass']].filter(Boolean),bounds=new T.Box3().setFromObject(parts[0]);lots.push({parts,bounds,k})
 }
 for(let [x,y,z,w,h,title,bg,fg,r,g] of data.signs){
 let c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);let ctx=c.getContext('2d')
 ctx.fillStyle=bg;ctx.fillRect(0,0,512,c.height);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.round(c.height*.75)+'px "Yu Gothic", sans-serif';ctx.fillStyle=fg;ctx.fillText(title,256,c.height*.54,475)
 let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 let m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));m.position.set(x,y,z);m.rotation.y=r;scene.add(m);lots.find(l=>l.k===g)?.parts.push(m)
 }
 let ground=new T.MeshLambertMaterial({side:T.DoubleSide})
 let polys=[...data.land,...data.bridges.map(([z,x])=>[[x-8.5,z-6.08],[x+8.5,z-6.08],[x+8.5,z+6.08],[x-8.5,z+6.08]])]
 polys.forEach((poly,i)=>{
 let geo=new T.ShapeGeometry(new T.Shape(poly.map(([x,z])=>new T.Vector2(x,-z)))),p=geo.attributes.position
 for(let j=0;j<p.count;j++)geo.attributes.uv.setXY(j,(p.getX(j)+150)/300,(p.getY(j)+100)/200)
 geo.rotateX(-pi/2);let top=new T.Mesh(geo,ground);top.receiveShadow=true;top.position.y=i>=2?.018:0;scene.add(top)
 let sides=[];for(let j=0;j<poly.length;j++){let [x,z]=poly[j],[a,b]=poly[(j+1)%poly.length];sides.push(x,0,z,a,0,b,x,-2,z,a,0,b,a,-2,b,x,-2,z)}
 let wall=new T.BufferGeometry();wall.setAttribute('position',new T.Float32BufferAttribute(sides,3));wall.computeVertexNormals();scene.add(new T.Mesh(wall,new T.MeshLambertMaterial({color:0x85939c,side:T.DoubleSide})))
 })
 let season=-1
 function seasonLight(){
 let night=env.day===3,snow=env.season===3
 if(season!==env.season){season=env.season;ground.map?.dispose();ground.map=new T.CanvasTexture(surface(data,season));ground.map.colorSpace=T.SRGBColorSpace;ground.map.anisotropy=4;ground.needsUpdate=true}
 models.trees.material.color.set([0xdfffab,0xffffff,0xff9536,0xdfefff][season]);models.trees.material.emissive.set(snow?night?0x172333:0x98adb7:season===2?night?0x320900:0xac3208:0)
 for(let [n,o] of Object.entries(models))if(n.endsWith('_roof')||n==='ridge'){o.material.emissive.set(snow?night?0x475775:0xd5dfea:0);o.material.color.set(snow?0x555555:0xffffff)}
 for(let o of glass)o.material.emissive.set(night?0xffb146:env.day===2?0x8f4211:0)
 trees.wind.value=env.wind
 }
 function animateVillage(t,dt,w){
 for(let i=0;i<10;i++)models['bottle'+i].position.z=11.4+((i*1.73+t*1.3)%17.3)
 trees.time.value=t
 for(let o of rotors)o.rotation.z-=dt*w*.24
 boats.forEach((o,i)=>{o.position.y=-.55+Math.sin(t*1.7+i)*.135;o.rotation.z=Math.sin(t*1.36+i)*.058})
 }
 return {car,body,models,wheels,rotors,boats,glass,lots,trees,exhibits,ground,seasonLight,animateVillage}
}
const departure={x:25,z:25.5,yaw:-pi/2}
// Miniature is in museum units, its child village stays in the drive coordinate system.
window.KDDiorama=function(raw,art,data,env){
 const root=new T.Group(),village=new T.Group(),unit=.029,midZ=-35
 root.add(village);village.scale.setScalar(unit);village.position.z=-midZ*unit
 const {car,models,trees,boats,exhibits,ground,seasonLight,animateVillage}=buildVillage(village,raw,data,art,env)
 car.position.set(departure.x,.035,departure.z);car.rotation.y=departure.yaw
 const pos=(x,y,z)=>[x*unit,y*unit,(z-midZ)*unit]
 const anchors=data.spots.map(p=>pos(p.x,p.height*.44,p.z))
 const start=pos(departure.x,1.1,departure.z)
 const base=(width,depth,top,bottom,color)=>{
  const o=new T.Mesh(new T.BoxGeometry(width,top-bottom,depth),new T.MeshStandardMaterial({color,roughness:.54}))
  o.position.set(0,(top+bottom)/2,midZ);village.add(o);return o
 }
 base(446,280,-1.02,-11.1,0x176184)
 base(447,281,-11.1,-12.35,0xe7bf77)
 base(449,283,-12.35,-18.4,0x203e50)
 base(443,277,-18.4,-20.28,0x122937)
 const seaMat=new T.MeshLambertMaterial({color:0x22b8c4})
 const time={value:0},wind={value:0}
 seaMat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{rkTime:time,rkWind:wind})
  s.vertexShader='varying vec2 rkSea;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrkSea=position.xy;')
  s.fragmentShader=`varying vec2 rkSea; uniform float rkTime,rkWind;
   float rkHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float rkNoise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(rkHash(i),rkHash(i+vec2(1,0)),f.x),mix(rkHash(i+vec2(0,1)),rkHash(i+vec2(1)),f.x),f.y);
   }
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 p=rkSea;float t=rkTime*(.48+.063*rkWind);
   float f=sin(.086*p.x+.11*p.y+.5*t)+.52*sin(.157*p.x-.04*p.y-.76*t);
   float d=smoothstep(58.,141.,max(-p.y+f*7.,abs(p.x)-66.+f*8.));
   vec3 water=mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.46,.42,.71),d);
   float n=rkNoise(p*.10+vec2(.07*t,0.));
   float wave=rkNoise(p*vec2(.29,1.35)+vec2(.29*t,-.46*t)+n*2.7);
   float foam=sin(p.y*2.2+n*8.+t)+sin(.79*p.x+1.6*p.y+wave*2.-t);
   diffuseColor.rgb=water*(.80+.043*f+.15*n+.21*wave+.025*foam)+vec3(.46,.62,.68)*smoothstep(1.81,1.99,foam)*smoothstep(.4,.88,wave);
  `)
 }
 const water=new T.Mesh(new T.PlaneGeometry(446,280),seaMat)
 water.rotation.x=-pi/2;water.position.set(0,-.92,midZ);water.receiveShadow=true;village.add(water)
 const reverse=new Map(exhibits.map((o,i)=>[o,i]))
 function refresh(){
  seasonLight()
  seaMat.color.set([0x38afbc,0x1cbfc9,0xb78397,0x236494][env.day])
  models.head.material.emissive.set(env.day>=2?0xffdf92:0)
 }
 let selected=-2
 function update(t,dt,w,j){
  time.value=t;wind.value=w;trees.wind.value=w;animateVillage(t,dt,w)
  if(selected!==j){
   selected=j
   exhibits.forEach((o,i)=>o.material.emissive.set(i===j?0x393125:0x141615))
  }
 }
 function pick(hit){
  if(reverse.has(hit.object))return reverse.get(hit.object)
  if(hit.object.name.startsWith('rotor'))return 8
  if(boats.includes(hit.object))return 7
  if(hit.object.name.startsWith('bottle'))return -1
  const [x,,z]=hit.point.toArray()
  let best=-1,d=.29
  anchors.forEach(([a,,b],i)=>{let e=Math.hypot(a-x,b-z);if(e<d){d=e;best=i}})
  return best
 }
 // Keep triangles close to the ground small for the software renderer's near-plane test.
 function softwareTerrain(){
  const mesh=new T.PlaneGeometry(446,280,100,70)
  water.geometry.dispose();water.geometry=mesh
  for(const obj of village.children)if(obj.material===ground){
   const g=obj.geometry,a=g.attributes.position,v=[],uv=[]
   function split(p,q,r){
    const d=p.distanceToSquared(q),e=q.distanceToSquared(r),f=r.distanceToSquared(p)
    if(Math.max(d,e,f)<=64){
     for(const u of [p,q,r]){v.push(u.x,0,u.z);uv.push((u.x+150)/300,(100-u.z)/200)}
     return
    }
    if(e>d&&e>=f)[p,q,r]=[q,r,p]
    else if(f>d&&f>e)[p,q,r]=[r,p,q]
    const mid=p.clone().lerp(q,.5)
    split(p,mid,r);split(mid,q,r)
   }
   const arr=g.index.array
   for(let i=0;i<arr.length;i+=3)split(...[0,1,2].map(k=>V().fromBufferAttribute(a,arr[i+k])))
   const out=new T.BufferGeometry()
   out.setAttribute('position',new T.Float32BufferAttribute(v,3))
   out.setAttribute('uv',new T.Float32BufferAttribute(uv,2));out.computeVertexNormals()
   obj.geometry=out;g.dispose()
  }
 }
 root.village={start,anchors,spots:data.spots,refresh,update,pick,softwareTerrain}
 return root
}


function world(canvas,raw,data,env,art,animate=true){
 const renderer=window.KDRenderer({canvas,antialias:true,powerPreference:'high-performance'},env,data),scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.19,1000)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const weather=environment(scene)
 const {car,body,models,wheels,rotors,boats,glass,lots,trees,exhibits,ground,seasonLight,animateVillage}=buildVillage(scene,raw,data,art,env)
 const selectTown=renderer.isWebGLRenderer?townVisibility(models,camera,weather.key):null
 const glow=new T.SpotLight(0xffecb3,0,18,.59,.7,1.1);glow.position.set(0,1.37,-2.18);glow.target.position.set(0,0,-10);car.add(glow,glow.target)
 let shadowTex=document.createElement('canvas');shadowTex.width=shadowTex.height=128
 let cc=shadowTex.getContext('2d'),gr=cc.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'#111c32df');gr.addColorStop(.53,'#1421398a');gr.addColorStop(1,'#0000');cc.fillStyle=gr;cc.fillRect(0,0,128,128)
 let shadow=new T.Mesh(new T.PlaneGeometry(4.45,7.46),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowTex),transparent:true,depthWrite:false}));shadow.rotation.x=-pi/2;shadow.position.y=.057;car.add(shadow)
 let clouds=[],cloudMat=new T.MeshLambertMaterial({color:0xffffff}),puff=new T.IcosahedronGeometry(1,1)
 for(let i=0;i<18;i++){let g=new T.Group();for(let j=0;j<5;j++){let m=new T.Mesh(puff,cloudMat);m.position.set(j*3,Math.sin(j*.8)*1.45,Math.cos(j)*1.7);m.scale.set(4,1.8+Math.random()*2,3.3);m.updateMatrix();m.matrixAutoUpdate=false;g.add(m)}
 g.position.set((i*67)%320-160,23+i%5*3,i%2?117:-103);clouds.push(g);scene.add(g)}
 let drops=new Float32Array(1050*3);for(let i=0;i<drops.length;i++)drops[i]=Math.random()*52-26
 let dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(drops,3))
 let rain=new T.Points(dg,new T.PointsMaterial({transparent:true,opacity:.8,depthWrite:false}));rain.frustumCulled=false;scene.add(rain)
 function refresh(){
 weather.set(env);let night=env.day===3
 seasonLight()
 glow.intensity=night?31:env.day===2?9:0;models.head.material.emissive.set(glow.intensity?0xffe097:0)
 rain.visible=env.sky>=2;rain.material.size=env.sky===2?.085:.18;rain.material.color.set(env.sky===2?0xacddff:0xffffff)
 trees.wind.value=env.wind;cloudMat.color.set(env.sky===2?0x7f95a7:0xffffff)
 }
 refresh()
 let state={...departure,v:0,steer:0,mode:0,zoom:1,hit:false},target=V(),facing=state.yaw,roll=0,pitch=0,snap=true,elapsed=0
 function blocked(x,z){
 if(!data.land.some(p=>inside(p,x,z))&&!data.bridges.some(([b,a])=>Math.abs(x-a)<9&&Math.abs(z-b)<5.3))return true
 if(z<-58||x< -106||x>144||z>67)return true
 for(let [b,a] of data.bridges)if(Math.abs(x-a)<8.56&&Math.abs(z-b)>4.5&&Math.abs(z-b)<6.39)return true
 for(let [a,b,w,d] of data.blocks){let dx=Math.max(0,Math.abs(x-a)-w),dz=Math.max(0,Math.abs(z-b)-d);if(dx*dx+dz*dz<1.25)return true}
 for(let p of data.spots)if((p.x-x)**2+(p.z-z)**2<(2.7*p.scale+1.13)**2)return true
 let dx=x+77.5,dz=z-17.62
 if(Math.abs(.925*dx+.381*dz)<8&&Math.abs(-.381*dx+.925*dz)>4.02&&Math.abs(-.381*dx+.925*dz)<8.14)return true
 return false
 }
 function valid(x,z,a){
 for(let d of [-1.15,0,1.15]){let X=x+Math.sin(a)*d,Z=z+Math.cos(a)*d
 if(blocked(X,Z))return false
 for(let side of [-1,1]){let xx=X+Math.cos(a)*side*1.15,zz=Z-Math.sin(a)*side*1.15
 if(!data.land.some(p=>inside(p,xx,zz))&&!data.bridges.some(([b,u])=>Math.abs(xx-u)<9&&Math.abs(zz-b)<5.28))return false}
 }return true
 }
 function reset(){Object.assign(state,{...departure,v:0,steer:0,mode:0,zoom:1,hit:false});snap=true}
 function drive(keys,dt){
 let s=state,prev=s.v,dir=+!!keys.up-!!keys.down,b=!!keys.stop||dir*s.v<0
 let drag=keys.stop?24:b?17:dir?0:2.6+Math.abs(s.v)*.2
 if(drag)s.v=Math.sign(s.v)*Math.max(0,Math.abs(s.v)-drag*dt)
 else s.v=clamp(s.v+dir*dt*(9.8-.25*Math.abs(s.v)),-7.8,17.4)
 let steer=(+!!keys.left-!!keys.right)*.59/(1+.047*Math.abs(s.v))
 s.steer=mix(s.steer,steer,1-Math.exp(-dt*8.9))
 let a=s.yaw+s.v*Math.tan(s.steer)*dt/2.8,dx=-Math.sin(a)*s.v*dt,dz=-Math.cos(a)*s.v*dt
 if(valid(s.x+dx,s.z+dz,a)){s.x+=dx;s.z+=dz;s.yaw=a;s.hit=false}
 else if(valid(s.x+dx,s.z+dz,s.yaw)){s.x+=dx;s.z+=dz}
 else {s.hit=true;s.v=0}
 roll=mix(roll,-s.steer*s.v*.018,1-Math.exp(-dt*8));pitch=mix(pitch,clamp((s.v-prev)*.2,-.078,.05),1-Math.exp(-dt*7))
 for(let o of wheels){o.rotation.x-=s.v*dt/.56;if(o.position.z<0)o.rotation.y=s.steer}
 models.brake.material.emissive.set(b||keys.down?0xff1703:env.day===3?0x5a0902:0)
 }
 function resize(){let w=canvas.clientWidth,h=canvas.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.55,Math.sqrt(2350000/(w*h))));renderer.setSize(w,h,false)}
 resize()
 const wingGeometry=new T.ConeGeometry(.145,1.02,5),birdGeometry=new T.IcosahedronGeometry(.19,0)
 const gulls=[]
 for(let i=0;i<9;i++){
 let g=new T.Group(),mat=new T.MeshLambertMaterial({color:0xfffcf4})
 for(let j of [-1,1]){let wing=new T.Mesh(wingGeometry,mat);wing.rotation.z=j*1.22;wing.position.set(-j*.47,.14,0);g.add(wing)}
 let body=new T.Mesh(birdGeometry,mat);body.scale.set(1,.85,2.3);g.add(body);gulls.push(g);scene.add(g)
 }
 let storyBlend=0, lastStory=null
 const obstructionRay=new T.Ray(),hitPoint=V(),eyeDirection=V()
 const focusPoint=V(),focusOffset=V(),basePoint=V()
 function frame(dt,keys,paused,intro){
 let s=state
 if(!paused){let n=Math.ceil(dt*75);for(let i=0;i<n;i++)drive(keys,dt/n);elapsed+=dt}
 let t=elapsed,w=env.wind
 car.position.set(s.x,.035,s.z);car.rotation.y=s.yaw;body.rotation.z=roll;body.rotation.x=pitch
 let follow=s.mode===1,wide=s.mode===2,view=s.mode===3
 let smooth=snap?1:1-Math.exp(-dt*7.4)
 facing+=Math.atan2(Math.sin(s.yaw-facing),Math.cos(s.yaw-facing))*smooth
 let aim=V(s.x-Math.sin(s.yaw)*s.v*.22,.85,s.z-Math.cos(s.yaw)*s.v*.22)
 let r=s.zoom*(camera.aspect<.93?1.24:1)*(1+Math.abs(s.v)*.008)
 let offset=V(-20,29,24).multiplyScalar(r)
 if(follow){r=Math.max(.88,r);aim.set(s.x,.85,s.z);offset.set(Math.sin(facing)*17,9.6,Math.cos(facing)*17).multiplyScalar(r);aim.add(V(-Math.sin(facing)*2.7,.85,-Math.cos(facing)*2.7))}
 if(wide){aim.set(0,0,-8);offset.set(0,1,.54).normalize().multiplyScalar(Math.max(303,380/camera.aspect));camera.far=Math.max(1250,offset.length()+680);camera.updateProjectionMatrix()}
 let lens=s.vista?(camera.aspect<.9?69:56):43; if(camera.fov!==lens){camera.fov=lens;camera.updateProjectionMatrix()}
 if(s.vista){
 let v=s.vista,u=Math.sin(v.dir),q=Math.cos(v.dir);aim.set(s.x+u*3,5.45,s.z+q*3);offset.set(-u*24,1.52,-q*24)
 }else if(view){r=Math.max(.95,r);aim.set(s.x-1.5,3.85,s.z+5);offset.set(6.26,3.5,-20).multiplyScalar(r)}
 if(intro){offset.multiplyScalar(1+intro*1.38);offset.y+=24*intro}
 // Both views share a camera. Shift the projection so the subject stays in the open part of the screen.
 if(s.story)lastStory=s.story
 if(lastStory){
  storyBlend=clamp(storyBlend+(s.story?1:-1)*(animate?dt/.78:1),0,1)
  const f=storyBlend*storyBlend*(3-2*storyBlend)
  let p=lastStory,portrait=canvas.clientWidth<680&&canvas.clientHeight>canvas.clientWidth
  const ratio=portrait?1:Math.min(.49,440/canvas.clientWidth)
  const room=portrait?Math.min(camera.aspect,.445):Math.min(.92,camera.aspect*(1-ratio))
  let [x,y,z,a,span]=p.focus||[p.x,p.height*.43,p.z,p.angle+.31,10.65*p.scale]
  let dist=span/Math.max(.2,room),pitch=p.focus?.[0]===99?.79:.57
  focusPoint.set(x,y,z)
  focusOffset.set(Math.sin(a)*Math.cos(pitch),Math.sin(pitch),Math.cos(a)*Math.cos(pitch)).multiplyScalar(dist)
  aim.lerp(focusPoint,f);offset.lerp(focusOffset,f)
  camera.projectionMatrix.elements[8]=portrait?0:f*ratio
  camera.projectionMatrix.elements[9]=portrait?-.53*f:0
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  if(!storyBlend)lastStory=null
  smooth=1
 }
 target.lerp(aim,smooth);camera.position.lerp(aim.clone().add(offset),smooth);camera.lookAt(target);camera.updateMatrixWorld();snap=false
 s.approached=storyBlend>.74
 let inspecting=storyBlend>.48
 basePoint.copy(inspecting?focusPoint:car.position)
 if(!inspecting)basePoint.y+=1.4
 let ray=obstructionRay.set(basePoint,eyeDirection.copy(camera.position).sub(basePoint).normalize()),point=hitPoint
 const eyeDistance=camera.position.distanceTo(basePoint)
 for(let l of lots){let hide=(!wide||inspecting)&&ray.intersectBox(l.bounds,point)&&point.distanceTo(basePoint)<eyeDistance&&!l.bounds.containsPoint(basePoint)
 for(let m of l.parts){let alpha=hide?.17:1;if(m.material.opacity!==alpha){m.material.transparent=hide;m.material.depthWrite=!hide;m.material.opacity=alpha;m.material.needsUpdate=true}}}
 for(let [i,g] of gulls.entries()){let u=t*.17+i*2.4;g.position.set(-48+i*10+12*Math.sin(u),5+i%4*2+1.6*Math.sin(u*2),64+18*Math.cos(u)+i*2);g.rotation.y=u+pi/2;g.rotation.z=.19*Math.sin(u);for(let j=0;j<2;j++){let a=1.32+.45*Math.sin(t*4+i);g.children[j].rotation.z=j?a:-a;g.children[j].position.y=.48*Math.cos(a)}}
 animateVillage(t,paused?0:dt,w)
 car.visible=!inspecting||s.story?.id>15
 for(let [i,o] of exhibits.entries()){
  const selected=s.story?.id===i+1
  o.visible=selected||wide||Math.hypot(data.spots[i].x-s.x,data.spots[i].z-s.z)<84
  let light=selected?(env.day===3?.15:.035):env.day===3?.045:.009
  o.material.emissive.setRGB(light,light*.94,light*.8)
 }

 for(let g of clouds){g.visible=!wide;if(!paused)g.position.x=(g.position.x+160+w*dt*.21)%320-160}
 if(rain.visible){rain.position.copy(car.position);if(!paused)for(let i=0;i<drops.length;i+=3){drops[i+1]-=dt*(env.sky===2?24:3);if(drops[i+1]<0)drops[i+1]+=26;drops[i]=(drops[i]+26+dt*w*.31)%52-26}dg.attributes.position.needsUpdate=true}
 weather.update(camera,car.position,t,env,wide||camera.position.y>130)
 if(selectTown)selectTown(w)
 renderer.render(scene,camera)
 }
 function dispose(){
  const owned=new Set()
  scene.traverse(o=>{for(const resource of [o.geometry,o.material?.map,o.material,o.shadow])if(resource)owned.add(resource)})
  for(const resource of owned)resource.dispose()
  const gl=renderer.getContext?.();renderer.dispose();retireGL(gl)
 }
 return {frame,state,reset,sunset:weather.restart,refresh,resize,dispose,project:(x,y,z)=>V(x,y,z).project(camera),valid,mini:surface(data,1,true)}
}
window.KDWorld=world
})()

