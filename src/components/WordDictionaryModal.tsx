import React, { useMemo, useState } from 'react';
import { BookOpen, Volume2, X, Sparkles, Keyboard } from 'lucide-react';
import { PlayerProfile, WordCategory, WordItem, WordMasteryStat } from '../types/game';
import { ALL_DICTIONARY_WORDS, CATEGORY_LABELS_PL } from '../data/vocabulary';
import { AvatarView } from './AvatarView';
import { playSfx, speakEnglish } from '../utils/audio';
import { classifyWordBucket, getPlayerDictionarySummary, WordBucket } from '../utils/wordMastery';

interface WordDictionaryModalProps {
  profile: PlayerProfile;
  onClose: () => void;
}

type BucketFilter = 'used' | 'mastered' | 'weak' | 'new';

export const WordDictionaryModal: React.FC<WordDictionaryModalProps> = ({
  profile,
  onClose,
}) => {
  const stats = profile.wordStats || {};
  const summary = useMemo(
    () => getPlayerDictionarySummary(stats, ALL_DICTIONARY_WORDS),
    [stats]
  );

  const [bucketFilter, setBucketFilter] = useState<BucketFilter>(() =>
    summary.usedCount > 0 ? 'used' : 'new'
  );
  const [categoryFilter, setCategoryFilter] = useState<'all' | WordCategory>('all');

  const filteredEntries = useMemo(() => {
    const entries: { word: WordItem; stat?: WordMasteryStat; bucket: WordBucket }[] = [];

    for (const word of ALL_DICTIONARY_WORDS) {
      if (categoryFilter !== 'all' && word.category !== categoryFilter) continue;
      const stat = stats[word.id];
      const bucket = classifyWordBucket(stat);

      if (bucketFilter === 'used' && bucket === 'new') continue;
      if (bucketFilter === 'mastered' && bucket !== 'mastered') continue;
      if (bucketFilter === 'weak' && bucket !== 'weak') continue;
      if (bucketFilter === 'new' && bucket !== 'new') continue;

      entries.push({ word, stat, bucket });
    }

    return entries.sort((a, b) => {
      if (bucketFilter === 'used') {
        const order = { weak: 0, mastered: 1, new: 2 };
        if (order[a.bucket] !== order[b.bucket]) return order[a.bucket] - order[b.bucket];
        return (a.stat?.mastery ?? 0) - (b.stat?.mastery ?? 0);
      }
      if (bucketFilter === 'weak') {
        return (a.stat?.mastery ?? 0) - (b.stat?.mastery ?? 0);
      }
      if (bucketFilter === 'mastered') {
        return (b.stat?.mastery ?? 0) - (a.stat?.mastery ?? 0);
      }
      return a.word.level - b.word.level || a.word.en.localeCompare(b.word.en);
    });
  }, [stats, bucketFilter, categoryFilter]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-3xl p-4 sm:p-6 shadow-2xl border-2 border-emerald-200 space-y-4 my-auto overflow-x-hidden">
        {/* Nagłówek */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <AvatarView avatar={profile.avatar} size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold uppercase text-emerald-700 flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5" />
                Osobisty Słowniczek
              </p>
              <h2 className="text-lg sm:text-2xl font-black text-slate-800 truncate">
                Słówka gracza: {profile.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playSfx('click');
              onClose();
            }}
            className="p-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 shrink-0"
            aria-label="Zamknij słowniczek"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Podsumowanie opanowania + wyjaśnienie algorytmu 60/20/20 */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setBucketFilter('mastered');
            }}
            className={`p-2.5 sm:p-3 rounded-2xl border-2 text-left transition ${
              bucketFilter === 'mastered'
                ? 'border-emerald-500 bg-emerald-50'
                : 'border-emerald-100 bg-emerald-50/50 hover:border-emerald-300'
            }`}
          >
            <p className="text-[11px] sm:text-xs font-extrabold text-emerald-800">
              🟢 Znam świetnie
            </p>
            <p className="text-xl sm:text-2xl font-black text-emerald-700 tabular-nums">
              {summary.masteredCount}
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setBucketFilter('weak');
            }}
            className={`p-2.5 sm:p-3 rounded-2xl border-2 text-left transition ${
              bucketFilter === 'weak'
                ? 'border-orange-500 bg-orange-50'
                : 'border-orange-100 bg-orange-50/50 hover:border-orange-300'
            }`}
          >
            <p className="text-[11px] sm:text-xs font-extrabold text-orange-800">
              🟠 Ćwiczę
            </p>
            <p className="text-xl sm:text-2xl font-black text-orange-600 tabular-nums">
              {summary.weakCount}
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setBucketFilter('new');
            }}
            className={`p-2.5 sm:p-3 rounded-2xl border-2 text-left transition ${
              bucketFilter === 'new'
                ? 'border-sky-500 bg-sky-50'
                : 'border-sky-100 bg-sky-50/50 hover:border-sky-300'
            }`}
          >
            <p className="text-[11px] sm:text-xs font-extrabold text-sky-800">
              🔵 Do odkrycia
            </p>
            <p className="text-xl sm:text-2xl font-black text-sky-700 tabular-nums">
              {summary.newCount}
            </p>
          </button>
        </div>

        <div className="rounded-2xl bg-indigo-50/80 border border-indigo-100 px-3.5 py-2.5 text-xs font-semibold text-indigo-900 flex items-start gap-2">
          <Sparkles className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
          <span>
            Gra automatycznie dobiera słowa w proporcji ok. <strong>60% znanych</strong> (dla
            pewności siebie), <strong>20% słabszych</strong> (zwłaszcza po błędach pisowni) oraz{' '}
            <strong>20% nowych</strong> (lub słabszych na utrwalenie).
          </span>
        </div>

        {/* Filtry zakładek i kategorii */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'used', label: `Użyte (${summary.usedCount})` },
                { id: 'mastered', label: `🟢 Znam (${summary.masteredCount})` },
                { id: 'weak', label: `🟠 Ćwiczę (${summary.weakCount})` },
                { id: 'new', label: `🔵 Nowe (${summary.newCount})` },
              ] as { id: BucketFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playSfx('click');
                  setBucketFilter(tab.id);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                  bucketFilter === tab.id
                    ? 'bg-slate-800 text-white border-slate-800'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | WordCategory)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700"
            aria-label="Filtr kategorii słówek"
          >
            <option value="all">Wszystkie kategorie ({summary.totalCount})</option>
            {(Object.keys(CATEGORY_LABELS_PL) as WordCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS_PL[cat].emoji} {CATEGORY_LABELS_PL[cat].label}
              </option>
            ))}
          </select>
        </div>

        {/* Lista słówek */}
        <div className="max-h-[46vh] overflow-y-auto space-y-2 pr-1">
          {filteredEntries.length === 0 ? (
            <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-sm font-semibold text-slate-500">
              {bucketFilter === 'used'
                ? 'Ten bohater jeszcze nie odkrył żadnych słówek w grze. Czas na wyprawę lub sprawdź zakładkę „🔵 Nowe”!'
                : 'Brak słówek w tej zakładce dla wybranej kategorii.'}
            </div>
          ) : (
            filteredEntries.map(({ word, stat, bucket }) => {
              const mastery = stat?.mastery ?? 0;
              const catInfo = CATEGORY_LABELS_PL[word.category];
              const barColor =
                bucket === 'mastered'
                  ? 'bg-emerald-500'
                  : bucket === 'weak'
                    ? 'bg-orange-500'
                    : 'bg-sky-400';

              return (
                <div
                  key={word.id}
                  className="flex items-center justify-between gap-2.5 p-2.5 sm:p-3 rounded-2xl border border-slate-200 bg-white hover:border-emerald-200 transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="text-2xl sm:text-3xl shrink-0">{word.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-black text-slate-800 text-sm sm:text-base">
                          {word.en}
                        </span>
                        <span className="text-xs sm:text-sm font-semibold text-slate-500">
                          — {word.pl}
                        </span>
                        <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                          {catInfo.emoji} {catInfo.label} • Poz. {word.level}
                        </span>
                      </div>

                      {stat && (stat.seen > 0 || stat.mistakes > 0) ? (
                        (() => {
                          const totalAttempts = Math.max(stat.seen, stat.mistakes > 0 ? 1 : 0);
                          const cleanWins = Math.min(
                            stat.firstTryCorrect ?? stat.correct,
                            totalAttempts
                          );
                          return (
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                              <div className="w-24 sm:w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className={`h-full ${barColor} transition-all`}
                                  style={{ width: `${Math.max(8, mastery)}%` }}
                                />
                              </div>
                              <span className="text-[11px] font-extrabold text-slate-600 tabular-nums">
                                {mastery}% • Bez błędu: {cleanWins}/{totalAttempts}
                              </span>
                              {stat.mistakes > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-orange-100 text-orange-800 text-[10px] font-extrabold">
                                  Błędy: {stat.mistakes}
                                </span>
                              )}
                              {stat.spellingMistakes > 0 && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold">
                                  <Keyboard className="w-2.5 h-2.5" />
                                  Pisownia: {stat.spellingMistakes}
                                </span>
                              )}
                            </div>
                          );
                        })()
                      ) : (
                        <p className="text-[11px] font-semibold text-sky-600 mt-0.5">
                          🔵 Nowe słówko gotowe do odkrycia w grze
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => speakEnglish(word.en, 0.88)}
                    className="p-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 shrink-0 active:scale-95 transition"
                    title={`Posłuchaj: ${word.en}`}
                    aria-label={`Posłuchaj słowa ${word.en}`}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
