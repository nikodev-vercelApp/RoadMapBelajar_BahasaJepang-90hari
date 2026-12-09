/* hero3d.js - 3D hero scene (Fuji, sun, clouds, sea). Listens only, edits no app DOM. */
(function(){
"use strict";
var stage=document.getElementById("stage"),canvas=document.getElementById("hero3d");
if(!stage||!canvas||!window.loadThree||!window.JPQ)return;
var RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
var pr=function(){return Math.min(window.devicePixelRatio||1,JPQ.cap)};
loadThree().then(function(THREE){if(THREE)boot(THREE)},function(){});
function boot(THREE){
var renderer;
try{renderer=new THREE.WebGLRenderer({canvas:canvas,alpha:true,antialias:true})}catch(e){return}
renderer.setClearColor(0x000000,0);
renderer.setPixelRatio(pr());
var scene=new THREE.Scene();
var BASE={x:0,y:1.2,z:11.5};
var cam=new THREE.PerspectiveCamera(35,1,0.1,120);
cam.position.set(BASE.x,BASE.y,BASE.z);
cam.lookAt(0,0,0);
/* one hemisphere + one directional light */
scene.add(new THREE.HemisphereLight(0xeef5f7,0x4f83a0,1.4));
var dl=new THREE.DirectionalLight(0xffffff,2.1);
dl.position.set(4,6,5);
scene.add(dl);
function toon(c,flat){return new THREE.MeshToonMaterial({color:c,flatShading:!!flat})}
/* Mount Fuji: truncated cone */
var fuji=new THREE.Mesh(new THREE.CylinderGeometry(0.3,3,3.2,10,1),toon(0x6ba0bc,true));
fuji.position.y=1.6;
scene.add(fuji);
/* snow cap on upper 30% + 6 jagged cones */
var capM=toon(0xffffff,true),i,a;
var cap=new THREE.Mesh(new THREE.ConeGeometry(1.11,0.96,10),capM);
cap.position.y=2.72;
scene.add(cap);
for(i=0;i<6;i++){
a=i/6*Math.PI*2;
var tooth=new THREE.Mesh(new THREE.ConeGeometry(0.18,0.44,6),capM);
tooth.position.set(Math.cos(a)*1.05,2.14,Math.sin(a)*1.05);
tooth.rotation.x=Math.PI;
scene.add(tooth);
}
/* sun behind Fuji + ring of 12 rays, one turn per 30 s */
var sunM=toon(0xfde68a);
var sunG=new THREE.Group();
sunG.position.set(2.7,3.5,-2.2);
sunG.add(new THREE.Mesh(new THREE.SphereGeometry(0.62,24,16),sunM));
var rays=new THREE.Group();
for(i=0;i<12;i++){
a=i/12*Math.PI*2;
var ray=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.44,0.06),sunM);
ray.position.set(Math.cos(a)*1.05,Math.sin(a)*1.05,0);
ray.rotation.z=a-Math.PI/2;
rays.add(ray);
}
sunG.add(rays);
scene.add(sunG);
/* 5 cloud groups of squashed white spheres, drifting left to right */
var cloudM=toon(0xffffff),clouds=[],j;
var puffs=[[0,0.1,0,0.55],[-0.65,-0.02,0.05,0.38],[0.68,-0.04,-0.05,0.4],[0.15,-0.18,0.12,0.3]];
var defs=[[-7,3.35,-3.4,0.14],[-3.5,2.85,-1.4,0.2],[1.5,3.6,-4.2,0.1],[4,2.55,-0.6,0.24],[7,3.1,-2.4,0.17]];
defs.forEach(function(d,idx){
var g=new THREE.Group(),n=3+(idx%2);
for(j=0;j<n;j++){
var p=puffs[j];
var m=new THREE.Mesh(new THREE.SphereGeometry(p[3],16,12),cloudM);
m.position.set(p[0],p[1],p[2]);
m.scale.y=0.62;
g.add(m);
}
g.position.set(d[0],d[1],d[2]);
scene.add(g);
clouds.push({g:g,s:d[3]});
});
/* sea: two stacked wavy planes + foam strip on the front edge */
function seaPlane(color,z,y,amp,ph,sp){
var geo=new THREE.PlaneGeometry(24,6,40,10);
var mesh=new THREE.Mesh(geo,toon(color));
mesh.rotation.x=-Math.PI/2;
mesh.position.set(0,y,z);
scene.add(mesh);
return{geo:geo,amp:amp,ph:ph,sp:sp,base:Float32Array.from(geo.attributes.position.array)};
}
var seaB=seaPlane(0x7fb4cb,-1.4,0.05,0.15,1.9,0.8);
var seaF=seaPlane(0x8ec5d6,1.7,-0.1,0.19,0,1.25);
var foam=new THREE.Mesh(new THREE.BoxGeometry(24,0.06,0.24),toon(0xffffff));
foam.position.set(0,-0.02,4.5);
scene.add(foam);
function waves(t){
[seaF,seaB].forEach(function(w,k){
var p=w.geo.attributes.position,arr=p.array,b=w.base,x,y,q;
for(q=0;q<p.count;q++){
x=b[q*3];y=b[q*3+1];
arr[q*3+2]=Math.sin(x*0.55+t*w.sp+w.ph)*w.amp*(0.6+0.4*Math.sin(y*0.9+t*0.6+k*2));
}
p.needsUpdate=true;
w.geo.computeVertexNormals();
});
foam.position.y=-0.02+Math.sin(t*1.25)*0.07;
}
/* pointer parallax; idle sway after 2.5 s */
var nx=0,ny=0,lastP=-1e9;
if(!RM)addEventListener("pointermove",function(e){
nx=e.clientX/innerWidth*2-1;ny=e.clientY/innerHeight*2-1;lastP=performance.now();
},{passive:true});
var visIO=true,raf=0,fc=0,pt=0;
function edge(z){return Math.tan(17.5*Math.PI/180)*(BASE.z-z)*cam.aspect+2}
function tick(now){
raf=requestAnimationFrame(tick);
if(document.hidden)return;
fc++;
if(JPQ.fps===30&&fc%2===0)return;
var t=now/1000,dt=pt?Math.min(0.05,t-pt):0.016;
pt=t;
rays.rotation.z=t*Math.PI*2/30;
clouds.forEach(function(c){
c.g.position.x+=c.s*dt;
var e=edge(c.g.position.z);
if(c.g.position.x>e)c.g.position.x=-e;
});
/* low quality: waves only every 2nd frame */
if(!(JPQ.level==="low"&&fc%2===1))waves(t);
var tx,ty;
if(now-lastP>2500){tx=Math.sin(t/1700)*0.3;ty=Math.cos(t/2300)*0.15}
else{tx=nx*0.6;ty=-ny*0.3}
cam.position.x+=(tx-cam.position.x)*0.06;
cam.position.y+=(BASE.y+ty-cam.position.y)*0.06;
cam.lookAt(0,0,0);
renderer.render(scene,cam);
}
/* pause when off-screen or tab hidden */
function run(){
var want=visIO&&!document.hidden&&!RM;
if(want&&!raf){pt=0;raf=requestAnimationFrame(tick)}
else if(!want&&raf){cancelAnimationFrame(raf);raf=0}
}
function resize(){
var w=stage.clientWidth,h=stage.clientHeight;
if(!w||!h)return;
cam.aspect=w/h;cam.updateProjectionMatrix();
renderer.setPixelRatio(pr());
renderer.setSize(w,h,false);
if(RM)renderer.render(scene,cam);
}
new ResizeObserver(resize).observe(stage);
new IntersectionObserver(function(es){visIO=es[0].isIntersecting;run()}).observe(canvas);
document.addEventListener("visibilitychange",run);
JPQ.on(function(){renderer.setPixelRatio(pr());if(RM)renderer.render(scene,cam)});
/* start: reduced motion gets one static frame only */
waves(0);
resize();
stage.classList.add("has3d");
if(RM){renderer.render(scene,cam);return}
run();
}
})();
