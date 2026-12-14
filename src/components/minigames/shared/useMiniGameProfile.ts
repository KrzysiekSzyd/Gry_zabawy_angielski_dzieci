import { useCallback, useEffect, useRef } from 'react';
import { PlayerProfile } from '../../../types/game';
import { AvatarItemDef, getRewardableItems } from '../../../data/avatarItems';
import { recordWordAttempt } from '../../../utils/wordMastery';
import { MiniGameResult } from '../types';

export interface GrantRewardOptions {
  starsEarned: number;
  masteryStars: 1 | 2 | 3;
  grantChestItem?: boolean;
  countMission?: boolean;
}

/**
 * Wspólny hook do bezpiecznej aktualizacji profilu gracza wewnątrz minigierek
 * (chroni przed przestarzałym domknięciem w timerach i pętlach RAF).
 */
export function useMiniGameProfile(
  player: PlayerProfile,
  onUpdateProfile: (updated: PlayerProfile) => void
) {
  const latestProfileRef = useRef(player);
  useEffect(() => {
    latestProfileRef.current = player;
  }, [player]);

  const onUpdateProfileRef = useRef(onUpdateProfile);
  useEffect(() => {
    onUpdateProfileRef.current = onUpdateProfile;
  }, [onUpdateProfile]);

  const applyProfilePatch = useCallback(
    (
      patch: Partial<PlayerProfile> | ((current: PlayerProfile) => PlayerProfile)
    ): PlayerProfile => {
      const current = latestProfileRef.current;
      const next =
        typeof patch === 'function' ? patch(current) : { ...current, ...patch };
      latestProfileRef.current = next;
      onUpdateProfileRef.current(next);
      return next;
    },
    []
  );

  const recordAttempt = useCallback(
    (
      wordId: string,
      options: Parameters<typeof recordWordAttempt>[2]
    ): PlayerProfile => {
      const updated = recordWordAttempt(
        latestProfileRef.current,
        wordId,
        options
      );
      latestProfileRef.current = updated;
      onUpdateProfileRef.current(updated);
      return updated;
    },
    []
  );

  const grantCompletionReward = useCallback(
    ({
      starsEarned,
      masteryStars,
      grantChestItem = false,
      countMission = true,
    }: GrantRewardOptions): MiniGameResult => {
      const current = latestProfileRef.current;
      let unlockedItem: AvatarItemDef | undefined;

      if (grantChestItem) {
        const rewardable = getRewardableItems(current.unlockedItems);
        if (rewardable.length > 0) {
          unlockedItem =
            rewardable[Math.floor(Math.random() * rewardable.length)];
        }
      }

      const next: PlayerProfile = {
        ...current,
        stars: current.stars + starsEarned,
        missionsCompleted: countMission
          ? current.missionsCompleted + 1
          : current.missionsCompleted,
        unlockedItems:
          unlockedItem && !current.unlockedItems.includes(unlockedItem.id)
            ? [...current.unlockedItems, unlockedItem.id]
            : current.unlockedItems,
      };

      latestProfileRef.current = next;
      onUpdateProfileRef.current(next);

      return {
        starsEarned,
        masteryStars,
        unlockedItem,
      };
    },
    []
  );

  return {
    latestProfileRef,
    applyProfilePatch,
    recordAttempt,
    grantCompletionReward,
  };
}
