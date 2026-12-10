// Quality settings store + fixed toolbar (quality, sound, backup export/import).
(()=>{
"use strict";
const subs=[];
const JPQ={
level:"high",cap:2,fps:60,particles:1,
set(level){
const v=level=="low"?"low":"high";
try{localStorage.setItem("jp90-quality",v)}catch(e){}
sync(v);
for(const fn of subs){try{fn(JPQ)}catch(e){}}
},
on(fn){if(typeof fn=="function")subs.push(fn)}
};
function sync(v){JPQ.level=v;JPQ.cap=v=="high"?2:1;JPQ.fps=v=="high"?60:30;JPQ.particles=v=="high"?1:.4}
let init="high";
try{if(localStorage.getItem("jp90-quality")=="low")init="low"}catch(e){}
sync(init);
window.JPQ=JPQ;

/* ---------- toolbar UI ---------- */
const el=id=>document.getElementById(id);
const qBtn=el("qlty"),sBtn=el("snd"),eBtn=el("exp"),iBtn=el("imp"),fInp=el("impf"),tEl=el("toast");
let toastT=0;
function toast(msg){
if(!tEl)return;
tEl.textContent=msg;tEl.classList.add("on");
clearTimeout(toastT);toastT=setTimeout(()=>tEl.classList.remove("on"),2800);
}
function sound(name){if(window.JPSound){try{JPSound.play(name)}catch(e){}}}

/* quality toggle */
function syncQ(){
if(!qBtn)return;
const hi=JPQ.level=="high";
qBtn.textContent=hi?"Kualitas: Tinggi":"Kualitas: Rendah";
qBtn.classList.toggle("low",!hi);
qBtn.setAttribute("aria-pressed",String(hi));
const t=hi?"Kualitas grafis tinggi. Ubah ke rendah":"Kualitas grafis rendah. Ubah ke tinggi";
qBtn.title=t;qBtn.setAttribute("aria-label",t);
}
JPQ.on(syncQ);
if(qBtn){qBtn.addEventListener("click",()=>{JPQ.set(JPQ.level=="high"?"low":"high")});syncQ()}

/* sound toggle: audio.js owns #snd when present; fallback here keeps it alive */
function syncS(){
if(!sBtn)return;
let off=false;
if(window.JPSound)off=JPSound.isMuted();
else{try{off=localStorage.getItem("jp90-sound")=="off"}catch(e){}}
sBtn.textContent=off?"🔇 Bisu":"🔊 Suara";
sBtn.classList.toggle("off",off);
sBtn.setAttribute("aria-pressed",String(off));
const t=off?"Nyalakan suara":"Matikan suara";
sBtn.title=t;sBtn.setAttribute("aria-label",t);
}
if(sBtn){
sBtn.addEventListener("click",()=>{
if(window.JPSound)return;
let off=false;try{off=localStorage.getItem("jp90-sound")=="off"}catch(e){}
try{localStorage.setItem("jp90-sound",off?"on":"off")}catch(e){}
syncS();
});
syncS();
}

/* backup export */
function pad(n){return String(n).padStart(2,"0")}
function stamp(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())}
function snapshot(){
try{
const raw=localStorage.getItem("jp90");
if(raw){const o=JSON.parse(raw);if(o&&typeof o=="object"&&!Array.isArray(o))return{done:o.done||{},start:o.start||S.start,dates:o.dates||{}}}
}catch(e){}
return{done:S.done,start:S.start,dates:S.dates||{}};
}
function doExport(){
const now=new Date();
const payload={app:"jp90",version:1,exportedAt:now.toISOString(),data:snapshot()};
try{
const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
const url=URL.createObjectURL(blob);
const a=document.createElement("a");
a.href=url;a.download="jp90-cadangan-"+stamp(now)+".json";
document.body.appendChild(a);a.click();a.remove();
setTimeout(()=>URL.revokeObjectURL(url),1000);
toast("Cadangan diunduh");
}catch(e){toast("Berkas cadangan tidak valid");sound("error")}
}
if(eBtn)eBtn.addEventListener("click",doExport);

/* backup import — strict validation, nothing changes on failure */
function isObj(o){return !!o&&typeof o=="object"&&!Array.isArray(o)}
function validBackup(o){
if(!isObj(o)||o.app!=="jp90")return false;
const d=o.data;
if(!isObj(d))return false;
if(typeof d.start!="string"||!/^\d{4}-\d{2}-\d{2}$/.test(d.start))return false;
if(!isObj(d.done))return false;
/* dates is optional (old backups remain valid); if present it must be a map of YYYY-MM-DD strings */
if("dates" in d){
if(!isObj(d.dates))return false;
for(const v of Object.values(d.dates)){
if(typeof v!="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
}
}
for(const k of Object.keys(d.done)){
if(!/^([1-9]|[1-8][0-9]|90)$/.test(k))return false;
const a=d.done[k];
if(!Array.isArray(a))return false;
const seen=new Set();
for(const v of a){
if(typeof v!="number"||!Number.isInteger(v)||v<0||v>9)return false;
if(seen.has(v))return false;
seen.add(v);
}
}
return true;
}
function badFile(){toast("Berkas cadangan tidak valid");sound("error")}
function doImport(file){
const rd=new FileReader();
rd.onload=()=>{
let o=null;
try{o=JSON.parse(String(rd.result))}catch(e){o=null}
if(!validBackup(o)){badFile();return}
if(!confirm("Timpa progres saat ini dengan cadangan ini?"))return;
S.done=o.data.done;S.start=o.data.start;S.dates=isObj(o.data.dates)?o.data.dates:{};save();
T=today();sel=T;mo=Math.ceil(T/30);
buildChart();road();tabs();day();stats();
const st=el("st");if(st)st.value=S.start;
toast("Progres dipulihkan");sound("daydone");
};
rd.onerror=badFile;
rd.readAsText(file);
}
if(iBtn&&fInp){
iBtn.addEventListener("click",()=>{fInp.value="";fInp.click()});
fInp.addEventListener("change",()=>{const f=fInp.files&&fInp.files[0];if(f)doImport(f)});
}
})();
