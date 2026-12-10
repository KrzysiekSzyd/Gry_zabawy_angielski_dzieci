import React, { useEffect, useState } from 'react';
import { Volume2, X, Sparkles } from 'lucide-react';
import { MushroomMessage, PlayerProfile } from '../types/game';
import { MUSHROOM_PRESETS } from '../data/vocabulary';
import { AvatarView } from './AvatarView';
import { playSfx, speakEnglish } from '../utils/audio';

interface PlantMushroomModalProps {
  author: PlayerProfile;
  nodeName: string;
  onPlant: (msg: Omit<MushroomMessage, 'id' | 'nodeId' | 'createdAt'>) => void;
  onClose: () => void;
}

export const PlantMushroomModal: React.FC<PlantMushroomModalProps> = ({
  author,
  nodeName,
  onPlant,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string>(MUSHROOM_PRESETS[0].id);
  const [customNote, setCustomNote] = useState('');

  const selectedPreset =
    MUSHROOM_PRESETS.find((p) => p.id === selectedId) || MUSHROOM_PRESETS[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    playSfx('star');
    onPlant({
      authorId: author.id,
      authorName: author.name,
      authorAvatar: author.avatar,
      emoji: selectedPreset.emoji,
      textEn: selectedPreset.textEn,
      textPl: customNote.trim()
        ? `${selectedPreset.textPl} („${customNote.trim()}”)`
        : selectedPreset.textPl,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl w-full max-w-lg p-5 sm:p-6 shadow-2xl border-2 border-rose-200 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-3xl">🍄</span>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-800">
                Posadź Grzybek-Wiadomość
              </h2>
              <p className="text-xs font-bold text-slate-500">
                Miejsce: {nodeName} • Zniknie, gdy ktoś go otworzy!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-extrabold uppercase text-slate-500">
            Wybierz hasło po angielsku (kliknij, aby posłuchać):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {MUSHROOM_PRESETS.map((preset) => {
              const active = preset.id === selectedId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    setSelectedId(preset.id);
                    speakEnglish(preset.textEn, 0.92);
                  }}
                  className={`flex items-center gap-2.5 p-3 rounded-2xl border-2 text-left transition ${
                    active
                      ? 'border-rose-500 bg-rose-50 shadow-xs'
                      : 'border-slate-200 hover:border-rose-200'
                  }`}
                >
                  <span className="text-2xl shrink-0">{preset.emoji}</span>
                  <div className="min-w-0">
                    <p className="font-extrabold text-sm text-slate-800 leading-snug">
                      {preset.textEn}
                    </p>
                    <p className="text-xs text-slate-500 font-medium leading-snug">
                      {preset.textPl}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-extrabold uppercase text-slate-500">
            Opcjonalny dopisek niespodzianka (max 60 znaków):
          </label>
          <input
            type="text"
            maxLength={60}
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder="np. Czekam przy Zamku!"
            className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-rose-400 focus:outline-none font-bold text-sm text-slate-800"
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm"
          >
            Anuluj
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-black text-sm shadow"
          >
            🍄 Posadź Grzybek!
          </button>
        </div>
      </form>
    </div>
  );
};

interface OpenMushroomModalProps {
  mushroom: MushroomMessage;
  finderName: string;
  onCollect: () => void;
}

export const OpenMushroomModal: React.FC<OpenMushroomModalProps> = ({
  mushroom,
  finderName,
  onCollect,
}) => {
  useEffect(() => {
    if (mushroom.textEn) {
      const t = window.setTimeout(() => speakEnglish(mushroom.textEn!, 0.9), 220);
      return () => window.clearTimeout(t);
    }
  }, [mushroom]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl border-2 border-amber-300 text-center space-y-5">
        <div className="flex items-center justify-center gap-3">
          <AvatarView avatar={mushroom.authorAvatar} size="md" />
          <span className="text-5xl animate-bounce">🍄</span>
        </div>

        <div>
          <p className="text-xs font-extrabold uppercase text-rose-500">
            Niespodzianka dla {finderName}!
          </p>
          <h2 className="text-xl font-black text-slate-800 mt-0.5">
            {mushroom.authorName} zostawił(a) Ci grzybek:
          </h2>
        </div>

        <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200 space-y-2">
          <div className="text-3xl">{mushroom.emoji}</div>
          {mushroom.textEn && (
            <p className="text-xl font-black text-slate-900">„{mushroom.textEn}”</p>
          )}
          <p className="text-sm font-bold text-slate-600">{mushroom.textPl}</p>
          {mushroom.textEn && (
            <button
              type="button"
              onClick={() => speakEnglish(mushroom.textEn!, 0.9)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs shadow-xs"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Posłuchaj
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            playSfx('star');
            onCollect();
          }}
          className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-base shadow-lg"
        >
          <Sparkles className="w-5 h-5" />
          Super! (+1 ⭐) — Grzybek znika
        </button>
      </div>
    </div>
  );
};
