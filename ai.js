'use strict';
/* level 1: random. level 2: looks one reply ahead. level 3: searches deeper (alpha-beta). */
function score(s,me){
  const d=p=>Math.min(distance(s,p),40);
  return 10*(d(1-me)-d(me))+4*(s.bridges[me]-s.bridges[1-me])+2*(moves(s,me).length-moves(s,1-me).length);
}
function search(s,depth,a,b,end){
  if(s.winner!==null) return s.winner==='draw'?0:(s.winner===s.turn?1:-1)*(10000+depth);
  if(!depth||Date.now()>end) return score(s,s.turn);
  for(const m of moves(s)){
    const n=apply(s,m);
    /* flip the score only if apply() passed the turn */
    const v=n.turn===s.turn?search(n,depth-1,a,b,end):-search(n,depth-1,-b,-a,end);
    if(v>a) a=v;
    if(a>=b) break;
  }
  return a;
}
function chooseMove(s,level){
  const list=moves(s).sort(()=>Math.random()-.5);
  const win=list.find(m=>apply(s,m).winner===s.turn);
  if(win) return win;
  if(level===1) return list[0];
  const end=Date.now()+1200; let best=list[0];
  for(let depth=1;depth<=(level===2?1:9);depth++){
    let top=-Infinity, pick=best;
    for(const m of [best,...list.filter(x=>x!==best)]){
      const n=apply(s,m);
      const v=n.turn===s.turn?search(n,depth,top,Infinity,end):-search(n,depth,-Infinity,-top,end);
      if(Date.now()>end) return best;
      if(v>top){top=v;pick=m;}
    }
    best=pick;
  }
  return best;
}
