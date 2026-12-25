// Continuous paths between the exterior, deck and cabin coordinate systems.
const mix=(a,b,t)=>a+(b-a)*t
function ease(t){t=Math.max(0,Math.min(t,1));return t*t*t*(10+t*(6*t-15))}
function range(t,a,b){return ease((t-a)/(b-a))}
function arc(a,b,t){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t}
let flight=null,glide=null,viewMove=null
let pressure=0
// Compile the cabin programs in idle time, before the first approach. Only one
// instance of each finish is needed to populate the shared renderer cache.
function prepareCabin(){
 if(flight||interiorSeat)return
 const preview=new T.Group()
 const samples=['matte','metal','leather','perforated','bizTop','firstTop','ottoman','cloth','wood','lit'].map(style=>surface(0xffffff,style))
 for(let mat of [...samples,ife])preview.add(new T.InstancedMesh(cube,mat,1))
 renderer.setRenderTarget(cabinBuffer)
 renderer.compileAsync(preview,eye,room).then(()=>preview.children.forEach(child=>child.dispose()))
 renderer.setRenderTarget(null)
 renderer.compileAsync(grading,eye)
}
function prime(){
 if('requestIdleCallback' in window)requestIdleCallback(prepareCabin,{timeout:1200})
 else setTimeout(prepareCabin,150)
}

