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
  const isKoniczynka = avatar.characterPreset === 'koniczynka';
  const isKotek = avatar.characterPreset === 'kotek';
  const isIllustrated = isLili || isLaura || isKoniczynka || isKotek;
  const outfitItem = AVATAR_ITEMS.find((i) => i.id === avatar.outfit);
  const outfitColor = outfitItem?.color || '#10b981';
  const petItem = AVATAR_ITEMS.find((i) => i.id === avatar.pet);
  const liliHeadUrl = `${import.meta.env.BASE_URL}avatars/lili_head.png`;
  const lauraHeadUrl = `${import.meta.env.BASE_URL}avatars/laura_head.png`;
  const koniczynkaHeadUrl = `${import.meta.env.BASE_URL}avatars/koniczynka_head.png`;
  const kotekHeadUrl = `${import.meta.env.BASE_URL}avatars/kotek_head.png`;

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
      {avatar.outfit === 'outfit_koniczynka' && (
        <g>
          {/* Jasnozielona bluzeczka, zielone szelki ogrodniczki i pomarańczowe guziki Koniczynki */}
          <path d="M20 82 Q28 67 50 67 Q72 67 80 82 Z" fill="#d9f99d" />
          <path d="M35 68 L37 82 L63 82 L65 68 L58 68 L56 76 L44 76 L42 68 Z" fill="#65a30d" />
          <path d="M20 96 L35 80 L65 80 L80 96 Z" fill="#65a30d" />
          <path d="M44 80 L56 80 L58 96 L42 96 Z" fill="#bef264" />
          <circle cx="40" cy="76" r="3" fill="#f59e0b" stroke="#c2410c" strokeWidth="1.1" />
          <circle cx="60" cy="76" r="3" fill="#f59e0b" stroke="#c2410c" strokeWidth="1.1" />
          <path d="M20 93 Q50 97 80 93" fill="none" stroke="#3f6212" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}
      {avatar.outfit === 'outfit_kotek' && (
        <g>
          {/* Tęczowa koszulka w ukośne pasy z białymi chmurkami Kotka */}
          <path d="M25 69 L60 96" stroke="#fb923c" strokeWidth="4.2" opacity="0.9" />
          <path d="M32 68 L68 96" stroke="#facc15" strokeWidth="3.8" opacity="0.9" />
          <path d="M40 67 L75 94" stroke="#4ade80" strokeWidth="3.8" opacity="0.88" />
          <path d="M20 83 L42 96" stroke="#f472b6" strokeWidth="4" opacity="0.85" />
          <path d="M34 69 Q50 77 66 69" fill="none" stroke="#65a30d" strokeWidth="3.2" strokeLinecap="round" />
          {/* Chmurki */}
          <g fill="#ffffff">
            <circle cx="42" cy="84" r="4.2" />
            <circle cx="47" cy="82.5" r="4.8" />
            <circle cx="53" cy="84" r="4" />
            <circle cx="58" cy="88" r="3.8" />
            <circle cx="63" cy="87" r="4.2" />
          </g>
          {/* Naszyjnik z kuleczką */}
          <path d="M41 69 Q50 79 59 69" fill="none" stroke="#334155" strokeWidth="1.1" />
          <circle cx="50" cy="75.5" r="2.2" fill="#94a3b8" stroke="#334155" strokeWidth="0.9" />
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
      {avatar.outfit === 'outfit_rainbow' && (
        <g>
          <path d="M25 83 Q50 69 75 83" fill="none" stroke="#ef4444" strokeWidth="3.5" />
          <path d="M27 87 Q50 74 73 87" fill="none" stroke="#f59e0b" strokeWidth="3.2" />
          <path d="M29 91 Q50 79 71 91" fill="none" stroke="#22c55e" strokeWidth="3" />
          <path d="M32 95 Q50 84 68 95" fill="none" stroke="#3b82f6" strokeWidth="2.8" />
          <line x1="45" y1="68" x2="45" y2="75" stroke="#fdf2f8" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="55" y1="68" x2="55" y2="75" stroke="#fdf2f8" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}
      {avatar.outfit === 'outfit_astronaut' && (
        <g>
          <ellipse cx="50" cy="69" rx="14" ry="4" fill="#94a3b8" stroke="#334155" strokeWidth="1.5" />
          <rect x="42" y="76" width="16" height="12" rx="3" fill="#ffffff" stroke="#334155" strokeWidth="1.4" />
          <circle cx="46" cy="81" r="2" fill="#ef4444" />
          <circle cx="51" cy="81" r="2" fill="#38bdf8" />
          <rect x="44" y="84" width="12" height="2" rx="1" fill="#0ea5e9" />
          <path d="M24 85 L36 85 M64 85 L76 85" stroke="#f97316" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {avatar.outfit === 'outfit_forest_cloak' && (
        <g>
          <path d="M26 68 L50 88 L74 68 L79 96 L21 96 Z" fill="#166534" opacity="0.92" />
          <path d="M31 69 L50 84 L69 69" fill="none" stroke="#86efac" strokeWidth="2" />
          <circle cx="50" cy="76" r="3.5" fill="#fde047" stroke="#a16207" strokeWidth="1.2" />
        </g>
      )}
      {avatar.outfit === 'outfit_star_dress' && (
        <g>
          <path d="M18 96 Q26 69 50 69 Q74 69 82 96 Z" fill="#4f46e5" />
          <path d="M20 93 Q50 99 80 93" fill="none" stroke="#c7d2fe" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="38" cy="81" r="1.8" fill="#fde047" />
          <circle cx="50" cy="77" r="2.3" fill="#fef08a" />
          <circle cx="62" cy="83" r="1.8" fill="#fde047" />
          <circle cx="44" cy="90" r="1.4" fill="#e0e7ff" />
          <circle cx="58" cy="90" r="1.5" fill="#fde047" />
        </g>
      )}
    </g>
  );

  const renderBackWings = () => {
    if (avatar.accessory !== 'acc_wings') return null;
    return (
      <g opacity="0.92">
        <path
          d="M44 74 Q14 48 16 70 Q18 85 44 82 Z"
          fill="#bae6fd"
          stroke="#38bdf8"
          strokeWidth="1.8"
        />
        <path
          d="M56 74 Q86 48 84 70 Q82 85 56 82 Z"
          fill="#bae6fd"
          stroke="#38bdf8"
          strokeWidth="1.8"
        />
        <path
          d="M44 81 Q20 84 24 95 Q34 98 44 88 Z"
          fill="#e9d5ff"
          stroke="#a855f7"
          strokeWidth="1.4"
        />
        <path
          d="M56 81 Q80 84 76 95 Q66 98 56 88 Z"
          fill="#e9d5ff"
          stroke="#a855f7"
          strokeWidth="1.4"
        />
      </g>
    );
  };

  const renderNeckAccessory = (variant: 'lili' | 'laura' | 'koniczynka' | 'kotek' | 'custom') => {
    const neckY =
      variant === 'custom' ? 68 : variant === 'koniczynka' || variant === 'kotek' ? 67 : 66;
    if (avatar.accessory === 'acc_scarf') {
      return (
        <path
          d={`M35 ${neckY} Q50 ${neckY + 8} 65 ${neckY} L62 ${neckY + 8} Q50 ${neckY + 14} 38 ${neckY + 8} Z`}
          fill="#e11d48"
          stroke="#9f1239"
          strokeWidth="1"
        />
      );
    }
    if (avatar.accessory === 'acc_bowtie') {
      const cy = neckY + 5;
      return (
        <g>
          <path d={`M50 ${cy} L39 ${cy - 4.5} L39 ${cy + 4.5} Z`} fill="#e11d48" stroke="#9f1239" strokeWidth="1" />
          <path d={`M50 ${cy} L61 ${cy - 4.5} L61 ${cy + 4.5} Z`} fill="#e11d48" stroke="#9f1239" strokeWidth="1" />
          <circle cx="50" cy={cy} r="2.6" fill="#be123c" stroke="#fda4af" strokeWidth="0.9" />
        </g>
      );
    }
    return null;
  };

  const renderEyeAccessory = (variant: 'lili' | 'laura' | 'koniczynka' | 'kotek' | 'custom') => {
    const lx =
      variant === 'lili'
        ? 42.5
        : variant === 'laura'
          ? 41
          : variant === 'koniczynka'
            ? 40.3
            : variant === 'kotek'
              ? 41.1
              : 42;
    const ly =
      variant === 'lili'
        ? 47
        : variant === 'laura'
          ? 46.8
          : variant === 'koniczynka'
            ? 47.7
            : variant === 'kotek'
              ? 49
              : 49;
    const rx =
      variant === 'lili'
        ? 57.5
        : variant === 'laura'
          ? 58.5
          : variant === 'koniczynka'
            ? 59
            : variant === 'kotek'
              ? 59.8
              : 58;
    const ry =
      variant === 'lili'
        ? 47
        : variant === 'laura'
          ? 46.3
          : variant === 'koniczynka'
            ? 48.3
            : variant === 'kotek'
              ? 48.6
              : 49;
    const r = variant === 'custom' ? 6 : 7.5;

    if (avatar.accessory === 'acc_glasses') {
      return (
        <g stroke="#1e293b" strokeWidth="2.1" fill="none">
          <circle cx={lx} cy={ly} r={r} />
          <circle cx={rx} cy={ry} r={r} />
          <line x1={lx + r} y1={(ly + ry) / 2} x2={rx - r} y2={(ly + ry) / 2} />
        </g>
      );
    }
    if (avatar.accessory === 'acc_goggles') {
      return (
        <g>
          <rect
            x={lx - r - 1}
            y={ly - r + 0.5}
            width={r * 2 + 1}
            height={r * 1.75}
            rx="5"
            fill="#38bdf8"
            fillOpacity="0.42"
            stroke="#f97316"
            strokeWidth="2.5"
          />
          <rect
            x={rx - r}
            y={ry - r + 0.5}
            width={r * 2 + 1}
            height={r * 1.75}
            rx="5"
            fill="#38bdf8"
            fillOpacity="0.42"
            stroke="#f97316"
            strokeWidth="2.5"
          />
          <line
            x1={lx + r}
            y1={(ly + ry) / 2}
            x2={rx - r}
            y2={(ly + ry) / 2}
            stroke="#f97316"
            strokeWidth="2.5"
          />
        </g>
      );
    }
    if (avatar.accessory === 'acc_sunglasses') {
      const w = r * 2 + 1;
      const h = r * 1.55;
      return (
        <g>
          <rect
            x={lx - r - 0.5}
            y={ly - h / 2}
            width={w}
            height={h}
            rx="3.5"
            fill="#0f172a"
            fillOpacity="0.9"
            stroke="#334155"
            strokeWidth="1.6"
          />
          <rect
            x={rx - r - 0.5}
            y={ry - h / 2}
            width={w}
            height={h}
            rx="3.5"
            fill="#0f172a"
            fillOpacity="0.9"
            stroke="#334155"
            strokeWidth="1.6"
          />
          <line
            x1={lx + r + 0.5}
            y1={(ly + ry) / 2 - 1}
            x2={rx - r - 0.5}
            y2={(ly + ry) / 2 - 1}
            stroke="#334155"
            strokeWidth="2"
          />
          <line x1={lx - 3} y1={ly - 2.5} x2={lx + 2} y2={ly - 4} stroke="#94a3b8" strokeWidth="1.3" strokeLinecap="round" />
          <line x1={rx - 3} y1={ry - 2.5} x2={rx + 2} y2={ry - 4} stroke="#94a3b8" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      );
    }
    if (avatar.accessory === 'acc_star_glasses') {
      const starPath = (cx: number, cy: number) =>
        `M ${cx} ${cy - 8} L ${cx + 2.4} ${cy - 2.6} L ${cx + 8} ${cy - 2} L ${cx + 3.8} ${cy + 1.8} L ${cx + 5} ${cy + 7.5} L ${cx} ${cy + 4.4} L ${cx - 5} ${cy + 7.5} L ${cx - 3.8} ${cy + 1.8} L ${cx - 8} ${cy - 2} L ${cx - 2.4} ${cy - 2.6} Z`;
      return (
        <g>
          <path d={starPath(lx, ly)} fill="#fbbf24" fillOpacity="0.88" stroke="#b45309" strokeWidth="1.4" />
          <path d={starPath(rx, ry)} fill="#fbbf24" fillOpacity="0.88" stroke="#b45309" strokeWidth="1.4" />
          <line x1={lx + 4} y1={(ly + ry) / 2} x2={rx - 4} y2={(ly + ry) / 2} stroke="#b45309" strokeWidth="2" />
        </g>
      );
    }
    return null;
  };

  const renderHat = (variant: 'lili' | 'laura' | 'koniczynka' | 'kotek' | 'custom') => {
    const dy =
      variant === 'custom'
        ? 5
        : variant === 'laura'
          ? -1
          : variant === 'koniczynka'
            ? 1
            : variant === 'kotek'
              ? -2
              : 0;
    const dxScale = variant === 'custom' ? 0.92 : 1;
    const transform =
      dxScale !== 1 || dy !== 0
        ? `translate(${50 * (1 - dxScale)}, ${dy}) scale(${dxScale}, 1)`
        : undefined;

    return (
      <g transform={transform}>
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
        {avatar.hat === 'hat_wizard' && (
          <g>
            <path d="M27 31 L48 5 L68 31 Z" fill="#6d28d9" stroke="#4c1d95" strokeWidth="1.4" />
            <ellipse cx="48" cy="31" rx="26" ry="4.5" fill="#5b21b6" stroke="#4c1d95" strokeWidth="1.2" />
            <path d="M28 28 Q48 25 67 28" fill="none" stroke="#fbbf24" strokeWidth="2.5" />
            <circle cx="48" cy="18" r="2.2" fill="#fde047" />
          </g>
        )}
        {avatar.hat === 'hat_pirate' && (
          <g>
            <path d="M22 30 Q50 9 78 30 L73 20 Q50 12 27 20 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="1.4" />
            <path d="M22 30 Q50 24 78 30" fill="none" stroke="#fbbf24" strokeWidth="2.2" />
            <circle cx="50" cy="21" r="3.2" fill="#f8fafc" />
            <circle cx="49" cy="20.6" r="0.7" fill="#0f172a" />
            <circle cx="51" cy="20.6" r="0.7" fill="#0f172a" />
          </g>
        )}
        {avatar.hat === 'hat_flower_crown' && (
          <g>
            <path d="M26 31 Q50 23 74 31" fill="none" stroke="#16a34a" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="33" cy="28" r="4" fill="#f472b6" />
            <circle cx="33" cy="28" r="1.5" fill="#fef08a" />
            <circle cx="44" cy="25" r="4.2" fill="#fbbf24" />
            <circle cx="44" cy="25" r="1.6" fill="#ffffff" />
            <circle cx="56" cy="25" r="4.2" fill="#38bdf8" />
            <circle cx="56" cy="25" r="1.6" fill="#fef08a" />
            <circle cx="67" cy="28" r="4" fill="#c084fc" />
            <circle cx="67" cy="28" r="1.5" fill="#fef08a" />
          </g>
        )}
        {avatar.hat === 'hat_explorer' && (
          <g>
            <path d="M31 28 Q35 12 50 13 Q65 12 69 28 Z" fill="#b45309" stroke="#78350f" strokeWidth="1.2" />
            <ellipse cx="50" cy="29" rx="28" ry="4.8" fill="#92400e" stroke="#78350f" strokeWidth="1.2" />
            <path d="M31 26 Q50 29 69 26" fill="none" stroke="#fde68a" strokeWidth="2.4" />
          </g>
        )}
      </g>
    );
  };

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
          fill={
            isKotek
              ? '#e0f2fe'
              : isKoniczynka
                ? '#ecfccb'
                : isLaura
                  ? '#fef3c7'
                  : isLili
                    ? '#dbeafe'
                    : '#e0f2fe'
          }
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
          {isKoniczynka && (
            <>
              {/* Zielona łąka i jasne niebo w tle dla Koniczynki */}
              <rect x="4" y="4" width="92" height="92" fill="#e0f2fe" />
              <ellipse cx="22" cy="22" rx="14" ry="6" fill="#ffffff" opacity="0.85" />
              <ellipse cx="78" cy="25" rx="12" ry="5" fill="#ffffff" opacity="0.8" />
              <ellipse cx="50" cy="92" rx="48" ry="19" fill="#a3e635" opacity="0.72" />
              <circle cx="24" cy="84" r="2.2" fill="#fb923c" />
              <circle cx="76" cy="85" r="2" fill="#facc15" />
            </>
          )}
          {isKotek && (
            <>
              {/* Słoneczny park z chmurkami w tle dla Kotka */}
              <rect x="4" y="4" width="92" height="92" fill="#bae6fd" />
              <circle cx="20" cy="20" r="11" fill="#fef08a" opacity="0.8" />
              <ellipse cx="74" cy="22" rx="14" ry="6.5" fill="#ffffff" opacity="0.9" />
              <ellipse cx="66" cy="20" rx="8" ry="5" fill="#ffffff" opacity="0.9" />
              <ellipse cx="50" cy="92" rx="48" ry="18" fill="#86efac" opacity="0.78" />
              <circle cx="22" cy="84" r="2.2" fill="#f472b6" />
              <circle cx="78" cy="85" r="2" fill="#facc15" />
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

          {/* Skrzydła wróżki (zawsze za tułowiem) */}
          {renderBackWings()}

          {/* Strój (wspólny dla wszystkich postaci — dzieci mogą w pełni przebierać także Lili, Laurę, Koniczynkę i Kotka!) */}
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

              {renderNeckAccessory('lili')}
              {renderEyeAccessory('lili')}
              {renderHat('lili')}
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

              {renderNeckAccessory('laura')}
              {renderEyeAccessory('laura')}
              {renderHat('laura')}
            </>
          ) : isKoniczynka ? (
            <>
              {/* Oryginalna wycięta głowa i pomarańczowe spinki Koniczynki */}
              <image
                href={koniczynkaHeadUrl}
                x="12"
                y="8"
                width="76"
                height="76"
                preserveAspectRatio="xMidYMid meet"
              />

              {renderNeckAccessory('koniczynka')}
              {renderEyeAccessory('koniczynka')}
              {renderHat('koniczynka')}
            </>
          ) : isKotek ? (
            <>
              {/* Oryginalna wycięta głowa z kocimi uszkami i kucykami Kotka */}
              <image
                href={kotekHeadUrl}
                x="10"
                y="8"
                width="80"
                height="80"
                preserveAspectRatio="xMidYMid meet"
              />

              {renderNeckAccessory('kotek')}
              {renderEyeAccessory('kotek')}
              {renderHat('kotek')}
            </>
          ) : (
            <>
              {renderNeckAccessory('custom')}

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

              {renderEyeAccessory('custom')}
              {renderHat('custom')}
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
