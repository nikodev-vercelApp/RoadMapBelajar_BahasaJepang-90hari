/* fx3d — fullscreen 3D celebration particles. 2D canvas stays as fallback. */
(function(){
"use strict";
if(!window.loadThree)return;
const RM=matchMedia("(prefers-reduced-motion:reduce)").matches;
const Q=window.JPQ||{cap:2,fps:60,particles:1,on:null};
const JP0=window.JP||{mood:"neutral",streak:0};
let moodK=JP0.mood==="asleep"?.6:1;
let T3=null,renderer=null,scene=null,cam=null,canvas=null,dead=false;
let W=innerWidth,H=innerHeight,raf=0,lastT=0,acc=0,inView=true;
let nx=0,ny=0,px=0,py=0,lastBurst=-1e9,dummy=null;
const PCAP=220,CCAP=900,SCAP=340;
const petals=[],confs=[],stars=[],emitters=[];
let petalMesh=null,confMesh=null,starMesh=null,petalCols=[],confCols=[],starCols=[];
let gift=null,giftLid=null,giftT=-1,giftOpen=false,giftLVX=0,giftLVY=0,giftLVR=0;
const rnd=(a,b)=>a+Math.random()*(b-a);
const sx=x=>x-W/2,sy=y=>H/2-y;
const pf=()=>Q.particles||1;

function makeMesh(geom,cap){
const m=new T3.InstancedMesh(geom,new T3.MeshToonMaterial({color:0xffffff}),cap);
m.count=0;m.visible=false;m.frustumCulled=false;
m.instanceMatrix.setUsage(T3.DynamicDrawUsage);
scene.add(m);return m;
}
function newPetal(x,y,o){return Object.assign({x,y,z:rnd(-20,40),vx:0,vy:0,rx:rnd(0,6.3),ry:rnd(0,6.3),rz:rnd(0,6.3),wx:rnd(-2,2),wy:rnd(-2,2),wz:rnd(-1,1),s:6,age:0,ttl:2,ph:rnd(0,6.3),sw:1,ci:0,amb:false,swirl:0},o)}
function petalBurst(x,y,n,swirl){
for(let i=0;i<n;i++){if(petals.length>=PCAP)break;
const a=rnd(0,6.3),v=rnd(60,170);
petals.push(newPetal(sx(x),sy(y),{vx:Math.cos(a)*v,vy:Math.sin(a)*v+60,ttl:rnd(1.4,2.2)*(RM?.6:1),s:rnd(4,8),ci:Math.random()<.6?0:1,swirl:swirl?1:0,wx:rnd(-4,4),wy:rnd(-4,4)}))}
}
function confPiece(x,y,vx,vy,ttl){
if(confs.length>=CCAP)return;
confs.push({x:sx(x),y:sy(y),z:rnd(-30,50),vx,vy,rx:rnd(0,6.3),ry:rnd(0,6.3),rz:rnd(0,6.3),wx:rnd(-7,7),wy:rnd(-7,7),wz:rnd(-5,5),s:rnd(4.5,8.5),age:0,ttl,ci:(Math.random()*4)|0});
}
function confBurst(x,y,n,pow){
for(let i=0;i<n;i++){const a=rnd(0,6.3),v=rnd(.4,1)*pow;confPiece(x,y,Math.cos(a)*v,Math.sin(a)*v+pow*.35,rnd(1.8,2.8))}
}
function starBurst(x,y,n){
for(let i=0;i<n;i++){if(stars.length>=SCAP)break;
const a=rnd(0,6.3),v=rnd(70,260);
stars.push({x:sx(x),y:sy(y),z:rnd(-10,60),vx:Math.cos(a)*v,vy:Math.sin(a)*v+90,rx:rnd(0,6.3),ry:rnd(0,6.3),rz:rnd(0,6.3),wy:rnd(-9,9),wz:rnd(-6,6),s:rnd(3.5,7.5),age:0,ttl:rnd(1.1,1.9)*(RM?.6:1),ci:0})}
}
function shower(dur,total){
emitters.push({t:0,dur,rate:total/dur,acc:6,fn(){confPiece(rnd(0,W),-14,rnd(-45,45),rnd(-150,-60),rnd(2,3.2))}});ensure();
}
function cannons(){
const n=Math.round(50*pf());
for(let s=0;s<2;s++){const cx=s?W-8:8,dir=s?-1:1;
for(let i=0;i<n;i++){const th=rnd(1.02,1.42),v=rnd(520,860);confPiece(cx,H-6,dir*Math.cos(th)*v,Math.sin(th)*v,rnd(2.2,3))}}
emitters.push({t:0,dur:2.5,rate:60*pf()/2.5,acc:0,fn(){const s=Math.random()<.5,cx=s?W-8:8,dir=s?-1:1,th=rnd(1,1.4),v=rnd(480,820);confPiece(cx,H-6,dir*Math.cos(th)*v,Math.sin(th)*v,rnd(2,2.8))}});
starBurst(W/2,H*.38,Math.round(40*pf()));ensure();
}
function tiny(x,y){petalBurst(x,y,4);starBurst(x,y,2);ensure()}
function ambientTarget(){return RM?0:Math.round((innerWidth<600?13:25)*pf())}
function seedAmbient(){
for(let i=petals.length-1;i>=0;i--)if(petals[i].amb)petals.splice(i,1);
const n=ambientTarget();
for(let i=0;i<n;i++)petals.push(newPetal(rnd(-W/2,W/2),rnd(-H/2,H/2),{amb:true,z:rnd(-50,60),s:rnd(4.5,9),vy:rnd(14,30),ph:rnd(0,6.3),sw:rnd(.5,1.2),ci:Math.random()<.65?0:1,ttl:1/0}));
ensure();
}
function buildGift(){
gift=new T3.Group();
const sky=new T3.MeshToonMaterial({color:0x38bdf8}),deep=new T3.MeshToonMaterial({color:0x0369a1}),gold=new T3.MeshToonMaterial({color:0xffc800});
const base=new T3.Mesh(new T3.BoxGeometry(64,46,64),sky);base.position.y=-8;gift.add(base);
const r1=new T3.Mesh(new T3.BoxGeometry(12,48,66),gold);r1.position.y=-8;gift.add(r1);
const r2=new T3.Mesh(new T3.BoxGeometry(66,48,12),gold);r2.position.y=-8;gift.add(r2);
giftLid=new T3.Group();
giftLid.add(new T3.Mesh(new T3.BoxGeometry(74,14,74),deep));
giftLid.add(new T3.Mesh(new T3.BoxGeometry(14,16,76),gold));
giftLid.add(new T3.Mesh(new T3.BoxGeometry(76,16,14),gold));
const bowG=new T3.TorusGeometry(8,3,8,18);
const b1=new T3.Mesh(bowG,gold);b1.position.set(-7,12,0);b1.rotation.z=.55;giftLid.add(b1);
const b2=new T3.Mesh(bowG,gold);b2.position.set(7,12,0);b2.rotation.z=-.55;giftLid.add(b2);
const knot=new T3.Mesh(new T3.SphereGeometry(4,8,6),gold);knot.position.y=9;giftLid.add(knot);
giftLid.position.y=22;gift.add(giftLid);
gift.visible=false;scene.add(gift);
}
function giftStart(){
giftT=0;giftOpen=false;gift.visible=true;
gift.position.set(0,-10,80);gift.rotation.set(0,0,0);gift.scale.setScalar(.001);
giftLid.position.set(0,22,0);giftLid.rotation.set(0,0,0);giftLid.scale.setScalar(1);ensure();
}
function giftStep(d){
giftT+=d;const t=giftT,pop=RM?.18:.35,openAt=RM?.5:1.1,end=RM?1.4:2.6;
if(t<pop){const k=t/pop,c1=1.70158,c3=c1+1;gift.scale.setScalar(Math.max(.001,1+c3*Math.pow(k-1,3)+c1*Math.pow(k-1,2)))}
else if(!giftOpen){
gift.scale.setScalar(1);
gift.rotation.z=RM?0:Math.sin(t*16)*.12;
gift.rotation.y=Math.sin(t*2.2)*.25;
if(t>=openAt){giftOpen=true;giftLVX=rnd(-70,70);giftLVY=rnd(300,380);giftLVR=rnd(-6,6);
confBurst(W/2,H/2-40,Math.round(90*pf()),380);starBurst(W/2,H/2-60,Math.round(16*pf()))}
}
if(giftOpen){
giftLVY-=900*d;
giftLid.position.x+=giftLVX*d;giftLid.position.y+=giftLVY*d;
giftLid.rotation.z+=giftLVR*d;giftLid.rotation.x+=giftLVR*.6*d;
const lt=t-openAt;giftLid.scale.setScalar(Math.max(.001,1-Math.max(0,lt-.7)/.5));
gift.rotation.z*=.9;
const sink=Math.max(0,t-(end-.5))/.5;
gift.scale.setScalar(Math.max(.001,1-sink));gift.position.y=-10-sink*60;
}
if(t>=end){giftT=-1;gift.visible=false}
}
function env(p){const g=Math.min(1,p.age/.12),tail=p.ttl-p.age;return g*(tail<.35?Math.max(0,tail/.35):1)}
function flush(mesh,arr,shape){
const n=arr.length;mesh.count=n;mesh.visible=n>0;if(!n)return;
for(let i=0;i<n;i++){const p=arr[i];
let X=p.x,Y=p.y;
if(p.amb){const k=(p.z+60)/120;X-=px*k*40;Y+=py*k*24}
const s=p.s*(p.amb?1:env(p));
dummy.position.set(X,Y,p.z);dummy.rotation.set(p.rx,p.ry,p.rz);
if(shape===0)dummy.scale.set(s,s*.62,s*.34);
else if(shape===1)dummy.scale.set(s,s*.62,1);
else dummy.scale.setScalar(s);
dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
mesh.setColorAt(i,shape===0?petalCols[p.ci]:shape===1?confCols[p.ci]:starCols[p.ci]);
}
mesh.instanceMatrix.needsUpdate=true;
if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
}
function update(d,time){
px+=(nx-px)*.06;py+=(ny-py)*.06;
for(let i=emitters.length-1;i>=0;i--){const e=emitters[i];e.t+=d;e.acc+=e.rate*d;while(e.acc>=1){e.acc--;e.fn()}if(e.t>=e.dur)emitters.splice(i,1)}
if(giftT>=0)giftStep(d);
for(let i=petals.length-1;i>=0;i--){const p=petals[i];
if(p.amb){
p.y-=p.vy*moodK*d;p.x+=(Math.sin(time*p.sw+p.ph)*14+8)*d;
if(p.y<-H/2-24){p.y=H/2+24;p.x=rnd(-W/2,W/2)}
if(p.x>W/2+24)p.x=-W/2-24;if(p.x<-W/2-24)p.x=W/2+24;
p.rz+=p.wz*d*.6;p.ry+=p.wy*d*.4;continue;
}
p.age+=d;if(p.age>=p.ttl){petals[i]=petals[petals.length-1];petals.pop();continue}
p.vy-=70*d;p.vx*=.985;p.vy*=.985;
p.x+=p.vx*d+(p.swirl?Math.cos(p.age*7+p.ph)*70*d:Math.sin(p.age*3+p.ph)*16*d);
p.y+=p.vy*d+(p.swirl?Math.sin(p.age*7+p.ph)*70*d:0);
p.rx+=p.wx*d;p.ry+=p.wy*d;p.rz+=p.wz*d;
}
for(let i=confs.length-1;i>=0;i--){const p=confs[i];
p.age+=d;
if(p.age>=p.ttl||p.y<-H/2-40){confs[i]=confs[confs.length-1];confs.pop();continue}
p.vy-=430*d;p.vx*=.992;p.vy*=.992;
p.x+=p.vx*d;p.y+=p.vy*d;
p.rx+=p.wx*d;p.ry+=p.wy*d;p.rz+=p.wz*d;
}
for(let i=stars.length-1;i>=0;i--){const p=stars[i];
p.age+=d;if(p.age>=p.ttl){stars[i]=stars[stars.length-1];stars.pop();continue}
p.vy-=160*d;p.vx*=.99;p.vy*=.99;
p.x+=p.vx*d;p.y+=p.vy*d;
p.ry+=p.wy*d;p.rz+=p.wz*d;
}
flush(petalMesh,petals,0);flush(confMesh,confs,1);flush(starMesh,stars,2);
}
function hasWork(){return petals.length+confs.length+stars.length>0||emitters.length>0||giftT>=0}
function canRun(){return !dead&&renderer&&!document.hidden&&inView}
function ensure(){if(!raf&&canRun()&&hasWork()){lastT=performance.now();acc=1;raf=requestAnimationFrame(tick)}}
function stop(){if(raf){cancelAnimationFrame(raf);raf=0}}
function tick(t){
raf=0;if(!canRun())return;
const dt=Math.min(.06,(t-lastT)/1000)||.016;lastT=t;acc+=dt;
const step=1/Math.max(20,Q.fps||60);
if(acc<step){raf=requestAnimationFrame(tick);return}
const d=Math.min(acc,.06);acc=0;
update(d,t/1000);renderer.render(scene,cam);
if(hasWork())raf=requestAnimationFrame(tick);
}
/* Legacy app.js burst: scale to tier sizes (16 -> ~6, 70 -> ~28). */
function burst(x,y,n,kind){
if(dead||!renderer)return;
lastBurst=performance.now();
const c=Math.max(3,Math.min(90,Math.round((n||10)*.4*pf())));
if(kind==="confetti")confBurst(x,y,c,300);
else if(kind==="star")starBurst(x,y,c);
else if(kind==="petal")petalBurst(x,y,c);
else{petalBurst(x,y,Math.ceil(c*.6));starBurst(x,y,Math.floor(c*.4))}
ensure();
}
addEventListener("pointermove",e=>{nx=e.clientX/W*2-1;ny=e.clientY/H*2-1},{passive:true});
addEventListener("jp:mood",e=>{const m=(e.detail||{}).mood;moodK=m==="asleep"?.6:m==="sleepy"?.8:1});
addEventListener("jp:task",e=>{
const det=e.detail||{};if(!det.done)return;
/* app.js burst() covers this; fallback only if it did not fire. */
setTimeout(()=>{
if(dead||performance.now()-lastBurst<250)return;
const el=document.querySelector('.task input[data-i="'+det.index+'"]');
if(!el)return;const r=el.getBoundingClientRect();tiny(r.left+r.width/2,r.top+r.height/2);
},0);
});
addEventListener("jp:daydone",()=>{shower(RM?.7:1.5,Math.round(80*pf()))});
addEventListener("jp:streak",e=>{
if(!(e.detail||{}).increased)return;
const el=document.getElementById("s3");if(!el)return;
const r=el.getBoundingClientRect();starBurst(r.left+r.width/2,r.top+r.height/2,Math.round(20*pf()));ensure();
});
addEventListener("jp:milestone",()=>{cannons()});
addEventListener("jp:boss",()=>{giftStart();shower(RM?1.2:3,Math.round(110*pf()))});
addEventListener("jp:nav",()=>{
if(RM||dead)return;
for(let i=0;i<4;i++){if(petals.length>=PCAP)break;
petals.push(newPetal(sx(rnd(W*.3,W*.7)),sy(rnd(H*.45,H*.7)),{vy:rnd(50,90),vx:rnd(-30,30),ttl:1.3,swirl:1,s:rnd(4,6),ci:Math.random()<.6?0:1}))}
ensure();
});
loadThree().then(mod=>{
if(!mod)return;T3=mod;
canvas=document.createElement("canvas");canvas.id="fx3d";canvas.setAttribute("aria-hidden","true");document.body.appendChild(canvas);
try{renderer=new T3.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"high-performance"})}
catch(err){renderer=null;canvas.remove();return}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,Q.cap||2));
renderer.setSize(W,H,false);
scene=new T3.Scene();
cam=new T3.OrthographicCamera(-W/2,W/2,H/2,-H/2,1,1600);cam.position.z=700;
scene.add(new T3.HemisphereLight(0xffffff,0x9adcff,1.15));
const dl=new T3.DirectionalLight(0xffffff,1.7);dl.position.set(140,220,320);scene.add(dl);
dummy=new T3.Object3D();
petalCols=[new T3.Color(0xffc8e2),new T3.Color(0xffffff)];
confCols=[new T3.Color(0x38bdf8),new T3.Color(0x58cc02),new T3.Color(0xffc800),new T3.Color(0xffffff)];
starCols=[new T3.Color(0xffc800)];
petalMesh=makeMesh(new T3.SphereGeometry(1,7,5),PCAP);
/* kelopak sakura: semi-transparan & selalu di belakang kartu konten */
petalMesh.material.transparent=true;petalMesh.material.opacity=.5;petalMesh.material.depthWrite=false;
petalMesh.renderOrder=-10;
confMesh=makeMesh(new T3.BoxGeometry(1,1,.16),CCAP);
starMesh=makeMesh(new T3.OctahedronGeometry(1,0),SCAP);
buildGift();
new ResizeObserver(()=>{
const r=canvas.getBoundingClientRect();if(r.width<2||r.height<2)return;
W=r.width;H=r.height;renderer.setSize(W,H,false);
cam.left=-W/2;cam.right=W/2;cam.top=H/2;cam.bottom=-H/2;cam.updateProjectionMatrix();
if(!raf&&canRun())renderer.render(scene,cam);
}).observe(canvas);
new IntersectionObserver(es=>{inView=es[0].isIntersecting;if(inView)ensure();else stop()}).observe(canvas);
document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();else ensure()});
canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();dead=true;stop();canvas.style.display="none"});
if(typeof Q.on==="function")Q.on(()=>{if(dead)return;renderer.setPixelRatio(Math.min(devicePixelRatio||1,Q.cap||2));seedAmbient()});
window.fx3d={burst};
seedAmbient();
}).catch(()=>{});
})();
