// Boss anatomy is stable across custom encounter controllers and old saves.
export const isBossEnemy=e=>!!(e&&(e.isBoss||e.worldBoss||e.bossId||e.bossType||e.boss||e.orchardCustodian||e.groveMother||e.ironMireForeman||e.veyreignLord||e.malakarSolo));

export function clearBossDisablingConditions(e){
  if(!isBossEnemy(e))return;
  for(const key of ['slowTimer','slowUntil','rootTimer','rootUntil','stunTimer','stunUntil','staggerTimer','knockbackTimer','subclassFrozenUntil','subclassSilencedUntil']){
    if(e[key])e[key]=0;
  }
}
