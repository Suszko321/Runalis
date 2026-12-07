// Transient quarry preparation belongs to the caster and the current world.
// A bomb can consume a target's mark once, even if several hits land together.
const marksByHunter = new WeakMap();
export const FELLHUNTER_SETUP = 'fellhunterCaltrops';
export const FELLHUNTER_PAYOFF = 'fellhunterBombToss';
const preparation = {
  base:{duration:4,bonus:.40}, bloodhound:{duration:7,bonus:.32}, hellstalker:{duration:2.2,bonus:.24}
};

export function prepareFellhunterTarget(actor,world,target,form,now) {
  const family=form || 'base';
  let state=marksByHunter.get(actor);
  if (state?.world!==world) {
    state={world,targets:new WeakMap()};
    marksByHunter.set(actor,state);
  }
  state.targets.set(target,{family,until:now+preparation[family].duration});
}

export function consumeFellhunterPreparation(actor,world,target,form,now) {
  const state=marksByHunter.get(actor), mark=state?.world===world && state.targets.get(target);
  if (!mark || mark.until<=now || mark.family!==(form || 'base')) return 0;
  state.targets.delete(target);
  return preparation[mark.family].bonus;
}
