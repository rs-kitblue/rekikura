// Portable triangle rasterizer for machines without WebGL. Uses the same scene and camera.
window.KDRenderer=function(options,env,data){
 const {canvas}=options,T=window.THREE
 if(canvas.getContext('webgl2',{alpha:!!options.alpha,antialias:true,powerPreference:options.powerPreference}))return new T.WebGLRenderer(options)
 let ctx=canvas.getContext('2d',{willReadFrequently:true}),W,H,frame,depth,rgba,tex,ground,tw,th
 const M=new T.Matrix4(),vp=M.clone(),cache=new WeakMap(),textures=new WeakMap(),V=new T.Vector3(),c=new T.Color()
 const cap=v=>Math.max(0,Math.min(255,v))|0
 const pack=(r,g,b)=>cap(r)|cap(g)<<8|cap(b)<<16|0xff000000
 function setSize(w,h){
 let factor=Math.min(1,Math.sqrt(1120000/(w*h)))
 W=canvas.width=Math.max(1,Math.round(w*factor));H=canvas.height=Math.max(1,Math.round(h*factor))
 depth=new Float32Array(W*H)
 }
 function terrain(scene,cam){
 const sky=scene.children.find(o=>o.material?.uniforms?.sd),u=sky.material.uniforms,t=u.tm.value,day=env.day
 const evening=day===2,night=day===3,dir=u.sd.value,sun=V.copy(cam.position).add(dir).project(cam)
 const x=(sun.x+1)*W*.5,y=(1-sun.y)*H*.5,rad=H*.071
 const m=cam.matrixWorld.elements,f=cam.projectionMatrix.elements[5]*H*.5
 const ox=W*.5*(1-cam.projectionMatrix.elements[8]),oy=H*.5*(1+cam.projectionMatrix.elements[9]),horizon=oy-f*m[9]/m[5],line=Math.max(0,Math.min(H,horizon))
 const lit=dir.x*m[8]+dir.z*m[10]+dir.y*m[9]<0&&env.sky===0
 let gradient=ctx.createLinearGradient(0,0,0,Math.max(1,line))
 gradient.addColorStop(0,'#'+u.hi.value.getHexString());gradient.addColorStop(.64,evening&&!env.sky?'#f7857d':'#'+u.lo.value.getHexString());gradient.addColorStop(1,evening&&!env.sky?'#ffd590':'#'+u.lo.value.getHexString())
 ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H)
 if(lit&&line>0){let glow=ctx.createRadialGradient(x,y,0,x,y,rad*5)
 glow.addColorStop(0,'#fffacc');glow.addColorStop(.27,'#ffbd5fac');glow.addColorStop(1,'#ffa94100')
 ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);ctx.fillStyle='#fffbd1';ctx.beginPath();ctx.arc(x,y,rad,0,6.284);ctx.fill()}
 let sea=ctx.createLinearGradient(0,line,0,H)
 sea.addColorStop(0,evening&&!env.sky&&line?'#ffa068':'#'+u.deep.value.getHexString())
 sea.addColorStop(.46,'#'+u.deep.value.getHexString());sea.addColorStop(1,'#'+u.shallow.value.getHexString())
 ctx.fillStyle=sea;ctx.fillRect(0,line,W,H-line)
 let seed=329,random=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<2300;i++){
 let k=random(),px=random()*W,py=line+(H-line)*k,phase=Math.sin(t*(.7+env.wind*.08)+i*.53)
 let mirror=lit&&line&&Math.abs(x-px)<(rad*(.6+k*2.8))*(.3+random()*1.2)
 ctx.fillStyle=mirror?(i%2?'#fffbb8':'#ffbb5a'):i%6?'#d2faff':'#133a69'
 ctx.globalAlpha=(mirror?.8:.16)*(.68+phase*.32)
 ctx.fillRect(px+phase*9,py,(1+random()*19)*(k+.45),.65+k*1.55)}
 if(lit&&line&&evening){
 for(let i=0;i<640;i++){
 let a=random(),z=line+(H-line)*a,wx=x+(random()-.5)*(84+250*a)+Math.sin(t*1.5+i)*11
 ctx.globalAlpha=(.9-.58*a)*(.75+.25*Math.sin(t*2+i));ctx.fillStyle=i%3?'#ffe793':'#fffce9'
 ctx.fillRect(wx,z,(random()*22+2)*(.48+a),.9+a*1.9)
 }}
 ctx.globalAlpha=1
 frame=ctx.getImageData(0,0,W,H);rgba=new Uint32Array(frame.data.buffer)
 let surf=scene.children.find(o=>o.material?.map?.image?.width===3600).material.map.image
 if(surf!==tex){
 tex=surf;let b=document.createElement('canvas');tw=b.width=tex.width;th=b.height=tex.height
 let g=b.getContext('2d');g.scale(12,12);g.translate(150,100);g.fillStyle='#fff'
 for(let poly of [...data.land,...data.bridges.map(([z,x])=>[[x-8.5,z-6.08],[x+8.5,z-6.08],[x+8.5,z+6.08],[x-8.5,z+6.08]])]){
 g.beginPath();for(let a of poly)g.lineTo(...a);g.closePath();g.fill()}
 g.globalCompositeOperation='source-in';g.drawImage(tex,-150,-100,300,200)
 ground=new Uint32Array(g.getImageData(0,0,tw,th).data.buffer)}
 const p=cam.position,shade=env.sky?.84:1,red=(night?.26:1)*shade,green=(night?.36:evening?.74:1)*shade,blue=(night?.58:evening?.68:1)*shade
 for(let j=Math.max(0,Math.ceil(horizon));j<H;j++){
 let d=p.y*f/((j+.5-oy)*m[5]+f*m[9])
 if(d>700||d<=0)continue
 let dx=m[0]*d/f*12,dz=m[2]*d/f*12
 let a=(p.x+150-d*(m[8]+(j+.5-oy)/f*m[4]))*12-dx*(ox-.5)
 let b=(p.z+100-d*(m[10]+(j+.5-oy)/f*m[6]))*12-dz*(ox-.5)
 for(let i=0,n=j*W;i<W;i++,n++,a+=dx,b+=dz){
 depth[n]=f>0?p.y/((p.y+.92)*d):0; if(a<0||a>=tw||b<0||b>=th)continue
 let color=ground[(a|0)+(b|0)*tw];if(!color)continue
 depth[n]=1/d;rgba[n]=day===1&&!env.sky?color:pack((color&255)*red,(color>>8&255)*green,(color>>16&255)*blue)
 }}
 }
 function render(scene,cam){
 scene.updateMatrixWorld(true);cam.updateMatrixWorld(true)
 vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 depth.fill(0)
 if(data)terrain(scene,cam)
 else{frame=ctx.createImageData(W,H);rgba=new Uint32Array(frame.data.buffer)}
 let night=env?.day===3,evening=env?.day===2,dim=env?.sky?.valueOf()?0.86:1
 let red=night?.38:1,green=night?.46:evening?.76:1,blue=night?.67:evening?.71:1
 let fog=scene.fog?.color.getHex()||0,fr=fog>>16,fg=fog>>8&255,fb=fog&255
 let near=scene.fog?.near||10000,far=scene.fog?.far||12000,particles=[]
 scene.traverseVisible(o=>{
 if(o.isPoints){particles.push(o);return}
 if(!o.isMesh)return
 let mat=o.material,map=mat.map?.image
 if(!mat.color||mat.isShadowMaterial||mat.opacity<.35||(map&&map===tex))return
 const g=o.geometry,A=g.attributes,P=A.position.array,N=A.normal?.array,C=A.color?.array,idx=g.index?.array,uv=A.uv?.array
 let px=cache.get(g)
 if(!px){px=new Float32Array(P.length);cache.set(g,px)}
 let m=M.multiplyMatrices(vp,o.matrixWorld).elements
 let left=W,top=H,right=0,bottom=0
 for(let i=0;i<P.length;i+=3){
 let x=P[i],y=P[i+1],z=P[i+2],w=m[3]*x+m[7]*y+m[11]*z+m[15]
 if(w<.1){px[i+2]=0;continue}
 let q=1/w,a=px[i]=(1+(m[0]*x+m[4]*y+m[8]*z+m[12])*q)*W*.5,b=px[i+1]=(1-(m[1]*x+m[5]*y+m[9]*z+m[13])*q)*H*.5
 px[i+2]=q;left=Math.min(left,a);right=Math.max(right,a);top=Math.min(top,b);bottom=Math.max(bottom,b)
 }
 if(left>=W||top>=H||right<=0||bottom<=0)return
 let texture
 if(map){
 texture=textures.get(map)
 if(!texture){texture=new Uint32Array(map.getContext('2d').getImageData(0,0,map.width,map.height).data.buffer);textures.set(map,texture)}
 }
 let mc=mat.color,e=mat.emissive||{r:0,g:0,b:0},step=A.color?.itemSize||3,scale=A.color?.normalized?1/255:1,side=mat.side===T.DoubleSide
 let count=idx?idx.length:P.length/3,r=o.matrixWorld.elements
 for(let h=0;h<count;h+=3){
 let i=idx?idx[h]*3:h*3,j=idx?idx[h+1]*3:i+3,k=idx?idx[h+2]*3:i+6
 let q=px[i+2],q1=px[j+2],q2=px[k+2];if(!(q&&q1&&q2))continue
 let x=px[i],y=px[i+1],x1=px[j],y1=px[j+1],x2=px[k],y2=px[k+1],ax=x1-x,ay=y1-y,bx=x2-x,by=y2-y
 let det=ax*by-ay*bx
 if(side?Math.abs(det)<.02:det>-.02)continue
 let l=Math.max(0,Math.ceil(Math.min(x,x1,x2)-.5)),u=Math.min(W-1,Math.floor(Math.max(x,x1,x2)-.5)),t=Math.max(0,Math.ceil(Math.min(y,y1,y2)-.5)),b=Math.min(H-1,Math.floor(Math.max(y,y1,y2)-.5))
 if(l>u||t>b)continue
 let tint=0
 if(!map){
 let nx=N?N[i]:0,ny=N?N[i+1]:1,nz=N?N[i+2]:0
 let bright=dim*Math.max(.45,Math.min(1.38,.68+.28*(r[1]*nx+r[5]*ny+r[9]*nz)-.35*(r[0]*nx+r[4]*ny+r[8]*nz)+.24*(r[2]*nx+r[6]*ny+r[10]*nz)))
 let ix=i/3*step
 c.setRGB((C?C[ix]*scale:1)*mc.r*bright+e.r,(C?C[ix+1]*scale:1)*mc.g*bright+e.g,(C?C[ix+2]*scale:1)*mc.b*bright+e.b).convertLinearToSRGB()
 let f=Math.max(0,Math.min(1,(3/(q+q1+q2)-near)/(far-near)))
 tint=pack(255*c.r*(e.r>.3?1:red)*(1-f)+f*fr,255*c.g*(e.r>.3?1:green)*(1-f)+f*fg,255*c.b*(e.r>.3?1:blue)*(1-f)+f*fb)
 }
 let da=by/det,db=-ay/det
 for(let Y=t;Y<=b;Y++){
 let a=(l+.5-x)*da-(Y+.5-y)*bx/det,v=(l+.5-x)*db+(Y+.5-y)*ax/det,n=Y*W+l
 for(let X=l;X<=u;X++,n++,a+=da,v+=db){
 if(a<-.00001||v<-.00001||a+v>1.00001)continue
 let z=q+a*(q1-q)+v*(q2-q)
 if(z<depth[n])continue
 if(map){
 let I=i/3*2,J=j/3*2,K=k/3*2
 let A=(1-a-v)*q/z,B=a*q1/z,D=v*q2/z
 let cx=(uv[I]*A+uv[J]*B+uv[K]*D)*(map.width-1),cy=(1-uv[I+1]*A-uv[J+1]*B-uv[K+1]*D)*(map.height-1)
 let color=texture[(cx|0)+(cy|0)*map.width],alpha=(color>>>24)/255,bg=rgba[n]
 if(alpha<.01)continue
 tint=alpha===1?color:pack((color&255)*alpha+(bg&255)*(1-alpha),(color>>8&255)*alpha+(bg>>8&255)*(1-alpha),(color>>16&255)*alpha+(bg>>16&255)*(1-alpha))
 }
 depth[n]=z;rgba[n]=tint
 }}}
 })
 ctx.putImageData(frame,0,0)
 for(let o of particles){
 let a=o.geometry.attributes.position;ctx.fillStyle='#e7f6ffb0'
 for(let i=0;i<a.count;i++){V.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(cam);if(V.z<1&&V.z>0)ctx.fillRect((1+V.x)*W/2,(1-V.y)*H/2,env?.sky===2?1:3,env?.sky===2?8:3)}
 }
 }
 return {setSize,render,setPixelRatio(){},shadowMap:{},dispose(){tex=ground=depth=frame=rgba=null},forceContextLoss(){}}
}
