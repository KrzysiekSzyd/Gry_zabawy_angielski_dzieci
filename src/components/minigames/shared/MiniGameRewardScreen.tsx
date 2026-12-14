import React from 'react';
import { Gift, KeyRound, Sparkles } from 'lucide-react';
import { playSfx } from '../../../utils/audio';
import { MiniGameResult } from '../types';

export interface MiniGameRewardScreenProps {
  icon: string;
  title: string;
  result: MiniGameResult;
  ratingLabel?: string;
  keyBadgeText?: string;
  extraContent?: React.ReactNode;
  secondaryAction?: {
    label: string;
    icon?: React.ReactNode;
    onClick: () => void;
  };
  continueLabel?: string;
  onContinue: () => void;
}

export const MiniGameRewardScreen: React.FC<MiniGameRewardScreenProps> = ({
  icon,
  title,
  result,
  ratingLabel = 'Ocena miejsca',
  keyBadgeText,
  extraContent,
  secondaryAction,
  continueLabel = 'Wróć na Planszę Przygody!',
  onContinue,
}) => {
  return (
    <div className="text-center py-4 space-y-4">
      <div className="text-5xl">{icon}</div>
      <div>
        <h3 className="text-2xl font-black text-emerald-700 flex items-center justify-center gap-2">
          <Sparkles className="w-6 h-6 text-amber-500 shrink-0" />
          {title}
        </h3>
        <p className="text-slate-700 font-bold mt-1">
          {ratingLabel}: {'⭐'.repeat(result.masteryStars)}
          {'☆'.repeat(3 - result.masteryStars)} • Zdobyte gwiazdki:{' '}
          <span className="text-amber-600">+{result.starsEarned} ⭐</span>
        </p>

        {extraContent}

        {keyBadgeText && (
          <p className="inline-flex items-center gap-1.5 text-sm font-black text-amber-700 bg-amber-50 border border-amber-200 px-3.5 py-1.5 rounded-full mt-2">
            <KeyRound className="w-4 h-4" />
            {keyBadgeText}
          </p>
        )}
      </div>

      {result.unlockedItem && (
        <div className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 font-bold text-emerald-800 text-sm">
          <Gift className="w-5 h-5 text-amber-600" />
          Nowy przedmiot dla awatara: {result.unlockedItem.emoji}{' '}
          {result.unlockedItem.labelPl}!
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
        {secondaryAction && (
          <button
            type="button"
            onClick={secondaryAction.onClick}
            className="inline-flex items-center gap-1.5 px-5 py-3.5 rounded-2xl bg-amber-100 hover:bg-amber-200 border-2 border-amber-300 text-amber-900 font-black text-sm sm:text-base"
          >
            {secondaryAction.icon}
            {secondaryAction.label}
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            playSfx('click');
            onContinue();
          }}
          className="px-8 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-base sm:text-lg shadow-lg"
        >
          {continueLabel}
        </button>
      </div>
    </div>
  );
};
