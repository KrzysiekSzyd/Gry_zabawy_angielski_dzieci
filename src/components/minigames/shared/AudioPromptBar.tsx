import React from 'react';
import { Turtle, Volume2 } from 'lucide-react';
import { speakEnglish } from '../../../utils/audio';

export type AudioPromptTheme = 'sky' | 'emerald' | 'violet' | 'cyan' | 'amber';

export interface AudioPromptBarProps {
  audioText: string;
  muted: boolean;
  normalRate?: number;
  slowRate?: number;
  theme?: AudioPromptTheme;
  compactIcons?: boolean;
  listenLabel?: string;
  mutedLabel?: string;
  listenTitle?: string;
  slowButtonVariant?: 'outline' | 'amber';
  extraButtons?: React.ReactNode;
  children: React.ReactNode;
}

const THEME_CLASSES: Record<
  AudioPromptTheme,
  {
    container: string;
    listenBtn: string;
    slowBtn: string;
  }
> = {
  sky: {
    container: 'bg-sky-50 border border-sky-200',
    listenBtn: 'bg-sky-500 hover:bg-sky-600 text-white',
    slowBtn:
      'bg-white border border-sky-200 hover:bg-sky-100 text-sky-800',
  },
  emerald: {
    container: 'bg-emerald-50 border border-emerald-200',
    listenBtn: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    slowBtn:
      'bg-white border border-emerald-200 hover:bg-emerald-100 text-emerald-800',
  },
  violet: {
    container: 'bg-violet-50 border border-violet-200',
    listenBtn: 'bg-violet-600 hover:bg-violet-700 text-white',
    slowBtn:
      'bg-white border border-violet-200 hover:bg-violet-100 text-violet-800',
  },
  cyan: {
    container: 'bg-cyan-50 border border-cyan-200',
    listenBtn: 'bg-cyan-600 hover:bg-cyan-700 text-white',
    slowBtn:
      'bg-white border border-cyan-200 hover:bg-cyan-100 text-cyan-800',
  },
  amber: {
    container: 'bg-amber-50 border border-amber-200',
    listenBtn: 'bg-amber-500 hover:bg-amber-600 text-white',
    slowBtn:
      'bg-white border border-amber-200 hover:bg-amber-100 text-amber-800',
  },
};

export const AudioPromptBar: React.FC<AudioPromptBarProps> = ({
  audioText,
  muted,
  normalRate = 0.92,
  slowRate = 0.65,
  theme = 'sky',
  compactIcons = true,
  listenLabel = 'Posłuchaj',
  mutedLabel = 'Wyciszony 🔇',
  listenTitle,
  slowButtonVariant = 'outline',
  extraButtons,
  children,
}) => {
  const palette = THEME_CLASSES[theme];
  const iconCls = compactIcons ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3 ${palette.container}`}
    >
      <div className="space-y-0.5 min-w-0 flex-1">{children}</div>

      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => speakEnglish(audioText, normalRate)}
          title={listenTitle}
          className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl font-bold text-xs shadow-xs ${
            muted
              ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
              : palette.listenBtn
          }`}
        >
          <Volume2 className={iconCls} />
          {muted ? mutedLabel : listenLabel}
        </button>

        <button
          type="button"
          onClick={() => speakEnglish(audioText, slowRate)}
          className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl font-bold text-xs ${
            slowButtonVariant === 'amber'
              ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 px-3'
              : palette.slowBtn
          }`}
        >
          <Turtle className={iconCls} />
          Wolniej
        </button>

        {extraButtons}
      </div>
    </div>
  );
};
