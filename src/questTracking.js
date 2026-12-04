// Keep the legacy story default until the player explicitly hides the tracker.
export function getTrackedQuestId(player) {
  if (player?.questState?.hudTrackingDisabled) return null;
  const active = player?.quests?.active || {};
  return player?.questState?.activeQuestId ||
    (active.mercy_in_orrakai ? 'mercy_in_orrakai' :
      active.act1HearthmereAshes?.currentStageId === 'aLanternInTheMud' ? 'act1HearthmereAshes' : null);
}

export function toggleQuestTracking(player, questId, journal = player) {
  const tracked = getTrackedQuestId({...journal, questState: player.questState}) === questId;
  if (!questId || (!tracked && !journal?.quests?.active?.[questId])) return false;
  player.questState ||= {};
  player.questState.activeQuestId = tracked ? null : questId;
  player.questState.hudTrackingDisabled = tracked;
  return true;
}
