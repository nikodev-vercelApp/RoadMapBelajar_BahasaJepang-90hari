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
const bar=()=>{$("#db").style.width=cnt(sel)/tasks(sel).length*100+"%"};
function day(){
const t=tasks(sel),w=Math.floor((sel-1)/7),dn=S.done[sel]||[];
$("#dt").textContent=sel==T?"Hari "+sel+": tugas hari ini":"Hari "+sel;
$("#dd").textContent=dl(sel)+" | Minggu "+(w+1)+": "+W[w][0];
$("#list").innerHTML=t.map((x,i)=>`<div class="task${dn.includes(i)?" on":""}" style="--i:${i}"><label class="hd"><input type="checkbox" data-i="${i}"${dn.includes(i)?" checked":""}><b></b><span>${x.t}</span><em>${x.m} mnt</em></label><div class="how"><ol>${x.s.map(s=>`<li>${s}</li>`).join("")}</ol>${x.c.length?`<div class="chips">${x.c.map(chip).join(" ")}</div>`:""}</div></div>`).join(" ");
$("#db").style.width="0";setTimeout(bar,60);
}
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
function road(){
const a=(mo-1)*30+1;let h="";
for(let d=a;d<a+30;d++){const w=Math.floor((d-1)/7);
if(d==a||(d-1)%7==0)h+=`<p class="wk">Minggu ${w+1}: ${W[w][0]}</p>`;
const t=tasks(d),dn=S.done[d]||[];
h+=`<button class="rd${full(d)?" ok":""}${d==sel?" sel":""}${d==T?" now":""}" data-d="${d}" style="--i:${d-a}"><b>Hari ${d}</b><span>${t[0].t.replace(/^\S+ /,"")}</span><i>${t.map((_,i)=>`<u class="${dn.includes(i)?"f":""}"></u>`).join("")}</i></button>`}
$("#road").innerHTML=h;$("#goal").textContent=M[mo-1][1];
}
function paintRow(d){const r=$(`.rd[data-d="${d}"]`);if(!r)return;const dn=S.done[d]||[];r.classList.toggle("ok",full(d));r.querySelectorAll("u").forEach((u,i)=>u.classList.toggle("f",dn.includes(i)))}
const tabs=()=>$$("#tabs button").forEach((b,i)=>b.classList.toggle("on",i==mo-1));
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
sel=d;const m=Math.ceil(d/30);
if(m!=mo){mo=m;road();tabs()}else $$(".rd").forEach(r=>r.classList.toggle("sel",+r.dataset.d==d));
day();if(sc)$("#today").scrollIntoView({behavior:"smooth"});
if(prev!=d)emit("nav",{from:prev,to:d});
peta();
}
const CW=12,CH=130,CB=140;
function candle(d,an){
const n=tasks(d).length,c=cnt(d),st=full(d)?"ok":c?"mid":d<T?"bad":"",x=(d-1)*CW,col={ok:"#58cc02",mid:"#f59e0b",bad:"#ff4b4b","":"#bae6fd"}[st],bh=st=="bad"?3:c/n*CH;
return `<g class="cd" data-d="${d}" style="--i:${an?0:d}"><rect x="${x+5}" y="${CB-CH}" width="2" height="${CH}" fill="${col}" opacity=".6"/>${bh?`<rect x="${x+2}" y="${CB-bh}" width="8" height="${bh}" rx="2" fill="${col}"/>`:""}<rect x="${x}" y="0" width="${CW}" height="${CB+4}" fill="transparent"/>${d==T?`<path d="M${x+6} ${CB+4}l-4 7h8z" fill="#0369a1"/>`:""}</g>`;
}
function buildChart(){
const w=90*CW;let s=`<svg viewBox="0 0 ${w} ${CB+24}" width="${w}" height="${CB+24}"><path d="M0 ${CB}H${w}M0 ${CB-CH/2}H${w}M0 ${CB-CH}H${w}" stroke="#0369a133" stroke-dasharray="3 4"/>`;
for(let d=1;d<=90;d++){s+=candle(d);if(d%10==0||d==1)s+=`<text x="${(d-1)*CW}" y="${CB+20}" font-size="10" fill="#0369a1">${d}</text>`}
const c=$("#chart");c.innerHTML=s+"</svg>";c.scrollLeft=(T-1)*CW-c.clientWidth/2;
}
const chartDay=d=>{const g=$(`.cd[data-d="${d}"]`);if(g)g.outerHTML=candle(d,1)};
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
for(let i=0;i<(innerWidth<600?26:50);i++){const z=.4+Math.random()*.9;P.push({x:Math.random()*PW,y:Math.random()*PH,z,s:z*7,v:z*1.1+.2,a:Math.random()*6.3,w:.012+Math.random()*.02,r:Math.random()*6.3,c:Math.random()<.65?"255,200,226":"255,255,255"})}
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
const list=$("#list");
list.onpointermove=e=>{if(e.pointerType=="touch")return;const c=e.target.closest(".task");if(!c)return;const r=c.getBoundingClientRect();c.style.setProperty("--ry",((e.clientX-r.left)/r.width-.5)*8+"deg");c.style.setProperty("--rx",-((e.clientY-r.top)/r.height-.5)*6+"deg")};
list.onpointerout=e=>{const c=e.target.closest(".task");if(c&&!c.contains(e.relatedTarget)){c.style.setProperty("--ry","0deg");c.style.setProperty("--rx","0deg")}};
const copyPrompt=b=>{const p=decodeURIComponent(b.dataset.p);(navigator.clipboard?navigator.clipboard.writeText(p):Promise.reject()).then(()=>{say("Prompt disalin! Tempel di ChatGPT");if(window.JPSound)JPSound.play("copy")},()=>prompt("Salin prompt ini:",p))};
list.onclick=e=>{const b=e.target.closest("[data-p]");if(!b)return;copyPrompt(b)};
list.onchange=e=>{
const i=+e.target.dataset.i,a=S.done[sel]=S.done[sel]||[],was=full(sel),on=e.target.checked,card=e.target.closest(".task");
if(on){if(!a.includes(i))a.push(i)}else{const k=a.indexOf(i);if(k>=0)a.splice(k,1)}
card.classList.toggle("on",on);card.classList.remove("pop");void card.offsetWidth;if(on)card.classList.add("pop");
save();bar();stats();paintRow(sel);chartDay(sel);peta();
emit("task",{day:sel,index:i,done:on});
if(on){const r=e.target.nextElementSibling.getBoundingClientRect();burst(r.left+15,r.top+15,16);
if(!was&&full(sel)){cheer(true);say("🎉 Hari "+sel+" selesai! すごい！");emit("daydone",{day:sel});if(sel==30||sel==60||sel==90)emit("boss",{day:sel})}else cheer(false)}
};
$("#pv").onclick=()=>pick(Math.max(1,sel-1));
$("#nx").onclick=()=>pick(Math.min(90,sel+1));
window.addEventListener("jp:state",()=>{if(window.petaRefresh)petaRefresh()});
$("#road").onclick=e=>{const b=e.target.closest(".rd");if(b)pick(+b.dataset.d,1)};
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
save();stats();paintRow(d);chartDay(d);peta();if(d==sel)day();
emit("task",{day:d,index:i,done:on});
if(on){burst(innerWidth/2,innerHeight/2,16);
if(!was&&full(d)){cheer(true);say("🎉 Hari "+d+" selesai! すごい！");emit("daydone",{day:d});if(d==30||d==60||d==90)emit("boss",{day:d})}else cheer(false)}
tmFill();
};
$("#chart").onclick=e=>{const c=e.target.closest(".cd");if(c)pick(+c.dataset.d,1)};
$("#chart").onpointerover=e=>{const c=e.target.closest(".cd");if(c){const d=+c.dataset.d;$("#tip").textContent="Hari "+d+": "+cnt(d)+" dari "+tasks(d).length+" tugas selesai"}};
$("#tabs").innerHTML=M.map((m,i)=>`<button data-m="${i+1}">${m[0]}</button>`).join(" ");
$("#tabs").onclick=e=>{const b=e.target.closest("button");if(b){mo=+b.dataset.m;road();tabs()}};
$("#go").onclick=()=>{T=today();pick(T,1)};
$("#st").value=S.start;
$("#st").onchange=e=>{S.start=e.target.value||S.start;save();T=today();buildChart();stats();pick(T)};
$("#rs").onclick=()=>{if(confirm("Hapus semua ceklis dan mulai dari awal?")){S.done={};save();buildChart();road();day();stats()}};
const ttl=$("#ttl");ttl.setAttribute("aria-label",ttl.textContent);
ttl.innerHTML=[...ttl.textContent].map((c,i)=>`<span aria-hidden="true" style="--i:${i}">${c}</span>`).join(" ");
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.08});
$$(".rv").forEach(c=>io.observe(c));
tabs();road();day();stats();buildChart();petaStruct();
setTimeout(()=>say("こんにちは！ Ayo mulai belajar"),1200);
