// Input and footwork adjustments for the solo orbit view. Damage, attack
// windows, stamina, collision, dodge invulnerability and cooldowns stay with
// the existing combat simulation. Only an in-flight move carries its bearing.
// Work on the attack's private move copy. Changing view during a strike must
// never resize its hitbox or alter another player's weapon definition.
export function prepareFirstPersonMelee(move,aim,input){
 const reach=value=>Math.round(value*1.4);
 move.range=reach(move.range||move.radius||46);
 if(move.kind==='circle')move.radius=move.radius?reach(move.radius):move.range;
 move.firstPersonMelee={bearing:Math.atan2(aim.y,aim.x)};
 // Respect a retreat. An ordinary attack should not pull the camera back
 // into the enemy when the player is trying to create space.
 if((input.moveX||0)*aim.x+(input.moveY||0)*aim.y<-.35)move.lungeDistance=0;
}

export function steerFirstPersonMelee(state,move,input,dt){
 const time=Math.min(dt,move.activeStart-state.attackElapsed);
 if(time<=0||!input?.firstPersonView)return;
 const x=input.combatAimX,y=input.combatAimY;
 if(!(Math.hypot(x,y)>.01))return;
 // Track deliberate aim corrections only during wind-up. Bound the total
 // turn as well as the turn rate so a lock swap cannot reverse the swing.
 const heavy=move.comboType==='heavy'||move.finisher;
 const limit=heavy ? .3 : .5,rate=heavy?3.6:5.8;
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const clamp=(a,r)=>Math.max(-r,Math.min(r,a));
 const start=move.firstPersonMelee.bearing;
 const target=wrap(Math.atan2(y,x)-start);
 if(Math.abs(target)>Math.PI/2)return;
 const current=wrap(Math.atan2(state.attackDirY,state.attackDirX)-start);
 const turn=clamp(clamp(target,limit)-current,rate*time);
 if(Math.abs(turn)<1e-8)return;
 state.attackDirX=Math.cos(start+current+turn);
 state.attackDirY=Math.sin(start+current+turn);
}

// Integrate only the part of this frame within the planted step. This keeps
// the same travel at different frame rates, even on a short dagger jab.
export function firstPersonStep(move,elapsed,dt){
 const start=move.activeStart*.25,end=move.activeStart+(move.activeEnd-move.activeStart)*.55;
 const progress=time=>{
  const t=Math.max(0,Math.min(1,(time-start)/(end-start)));
  return t*t*(3-2*t);
 };
 return move.lungeDistance*(progress(elapsed)-progress(elapsed-dt));
}

export function shoulderActions(game,now){
 const {input,player:p,orbit:v}=game;
 const state=p.combatState,move=state?.attacking&&state.attackMove;
 const melee=move&&move.kind!=='projectile';
 const heavy=melee&&(move.comboType==='heavy'||move.finisher);
 const recovery=melee?move.activeEnd+(move.duration-move.activeEnd)*(heavy ? .48 : .24):0;
 const committed=melee&&state.attackElapsed<recovery;
 if(v.evade&&(v.evade.until<now||p.hp<=0||v.evade.world!==game.world))v.evade=null;
 if(move?.firstPersonMelee&&!committed&&input.blockHeld){
  state.comboQueued=false;
  state.comboQueuedHeavy=false;
 }
 if(committed){
  input.blockHeld=false;
  input.sprintHeld=false;
  if(input.dashPressed){
   // A dodge tapped near the end of a swing takes priority over a queued hit.
   if(recovery-state.attackElapsed<.21){
    // Preserve the intended backstep even if lock-on turns during hit stop.
    const back=move.firstPersonMelee&&!input.moveX&&!input.moveY;
    v.evade={until:now+(move.firstPersonMelee ? .32 : .24),world:game.world,
     x:back?-input.combatAimX:input.moveX,y:back?-input.combatAimY:input.moveY};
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