const roofMaterials=new Set()
outer.traverse(o=>{
 if(!o.isMesh)return
 // Isolate the shell from fittings that also use these finishes outside the cabin.
 if(!o.material.userData.shell){
  let prior=o.material
  o.material=prior.clone()
  o.material.onBeforeCompile=prior.onBeforeCompile
  o.material.userData.shell=true
 }
 let m=o.material
 m.transparent=true;m.forceSinglePass=true
 o.renderOrder=55
 roofMaterials.add(m)
})
function reveal(amount){
 outer.visible=amount<.999;deck.visible=amount>.001
 for(let m of roofMaterials){m.opacity=1-amount;m.depthWrite=amount<.01}
}
function travel(dest,duration,style='pan',done){
 const origin={...now}
 if(reduceMotion){Object.assign(now,dest);Object.assign(target,dest);glide=null;done?.();return}
 Object.assign(target,dest)
 glide={origin,end:{...target},duration,elapsed:0,style,done}
}
function advance(dt){
 if(!glide)return
 const g=glide
 g.elapsed+=dt
 let u=Math.min(1,g.elapsed/g.duration),p=ease(u),a=g.origin,b=g.end
 for(let key of Object.keys(b))now[key]=mix(a[key],b[key],p)
 const width=mix(Math.log(a.span),Math.log(b.span),p)
 if(g.style==='orbit'){
  const bank=Math.sin(PI*p)
  now.yaw=mix(a.yaw,b.yaw,range(u,.03,.91))+.18*bank
  now.span=Math.exp(width+.096*bank)
  now.x-=1.22*bank
 }else{
  // Pull back a little while crossing cabin sections.
  const lift=Math.min(.73,Math.abs(a.x-b.x)/48)
  now.span=Math.exp(width+lift*Math.sin(PI*p))
 }
 if(u>=1){Object.assign(now,b);glide=null;g.done?.()}
}
function frameDeck(x,z,h,pitch=PI/2,yaw=0,bank=0,y=0){
 let span=h*ratio
 camera.left=-span/2;camera.right=span/2;camera.top=h/2;camera.bottom=-h/2
 camera.updateProjectionMatrix()
 camera.position.set(x+120*Math.sin(yaw)*Math.cos(pitch),y+120*Math.sin(pitch),z+120*Math.cos(yaw)*Math.cos(pitch))
 camera.up.set(0,Math.cos(pitch),-Math.sin(pitch))
 camera.lookAt(x,y,z);camera.rotateZ(bank)
}
function mapZ(){return innerHeight<540?.68:.31}
function mapHeight(span){return Math.max(span/ratio,10,6.6*innerHeight/Math.max(160,innerHeight-289))}
function paintExterior(dt){
 let {x,pitch,yaw,span}=now
 const overhead=range(pitch,1.035,1.565)*(mode==='map'||glide?.style==='orbit'?1:0)
 reveal(overhead)
 showMark(ring,hover);showMark(chosen,selected)
 chosen.material.opacity=1
 const f=flightTime,air=1-range(pitch,.4,1.22)
 if(mode==='home'&&!glide){pitch+=Math.sin(f*.42)*.017;yaw+=Math.sin(f*.23)*.032}
 const bank=(.024+.011*Math.sin(f*.5))*Math.cos(pitch)
 let h=mix(Math.max(24,span/ratio),mapHeight(span),overhead)
 frameDeck(x,mapZ()*overhead,h,pitch,yaw,bank,(Math.sin(f*.57)*.44-.46)*air)
 fly(dt,overhead>.44,pitch,yaw,bank,span)
 renderer.render(scene,camera)
}
function getPose(){
 return {p:eye.position.clone(),yaw:theta,tilt:phi,fov:eye.fov}
}
function usePose(p){
 eye.position.copy(p.p);theta=p.yaw;phi=p.tilt;eye.fov=p.fov
 eye.rotation.set(phi,-theta,0,'YXZ');eye.updateProjectionMatrix()
}
function tweenView(from,to){
 let distance=from.p.distanceTo(to.p)
 viewMove={from,to,elapsed:0,duration:.85+Math.min(.63,distance*.31),rise:distance>.84?Math.max(0,(scope.c===2?2.04:1.8)-Math.min(from.p.y,to.p.y)):0}
 if(reduceMotion){viewMove=null;usePose(to)}
}
function moveInCabin(dt){
 if(!viewMove)return
 let m=viewMove,t=Math.min(1,(m.elapsed+=dt)/m.duration),p=ease(t),a=m.from,b=m.to
 const pos=a.p.clone().lerp(b.p,p)
 if(m.rise>0)pos.y=mix(pos.y,scope.c===2?2.034:1.8,range(t,0,.345)*(1-range(t,.67,1)))
 usePose({p:pos,yaw:arc(a.yaw,b.yaw,p),tilt:mix(a.tilt,b.tilt,p)-.105*Math.sin(PI*p),fov:mix(a.fov,b.fov,p)+3*Math.sin(PI*p)})
 if(t>=1)viewMove=null
}
function hideChrome(){
 document.body.classList.add('flying')
 for(let node of document.querySelectorAll('header,footer,#panel,#hint'))node.inert=true
 tip.hidden=true;hover=null;drag=null
}
function enterSeat(s){
 if(flight||!s)return
 if(glide&&now.pitch<1.55){glide.done=()=>enterSeat(s);return}
 glide=null;Object.assign(target,now)
 hideChrome()
 selected=s;viewMove=null
 if(interiorSeat!==s)buildInterior(s)
 else changeView(s.c?0:1,true)
 let end=getPose()
 let src={x:now.x,z:mapZ(),h:mapHeight(now.span)}
 flight={s,src,end,elapsed:0,duration:src.h>24?2.28:1.88,reverse:false}
 mode='flying'
 if(reduceMotion)finishFlight()
}
function leaveSeat(then){
 if(flight)return
 hideChrome();mode='flying';viewMove=null
 let s=selected,span=innerWidth<620?6.7:s.c?15:12
 let src={x:s.x,z:mapZ(),h:mapHeight(span)}
 flight={s,src,end:getPose(),elapsed:0,duration:1.63,reverse:true,then}
 if(reduceMotion)finishFlight()
}
function finishFlight(){
 const f=flight
 flight=null
 document.body.classList.remove('flying')
 for(let node of document.querySelectorAll('header,footer,#panel,#hint'))node.inert=false
 for(let mesh of cabinRoot.children)mesh.position.y=0
 if(f.reverse){
  Object.assign(now,{pitch:PI/2,yaw:0,x:f.s.x,span:innerWidth<620?6.7:f.s.c?15:12})
  Object.assign(target,now)
  focusSeat(f.s,true)
  if(f.then)f.then()
 }else{
  usePose(f.end);camTarget.copy(eye.position)
  showCabin(f.s)
 }
}
function flightStep(dt){
 const f=flight,s=f.s,a=f.src,b=f.end
 f.elapsed+=dt
 let u=Math.min(1,f.elapsed/f.duration),t=f.reverse?1-u:u
 // Settle the optical axis over the seat before tilting up to passenger eye level.
 const lock=range(t,0,.49),reach=range(t,.015,.825)
 const destHeight=(s.c?2.04:1.32)*Math.max(1,Math.min(1.75,1/ratio))
 const h=Math.exp(mix(Math.log(a.h),Math.log(destHeight),reach))
 const x=mix(a.x,s.x,lock),z=mix(a.z,s.z,lock)
 const lod=range(t,.422,.536)
 if(lod<1){
  reveal(1);showMark(ring,null);showMark(chosen,s)
  chosen.material.opacity=1-range(t,.18,.396)
  frameDeck(x,z,h)
  fly(dt,true,PI/2,0,0,h*ratio)
  renderer.render(scene,camera)
 }else if(!reduceMotion)flightTime+=dt
 if(lod>0){
  const tilt=range(t,.535,.976),yaw=range(t,.441,.921),dolly=range(t,.493,.975)
  const fov=mix(23,b.fov,range(t,.475,.909))
  const radius=h/(2*Math.tan(fov*PI/360))
  const center=s.c?-.379:-.185
  const crossAisle=Math.abs(scope.x-b.p.x)>.9
  const y=mix(.78+radius,b.p.y,crossAisle?range(t,.72,.98):range(t,.567,.944))
  const pos=new V(mix(scope.x+z-s.z,b.p.x,crossAisle?range(t,.51,.75):dolly),y,mix(center-(x-s.x),b.p.z,dolly))
  const travelYaw=arc(-PI/2,b.yaw,yaw)
  usePose({p:pos,yaw:travelYaw,tilt:mix(-PI/2,b.tilt,tilt),fov})
  // Lift the roof off the flight path, lowering it behind the lens at entry.
  const lift=Math.max(0,y-1.76)
  for(let mesh of cabinRoot.children)if(mesh.userData.ceiling)mesh.position.y=lift
  if(!f.shadowReady){renderer.shadowMap.needsUpdate=true;f.shadowReady=true}
  orientSky(eye,Math.tan(fov*PI/360));cabinPass(lod)
 }
 if(u>=1)finishFlight()
}
function switchCabin(s){
 leaveSeat(()=>{
  map(s.c,true)
  selected=s;$('seatID').value=s.id
  travel({x:s.x,span:innerWidth<620?7:16},1.28,'pan',()=>enterSeat(s))
 })
}
function launchOrbit(fromDeck){
 const dest=fromDeck?start:{pitch:PI/2,yaw:0,x:0,span:79}
 travel(dest,1.64,'orbit')
}
function draw(t){
 requestAnimationFrame(draw)
 const sample=(t-prev)/1000
 if(prev&&sample<.25&&sample>0)pressure=mix(pressure,Math.min(.12,sample),.1)
 const dt=Math.max(0,Math.min(sample,.059));prev=t
 if(flight){flightStep(dt);return}
 if(mode==='inside'){renderInterior(dt);return}
 if(glide)advance(dt)
 else for(let a in target)now[a]+=(target[a]-now[a])*(1-Math.exp(-dt*7.2))
 if(!flight)paintExterior(dt)
 if(!draw.started){draw.started=true;prime()}
}
