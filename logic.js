const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s);
let S={};try{S=JSON.parse(localStorage.getItem("jp90"))||{}}catch(e){}
const n0=new Date();S.done=S.done||{};
S.start=S.start||[n0.getFullYear(),String(n0.getMonth()+1).padStart(2,"0"),String(n0.getDate()).padStart(2,"0")].join("-");
const save=()=>{try{localStorage.setItem("jp90",JSON.stringify(S))}catch(e){}};
const today=()=>Math.min(90,Math.max(1,Math.floor((new Date().setHours(0,0,0,0)-new Date(S.start+"T00:00:00"))/864e5)+1));
const ch=d=>d<8?0:d<31?5:10,cum=d=>{let s=0;for(let i=1;i<=d;i++)s+=ch(i);return s},kj=d=>d<31?0:d<=60?Math.floor((d-30)*4/3):40+Math.floor((d-60)*4/3);
const yt=q=>({k:"yt",q}),gg=q=>({k:"gg",q}),ai=q=>({k:"ai",q});

function tasks(d){
  const m=Math.ceil(d/30),w=Math.floor((d-1)/7),n=ch(d),th=W[w][1],g=KA[d-1],kt=d>14?"katakana":"hiragana";let A;
  if(d<=21)A=/^(Ulang|Tes|Baca)/.test(g)?
    {t:"Aksara: "+g,s:["Cari tabel "+kt+" di Google, lihat 2 menit, lalu tutup.","Tulis semua huruf yang kamu ingat di kertas, cocokkan, dan tandai yang salah.","Kerjakan kuis online sampai 90 persen benar. Huruf yang salah, tulis 3 kali."],c:[gg("tabel "+kt),gg("kuis "+kt+" online")]}:
    {t:"Aksara: "+g,s:["Buka YouTube, cari video pemula untuk "+g+". Tonton 1 video sampai selesai.","Tulis tiap huruf 5 kali di kertas, ucapkan bunyinya dalam hati saja.","Cari kuis online, kerjakan sampai 10 huruf berturut-turut benar."],c:[yt("belajar "+g),gg("latihan "+kt+" online")]};
  else if(d<=30)A={t:"Aksara: baca lirik dalam kana",s:["Buka Google, ketik judul lagu favoritmu + 歌詞 (contoh: YOASOBI 夜に駆ける 歌詞).","Baca 4 baris pertama dalam hati tanpa melihat romaji. Tandai kana yang lupa.","Buka tabel kana, cek huruf yang lupa, tulis masing-masing 3 kali."],c:[gg("lirik lagu jepang 歌詞"),gg("tabel hiragana katakana")]};
  else{const i=(d-1)%30,k=(d<=60?K1:K2).slice(Math.floor(i*4/3),Math.floor((i+1)*4/3)).join(" ");
    A={t:"Kanji: "+k,s:["Cari “belajar kanji "+k+"” di YouTube atau Google. Catat 1 arti dan 1 bacaan paling umum tiap kanji.","Tulis tiap kanji 5 kali sambil memperhatikan urutan goresan.","Salin prompt ke ChatGPT, ambil 1 kalimat hasilnya dan simpan ke Anki sebagai chunk."],c:[yt("belajar kanji "+k),ai("Buat 3 kalimat pendek bahasa Jepang untuk pemula yang memakai kanji "+k+". Tulis kanji, cara baca hiragana, dan arti Indonesia. Jangan pakai romaji.")]}}
  A.m=30;
  const C=n?{t:"Chunk: "+n+" kalimat baru, tema "+th,m:45,s:["Salin prompt ke ChatGPT untuk mendapat "+n+" kalimat.","Salin ke Anki: depan kalimat Jepang, belakang artinya.","Baca tiap kalimat dalam hati sambil menebak artinya, lalu buka jawaban.","Selesaikan semua kartu “Due” di Anki hari ini."],c:[ai("Buatkan "+n+" kalimat pendek bahasa Jepang untuk pemula dengan tema “"+th+"”. Tulis dengan hiragana dan katakana saja (tanpa romaji) dan beri arti Indonesia di bawah tiap kalimat."),yt(th+" bahasa jepang percakapan")]}:
    {t:"Chunk: siapkan Anki",m:45,s:["Pasang Anki gratis: di HP cari “AnkiDroid” (Android) atau “AnkiMobile” (iPhone), di laptop buka ankiweb.net.","Buat deck baru bernama “Chunk”.","Tambah 3 kartu: おはよう, ありがとう, すみません (belakang: artinya).","Cari video salam sehari-hari, dengarkan, lalu ulangi kartu tadi."],c:[gg("cara membuat deck anki"),yt("salam bahasa jepang sehari-hari")]};
  const L=[{t:"Listening: anime dan lagu",s:["Tonton 1 episode anime favoritmu dengan subtitle Indonesia. Fokus ke telinga dulu.","Kalau ada kalimat pendek yang berulang (contoh: ありがとう), jeda dan catat ke Anki.","Sisa waktu: dengarkan 1 lagu Jepang sambil membaca liriknya."],c:[yt("lagu jepang lirik hiragana"),yt("belajar mendengar bahasa jepang pemula")]},
    {t:"Listening: ulang 1 adegan",s:["Pilih 1 adegan anime pendek (1 sampai 2 menit) yang kamu suka.","Putar 1 kali dengan subtitle Indonesia, lalu 3 sampai 5 kali tanpa subtitle.","Tulis 3 chunk yang berhasil kamu tangkap ke Anki."],c:[yt("percakapan bahasa jepang pemula subtitle indonesia")]},
    {t:"Listening: tanpa subtitle",s:["Dengarkan 2 lagu Jepang sambil membaca liriknya.","Tonton 1 adegan anime tanpa subtitle, ulangi 3 kali.","Catat kata yang tertangkap, lalu tanyakan artinya ke ChatGPT."],c:[gg("lirik lagu jepang 歌詞"),ai("Aku mendengar potongan kalimat bahasa Jepang berbunyi: (tulis di sini). Tuliskan dengan kana atau kanji, lalu jelaskan artinya dalam bahasa Indonesia.")]}][m-1];L.m=60;
  const R=[{t:"Reading: baca kana",s:["Buka daftar lagu atau anime favoritmu di Google (tambahkan kata 日本語).","Baca judul dan nama-namanya dalam kana, dalam hati, tanpa romaji.","Tulis 10 kata yang berhasil kamu baca di catatan."],c:[gg("daftar lagu jepang populer 日本語"),gg("tabel hiragana katakana")]},
    {t:"Reading: ulang chunk dan kanji",s:["Buka Anki, baca semua kartu hari ini dalam hati.","Cari lirik lagu favoritmu (judul + 歌詞), temukan kanji yang sudah kamu pelajari.","Catat kalimat yang memuat kanji itu."],c:[gg("lirik lagu 歌詞")]},
    {t:"Reading: teks pendek",s:["Pilih 1 teks pendek: Tadoku level 0, NHK Easy, atau lirik lagu.","Baca perlahan, tandai kata asing, cari artinya satu per satu di kamus.","Setelah selesai, baca ulang tanpa kamus."],c:[gg("Tadoku buku gratis level 0"),gg("NHK Easy News"),gg("kamus jisho")]}][m-1];R.m=30;
  const t=[A,C,L,R,{t:"Catatan harian",m:15,s:["Buka aplikasi catatan di HP.","Tulis 3 hal yang nyangkut hari ini dan 3 hal yang masih sering lupa.","Masukkan hal yang lupa ke Anki sebagai kartu baru."],c:[]}];
  if(d%7==0)t.push({t:"🎯 Cek mingguan",m:10,s:[cum(d)?"Buka Anki dan lihat total kartu (Browse). Targetmu: ±"+cum(d)+" chunk.":"Pastikan semua hiragana yang sudah dipelajari bisa dibaca tanpa romaji.",kj(d)?"Hitung kanji yang sudah kamu kenali. Target: "+kj(d)+" kanji.":"Ulangi huruf yang minggu ini masih sering salah.","Kalau di bawah target, jangan dikejar sekaligus. Tambah sedikit demi sedikit minggu depan."],c:[]});
  if(d%30==0)t.push(d==90?{t:"🏆 Tes latihan N5",m:30,s:["Cari soal latihan JLPT N5 gratis, kerjakan 1 set.","Catat skor dan bagian yang lemah (kosakata, kanji, atau listening).","Tulis rencana belajar untuk bulan ke-4."],c:[gg("latihan soal JLPT N5 gratis"),yt("latihan soal JLPT N5 listening")]}:{t:"🏆 Evaluasi bulan",m:20,s:["Tulis: apa yang paling nyangkut, apa yang cepat lupa, dan sumber mana yang paling seru.","Pilih 1 hal yang akan kamu ubah bulan depan."],c:[]});
  return t;
}

