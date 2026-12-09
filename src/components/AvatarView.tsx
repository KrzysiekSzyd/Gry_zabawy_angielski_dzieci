import React from 'react';
import { AvatarConfig } from '../types/game';
import { AVATAR_ITEMS } from '../data/avatarItems';

interface AvatarViewProps {
  avatar: AvatarConfig;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const AvatarView: React.FC<AvatarViewProps> = ({ avatar, size = 'md', className = '' }) => {
  const sizeClass =
    size === 'sm' ? 'w-14 h-14' : size === 'lg' ? 'w-32 h-32' : 'w-20 h-20';

  const outfitItem = AVATAR_ITEMS.find((i) => i.id === avatar.outfit);
  const outfitColor = outfitItem?.color || '#10b981';
  const petItem = AVATAR_ITEMS.find((i) => i.id === avatar.pet);

  return (
    <div className={`relative inline-flex items-center justify-center select-none ${sizeClass} ${className}`}>
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
        {/* Tło */}
        <circle cx="50" cy="50" r="46" fill="#e0f2fe" stroke="#ffffff" strokeWidth="4" />

        {/* Włosy z tyłu (długie / kucyki) */}
        {avatar.hairStyle === 'long' && (
          <path d="M26 42 Q22 72 28 84 L72 84 Q78 72 74 42 Z" fill={avatar.hairColor} />
        )}
        {avatar.hairStyle === 'pigtails' && (
          <>
            <circle cx="22" cy="48" r="10" fill={avatar.hairColor} />
            <circle cx="78" cy="48" r="10" fill={avatar.hairColor} />
          </>
        )}

        {/* Tułów / Strój */}
        <path
          d="M25 90 Q28 68 50 68 Q72 68 75 90 Z"
          fill={outfitColor}
        />
        {avatar.outfit === 'outfit_purple' && (
          <path d="M32 70 L50 86 L68 70" fill="none" stroke="#fde047" strokeWidth="3" />
        )}
        {avatar.outfit === 'outfit_amber' && (
          <circle cx="50" cy="81" r="5" fill="#fef3c7" stroke="#92400e" strokeWidth="2" />
        )}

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
