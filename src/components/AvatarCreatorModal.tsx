import React, { useState } from 'react';
import {
  Cat,
  Check,
  Clover,
  Lock,
  Palette,
  ShoppingBag,
  Sparkles,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import { AvatarConfig, EnglishLevel, PlayerProfile } from '../types/game';
import {
  AVATAR_ITEMS,
  AvatarItemDef,
  getShopItems,
  HAIR_COLORS,
  HAIR_STYLES,
  purchaseShopItem,
  SKIN_COLORS,
} from '../data/avatarItems';
import {
  DEFAULT_AVATAR,
  KONICZYNKA_DEFAULT_AVATAR,
  KOTEK_DEFAULT_AVATAR,
  LAURA_DEFAULT_AVATAR,
  LILI_DEFAULT_AVATAR,
} from '../utils/storage';
import { AvatarView } from './AvatarView';
import { playSfx, speakEnglish } from '../utils/audio';

interface AvatarCreatorModalProps {
  existingProfile?: PlayerProfile;
  initialTab?: 'profile' | 'shop';
  onSave: (data: {
    name: string;
    englishLevel: EnglishLevel;
    avatar: AvatarConfig;
  }) => void;
  onPurchaseItem?: (updated: PlayerProfile) => void;
  onClose: () => void;
}

type ShopCategory = 'all' | 'outfit' | 'hat' | 'accessory' | 'pet';

const SHOP_CATEGORY_TABS: { id: ShopCategory; label: string }[] = [
  { id: 'all', label: 'Wszystkie' },
  { id: 'outfit', label: '👕 Stroje' },
  { id: 'hat', label: '🎩 Czapki' },
  { id: 'accessory', label: '🕶️ Dodatki' },
  { id: 'pet', label: '🦊 Zwierzaki' },
];

export const AvatarCreatorModal: React.FC<AvatarCreatorModalProps> = ({
  existingProfile,
  initialTab = 'profile',
  onSave,
  onPurchaseItem,
  onClose,
}) => {
  const [name, setName] = useState(existingProfile?.name ?? '');
  const [englishLevel, setEnglishLevel] = useState<EnglishLevel>(
    existingProfile?.englishLevel ?? 1
  );
  const [avatar, setAvatar] = useState<AvatarConfig>(
    existingProfile?.avatar ?? DEFAULT_AVATAR
  );
  const [activeTab, setActiveTab] = useState<'profile' | 'shop'>(
    existingProfile ? initialTab : 'profile'
  );
  const [shopCategory, setShopCategory] = useState<ShopCategory>('all');
  const [previewOverrides, setPreviewOverrides] = useState<
    Partial<Pick<AvatarConfig, 'outfit' | 'hat' | 'accessory' | 'pet'>>
  >({});
  const [shopFeedback, setShopFeedback] = useState<{
    type: 'ok' | 'hint';
    text: string;
  } | null>(null);

  const unlocked =
    existingProfile?.unlockedItems ??
    AVATAR_ITEMS.filter((i) => i.starter).map((i) => i.id);
  const currentStars = existingProfile?.stars ?? 0;

  const isLili = avatar.characterPreset === 'lili';
  const isLaura = avatar.characterPreset === 'laura';
  const isKoniczynka = avatar.characterPreset === 'koniczynka';
  const isKotek = avatar.characterPreset === 'kotek';
  const isIllustrated = isLili || isLaura || isKoniczynka || isKotek;

  const displayAvatar: AvatarConfig =
    activeTab === 'shop' ? { ...avatar, ...previewOverrides } : avatar;

  const handleSelectPreset = (
    preset: 'lili' | 'laura' | 'koniczynka' | 'kotek' | 'custom'
  ) => {
    playSfx('click');
    const isStarterName = (n: string) => {
      const trimmed = n.trim();
      return (
        !trimmed ||
        trimmed === 'Lili' ||
        trimmed === 'Laura' ||
        trimmed === 'Koniczynka' ||
        trimmed === 'Kotek'
      );
    };
    const isStarterOutfit = (outfit: string) =>
      outfit === DEFAULT_AVATAR.outfit ||
      outfit === LILI_DEFAULT_AVATAR.outfit ||
      outfit === LAURA_DEFAULT_AVATAR.outfit ||
      outfit === KONICZYNKA_DEFAULT_AVATAR.outfit ||
      outfit === KOTEK_DEFAULT_AVATAR.outfit;

    if (preset === 'lili') {
      setAvatar((prev) => ({
        ...prev,
        characterPreset: 'lili',
        outfit:
          !existingProfile && isStarterOutfit(prev.outfit)
            ? LILI_DEFAULT_AVATAR.outfit
            : prev.outfit,
      }));
      if (!existingProfile && isStarterName(name)) {
        setName('Lili');
      }
    } else if (preset === 'laura') {
      setAvatar((prev) => ({
        ...prev,
        characterPreset: 'laura',
        outfit:
          !existingProfile && isStarterOutfit(prev.outfit)
            ? LAURA_DEFAULT_AVATAR.outfit
            : prev.outfit,
      }));
      if (!existingProfile && isStarterName(name)) {
        setName('Laura');
      }
    } else if (preset === 'koniczynka') {
      setAvatar((prev) => ({
        ...prev,
        characterPreset: 'koniczynka',
        outfit:
          !existingProfile && isStarterOutfit(prev.outfit)
            ? KONICZYNKA_DEFAULT_AVATAR.outfit
            : prev.outfit,
      }));
      if (!existingProfile && isStarterName(name)) {
        setName('Koniczynka');
      }
    } else if (preset === 'kotek') {
      setAvatar((prev) => ({
        ...prev,
        characterPreset: 'kotek',
        outfit:
          !existingProfile && isStarterOutfit(prev.outfit)
            ? KOTEK_DEFAULT_AVATAR.outfit
            : prev.outfit,
      }));
      if (!existingProfile && isStarterName(name)) {
        setName('Kotek');
      }
    } else {
      setAvatar((prev) => ({ ...prev, characterPreset: 'custom' }));
      if (
        !existingProfile &&
        (name.trim() === 'Lili' ||
          name.trim() === 'Laura' ||
          name.trim() === 'Koniczynka' ||
          name.trim() === 'Kotek')
      ) {
        setName('');
      }
    }
  };

  const handleSwitchTab = (tab: 'profile' | 'shop') => {
    playSfx('click');
    if (tab === 'profile') {
      // Wycofaj niekupioną przymiarkę po powrocie do edycji profilu
      setPreviewOverrides({});
    }
    setActiveTab(tab);
  };

  const getSafeOwnedAvatar = (): AvatarConfig => {
    const fallback = existingProfile?.avatar ?? DEFAULT_AVATAR;
    const ensureOwned = (slot: 'outfit' | 'hat' | 'accessory' | 'pet') => {
      if (unlocked.includes(avatar[slot])) return avatar[slot];
      if (unlocked.includes(fallback[slot])) return fallback[slot];
      return DEFAULT_AVATAR[slot];
    };
    return {
      ...avatar,
      outfit: ensureOwned('outfit'),
      hat: ensureOwned('hat'),
      accessory: ensureOwned('accessory'),
      pet: ensureOwned('pet'),
    };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    playSfx('correct');
    onSave({
      name:
        name.trim() ||
        (isLili
          ? 'Lili'
          : isLaura
            ? 'Laura'
            : isKoniczynka
              ? 'Koniczynka'
              : isKotek
                ? 'Kotek'
                : 'Bohater'),
      englishLevel,
      avatar: getSafeOwnedAvatar(),
    });
  };

  const handleTryShopItem = (item: AvatarItemDef) => {
    playSfx('click');
    speakEnglish(item.labelEn, 0.92);
    if (unlocked.includes(item.id)) {
      setAvatar((prev) => ({ ...prev, [item.slot]: item.id }));
      setPreviewOverrides((prev) => {
        const next = { ...prev };
        delete next[item.slot];
        return next;
      });
    } else {
      setPreviewOverrides((prev) => ({ ...prev, [item.slot]: item.id }));
    }
  };

  const handleBuyShopItem = (item: AvatarItemDef) => {
    if (!existingProfile) return;
    const res = purchaseShopItem(existingProfile, item.id);
    if (!res.ok) {
      playSfx('wrong');
      if (res.reason === 'insufficient_stars') {
        const missing = (item.shopPrice ?? 0) - currentStars;
        setShopFeedback({
          type: 'hint',
          text: `Brakuje jeszcze ${missing} ⭐ do zakupu „${item.labelPl}”. Graj w przygody, aby zdobyć gwiazdki!`,
        });
      }
      return;
    }

    playSfx('win');
    speakEnglish(res.item.labelEn, 0.92);
    setAvatar((prev) => ({ ...prev, [res.item.slot]: res.item.id }));
    setPreviewOverrides((prev) => {
      const next = { ...prev };
      delete next[res.item.slot];
      return next;
    });
    setShopFeedback({
      type: 'ok',
      text: `🎉 Kupiono i założono: ${res.item.emoji} ${res.item.labelPl} (${res.item.labelEn})!`,
    });
    onPurchaseItem?.(res.profile);
  };

  const renderSlotItems = (
    slot: 'outfit' | 'hat' | 'accessory' | 'pet',
    title: string
  ) => {
    const items = AVATAR_ITEMS.filter((i) => i.slot === slot);
    return (
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
          {title}
        </p>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {items.map((item) => {
            const isUnlocked = unlocked.includes(item.id);
            const isSelected = avatar[slot] === item.id;
            const isShopLocked = !isUnlocked && Boolean(item.shopPrice);
            const canGoShop = isShopLocked && Boolean(existingProfile);

            return (
              <button
                key={item.id}
                type="button"
                disabled={!isUnlocked && !canGoShop}
                onClick={() => {
                  if (isUnlocked) {
                    playSfx('click');
                    setAvatar((prev) => ({ ...prev, [slot]: item.id }));
                  } else if (canGoShop) {
                    playSfx('click');
                    setShopCategory(slot);
                    setActiveTab('shop');
                    setPreviewOverrides((prev) => ({ ...prev, [slot]: item.id }));
                    speakEnglish(item.labelEn, 0.92);
                  }
                }}
                title={
                  isShopLocked
                    ? `Kup w Sklepiku za ${item.shopPrice} ⭐`
                    : !isUnlocked
                    ? 'Do zdobycia w Skrzyni Nagród'
                    : item.labelPl
                }
                className={`relative flex flex-col items-center p-2 rounded-xl border-2 text-center transition ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-50 shadow-sm'
                    : isUnlocked
                    ? 'border-slate-200 bg-white hover:border-emerald-300'
                    : canGoShop
                    ? 'border-amber-200 bg-amber-50/70 hover:border-amber-400 cursor-pointer'
                    : 'border-slate-100 bg-slate-100 opacity-60 cursor-not-allowed'
                }`}
              >
                <span className="text-xl">{item.emoji}</span>
                <span className="text-[11px] font-medium leading-tight mt-1 text-slate-700">
                  {item.labelPl}
                </span>
                {isShopLocked ? (
                  <span className="mt-1 px-1.5 py-0.5 rounded-full bg-amber-200/80 text-amber-950 font-black text-[10px]">
                    🛒 {item.shopPrice} ⭐
                  </span>
                ) : (
                  !isUnlocked && (
                    <Lock className="w-3.5 h-3.5 text-slate-400 absolute top-1.5 right-1.5" />
                  )
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const shopItems = getShopItems().filter(
    (item) => shopCategory === 'all' || item.slot === shopCategory
  );
  const hasPreviewActive =
    activeTab === 'shop' && Object.keys(previewOverrides).length > 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto overflow-x-hidden p-4 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 truncate">
            {existingProfile
              ? activeTab === 'shop'
                ? '🛒 Sklepik Leśnego Kupca'
                : 'Edytuj Bohatera'
              : 'Stwórz Nowego Bohatera'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij okno bohatera"
            className="p-2 rounded-full hover:bg-slate-100 text-slate-500 shrink-0"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Zakładki Profil / Sklepik (tylko dla zapisanych bohaterów) */}
        {existingProfile && (
          <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => handleSwitchTab('profile')}
              className={`py-2 px-3 rounded-xl font-extrabold text-xs sm:text-sm transition ${
                activeTab === 'profile'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              🎨 Profil i Garderoba
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTab('shop')}
              className={`py-2 px-3 rounded-xl font-extrabold text-xs sm:text-sm transition flex items-center justify-center gap-1.5 ${
                activeTab === 'shop'
                  ? 'bg-amber-400 text-amber-950 shadow-sm'
                  : 'text-slate-700 hover:bg-amber-100/60'
              }`}
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>🛒 Sklepik ({currentStars} ⭐)</span>
            </button>
          </div>
        )}

        {/* Podgląd + imię/poziom lub informacja o przymierzalni */}
        <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-5 bg-emerald-50/70 p-4 rounded-2xl border border-emerald-100">
          <div className="flex flex-col items-center gap-1.5 shrink-0">
            <AvatarView avatar={displayAvatar} size="lg" />
            {hasPreviewActive && (
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  setPreviewOverrides({});
                }}
                className="px-2.5 py-1 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-[11px]"
              >
                Zdejmij przymiarkę
              </button>
            )}
          </div>

          {activeTab === 'shop' && existingProfile ? (
            <div className="flex-1 w-full space-y-2 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2">
                <p className="text-lg font-black text-slate-800">
                  {existingProfile.name}
                </p>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-900 font-black text-sm">
                  ⭐ Masz: {currentStars}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 font-medium">
                Kliknij dowolną rzecz poniżej, żeby ją <strong>przymierzyć</strong> na awatarze i
                posłuchać angielskiej nazwy! Przymierzone, niekupione rzeczy nie zapisują się przy
                wyjściu.
              </p>
            </div>
          ) : (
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
                  placeholder="np. Lili, Laura, Koniczynka, Kotek lub Kacper"
                  className="w-full px-4 py-2.5 rounded-xl border-2 border-emerald-300 focus:border-emerald-600 outline-none text-lg font-bold bg-white text-slate-800 placeholder:text-slate-500"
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
                      {lvl === 1
                        ? 'Poziom 1 (Łatwy)'
                        : lvl === 2
                        ? 'Poziom 2 (8 lat)'
                        : 'Poziom 3 (Wyzwanie)'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {activeTab === 'shop' && existingProfile ? (
          <div className="space-y-4">
            {/* Filtry kategorii sklepiku */}
            <div className="flex flex-wrap gap-1.5">
              {SHOP_CATEGORY_TABS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    setShopCategory(cat.id);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                    shopCategory === cat.id
                      ? 'bg-amber-400 border-amber-500 text-amber-950 shadow-xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-amber-300'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {shopFeedback && (
              <div
                className={`p-3 rounded-2xl text-xs sm:text-sm font-bold ${
                  shopFeedback.type === 'ok'
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                {shopFeedback.text}
              </div>
            )}

            {/* Katalog przedmiotów ze Sklepiku */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {shopItems.map((item) => {
                const isOwned = unlocked.includes(item.id);
                const isEquipped = avatar[item.slot] === item.id;
                const isPreviewing = previewOverrides[item.slot] === item.id;
                const price = item.shopPrice ?? 0;
                const canAfford = currentStars >= price;
                const missingStars = Math.max(0, price - currentStars);

                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleTryShopItem(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleTryShopItem(item);
                      }
                    }}
                    className={`rounded-2xl border-2 p-3 flex flex-col justify-between gap-2.5 cursor-pointer transition ${
                      isEquipped
                        ? 'border-emerald-500 bg-emerald-50/70'
                        : isPreviewing
                        ? 'border-amber-400 bg-amber-50 shadow-sm'
                        : isOwned
                        ? 'border-emerald-200 bg-white hover:border-emerald-400'
                        : 'border-slate-200 bg-white hover:border-amber-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-2xl shrink-0">{item.emoji}</span>
                        <div className="min-w-0">
                          <p className="font-extrabold text-sm text-slate-800 truncate">
                            {item.labelPl}
                          </p>
                          <div className="flex items-center gap-1 mt-0.5">
                            <span className="text-xs font-bold text-sky-700 truncate">
                              {item.labelEn}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                speakEnglish(item.labelEn, 0.92);
                              }}
                              title={`Posłuchaj po angielsku: ${item.labelEn}`}
                              aria-label={`Wymów ${item.labelEn}`}
                              className="p-1 rounded-full bg-sky-100 hover:bg-sky-200 text-sky-700 shrink-0"
                            >
                              <Volume2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {isOwned ? (
                        <span className="shrink-0 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-black text-[11px]">
                          ✅ Posiadasz
                        </span>
                      ) : (
                        <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-black text-xs">
                          {price} ⭐
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      {isOwned ? (
                        <button
                          type="button"
                          disabled={isEquipped}
                          onClick={(e) => {
                            e.stopPropagation();
                            playSfx('click');
                            setAvatar((prev) => ({
                              ...prev,
                              [item.slot]: item.id,
                            }));
                            speakEnglish(item.labelEn, 0.92);
                          }}
                          className={`w-full py-2 px-3 rounded-xl font-extrabold text-xs transition ${
                            isEquipped
                              ? 'bg-emerald-600 text-white cursor-default'
                              : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900'
                          }`}
                        >
                          {isEquipped ? 'Założono' : 'Załóż'}
                        </button>
                      ) : (
                        <>
                          <span className="text-[11px] font-bold text-slate-500">
                            {isPreviewing ? '👀 Przymierzone' : 'Kliknij, by przymierzyć'}
                          </span>
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleBuyShopItem(item);
                            }}
                            title={
                              canAfford
                                ? `Kup ${item.labelPl} za ${price} gwiazdek`
                                : `Brakuje jeszcze ${missingStars} ⭐`
                            }
                            className={`px-3 py-2 rounded-xl font-black text-xs shadow-xs transition shrink-0 ${
                              canAfford
                                ? 'bg-amber-400 hover:bg-amber-300 text-amber-950'
                                : 'bg-slate-100 text-slate-600 cursor-not-allowed border border-slate-300'
                            }`}
                          >
                            {canAfford
                              ? `Kup za ${price} ⭐`
                              : `Brakuje ${missingStars} ⭐`}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            {/* Styl bohatera: Lili, Laura, Koniczynka (Ilustracje) vs Własny Awatar */}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Styl bohatera
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                  onClick={() => handleSelectPreset('koniczynka')}
                  className={`flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition ${
                    isKoniczynka
                      ? 'border-lime-600 bg-lime-50 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-lime-400'
                  }`}
                >
                  <img
                    src={`${import.meta.env.BASE_URL}avatars/koniczynka_head.png`}
                    alt="Koniczynka"
                    className="w-11 h-11 rounded-full bg-lime-100 object-contain shrink-0 border border-lime-300"
                  />
                  <div className="min-w-0">
                    <p className="font-extrabold text-sm text-slate-800 flex items-center gap-1">
                      <Clover className="w-3.5 h-3.5 text-lime-700 shrink-0" />
                      <span className="truncate">Koniczynka (Ilustracja)</span>
                    </p>
                    <p className="text-[11px] text-slate-500 font-medium leading-tight">
                      Spinki z kulek + przebieranie
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectPreset('kotek')}
                  className={`flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition ${
                    isKotek
                      ? 'border-sky-500 bg-sky-50 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-sky-300'
                  }`}
                >
                  <img
                    src={`${import.meta.env.BASE_URL}avatars/kotek_head.png`}
                    alt="Kotek"
                    className="w-11 h-11 rounded-full bg-sky-100 object-contain shrink-0 border border-sky-200"
                  />
                  <div className="min-w-0">
                    <p className="font-extrabold text-sm text-slate-800 flex items-center gap-1">
                      <Cat className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      <span className="truncate">Kotek (Ilustracja)</span>
                    </p>
                    <p className="text-[11px] text-slate-500 font-medium leading-tight">
                      Kocie uszka + przebieranie
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectPreset('custom')}
                  className={`flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition sm:col-span-2 ${
                    !isIllustrated
                      ? 'border-emerald-500 bg-emerald-50 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-emerald-300'
                  }`}
                >
                  <span className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-200">
                    <Palette className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-extrabold text-sm text-slate-800 truncate">
                      Własny Awatar
                    </p>
                    <p className="text-[11px] text-slate-500 font-medium leading-tight">
                      Wybierz skórę i fryzurę
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Skóra i włosy (tylko dla Własnego Awatara) lub info dla ilustrowanych postaci */}
            {isLili ? (
              <div className="bg-purple-50 border border-purple-200 rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold text-purple-900">
                ✨ Lili ma swój oryginalny rysunek twarzy i ciemnych włosów — poniżej możesz dowolnie
                zmieniać jej stroje, czapki, dodatki i zwierzaki!
              </div>
            ) : isLaura ? (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold text-amber-950">
                ☀️ Laura ma swój oryginalny rysunek buzi z koczkiem — poniżej możesz dowolnie
                zmieniać jej stroje, czapki, dodatki i zwierzaki!
              </div>
            ) : isKoniczynka ? (
              <div className="bg-lime-50 border border-lime-300 rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold text-lime-950">
                🍀 Koniczynka ma swój oryginalny rysunek buzi z pomarańczowymi spinkami — poniżej
                możesz dowolnie zmieniać jej stroje, czapki, dodatki i zwierzaki!
              </div>
            ) : isKotek ? (
              <div className="bg-sky-50 border border-sky-200 rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold text-sky-950">
                🐱 Kotek ma swój oryginalny rysunek buzi z kocimi uszkami i kucykami — poniżej
                możesz dowolnie zmieniać jej stroje, czapki, dodatki i zwierzaki!
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Kolor skóry
                  </p>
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
                          avatar.skinColor === s.color
                            ? 'border-emerald-500 scale-110'
                            : 'border-white shadow'
                        }`}
                        title={s.label}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Włosy i kolor
                  </p>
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
                            ? 'bg-emerald-600 text-white border-emerald-500'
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
                          avatar.hairColor === hc.color
                            ? 'border-emerald-500 scale-110'
                            : 'border-white shadow'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Ubrania, czapki, dodatki, zwierzaki */}
            {renderSlotItems('outfit', 'Strój (odblokuj w misjach lub kup w Sklepiku!)')}
            {renderSlotItems('hat', 'Nakrycie głowy')}
            {renderSlotItems('accessory', 'Dodatki')}
            {renderSlotItems('pet', 'Zwierzak towarzysz')}
          </>
        )}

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
            className="flex items-center gap-2 px-6 py-3 rounded-2xl font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-200"
          >
            <Check className="w-5 h-5" />
            Zapisz Bohatera
          </button>
        </div>
      </form>
    </div>
  );
};
