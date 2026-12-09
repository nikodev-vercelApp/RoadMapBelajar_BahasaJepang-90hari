// Lazy Three.js loader: one cached promise, null on failure.
(()=>{
const THREE_URL="https://cdn.jsdelivr.net/npm/three@0.183.2/build/three.module.js";
let cached=null;
function loadThree(){
  if(!cached){
    try{cached=import(THREE_URL).catch(err=>{console.warn("Three.js gagal dimuat:",err);return null})}
    catch(err){console.warn("Three.js gagal dimuat:",err);cached=Promise.resolve(null)}
  }
  return cached;
}
window.loadThree=loadThree;
})();
