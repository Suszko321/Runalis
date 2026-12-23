export const INTERACTION_RANGE=50;
// Only local perspective actors have a reticle. Keep the last displayed
// projection out of saves and share it between the prompt and the action.
const sights=new WeakMap();
export function setInteractionSight(actor,world,frame,reticle){
  if(frame)sights.set(actor,{world,frame,reticle,x:actor.x,y:actor.y});
  else sights.delete(actor);
}
export const interactionSight=actor=>{
  const sight=sights.get(actor);
  // A spawn or a teleport invalidates the previous projection.
  if(sight&&Math.hypot(sight.x-actor.x,sight.y-actor.y)<28)return sight;
};
export const interactionReach=actor=>INTERACTION_RANGE+(sights.has(actor)?22:0);
export function objectInInteractionRange(actor,object,range=interactionReach(actor)){
  if(!actor||!object||object.depleted||object.interactable===false)return false;
  return Math.hypot(object.x-actor.x,object.y-actor.y)<range+(object.r||object.radius||0);
}
