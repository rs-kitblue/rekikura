// Retiring a busy context synchronously can block the navigation thread.
// Release Three.js resources now. Wait for the final GPU fence off the frame path.
function retireAquariumGL(gl){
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
// All tanks share one WebGL context. In the gallery, only the three glass apertures render.
function createSea(T,canvas,bank,small){
const {sin,cos,PI,abs}=Math,tau=PI*2,V=(...a)=>new T.Vector3(...a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const R=new T.WebGLRenderer({canvas,antialias:!small,alpha:true,powerPreference:'high-performance'})
R.autoClear=false;R.setClearColor(0,0)
let seed=938;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),range=(l,r)=>l+(r-l)*rand()
const box=new T.Object3D(),fields=[],screen=new T.PlaneGeometry(2,2)
const vertex='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.99998,1.);}'
const haze=`
uniform float t,water,milk,coast;
varying vec2 v;
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 a=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(a),hash(a+vec2(1.,0)),u.x),mix(hash(a+vec2(0.,1)),hash(a+1.),u.x),u.y);}
float f(vec2 p){return noise(p)*.53+noise(p*2.14)*.27+noise(p*4.43)*.135+noise(p*9.3)*.065;}
void main(){
 vec2 p=v;float y=p.y,x=p.x,u=t*.24;
 if(coast>.5){
  // Look down from a bluff. Intersect the pitched eye ray with the sea plane.
  float horizon=.742,dy=horizon-y;
  vec3 c=mix(vec3(1.,.84,.66),vec3(.255,.58,.83),smoothstep(.722,1.055,y));
  if(dy<=0.){
  float air=f(vec2(5.*x,38.*y)+u*.019);
  c+=.18*smoothstep(.51,.77,air)*smoothstep(.735,.96,y);
  vec2 sunDelta=(p-vec2(.707,.848))*vec2(1.78,1.);
  c+=vec3(.63,.57,.46)*exp(-23.*length(sunDelta));
  float ridge=f(vec2(x*12.,3.1))*.066+f(vec2(45.*x,4.2))*.025;
  float distant=.704+.088*sin(4.4*x+.24)+ridge;
  if(y<distant)c=vec3(.31,.45,.52)+.12*air;
  float hill=.634+.136*sin(4.68*x+.69)+ridge;
  if(y<hill)c=vec3(.095,.22,.27)+vec3(.12,.15,.142)*f(p*vec2(61.,36.))+.076*air;
  }else{
    float depth=(1.-.17*dy)/(.055+dy);
    vec2 q=vec2((x-.5)*1.72,1.)*depth;
    float wave=f(q*vec2(5.4,12.3)+vec2(-u*.39,u*.43));
    float swirl=f(q*2.2+vec2(.2,-u*.068));
    float d=.056+.335*pow(x,3.)+.024*sin(10.*x)+.093*(f(p*12.)-.52)+.044*(f(p*65.)-.5);
    float waterline=y-d;
    float band=waterline+.078*(swirl-.5)+.042*sin(8.*x+u*.12);
    float plume=1.-smoothstep(.145,.394,band+.19*(swirl-.45));
    float k=clamp(.18+plume*.86+(.49-swirl)*.56,0.,1.);
    vec3 sea=mix(vec3(.032,.259,.393),vec3(.05,.55,.58),smoothstep(.01,.45,dy));
    c=mix(sea,vec3(.78,.913,.877),milk*k*.96);
    c+=(wave-.45)*.192+.21*smoothstep(.647,.79,wave);
    c+=vec3(.78,.61,.38)*exp(-26.*abs(x-.706))*smoothstep(.43,.79,wave)*(.26+.67*exp(-dy*5.));
    c+=.24*(1.-smoothstep(.0,.018,abs(waterline-.014-.006*sin(21.*x+3.*u))));
    if(waterline<0.){
      float rock=f(43.*p+f(p*97.));
      c=vec3(.061,.119,.15)+vec3(.41,.415,.397)*smoothstep(.34,.84,rock);
      c*=.72+.28*smoothstep(0.,.043,-waterline);
    }
  }
  gl_FragColor=vec4(c,1.);return;
 }
 float river=max(0.,1.-abs(water-1.)),reef=max(0.,water-1.);
 vec3 bottom=mix(vec3(.005,.045,.16),vec3(.017,.18,.18),river+reef);
 vec3 top=mix(vec3(.008,.585,.91),vec3(.02,.82,.69),reef);top=mix(top,vec3(.43,.84,.71),river);
 float lateral=1.-.71*pow(abs(2.*x-1.),1.65);
 vec3 c=mix(bottom,top,pow(y,1.24)*(.52+.48*lateral));
 c+=vec3(.02,.16,.21)*lateral*smoothstep(.0,.67,y);
 float z=1.-y;
 vec2 q=vec2(x*11.+river*u*1.2,3./(.12+z));
 q+=1.55*f(q*.94+u*.78);
 float wave=f(q*vec2(1.,1.8)+vec2(u,-u*.4));
 float sun=exp(-4.*abs(x-.38));
 c+=vec3(.72,1.,1.)*(.16+sun*.82)*exp(-15.*z)*(.4+smoothstep(.41,.78,wave));
 c+=vec3(.42,.68,.56)*smoothstep(.55,.75,wave)*exp(-9.*z);
 float s=x+(x-.38)*(-.47*z)+.008*sin(u*1.2+x*22.+z*2.);
 float beam=pow(f(vec2(s*25.,u*.43)),3.)+.36*pow(noise(vec2(s*136.,u*.62)),6.);
 c+=vec3(.51,.91,1.)*beam*(.31+sun)*(.23+y*y);
 c+=vec3(.53,.58,.19)*river*(.2+.64*wave)*smoothstep(.66,1.,y);
 float particulate=f(p*vec2(6.,4.)+u*.22);
 c+=.066*(particulate-.5);
 // f is bounded by 1. Even the highest ridge fades out below y=.47.
 if(y<.47)for(int i=0;i<3;i++){
  float h=.028+pow(abs(x-.51)*1.72,2.)*.32+.18*f(vec2(x*9.,float(i)*5.));
  c=mix(c,bottom+.025*float(i),.37*(1.-smoothstep(h-.015,h+.008,y)));
 }
 c=mix(c,vec3(.81,.93,.93),milk*(.56+.66*particulate));
 gl_FragColor=vec4(c,1.);
}`
const ripple=`
float laces(vec2 p,float time){
 vec2 q=p*1.86;
 for(int i=0;i<3;i++){float a=float(i);q+=.45*sin(q.yx*1.62+vec2(time,-time)+a*2.7);}
 return pow(.5+.5*cos(q.x*4.+sin(q.y*4.4)),8.)*pow(.57+.43*cos(q.y*2.2),2.);
}`
// Keep whole instances, in source order. Bounds include animated vertex offsets.
// All tank batches are in world space (the bed has an identity transform).
const frustum=new T.Frustum(),clip=new T.Matrix4(),matrix=new T.Matrix4(),sphere=new T.Sphere()
function visibleFrom(cam){
 clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 frustum.setFromProjectionMatrix(clip)
}
function upload(attr,n){
 if(!n)return
 attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true
}
function tank(kind){
 const stationary=[],priorClip=new T.Matrix4()
 let firstView=true
 function register(o,kelp){
  const geometry=o.geometry
  if(!geometry.boundingSphere)geometry.computeBoundingSphere()
  let bound=geometry.boundingSphere.clone()
  if(kelp){
   geometry.computeBoundingBox()
   bound.radius+=Math.pow(Math.max(0,geometry.boundingBox.max.y+.53),1.4)*(.094+.046+.022)
  }
  const boxes=[]
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,matrix)
   const b=bound.clone().applyMatrix4(matrix)
   b.radius+=.02
   boxes.push(b)
  }
  if(kelp)o.userData.ids={array:new Uint32Array(o.count)}
  stationary.push({o,boxes,mat:o.instanceMatrix.array.slice(),rgb:o.instanceColor?.array.slice()})
 }
 function selectStatic(){
  if(!firstView&&priorClip.equals(clip))return
  firstView=false;priorClip.copy(clip)
  for(const {o,boxes,mat,rgb} of stationary){
   let n=0,dst=o.instanceMatrix.array
   for(let i=0;i<boxes.length;i++){
    if(!frustum.intersectsSphere(boxes[i]))continue
    if(o.userData.ids)o.userData.ids.array[n]=i
    dst.set(mat.subarray(i*16,i*16+16),n*16)
    if(rgb)o.instanceColor.array.set(rgb.subarray(i*3,i*3+3),n*3)
    n++
   }
   o.count=n;o.boundingSphere=null
   upload(o.instanceMatrix,n)
   if(rgb)upload(o.instanceColor,n)
  }
 }
 function selectFish(group){
  const {mesh,ids,radius}=group
  if(!mesh.visible||!ids)return
  // update() has already advanced every individual, including off-camera fish.
  // Compact only the upload, after the follow camera has been computed.
  let dst=mesh.instanceMatrix.array,n=0
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix)
   sphere.copy(radius).applyMatrix4(matrix);sphere.radius+=.02
   if(!frustum.intersectsSphere(sphere))continue
   if(n!==i)dst.copyWithin(n*16,i*16,i*16+16)
   ids.array[n++]=i
  }
  mesh.count=n
  upload(mesh.instanceMatrix,n);upload(ids,n)
 }
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(46,1,.06,70),clock={value:0},water={value:kind},milk={value:0},coast={value:0}
 const uniforms={t:clock,water,milk,coast}
 const sky=new T.Mesh(screen,new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:haze,depthWrite:false}))
 sky.frustumCulled=false;sky.renderOrder=-50;scene.add(sky)
 const bed=new T.Group();scene.add(bed)
 const fog=kind===0?0x074275:kind===1?0x529e90:0x086863
 scene.fog=new T.FogExp2(fog,.052)
 scene.add(new T.HemisphereLight(0xe4fcff,0x35546d,1.67))
 const key=new T.DirectionalLight(0xfff8dd,2.32);key.position.set(-4,9,3);scene.add(key)
 const edge=new T.DirectionalLight(0x78ebff,2.6);edge.position.set(4,5,-4);scene.add(edge)
 // A static occlusion atlas softens the contact of each cobble with the sloping bottom.
 const map=document.createElement('canvas');map.width=map.height=768
 const ctx=map.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,768,768)
 let occlusion=new T.CanvasTexture(map)
 function shadow(x,z,w,d){
   ctx.save();ctx.translate((x+12)*32,(12-z)*32);ctx.scale(w*49,d*49)
   let brush=ctx.createRadialGradient(0,0,.15,0,0,1)
   brush.addColorStop(0,'#000918ee');brush.addColorStop(.57,'#03152972');brush.addColorStop(1,'#06153100')
   ctx.fillStyle=brush;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 function tinted(plants,floor=false){
  let m=new T.MeshLambertMaterial({vertexColors:plants,side:T.DoubleSide})
  m.customProgramCacheKey=()=>plants?'blades':floor?'floor':'substrate'
  m.onBeforeCompile=s=>{
   s.uniforms.rTime=clock;s.uniforms.aoMap={value:occlusion}
   s.vertexShader='uniform float rTime;varying vec3 rP;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    rP=(instanceMatrix*vec4(position,1.)).xyz;
    ${plants?'transformed.x+=pow(max(0.,position.y+.53),1.4)*(.094*sin(rTime*.92+rP.x*.74+position.y*3.)+.046*sin(rTime*1.51+position.y*8.)+.022);':''}`)
   s.fragmentShader='uniform sampler2D aoMap;uniform float rTime;varying vec3 rP;\n'+ripple+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float dapple=laces(rP.xz+rP.y*.4,rTime*.4);
   diffuseColor.rgb*=(.75+.15*sin(rP.z+rP.x*2.+rTime*.72)+dapple*1.37);
   float speckle=fract(sin(dot(floor(rP.xz*129.+rP.y*156.),vec2(73.3,55.4)))*1173.5);
   float pattern=sin(rP.x*18.+rP.z*4.+sin(12.*rP.y)*3.)*sin(rP.z*21.+rP.x);
   diffuseColor.rgb*=.86+.15*speckle+.09*pattern;
   diffuseColor.rgb*=.54+.46*smoothstep(-3.6,-1.2,rP.y);
   ${floor?'diffuseColor.rgb*=texture2D(aoMap,rP.xz/24.+.5).rgb;':plants?'diffuseColor.rgb*=.68+.72*smoothstep(-2.8,1.3,rP.y);':'diffuseColor.rgb*=.7+.32*smoothstep(-.35,.6,vNormal.y);'}
   `)
  };return m
 }
 function batch(geo,mat,rows,parent=bed){
  const o=new T.InstancedMesh(geo,mat,rows.length)
  rows.forEach(([x,y,z,w,h,d,a,b,c,col],i)=>{
   box.position.set(x,y,z);box.rotation.set(a,b,c);box.scale.set(w,h,d);box.updateMatrix();o.setMatrixAt(i,box.matrix)
   if(col)o.setColorAt(i,new T.Color(col))
  });parent.add(o);o.frustumCulled=false
  if(rows.length>8)register(o,geo===bank.kelp)
  return o
 }
 let stones=[],plants=[],eggs=[],sand=[],river=kind===1,reef=kind===2
 const colors=river?[0x878671,0x968d68,0xadac9b,0x685340,0x5f746c]:[0x42525c,0x29485a,0x32606a,0x1a374b,0x455864]
 function rock(x,y,z,w,h,d,a=0){shadow(x,z,w*1.22,d*1.28);stones.push([x,y,z,w,h,d,range(-.3,.3),range(-.6,.6),a,colors[Math.floor(rand()*5)]])}
 for(let i=0;i< (small?210:490);i++){
  let x=range(-12,12),z=range(-9,3),r=range(.045,river?.39:.235)
  rock(x,-3.658-.266*z+.14*r,z,r,r*range(.36,.93),r*.86,range(-.38,.38))
 }
 for(let j=0;j<90;j++){
  let x=range(-12,12),z=range(-11,-3),r=range(.43,1.87)
  rock(x,-3.01-.107*z+abs(x)*.105,z,r*1.3,r*range(.53,1.21),r,range(-.46,.46))
 }
 for(let i=0;i<50;i++){
  let s=i%2?1:-1,x=s*range(4.94,8.8),z=range(-2,1.6),r=range(.4,1.61)
  rock(x,-2.8+(abs(x)-5)*.4,z,r*1.38,r*.94,r,range(-.48,.48))
 }
 sand.push([0,-4.02,0,21,.7,17,.26,0,0,river?0xc2a275:0x6194a0])
 batch(new T.BoxGeometry(1,1,1),tinted(false,true),sand)
 if(reef){rock(2.63,-2.53,.5,1.05,1.19,.92);rock(4.97,-2.68,-.3,.92,1.69,.93);rock(3.94,-1.21,.25,1.85,.67,.95,.2);rock(-1.59,-2.94,.62,1.53,.69,.85);rock(.01,-3.44,1.2,2.44,.67,1.0);rock(3.77,-3.08,.16,1.21,.41,1.03);rock(-3.2,-3.25,1.22,.84,.49,.78)}
 if(river){
  rock(-.88,-3.41,1.31,1.09,.62,.78);rock(-2.66,-3.1,-.53,.94,.8,.77);rock(1.41,-3.0,0,.88,.72,1.16);let wood=[[3.5,-2.51,0,.23,5,.24,.22,.1,-1.15,0x6c4524],[3.08,-1.88,0,.14,2.54,.15,0,0,-.47,0x744b29],[-4.55,-2.42,-.8,.29,5,.33,.24,.24,1.21,0x4a3426]]
  batch(new T.CylinderGeometry(.58,1,1,11),tinted(false),wood)
 }
 batch(new T.IcosahedronGeometry(1,river?2:1),tinted(false),stones)
 for(let j=0;j<(reef?93:53);j++){
  let x=range(-9,9),z=range(-6,.76)
  if(!reef&&abs(x)<3.7)x+=Math.sign(x)*3.9
  if(reef&&z> -1.1&&abs(x)<5.3)z-=2.65
  let h=range(1.2,reef?6.63:river?2.91:3.76)
  plants.push([x,-3.67+h*.46-.234*z,z,h*.51,h,h*.51,range(-.15,.15),range(-1,1),range(-.32,.32),river?0x92e187:reef?0xc2ce74:0x6abaa1])
 }
 if(!river)plants.push([-3.24,-2.25,1,.99,3.55,1,0,0,.09,0xc2ca83])
 const forest=batch(bank.kelp,tinted(true),plants)
 for(let j=0;j< (river?38:144);j++){
  let r=river?range(.055,.093):range(.018,.034)
  eggs.push(river?[range(-1.46,-.22),range(-2.86,-2.70),range(1.04,1.48),r,r,r,0,0,0,0xff7c27]:[-3.30+range(-.137,.137),range(-1.87,-1.24),range(1.05,1.14),r,r,r,0,0,0,0xffeea8])
 }
 let roe=reef?null:batch(new T.SphereGeometry(1,8,6),new T.MeshPhongMaterial({shininess:78}),eggs)
 const dots=new T.BufferGeometry(),pos=[]
 for(let i=0;i<(small?245:840);i++)pos.push(range(-10,10),range(-5,5),range(-8,3.8))
 dots.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 let dust=new T.Points(dots,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,vertexShader:`
 uniform float t,water;varying float bubble;
 void main(){float k=position.z;vec3 p=position;bubble=step(.91,fract(k*132.7));
 p.y=mod(p.y+5.+t*(.053+bubble*.69),10.)-5.;
 p.x+=.19*sin(p.y*3.+t+k)+.14*sin(t*.56+k);
 if(water==1.)p.x=mod(p.x+10.+t*1.7,20.)-10.;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=(1.+fract(k*122.)*2.2+bubble*6.)*10./max(gl_Position.w,4.);
 }`,fragmentShader:`varying float bubble;void main(){float d=length(gl_PointCoord-.5);float a=mix(.48*(1.-smoothstep(.1,.5,d)),.47*smoothstep(.31,.46,d)+.095,bubble);if(d>.5)discard;gl_FragColor=vec4(.75,.99,1.,a);}`}))
 dust.frustumCulled=false;scene.add(dust)
 const yolk=new T.Mesh(new T.SphereGeometry(1,14,9),new T.MeshPhongMaterial({color:0xff9035}));yolk.scale.set(.069,.039,.04);scene.add(yolk)
 const school=[],picks=[]
 function shoal(name,count,scale){
  // The original ID determines bending, glints and which herring is followed.
  let ids=null,radius=null
  if(count>16){
   const geometry=bank[name]
   ids=new T.InstancedBufferAttribute(new Float32Array(count),1).setUsage(T.DynamicDrawUsage)
   geometry.setAttribute('shoalId',ids)
   geometry.computeBoundingBox();geometry.computeBoundingSphere()
   const b=geometry.boundingBox,dx=Math.max(abs(.49-b.min.x),abs(.49-b.max.x))
   radius=geometry.boundingSphere.clone()
   radius.radius+=.013+.151*dx*dx
  }
  const m=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0xb1e6ff,shininess:29})
  m.customProgramCacheKey=()=>ids?'shoal-indexed':'shoal-original'
  m.onBeforeCompile=s=>{
   s.uniforms.flow=clock
   s.vertexShader=(ids?'attribute float shoalId;':'')+'uniform float flow;varying float shine;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float i=${ids?'shoalId':'float(gl_InstanceID)'};
    float bend=(flow*(6.4+1.7*sin(i*2.6))+i*7.41+position.x*6.7);
    transformed.z+=sin(bend)*(.013+.151*pow(.49-position.x,2.));
    shine=pow(max(0.,sin(flow*1.83+i*7.4+instanceMatrix[0].z*2.)),7.);`)
   s.fragmentShader='varying float shine;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=.74+.61*shine;diffuseColor.rgb+=vec3(.29,.43,.51)*shine;')
  }
  let mesh=new T.InstancedMesh(bank[name],m,count);mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.userData.key=river?'salmon':name;scene.add(mesh);picks.push(mesh)
  let list=[]
  for(let i=0;i<count;i++)list.push({u:rand(),v:rand(),phase:rand()*tau,b:rand(),sz:scale*range(.75,1.21)})
  mesh.userData.ids=ids;school.push({name,mesh,list,ids,radius})
 }
 if(kind===0)shoal('herring',small?128:342,.61)
 if(river){shoal('salmon',3,2.74);shoal('fry',29,.51);shoal('silver',3,2.68)}
 if(reef)shoal('hokke',9,1.32)
 const creatures=[]
 if(reef){
  forest.userData.key='kelp';picks.push(forest)
  for(let [name,x,y,z,size] of [['star',-.52,-2.62,1.6,.99],['crab',-1.9,-2.08,1.3,.96],['urchin',1.37,-2.69,1.29,1.03],['urchin',-3.22,-2.56,1.23,.9],['octopus',3.71,-2.14,.68,1.21]]){
   let ob=new T.Mesh(bank[name],new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:12}));scene.add(ob);ob.scale.setScalar(size);ob.userData.key=name;ob.rotation.x=name==='star'?1.15:.35;creatures.push({ob,name,x,y,z});picks.unshift(ob)
  }
 }
 let target=V(),focus=V(),zoom=1,fish=V(),last=0
 function update(t,aspect,state,elapsed){
  const {mode,step,auto,follow,still,bare,guide}=state
  let life=mode==='life',sea=life&&step===3,bankView=mode==='shore'
  clock.value=t;milk.value=mode==='spawn'||bankView?(still?1:clamp(elapsed/5,0,1)):0
  scene.fog.color.setHex(fog).lerp(new T.Color(0xb6e6ee),milk.value);scene.fog.density=.052+milk.value*.047;coast.value=bankView?1:0;water.value=sea?0:life&&step===2?.46:kind
  yolk.visible=river&&life&&step===0;bed.visible=!bankView&&!sea;forest.visible=!bare;dust.visible=!bankView
  const dt=clamp(t-last,0,.1);last=t
  for(let group of school){
   const {name,mesh,list}=group
   mesh.visible=!bankView&&(!river|| (life?(step===3?name==='silver':step<3?name==='fry':name==='salmon'):name!=='silver'))
   if(!mesh.visible)continue
   mesh.count=river&&life&&step===0?1:river&&life&&step===5?2:list.length
   for(let i=0;i<mesh.count;i++){
    let {u,v,phase:p,b,sz}=list[i],x,y,z,a=0,pitch=0,roll=.084*sin(t*2+p)
    if(!kind){
     // Three intertwined travelling schools. Shared turns and variable lane spacing keep depth order changing.
     let lane=i%3-1,h=t*.194+(u-.5)*2.57+.097*sin(t*.71+p)+.23*lane
     let s=sin(h),c=cos(h),split=.5+.5*sin(.52*t)
     x=5.76*s+1.18*(v-.5)*s+.22*sin(t*.64+p)
     z=-1.23+2.35*c+(b-.5)*2.93+.28*sin(t+p)
     y=.44+.84*sin(2*h+.52*t)+lane*(.24+1.08*split)+1.36*(v-.5)+.26*cos(t*.99+p)+.2*c
     a=Math.atan2(2.53*s,5.76*c)+.113*sin(p+t*1.25);pitch=.23*cos(2*h+.52*t)+.083*sin(t*1.3+p)
     if(mode==='spawn'){y-=milk.value*.97;x*=1-.18*milk.value}
    }else if(river){
     const baby=name==='fry',seaTrip=life&&step===2
     x=baby?((u*14+t*(seaTrip?1.48:.42))%14)-7:((i*5.75+9.55-t*.71%18+18)%18)-9
     y=baby?1.41+(v-.5)*1.03+.33*sin(x*.91+t*.62)+.18*cos(p+t):.15-i*.63+.29*sin(t*.64+p)
     z=baby?b*1.72-.66:.8-i*.89;a=baby&&seaTrip?0:PI+.14*sin(.68*t+p);pitch=.085*cos(p+t)
     if(mode==='compare'){x=baby?-.7+u*2.3:.7;y=baby?.74+v*1.03:-.3-i*.89}
     if(life&&step===0){x=-.86;y=-2.43+.018*sin(4*t);z=1.35;sz=.39;yolk.position.set(x-.04,y-.043,z+.012)}
     if(life&&step===5){x=-.32+i*1.46;y=-1.69+i*.77;z=.4;pitch=-.22}
     if(life&&step===1)y-=1.15;if(life&&step>=3&&step<=4){x=(.33+3.94*(i-1))*(aspect<1?.5:1)+.52*sin(t*.64+p);y=.36-1.12*(i-1)+.33*sin(t*.6+p)}
     if(sea)sz*=1.36
    }else{
     let h=t*.29+p;x=4.6*sin(h);a=Math.atan2(1.31*sin(h),4.6*cos(h));y=-.66+v*2.83+.42*cos(h*2.5);z=.47+1.23*cos(h);pitch=.12*sin(h*3)
    }
    box.position.set(x,y,z);box.rotation.set(roll,a,pitch,'YZX');box.scale.setScalar(sz);box.updateMatrix();mesh.setMatrixAt(i,box.matrix)
    if(i===follow)fish.copy(box.position)
   }
   if(!group.ids)mesh.instanceMatrix.needsUpdate=true
   mesh.boundingSphere=null
  }
  for(let {ob,name,x,y,z} of creatures){
   let cr=name==='crab',oct=name==='octopus'
   ob.position.set(x+(cr?.56*sin(t*.63):.14*sin(t*.21)),y+(oct?.23*cos(t*.77):.023*sin(t*(cr?8:.3))),z+(oct?.88+.73*cos(t*.77):0))
   ob.rotation.y=.21*sin(t*(oct?.68:.4));if(cr)ob.rotation.z=.044*sin(t*8);if(guide===name&&oct)ob.position.z=2.35
  }
  target.set(0,0,0);let mag=1
  if(aspect<.85&&mode==='compare'){target.y=-.82}
  if(mode==='watch'){let u=state.autoTime||0;target.set((aspect<1?3.92:1.14)*sin(u*.18),.44*sin(u*.28),0);mag=1.17+.09*cos(.165*u)}
  if(follow>=0&&!kind){target.copy(fish);mag=2.67}
  if(mode==='eggs'){target.set(-3.3,aspect<.86?-1.90:-1.56,1.06);mag=5.1}
  if(life&&step===0){target.set(-.85,aspect<.86?-2.93:-2.62,1.38);mag=4.42}
  if(life&&step===5){target.set(-.47,-1.41,.77);mag=1.52}
  if(reef&&guide){let o=creatures.find(o=>o.name===guide);if(o){target.copy(o.ob.position);target.y+=.41;mag=2.18}}
  let ease=still||!dt?1:1-Math.exp(-(follow>=0?10.5:6.5)*dt)
  focus.lerp(target,ease);zoom+=(mag-zoom)*ease
  cam.aspect=aspect;cam.position.copy(focus);cam.position.z+=10/zoom;cam.fov=aspect<.85&&mag<1.1?57:46;cam.updateProjectionMatrix()
  cam.lookAt(focus);cam.updateMatrixWorld()
  visibleFrom(cam)
  if(bed.visible)selectStatic()
  for(const group of school)selectFish(group)
 }
 fields.push({scene,cam,picks,update,school,occlusion})
}
for(let i=0;i<3;i++)tank(i)
function advance(rects,t,state,elapsed){
 for(const [x,y,a,b,k] of rects)fields[k].update(t,a/b,rects.length===1?state:{follow:-1},elapsed)
}
function draw(w,h,rects,t,state,elapsed){
 let d=Math.min(devicePixelRatio,small?1.14:1.55,2160/w)
 if(canvas.width!==Math.floor(w*d)||canvas.height!==Math.floor(h*d)){R.setPixelRatio(d);R.setSize(w,h,false)}
 R.setScissorTest(false);R.clear();R.setScissorTest(true)
 rects.forEach(([x,y,a,b,k])=>{
  let g=fields[k];g.update(t,a/b,rects.length===1?state:{follow:-1},elapsed)
  R.setScissor(x,h-y-b,a,b);R.setViewport(x,h-y-b,a,b);R.clearDepth();R.render(g.scene,g.cam)
 })
}
function hit(k,x,y){
 let {cam,picks}=fields[k],ray=new T.Raycaster()
 ray.setFromCamera({x:x*2-1,y:1-2*y},cam)
 let hits=ray.intersectObjects(picks.filter(p=>p.visible),false),h=hits.find(o=>o.object.userData.key!=='kelp')||hits[0]
 if(h)return [h.object.userData.key,h.object.userData.ids?.array[h.instanceId]??h.instanceId??0]
}
function dispose(){
 const resources=new Set(Object.values(bank))
 for(const {occlusion,scene} of fields){
  resources.add(occlusion)
  scene.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material)resources.add(o.material);if(o.isInstancedMesh)resources.add(o)})
 }
 for(const resource of resources)resource.dispose()
 const gl=R.getContext();R.dispose();retireAquariumGL(gl)
}
return {draw,advance,hit,dispose}
}