import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Play, Star, Volume2, VolumeX, Users, BookOpen } from 'lucide-react';
import { AvatarConfig, EnglishLevel, PhysicsLevel, PlayerProfile } from '../types/game';
import { ALL_DICTIONARY_WORDS } from '../data/vocabulary';
import { getPlayerDictionarySummary } from '../utils/wordMastery';
import { AvatarView } from './AvatarView';
import { AvatarCreatorModal } from './AvatarCreatorModal';
import { WordDictionaryModal } from './WordDictionaryModal';
import { playSfx } from '../utils/audio';

interface ProfileSelectScreenProps {
  profiles: PlayerProfile[];
  selectedIds: string[];
  physicsLevel: PhysicsLevel;
  muted: boolean;
  onToggleSelect: (id: string) => void;
  onCreateProfile: (data: { name: string; englishLevel: EnglishLevel; avatar: AvatarConfig }) => void;
  onUpdateProfile: (profile: PlayerProfile) => void;
  onDeleteProfile: (id: string) => void;
  onChangePhysicsLevel: (lvl: PhysicsLevel) => void;
  onToggleMute: () => void;
  onStartAdventure: () => void;
  onQuickTestWeb: () => void;
  onQuickTestCastle: () => void;
}

export const ProfileSelectScreen: React.FC<ProfileSelectScreenProps> = ({
  profiles,
  selectedIds,
  physicsLevel,
  muted,
  onToggleSelect,
  onCreateProfile,
  onUpdateProfile,
  onDeleteProfile,
  onChangePhysicsLevel,
  onToggleMute,
  onStartAdventure,
  onQuickTestWeb,
  onQuickTestCastle,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<PlayerProfile | undefined>(undefined);
  const [dictionaryProfile, setDictionaryProfile] = useState<PlayerProfile | null>(null);

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 via-sky-50 to-amber-50 p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Nagłówek */}
        <header className="flex items-center justify-between bg-white/90 backdrop-blur-xs rounded-3xl p-4 sm:p-5 shadow-sm border border-emerald-100">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-emerald-700 tracking-tight">
              🌲 Drużyna Słów
            </h1>
            <p className="text-sm text-slate-600 font-medium">
              Przygoda po angielsku dla 1–4 bohaterów
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            className={`p-3 rounded-2xl border-2 transition ${
              muted
                ? 'bg-slate-100 border-slate-200 text-slate-500'
                : 'bg-amber-100 border-amber-300 text-amber-800'
            }`}
            title={muted ? 'Włącz dźwięk' : 'Wycisz dźwięk'}
          >
            {muted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
          </button>
        </header>

        {/* Lista zapisanych bohaterów */}
        <section className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-extrabold text-slate-800">
                Wybierz drużynę na wyprawę ({selectedIds.length}/4)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setEditingProfile(undefined);
                setModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm shadow"
            >
              <Plus className="w-4 h-4" />
              Nowy Bohater
            </button>
          </div>

          {profiles.length === 0 ? (
            <div className="text-center py-10 bg-emerald-50/50 rounded-2xl border-2 border-dashed border-emerald-200 space-y-3">
              <p className="text-slate-600 font-semibold">
                Nie masz jeszcze żadnego bohatera. Stwórz pierwszego, żeby zapisać swoje postępy!
              </p>
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  setEditingProfile(undefined);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500 text-white font-extrabold shadow"
              >
                <Plus className="w-5 h-5" />
                Stwórz Bohatera
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {profiles.map((profile) => {
                const isSelected = selectedIds.includes(profile.id);
                const orderIdx = selectedIds.indexOf(profile.id);
                const dictSummary = getPlayerDictionarySummary(
                  profile.wordStats,
                  ALL_DICTIONARY_WORDS
                );
                return (
                  <div
                    key={profile.id}
                    onClick={() => {
                      playSfx('click');
                      onToggleSelect(profile.id);
                    }}
                    className={`relative flex items-center gap-4 p-3.5 rounded-2xl border-3 cursor-pointer transition ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50 shadow-md'
                        : 'border-slate-200 bg-white hover:border-emerald-200'
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute -top-2.5 -left-2.5 bg-emerald-500 text-white text-xs font-black px-2.5 py-1 rounded-full shadow">
                        Gracz {orderIdx + 1}
                      </span>
                    )}

                    <AvatarView avatar={profile.avatar} size="md" />

                    <div className="flex-1 min-w-0">
                      <h3 className="font-extrabold text-lg text-slate-800 truncate">
                        {profile.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500 mt-0.5">
                        <span className="bg-sky-100 text-sky-700 px-2 py-0.5 rounded-full">
                          Angielski: Poziom {profile.englishLevel}
                        </span>
                        <span className="inline-flex items-center gap-1 text-amber-600">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                          {profile.stars}
                        </span>
                      </div>
                      <p className="text-[11px] font-semibold mt-1 text-slate-600">
                        {dictSummary.usedCount > 0 ? (
                          <>
                            📖 Znam:{' '}
                            <span className="text-emerald-700 font-extrabold">
                              {dictSummary.masteredCount}
                            </span>{' '}
                            • Ćwiczę:{' '}
                            <span className="text-orange-600 font-extrabold">
                              {dictSummary.weakCount}
                            </span>
                          </>
                        ) : (
                          <span className="text-sky-600">
                            📖 Słowniczek gotowy ({dictSummary.totalCount} słówek)
                          </span>
                        )}
                      </p>
                    </div>

                    <div
                      className="flex flex-col gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          setDictionaryProfile(profile);
                        }}
                        className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                        title="Słowniczek i postępy słówek"
                        aria-label={`Słowniczek gracza ${profile.name}`}
                      >
                        <BookOpen className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          setEditingProfile(profile);
                          setModalOpen(true);
                        }}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-sky-100 text-slate-600 hover:text-sky-700"
                        title="Edytuj awatar i poziom"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Usunąć bohatera ${profile.name}?`)) {
                            onDeleteProfile(profile.id);
                          }
                        }}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-400 hover:text-rose-600"
                        title="Usuń profil"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Poziom trudności fizyki mini-gier + przycisk Start */}
        <section className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1.5 w-full sm:w-auto">
            <p className="text-xs font-bold uppercase text-slate-500">
              Trudność mini-gier (jazda autem / zręczność)
            </p>
            <div className="flex gap-2">
              {([1, 2, 3] as PhysicsLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    onChangePhysicsLevel(lvl);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border-2 transition ${
                    physicsLevel === lvl
                      ? 'border-sky-500 bg-sky-100 text-sky-900'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {lvl === 1 ? 'Spokojna' : lvl === 2 ? 'Normalna' : 'Wyboista!'}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full sm:w-auto flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => {
                playSfx('click');
                onQuickTestWeb();
              }}
              className={`flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl text-sm font-extrabold border-2 transition ${
                selectedIds.length > 0
                  ? 'border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 active:scale-95'
                  : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
              title="Przetestuj od razu Etap 2: Angielska Pajęczyna"
            >
              🕸️ Szybki test: Pajęczyna
            </button>

            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => {
                playSfx('click');
                onQuickTestCastle();
              }}
              className={`flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl text-sm font-extrabold border-2 transition ${
                selectedIds.length > 0
                  ? 'border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 active:scale-95'
                  : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
              title="Przetestuj od razu finałowy Labirynt Zamku Skarbów bez zbierania 3 Kluczy"
            >
              🏰 Szybki test: Labirynt
            </button>

            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => {
                playSfx('win');
                onStartAdventure();
              }}
              className={`flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl text-lg font-black shadow-lg transition ${
                selectedIds.length > 0
                  ? 'bg-amber-400 hover:bg-amber-500 text-amber-950 shadow-amber-200 active:scale-95'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
              }`}
            >
              <Play className="w-6 h-6 fill-current" />
              Ruszamy na Misję!
            </button>
          </div>
        </section>
      </div>

      {modalOpen && (
        <AvatarCreatorModal
          existingProfile={editingProfile}
          onClose={() => setModalOpen(false)}
          onSave={(data) => {
            if (editingProfile) {
              onUpdateProfile({
                ...editingProfile,
                name: data.name,
                englishLevel: data.englishLevel,
                avatar: data.avatar,
              });
            } else {
              onCreateProfile(data);
            }
            setModalOpen(false);
          }}
        />
      )}

      {dictionaryProfile && (
        <WordDictionaryModal
          profile={dictionaryProfile}
          onClose={() => setDictionaryProfile(null)}
        />
      )}
    </div>
  );
};
