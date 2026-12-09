/* audio — tiny WebAudio synth, no files. Master 0.12, mute key jp90-sound. */
(function(){
"use strict";
let ctx=null,master=null,muted=false;
try{muted=localStorage.getItem("jp90-sound")==="off"}catch(e){}
const last=Object.create(null);
function unlock(){
if(!ctx){
const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
try{ctx=new AC();master=ctx.createGain();master.gain.value=.12;master.connect(ctx.destination)}
catch(e){ctx=null;return}
}
if(ctx.state==="suspended")ctx.resume().catch(()=>{});
}
document.addEventListener("pointerdown",unlock,{passive:true});
document.addEventListener("keydown",unlock);
function tone(type,f0,f1,at,dur,vol){
const t=ctx.currentTime+.002+at,o=ctx.createOscillator(),g=ctx.createGain();
o.type=type;o.frequency.setValueAtTime(Math.max(1,f0),t);
if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(1,f1),t+dur*.85);
g.gain.setValueAtTime(.0001,t);
g.gain.exponentialRampToValueAtTime(Math.max(.001,vol),t+.012);
g.gain.exponentialRampToValueAtTime(.0001,t+dur);
o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.05);
}
const R={
tap(){tone("sine",540,420,0,.06,.5)},
nav(){tone("sine",430,660,0,.1,.45)},
tab(){tone("square",1250,900,0,.035,.22)},
check(){tone("sine",540,1080,0,.13,.6);tone("triangle",1080,1620,.02,.1,.25)},
uncheck(){tone("sine",700,330,0,.13,.5)},
daydone(){[523,659,784].forEach((f,i)=>tone("triangle",f,f,i*.14,i===2?.42:.14,.55))},
streak(){tone("sine",1568,1568,0,.07,.4);tone("sine",2093,2093,.09,.09,.4)},
milestone(){[523,659,784].forEach((f,i)=>tone("triangle",f,f,i*.14,.15,.5));tone("triangle",1046,1046,.46,.7,.5);tone("sine",1568,1568,.46,.7,.18)},
boss(){[523,784,1046,1319].forEach((f,i)=>tone("triangle",f,f,i*.14,.15,.5));[1046,1319,1568].forEach(f=>tone("triangle",f,f,.62,.95,.4));tone("sine",523,523,.62,.95,.3)},
kumo(){tone("triangle",220,620,0,.07,.5);tone("triangle",620,160,.06,.3,.5)},
copy(){tone("sine",880,880,0,.06,.4);tone("sine",1320,1320,.07,.08,.4)},
error(){tone("square",220,180,0,.08,.35);tone("square",180,150,.12,.09,.35)}
};
function play(name){
if(muted||document.hidden||!ctx||ctx.state!=="running"||!R[name])return;
const now=performance.now();
if(now-(last[name]||-1e9)<80)return;
last[name]=now;
try{R[name]()}catch(e){}
}
const btn=document.getElementById("snd");
function syncBtn(){
if(!btn)return;
btn.textContent=muted?"🔇 Bisu":"🔊 Suara";
btn.classList.toggle("off",muted);
btn.setAttribute("aria-pressed",String(muted));
btn.title=muted?"Nyalakan suara":"Matikan suara";
btn.setAttribute("aria-label",btn.title);
}
function setMuted(b){
muted=!!b;
try{localStorage.setItem("jp90-sound",muted?"off":"on")}catch(e){}
syncBtn();
}
if(btn){btn.addEventListener("click",()=>{setMuted(!muted);if(!muted)play("tap")});syncBtn()}
addEventListener("jp:task",e=>play((e.detail||{}).done?"check":"uncheck"));
addEventListener("jp:daydone",()=>play("daydone"));
addEventListener("jp:streak",e=>{if((e.detail||{}).increased)play("streak")});
addEventListener("jp:milestone",()=>play("milestone"));
addEventListener("jp:boss",()=>play("boss"));
addEventListener("jp:nav",()=>play("nav"));
addEventListener("jp:cheer",()=>play("kumo"));
document.addEventListener("click",e=>{
const t=e.target;if(!(t instanceof Element))return;
if(t.closest("#tabs button"))play("tab");
else if(t.closest(".chip,.btn"))play("tap");
});
window.JPSound={play,setMuted,isMuted:()=>muted};
})();
