const T=THREE,scene=new T.Scene(),outer=new T.Group(),deck=new T.Group(),V=T.Vector3,PI=Math.PI
const sun=new T.DirectionalLight(0xfff1dc,2.55)
sun.position.set(44,51,33)
const fill=new T.HemisphereLight(0xd3e8ff,0x8899b1,.94)
scene.add(outer,deck,fill,sun)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-47,right:47,bottom:-40,top:40,near:2,far:165})
sun.shadow.mapSize.set(2048,2048)
sun.shadow.bias=-.00019;sun.shadow.normalBias=.051;sun.shadow.radius=3.5
const cube=new T.BoxGeometry(),oval=new T.SphereGeometry(1,24,16)
const white=0xecf1f8,metal=0xa5b0c2,dark=0x101b2b
function mesh(parent,g,color,x=0,y=0,z=0){
 let m=new T.Mesh(g,color.isMaterial?color:new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.38}))
 parent.add(m);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m
}
function part(p,g,c,x,y,z,a,b,d){let m=mesh(p,g,c,x,y,z);m.scale.set(a,b,d);return m}
function paper(w,h){let a=document.createElement('canvas');a.width=w;a.height=h;return a.getContext('2d')}
function tex(c){let t=new T.CanvasTexture(c.canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
function grad(c,x,y,u,v,...colors){let g=c.createLinearGradient(x,y,u,v);colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g}
function rect(c,x,y,w,h,color,r=0){
 c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function path(c,points,color,width=0){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
 if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}else {c.closePath();c.fillStyle=color;c.fill()}
}
function stamp(c,x,y,w,col){
 c.save();c.translate(x,y);c.scale(w/41,w/41)
 path(c,[[0,26],[25,2],[41,2],[12,26]],col)
 path(c,[[18,26],[36,11],[30,26]],col);c.restore()
}
function finish(map,metalness=.22,roughness=.28){
 return new T.MeshStandardMaterial({map,metalness,roughness,side:T.DoubleSide,envMapIntensity:.61})
}
const steel=new T.MeshStandardMaterial({color:0xc9d2d9,roughness:.22,metalness:.87,side:T.DoubleSide})
const titanium=steel.clone();titanium.color.set(0x787f86);titanium.roughness=.41
function buildBody(){
 let w=innerWidth<700?4096:8192,h=w/4
 let c=paper(w,h)
 c.scale(w/7200,h/1948)
 rect(c,0,0,7200,1948,'#f5f7fa')
 for(let s of [1,-1]){
 c.save();if(s<0){c.translate(0,1948);c.scale(1,-1)}
 rect(c,0,0,7200,974,grad(c,0,0,0,974,'#f1f4f7','#fcfdff','#f3f4f4','#c2cbd4','#8996a2'))
 // subtle lower fairing and aft sweep
 path(c,[[0,35],[480,42],[730,380],[990,600],[1380,689],[7200,798],[7200,974],[0,974]],grad(c,0,0,0,910,'#0a1935','#17365a','#b5c6d5','#d8dfe5'))
 for(let i=0;i<125;i++){
 let x=i*57.8
 rect(c,x,0,1.15,974,i%4?'#40566f1a':'#40566f42')
 rect(c,x+1.25,0,1,974,'#ffffff66')
 for(let y=0;y<972;y+=6)rect(c,x+3,y,1.2,1.2,'#162f4850')
 }
 for(let y of [80,152,259,358,495,575,640,770,880]){
 rect(c,0,y,7200,1.2,'#4c647734');rect(c,0,y+1,7200,1,'#ffffff88')
 }
 for(let i=0;i<79;i++){
 let x=1360+i*66.7
 if([1710,3000,4400,5750,6420].some(a=>Math.abs(x-a)<91))continue
 let y=431+(x<1900?(1900-x)*.042:0)
 rect(c,x-19,y-28,38,56,'#ffffff',17)
 rect(c,x-18,y-27,36,53,'#8d9aa3',16)
 rect(c,x-15,y-24,30,47,grad(c,x,y-24,x,y+24,'#030915','#19283a','#34445a','#071425'),14)
 rect(c,x-10,y-18,19,3,'#95c2de88',2)
 }
 for(let x of [1710,3000,4400,5750,6420]){
 rect(c,x-53,336,106,211,'#687984',18)
 rect(c,x-51,338,102,207,'#eef0ef',16)
 rect(c,x-11,393,22,33,'#405263',11)
 rect(c,x+13,458,23,6,'#576873',3)
 rect(c,x+14,448,15,4,'#b64c3d')
 rect(c,x-23,343,46,4,'#ae4334')
 for(let v of [361,504])rect(c,x-55,v,10,11,'#b3b9bc')
 }
 for(let x of [1960,5020,5990]){
 rect(c,x,598,245,116,'#8895a1',10);rect(c,x+2,600,241,112,'#c4cdd6',9)
 rect(c,x+108,674,29,10,'#687484',2)
 }
 function label(x,y,size,txt,bold){
 c.save();c.translate(x,y);c.scale(s,1);c.fillStyle='#112b49';c.font=(bold?'bold ':'')+size+'px Arial';c.textAlign='center';c.fillText(txt,0,0);c.restore()
 }
 label(6015,367,135,'Aero',true);label(2040,551,48,'G-AERO',true);label(2725,527,24,'BOEING 777-300ER')
 label(5160,542,25,'aero   /   london')
 rect(c,6888,0,3,974,'#626c7799')
 c.restore()
 }
 return tex(c)
}
function hull(p,rings,col,y=0,z=0){
 let pos=[],idx=[],uv=[],N=96
 rings.forEach(([x,r,h=0],i)=>{
 for(let j=0;j<=N;j++){
 let t=j*2*PI/N,k=i*(N+1)+j,l=k+1
 pos.push(x,h+r*Math.cos(t),r*Math.sin(t))
 uv.push((x-rings[0][0])/(rings.at(-1)[0]-rings[0][0]||1),1-j/N)
 if(i&&j<N)idx.push(k-N-1,l-N-1,k,k,l-N-1,l)
 }})
 let g=geometry(pos,idx,uv),n=g.attributes.normal
 for(let i=0;i<rings.length;i++){
 let a=i*(N+1),v=new V().fromBufferAttribute(n,a).add(new V().fromBufferAttribute(n,a+N)).normalize()
 n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(a+N,v.x,v.y,v.z)
 }
 return mesh(p,g,col,0,y,z)
}
function geometry(pos,idx,uv){
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
}
const profile=[[-36,.11,1.16],[-35,.35,1.14],[-32,.91,1.09],[-29,1.53,.98],[-25,2.34,.62],[-21,2.91,.17],[-17,3.1,0],[27,3.1,0],[29,3.04,0],[30,2.98,-.02],[31,2.81,-.09],[32,2.54,-.24],[33,2.13,-.43],[34,1.76,-.59],[35,1.34,-.72],[35.54,.99,-.77],[35.83,.65,-.8],[35.96,.33,-.81],[36,0,-.81]]
const skin=finish(buildBody(),.16,.255)
// Narrow sky reflection at grazing angles on clear coated paint.
skin.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
 vec3 worldN=inverseTransformDirection(normal,viewMatrix);
 vec3 eyeDir=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
 vec3 refl=reflect(-eyeDir,worldN);
 float sheen=exp(-pow(abs(refl.y-.065)*11.,2.));
 float daylight=.4+.6*smoothstep(-1.,1.,refl.x);
 outgoingLight+=vec3(.94,.93,.91)*sheen*.09*daylight;
 outgoingLight*=.94+.09*smoothstep(-.3,.3,worldN.y);
 #include <opaque_fragment>`)
}
hull(outer,profile,skin)
hull(deck,profile.slice(0,6),white);hull(deck,profile.slice(8),white)
const windshield=new T.MeshStandardMaterial({color:0x102033,roughness:.175,metalness:.62,side:T.DoubleSide,envMapIntensity:.54})
for(let s of [1,-1]){
 for(let j=0;j<3;j++){
 for(let frame of [true,false]){
 let g=new T.PlaneGeometry(1,1,18,8),v=g.attributes.position
 for(let i=0;i<v.count;i++){
 let u=v.getX(i)*(frame?.988:.921)+.5+j,t=v.getY(i)*(frame?1:.88)+.5
 let x=30.31+1.15*u-.56*t
 let n=profile.findIndex(r=>r[0]>x),[x0,r0,h0]=profile[n-1],[x1,r1,h1]=profile[n],f=(x-x0)/(x1-x0),r=r0+(r1-r0)*f+(frame?.021:.034),h=h0+(h1-h0)*f
 let y=.61+t*.8-.073*u,z=Math.sqrt(Math.max(0,r*r-(y-h)**2))
 if(u>2){
 let blend=(u-2)
 let a=Math.acos(Math.min(1,(y-h)/r))
 z=r*Math.sin(a*(1-blend*blend));y=h+r*Math.cos(a*(1-blend*blend))
 }
 v.setXYZ(i,x,y,s*z)
 }
 g.computeVertexNormals();mesh(scene,g,frame?titanium:windshield).castShadow=false
 }}
}
for(let x of [-14,-2,16,24]){let m=part(outer,cube,white,x,3.22,0,.21,.37,.055);m.rotation.z=.31}
part(outer,oval,white,-8,3.04,0,1.78,.29,.69)
part(outer,oval,0xbac3cc,-2,-2.12,0,11.7,1.45,3.15)
function wingPaint(tail){
 let c=paper(1024,2048)
 rect(c,0,0,1024,2048,tail?grad(c,0,0,840,1680,'#245485','#102b50','#08192e'):grad(c,0,0,1024,0,'#b2bbc5','#e8ecf0','#cad0d6','#b4c1cd','#ebeff4','#919ca8'))
 for(let i=0;i<35;i++){
 let y=i*60
 rect(c,0,y,1024,1,'#263a5350');rect(c,0,y+1,1024,2,'#ffffff42')
 }
 for(let x of [42,158,235,319,686,847,899,939,991]){
 rect(c,x,0,2,2048,'#1b304962')
 rect(c,x+2,0,2,2048,'#ffffff44')
 }
 for(let y=0;y<2048;y+=246){
 rect(c,0,y,310,4,'#24344b85')
 rect(c,890,y,134,3,'#24344b75')
 for(let x of [342,819])rect(c,x,y+24,12,30,'#6579875c',6)
 }
 if(tail){
 path(c,[[0,1780],[0,1580],[1024,680],[1024,789]],'#79a4c9')
 stamp(c,120,590,756,'#f5fbff')
 }else{
 rect(c,921,0,103,2048,grad(c,921,0,1024,0,'#868e97','#eaeef3','#a8b5bd'))
 rect(c,165,0,5,2048,'#33435788')
 for(let y=1240;y<1930;y+=94){rect(c,341,y,45,5,'#2b3b48aa');rect(c,341,y+9,34,4,'#2b3b4888')}
 }
 return tex(c)
}
const wingMat=finish(wingPaint(false),.32,.335),fin=finish(wingPaint(true),.26,.265)
function foil(rows,vertical=false){
 let pts=[],ix=[],uv=[]
 rows.forEach(([z,a,b,y,t],i)=>{
 for(let j=0;j<=64;j++){
 let q=j*PI/32,f=(1+Math.cos(q))/2,x=a+(b-a)*f,h=y+Math.sin(q)*t*(.36+.98*f),k=i*65+j,l=k+1
 pts.push(x,vertical?z:h,vertical?h:z)
 uv.push(f,(z-rows[0][0])/(rows.at(-1)[0]-rows[0][0]))
 if(i&&j<64)ix.push(k-65,l-65,k,k,l-65,l)
 }})
 if(vertical||rows.at(-1)[0]<rows[0][0])ix.reverse()
 return mesh(vertical?outer:scene,geometry(pts,ix,uv),vertical?fin:wingMat)
}
foil([[1,-32,-17,0,.51],[3.13,-32.7,-23,0,.48],[3.9,-33,-24.6,0,.45],[11.7,-35.6,-31.6,0,.11],[11.85,-35.6,-31.86,0,.003]],true)
function nacelle(){
 let c=paper(1024,1024)
 rect(c,0,0,1024,1024,'#f0f3f7')
 for(let y of [0,1024]){let g=c.createRadialGradient(488,y,18,488,y,372);g.addColorStop(0,'#0e203b90');g.addColorStop(1,'#30415700');rect(c,0,0,1024,1024,g)}
 for(let x of [63,89,349,400,886,916,992]){
 rect(c,x,0,3,1024,'#52617195');rect(c,x+3,0,2,1024,'#ffffff')
 for(let i=0;i<1024;i+=6)rect(c,x+7,i,2,2,'#5261719a')
 }
 for(let y of [136,367,611,864]){
 rect(c,0,y,1024,3,'#7a8895')
 for(let x=120;x<885;x+=135)rect(c,x,y-4,32,8,'#4d5961',2)
 }
 stamp(c,500,193,208,'#19385c');stamp(c,500,704,208,'#19385c')
 rect(c,880,230,9,48,'#ba4335')
 return finish(tex(c),.29,.22)
}
let enamel=nacelle(),fans=[],beacons=[]
function beacon(p,x,y,z,color,size){
 let c=paper(128,128),g=c.createRadialGradient(64,64,1,64,64,64)
 g.addColorStop(0,'#fff');g.addColorStop(.075,'#ffffffef');g.addColorStop(.18,'#ffffff65');g.addColorStop(.5,'#ffffff20');g.addColorStop(1,'#fff0')
 rect(c,0,0,128,128,g)
 let glow=new T.Sprite(new T.SpriteMaterial({map:tex(c),color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 glow.position.set(x,y,z);glow.scale.setScalar(size);p.add(glow);beacons.push(glow)
}
beacon(outer,1,3.22,0,0xff3411,2.25)
for(let s of [-1,1]){
 foil([[2*s,-12,7,-1.28,.92],[10.6*s,-12.25,1.16,-.64,.64],[20*s,-16.9,-7.27,.33,.41],[28*s,-20.8,-14.3,1.64,.22],[30*s,-21.75,-16.12,2.1,.16],[32*s,-22.15,-19.61,2.63,.10],[33*s,-22.58,-21.6,2.97,.046],[33.38*s,-22.77,-22.71,3.18,.004]])
 foil([[0,-34,-24,1,.4],[10*s,-37,-33,2.7,.13],[11*s,-37,-34.2,3,.015]])
 for(let i=0;i<4;i++)part(scene,oval,metal,-11.9-i*2.5,-1.02+i*.68,s*(10+i*5),2.38-i*.24,.25,.23)
 let z=10.6*s
 part(scene,oval,metal,1.23,-1.48,z,3.8,1.16,.35).rotation.z=-.18
 hull(scene,[[-2.62,1.68],[-2.35,1.79],[-1.3,1.95],[1,2.094],[3.9,2.12],[4.62,2.08]],enamel,-3.35,z)
 hull(scene,[[4.61,2.08],[4.94,2.048],[5.13,1.97],[5.18,1.91],[5.1,1.83],[4.84,1.78]],steel,-3.35,z)
 hull(scene,[[3.7,1.73],[4.85,1.78]],0x232734,-3.35,z)
 hull(scene,[[3.65,0],[3.68,1.76]],0x050914,-3.35,z)
 hull(scene,[[-4.05,1.13],[-3.98,1.31],[-3.62,1.34],[-2.61,1.55],[-2.58,1.64]],titanium,-3.35,z)
 hull(scene,[[-5.5,.08],[-4.42,.71],[-4,.85],[-3.8,1.19]],0x343537,-3.35,z)
 hull(scene,[[-4.02,1.29],[-3.97,1.33],[-3.7,1.36]],steel,-3.35,z)
 let fan=new T.Group();scene.add(fan);fan.position.set(4.11,-3.35,z);fans.push(fan)
 part(fan,oval,0x1d2531,.03,0,0,.53,.36,.36)
 part(fan,oval,white,.55,.072,0,.04,.05,.05)
 beacon(scene,-22.5,3.1,s*33.3,s>0?0x37ff8b:0xff3112,1.45)
}
part(outer,oval,titanium,-36,1.16,0,.13,.11,.11)


// Glazing follows the radius and taper at each station of the fuselage.
const passengerGlass=windshield.clone()
passengerGlass.color.set(0x192e49);passengerGlass.roughness=.18;passengerGlass.metalness=.49
function portRim(levels){
 let pts=[],uv=[],faces=[]
 levels.forEach(([w,h,l],i)=>{
  for(let j=0;j<=32;j++){
   let angle=j*PI/16,k=i*33+j
   let a=Math.cos(angle),b=Math.sin(angle)
   let y=h*Math.sign(b)*Math.pow(Math.abs(b),.8)
   pts.push(w*Math.sign(a)*Math.pow(Math.abs(a),.8),y,l-y*y*.166)
   uv.push(a*.5+.5,b*.5+.5)
   if(i&&j<32)faces.push(k-33,k-32,k,k,k-32,k+1)
  }
 })
 return geometry(pts,faces,uv)
}
let paneGeo=portRim([[.151,.233,.016],[.115,.196,.019],[0,0,.017]])
let frameGeo=portRim([[.192,.276,.001],[.177,.262,.024],[.151,.233,.026],[.144,.23,.011]])
let aperturePoses=[]
for(let i=0;i<79;i++){
 let px=1360+i*66.7
 if([1710,3000,4400,5750,6420].some(a=>Math.abs(px-a)<91))continue
 let x=px*.01-36
 let y=431+(px<1900?(1900-px)*.042:0)
 let angle=PI*.5-y*PI/974
 let j=profile.findIndex(a=>a[0]>=x),[xa,ra,ha]=profile[j-1],[xb,rb,hb]=profile[j]
 let ratio=(x-xa)/(xb-xa),r=ra+(rb-ra)*ratio
 for(let sign of [-1,1]){
  let obj=new T.Object3D()
  obj.position.set(x,ha+(hb-ha)*ratio+r*Math.sin(angle),sign*r*Math.cos(angle))
  obj.rotation.set(-angle,(sign===1?0:PI)-sign*Math.atan((rb-ra)/(xb-xa)),0,'YXZ')
  obj.updateMatrix();aperturePoses.push(obj.matrix)
 }
}
for(let [g,m] of [[paneGeo,passengerGlass],[frameGeo,steel]]){
 let bank=new T.InstancedMesh(g,m,aperturePoses.length)
 aperturePoses.forEach((pose,i)=>bank.setMatrixAt(i,pose))
 outer.add(bank)
}
function wire(p,points,r,material){
 let g=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new V(...a))),12,r,6,false)
 return mesh(p,g,material)
}
for(let s of [-1,1]){
 wire(scene,[[33.4,.492,s*.633],[33.29,.564,s*.906],[33.116,.643,s*1.406]],.017,dark)
 for(let x of [31.14,31.58]){
  let z=s*(x===31.14?2.74:2.63)
  wire(scene,[[x,-.62,z],[x+.09,-.73,z+s*.19],[x+.393,-.68,z+s*.24]],.026,titanium)
 }
 for(let x of [-18.9,-6,8,21.5,28.2]){
   part(outer,oval,steel,x+.2,.247,(x<-17?3.005:3.106)*s,.128,.027,.023).castShadow=false
   part(outer,oval,white,x,1.52,(x<-17?2.669:2.701)*s,.16,.044,.059)
 }
 const z=10.6*s
 for(let i=0;i<44;i++){
  let a=i*PI/22
  part(scene,oval,titanium,4.61,-3.35+2.083*Math.cos(a),z+2.083*Math.sin(a),.023,.016,.016).castShadow=false
 }
 for(let x of [-3.77,-3.67,-3.57]){
   let h=1.338+.21*(x+3.67)
   hull(scene,[[x,h],[x+.028,h+.008]],steel,-3.35,z)
 }
}
let bladeShape=(()=>{
 let pts=[],uv=[],ind=[]
 for(let i=0;i<=12;i++){
  let v=i/12,r=.292+v*1.421
  for(let j=0;j<=4;j++){
   let u=j*.25-.5,a=.36*v*v+u*(.4-.07*v)
   pts.push(.24*u*(1.2-v)-v*v*.144+.04*(1-u*u*4),Math.cos(a)*r,Math.sin(a)*r)
   uv.push(u+.5,v)
   let k=i*5+j
   if(j<4&&i)ind.push(k-5,k-4,k,k,k-4,k+1)
  }
 }
 return geometry(pts,ind,uv)
})()
for(let fan of fans){

 for(let j=0;j<22;j++){
  let blade=mesh(fan,bladeShape,titanium);blade.rotation.x=PI*j/11;blade.castShadow=false
 }
 let pts=[]
 for(let j=0;j<28;j++){
  let a=j*.31,r=.027+j*.01
  pts.push([.034+.537*Math.sqrt(1-(r/.36)**2),Math.cos(a)*r,Math.sin(a)*r])
 }
 wire(fan,pts,.014,white)
}
