// Input and footwork adjustments for the solo orbit view. Damage, attack
// windows, stamina, collision, dodge invulnerability and cooldowns stay with
// the existing combat simulation. No camera flags are stored on the actor.
export function shoulderActions(game,now){
 const {input,player:p,orbit:v}=game;
 const state=p.combatState,move=state?.attacking&&state.attackMove;
 const melee=move&&move.kind!=='projectile';
 const heavy=melee&&(move.comboType==='heavy'||move.finisher);
 const recovery=melee?move.activeEnd+(move.duration-move.activeEnd)*(heavy ? .48 : .24):0;
 const committed=melee&&state.attackElapsed<recovery;
 if(v.evade&&(v.evade.until<now||p.hp<=0||v.evade.world!==game.world))v.evade=null;
 if(committed){
  input.blockHeld=false;
  input.sprintHeld=false;
  if(input.dashPressed){
   // A dodge tapped near the end of a swing takes priority over a queued hit.
   if(recovery-state.attackElapsed<.21){
    v.evade={until:now+.24,x:input.moveX,y:input.moveY,world:game.world};
    state.comboQueued=false;
   }
   input.dashPressed=false;
  }
 }else if(v.evade){
  input.dashPressed=true;
  input.moveX=v.evade.x;input.moveY=v.evade.y;v.evade=null;
 }
 if(input.dashPressed){
  if(melee)state.comboQueued=false;
  if(!input.moveX&&!input.moveY){
   input.moveX=-input.combatAimX;input.moveY=-input.combatAimY;
  }
 }
}

export function shoulderStride(p){
 const s=p.combatState,m=s?.attacking&&s.attackMove;
 if(!m||m.kind==='projectile')return s?.heavyChargeActive ? .64 : 1;
 if(s.hitStopTimer>0)return 0;
 const heavy=m.comboType==='heavy'||m.finisher;
 if(s.attackElapsed<m.activeStart)return heavy ? .23 : .41;
 if(s.attackElapsed<m.activeEnd)return heavy ? .04 : .14;
 const t=Math.min(1,(s.attackElapsed-m.activeEnd)/Math.max(.01,m.duration-m.activeEnd));
 return (heavy ? .12 : .29)+(heavy ? .88 : .71)*t*t;
}
