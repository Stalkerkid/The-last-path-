'use strict';
const N=9, DIRS=[[1,0],[-1,0],[0,1],[0,-1]], GOAL=[8,0];
const SKETCH=['BH','AFI','BCEH','CDFH','BDFG','BEH','ACDEGI','BDFH','ACGH'];
const at=(r,c)=>r*N+c, inside=(r,c)=>r>=0&&r<N&&c>=0&&c<N;
function newState(layout){
  const dead=Array(81).fill(false);
  if(layout==='sketch') SKETCH.forEach((row,r)=>[...row].forEach(l=>dead[at(r,l.charCodeAt(0)-65)]=true));
  return {dead,pos:[at(0,4),at(8,4)],bridges:[2,2],turn:0,winner:null,reason:''};
}
function moves(s,p=s.turn){
  if(s.winner!==null) return [];
  const out=[], r=Math.floor(s.pos[p]/N), c=s.pos[p]%N, other=s.pos[1-p];
  for(const [dr,dc] of DIRS){
    let y=r+dr,x=c+dc;
    if(!inside(y,x)) continue;
    const next=at(y,x);
    if(!s.dead[next]){ if(next!==other) out.push({to:next,bridge:false}); continue; }
    y+=dr;x+=dc;
    if(s.bridges[p]>0&&next!==other&&inside(y,x)&&!s.dead[at(y,x)]&&at(y,x)!==other) out.push({to:at(y,x),bridge:true});
  }
  return out;
}
/* Fewest moves to the goal row. Optimistic: the opponent's square counts as open now or destroyed later. */
function distance(s,p){
  const q=[[s.pos[p],s.bridges[p],0]], seen=new Set([s.pos[p]*3+s.bridges[p]]);
  for(let i=0;i<q.length;i++){
    const [cell,b,d]=q[i], r=Math.floor(cell/N), c=cell%N;
    if(r===GOAL[p]) return d;
    for(const [dr,dc] of DIRS){
      const add=(y,x,left)=>{const n=at(y,x),k=n*3+left;if(!seen.has(k)){seen.add(k);q.push([n,left,d+1]);}};
      let y=r+dr,x=c+dc;
      if(!inside(y,x)) continue;
      const next=at(y,x);
      if(!s.dead[next]) add(y,x,b);
      if(b&&(s.dead[next]||next===s.pos[1-p])&&inside(y+dr,x+dc)&&!s.dead[at(y+dr,x+dc)]) add(y+dr,x+dc,b-1);
    }
  }
  return Infinity;
}
function apply(s,m){
  if(!moves(s).some(a=>a.to===m.to&&a.bridge===m.bridge)) throw new Error('Illegal move');
  const p=s.turn, n={...s,dead:s.dead.slice(),pos:s.pos.slice(),bridges:s.bridges.slice()};
  n.dead[n.pos[p]]=true; n.pos[p]=m.to; if(m.bridge) n.bridges[p]--;
  if(Math.floor(m.to/N)===GOAL[p]){n.winner=p;n.reason='reached the far side';return n;}
  n.turn=1-p;
  if(!moves(n).length){n.winner=p;n.reason='opponent has no legal move';}
  else if(distance(n,0)===Infinity&&distance(n,1)===Infinity){n.winner='draw';n.reason='nobody can reach the far side';}
  return n;
}
if(typeof document!=='undefined') addEventListener('DOMContentLoaded',()=>{
  const $=q=>document.querySelector(q), board=$('#board'), names=['Blue','Orange'];
  let s,mode,useBridge=false,timer,sound=true,audio;
  try{sound=localStorage.getItem('lp-sound')!=='off';}catch{}
  const beep=f=>{if(!sound)return;try{audio=audio||new AudioContext();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;g.gain.value=.08;o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.09);}catch{}};
  const cells=[];
  board.append(document.createElement('small'),...[...'ABCDEFGHI'].map(l=>Object.assign(document.createElement('small'),{textContent:l})));
  for(let i=0;i<81;i++){
    if(i%9===0) board.append(Object.assign(document.createElement('small'),{textContent:i/9+1}));
    const b=document.createElement('button'); b.className='cell'; b.onclick=()=>tap(i); cells.push(b); board.append(b);
  }
  const computer=()=>mode==='ai'&&s.turn===1;
  function render(){
    const legal=computer()?[]:moves(s).filter(m=>m.bridge===useBridge);
    cells.forEach((b,i)=>{
      const go=legal.some(m=>m.to===i), p=s.pos.indexOf(i);
      b.className='cell'+(s.dead[i]?' dead':'')+(go?' go':'');
      b.innerHTML=p<0?'':`<i class="pawn${p?' o':''}"></i>`;
      b.setAttribute('aria-label','ABCDEFGHI'[i%9]+(Math.floor(i/9)+1)+(s.dead[i]?' destroyed':'')+(p<0?'':' '+names[p])+(go?' legal move':''));
    });
    [0,1].forEach(p=>{$('#p'+p+' span').textContent='Bridges: '+('∩ '.repeat(s.bridges[p])||'none');$('#p'+p).classList.toggle('turn',s.winner===null&&s.turn===p);});
    const can=!computer()&&moves(s).some(m=>m.bridge);
    $('#bridge').disabled=!can; $('#bridge').classList.toggle('on',useBridge);
    $('#status').textContent=s.winner!==null?result():computer()?'Computer is thinking…':names[s.turn]+'’s turn'+(!legal.length&&can?': tap Use bridge':'');
    document.querySelectorAll('.soundBtn').forEach(b=>b.textContent='Sound: '+(sound?'on':'off'));
  }
  const result=()=>(s.winner==='draw'?'Draw':names[s.winner]+' wins')+': '+s.reason+'.';
  function play(m){
    s=apply(s,m); useBridge=false; beep(m.bridge?660:330); render();
    if(s.winner!==null){$('#end h2').textContent=result();$('#end').showModal();beep(880);}
    else turn();
  }
  function turn(){clearTimeout(timer);if(computer())timer=setTimeout(()=>play(chooseMove(s,+$('#level').value)),450);}
  function tap(i){if(computer())return;const m=moves(s).find(m=>m.to===i&&m.bridge===useBridge);if(m)play(m);}
  function start(){clearTimeout(timer);s=newState($('#layout').value);useBridge=false;$('#menu').hidden=true;$('#game').hidden=false;render();}
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;start();});
  document.querySelectorAll('.rulesBtn').forEach(b=>b.onclick=()=>$('#rules').showModal());
  document.querySelectorAll('.soundBtn').forEach(b=>{b.textContent='Sound: '+(sound?'on':'off');b.onclick=()=>{sound=!sound;try{localStorage.setItem('lp-sound',sound?'on':'off');}catch{}b.textContent='Sound: '+(sound?'on':'off');document.querySelectorAll('.soundBtn').forEach(x=>x.textContent=b.textContent);};});
  $('#bridge').onclick=()=>{useBridge=!useBridge;render();};
  $('#restart').onclick=$('#again').onclick=start;
  $('#home').onclick=()=>{clearTimeout(timer);$('#game').hidden=true;$('#menu').hidden=false;};
  if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
});
