// Resolve host-owned membership without putting cyclic party lists on allies.
export function getLivingPartyMembers(actor, extra = []) {
  const owner=actor?.questOwner || actor;
  return [...new Set([actor,owner,...(owner?.coop?.players||[]),...extra])].filter(p=>
    p && p.hp>0 && p.active!==false && p.joined!==false &&
    !['downed','beingRevived','dead','respawning'].includes(p.lifeState));
}

// Include companions owned by the same living party, once even when a scene
// projection temporarily shares a summon reference with another party actor.
export function getLivingPartySupportTargets(actor, extra = []) {
  const party=getLivingPartyMembers(actor,extra);
  return [...new Set([...party,...party.flatMap(p=>p.summons||[])])].filter(target=>
    target && target.hp>0 && target.alive!==false && !target.dead && !target.remove && !target.dismissed &&
    target.active!==false && target.joined!==false &&
    !['downed','beingRevived','dead','respawning'].includes(target.lifeState));
}
