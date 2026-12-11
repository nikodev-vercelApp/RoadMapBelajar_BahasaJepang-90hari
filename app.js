/* View layer — renders state and emits jp:* events. */
const emit=(n,d)=>window.dispatchEvent(new CustomEvent("jp:"+n,{detail:d||{}}));
window.JP={mood:"neutral",streak:0};
let lastStreak=null,lastMood="neutral";
function mood(streak){
if(full(T)||streak>=3)return"excited";
if(cnt(T)>0)return"happy";
if(T>3&&cnt(T)==0&&cnt(T-1)==0&&cnt(T-2)==0)return"asleep";
if(T>1&&cnt(T)==0&&cnt(T-1)==0)return"sleepy";
return"neutral";
}
const RM=matchMedia("(prefers-reduced-motion:reduce)").matches;
const chip=c=>c.k=="ai"?`<button class="chip" data-p="${encodeURIComponent(c.q)}">🤖 Salin prompt ChatGPT</button>`:`<a class="chip" target="_blank" rel="noopener" href="https://www.${c.k=="yt"?"youtube.com/results?search_query=":"google.com/search?q="}${encodeURIComponent(c.q)}">${c.k=="yt"?"▶ YouTube":"🔎 Google"}: ${c.q}</a>`;
function stats(){
let n=0;for(let d=1;d<=90;d++)n+=full(d);
let s=0,i=T;if(!full(i))i--;while(i>0&&full(i)){s++;i--}
$("#s1").textContent=T;$("#s2").textContent=n+"/90";$("#s3").textContent="🔥 "+s;$("#all").style.width=n/90*100+"%";
const md=mood(s);
window.JP.streak=s;window.JP.mood=md;
if(lastStreak!==null&&s!==lastStreak){const up=s>lastStreak;emit("streak",{streak:s,increased:up});if(up&&(s==7||s==30||s==60||s==90))emit("milestone",{streak:s})}
lastStreak=s;
if(md!==lastMood){lastMood=md;emit("mood",{mood:md})}
emit("state");
}
/* ---- Peta Task: grid kotak kecil, satu kotak per kegiatan ---- */
let petaDone=null;
function petaStruct(){
if(petaDone)return;
const g=$("#pgrid");let h="",n=0;
for(let d=1;d<=90;d++){const w=Math.floor((d-1)/7);
if(d==1||(d-1)%7==0)h+=`<p class="pgl">Minggu ${w+1}: ${W[w][0]}</p>`;
tasks(d).forEach((x,i)=>{n++;h+=`<button type="button" class="pc" data-d="${d}" data-i="${i}" aria-label="Hari ${d}: ${x.t}"></button>`})}
g.innerHTML=h;$("#pcnt").textContent=n+" kegiatan dari 90 hari";petaDone=true;peta();
}
function peta(){
if(!petaDone)return;
$$("#pgrid .pc").forEach(c=>{
const d=+c.dataset.d,i=+c.dataset.i,on=(S.done[d]||[]).includes(i);
c.classList.toggle("f",on);
c.classList.toggle("now",!on&&d==T&&i==(S.done[T]||[]).length);
c.title="Hari "+d+" · "+tasks(d)[i].t});
}
function pick(d,sc){
const prev=sel;
sel=d;mo=Math.ceil(d/30);
if(sc&&document.documentElement.scrollHeight>innerHeight)$("#peta").scrollIntoView({behavior:"smooth"});
if(prev!=d)emit("nav",{from:prev,to:d});
peta();
}
/* ---- Grafik: satu lilin = satu hari, tinggi = jumlah task selesai hari itu ---- */
const CDW=26,CDH=130,CDB=140,CDPADL=30;
const dayDate=d=>new Date(new Date(S.start+"T00:00:00").getTime()+(d-1)*864e5);
const fmtTgl=t=>t.toLocaleDateString("id-ID",{day:"numeric",month:"short"});
function candleList(){
const m=getCompletionsPerDay();
let first=null;
for(let d=1;d<=90;d++)if(m[d]){first=d;break}
if(first===null)return[];
const out=[];let prev=0;
for(let d=first;d<=T;d++){const c=m[d]||0;out.push({d,o:prev,c});prev=c}
return out;
}
function candle(x,d,o,c){
const up=c>o,dn=c<o,col=up?"#22C55E":dn?"#EF4444":"#9CA3AF";
const yo=CDB-Math.min(o,10)/10*CDH,yc=CDB-Math.min(c,10)/10*CDH,top=Math.min(yo,yc);
const body=up||dn?`<rect x="${x+7}" y="${top}" width="12" height="${Math.max(Math.abs(yo-yc),2)}" rx="2" fill="${col}"/>`:`<line x1="${x+7}" y1="${yc}" x2="${x+19}" y2="${yc}" stroke="${col}" stroke-width="1.5"/>`;
return `<g class="cd" data-d="${d}">${body}<rect x="${x}" y="0" width="${CDW}" height="${CDB+4}" fill="transparent"/></g>`;
}
function buildChart(){
const L0=candleList(),n=L0.length,MAXD=30,L=n>MAXD?L0.slice(n-MAXD):L0,w=CDPADL+L.length*CDW;
let maxv=L.length?Math.max(...L.map(x=>Math.max(x.o,x.c))):1;if(maxv<1)maxv=1;
const step=maxv<=4?1:maxv<=10?2:5;let gs="",lb="";
for(let v=0;v<=maxv;v+=step){const y=CDB-v/10*CDH;gs+=`<line x1="${CDPADL}" y1="${y}" x2="${w}" y2="${y}" stroke="#0369a133" stroke-dasharray="3 4"/><text x="${CDPADL-6}" y="${y+3}" text-anchor="end" font-size="10" fill="#0369a1">${v}</text>`}
let s=`<svg viewBox="0 0 ${w} ${CDB+24}" width="${w}" height="${CDB+24}">`+gs;
for(let i=0;i<L.length;i++){const x=CDPADL+i*CDW;s+=candle(x,L[i].d,L[i].o,L[i].c);if(i==0||i==L.length-1||i%5==0)lb+=`<text x="${x+CDW/2}" y="${CDB+18}" text-anchor="middle" font-size="9" fill="#0369a1">${fmtTgl(dayDate(L[i].d))}</text>`}
const c=$("#chart");c.innerHTML=s+lb+"</svg>";c.scrollLeft=w-c.clientWidth;
}
const chartDay=()=>buildChart();
const ku=$("#kumo"),bd=ku.querySelector(".body"),sy=$("#say"),eyes=$$(".eye"),stg=$("#stage");let sayT;
const say=t=>{sy.textContent=t;sy.classList.add("on");clearTimeout(sayT);sayT=setTimeout(()=>sy.classList.remove("on"),2800)};
const anim=(el,c)=>{el.classList.remove(c);void el.offsetWidth;el.classList.add(c)};
const CHEER=["いいね！ Bagus!","すごい！ Hebat!","がんばって！ Semangat!","その調子！ Pertahankan!"];
function cheer(big){anim(bd,big?"spin":"hop");if(big){const r=ku.getBoundingClientRect();burst(r.left+46,r.top+20,70)}say(CHEER[Math.random()*4|0]);emit("cheer",{big:!!big})}
ku.onclick=()=>cheer(Math.random()<.3);
ku.onkeydown=e=>{if(e.key=="Enter"||e.key==" "||e.key=="Spacebar"){e.preventDefault();ku.click()}};
const cv=$("#fx"),cx=cv.getContext("2d");let P=[],PW,PH,ox=-999,oy=-999,nx=0,ny=0,px=0,py=0,last=-1e5;
const fit=()=>{PW=cv.width=innerWidth;PH=cv.height=innerHeight};fit();addEventListener("resize",fit);
addEventListener("pointermove",e=>{ox=e.clientX;oy=e.clientY;nx=ox/innerWidth*2-1;ny=oy/innerHeight*2-1;last=performance.now()});
addEventListener("pointerup",()=>{ox=oy=-999});
for(let i=0;i<(innerWidth<600?13:25);i++){const z=.4+Math.random()*.9;P.push({x:Math.random()*PW,y:Math.random()*PH,z,s:z*7,v:z*1.1+.2,a:Math.random()*6.3,w:.012+Math.random()*.02,r:Math.random()*6.3,c:Math.random()<.65?"255,200,226":"255,255,255"})}
function burst(x,y,n){if(window.fx3d){window.fx3d.burst(x,y,n);return}for(let i=0;i<n;i++){const a=Math.random()*6.3,v=2+Math.random()*6;P.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-3,z:1,s:4+Math.random()*5,a:Math.random()*6,w:.05,r:Math.random()*6,life:90,c:Math.random()<.6?"255,200,226":"255,255,255"})}}
function loop(t){
const idle=t-last>2500,tx=idle?Math.sin(t/1700)*.5:nx,ty=idle?Math.cos(t/2300)*.3:ny;
px+=(tx-px)*.06;py+=(ty-py)*.06;
stg.style.setProperty("--px",px.toFixed(3));stg.style.setProperty("--py",py.toFixed(3));
const r=ku.getBoundingClientRect(),dx=ox-(r.left+46),dy=oy-(r.top+28),dd=Math.hypot(dx,dy)||1,k=ox<0?0:Math.min(4,dd/40)/dd;
eyes.forEach(e=>e.style.translate=dx*k+"px "+dy*k+"px");
if(window.fx3d)P=P.filter(p=>p.life>0);
cx.clearRect(0,0,PW,PH);P=P.filter(p=>!(p.life<=0));
for(const p of P){
p.a+=p.w;p.r+=.02;
if(p.life){p.life--;p.vy+=.18;p.vx*=.985;p.x+=p.vx;p.y+=p.vy}
else{p.y+=p.v;p.x+=Math.sin(p.a)*.9*p.z+.3;if(p.y>PH+20){p.y=-20;p.x=Math.random()*PW}if(p.x>PW+20)p.x=-20;if(p.x<-20)p.x=PW+20}
const X=p.x-(p.life?0:px*p.z*40),Y=p.y-(p.life?0:py*p.z*24);
if(!p.life){const ex=X-ox,ey=Y-oy,q=ex*ex+ey*ey;if(q<16000){const f=(1-q/16000)*5/Math.sqrt(q+1);p.x+=ex*f;p.y+=ey*f}}
cx.save();cx.translate(X,Y);cx.rotate(p.r);cx.scale(1,.55+.45*Math.sin(p.a*2));
cx.fillStyle=`rgba(${p.c},${p.life?Math.min(.9,p.life/30):.4+p.z*.4})`;
cx.beginPath();cx.ellipse(0,0,p.s,p.s*.62,0,0,6.3);cx.fill();cx.restore();
}
requestAnimationFrame(loop);
}
if(!RM)requestAnimationFrame(loop);
const copyPrompt=b=>{const p=decodeURIComponent(b.dataset.p);(navigator.clipboard?navigator.clipboard.writeText(p):Promise.reject()).then(()=>{say("Prompt disalin! Tempel di ChatGPT");if(window.JPSound)JPSound.play("copy")},()=>prompt("Salin prompt ini:",p))};
window.addEventListener("jp:state",()=>{if(window.petaRefresh)petaRefresh()});
window.petaRefresh=peta;
$("#pgrid").onclick=e=>{const b=e.target.closest(".pc");if(!b)return;pick(+b.dataset.d,1);const r=b.getBoundingClientRect(),tip=$("#ptip");tip.textContent="Hari "+b.dataset.d+" · "+tasks(+b.dataset.d)[+b.dataset.i].t;tip.style.left=r.left+r.width/2+"px";tip.style.top=r.top-8+"px";tip.classList.add("on");clearTimeout(peta.tt);peta.tt=setTimeout(()=>tip.classList.remove("on"),1600)};
/* ---- Panel detail task: double klik kotak di grid Peta Task ---- */
const tm={el:$("#tmodal"),panel:$("#tmpanel"),d:null,i:null,lastFocus:null};
function tmFill(){
const d=tm.d,i=tm.i,x=tasks(d)[i],dn=S.done[d]||[],on=dn.includes(i);
$("#tmtitle").textContent=x.t;
$("#tmsub").textContent="Hari "+d+" · "+dl(d);
$("#tmdur").textContent=x.m+" mnt";
$("#tmsteps").innerHTML=x.s.map(s=>`<li>${s}</li>`).join("");
const ch=$("#tmchips");ch.innerHTML=x.c.map(chip).join(" ");ch.style.display=x.c.length?"":"none";
$$("#tmchips [data-p]").forEach(b=>b.onclick=()=>copyPrompt(b));
const tg=$("#tmtoggle");tg.textContent=on?"Batalkan selesai":"Tandai selesai";tg.classList.toggle("undo",on);
}
function tmOpen(d,i){
tm.d=d;tm.i=i;tm.lastFocus=document.activeElement;
tmFill();tm.el.hidden=false;document.body.classList.add("tmopen");
requestAnimationFrame(()=>tm.el.classList.add("on"));
$("#tmx").focus();
}
function tmClose(){
if(tm.el.hidden)return;
tm.el.classList.remove("on");document.body.classList.remove("tmopen");
setTimeout(()=>{if(!tm.el.classList.contains("on"))tm.el.hidden=true},170);
if(tm.lastFocus&&tm.lastFocus.isConnected)tm.lastFocus.focus();
tm.d=tm.i=null;
}
$("#pgrid").addEventListener("dblclick",e=>{const b=e.target.closest(".pc");if(!b)return;e.preventDefault();const tip=$("#ptip");tip.classList.remove("on");clearTimeout(peta.tt);tmOpen(+b.dataset.d,+b.dataset.i)});
$("#tmov").onclick=tmClose;
$("#tmx").onclick=tmClose;
document.addEventListener("keydown",e=>{if(e.key=="Escape"&&!tm.el.hidden)tmClose()});
$("#tmtoggle").onclick=()=>{
const d=tm.d,i=tm.i;if(d==null)return;
const a=S.done[d]=S.done[d]||[],was=full(d),on=!a.includes(i);
if(on)a.push(i);else a.splice(a.indexOf(i),1);
if(on)markDone(d,i);else markUndone(d,i);save();stats();chartDay();peta();
emit("task",{day:d,index:i,done:on});
if(on){burst(innerWidth/2,innerHeight/2,16);
if(!was&&full(d)){cheer(true);say("🎉 Hari "+d+" selesai! すごい！");emit("daydone",{day:d});if(d==30||d==60||d==90)emit("boss",{day:d})}else cheer(false)}
tmFill();
};
$("#chart").onclick=e=>{const c=e.target.closest(".cd");if(c)pick(+c.dataset.d,1)};
$("#chart").onpointerover=e=>{const c=e.target.closest(".cd");if(c){const d=+c.dataset.d,m=getCompletionsPerDay();$("#tip").textContent=fmtTgl(dayDate(d))+": "+(m[d]||0)+" task (kemarin "+(m[d-1]||0)+")"}};
$("#go").onclick=()=>{T=today();pick(T,1)};
$("#st").value=S.start;
$("#st").onchange=e=>{S.start=e.target.value||S.start;save();T=today();buildChart();stats();pick(T)};
$("#rs").onclick=()=>{if(confirm("Hapus semua ceklis dan mulai dari awal?")){S.done={};S.comp={};save();buildChart();stats();peta()}};
const ttl=$("#ttl");ttl.setAttribute("aria-label",ttl.textContent);
ttl.innerHTML=[...ttl.textContent].map((c,i)=>`<span aria-hidden="true" style="--i:${i}">${c}</span>`).join("");
/* Double klik pada judul selalu memunculkan toolbar pengaturan */
$("#ttl").addEventListener("dblclick",e=>{
e.preventDefault();
const tb=$("#toolbar");if(!tb)return;
tb.style.display="";
say("Toolbar ditampilkan");
});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.08});
$$(".rv").forEach(c=>io.observe(c));
stats();buildChart();petaStruct();
setTimeout(()=>say("こんにちは！ Ayo mulai belajar"),1200);
