const $=id=>document.getElementById(id),dock=$('dock'),panel=$('panel'),tip=$('tip'),hint=$('hint'),modal=$('modal')
const icon=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
$('jet').innerHTML='<svg style="display:block" viewBox="0 0 24 24" fill="currentColor"><path d="M2 5l3 5h5L6 1h3l6 9h6q5 2 0 4h-6l-6 9H6l4-9H5l-3 5H0l2-7-2-7Z"/></svg>'
$('info').innerHTML=icon('M12 11v6M12 7v.4M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0')
$('reset').innerHTML=icon('M3 11a9 9 0 1 1 2 7M3 5v6h6')
const arrow=icon('M3 12h17m-7-7 7 7-7 7')
function dialog(html){modal.innerHTML=html+'<button class="secondary" onclick="modal.close()">Close</button>';modal.showModal()}
$('info').onclick=()=>dialog('<small>Aero · AE 101</small><h2>London to New York</h2>Heathrow (LHR) → John F. Kennedy (JFK)<hr>Boeing 777-300ER · One way · 1 adult<p>Drag the aircraft to rotate. Choose a cabin, zoom in and select a seat to look around. Switch between Your seat, Seated view and Window. Drag to look around and scroll or pinch to zoom.</p><p>Demo flight with sample fares. No tickets or payments are processed.</p>')
let mode='',selected,hover,active=-1,drag,theta=0,phi=0
const start={yaw:.42,pitch:.245,x:-1.54,span:86},now={...start},target={...now}
let ratio
function resize(){ratio=innerWidth/innerHeight;renderer.setPixelRatio(Math.min(1.7,devicePixelRatio,Math.max(1,1880/innerWidth)));renderer.setSize(innerWidth,innerHeight);eye.aspect=ratio;eye.updateProjectionMatrix()}
onresize=resize;resize()
function setHint(t){hint.hidden=!t;hint.innerHTML=t}
function home(){
 if(flight)return
 if(mode==='inside'){leaveSeat(home);return}
 const fromDeck=mode==='map'

 hover=null;tip.hidden=true;dock.hidden=false;mode='home';document.body.className='';panel.hidden=true;setHint('');active=-1
 if(fromDeck)launchOrbit(true);else if(glide||Math.abs(now.pitch-start.pitch)>.001||now.yaw!==start.yaw||now.span!==start.span)travel(start,.84);dock.className='glass row'
 dock.innerHTML='<div><small>Aircraft</small><strong>Boeing 777-300ER</strong></div><button class="primary" onclick="map()">Choose seat '+icon('M5 4v9a4 4 0 0 0 4 4h10M5 4a2 2 0 1 1 4 0v8h9a2 2 0 0 1 1 4M8 18v3m9-3v3')+'</button>'
 toolsView()
}
function toolsView(){
 $('tools').innerHTML=(mode==='map'?'<button class="round" aria-label="Zoom out" onclick="zoom(1.4)">'+icon('M5 12h14')+'</button><button class="round" aria-label="Zoom in" onclick="zoom(.71)">'+icon('M5 12h14M12 5v14')+'</button>':'')+'<button class="round" aria-label="Toggle fullscreen" onclick="fullscreen()">'+icon('M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6')+'</button>'
}
async function fullscreen(){try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{dialog('Fullscreen is unavailable in this browser.')}}
function map(c=-1,keep=false){
 const fromHome=mode==='home'
 mode='map';document.body.className='map';panel.hidden=true;active=c;hover=null;tip.hidden=true;dock.hidden=false
 if(!keep){$('seatID').value='';$('seatID').setCustomValidity('')}
 if(fromHome)launchOrbit(false)
 else if(!keep)travel({yaw:0,pitch:Math.PI/2,x:[-13.8,15,25.5,0][c<0?3:c],span:c===-1?79:innerWidth<700?[7.3,10,8][c]:[17,18,14][c]},1.08)
 dock.className='glass selection'
 dock.innerHTML='<div class="row"><strong>Choose your seat</strong><button onclick="home()">Exterior view</button></div><div class="tabs">'+classes.map((n,i)=>'<button aria-pressed="'+(c===i)+'" class="'+(c===i?'active':'')+'" onclick="map('+i+')"><span><i style="background:#'+colors[i].toString(16)+'" class="dot"></i>'+n+'</span><b>'+money(i)+'</b></button>').join('')+'</div>'
 setHint('');toolsView()
}
function locate(e){
 e.preventDefault()
 let id=$('seatID').value.trim().toUpperCase(),s=seats.find(a=>a.id===id)
 if(!s){$('seatID').setCustomValidity('Try 48F, 9K or 1K. Rows 1–10 have seats A, D, G and K. Rows 11–56 have seats A–K except I.');$('seatID').reportValidity();return}
 focusSeat(s)
}
function focusSeat(s,arrived=false){
 if(glide&&now.pitch<1.55){glide.done=()=>focusSeat(s);return}
 map(s.c,true);selected=s
 if(!arrived)travel({x:s.x,span:innerWidth<620?6.7:s.c?15:12},1,'pan')

 $('seatID').value=s.id
 setHint('<button onclick="enterSeat(selected)">View '+s.id+'  ·  '+s.kind+'  ·  '+money(s.c)+' '+arrow+'</button>')
}
function showCabin(s){
 selected=s;mode='inside';toolsView();document.body.className='inside';dock.hidden=true;tip.hidden=true;panel.hidden=false

 setHint('<div class="views"><button onclick="changeView(0)">Your seat</button><button onclick="changeView(1)">Seated view</button><button onclick="changeView(2)">Window</button></div>');document.querySelectorAll('.views button')[viewpoint].classList.add('chosen');$('seatID').value=s.id
 panel.innerHTML='<small>Your seat</small><div class="row"><h1>'+s.id+'</h1><div>'+classes[s.c]+'<br>'+s.kind+'</div></div><hr><strong>'+money(s.c)+'</strong> one way'+(s.c<2?'<button class="secondary" onclick="upgrade()">Upgrade to '+classes[s.c+1]+' · +'+money(s.c+1,fares[s.c])+'</button>':'')+'<button class="primary" onclick="review()">Continue '+arrow+'</button><button style="padding:7px" onclick="back()">Change seat</button>'
}
function money(i,d=0){return '£'+(fares[i]-d).toLocaleString('en-GB')}
function upgrade(){switchCabin(seats.find(s=>s.id===(selected.c?'1K':'9K')))}
function review(){
 dialog('<small>Review · Demo flight</small><h2>LHR → JFK</h2>AE 101 · 1 adult · One way<hr>'+classes[selected.c]+' · Seat '+selected.id+'<h2 style="margin-top:14px">'+money(selected.c)+'</h2><p>This is a simulation. No charge or real reservation will be made.</p><button class="primary" onclick="confirmSeat()">Confirm demo booking</button>')
}
function confirmSeat(){modal.close();dialog('<small>Demo booking complete</small><h2>Seat '+selected.id+' selected</h2>London → New York · '+classes[selected.c]+'<p>No ticket has been issued.</p><button class="primary" onclick="modal.close();dock.hidden=false;home()">Start over</button>')}
function back(){leaveSeat()}
$('reset').onclick=()=>mode==='home'?home():mode==='map'?map():changeView(selected.c?0:1)
onkeydown=e=>{if(flight){if(e.key==='Escape'){flight.reverse=!flight.reverse;flight.elapsed=flight.duration-flight.elapsed;flight.then=null}return}if(e.target.tagName==='INPUT'){if(e.key==='Escape')e.target.blur();return}if(!modal.open&&e.key==='Escape')mode==='inside'?back():home()}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function zoom(f,offset=0){if(flight||glide?.style==='orbit')return;if(glide){glide=null;Object.assign(target,now)}viewMove=null;if(mode==='inside'){eye.fov=clamp(eye.fov*f,48,96);eye.updateProjectionMatrix();return}let old=target.span;target.span=clamp(old*f,mode==='map'?5:48,102);if(mode==='map')target.x=clamp(target.x+offset*(old-target.span),-21,29)}
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-200,200)*.002),e.clientX/innerWidth-.5)}
const ray=new T.Raycaster()
function pick(e){
 if(mode!=='map'||!deck.visible||now.pitch<1.51)return
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
 let {x,z}=ray.ray.intersectPlane(new T.Plane(new V(0,1,0),-.4),new V())||ray.ray.origin
 return seats.find(s=>Math.abs(x-s.x)<s.l*.57&&Math.abs(z-s.z)<s.w*.54)
}
canvas.onpointerdown=e=>{if(flight)return;canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,d:0}}
canvas.onpointermove=e=>{
 let x=e.clientX,y=e.clientY
 hover=undefined;tip.hidden=true
 if(drag){
 if(glide?.style==="orbit")return
 if(glide&&drag.d>4){glide=null;Object.assign(target,now)}
 let dx=x-drag.x,dy=y-drag.y;drag.x=x;drag.y=y;drag.d+=Math.abs(dx)+Math.abs(dy)
 if(mode==='home'){target.yaw=clamp(target.yaw-dx*.006,-3.14,3.14);target.pitch=clamp(target.pitch+dy*.006,-.8,1.5)}
 if(mode==='map'){
 target.x=clamp(target.x-dx*(camera.right-camera.left)/innerWidth,-22,29)
 if(drag.d>8)setHint('')
 }
 if(mode==='inside'){viewMove=null;theta-=dx*.004;phi=clamp(phi+dy*.004,-1.38,1.38)}
 }else if((hover=pick(e))){
 tip.hidden=false;tip.style.left=Math.min(x+16,innerWidth-185)+'px';tip.style.top=Math.max(8,y-74)+'px'
 tip.innerHTML='<b>'+hover.id+' · '+hover.kind+'</b><br>'+classes[hover.c]+' · '+money(hover.c)
 }
 canvas.style.cursor=hover?'pointer':drag?'grabbing':'grab'
}
canvas.onpointercancel=()=>drag=null
canvas.onpointerup=e=>{
 if(drag&&drag.d<7){
 if(mode==='home')map()
 else if(mode==='map'){let s=pick(e);if(s)enterSeat(s)}
 }
 drag=null
}
canvas.onpointerleave=()=>{hover=null;tip.hidden=true}
const touchPoints=new Map()
let pinch
canvas.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch')return
 touchPoints.set(e.pointerId,[e.clientX,e.clientY])
 if(touchPoints.size>1){pinch=null;drag=null}
})
canvas.addEventListener('pointermove',e=>{
 if(!touchPoints.has(e.pointerId))return
 touchPoints.set(e.pointerId,[e.clientX,e.clientY])
 if(touchPoints.size!==2)return
 const [a,b]=Array.from(touchPoints.values()),d=Math.hypot(a[0]-b[0],a[1]-b[1])
 if(pinch&&d>1)zoom(pinch/d,(a[0]+b[0])/(2*innerWidth)-.5)
 pinch=d
})
for(let event of ['pointerup','pointercancel'])canvas.addEventListener(event,e=>touchPoints.delete(e.pointerId))
let prev=0
home()
requestAnimationFrame(draw)
