import React, { useState } from 'react';
import { Lock, Check, X, Sparkles, Palette, Sun } from 'lucide-react';
import { AvatarConfig, EnglishLevel, PlayerProfile } from '../types/game';
import { AVATAR_ITEMS, HAIR_COLORS, HAIR_STYLES, SKIN_COLORS } from '../data/avatarItems';
import { DEFAULT_AVATAR, LAURA_DEFAULT_AVATAR, LILI_DEFAULT_AVATAR } from '../utils/storage';
import { AvatarView } from './AvatarView';
import { playSfx } from '../utils/audio';

interface AvatarCreatorModalProps {
  existingProfile?: PlayerProfile;
  onSave: (data: { name: string; englishLevel: EnglishLevel; avatar: AvatarConfig }) => void;
  onClose: () => void;
}

export const AvatarCreatorModal: React.FC<AvatarCreatorModalProps> = ({
  existingProfile,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(existingProfile?.name ?? '');
  const [englishLevel, setEnglishLevel] = useState<EnglishLevel>(existingProfile?.englishLevel ?? 1);
  const [avatar, setAvatar] = useState<AvatarConfig>(existingProfile?.avatar ?? DEFAULT_AVATAR);

  const unlocked =
    existingProfile?.unlockedItems ?? AVATAR_ITEMS.filter((i) => i.starter).map((i) => i.id);
  const isLili = avatar.characterPreset === 'lili';
  const isLaura = avatar.characterPreset === 'laura';
  const isIllustrated = isLili || isLaura;

  const handleSelectPreset = (preset: 'lili' | 'laura' | 'custom') => {
    playSfx('click');
    if (preset === 'lili') {
      setAvatar((prev) => ({
        ...prev,
        characterPreset: 'lili',
        outfit:
          !existingProfile &&
          (prev.outfit === DEFAULT_AVATAR.outfit || prev.outfit === LAURA_DEFAULT_AVATAR.outfit)
            ? LILI_DEFAULT_AVATAR.outfit
            : prev.outfit,
      }));
      if (!existingProfile && (!name.trim() || name.trim() === 'Laura')) {
        setName('Lili');
      }
    } else if (preset === 'laura') {
      setAvatar((prev) => ({
        ...prev,
        characterPreset: 'laura',
        outfit:
          !existingProfile &&
          (prev.outfit === DEFAULT_AVATAR.outfit || prev.outfit === LILI_DEFAULT_AVATAR.outfit)
            ? LAURA_DEFAULT_AVATAR.outfit
            : prev.outfit,
      }));
      if (!existingProfile && (!name.trim() || name.trim() === 'Lili')) {
        setName('Laura');
      }
    } else {
      setAvatar((prev) => ({ ...prev, characterPreset: 'custom' }));
      if (!existingProfile && (name.trim() === 'Lili' || name.trim() === 'Laura')) {
        setName('');
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    playSfx('correct');
    onSave({
      name: name.trim() || (isLili ? 'Lili' : isLaura ? 'Laura' : 'Bohater'),
      englishLevel,
      avatar,
    });
  };

  const renderSlotItems = (slot: 'outfit' | 'hat' | 'accessory' | 'pet', title: string) => {
    const items = AVATAR_ITEMS.filter((i) => i.slot === slot);
    return (
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{title}</p>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {items.map((item) => {
            const isUnlocked = unlocked.includes(item.id);
            const isSelected = avatar[slot] === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!isUnlocked}
                onClick={() => {
                  playSfx('click');
                  setAvatar((prev) => ({ ...prev, [slot]: item.id }));
                }}
                className={`relative flex flex-col items-center p-2 rounded-xl border-2 text-center transition ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-50 shadow-sm'
                    : isUnlocked
                    ? 'border-slate-200 bg-white hover:border-emerald-300'
                    : 'border-slate-100 bg-slate-100 opacity-60 cursor-not-allowed'
                }`}
              >
                <span className="text-xl">{item.emoji}</span>
                <span className="text-[11px] font-medium leading-tight mt-1 text-slate-700">
                  {item.labelPl}
                </span>
                {!isUnlocked && (
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute top-1.5 right-1.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800">
            {existingProfile ? 'Edytuj Bohatera' : 'Stwórz Nowego Bohatera'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 text-slate-500"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Podgląd + imię + poziom angielskiego */}
        <div className="flex flex-col sm:flex-row items-center gap-5 bg-emerald-50/70 p-4 rounded-2xl border border-emerald-100">
          <AvatarView avatar={avatar} size="lg" />
          <div className="flex-1 w-full space-y-3">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                Imię gracza
              </label>
              <input
                type="text"
                maxLength={16}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="np. Lili, Laura lub Kacper"
                className="w-full px-4 py-2.5 rounded-xl border-2 border-emerald-200 focus:border-emerald-500 outline-none text-lg font-bold bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                Poziom angielskiego (Tiger &amp; Friends)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {([1, 2, 3] as EnglishLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setEnglishLevel(lvl);
                    }}
                    className={`py-2 px-2 rounded-xl border-2 text-xs sm:text-sm font-bold transition ${
                      englishLevel === lvl
                        ? 'border-amber-500 bg-amber-100 text-amber-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-amber-300'
                    }`}
                  >
                    {lvl === 1 ? 'Poziom 1 (Łatwy)' : lvl === 2 ? 'Poziom 2 (8 lat)' : 'Poziom 3 (Wyzwanie)'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Styl bohatera: Lili (Ilustracja) vs Laura (Ilustracja) vs Własny Awatar */}
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Styl bohatera</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => handleSelectPreset('lili')}
              className={`flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition ${
                isLili
                  ? 'border-purple-500 bg-purple-50 shadow-sm'
                  : 'border-slate-200 bg-white hover:border-purple-300'
              }`}
            >
              <img
                src={`${import.meta.env.BASE_URL}avatars/lili_head.png`}
                alt="Lili"
                className="w-11 h-11 rounded-full bg-sky-100 object-contain shrink-0 border border-purple-200"
              />
              <div className="min-w-0">
                <p className="font-extrabold text-sm text-slate-800 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                  <span className="truncate">Lili (Ilustracja)</span>
                </p>
                <p className="text-[11px] text-slate-500 font-medium leading-tight">
                  Oryginalna buzia + przebieranie
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleSelectPreset('laura')}
              className={`flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition ${
                isLaura
                  ? 'border-amber-500 bg-amber-50 shadow-sm'
                  : 'border-slate-200 bg-white hover:border-amber-300'
              }`}
            >
              <img
                src={`${import.meta.env.BASE_URL}avatars/laura_head.png`}
                alt="Laura"
                className="w-11 h-11 rounded-full bg-amber-100 object-contain shrink-0 border border-amber-200"
              />
              <div className="min-w-0">
                <p className="font-extrabold text-sm text-slate-800 flex items-center gap-1">
                  <Sun className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span className="truncate">Laura (Ilustracja)</span>
                </p>
                <p className="text-[11px] text-slate-500 font-medium leading-tight">
                  Oryginalny koczek + przebieranie
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleSelectPreset('custom')}
              className={`flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition ${
                !isIllustrated
                  ? 'border-emerald-500 bg-emerald-50 shadow-sm'
                  : 'border-slate-200 bg-white hover:border-emerald-300'
              }`}
            >
              <span className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-200">
                <Palette className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="font-extrabold text-sm text-slate-800 truncate">Własny Awatar</p>
                <p className="text-[11px] text-slate-500 font-medium leading-tight">
                  Wybierz skórę i fryzurę
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Skóra i włosy (tylko dla Własnego Awatara) lub info dla Lili / Laury */}
        {isLili ? (
          <div className="bg-purple-50 border border-purple-200 rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold text-purple-900">
            ✨ Lili ma swój oryginalny rysunek twarzy i ciemnych włosów — poniżej możesz dowolnie zmieniać jej stroje, czapki, dodatki i zwierzaki!
          </div>
        ) : isLaura ? (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold text-amber-950">
            ☀️ Laura ma swój oryginalny rysunek buzi z koczkiem — poniżej możesz dowolnie zmieniać jej stroje, czapki, dodatki i zwierzaki!
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Kolor skóry</p>
              <div className="flex gap-2">
                {SKIN_COLORS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setAvatar((prev) => ({ ...prev, skinColor: s.color }));
                    }}
                    style={{ backgroundColor: s.color }}
                    className={`w-9 h-9 rounded-full border-4 transition ${
                      avatar.skinColor === s.color ? 'border-emerald-500 scale-110' : 'border-white shadow'
                    }`}
                    title={s.label}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Włosy i kolor</p>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {HAIR_STYLES.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setAvatar((prev) => ({ ...prev, hairStyle: h.id }));
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                      avatar.hairStyle === h.id
                        ? 'bg-emerald-500 text-white border-emerald-500'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                {HAIR_COLORS.map((hc) => (
                  <button
                    key={hc.id}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setAvatar((prev) => ({ ...prev, hairColor: hc.color }));
                    }}
                    style={{ backgroundColor: hc.color }}
                    className={`w-7 h-7 rounded-full border-2 transition ${
                      avatar.hairColor === hc.color ? 'border-emerald-500 scale-110' : 'border-white shadow'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Ubrania, czapki, dodatki, zwierzaki */}
        {renderSlotItems('outfit', 'Strój (odblokuj więcej w misjach!)')}
        {renderSlotItems('hat', 'Nakrycie głowy')}
        {renderSlotItems('accessory', 'Dodatki')}
        {renderSlotItems('pet', 'Zwierzak towarzysz')}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-3 rounded-2xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200"
          >
            Anuluj
          </button>
          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-3 rounded-2xl font-extrabold text-white bg-emerald-500 hover:bg-emerald-600 shadow-lg shadow-emerald-200"
          >
            <Check className="w-5 h-5" />
            Zapisz Bohatera
          </button>
        </div>
      </form>
    </div>
  );
};
