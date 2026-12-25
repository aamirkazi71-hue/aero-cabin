// Cabin coordinates are in metres. The passenger looks down the negative Z axis.
// The wing, engine and stabilizer meshes are shared with the outside view.
const airside=new T.Group()
for(let child of scene.children){
 if(child===outer||child===deck||!child.isMesh&&!child.isGroup||child.material?.isShaderMaterial)continue
 let clone=child.clone()
 clone.traverse(o=>{o.castShadow=o.receiveShadow=false})
 airside.add(clone)
}
const wingOutside=wingMat.clone()
wingOutside.color.set(0xb3c2d1);wingOutside.roughness=.56;wingOutside.envMapIntensity=.24
airside.traverse(o=>{if(o.material===wingMat)o.material=wingOutside})
airside.rotation.y=PI*.5
room.add(airside)
const cabinRoot=new T.Group()
room.add(cabinRoot)
const cabinSun=new T.DirectionalLight(0xffecd6,2.84)
cabinSun.position.set(7,2.7,-2.1)
cabinSun.castShadow=true
Object.assign(cabinSun.shadow.camera,{left:-7,right:7,top:4,bottom:-4,near:.2,far:19})
cabinSun.shadow.mapSize.set(2048,1024)
cabinSun.shadow.normalBias=.004;cabinSun.shadow.bias=-.00008
const bounce=new T.DirectionalLight(0xffebcf,1.12);bounce.position.set(-3,5,-2)
const reading=new T.PointLight(0xffcd8a,.33,1.15,1.6)
const daylight=new T.PointLight(0xdeefff,.62,2.44,1.84)
const overhead=new T.PointLight(0xffe3bd,.53,2.75,1.6)
room.add(reading,daylight,overhead)
const cabinGlow=new T.HemisphereLight(0xfff6e9,0xd8cbc8,1.06)
room.add(cabinGlow,cabinSun,bounce)
room.fog=new T.FogExp2(0xa4acb6,.028)
const surfaceCache=new Map(),geoCache=new Map()
const silk=0xe6dfd5,linen=0xebe7df,chrome=0xb7afa2,slate=0x222936
function surface(col,style='matte'){
 let key=col+style
 if(surfaceCache.has(key))return surfaceCache.get(key)
 if(style==='lit'){
  let m=new T.MeshBasicMaterial({color:col,side:T.DoubleSide})
  surfaceCache.set(key,m);return m
 }
 let m=new T.MeshStandardMaterial({color:col,roughness:({metal:.234,wood:.31,firstTop:.285,bizTop:.285,leather:.49,ottoman:.52,perforated:.54,cloth:.89})[style]||.61,metalness:style==='metal'?.83:.01,envMapIntensity:style==='metal'?.66:style==='wood'?.20:.13,side:T.DoubleSide})
 m.customProgramCacheKey=()=>style
 m.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec3 cabinPoint;\n'+sh.vertexShader.replace('#include <project_vertex>',`
   vec4 seatPoint=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    seatPoint=instanceMatrix*seatPoint;
   #endif
   cabinPoint=(modelMatrix*seatPoint).xyz;
   #include <project_vertex>`)
  sh.fragmentShader=`varying vec3 cabinPoint;
  float grain3(vec3 p){
   vec3 a=fract(p*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
  }
  `+sh.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  vec3 cp=cabinPoint;
  float grit=grain3(floor(cp*881.))-.5;
    diffuseColor.rgb*=.52+.48*smoothstep(.0,.77,cp.y);
  `).replace('#include <opaque_fragment>',`
   float wall=abs(cabinPoint.x);
   float border=exp(-abs(wall-2.55)*3.8-abs(cabinPoint.y-1.93)*5.75);
   float cove=exp(-abs(wall-1.38)*4.6-abs(cabinPoint.y-2.29)*4.);
   float port=exp(-abs(wall-2.98)*2.3-abs(cabinPoint.y-1.28)*2.74);
   float pools=pow(.5+.5*cos(cabinPoint.z*8.72665),3.);
   outgoingLight+=diffuseColor.rgb*(vec3(1.,.71,.39)*(1.43*border+1.25*cove)+vec3(.6,.81,1.)*port*(.19+.71*pools));
   outgoingLight*=.78+.22*smoothstep(.03,.68,cabinPoint.y);
   vec3 shoulder=max(outgoingLight-.61,vec3(0.));
   outgoingLight=min(outgoingLight,vec3(.61))+.342*shoulder/(.342+shoulder);
   #include <opaque_fragment>`)
  finishSurface(sh,style)
 }
 surfaceCache.set(key,m);return m
}
function roundBox(w,h,d,r=0){
 if(!r)return cube
 r=Math.min(r,w*.485,h*.485,d*.485)
 let key=[w,h,d,r].join('/')
 if(geoCache.has(key))return geoCache.get(key)
 let count=r>.026?5:3,g=new T.BoxGeometry(w,h,d,count,count,count)
 let a=g.attributes.position,b=g.attributes.normal
 for(let i=0;i<a.count;i++){
  let p=new V().fromBufferAttribute(a,i),offset=new V(p.x/w,p.y/h,p.z/d)
  let dir=new V(Math.max(0,Math.abs(offset.x)-.5/count)*Math.sign(p.x),Math.max(0,Math.abs(offset.y)-.5/count)*Math.sign(p.y),Math.max(0,Math.abs(offset.z)-.5/count)*Math.sign(p.z)).normalize()
  let base=new V(Math.sign(p.x)*(w/2-r),Math.sign(p.y)*(h/2-r),Math.sign(p.z)*(d/2-r))
  base.addScaledVector(dir,r)
  a.setXYZ(i,base.x,base.y,base.z);b.setXYZ(i,dir.x,dir.y,dir.z)
 }
 geoCache.set(key,g);return g
}
let batch,scope
const transform=new T.Object3D()
function place(g,m,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
 const ceiling=y>1.901;const key=g.uuid+m.uuid+ceiling
 if(!batch.has(key))batch.set(key,{g,m,poses:[],ceiling})
 transform.position.set(x,y,z);transform.scale.set(w,h,d);transform.rotation.set(rx,ry,rz);transform.updateMatrix()
 batch.get(key).poses.push(transform.matrix.clone())
}
function box(x,y,z,w,h,d,col,r=0,style='matte',rx=0,ry=0,rz=0){
 let m=col.isMaterial?col:surface(col,style)
 place(roundBox(w,h,d,r),m,x,y,z,r?1:w,r?1:h,r?1:d,rx,ry,rz)
}
const discGeo=new T.CylinderGeometry(1,1,1,48),beadGeo=new T.SphereGeometry(1,16,12)
function disc(x,y,z,r,h,col,style='metal',rx=0,rz=0){place(discGeo,surface(col,style),x,y,z,r,h,r,rx,0,rz)}
function bead(x,y,z,w,h,d,col,style='matte'){place(beadGeo,surface(col,style),x,y,z,w,h,d)}
function tube(x,y,z,points,r,col,style='leather'){
 let id=JSON.stringify([r,points])
 if(!geoCache.has(id))geoCache.set(id,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new V(...a))),points.length*3,r,6,false))
 place(geoCache.get(id),surface(col,style),x,y,z)
}
function batches(){
 for(let {g,m,poses,ceiling} of batch.values()){
  let inst=new T.InstancedMesh(g,m,poses.length)
  poses.forEach((v,i)=>inst.setMatrixAt(i,v))
  inst.castShadow=inst.receiveShadow=!m.isMeshBasicMaterial
  inst.userData.ceiling=ceiling;cabinRoot.add(inst)
 }
 batch.clear()
}
// Elliptical port reveals with a flared inner frame. The shell is open to the sky.
function windowParts(){
 let s=new T.Shape()
 s.moveTo(-.36,-.56);s.lineTo(.36,-.56);s.lineTo(.36,.56);s.lineTo(-.36,.56);s.closePath()
 let hole=new T.Path();hole.absellipse(0,0,.218,.298,0,PI*2,true);s.holes.push(hole)
 let cutout=new T.ShapeGeometry(s,32)
 function rim(rings){
  let pts=[],idx=[],uv=[]
  rings.forEach(([w,h,z],n)=>{
   for(let j=0;j<=64;j++){
    let t=PI*j/32,k=n*65+j
    pts.push(Math.cos(t)*w,Math.sin(t)*h,z);uv.push(j/64,n/rings.length)
    if(n&&j<64)idx.push(k-65,k-64,k,k,k-64,k+1)
   }
  })
  return geometry(pts,idx,uv)
 }
 return [cutout,rim([[.234,.314,0],[.226,.307,.01],[.215,.295,.014],[.203,.28,.012],[.169,.244,-.032],[.153,.224,-.098]]),rim([[.154,.226,-.096],[.152,.224,-.103],[.148,.219,-.111],[.148,.219,-.131]]),rim([[.148,.22,-.13],[.146,.218,-.151],[.142,.214,-.167]])]
}
const ports=windowParts()
function cabinShell(c){
 const near=-scope.end,far=scope.rear,m=(far+near)/2,len=far-near
 box(0,-.055,m,6.2,.11,len,c?0x393638:0x1d2838,0,'cloth')
 box(0,2.52,m,5.5,.12,len,0xd5d1cc)
 for(let z of [near,far]){
  box(0,1.24,z,6.1,2.5,.095,0xa5a7a8)
  for(let x of [-1.23,1.23]){
   box(x,1,z,.82,2.1,.145,0x4b4d51,.04)
   for(let j=-5;j<=5;j++)box(x+j*.069,1,z,.072,2.02,.19,j%2?0x404859:0x343c47,.033,'cloth')
   box(x,2.13,z,.31,.075,.16,0xe5fff3,.012,'lit')
  }
 }
 for(let side of [-1,1]){
  let sx=side*2.985
  box(sx,.36,m,.15,.72,len,silk)
  box(side*2.886,.41,m,.073,.61,len,0x98989a,.032)
  box(side*2.808,.187,m,.116,.34,len,0x515862,.032)
  box(sx,2.164,m,.14,.66,len,silk)
  box(side*2.829,2.067,m,.11,.64,len,linen,.03,'matte',0,0,side*.57)
  box(side*2.88,1.886,m,.061,.044,len,0xffe5ad,.016,'lit')
  for(let j=Math.floor(near/.72);j<=Math.ceil(far/.72);j++){
   let z=j*.72
   ports.forEach((g,i)=>place(g,surface([silk,0xf5f2ea,0x777a80,0xdfe9ec][i]),sx,1.28,z,1,1,1,0,-side*PI/2))
   box(side*2.975,1.28,z+.36,.011,1.105,.006,0xaaa7a2)
   box(side*2.956,1.576,z,.028,.018,.089,0xbdb9b3,.008)
   box(side*2.895,.73,z,.114,.036,.705,0xc1bdb6,.016)
   box(side*2.696,1.93,z,.16,.032,.62,0x9e9990,.01)
   for(let j=0;j<3;j++){
    let p=z-.172+j*.172
    disc(side*2.67,1.904,p,.049,.022,0x565b60)
    disc(side*2.67,1.892,p,.032,.011,j===0?0xffe7ba:0xb8b3ab,j===0?'lit':'metal')
   }
  }
  for(let j=Math.floor(near/1.44);j<=Math.ceil(far/1.44);j++){
   let z=j*1.44
   box(side*2.28,2.218,z,.85,.474,1.432,silk,.113,'matte',0,0,-side*.154)
   box(side*1.89,2.209,z,.106,.312,1.422,0xe1ded9,.05,'matte',0,0,-side*.31)
   box(side*1.827,2.145,z,.041,.058,.246,0x77766f,.018)
   box(side*1.808,2.134,z,.025,.034,.195,0xb5b1a8,.011,'metal')
   box(side*.505,2.312,z,.996,.38,1.432,0xe4e0da,.083)
   box(side*.971,2.288,z,.123,.251,1.419,silk,.044)
   box(side*1.041,2.247,z,.021,.041,.228,0x8d8b87,.008)
   box(side*1.456,2.438,z,.775,.081,1.427,0xfff3df,.018)
   for(let p of [-.36,.36]){
    disc(side*1.398,2.38,z+p,.066,.032,chrome)
    disc(side*1.398,2.36,z+p,.048,.016,0xffefd4,'lit')
   }
  }
  for(let x of [1.122,1.744])box(side*x,2.357,m,.067,.056,len,0xffe9bf,.026,'lit')
  for(let x of [1.11,1.58])box(side*x,.004,m,.012,.007,len,0x9f9181)
  for(let z=near+.2;z<far;z+=.79)box(side*1.56,.007,z,.014,.008,.113,0xffdc9e,0,'lit')
 }
}
function displayPanel(){
 const c=paper(1024,576)
 rect(c,0,0,1024,576,grad(c,0,0,970,620,'#071f3a','#16446e','#438dab'))
 for(let i=0;i<20;i++){
  let points=[]
  for(let j=0;j<=80;j++){let x=j*13;points.push([x,308+i*18+Math.cos(x*.0045+i*.12)*86])}
  path(c,points,'#c6eeff26',1)
 }
 stamp(c,52,44,67,'#f6fcff')
 c.fillStyle='#f6fcff';c.font='bold 36px Arial';c.fillText('Aero',131,80)
 c.font='26px Arial';c.fillText('FLIGHT   AE 101',761,80)
 c.font='bold 88px Arial';c.fillText('LHR',61,305);c.fillText('JFK',782,305)
 c.font='32px Arial';c.fillText('London',65,355);c.fillText('New York',785,355)
 c.beginPath();c.moveTo(298,270);c.quadraticCurveTo(515,146,726,270);c.strokeStyle='#a8e4ff';c.lineWidth=4;c.stroke()
 path(c,[[508,171],[518,199],[558,221],[558,229],[518,216],[514,246],[528,255],[528,260],[508,255],[486,260],[486,255],[502,246],[498,216],[458,229],[458,221],[498,199]],'#fff')
 c.font='28px Arial';c.fillText('ALTITUDE     35,000 FT',62,517);c.fillText('SPEED     561 MPH',705,517)
 return new T.MeshBasicMaterial({map:tex(c)})
}
const ife=displayPanel()
function badge(){
 const b=paper(384,100);rect(b,0,0,384,100,'#293344')
 stamp(b,48,11,113,'#ecdec1');b.fillStyle='#f8eedf';b.font='bold 78px Arial';b.fillText('Aero',158,75)
 return new T.MeshBasicMaterial({map:tex(b)})
}
const cabinBadge=badge()
// A satin-black bezel, a thin anodised border and anti-reflective cover glass.
ife.onBeforeCompile=sh=>{
 sh.vertexShader='varying vec3 glassWorld;\n'+sh.vertexShader.replace('#include <project_vertex>',`
 vec4 glassPoint=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 glassPoint=instanceMatrix*glassPoint;
 #endif
 glassWorld=(modelMatrix*glassPoint).xyz;
 #include <project_vertex>`)
 sh.fragmentShader='varying vec3 glassWorld;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 sight=normalize(cameraPosition-glassWorld);
 vec3 ray=reflect(-sight,vec3(0.,0.,1.));
 float distX=(2.985-sign(ray.x)*glassWorld.x)/max(.001,abs(ray.x));
 vec2 pos=glassWorld.yz+ray.yz*distX;
 float oval=length(vec2((pos.x-1.28)*.65,mod(pos.y+.36,.72)-.36));
 float shine=(1.-smoothstep(.03,.29,oval))/(1.+.09*distX*distX);
 float fresnel=pow(1.-abs(sight.z),4.);
 outgoingLight=outgoingLight*.92+vec3(.71,.85,1.)*(.006+shine*.094+.105*fresnel);
 #include <opaque_fragment>`)
}
function screen(x,y,z,w){
 let h=w*.5625
 box(x,y,z,w*1.106,h*1.22,.039,0x121518,.018,'matte')
 box(x,y,z+.014,w*1.084,h*1.176,.015,0x20242a,.007,'matte')
 box(x,y,z+.019,w*1.079,h*1.167,.009,0x0d1014,.004)
 box(x,y,z+.024,w*1.013,h*1.024,.006,0x11151a,.003,'matte')
 box(x,y,z+.028,w,h,.004,ife)
 box(x,y-h*.566,z+.024,.018,.0015,.003,0x90ebfc,0,'lit')
}
function seatbelt(x,base,z,w,c,depth){
 // Contoured webbing follows the edge of the cushion, clear of the lumbar pillow.
 let anchor=z-depth*(c?.667:.57),y=base+.0565
 for(let sign of [-1,1]){
  const id='belt'+w+'-'+sign
  if(!geoCache.has(id)){
   const verts=[],ix=[],uv=[]
   for(let j=0;j<=26;j++){
    const t=j/26,px=.025+(w*.427-.025)*t
    const pz=t*t*.157-.021*t
    const py=.002*(1-t)+.0014*Math.sin(t*9)-.019*Math.pow(t,8)
    for(let k of [-1,1]){
     verts.push(sign*px,py,k*.024+pz);uv.push(t,(k+1)*.5)
    }
    let a=2*j
    if(j<26)ix.push(a,a+1,a+2,a+2,a+1,a+3)
   }
   geoCache.set(id,geometry(verts,ix,uv))
  }
  place(geoCache.get(id),surface(0x302f30,'cloth'),x,y,anchor)
  box(x+sign*.039,y+.003,anchor,.022,.009,.046,0x80796b,.004,'metal')
 }
 box(x,y+.008,anchor,.077,.017,.057,0xc4b7a0,.007,'metal')
 box(x-.005,y+.017,anchor,.052,.007,.049,0x413f3a,.003,'metal')
 box(x-.005,y+.022,anchor,.047,.006,.043,0xd3cab9,.002,'metal',0,0,.036)
 for(let k of [-1,0,1])box(x-.016+k*.004,y+.025,anchor,.001,.001,.032,0x6d655c)
}
function chair(x,z,c,close,leftEdge){
 let w=c===2?.73:c?.701:.446,leather=c===2?0xcb9d6a:c?0xada79c:0x374961,edge=c===2?0xecd4ab:c?0xd2c7b5:0x53637c
 let back=c?0x594739:0x303845,base=c?.49:.454,r=c?.061:.04
 let depth=c?.596:.477,offset=c?.038:0
 box(x,.234,z-.147,w*.754,.397,.386,0x1d232b,.03)
 for(let i of [-1,1]){
  box(x+i*w*.323,.126,z-.162,.031,.246,.052,0x5f6770,.011,'metal',.22)
  box(x+i*w*.323,.03,z-.139,.05,.046,.531,slate,.014)
 }
 box(x,base-.118,z-depth*.45,w,.095,depth,back,.039)
 box(x,base-.033,z-depth*.462,w,.149,depth,leather,r,'leather')
 box(x,base+.02,z-depth*.482,w*.752,.065,depth*.942,leather,.03,'leather')
 box(x,.912+offset,z+.064,w,.911+offset,.111,back,.047,'matte',.137)
 box(x,.908+offset,z-.016,w*.948,.839+offset,.159,leather,r,'leather',.137)
 for(let i of [-1,1]){
  box(x+i*w*.397,.883+offset,z-.067,w*.191,.642,.128,leather,w*.083,'leather',.156,0,-i*.018)
  // Economy has one rest between neighbors, plus one at each end of a block.
  if(c||i>0||leftEdge){
   const ax=x+i*(c?w*.476:.47*1.002/2)
   box(ax,.619,z-.182,c?.082:.056,.212,.436,back,.019)
   box(ax,.741,z-.199,c?.091:.064,.062,.482,c?leather:0x434a55,.025,'leather')
   if(close){
    box(ax,.736,z-.44,c?.082:.051,.036,.011,0xadaeb2,.005,'metal')
    if(!c){
     box(ax,.735,z-.446,.03,.017,.005,0x232730,.002)
     box(ax,.735,z-.449,.017,.005,.002,0xa88a5e,.001,'metal')
    }
   }
  }
  if(close){
   tube(x,0,z,[[i*w*.315,base+.061,-.156],[i*w*.316,.69,-.15],[i*w*.311,1.03,-.087],[i*w*.328,1.164,-.068]],.0025,edge)
   tube(x,base,z,[[i*w*.378,.016,-depth*.08],[i*w*.377,.039,-depth*.4],[i*w*.377,.016,-depth*.896]],.002,edge)

  }
 }
 box(x,1.227+offset,z-.064,w*.927,.271,.143,leather,.065,'leather',.064)
 for(let i of [-1,1])box(x+i*w*.365,1.229+offset,z-.113,w*.195,.231,.108,leather,.039,'leather',0,i*.228)
 if(close){
  seatbelt(x,base,z,w,c,depth)
  seatPanels(x,z,w,offset,c,leather,edge)
  for(let sign of [-1,1]){
   const ox=x+sign*w*.365
   tube(ox,1.229+offset,z-.113,[[0,-.102,-.041],[0,-.086,-.054],[0,0,-.055],[0,.084,-.054],[0,.102,-.041]],.0018,edge)
   if(c){
    const px=x+sign*w*.476
    tube(px,.741,z,[[0,.014,-.436],[0,.031,-.404],[0,.032,-.221],[0,.032,-.006]],.00165,edge)
    for(let j=0;j<35;j++)box(px+sign*.009,.7725,z-.393+j*.011,.0015,.0015,.006,edge,0,'cloth')
   }
  }
  for(let i of [-1,1])tube(x,offset,z,[[i*w*.266,1.11,-.139],[i*w*.269,1.225,-.142],[i*w*.261,1.333,-.12]],.0022,edge)
 }
 if(!c){
  box(x,1.302,z+.127,.374,.081,.045,0x343e4b,.019,'leather',.134)
  box(x,1.287,z+.153,.334,.002,.002,0xa89473)
  if(close){
   box(x,1.302,z+.159,.088,.023,.004,cabinBadge)
   for(let side of [-1,1]){
    box(x+side*.178,.888,z+.164,.018,.016,.015,0xa3adb2,.005,'metal')
    box(x+side*.16,.656,z+.151,.041,.014,.018,0x212731,.006)
    box(x+side*.128,1.302,z+.152,.058,.002,.004,0xb3a89a)
   }
  }
  box(x,1.068,z+.136,.413,.526,.073,slate,.033,'matte',.117)
  screen(x,1.109,z+.186,.324)
  box(x,.775,z+.136,.391,.26,.033,0x727782,.016,'matte',.074)
  box(x,.77,z+.154,.368,.23,.019,0x4b525f,.009,'matte',.074)
  box(x,.883,z+.181,.065,.019,.021,chrome,.007,'metal')
  box(x,.532,z+.101,.376,.161,.042,0x141d2c,.018,'cloth')
  if(close){
   box(x,.582,z+.129,.311,.097,.014,0xdfdad1,.004)
   box(x,.544,z+.14,.369,.145,.036,0x29313a,.015,'cloth')
   box(x,.613,z+.157,.372,.011,.011,0x646871,.005)
   for(let i=0;i<4;i++)disc(x-.057+i*.038,.961,z+.211,.006,.005,0x7b8492,'metal',PI/2)
   box(x+.152,.951,z+.212,.021,.009,.008,dark,.002)
  }
 }
}
const brass=0xc49b65,walnut=0x805034
// All fittings are built off the front partition or the console top.
// D and G share one central carcass. The opposing halves only own controls.
function suite(x,z,c,close){
 const first=c===2,i=Math.sign(x),outside=Math.abs(x)>1.6,s=outside?i:-i
 const wood=first?walnut:0x684632,shell=first?0x775035:0x918a7d
 const trim=first?brass:0xc4b7a1,H=first?1.895:1.552,pitch=scope.pitch
 const front=z-pitch,mid=outside?x+s*.054:i*.553
 // Rear shell, padded headwall and jambs.
 box(mid,H*.5,z+.286,outside?1.177:1.105,H,.131,shell,.041,first?'wood':'matte')
 box(x,1.016,z+.19,.962,1.057,.073,first?0x905e40:0x78695e,.035,'leather')
 box(x-s*.517,H*.5,z-.164,.105,H,.987,shell,.043,first?'wood':'matte')
 box(x-s*.517,H+.004,z-.167,.094,.015,.919,trim,.007,'metal')
 if(first){
  box(x-s*.54,.942,z-1.877,.092,1.884,.74,wood,.04,'wood')
  box(x-s*.492,.974,z-1.883,.012,1.735,.62,0x9a7153,.006,'leather')
  box(x-s*.475,1.072,z-1.623,.022,.294,.03,trim,.009,'metal')
  box(x-s*.528,1.899,z-1.008,.087,.03,2.392,trim,.014,'metal')
 }
 // The front bulkhead exists in row one as well, even without another seat ahead.
 const span=outside?1.196:1.12
 box(outside?x+s*.064:i*.56,H/2,front+.368,span,H,.098,first?0x50301f:0x40332b,.014,'wood')
 box(x,1.072,front+.432,1.033,.742,.069,wood,.031,'wood')
 box(x,1.072,front+.466,1.002,.708,.007,trim,.003,'metal')
 box(x,1.072,front+.471,.995,.701,.009,wood,.004,'wood')
 const sw=first?.802:.766
 box(x,1.112,front+.48,sw*1.106+.015,sw*.686+.016,.024,0x251910,.011)
 screen(x,1.112,front+.503,sw)
 // Padded footrest, shadow recess and illuminated under-screen lip.
 box(x,.286,front+.688,.796,.47,.574,0x50382a,.032,'wood')
 box(x,.516,front+.688,.8,.021,.566,0x2b1f1a,.009)
 box(x,.557,front+.688,.793,.086,.563,first?0xb8885e:0x958271,.038,'ottoman')
 if(close){
  for(let j of [-1,1]){
   tube(x,.557,front+.688,[[j*.39,0,-.23],[j*.396,0,-.144],[j*.396,0,.195],[j*.39,0,.258],[j*.365,0,.28],[j*.29,0,.282],[0,0,.282]],.0021,first?0xd6ab80:0xbfa58f)
  }
 }
 box(x,.652,front+.428,.852,.124,.041,0x39271f,.019)
 box(x,.727,front+.477,.953,.027,.105,wood,.013,'wood')
 if(close){
  box(x,.717,front+.528,.816,.003,.006,0xffd7a2,.001,'lit')
  box(x,.736,front+.528,.924,.003,.004,trim,.001,'metal')
  for(let j of [-1,1]){
   box(x+j*.496,1.071,front+.475,.004,.674,.004,trim,.001,'metal')
   box(x+j*.418,1.218,z+.153,.014,.576,.013,trim,.006,'metal')
   box(x+j*.379,.555,front+.689,.01,.006,.483,first?0xd8ab78:0xc8b390,.003,'leather')
  }
  // Flush power sockets and a knurled volume wheel in the lower rail.
  box(x,.798,front+.481,.355,.057,.018,0x352f2a,.009,'metal')
  box(x,.798,front+.491,.349,.05,.004,0x161616,.002)
  for(let j of [-1,1]){
   box(x+j*.106,.798,front+.494,.045,.019,.005,trim,.002,'metal')
   box(x+j*.106,.798,front+.497,.037,.012,.004,0x0b0c0e,.002)
   box(x+j*.106,.799,front+.5,.027,.003,.002,0x978c7a)
   disc(x+j*.057,.798,front+.494,.006,.004,0xffe3b4,'lit',PI/2)
  }
  disc(x,.798,front+.501,.021,.018,trim,'metal',PI/2)
  disc(x,.798,front+.511,.017,.004,0x373635,'metal',PI/2)
  box(x,.81,front+.514,.002,.007,.002,0xffe5b7,0,'lit')
  tailoredPillow(x,z,c)
 }
 const cx=outside?x+s*.545:0
 const topZ=(front+.475+z+.135)*.5,depth=pitch-.34
 const width=outside?.287:.276
 if(outside||i===1){
  box(cx,.366,topZ,width-.015,.725,depth-.022,wood,.029,'wood')
  box(cx,.725,topZ,width-.007,.023,depth-.009,0x261915,.01)
  box(cx,.743,topZ,width,.016,depth,trim,.007,'metal')
  box(cx,.762,topZ,width,.027,depth,wood,.013,close?first?'firstTop':'bizTop':'wood')
  // Single spine with softly rounded end caps bridges the paired displays.
  if(!outside){
   box(0,H/2,front+.421,.094,H,.137,wood,.018,'wood')
   box(0,(H+.775)/2,front+.49,.051,H-.775,.012,trim,.005,'metal')
   box(0,(H+.775)/2,front+.497,.041,H-.78,.006,0x37231a,.002,'wood')
   box(0,.773,z+.205,.133,1.546,.273,wood,.035,'wood')
   box(0,1.163,z+.066,.008,.743,.007,trim,.003,'metal')
  }
  box(cx,.937,z+.034,outside?.197:.253,.515,.177,wood,.032,'wood')
  if(!first){
   box(cx,1.144,z-.057,outside?.134:.242,.153,.021,0x392b22,.01,'wood')
   box(cx,1.144,z-.069,outside?.122:.228,.141,.007,trim,.003,'metal')
  }
  if(close){
   for(let j of [-1,1])box(cx+j*(width/2-.023),.7755,topZ,.003,.0015,depth-.054,trim,.0007,'metal')
   if(first)lamp(cx,z-.235,trim)
  }
 }
 // The fittings stay entirely on their side of the shared top.
 const lateral=outside?cx:i*.064
 if(close){
  const len=depth-.17
  for(let layer of [0,1]){
   let cy=.265+layer*.304
   box(cx-s*(width/2-.007),cy,topZ,.009,.297,len,0x281a14,.004)
   box(cx-s*(width/2),cy,topZ,.01,.285,len-.016,wood,.005,'wood')
   box(cx-s*(width/2+.01),cy+.083,topZ,.016,.014,.224,trim,.006,'metal')
  }
  if(!first){
   box(lateral,1.147,z-.086,.093,.117,.03,0x251f1a,.014)
   disc(lateral,1.15,z-.111,.038,.028,trim,'metal',PI/2)
   disc(lateral,1.15,z-.127,.031,.007,0x382b1e,'metal',PI/2)
   disc(lateral,1.15,z-.132,.026,.005,0xffedc7,'lit',PI/2)
  }
  controls(lateral,z-.576,trim)
  coaster(lateral,z-.941,trim)
  if(first)espresso(lateral,z-1.349,-s,trim)
 }
}
function controls(x,z,trim){
 box(x,.777,z,.104,.005,.319,trim,.002,'metal')
 box(x,.78,z,.098,.004,.312,0x121418,.002,'metal')
 for(let k=0;k<4;k++){
  const p=z-.108+k*.072
  disc(x,.782,p,.026,.004,0x645d53)
  disc(x,.785,p,.0235,.004,0x28292b)
  const col=k===1?0x9adcff:0xffe3bf
  if(k===0){
   disc(x,.787,p,.006,.001,col,'lit')
   for(let j=0;j<6;j++)box(x+.012*Math.sin(j*PI/3),.7875,p+.012*Math.cos(j*PI/3),.0018,.001,.005,col,0,'lit',0,j*PI/3)
  }else{
   box(x,.788,p,.022,.001,.002,col,0,'lit')
   if(k===2)box(x,.788,p,.002,.001,.022,col,0,'lit')
   if(k===1)box(x-.012,.788,p-.005,.002,.001,.012,col,0,'lit',0,.22)
  }
 }
}
function turned(x,y,z,profile,col,style='metal'){
 const id='turned'+JSON.stringify(profile)
 if(!geoCache.has(id))geoCache.set(id,new T.LatheGeometry(profile.map(([u,v])=>new T.Vector2(u,v)),64))
 place(geoCache.get(id),surface(col,style),x,y,z)
}
function coaster(x,z,trim){
 turned(x,.775,z,[[.053,0],[.053,.003],[.052,.0045],[.051,.005],[.047,.005],[.046,.004],[.046,0]],trim)
 disc(x,.777,z,.046,.003,0x2a211d,'leather')
 turned(x,.778,z,[[.04,0],[.039,.001],[.038,0]],0x654b35,'leather')
}
function lamp(x,z,trim){
 turned(x,.775,z,[[.076,0],[.076,.005],[.074,.009],[.045,.018],[.041,.023],[.014,.025],[.011,.029],[.011,.31],[0,.31]],trim)
 turned(x,1.022,z,[[.105,0],[.074,.199]],0xffdfac,'lit')
 for(let k=0;k<56;k++){
  const u=k*PI/28
  box(x+.0896*Math.sin(u),1.121,z+.0896*Math.cos(u),.0018,.201,.0018,0xf0c896,0,'lit',-.155*Math.cos(u),0,.155*Math.sin(u))
 }
 for(let j of [0,1])turned(x,1.022+j*.199,z,[[.106-j*.031,-.003],[.106-j*.031,.003],[.102-j*.031,.003],[.102-j*.031,-.003]],trim)
}
function espresso(x,z,s,trim){
 turned(x,.775,z,[[0,0],[.032,0],[.056,.007],[.055,.01],[.03,.005],[0,.005]],0xece1ce,'matte')
 turned(x,.78,z,[[0,0],[.023,0],[.024,.006],[.033,.012],[.037,.024],[.039,.044],[.039,.063],[.038,.064],[.036,.064],[.035,.048]],0xf3e9dd,'matte')
 disc(x,.835,z,.036,.002,0x482619,'matte')
 turned(x,.836,z,[[.032,0],[.035,.0006],[.036,.001]],0xc68949,'matte')
 tube(x,.812,z,[[s*.038,.019,0],[s*.052,.018,0],[s*.056,.009,0],[s*.051,-.001,0],[s*.035,-.012,0]],.004,0xefe6d5,'matte')
}
let viewpoint=0,camTarget=new V(),interiorSeat=null
function buildInterior(s){
 for(let child of [...cabinRoot.children]){cabinRoot.remove(child);child.dispose?.()}
 batch=new Map()
 let c=s.c,pitch=[.883,1.91,2.56][c]
 let start=[11,3,1][c],end=[56,10,2][c]
 let forward=Math.min(s.row-start,c?5:12),behind=Math.min(end-s.row,c?3:5)
 let x=c?s.z*.971:s.z*1.002
 scope={end:(forward+1)*pitch+.075,rear:(behind+.57)*pitch+.22,x,c,pitch,side:Math.sign(x)}
 interiorSeat=s;airside.position.set(0,.64,s.x)
 cabinShell(c)
 const layout=seats.filter(t=>t.row===s.row)
 for(let j=-forward;j<=behind;j++){
  for(let a of layout){
   let x=c?a.z*.971:a.z*1.002
   let near=Math.abs(j)<3&&Math.abs(x-scope.x)<3.1
   chair(x,j*pitch,c,near,'ADH'.includes(a.letter))
   if(c)suite(x,j*pitch,c,near)
  }
 }
 if(!forward&&!c)for(let a of layout){
  const sx=a.z*1.002
  box(sx,1.098,-pitch-.004,.441,.397,.064,slate,.03)
  screen(sx,1.116,-pitch+.04,.325)
 }
 batches()
 renderer.shadowMap.needsUpdate=true;oldCut=null
 cabinSun.position.x=scope.side*7
 let sign=Math.sign(x)*(Math.abs(x)>1.6?1:-1)
 reading.position.set(Math.abs(x)>1.6?x+sign*.487:0,c===2?1.104:1.141,c===2?-.239:-.16);reading.intensity=c===2?.245:c?.11:0
 daylight.position.set(scope.side*2.819,1.32,-.651);daylight.intensity=c?.37:.34
 overhead.position.set(x-sideOffset(x),1.94,-.67)
 overhead.intensity=c?.46:.82
 function sideOffset(x){return Math.sign(x)*.19}

 cabinGlow.intensity=c===2?.79:.96
 bounce.intensity=c===2?1.31:1.16
 changeView(c?0:1,true)
}
function changeView(index,instant=false){
 const from=getPose();viewpoint=index
 let {x,c,pitch,side}=scope
 let mobile=innerWidth<800
 if(index===0){
  camTarget.set(x-side*(c?.18:.09),c?1.155:1.231,c?-(pitch-.78):-.628)
  theta=PI-side*(c?.14:.17)+(mobile?.005:.21);phi=mobile?-.075:c?-.17:-.45
  eye.fov=c?72:88
 }else if(index===1){
  camTarget.set(x,c?1.212:1.471,-.181)
  theta=c?(mobile?0:.224):0;phi=mobile?.025:c?-.141:-.214
  eye.fov=c?74:84
 }else{
  camTarget.set(side*2.684,1.291,-.588)
  theta=side*1.39;phi=-.12;eye.fov=67
 }
 eye.updateProjectionMatrix()
 const to={p:camTarget.clone(),yaw:theta,tilt:phi,fov:eye.fov}
 if(instant)usePose(to)
 else {usePose(from);tweenView(from,to)}
 document.querySelectorAll('.views button').forEach((b,i)=>b.classList.toggle('chosen',index===i))
}
function renderInterior(dt){
 if(!reduceMotion)flightTime+=Math.min(.25,dt)
 moveInCabin(dt)
 eye.rotation.order='YXZ';eye.rotation.set(phi,-theta,0,'YXZ')
 orientSky(eye,Math.tan(eye.fov*PI/360))
 cabinPass()
}

