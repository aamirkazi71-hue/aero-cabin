const seats=[],pieces=[],classes=['Economy','Business','First'],fares=[370,2380,4950],colors=[0x314c69,0xad9983,0xc88d53]
let floor=paper(8192,1024)
floor.scale(8192/50,1024/6);floor.translate(21,3)
rect(floor,-21,-3,50,6,'#20222a')
for(let [x,w,c] of [[-21,28,'#2d3744'],[7,16,'#393536'],[23,6,'#503629']]){
 rect(floor,x,-3,w,6,c)
 for(let z of [-1,1]){
 let p=x<7?1.155:1.43
 rect(floor,x,p*z-.191,w,.382,'#ffffff0b')
 for(let i of [-.185,.185])rect(floor,x,p*z+i,w,.012,'#dfc496bb')
 }
}
for(let i=0;i<1900;i++)rect(floor,-21+i*.02632,-3,.007,6,'#06060938')
for(let i=0;i<240;i++)rect(floor,-21,-3+i*.025,50,.008,'#ffffff0a')
function unit(x,y,z,w,h,d,col){pieces.push([x,y,z,w,h,d,col])}
for(let row=1;row<=56;row++){
 let c=row<=2?2:row<=10?1:0,x=c===2?27-(row-1)*2.5:c===1?21.4-(row-3)*1.85:6.2-(row-11)*.56-(row>33?.9:0)
 for(let s of [-1,1]){
 let z=(c?1.43:1.15)*s
 floor.font='bold 0.22px Arial';floor.textAlign='center';floor.fillStyle='#f2eadf';floor.textBaseline='middle'
 floor.fillText(row,x,z)
 }
 let letters=c?'ADGK':'ABCDEFGHJK'
 Array.from(letters).forEach((letter,i)=>{
 let z=c?[-2.29,-.58,.58,2.29][i]:(i-4.5)*.47+(i<3?-.43:i>6?.43:0)
 let w=c?1.04:.428,l=c===2?2.17:c?1.51:.486
 let seat={id:row+letter,x,z,c,w,l,letter,row,kind:'AK'.includes(letter)?'Window':c||'CDGH'.includes(letter)?'Aisle':'Middle'};seats.push(seat)
 floor.save();floor.translate(x-.04,z-.035);floor.scale(l,w)
 let shade=floor.createRadialGradient(0,0,.33,0,0,.81);shade.addColorStop(0,'#01030aee');shade.addColorStop(1,'#00000000')
 rect(floor,-.82,-.82,1.64,1.64,shade);floor.restore()
 function add(a,b,d,u,v,f,color){unit(x+a*l,b,z+d*w,u*l,v,f*w,color)}
 let leather=[0x2c425d,0xc5b6a4,0xd5a170][c],edge=[0x4b6480,0xe0d5c4,0xf7d4a7][c],wood=c===2?0x7b4727:0x4b4240
 add(-.038,.143,0,.82,.205,.91,0x10141e)
 add(.016,.244,0,.584,.112,.676,leather)
 add(.01,.278,0,.493,.063,.51,leather)
 add(-.297,.411,0,.244,.59,.85,c?wood:0x172436)
 add(-.278,.526,0,.217,.43,.778,leather)
 add(-.286,.737,0,.158,.071,.58,c?0xf4e6cb:0x728ba1)
 for(let s of [-1,1]){
 add(-.223,.581,s*.318,.148,.294,.127,edge)
 add(-.062,.322,s*.412,c?.818:.676,.226,.12,c?wood:0x222c39)
 add(-.04,.446,s*.412,c?.687:.579,.049,.081,c?edge:0x8e9dab)
 add(.02,.308,s*.248,.447,.012,.01,edge)
 add(.031,.324,s*.17,.042,.025,.303,c?0x665447:0x111c2e)
 }
 add(.032,.35,.016,.077,.034,.114,0xbec4c6)
 if(c){
 add(.434,.42,0,.078,.672,.976,wood)
 add(.395,.475,0,.03,.423,.595,0x151922)
 add(-.438,.4,0,.078,.64,.98,wood)
 for(let s of [-1,1])add(-.193,.421,s*.473,.515,.625,.05,c===2?0xc38a4a:0xe1dbd4)
 add(.3,.374,.34,.226,.368,.27,wood)
 add(.31,.562,.353,.167,.02,.179,0xa99578)
 add(.314,.58,.353,.14,.021,.151,0x19202b)
 if(c===2){
 add(.21,.38,-.414,.442,.543,.121,wood)
 add(.231,.606,-.389,.169,.135,.156,0xe6bb89)
 }
 }
 })
}
let carpet=new T.MeshStandardMaterial({map:tex(floor),roughness:.96})
let base=mesh(deck,new T.PlaneGeometry(50,6),carpet,4,.108,0);base.rotation.x=-PI/2
for(let s of [-1,1]){
 unit(4,.064,3*s,50,.52,.24,0xa8b2be)
 unit(4,.31,3.043*s,50,.086,.106,0xf7fafc)
 unit(4,.234,2.87*s,50,.05,.04,0xffdda2)
 for(let i=0;i<74;i++){
 let x=-20.4+i*.667
 unit(x,.35,2.95*s,.31,.034,.079,0x495972)
 unit(x,.374,2.95*s,.25,.016,.05,0xbde5ff)
 }
}
for(let x of [-20.59,-6.858,7.066,22.995,28.53]){
 for(let z of [-2.21,0,2.21]){
 let w=x===-6.858?.44:.75,d=z===0?1.69:1.21
 unit(x,.33,z,w,.58,d,0x616870)
 unit(x,.612,z,w*.97,.16,d*.969,0xabb3bc)
 unit(x,.696,z,w*.845,.057,d*.918,0x39404b)
 for(let n of [-.23,.23])unit(x,.734,z+n*d,w*.72,.049,d*.4,0x77818d)
 }
}
let cushion=new T.BoxGeometry(1,1,1,3,3,3)
let attr=cushion.attributes.position
for(let i=0;i<attr.count;i++){
 let point=new V().fromBufferAttribute(attr,i),base=point.clone().clampScalar(-.334,.334)
 point.sub(base).normalize()
 cushion.attributes.normal.setXYZ(i,point.x,point.y,point.z)
 point.multiplyScalar(.166).add(base)
 attr.setXYZ(i,point.x,point.y,point.z)
}
// The underside and inward-facing sides can never be seen through the open roof.
const topIndices=[]
for(let i=0;i<cushion.index.count;i+=3){
 const a=cushion.index.getX(i),b=cushion.index.getX(i+1),d=cushion.index.getX(i+2)
 if(Math.max(attr.getY(a),attr.getY(b),attr.getY(d))>.3)topIndices.push(a,b,d)
}
cushion.clearGroups();cushion.setIndex(topIndices)
const weave=paper(128,128)
rect(weave,0,0,128,128,'#fbfbfb')
for(let i=0;i<128;i+=2){rect(weave,i,0,1,128,'#3236430f');rect(weave,0,i,128,1,'#32364315')}
const cloth=new T.MeshStandardMaterial({map:tex(weave),roughness:.72})
// Chunking keeps offscreen seat geometry out of the close approach.
const sections=new Map()
for(let piece of pieces){
 const index=Math.floor(piece[0]/3)
 if(!sections.has(index))sections.set(index,[])
 sections.get(index).push(piece)
}
for(const group of sections.values()){
 const instances=new T.InstancedMesh(cushion,cloth,group.length)
 group.forEach(([x,y,z,a,b,c,color],i)=>{instances.setMatrixAt(i,new T.Matrix4().makeScale(a,b,c).setPosition(x,y,z));instances.setColorAt(i,new T.Color(color))})
 instances.receiveShadow=instances.castShadow=true
 deck.add(instances)
}
function marker(color){
 let c=paper(256,256)
 c.shadowColor=color;c.shadowBlur=17;c.lineWidth=12;c.strokeStyle=color;c.beginPath();c.roundRect(19,19,218,218,45);c.stroke()
 rect(c,19,19,218,218,color+'24',42)
 let m=mesh(deck,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false}))
 m.castShadow=false;m.rotation.x=-PI/2;m.visible=false;return m
}
let ring=marker('#ffffff'),chosen=marker('#66f5ff')
function showMark(m,s){
 m.visible=!!s;if(!s)return
 m.position.set(s.x,.883,s.z);m.scale.set(s.l*1.25,s.w*1.24,1)
}
