import React, { useId } from 'react';
import { AvatarConfig } from '../types/game';
import { AVATAR_ITEMS } from '../data/avatarItems';

interface AvatarViewProps {
  avatar: AvatarConfig;
  size?: 'sm' | 'md' | 'lg' | 'responsive';
  className?: string;
}

export const AvatarView: React.FC<AvatarViewProps> = ({ avatar, size = 'md', className = '' }) => {
  const clipId = useId();
  const sizeClass =
    size === 'responsive'
      ? 'w-full h-full'
      : size === 'sm'
      ? 'w-14 h-14'
      : size === 'lg'
      ? 'w-32 h-32'
      : 'w-20 h-20';

  const isLili = avatar.characterPreset === 'lili';
  const isLaura = avatar.characterPreset === 'laura';
  const isIllustrated = isLili || isLaura;
  const outfitItem = AVATAR_ITEMS.find((i) => i.id === avatar.outfit);
  const outfitColor = outfitItem?.color || '#10b981';
  const petItem = AVATAR_ITEMS.find((i) => i.id === avatar.pet);
  const liliHeadUrl = `${import.meta.env.BASE_URL}avatars/lili_head.png`;
  const lauraHeadUrl = `${import.meta.env.BASE_URL}avatars/laura_head.png`;

  const renderOutfit = () => (
    <g>
      {/* Tułów / Strój */}
      <path d="M18 96 Q24 67 50 67 Q76 67 82 96 Z" fill={outfitColor} />
      {avatar.outfit === 'outfit_lili' && (
        <g>
          {/* Ściągacz kołnierzyka i spódniczka na dole w stylu Lili */}
          <path d="M32 69 Q50 79 68 69" fill="none" stroke="#8b5cf6" strokeWidth="4" strokeLinecap="round" />
          <path d="M36 69 L37 74 M43 72 L44 77 M50 73 L50 78 M57 72 L56 77 M64 69 L63 74" stroke="#6d28d9" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M20 88 L80 88 L82 96 L18 96 Z" fill="#4c1d95" />
        </g>
      )}
      {avatar.outfit === 'outfit_laura' && (
        <g>
          {/* Czerwony ściągacz, słońce na piersi i plisowana spódniczka Laury */}
          <path d="M32 69 Q50 79 68 69" fill="none" stroke="#dc2626" strokeWidth="4" strokeLinecap="round" />
          <path d="M36 69 L37 74 M43 72 L44 77 M50 73 L50 78 M57 72 L56 77 M64 69 L63 74" stroke="#991b1b" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="50" cy="81" r="4.5" fill="#f97316" stroke="#ea580c" strokeWidth="1.2" />
          <path
            d="M50 74.5 L50 72.5 M50 87.5 L50 89.5 M43.5 81 L41.5 81 M56.5 81 L58.5 81 M45.4 76.4 L43.9 74.9 M54.6 85.6 L56.1 87.1 M54.6 76.4 L56.1 74.9 M45.4 85.6 L43.9 87.1"
            stroke="#ea580c"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path d="M19 89 L81 89 L82 96 L18 96 Z" fill="#b91c1c" />
          <path d="M28 89 L27 96 M39 89 L38 96 M50 89 L50 96 M61 89 L62 96 M72 89 L73 96" stroke="#7f1d1d" strokeWidth="1.4" />
        </g>
      )}
      {avatar.outfit === 'outfit_green' && (
        <g>
          <path d="M37 68 Q50 75 63 68" fill="none" stroke="#047857" strokeWidth="2.5" />
          <rect x="33" y="71" width="4" height="22" rx="1.5" fill="#92400e" />
          <rect x="63" y="71" width="4" height="22" rx="1.5" fill="#92400e" />
        </g>
      )}
      {avatar.outfit === 'outfit_blue' && (
        <g>
          <line x1="50" y1="68" x2="50" y2="96" stroke="#dbeafe" strokeWidth="2.5" />
          <path d="M38 68 L45 75 L50 71 L55 75 L62 68" fill="none" stroke="#93c5fd" strokeWidth="2" />
        </g>
      )}
      {avatar.outfit === 'outfit_red' && (
        <g>
          <rect x="46" y="68" width="8" height="28" fill="#ffffff" opacity="0.9" />
          <rect x="48.5" y="68" width="3" height="28" fill="#1e293b" opacity="0.7" />
        </g>
      )}
      {avatar.outfit === 'outfit_purple' && (
        <path d="M32 70 L50 86 L68 70" fill="none" stroke="#fde047" strokeWidth="3" />
      )}
      {avatar.outfit === 'outfit_amber' && (
        <g>
          <circle cx="50" cy="81" r="5.5" fill="#fef3c7" stroke="#92400e" strokeWidth="2" />
          <path d="M30 76 L70 76" stroke="#fde68a" strokeWidth="2" opacity="0.7" />
        </g>
      )}
    </g>
  );

  return (
    <div className={`relative inline-flex items-center justify-center select-none ${sizeClass} ${className}`}>
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
        <defs>
          <clipPath id={clipId}>
            <circle cx="50" cy="50" r="44" />
          </clipPath>
        </defs>

        {/* Zewnętrzne obramowanie kółka */}
        <circle
          cx="50"
          cy="50"
          r="46"
          fill={isLaura ? '#fef3c7' : isLili ? '#dbeafe' : '#e0f2fe'}
          stroke="#ffffff"
          strokeWidth="4"
        />

        <g clipPath={`url(#${clipId})`}>
          {isLili && (
            <>
              {/* Delikatne bajkowe tło dla Lili */}
              <rect x="4" y="4" width="92" height="92" fill="#e0f2fe" />
              <ellipse cx="50" cy="92" rx="48" ry="18" fill="#bef264" opacity="0.55" />
            </>
          )}
          {isLaura && (
            <>
              {/* Słoneczna łąka w tle dla Laury */}
              <rect x="4" y="4" width="92" height="92" fill="#e0f2fe" />
              <circle cx="76" cy="22" r="10" fill="#fef08a" opacity="0.85" />
              <ellipse cx="50" cy="92" rx="48" ry="18" fill="#a3e635" opacity="0.65" />
            </>
          )}

          {/* Włosy z tyłu (dla własnego awatara SVG) */}
          {!isIllustrated && avatar.hairStyle === 'long' && (
            <path d="M26 42 Q22 72 28 84 L72 84 Q78 72 74 42 Z" fill={avatar.hairColor} />
          )}
          {!isIllustrated && avatar.hairStyle === 'pigtails' && (
            <>
              <circle cx="22" cy="48" r="10" fill={avatar.hairColor} />
              <circle cx="78" cy="48" r="10" fill={avatar.hairColor} />
            </>
          )}

          {/* Strój (wspólny dla wszystkich postaci — dzieci mogą w pełni przebierać także Lili i Laurę!) */}
          {renderOutfit()}

          {isLili ? (
            <>
              {/* Oryginalna wycięta głowa i włosy Lili */}
              <image
                href={liliHeadUrl}
                x="14"
                y="12"
                width="70"
                height="70"
                preserveAspectRatio="xMidYMid meet"
              />

              {/* Szalik (na szyi nad strojem) */}
              {avatar.accessory === 'acc_scarf' && (
                <path d="M36 66 Q50 74 64 66 L61 74 Q50 80 39 74 Z" fill="#e11d48" stroke="#9f1239" strokeWidth="1" />
              )}

              {/* Okulary / Gogle dopasowane do dużych oczu Lili */}
              {avatar.accessory === 'acc_glasses' && (
                <g stroke="#1e293b" strokeWidth="2.1" fill="none">
                  <circle cx="42.5" cy="47" r="7.5" />
                  <circle cx="57.5" cy="47" r="7.5" />
                  <line x1="50" y1="47" x2="50" y2="47" />
                </g>
              )}
              {avatar.accessory === 'acc_goggles' && (
                <g>
                  <rect x="33.5" y="40" width="16" height="13" rx="5" fill="#38bdf8" fillOpacity="0.4" stroke="#f97316" strokeWidth="2.5" />
                  <rect x="50.5" y="40" width="16" height="13" rx="5" fill="#38bdf8" fillOpacity="0.4" stroke="#f97316" strokeWidth="2.5" />
                  <line x1="49.5" y1="46.5" x2="50.5" y2="46.5" stroke="#f97316" strokeWidth="2.5" />
                </g>
              )}

              {/* Czapki dopasowane do czubka głowy Lili */}
              {avatar.hat === 'hat_cap' && (
                <g>
                  <path d="M26 31 Q50 11 74 31 Z" fill="#2563eb" />
                  <path d="M24 31 L81 31 Q81 35 72 35 L26 33 Z" fill="#1d4ed8" />
                </g>
              )}
              {avatar.hat === 'hat_helmet' && (
                <g>
                  <path d="M24 35 Q24 10 50 10 Q76 10 76 35 Z" fill="#ef4444" />
                  <path d="M46 10 L54 10 L54 32 L46 32 Z" fill="#ffffff" />
                </g>
              )}
              {avatar.hat === 'hat_crown' && (
                <path
                  d="M33 26 L37 12 L44 20 L50 10 L56 20 L63 12 L67 26 Z"
                  fill="#f59e0b"
                  stroke="#b45309"
                  strokeWidth="1.5"
                />
              )}
              {avatar.hat === 'hat_winter' && (
                <g>
                  <path d="M26 32 Q50 11 74 32 Z" fill="#06b6d4" />
                  <rect x="25" y="29" width="50" height="6" rx="3" fill="#cffafe" />
                  <circle cx="50" cy="12" r="5" fill="#ffffff" />
                </g>
              )}
            </>
          ) : isLaura ? (
            <>
              {/* Oryginalna wycięta głowa i koczek Laury */}
              <image
                href={lauraHeadUrl}
                x="14"
                y="5"
                width="72"
                height="72"
                preserveAspectRatio="xMidYMid meet"
              />

              {/* Szalik (na szyi nad strojem) */}
              {avatar.accessory === 'acc_scarf' && (
                <path d="M36 66 Q50 74 64 66 L61 74 Q50 80 39 74 Z" fill="#e11d48" stroke="#9f1239" strokeWidth="1" />
              )}

              {/* Okulary / Gogle dopasowane do dużych oczu Laury */}
              {avatar.accessory === 'acc_glasses' && (
                <g stroke="#1e293b" strokeWidth="2.1" fill="none">
                  <circle cx="41" cy="46.8" r="7.5" />
                  <circle cx="58.5" cy="46.3" r="7.5" />
                  <line x1="48.5" y1="46.5" x2="51" y2="46.5" />
                </g>
              )}
              {avatar.accessory === 'acc_goggles' && (
                <g>
                  <rect x="32.5" y="39.5" width="16" height="13" rx="5" fill="#38bdf8" fillOpacity="0.4" stroke="#f97316" strokeWidth="2.5" />
                  <rect x="50.5" y="39" width="16" height="13" rx="5" fill="#38bdf8" fillOpacity="0.4" stroke="#f97316" strokeWidth="2.5" />
                  <line x1="48.5" y1="46" x2="50.5" y2="46" stroke="#f97316" strokeWidth="2.5" />
                </g>
              )}

              {/* Czapki dopasowane do głowy / koczka Laury */}
              {avatar.hat === 'hat_cap' && (
                <g>
                  <path d="M24 31 Q50 7 76 31 Z" fill="#2563eb" />
                  <path d="M22 31 L82 31 Q82 35 72 35 L24 33 Z" fill="#1d4ed8" />
                </g>
              )}
              {avatar.hat === 'hat_helmet' && (
                <g>
                  <path d="M23 36 Q23 8 50 8 Q77 8 77 36 Z" fill="#ef4444" />
                  <path d="M46 8 L54 8 L54 33 L46 33 Z" fill="#ffffff" />
                </g>
              )}
              {avatar.hat === 'hat_crown' && (
                <path
                  d="M36 22 L39 10 L45 17 L50 8 L55 17 L61 10 L64 22 Z"
                  fill="#f59e0b"
                  stroke="#b45309"
                  strokeWidth="1.5"
                />
              )}
              {avatar.hat === 'hat_winter' && (
                <g>
                  <path d="M24 32 Q50 8 76 32 Z" fill="#06b6d4" />
                  <rect x="23" y="29" width="54" height="6" rx="3" fill="#cffafe" />
                  <circle cx="50" cy="10" r="5" fill="#ffffff" />
                </g>
              )}
            </>
          ) : (
            <>
              {/* Szalik */}
              {avatar.accessory === 'acc_scarf' && (
                <path d="M35 68 Q50 76 65 68 L62 76 Q50 82 38 76 Z" fill="#e11d48" />
              )}

              {/* Głowa */}
              <circle cx="50" cy="48" r="22" fill={avatar.skinColor} />

              {/* Włosy z przodu */}
              {avatar.hairStyle === 'short' && (
                <path d="M28 44 Q32 24 50 24 Q68 24 72 44 Q60 34 50 36 Q40 34 28 44 Z" fill={avatar.hairColor} />
              )}
              {avatar.hairStyle === 'spiky' && (
                <path
                  d="M28 44 L30 28 L38 33 L44 20 L52 31 L60 20 L65 33 L72 28 L72 44 Q58 36 50 36 Q42 36 28 44 Z"
                  fill={avatar.hairColor}
                />
              )}
              {(avatar.hairStyle === 'long' || avatar.hairStyle === 'pigtails') && (
                <path d="M28 45 Q34 25 50 25 Q66 25 72 45 Q60 34 50 37 Q40 34 28 45 Z" fill={avatar.hairColor} />
              )}

              {/* Oczy i uśmiech */}
              <circle cx="42" cy="49" r="3" fill="#1e293b" />
              <circle cx="58" cy="49" r="3" fill="#1e293b" />
              <circle cx="43" cy="48" r="1" fill="#ffffff" />
              <circle cx="59" cy="48" r="1" fill="#ffffff" />
              <path d="M43 58 Q50 64 57 58" fill="none" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />

              {/* Okulary / Gogle */}
              {avatar.accessory === 'acc_glasses' && (
                <g stroke="#1e293b" strokeWidth="2" fill="none">
                  <circle cx="42" cy="49" r="6" />
                  <circle cx="58" cy="49" r="6" />
                  <line x1="48" y1="49" x2="52" y2="49" />
                </g>
              )}
              {avatar.accessory === 'acc_goggles' && (
                <g>
                  <rect x="34" y="42" width="14" height="12" rx="4" fill="#38bdf8" fillOpacity="0.45" stroke="#f97316" strokeWidth="2.5" />
                  <rect x="52" y="42" width="14" height="12" rx="4" fill="#38bdf8" fillOpacity="0.45" stroke="#f97316" strokeWidth="2.5" />
                  <line x1="48" y1="48" x2="52" y2="48" stroke="#f97316" strokeWidth="2.5" />
                </g>
              )}

              {/* Czapki */}
              {avatar.hat === 'hat_cap' && (
                <g>
                  <path d="M28 36 Q50 18 72 36 Z" fill="#2563eb" />
                  <path d="M26 36 L78 36 Q78 40 70 40 L28 38 Z" fill="#1d4ed8" />
                </g>
              )}
              {avatar.hat === 'hat_helmet' && (
                <g>
                  <path d="M26 42 Q26 16 50 16 Q74 16 74 42 Z" fill="#ef4444" />
                  <path d="M46 16 L54 16 L54 38 L46 38 Z" fill="#ffffff" />
                </g>
              )}
              {avatar.hat === 'hat_crown' && (
                <path d="M32 32 L36 16 L44 25 L50 14 L56 25 L64 16 L68 32 Z" fill="#f59e0b" stroke="#b45309" strokeWidth="1.5" />
              )}
              {avatar.hat === 'hat_winter' && (
                <g>
                  <path d="M28 37 Q50 16 72 37 Z" fill="#06b6d4" />
                  <rect x="27" y="34" width="46" height="6" rx="3" fill="#cffafe" />
                  <circle cx="50" cy="17" r="5" fill="#ffffff" />
                </g>
              )}
            </>
          )}
        </g>
      </svg>

      {/* Zwierzak towarzysz w rogu */}
      {petItem && petItem.id !== 'pet_none' && (
        <span
          className="absolute -bottom-1 -right-1 bg-white rounded-full shadow border border-amber-200 flex items-center justify-center text-sm w-7 h-7"
          title={petItem.labelPl}
        >
          {petItem.emoji}
        </span>
      )}
    </div>
  );
};
