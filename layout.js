/* Layout layer — membuat seluruh halaman muat di satu layar laptop tanpa scroll.
   Hanya mengatur tampilan: ukuran kotak grid Peta Task disesuaikan otomatis
   dengan tinggi yang tersedia, dan kartu grafik menyesuaikan tingginya. */
(function(){
"use strict";
var G=document.getElementById("pgrid");
var CH=document.getElementById("chart");
var PETA=document.getElementById("peta");
if(!G||!CH||!PETA)return;
document.querySelectorAll(".cols .card").forEach(function(c){c.classList.add("hfill");c.classList.add("in")});
var NOTE=document.querySelector(".note");
function syncNote(){if(!NOTE)return;var t=NOTE.getAttribute("data-full");if(t===null){t=NOTE.textContent;NOTE.setAttribute("data-full",t)}
NOTE.textContent=t;
if(NOTE.scrollWidth>NOTE.clientWidth+1){var cut=Math.floor(NOTE.children.length?NOTE.textContent.length*NOTE.clientWidth/NOTE.scrollWidth:NOTE.textContent.length)-2;NOTE.textContent=(cut>10?NOTE.textContent.slice(0,cut):"")+" …"}}
var MAXPC=20,MINPC=6,GAP=3,MAXH=1e9;
function fit(){
  maxGrid();
  var H=Math.min(G.clientHeight,MAXH),W=G.clientWidth;
  if(H<40||W<80)return;
  var labels=G.querySelectorAll(".pgl").length||13;
  var best=MINPC;
  for(var s=MAXPC;s>=MINPC;s--){
    var cols=Math.max(1,Math.floor((W+GAP)/(s+GAP)));
    /* ukur tinggi satu blok minggu dari DOM untuk akurasi penuh */
    var need=H+1;
    if(G.children.length){
      var prev=G.style.getPropertyValue("--pc");
      G.style.setProperty("--pc",s+"px");
      need=Math.min(G.scrollHeight,MAXH);
      if(prev!==""&&prev!=s+"px")G.style.setProperty("--pc",prev);else G.style.removeProperty("--pc");
    }else{
      var perWeek=cols+5; /* fallback estimasi: 5 kegiatan standar/minggu */
      var rows=labels*Math.ceil(perWeek/cols)+labels;
      need=rows*(s+GAP)-GAP;
    }
    if(need<=H){best=s;break}
  }
  G.style.setProperty("--pc",best+"px");
  /* Grafik candlestick: sesuaikan tinggi SVG dengan tinggi area yang tersedia */
  var svg=CH.querySelector("svg");
  if(svg){
    var avail=CH.clientHeight;
    if(avail>60){svg.style.height=avail+"px";svg.style.width="auto"}
    else{svg.style.height="";svg.style.width=""}
    CH.scrollLeft=CH.scrollWidth-CH.clientWidth;
  }
}
var raf=0;
function schedule(){cancelAnimationFrame(raf);raf=requestAnimationFrame(fit)}
new ResizeObserver(schedule).observe(G);
new ResizeObserver(schedule).observe(CH);
window.addEventListener("resize",function(){syncHeader();schedule();syncNote()});
window.addEventListener("load",function(){syncHeader();fit();requestAnimationFrame(fit)});
syncHeader();
/* Batasi tinggi grid = tinggi kartu Peta Task -> grafik selalu dapat jatah ~45% */
function maxGrid(){
  var card=PETA.getBoundingClientRect();
  var cs=getComputedStyle(PETA),cst=getComputedStyle(G);
  var used=0;
  [].forEach.call(PETA.children,function(ch){if(ch!==G)used+=ch.getBoundingClientRect().height+parseFloat(getComputedStyle(ch).marginTop||0)+parseFloat(getComputedStyle(ch).marginBottom||0)});
  var inner=card.height-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-used-parseFloat(cst.marginTop||0)-parseFloat(cst.marginBottom||0);
  MAXH=Math.max(80,inner);
}
/* Tinggi header proporsional terhadap tinggi layar */
function syncHeader(){}
window.addEventListener("resize",syncNote);
fit();syncNote();
setTimeout(function(){fit();syncNote()},50);setTimeout(function(){fit();syncNote()},400);setTimeout(function(){fit();syncNote()},1200);
})();
