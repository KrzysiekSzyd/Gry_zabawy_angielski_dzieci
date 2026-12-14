import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  Pause,
  Play,
  Star,
} from 'lucide-react';
import { WordItem } from '../../types/game';
import {
  CATEGORY_LABELS_PL,
  getMiniGameDistractors,
  selectMiniGameWords,
} from '../../data/vocabulary';
import { playSfx, speakEnglish } from '../../utils/audio';
import { shuffleArray } from '../../utils/shuffle';
import { useVoiceAvailability } from '../../utils/useVoiceAvailability';
import { AvatarView } from '../AvatarView';
import { FlightCanvas3D, FlightGateOption, PlaneStyleOption } from './FlightCanvas3D';
import { AudioPromptBar } from './shared/AudioPromptBar';
import { MiniGameRewardScreen } from './shared/MiniGameRewardScreen';
import { useMiniGameProfile } from './shared/useMiniGameProfile';
import { MiniGameResult, StopoverMiniGameProps } from './types';

const PLANE_OPTIONS: PlaneStyleOption[] = [
  {
    id: 'sky_arrow',
    namePl: 'Błękitna Strzała',
    nameEn: 'Sky Arrow',
    emoji: '✈️',
    bodyHex: '#38bdf8',
    wingHex: '#f8fafc',
    stripeHex: '#0284c7',
    taglinePl: 'Klasyczny dwupłatowiec do podniebnych akrobacji',
  },
  {
    id: 'sun_hawk',
    namePl: 'Słoneczny Jastrząb',
    nameEn: 'Sun Hawk',
    emoji: '🛩️',
    bodyHex: '#f59e0b',
    wingHex: '#fef08a',
    stripeHex: '#ea580c',
    taglinePl: 'Złote skrzydła błyszczące wysoko w chmurach',
  },
  {
    id: 'forest_bee',
    namePl: 'Szmaragdowy Lot',
    nameEn: 'Emerald Flyer',
    emoji: '🛫',
    bodyHex: '#10b981',
    wingHex: '#d1fae5',
    stripeHex: '#059669',
    taglinePl: 'Zwinny i lekki samolocik zwiadowczy',
  },
];

type FlightPhase = 'choose_plane' | 'flying' | 'summary';