// Depth-based ambient occlusion. The sample radius is in cabin metres.
const cabinBuffer=new T.WebGLRenderTarget(2,2,{samples:innerWidth<650?0:2,depthTexture:new T.DepthTexture(2,2,T.UnsignedIntType)})
const grading=new T.Scene()
const postUniforms={dissolve:{value:1},albedo:{value:cabinBuffer.texture},depthMap:{value:cabinBuffer.depthTexture},pixel:{value:new T.Vector2()},projectionScale:{value:new T.Vector2()},clipRange:{value:new T.Vector2()}}
let post=new T.Mesh(quad,new T.ShaderMaterial({transparent:true,
 depthWrite:false,depthTest:false,uniforms:postUniforms,
 vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D albedo,depthMap;uniform float dissolve;
 varying vec2 q;
 uniform vec2 pixel,projectionScale,clipRange;
 vec3 positionAt(vec2 u){
  float z=texture2D(depthMap,u).r;
  float d=clipRange.x*clipRange.y/(clipRange.y+z*(clipRange.x-clipRange.y));
  return vec3((2.*u-1.)*projectionScale,-1.)*d;
 }
 void main(){
 vec3 rgb=texture2D(albedo,q).rgb;
 vec3 p=positionAt(q);
 if(p.z< -28.){gl_FragColor=vec4(rgb,dissolve);return;}
 vec3 a=p-positionAt(q-vec2(pixel.x,0.)),b=positionAt(q+vec2(pixel.x,0.))-p;
 vec3 c=p-positionAt(q-vec2(0.,pixel.y)),d=positionAt(q+vec2(0.,pixel.y))-p;
 vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 float rotation=1.57*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec2 ray=vec2(cos(rotation),sin(rotation));
 float occ=0.;
 for(int i=0;i<20;i++){
  float f=(float(i)+.7)/20.;
  vec2 uv=q+ray*(.002+.115*f*f)/max(.35,-p.z)/projectionScale;
  vec3 delta=positionAt(uv)-p;
  float r=length(delta);
  occ+=max(0.,dot(delta,n)/(r+.0003)-.065)*(1.-smoothstep(.02,.32,r));
  ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
 }
 float ao=exp(-.089*occ);
 rgb*=ao*(1.07-.25*dot(q-.5,q-.5));
 rgb=pow(max(rgb,vec3(.00001)),vec3(1.035,1.045,1.05));
 gl_FragColor=vec4(rgb,dissolve);
 #include <colorspace_fragment>
 }`
}))
post.frustumCulled=false;grading.add(post)
function cabinPass(alpha=1){
 postUniforms.dissolve.value=alpha
 const moving=flight||viewMove
 if(moving&&moving.scale==null)moving.scale=pressure>.028?Math.min(1,864/innerWidth,670/innerHeight):Math.min(1.25,1260/innerWidth)
 const scale=moving?moving.scale:Math.min(Math.max(1.23,renderer.getPixelRatio()),2020/innerWidth,1350/innerHeight)
 let w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale)
 cabinBuffer.setSize(w,h)
 postUniforms.pixel.value.set(1/w,1/h)
 postUniforms.projectionScale.value.set(1/eye.projectionMatrix.elements[0],1/eye.projectionMatrix.elements[5])
 postUniforms.clipRange.value.set(eye.near,eye.far)
 renderer.setRenderTarget(cabinBuffer)
 renderer.render(room,eye)
 renderer.setRenderTarget(null);renderer.autoClear=alpha>=1;renderer.render(grading,eye);renderer.autoClear=true
}
// Local coordinates keep pores, seams and wood fibres anchored while the camera moves.
const grainCode=`
float softNoise(vec2 p){
 vec2 cell=floor(p),w=fract(p);w=w*w*(3.-2.*w);
 return mix(mix(grain3(vec3(cell,4.9)),grain3(vec3(cell+vec2(1.,0.),4.9)),w.x),
            mix(grain3(vec3(cell+vec2(0.,1.),4.9)),grain3(vec3(cell+1.,4.9)),w.x),w.y);
}
float ridges(vec2 p){
 return .51*softNoise(p)+.29*softNoise(2.17*p)+.14*softNoise(4.31*p)+.06*softNoise(8.67*p);
}
`
const shaders={
 wood:`
 // Rift-sawn stock runs along the longest horizontal axis of each panel.
 vec2 board=vec2(localPoint.x+localPoint.z,localPoint.y);
 if(facing.y>max(facing.x,facing.z))board=vec2(localPoint.z,localPoint.x);
 board+=vec2(.117*cp.z,.017*cp.x);
 float sway=ridges(board*vec2(1.46,5.8));
 float v=board.y+.049*sway+.0035*sin(board.x*7.5+9.*sway);
 float growth=ridges(vec2(1.64*board.x,37.*v));
 float rings=v*168.+growth*3.7+sway;
 float fade=1.-smoothstep(.17,.58,fwidth(rings));
 float latewood=1.-smoothstep(.04,.26,abs(fract(rings)-.5));
 float flick=softNoise(vec2(board.x*31.,v*610.+growth*3.));
 float pore=smoothstep(.67,.87,softNoise(vec2(board.x*137.,v*862.)));
 float fibre=ridges(vec2(board.x*4.7,v*156.));
 float colour=.53+.61*growth+.38*fibre+.18*(sway-.5);
 colour+=fade*(.212*(flick-.48)-.16*latewood-.35*pore);
 diffuseColor.rgb*=vec3(colour,colour*(.86+.23*fibre),colour*(.77+.34*growth));
 relief=.000127*growth+.000068*fibre+fade*(flick-.54*latewood-pore)*.000031;
 glossShift=.09*(growth-.5)+fade*(.04*(flick-.5)+.075*pore);`,
 leather:`
 // Soft calfskin rolls, fine pebbles, compressed creases and irregular pores.
 float macro=ridges(matCoord*vec2(16.,10.));
 float nap=softNoise(matCoord*vec2(55.,61.));
 vec2 cells=matCoord*295.+macro*4.3+nap*1.61;
 float resolved=1.-smoothstep(.00063,.0033,footprint);
 float p=softNoise(cells)*.65+softNoise(cells*2.07)*.35;
 float vein=smoothstep(.345,.505,p)-smoothstep(.505,.59,p);
 float pore=smoothstep(.76,.947,softNoise(cells*2.4));
 float wrinkle=sin(matCoord.y*271.+matCoord.x*48.+macro*25.+nap*3.84);
 float fold=pow(abs(wrinkle),7.)*smoothstep(.575,.81,macro)*(1.-smoothstep(.0017,.005,footprint));
 float pattern=resolved*(.32-vein-.56*pore);
 relief=.000147*pattern+.00131*macro+.000168*nap-.00034*fold;
 glossShift=.155*(macro-.5)-.132*pattern+.061*fold;
 diffuseColor.rgb*=.855+.26*macro+.08*(nap-.45)+.156*pattern-.172*fold+.018*grit;`,
 cloth:`
 // Herringbone warp changes direction at each woven rib.
 vec2 uvThread=matCoord*535.;
 float grainDir=mod(floor(matCoord.x*61.),2.)*2.-1.;
 float fibre=sin(6.283*(uvThread.y+uvThread.x*.54*grainDir));
 float warp=cos(uvThread.x*6.283);
 float resolved=1.-smoothstep(.00055,.0023,footprint);
 float twill=fibre*.55+warp*.45;
 float tint=softNoise(matCoord*58.);
 float fleck=softNoise(matCoord*244.);
 diffuseColor.rgb*=.83+.18*tint+.12*(fleck-.5)+.145*resolved*twill+.094*grit;
 relief=.00025*tint+.00009*resolved*twill+.00015*fleck;
 glossShift=.07*(fleck-.5);`,
 metal:`
 float brushed=(softNoise(matCoord*vec2(12.,530.))-.5)*(1.-smoothstep(.00092,.003,footprint));
 diffuseColor.rgb*=.98+.087*brushed;
 glossShift=.11*brushed;
 relief=brushed*.000017;`
}
// Short-range contact shadows from the fitted hardware, including the saucer bases.
for(const first of [true,false]){
 shaders[first?'firstTop':'bizTop']=shaders.wood+`
 vec2 table=vec2(abs(localPoint.x),localPoint.z-${first?'.975':'.650'});
 float dx=table.x-(abs(cp.x)<.2?.064:0.);
 vec2 hit=abs(vec2(dx,table.y+.576))-vec2(.052,.159);
 float contact=.38*exp(-length(max(hit,vec2(0.)))*181.);
 contact+=.37*exp(-max(0.,length(vec2(dx,table.y+.941))-.053)*144.);
 contact+=.39*exp(-max(0.,table.y+${first?'2.08':'1.43'})*25.);
 contact+=.46*exp(-max(0.,-table.y-.048)*27.);
 ${first?`
 float baseR=length(vec2(table.x,table.y+.235));
 contact+=.48*exp(-max(0.,baseR-.076)*78.);
 contact+=.46*exp(-max(0.,length(vec2(dx,table.y+1.349))-.048)*84.);
 `:''}
 diffuseColor.rgb*=1.-clamp(contact,0.,.74);`
}
shaders.ottoman=shaders.leather+`
 float bleed=exp(-max(0.,localPoint.z+.225)*18.);
 diffuseColor.rgb*=vec3(1.)+vec3(.38,.135,-.045)*bleed;
 diffuseColor.rgb*=.74+.26*smoothstep(-.28,-.21,localPoint.z);`
shaders.perforated=shaders.leather+`
 vec2 grid=matCoord*vec2(147.,178.);
 grid.x+=.5*mod(floor(grid.y),2.);
 float dist=length(fract(grid)-.5);
 float mask=1.-smoothstep(.0017,.0048,footprint);
 float hole=(1.-smoothstep(.05,.23,dist))*mask;
 diffuseColor.rgb*=1.-.63*hole;
 relief-=hole*.00085;
 glossShift+=.15*hole;`
// Project the actual window spacing and the warm ceiling strips onto polished finishes.
const cabinReflection=`
 vec3 dir=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
 vec3 pt=cabinPoint;
 float distX=(2.985-sign(dir.x)*pt.x)/max(.01,abs(dir.x));
 vec2 uvw=pt.yz+dir.yz*distX;
 uvw.y=mod(uvw.y+.36,.72)-.36;
 float radius=length(vec2((uvw.x-1.28)*.67,uvw.y));
 float blur=.028+roughnessFactor*roughnessFactor*.7*distX;
 float win=(1.-smoothstep(.157-blur,.157+blur,radius))*.032/(.036+blur*blur);
 float distY=(2.357-pt.y)/max(.001,dir.y);
 float ceilingX=abs(pt.x+distY*dir.x);
 float stripDist=min(abs(ceilingX-1.122),abs(ceilingX-1.744));
 float spread=.036+roughnessFactor*roughnessFactor*distY;
 float strip=exp(-stripDist*stripDist/(spread*spread))*.042/spread;
 float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
 vec3 shine=vec3(.76,.89,1.)*win+vec3(1.,.78,.48)*strip;
 outgoingLight+=shine*(.082+.245*grazing+.248*metalnessFactor);
`
function finishSurface(shader,style){
 if(!shaders[style])return
 if(style==='wood'||style.endsWith('Top')||style==='metal')shader.fragmentShader=shader.fragmentShader.replace('float wall=abs(cabinPoint.x);',cabinReflection+'float wall=abs(cabinPoint.x);')
 shader.vertexShader='varying vec3 localPoint;varying vec3 localFacing;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 localPoint=position;localFacing=normal;
 #ifdef USE_INSTANCING
  localPoint*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 #endif
 `)
 shader.fragmentShader='varying vec3 localPoint;varying vec3 localFacing;\n'+shader.fragmentShader.replace('void main() {',grainCode+'\nvoid main() {')
 shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
  vec3 facing=abs(localFacing);
  vec2 matCoord=facing.y>max(facing.x,facing.z)?localPoint.xz:facing.x>facing.z?localPoint.zy:localPoint.xy;
  float footprint=max(length(dFdx(matCoord)),length(dFdy(matCoord)));
  float relief=0.,glossShift=0.;
  `+shaders[style]+`
  #include <roughnessmap_fragment>
  roughnessFactor=clamp(roughnessFactor+glossShift,.212,.96);
 `).replace('#include <normal_fragment_maps>',`
  #include <normal_fragment_maps>
  vec3 du=dFdx(-vViewPosition),dv=dFdy(-vViewPosition);
  vec3 r1=cross(dv,normal),r2=cross(normal,du);
  float det=dot(du,r1);
  vec3 bump=(dFdx(relief)*r1+dFdy(relief)*r2)*sign(det)/max(abs(det),.00000001);
  normal=normalize(normal-bump*min(.81,.144/(.00001+length(bump))));
 `)
}
function tailoredPillow(x,z,c){
 const id='herringbone-pillow',N=48,M=34
 const W=.244,H=.163
 function shape(u,v,side){
  const a=1-u*u,b=1-v*v
  const wrinkle=.0045*Math.cos(24*u+3*v)*Math.sin(11*u+5*v)*Math.exp(-b*4)+.004*Math.sin(29*v+u*5)*Math.exp(-a*4)
  const height=.003+.104*Math.pow(Math.max(0,a*b),.56)+wrinkle*Math.min(1,a*b*11)
  return [W*u*(1-.053*v*v),H*v*(1-.058*u*u),side*height+.008*Math.sin(3*u+v)]
 }
 if(!geoCache.has(id)){
  let pts=[],uv=[],ix=[]
  for(let sign of [1,-1]){
   for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
    let k=pts.length/3;pts.push(...shape(2*i/N-1,2*j/M-1,sign));uv.push(i/N,j/M)
    if(i<N&&j<M){
     let ids=[k,k+1,k+N+1,k+1,k+N+2,k+N+1]
     ix.push(...(sign===1?ids:ids.reverse()))
    }
   }
  }
  geoCache.set(id,geometry(pts,ix,uv))
  let perimeter=[]
  for(let i=0;i<96;i++){
   const side=Math.floor(i/24),t=(i%24)/12-1
   let [u,v]=[[t,-1],[1,t],[-t,1],[-1,-t]][side]
   perimeter.push(new V(...shape(u,v,0)))
  }
  geoCache.set(id+'welt',new T.TubeGeometry(new T.CatmullRomCurve3(perimeter,true),192,.0052,6,true))
 }
 for(let edge of [false,true]){
  const mat=edge?surface(c===2?0x94693d:0xb5a58c,'leather'):surface(c===2?0xd7bd98:0x59768a,'cloth')
  place(geoCache.get(id+(edge?'welt':'')),mat,x,.704,z-.197,1,1,1,.308,.035,-.059)
 }
}
function seatPanels(x,z,w,y,c,leather,edge){
 const face=c?leather:0x344965
 for(let j=0;j<3;j++){
  let cy=.643+j*.176+y
  box(x,cy,z-.102+(cy-.89)*.137,w*.63,.174,.053,face,.025,c?'perforated':'cloth',.137)
  if(j!==2){
   let a=cy+.087
   tube(x,a,z-.127+(a-.89)*.137,[[-w*.296,0,.01],[-w*.21,-.004,.001],[0,-.007,0],[w*.21,-.004,.001],[w*.296,0,.01]],.0018,edge)
  }
 }
 for(let side of [-1,1]){
  const px=side*w*.292
  for(let j=0;j<30;j++){
   let cy=.592+j*.015+y
   box(x+px,cy,z-.129+(cy-.89)*.137,.0017,.008,.0026,edge,0,'cloth',.137)
  }
 }
}

