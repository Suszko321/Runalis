import {getAbilityById, normalizeAbilityId} from './data.js';

export const MAX_ABILITY_RANK = 5;
export const ABILITY_RANK_POINT_COST = 1;
export const ABILITY_RANK_BONUS = .05;
export const ABILITY_RANK_RECOVERY_BONUS = .03;

function clampRank(rank) {
  return Number.isFinite(Number(rank))
    ? Math.max(1, Math.min(MAX_ABILITY_RANK, Math.floor(rank))) : 1;
}

export function normalizeAbilityRanks(ranks) {
  const normalized = {};
  for (const [rawId, rawRank] of Object.entries(ranks || {})) {
    const id = normalizeAbilityId(rawId);
    const rank = clampRank(rawRank);
    if (rank > 1 && getAbilityById(id)) normalized[id] = Math.max(normalized[id] || 1, rank);
  }
  return normalized;
}

export function getAbilityRank(player, abilityOrId) {
  const id = normalizeAbilityId(typeof abilityOrId === 'string' ? abilityOrId : abilityOrId?.id);
  return clampRank(player?.skillTree?.abilityRanks?.[id]);
}

export function abilityRankBonus(player, abilityOrId, rank = getAbilityRank(player, abilityOrId)) {
  return (clampRank(rank) - 1) * ABILITY_RANK_BONUS;
}

export function applyAbilityRankRecovery(player, ability) {
  if (!ability || ability._rankRecoveryApplied || ability.summonType) return ability;
  const bonus = (getAbilityRank(player, ability) - 1) * ABILITY_RANK_RECOVERY_BONUS;
  if (!bonus) return ability;
  return {...ability, _rankRecoveryApplied:true, cd:Number(ability.cd || 0)*(1-bonus),
    ...(ability.rechargeTime ? {rechargeTime:ability.rechargeTime*(1-bonus)} : {})};
}
