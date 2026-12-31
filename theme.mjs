// Seasonal layer is decorative, never intercepts pointer events or requires a network request.
const root=document.documentElement,toggle=document.querySelector('#theme-switch'),layer=document.querySelector('#snow-layer');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let winter=false;
try{const saved=localStorage.getItem('yeapple-theme');winter=saved?saved==='winter':[11,0,1].includes(new Date().getMonth());}catch{}
function apply(){
 root.dataset.theme=winter?'winter':'classic';
 toggle.setAttribute('aria-pressed',String(winter));
 toggle.setAttribute('aria-label',winter?'Перемкнути на звичайну тему':'Увімкнути зимову тему');
 document.querySelector('#theme-label').textContent=winter?'Зимова · увімкнено':'Зимова тема';
 layer.hidden=!winter||reduced.matches;
 if(!layer.hidden&&!layer.childElementCount){
  const fragment=document.createDocumentFragment();
  for(let i=0;i<34;i++){
   const dot=document.createElement('i');
   dot.style.setProperty('--x',((i*31.37)%100)+'%');
   dot.style.setProperty('--size',(1.8+(i%5)*.7)+'px');
   dot.style.setProperty('--duration',(13+(i%8)*2.3)+'s');
   dot.style.setProperty('--delay',(-(i*2.71)%30)+'s');
   dot.style.setProperty('--drift',((i%2?1:-1)*(10+i%6*9))+'px');
   fragment.append(dot);
  }
  layer.append(fragment);
 }
}
toggle.addEventListener('click',()=>{winter=!winter;try{localStorage.setItem('yeapple-theme',winter?'winter':'classic')}catch{}apply();});
reduced.addEventListener?.('change',apply);
apply();
