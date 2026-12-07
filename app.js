(()=>{
'use strict';
const $=id=>document.getElementById(id);
const BANK={
frutas:['MANZANA','PERA','PLATANO','NARANJA','CEREZA','MELOCOTON','SANDIA','LIMON','UVA','FRESA','MELON','CIRUELA','KIWI','PAPAYA','COCO','MANGO'],
lugares:['MURCIA','ESPAÑA','MADRID','SEVILLA','GRANADA','ALICANTE','TOTANA','VALENCIA','TOLEDO','CORDOBA','MALAGA','ALMERIA','BADAJOZ','ZARAGOZA','GALICIA','ASTURIAS'],
animales:['CABALLO','DELFIN','ELEFANTE','JIRAFA','CONEJO','TORTUGA','MARIPOSA','AGUILA','GATO','PERRO','LEON','TIGRE','ZORRO','BALLENA','PINGUINO','ARDILLA'],
naturaleza:['MONTAÑA','BOSQUE','ARBOL','FLORES','NUBE','LLUVIA','VIENTO','CAMPO','TIERRA','RIO','PLAYA','ESTRELLA','PLANETA','OCEANO','VALLE','DESIERTO'],
deportes:['FUTBOL','BALONCESTO','TENIS','CICLISMO','NATACION','ATLETISMO','BALONMANO','VOLEIBOL','RUGBY','PADEL','ESQUI','SURF','BOXEO','GIMNASIA','REMO','HOCKEY'],
cultura:['GUITARRA','PIANO','TROMPETA','VIOLIN','TAMBOR','FLAUTA','MUSICA','CANCION','RITMO','MELODIA','BAILE','TEATRO','CINE','LIBRO','PINTURA','POESIA'],
casa:['COCINA','VENTANA','SILLA','MESA','LIBRO','LAPIZ','CUADERNO','MOCHILA','RELOJ','PUERTA','CAMARA','BOTELLA','COJIN','ARMARIO','ESPEJO','LAMPARA']
};
const DIRS=[[0,1],[1,0],[1,1],[-1,1],[0,-1],[-1,0],[-1,-1],[1,-1]];
const LEVELS={facil:{n:10,count:8},medio:{n:12,count:10},dificil:{n:14,count:12}};
let n=12,grid=[],words=[],placements=[],found=[],selected=[],drag=false,start=null,seconds=0,timer=null,started=false,score=0,categoryName='';
let hintPenalty=0;
function clean(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/Ñ/g,'N')}
function formatTime(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function loadRecords(){try{return JSON.parse(localStorage.getItem('sopaRecords')||'{}')}catch(e){return {}}}
function saveRecords(r){try{localStorage.setItem('sopaRecords',JSON.stringify(r))}catch(e){}}
function key(){return $('category').value+'_'+$('level').value}
function best(){const r=loadRecords();return r[key()]||0}
function categoryWords(){
 const c=$('category').value;
 if(c!=='aleatoria')return [BANK[c],c];
 const keys=Object.keys(BANK),k=keys[Math.floor(Math.random()*keys.length)];return [BANK[k],k];
}
function buildBoard(){
 const config=LEVELS[$('level').value];n=config.n;
 const [pool,cat]=categoryWords();categoryName=cat;
 words=pool.slice().sort(()=>Math.random()-.5).slice(0,config.count).map(clean);
 grid=Array.from({length:n},()=>Array(n).fill(''));placements=[];found=[];selected=[];score=0;hintPenalty=0;
 for(const word of words){
  let placed=false;
  for(let tries=0;tries<3000&&!placed;tries++){
   const [dr,dc]=DIRS[Math.floor(Math.random()*DIRS.length)];
   const r=Math.floor(Math.random()*n),c=Math.floor(Math.random()*n);
   const er=r+dr*(word.length-1),ec=c+dc*(word.length-1);
   if(er<0||er>=n||ec<0||ec>=n)continue;
   const cells=Array.from({length:word.length},(_,i)=>[r+dr*i,c+dc*i]);
   if(cells.every(([y,x],i)=>!grid[y][x]||grid[y][x]===word[i])){
    cells.forEach(([y,x],i)=>grid[y][x]=word[i]);placements.push({word,cells});placed=true;
   }
  }
  if(!placed){console.warn('No se pudo colocar',word)}
 }
 const letters='ABCDEFGHIJKLMNÑOPQRSTUVWXYZ';
 grid=grid.map(row=>row.map(ch=>ch||letters[Math.floor(Math.random()*letters.length)]));
}
function newGame(){
 clearInterval(timer);seconds=0;started=false;$('clock').textContent='00:00';$('finish').style.display='none';
 buildBoard();$('message').textContent='Categoría: '+(categoryName==='aleatoria'?'sorpresa':categoryName)+'. Busca las palabras en horizontal, vertical o diagonal.';
 render();updateStats();
}
function render(){
 const board=$('board');board.style.setProperty('--n',n);board.innerHTML='';
 grid.forEach((row,r)=>row.forEach((ch,c)=>{
  const b=document.createElement('button');b.type='button';b.className='cell';b.textContent=ch;b.dataset.r=r;b.dataset.c=c;
  b.setAttribute('aria-label',`${ch}, fila ${r+1}, columna ${c+1}`);
  b.addEventListener('pointerdown',e=>{e.preventDefault();begin(r,c)});
  board.appendChild(b);
 }));
 $('words').innerHTML='';words.forEach(w=>{const el=document.createElement('span');el.className='word'+(found.includes(w)?' done':'');el.textContent=w;$('words').appendChild(el)});
 updateStats();highlightFound();
}
function begin(r,c){
 if(!started){started=true;timer=setInterval(()=>{seconds++;$('clock').textContent=formatTime(seconds)},1000)}
 drag=true;start=[r,c];selected=[[r,c]];highlight();
}
function move(r,c){
 if(!drag||!start)return;const dr=r-start[0],dc=c-start[1];
 if(dr!==0&&dc!==0&&Math.abs(dr)!==Math.abs(dc))return;
 const steps=Math.max(Math.abs(dr),Math.abs(dc));if(steps>=n)return;
 selected=Array.from({length:steps+1},(_,i)=>[start[0]+Math.sign(dr)*i,start[1]+Math.sign(dc)*i]);highlight();
}
function highlight(){
 document.querySelectorAll('.cell').forEach(el=>{const r=+el.dataset.r,c=+el.dataset.c;el.classList.toggle('selected',selected.some(([y,x])=>y===r&&x===c))});
}
function finish(r,c){
 if(!drag)return;move(r,c);drag=false;
 const seq=selected.map(([y,x])=>grid[y][x]).join(''),rev=seq.split('').reverse().join('');
 const match=placements.find(p=>!found.includes(p.word)&&(p.word===seq||p.word===rev));
 if(match){
  found.push(match.word);score+=Math.max(10,match.word.length*10-hintPenalty);hintPenalty=0;
  $('message').textContent='¡Muy bien! Has encontrado '+match.word+'.';
 }else if(selected.length>1){$('message').textContent='Esa combinación no corresponde a una palabra. Prueba otra vez.'}
 selected=[];render();
 if(found.length===words.length)complete();
}
function highlightFound(){
 document.querySelectorAll('.cell').forEach(el=>{
  const r=+el.dataset.r,c=+el.dataset.c;
  el.classList.toggle('found',placements.some(p=>found.includes(p.word)&&p.cells.some(([y,x])=>y===r&&x===c)));
 });
}
function updateStats(){
 $('progress').textContent=found.length+' / '+words.length+' palabras';$('score').textContent=score;
 $('found').textContent=found.length;$('best').textContent=best();
}
function complete(){
 clearInterval(timer);const r=loadRecords(),k=key();if(score>(r[k]||0)){r[k]=score;saveRecords(r)}
 $('finish').style.display='block';$('result').textContent='Puntuación: '+score+' puntos · Tiempo: '+formatTime(seconds)+'.';
 $('message').textContent='Has completado la sopa de letras.';updateStats();showRecords();
}
function showRecords(){
 const r=loadRecords(),names={frutas:'Frutas',lugares:'Lugares',animales:'Animales',naturaleza:'Naturaleza',deportes:'Deportes',cultura:'Cultura',casa:'Casa',aleatoria:'Aleatoria'};
 const levels={facil:'Fácil',medio:'Media',dificil:'Difícil'};
 const entries=Object.entries(r).sort((a,b)=>b[1]-a[1]);
 $('records').innerHTML=entries.length?'':'Todavía no hay récords. ¡Completa una partida!';
 entries.forEach(([k,v])=>{const [cat,lvl]=k.split('_');const row=document.createElement('div');row.className='recordrow';const a=document.createElement('span'),b=document.createElement('b');a.textContent=(names[cat]||cat)+' · '+(levels[lvl]||lvl);b.textContent=v+' puntos';row.append(a,b);$('records').appendChild(row)});
}
$('new').addEventListener('click',newGame);$('again').addEventListener('click',newGame);
$('level').addEventListener('change',newGame);$('category').addEventListener('change',newGame);
$('style').addEventListener('click',()=>{document.body.classList.toggle('classic');const classic=document.body.classList.contains('classic');$('style').textContent=classic?'📰 Estilo clásico':'🎨 Estilo moderno';try{localStorage.setItem('sopaStyle',classic?'classic':'modern')}catch(e){}});
$('hint').addEventListener('click',()=>{
 const p=placements.find(p=>!found.includes(p.word));
 if(!p){$('message').textContent='Ya has encontrado todas las palabras.';return}
 const [r,c]=p.cells[0];hintPenalty=10;$('message').textContent='Pista: busca '+p.word+'. Empieza por la letra '+grid[r][c]+'.';
 const el=document.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);if(el){el.classList.add('selected');setTimeout(()=>el.classList.remove('selected'),1100)}
});
$('solution').addEventListener('click',()=>{if(found.length===words.length)return;found=words.slice();score=0;render();clearInterval(timer);$('finish').style.display='block';$('result').textContent='Solución mostrada. Puntuación de esta partida: 0 puntos.';$('message').textContent='Has mostrado la solución.';});
$('reset').addEventListener('click',()=>{if(confirm('¿Quieres reiniciar esta partida? Se perderá la puntuación actual.'))newGame()});
function cellAtPoint(e){
 const el=document.elementFromPoint(e.clientX,e.clientY);
 const cell=el&&el.closest?el.closest('.cell'):null;
 return cell?[Number(cell.dataset.r),Number(cell.dataset.c)]:null;
}
// En pantallas táctiles el navegador puede mantener el puntero capturado
// en la primera casilla. elementFromPoint permite detectar la casilla real.
document.addEventListener('pointermove',e=>{
 if(!drag)return;
 const pos=cellAtPoint(e);
 if(pos)move(pos[0],pos[1]);
},{passive:true});
document.addEventListener('pointerup',e=>{
 if(!drag||!selected.length)return;
 const pos=cellAtPoint(e);
 if(pos)move(pos[0],pos[1]);
 const last=selected[selected.length-1];
 finish(last[0],last[1]);
});
document.addEventListener('pointercancel',()=>{
 if(!drag)return;
 drag=false;start=null;selected=[];highlight();
});
try{if(localStorage.getItem('sopaStyle')==='classic'){document.body.classList.add('classic');$('style').textContent='📰 Estilo clásico'}}catch(e){}
showRecords();newGame();
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();