const cnt=d=>(S.done[d]||[]).length,full=d=>cnt(d)>=tasks(d).length;
/* ---- Pencatatan tanggal selesai tiap task (dipakai grafik harian) ---- */
const dkey=t=>[t.getFullYear(),String(t.getMonth()+1).padStart(2,"0"),String(t.getDate()).padStart(2,"0")].join("-");
if(!S.comp)S.comp={};
const markDone=(d,i)=>{const k=dkey(new Date());(S.comp[k]=S.comp[k]||[]).push([d,+i])};
const markUndone=(d,i)=>{const cur=+(S.done[d]||[]).filter(x=>x==i).length;for(let n=0;n<cur;n++){const k=dkey(new Date()),a=S.comp[k];if(!a)return;const x=a.findIndex(p=>p[0]==d&&p[1]==+i);if(x>-1){a.splice(x,1);if(!a.length)delete S.comp[k]}}};
function getCompletionsPerDay(){
const m={};
for(const k in S.comp){const a=S.comp[k];if(Array.isArray(a))for(const p of a)m[p[0]]=(m[p[0]]||0)+1}
for(let d=1;d<=90;d++){const c=(S.done[d]||[]).length;if(c>(m[d]||0))m[d]=c}
return m;
}
let T=today(),sel=T,mo=Math.ceil(T/30);
const dl=d=>new Date(new Date(S.start+"T00:00:00").getTime()+(d-1)*864e5).toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long"});