export const AirportFlightGame: React.FC<StopoverMiniGameProps> = ({
  node,
  player,
  physicsLevel,
  previousVisits,
  onUpdateProfile,
  onComplete,
  onCancel,
}) => {
  const [phase, setPhase] = useState<FlightPhase>('choose_plane');
  const [selectedPlane, setSelectedPlane] = useState<PlaneStyleOption>(PLANE_OPTIONS[0]);

  const [targets] = useState<WordItem[]>(() =>
    selectMiniGameWords(player.englishLevel, player.wordStats, 6, [
      'weather',
      'animals',
      'clothes',
      'colors',
      'nature',
      'food',
      'toys',
    ])
  );

  const { muted, voiceUnavailable } = useVoiceAvailability();
  const [roundIdx, setRoundIdx] = useState(0);
  const [waveAttempt, setWaveAttempt] = useState(0);
  const [eliminatedIds, setEliminatedIds] = useState<string[]>([]);
  const [hadMistake, setHadMistake] = useState(false);
  const [totalMistakes, setTotalMistakes] = useState(0);
  const [hintStage, setHintStage] = useState<0 | 1 | 2>(0);
  const [usedFullHintOnRound, setUsedFullHintOnRound] = useState(false);
  const [fullHintsUsed, setFullHintsUsed] = useState(0);
  const [bonusStars, setBonusStars] = useState(0);
  const [finishRun, setFinishRun] = useState(false);
  const [paused, setPaused] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'hint' | 'info'; text: string } | null>(null);
  const [summaryResult, setSummaryResult] = useState<MiniGameResult | null>(null);

  const { recordAttempt, grantCompletionReward } = useMiniGameProfile(
    player,
    onUpdateProfile
  );

  const currentTarget = targets[roundIdx];

  const baseRoundOptions = useMemo<WordItem[]>(() => {
    if (!currentTarget) return [];
    const distractors = getMiniGameDistractors(currentTarget, player.englishLevel, 2);
    return shuffleArray([currentTarget, ...distractors]);
  }, [currentTarget, player.englishLevel]);

  const gateOptions = useMemo<FlightGateOption[]>(() => {
    if (!currentTarget) return [];
    return baseRoundOptions.map((w) => ({
      word: w,
      isTarget: w.id === currentTarget.id,
      eliminated: eliminatedIds.includes(w.id),
    }));
  }, [baseRoundOptions, currentTarget, eliminatedIds]);

  useEffect(() => {
    if (phase === 'flying' && !finishRun && currentTarget) {
      const t = window.setTimeout(() => speakEnglish(currentTarget.en, 0.9), 260);
      return () => window.clearTimeout(t);
    }
  }, [phase, roundIdx, finishRun, currentTarget]);

  const finishFlight = () => {
    if (summaryResult) return;
    playSfx('win');
    const effectiveMistakes = totalMistakes + fullHintsUsed;
    const masteryStars: 1 | 2 | 3 =
      effectiveMistakes === 0 ? 3 : effectiveMistakes <= 2 ? 2 : 1;
    const starsEarned = 6 + (masteryStars === 3 ? 2 : 0) + Math.min(4, bonusStars);

    const result = grantCompletionReward({
      starsEarned,
      masteryStars,
      grantChestItem: node.givesKey && previousVisits === 0,
    });

    setSummaryResult(result);
    setPhase('summary');
  };

  const handleGatePass = (word: WordItem, isTarget: boolean) => {
    if (!currentTarget || finishRun) return;

    if (isTarget) {
      playSfx('correct');
      recordAttempt(currentTarget.id, {
        outcome:
          hadMistake || usedFullHintOnRound
            ? 'correct_after_mistake'
            : 'correct_first_try',
      });

      setBanner({
        type: 'ok',
        text: `✈️ Świetny przelot! „${currentTarget.en}” = ${currentTarget.emoji} (${currentTarget.pl})!`,
      });

      if (roundIdx + 1 < targets.length) {
        setRoundIdx((prev) => prev + 1);
        setWaveAttempt(0);
        setEliminatedIds([]);
        setHadMistake(false);
        setHintStage(0);
        setUsedFullHintOnRound(false);
      } else {
        setFinishRun(true);
        setWaveAttempt((prev) => prev + 1);
        setBanner({
          type: 'ok',
          text: '🌈 Wszystkie słowa zaliczone! Wleć w Tęczową Bramę Mety!',
        });
      }
    } else {
      playSfx('wrong');
      setHadMistake(true);
      setTotalMistakes((prev) => prev + 1);
      setHintStage(2);
      setEliminatedIds((prev) => (prev.includes(word.id) ? prev : [...prev, word.id]));

      recordAttempt(currentTarget.id, { outcome: 'mistake' });

      setBanner({
        type: 'hint',
        text: `To był „${word.pl}” (${word.en}). Szukamy: „${currentTarget.pl}” — spróbuj jeszcze raz!`,
      });
      speakEnglish(currentTarget.en, 0.74);
      setWaveAttempt((prev) => prev + 1);
    }
  };

  const handleGateMissedAll = () => {
    if (!currentTarget || finishRun) return;
    playSfx('whoosh');
    setBanner({
      type: 'info',
      text: 'Przelot obok bramek — robimy szybki nawrót bez utraty punktów!',
    });
    speakEnglish(currentTarget.en, 0.85);
    setWaveAttempt((prev) => prev + 1);
  };

  const showPolishOnGates =
    player.englishLevel === 1 && hintStage < 2 && !hadMistake;
  const roundKey = finishRun ? 9999 : roundIdx * 100 + waveAttempt;

  return (
    <div className="fixed inset-0 z-50 bg-sky-950/75 backdrop-blur-xs flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-3xl p-4 sm:p-6 shadow-2xl border-2 border-sky-300 space-y-4 my-auto overflow-x-hidden">
        {/* Nagłówek */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <AvatarView avatar={player.avatar} size="sm" />
            <div>
              <p className="text-xs font-extrabold uppercase text-sky-600">
                {node.emoji} {node.namePl} • Wizyta #{previousVisits + 1}
              </p>
              <h2 className="text-lg sm:text-xl font-black text-slate-800">
                {phase === 'choose_plane'
                  ? 'Lot 3D w chmurach — wybierz samolot'
                  : phase === 'flying'
                    ? finishRun
                      ? 'Finałowy przelot do mety!'
                      : `Bramka ${roundIdx + 1} z ${targets.length}`
                    : 'Bezpieczne lądowanie!'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {phase === 'flying' && (
              <>
                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-100 text-amber-900 font-black text-xs">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />+
                  {bonusStars}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    setPaused((p) => !p);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-900 font-bold text-xs"
                >
                  {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  {paused ? 'Wznów' : 'Pauza'}
                </button>
              </>
            )}

            {phase !== 'summary' && (
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Plansza
              </button>
            )}
          </div>
        </div>

        {/* Faza 1: Wybór samolotu */}
        {phase === 'choose_plane' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3.5 text-sm font-semibold text-sky-950">
              🛫 Wybierz swój samolot! W locie 3D usłyszysz angielskie słówko i zobaczysz{' '}
              <strong>3 podniebne bramki</strong> — wleć w pasującą, zbieraj gwiazdki ⭐ i
              omijaj chmury burzowe ⚡!
              <span className="block text-xs text-sky-700 mt-1">
                Poziom fizyki {physicsLevel}/3 (
                {physicsLevel === 1
                  ? 'spokojny lot i duże pierścienie'
                  : physicsLevel === 2
                    ? 'średnia prędkość i chmury burzowe'
                    : 'szybki lot i węższe pierścienie'}
                )
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {PLANE_OPTIONS.map((plane) => {
                const active = selectedPlane.id === plane.id;
                return (
                  <button
                    key={plane.id}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setSelectedPlane(plane);
                    }}
                    className={`rounded-2xl p-4 border-2 text-left transition flex flex-col gap-2 ${
                      active
                        ? 'border-sky-500 bg-sky-50 shadow-md scale-[1.01]'
                        : 'border-slate-200 bg-white hover:border-sky-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-3xl">{plane.emoji}</span>
                      <span
                        className="w-6 h-6 rounded-full border border-slate-200"
                        style={{ backgroundColor: plane.bodyHex }}
                      />
                    </div>
                    <div>
                      <p className="font-black text-slate-800">{plane.namePl}</p>
                      <p className="text-xs font-bold text-sky-700">{plane.nameEn}</p>
                    </div>
                    <p className="text-xs text-slate-600 font-medium">{plane.taglinePl}</p>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => {
                  playSfx('whoosh');
                  setPhase('flying');
                }}
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-lg shadow-lg active:scale-95 transition"
              >
                🛫 Startuj w chmury!
              </button>
            </div>
          </div>
        )}

        {/* Faza 2: Lot 3D Three.js */}
        {phase === 'flying' && currentTarget && (
          <div className="space-y-3">
            {/* Pasek postępu i komenda językowa */}
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-500 transition-all duration-300"
                style={{
                  width: `${finishRun ? 100 : ((roundIdx + 0.5) / targets.length) * 100}%`,
                }}
              />
            </div>

            {finishRun ? (
              <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3">
                <p className="text-[11px] font-extrabold uppercase text-sky-700">
                  Meta!
                </p>
                <p className="text-xl sm:text-2xl font-black text-slate-900">
                  🌈 Tęczowa Brama Mety!
                </p>
              </div>
            ) : (
              <AudioPromptBar
                audioText={currentTarget.en}
                muted={muted}
                theme="sky"
                compactIcons={false}
                slowButtonVariant="amber"
                extraButtons={
                  hintStage < 2 ? (
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('click');
                        if (hintStage === 0) {
                          setHintStage(1);
                          speakEnglish(currentTarget.en, 0.72);
                        } else {
                          setHintStage(2);
                          speakEnglish(currentTarget.en, 0.72);
                          if (!hadMistake && !usedFullHintOnRound) {
                            setUsedFullHintOnRound(true);
                            setFullHintsUsed((prev) => prev + 1);
                          }
                        }
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-sky-200 hover:bg-sky-100 text-sky-900 font-bold text-xs"
                    >
                      <Eye className="w-4 h-4" />
                      {hintStage === 0
                        ? player.englishLevel >= 3 && !muted && !voiceUnavailable
                          ? 'Pokaż napis'
                          : 'Podpowiedź'
                        : 'Znaczenie PL'}
                    </button>
                  ) : undefined
                }
              >
                <p className="text-[11px] font-extrabold uppercase text-sky-700">
                  Wleć w bramkę ze słowem:
                </p>
                <p className="text-xl sm:text-2xl font-black text-slate-900">
                  {player.englishLevel >= 3 &&
                  hintStage === 0 &&
                  !muted &&
                  !voiceUnavailable
                    ? '🎧 Posłuchaj uważnie!'
                    : currentTarget.en}
                  {hintStage >= 2 && (
                    <span className="ml-2 text-sm font-bold text-amber-700">
                      ({currentTarget.pl})
                    </span>
                  )}
                </p>
                {((player.englishLevel >= 3 &&
                  hintStage === 0 &&
                  (muted || voiceUnavailable)) ||
                  hintStage >= 1) && (
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {player.englishLevel >= 3 &&
                      hintStage === 0 &&
                      (muted || voiceUnavailable) && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                          🔇{' '}
                          {muted
                            ? 'Dźwięk wyciszony — napis odkryty'
                            : 'Brak głosu EN — napis odkryty'}
                        </span>
                      )}
                    {hintStage >= 1 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 text-[11px] font-bold">
                        {CATEGORY_LABELS_PL[currentTarget.category].emoji} Kategoria:{' '}
                        {CATEGORY_LABELS_PL[currentTarget.category].label}
                      </span>
                    )}
                  </div>
                )}
              </AudioPromptBar>
            )}

            <FlightCanvas3D
              planeStyle={selectedPlane}
              playerAvatar={player.avatar}
              physicsLevel={physicsLevel}
              roundKey={roundKey}
              gateOptions={gateOptions}
              showPolishOnGates={showPolishOnGates}
              finishRun={finishRun}
              paused={paused}
              onGatePass={handleGatePass}
              onGateMissedAll={handleGateMissedAll}
              onStarPickup={() => {
                playSfx('star');
                setBonusStars((s) => s + 1);
              }}
              onObstacleHit={() => {
                playSfx('crack');
                setBanner({
                  type: 'hint',
                  text: '⚡ Turbulencje! Trzymaj mocno stery i leć dalej!',
                });
              }}
              onFinishArchPassed={finishFlight}
            />

            {banner && (
              <div
                className={`p-3 rounded-2xl text-center font-bold text-sm ${
                  banner.type === 'ok'
                    ? 'bg-emerald-100 text-emerald-800'
                    : banner.type === 'hint'
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-sky-100 text-sky-900'
                }`}
              >
                {banner.text}
              </div>
            )}
          </div>
        )}

        {/* Faza 3: Podsumowanie */}
        {phase === 'summary' && summaryResult && (
          <MiniGameRewardScreen
            icon="✈️🏆"
            title={`Brawo, Kapitanie ${player.name}!`}
            result={summaryResult}
            ratingLabel="Ocena lotu"
            keyBadgeText={
              node.givesKey && previousVisits === 0
                ? 'Zdobywasz Klucz Chmurnego Lotniska!'
                : undefined
            }
            onContinue={() => onComplete(summaryResult)}
          />
        )}
      </div>
    </div>
  );
};

export default AirportFlightGame;
