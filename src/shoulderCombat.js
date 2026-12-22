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

// The protected line extends past the player to the focus of the shot.
// Fade near the centre, then omit fully occluding followers. Simulation,
// pathing, damage and targeting never depend on this visibility check.
export function summonOpacity(c,p,o,lock){
 const dx=o.x-p.x,dy=o.y-p.y;
 const front=dx*c.sin-dy*c.cos;
 if(front< -5)return 0;
 const reach=lock?Math.hypot(lock.x-p.x,lock.y-p.y):170;
 if(front>reach+26)return 1;
 const lateral=dx*c.cos+dy*c.sin;
 const line=lock?((lock.x-p.x)*c.cos+(lock.y-p.y)*c.sin)*front/Math.max(1,reach):0;
 const gap=Math.abs(lateral-line)-Math.max(22,o.radius||o.r||16);
 return Math.min(1,Math.max(0,gap/29));
}
