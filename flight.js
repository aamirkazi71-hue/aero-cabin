// Density lattice for volume sampling. Each octave is periodic in all three axes.
function makeVapour(){
 const n=128,m=n*n*n,field=new Float32Array(m),bytes=new Uint8Array(m)
 let seed=777
 for(let octave=0;octave<6;octave++){
  let k=4<<octave,mask=k-1,h=k*k
  const v=Float32Array.from({length:k*h},()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296-.5))
  let u=Float32Array.from({length:n},(_,i)=>{let a=(i*k/n)%1;return a*a*(3-2*a)})
  let f=Int32Array.from({length:n},(_,i)=>Math.floor(i*k/n))
  let amp=Math.pow(.56,octave)
  for(let z=0,i=0;z<n;z++){
   let za=f[z]*h,zb=((f[z]+1)&mask)*h
   for(let y=0;y<n;y++){
    let ya=f[y]*k,yb=((f[y]+1)&mask)*k
    let A=(1-u[y])*(1-u[z]),B=u[y]*(1-u[z]),C=(1-u[y])*u[z],D=u[y]*u[z]
    for(let x=0;x<n;x++,i++){
     let a=f[x],b=(a+1)&mask
     let l=A*v[za+ya+a]+B*v[za+yb+a]+C*v[zb+ya+a]+D*v[zb+yb+a]
     let r=A*v[za+ya+b]+B*v[za+yb+b]+C*v[zb+ya+b]+D*v[zb+yb+b]
     field[i]+=amp*(l+u[x]*(r-l))
    }
   }
  }
 }
 for(let i=0;i<m;i++)bytes[i]=Math.min(255,Math.max(0,128+field[i]*167))
 let t=new T.Data3DTexture(bytes,n,n,n)
 t.format=T.RedFormat;t.magFilter=t.minFilter=T.LinearFilter;t.wrapR=t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true
 return t
}
const vapor=makeVapour()
const atmo={wind:{value:0},noiseVolume:{value:vapor},sunRay:{value:new V(.69,.46,-.6).normalize()},basis:{value:new T.Matrix3()},lens:{value:new T.Vector2()}}
const atmosphere=new T.ShaderMaterial({uniforms:atmo,depthWrite:false,depthTest:true,
 vertexShader:`varying vec3 direction;
 uniform vec2 lens;
 uniform mat3 basis;
 void main(){
 direction=basis*vec3(position.xy*lens,-1.);
 gl_Position=vec4(position.xy,1.,1.);
 }`,
 fragmentShader:`precision highp sampler3D;
 uniform sampler3D noiseVolume;
 uniform float wind;
 uniform vec3 sunRay;
 varying vec3 direction;
 float noise3(vec3 p){return textureLod(noiseVolume,p,0.).r;}
 float puff(vec3 p){
   float field=noise3(p*.085)*.665+noise3(p*.293)*.335;
   float altitude=abs(p.y-.37);
   float envelope=.19*altitude+.25*pow(altitude,3.);
   return field-envelope;
 }
 void main(){
 vec3 rd=normalize(direction);
 float toward=max(0.,dot(rd,sunRay));
 float skyY=max(rd.y+.016,0.);
 vec3 horizon=mix(vec3(.795,.852,.919),vec3(1.,.907,.766),pow(toward,3.));
 vec3 zenith=mix(vec3(.136,.415,.714),vec3(.017,.128,.323),smoothstep(.27,.92,skyY));
 vec3 col=mix(horizon,zenith,1.-exp(-skyY*4.35));
 col+=vec3(1.,.828,.552)*(.25*pow(toward,16.)+.85*pow(toward,660.)+1.5*pow(toward,5000.));
 if(rd.y>.01){
   vec3 h=rd/(rd.y+.09);
   float w=noise3(h*vec3(.065,.31,.34)+vec3(wind*.007,1.,.17));
   w+=.19*noise3(h*.87);
   col+=.22*smoothstep(.62,.84,w)*smoothstep(.025,.17,rd.y);
 }
 float d=-rd.y;
 if(d>.021){
   vec3 from=vec3(wind+5.,5.5,2.35);
   float dist=(from.y-1.65)/d;
   vec3 ground=from+rd*(9.5/d);
   vec3 shadowPosition=ground+sunRay*(9.9/sunRay.y);
   float shade=smoothstep(.32,.59,puff(shadowPosition));
   float glitter=pow(max(dot(reflect(rd,vec3(0,1,0)),sunRay),0.),23.);
   vec3 sea=mix(vec3(.093,.245,.394),vec3(.255,.472,.624),noise3(ground*.012));
   sea+=vec3(.94,.84,.68)*glitter*(.64+.33*noise3(ground*.42));
   sea*=1.-.39*shade;
   vec3 sum=vec3(0.);
   float transmission=1.;
   float stride=1.95/(27.*d);
   float jitter=.23+.51*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   vec3 pos=from+rd*(dist+jitter*stride);
   for(int i=0;i<27;i++){
     float base=puff(pos)-.465;
     if(base>-.057){
       float density=max(0.,base+.151*(noise3(pos*1.06)-.53)+.068*(noise3(pos*3.05)-.5));
       float extinction=1.-exp(-density*stride*18.);
       float lightDepth=max(0.,puff(pos+.28*sunRay)-.462)*3.7+max(0.,puff(pos+.75*sunRay)-.462)*4.6;
       vec3 ambient=mix(vec3(.272,.38,.518),vec3(.617,.693,.793),smoothstep(-.23,1.26,pos.y));
       vec3 light=ambient+vec3(.512,.435,.327)*exp(-lightDepth*1.95);
       light+=.09*pow(toward,6.);
       sum+=light*transmission*extinction;
       transmission*=1.-extinction;
       if(transmission<.028)break;
     }
     pos+=rd*stride;
   }
   col=mix(col,sum+sea*transmission,exp(-.106/d)*smoothstep(.02,.115,d));
 }
 gl_FragColor=vec4(col,1.);
 }`
})
const skyPass=new T.Scene(),quad=new T.PlaneGeometry(2,2)
let cloudMesh=new T.Mesh(quad,atmosphere);cloudMesh.frustumCulled=false;skyPass.add(cloudMesh)
let viewOut=cloudMesh.clone();viewOut.renderOrder=100;room.add(viewOut)
const skyTarget=new T.WebGLRenderTarget(2,2,{depthBuffer:false})
const skyBackdrop=new T.Mesh(quad,new T.ShaderMaterial({depthTest:true,depthWrite:false,uniforms:{sky:{value:skyTarget.texture}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
 fragmentShader:'varying vec2 v;uniform sampler2D sky;void main(){gl_FragColor=texture2D(sky,v);}'
}))
skyBackdrop.renderOrder=50;skyBackdrop.frustumCulled=false;scene.add(skyBackdrop)
function orientSky(cam,fov){
 cam.updateMatrixWorld()
 atmo.basis.value.setFromMatrix4(cam.matrixWorld)
 if(cam===camera){
 const r=new T.Euler(-now.pitch*.88,now.yaw,0,'YXZ')
 atmo.basis.value.setFromMatrix4(new T.Matrix4().makeRotationFromEuler(r))
 }
 atmo.lens.value.set(fov*innerWidth/innerHeight,fov)
 atmo.wind.value=flightTime*.098
}
// Build a high dynamic range lighting environment from a sky gradient and sun.
function createLighting(){
 const env=new T.Scene(),g=new T.PMREMGenerator(renderer)
 let m=new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 p;
 void main(){
 vec3 n=normalize(p);
 vec3 c=mix(vec3(.65,.76,.92),vec3(.09,.32,.74),pow(max(0.,n.y),.52));
 if(n.y<0.)c=mix(vec3(.75,.81,.92),vec3(.21,.288,.389),-n.y);
 c+=vec3(7.,6.,5.)*pow(max(0.,dot(n,normalize(vec3(.86,1.,.65)))),160.);
 gl_FragColor=vec4(c,1.);
 }`})
 let dome=new T.Mesh(new T.SphereGeometry(50,32,20),m);env.add(dome)
 let skyLight=g.fromScene(env,0,.1,100)
 scene.environment=room.environment=skyLight.texture
 g.dispose();dome.geometry.dispose();m.dispose()
}
createLighting()
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
let oldCut,flightTime=0,lastSky=-5
const reduceMotion=matchMedia('(prefers-reduced-motion:reduce)').matches
function fly(dt,cut,pitch,yaw,bank,span){
 if(!reduceMotion)flightTime+=Math.min(dt,.25)
 let t=flightTime
 let scale=Math.min(1,(glide?.style==="orbit"?640:1080)/innerWidth,760/innerHeight)
 let w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale)
 if(!(cut&&Math.abs(pitch-PI/2)<.001&&t-lastSky<(flight?.58:.105)&&w===skyTarget.width&&h===skyTarget.height)){
  skyTarget.setSize(w,h);orientSky(camera,Math.min(.86,1.19/ratio))
  renderer.setRenderTarget(skyTarget);renderer.render(skyPass,camera);renderer.setRenderTarget(null);lastSky=t
 }
 if(cut!==oldCut){
 renderer.shadowMap.needsUpdate=true
 oldCut=cut;sun.position.set(...(cut?[20,71,32]:[44,51,33]))
 sun.intensity=cut?1.8:2.4
 }
 for(let rotor of fans)rotor.rotation.x=t*19
 beacons.forEach((b,i)=>b.material.opacity=reduceMotion?.3:i===0?Math.exp(-Math.pow((t%1.44-.77)*14,2)):.24+.76*Math.exp(-Math.pow((t%1.36-.51)*24,2)))
}
