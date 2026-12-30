import React, { useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Play,
  Star,
  Volume2,
  VolumeX,
  Users,
  BookOpen,
  KeyRound,
  AlertTriangle,
  Map as MapIcon,
  ChevronDown,
  ChevronUp,
  Settings,
  Save,
  ShoppingBag,
} from 'lucide-react';
import {
  AvatarConfig,
  BoardSessionState,
  EnglishLevel,
  PhysicsLevel,
  PlayerProfile,
} from '../types/game';
import { ALL_DICTIONARY_WORDS } from '../data/vocabulary';
import { BOARD_NODES, KEYS_REQUIRED_FOR_CASTLE } from '../data/boardMap';
import { getPlayerDictionarySummary } from '../utils/wordMastery';
import { isSameTeamSet } from '../utils/storage';
import { AvatarView } from './AvatarView';
import { AvatarCreatorModal } from './AvatarCreatorModal';
import { ProfileBackupModal } from './ProfileBackupModal';
import { WordDictionaryModal } from './WordDictionaryModal';
import { playSfx } from '../utils/audio';

interface ProfileSelectScreenProps {
  profiles: PlayerProfile[];
  selectedIds: string[];
  physicsLevel: PhysicsLevel;
  muted: boolean;
  savedBoardSession: BoardSessionState | null;
  onToggleSelect: (id: string) => void;
  onCreateProfile: (data: { name: string; englishLevel: EnglishLevel; avatar: AvatarConfig }) => void;
  onUpdateProfile: (profile: PlayerProfile) => void;
  onDeleteProfile: (id: string) => void;
  onImportProfiles: (incoming: PlayerProfile[], mode: 'merge' | 'replace') => void;
  onChangePhysicsLevel: (lvl: PhysicsLevel) => void;
  onToggleMute: () => void;
  onStartAdventure: () => void;
  onResumeSavedExpedition: () => void;
  onStartNewExpedition: () => void;
  onQuickTestWeb: () => void;
  onQuickTestCastle: () => void;
  onQuickTestRally: () => void;
  onQuickTestAirport: () => void;
  onQuickTestBridge: () => void;
  onQuickTestSnowballs: () => void;
}

export const ProfileSelectScreen: React.FC<ProfileSelectScreenProps> = ({
  profiles,
  selectedIds,
  physicsLevel,
  muted,
  savedBoardSession,
  onToggleSelect,
  onCreateProfile,
  onUpdateProfile,
  onDeleteProfile,
  onImportProfiles,
  onChangePhysicsLevel,
  onToggleMute,
  onStartAdventure,
  onResumeSavedExpedition,
  onStartNewExpedition,
  onQuickTestWeb,
  onQuickTestCastle,
  onQuickTestRally,
  onQuickTestAirport,
  onQuickTestBridge,
  onQuickTestSnowballs,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [modalInitialTab, setModalInitialTab] = useState<'profile' | 'shop'>('profile');
  const [dictionaryProfile, setDictionaryProfile] = useState<PlayerProfile | null>(null);
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [confirmOverwriteOpen, setConfirmOverwriteOpen] = useState(false);
  const [trainingOpen, setTrainingOpen] = useState(false);

  const editingProfile = editingProfileId
    ? profiles.find((p) => p.id === editingProfileId)
    : undefined;

  const savedTeamPlayers = savedBoardSession
    ? savedBoardSession.teamIds
        .map((id) => profiles.find((p) => p.id === id))
        .filter((p): p is PlayerProfile => Boolean(p))
    : [];
  const savedKeysCount = savedBoardSession
    ? BOARD_NODES.filter(
        (n) => n.givesKey && savedBoardSession.nodeProgress[n.id]?.keyCollected
      ).length
    : 0;
  const selectedMatchesSaved = savedBoardSession
    ? isSameTeamSet(selectedIds, savedBoardSession.teamIds)
    : false;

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
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  setBackupModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-sky-100 hover:bg-sky-200 border border-sky-200 text-sky-900 font-bold text-sm shadow-xs"
              >
                <Save className="w-4 h-4" />
                💾 Kopia
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  setEditingProfileId(null);
                  setModalInitialTab('profile');
                  setModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow"
              >
                <Plus className="w-4 h-4" />
                Nowy Bohater
              </button>
            </div>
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
                  setEditingProfileId(null);
                  setModalInitialTab('profile');
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 text-white font-extrabold shadow"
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
                      <span className="absolute -top-2.5 -left-2.5 bg-emerald-600 text-white text-xs font-black px-2.5 py-1 rounded-full shadow">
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
                          setEditingProfileId(profile.id);
                          setModalInitialTab('shop');
                          setModalOpen(true);
                        }}
                        className="p-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-800"
                        title="Sklepik Leśnego Kupca za gwiazdki"
                        aria-label={`Sklepik gracza ${profile.name}`}
                      >
                        <ShoppingBag className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          setEditingProfileId(profile.id);
                          setModalInitialTab('profile');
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
                        className="p-2 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-700"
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

        {/* Baner zapisanej wyprawy (ochrona postępu 2–4 graczy) */}
        {savedBoardSession && savedTeamPlayers.length > 0 && (
          <section className="bg-gradient-to-r from-amber-50 via-emerald-50 to-sky-50 rounded-3xl p-4 sm:p-5 shadow-sm border-2 border-amber-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-black uppercase tracking-wide text-amber-800 flex items-center gap-1.5">
                <MapIcon className="w-4 h-4 text-emerald-600" />
                Zapisana wyprawa czeka!
              </p>
              <p className="text-sm sm:text-base font-extrabold text-slate-800">
                Drużyna: {savedTeamPlayers.map((p) => p.name).join(', ')} • Tura{' '}
                {savedBoardSession.turnNumber}
              </p>
              <p className="text-xs font-bold text-slate-600 inline-flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-amber-500" />
                Klucze: {savedKeysCount}/{KEYS_REQUIRED_FOR_CASTLE}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                playSfx('win');
                onResumeSavedExpedition();
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm sm:text-base shadow-md active:scale-95 transition shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              Kontynuuj zapisaną wyprawę
            </button>
          </section>
        )}

        {/* Poziom trudności fizyki mini-gier + przycisk Start + Strefa Treningowa */}
        <section className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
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

            <div className="w-full sm:w-auto flex items-stretch sm:items-center justify-end">
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => {
                  if (savedBoardSession && !selectedMatchesSaved) {
                    playSfx('click');
                    setConfirmOverwriteOpen(true);
                    return;
                  }
                  playSfx('win');
                  onStartAdventure();
                }}
                className={`w-full sm:w-auto flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl text-lg font-black shadow-lg transition ${
                  selectedIds.length > 0
                    ? 'bg-amber-400 hover:bg-amber-500 text-amber-950 shadow-amber-200 active:scale-95'
                    : 'bg-slate-200 text-slate-600 cursor-not-allowed border border-slate-300 shadow-none'
                }`}
              >
                <Play className="w-6 h-6 fill-current" />
                {savedBoardSession && selectedMatchesSaved
                  ? 'Kontynuuj Wyprawę!'
                  : 'Ruszamy na Misję!'}
              </button>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <button
              type="button"
              aria-expanded={trainingOpen}
              onClick={() => {
                playSfx('click');
                setTrainingOpen((prev) => !prev);
              }}
              className="w-full sm:w-auto inline-flex items-center justify-between sm:justify-start gap-2 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs sm:text-sm border border-slate-200 transition"
            >
              <span className="inline-flex items-center gap-1.5">
                <Settings className="w-4 h-4 text-slate-500" />
                ⚙️ Strefa Treningowa (bez Kluczy i skrzyń)
              </span>
              {trainingOpen ? (
                <ChevronUp className="w-4 h-4 text-slate-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500" />
              )}
            </button>

            {trainingOpen && (
              <div className="mt-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <p className="text-xs font-semibold text-slate-600">
                  Słówka zapisują się w Słowniczku i dają małe gwiazdki treningowe (+2–3 ⭐).
                  Unikalne stroje ze skrzyń zdobywasz tylko na Planszy Przygody!
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    disabled={selectedIds.length === 0}
                    onClick={() => {
                      playSfx('click');
                      onQuickTestRally();
                    }}
                    className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-sm font-extrabold border-2 transition ${
                      selectedIds.length > 0
                        ? 'border-orange-300 bg-orange-50 hover:bg-orange-100 text-orange-900 active:scale-95'
                        : 'border-slate-300 bg-slate-100 text-slate-600 cursor-not-allowed'
                    }`}
                    title="Przetestuj od razu: Kuchenny Rajd (3 okrążenia po stole kuchennym)"
                  >
                    🚗 Test: Kuchenny Rajd 🔑
                  </button>

                  <button
                    type="button"
                    disabled={selectedIds.length === 0}
                    onClick={() => {
                      playSfx('click');
                      onQuickTestAirport();
                    }}
                    className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-sm font-extrabold border-2 transition ${
                      selectedIds.length > 0
                        ? 'border-blue-300 bg-blue-50 hover:bg-blue-100 text-blue-900 active:scale-95'
                        : 'border-slate-300 bg-slate-100 text-slate-600 cursor-not-allowed'
                    }`}
                    title="Przetestuj: Chmurne Lotnisko 3D"
                  >
                    ✈️ Test: Lotnisko 3D 🔑
                  </button>

                  <button
                    type="button"
                    disabled={selectedIds.length === 0}
                    onClick={() => {
                      playSfx('click');
                      onQuickTestBridge();
                    }}
                    className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-sm font-extrabold border-2 transition ${
                      selectedIds.length > 0
                        ? 'border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 active:scale-95'
                        : 'border-slate-300 bg-slate-100 text-slate-600 cursor-not-allowed'
                    }`}
                    title="Przetestuj: Most nad Rzeką"
                  >
                    🌉 Test: Most 🔑
                  </button>

                  <button
                    type="button"
                    disabled={selectedIds.length === 0}
                    onClick={() => {
                      playSfx('click');
                      onQuickTestSnowballs();
                    }}
                    className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-sm font-extrabold border-2 transition ${
                      selectedIds.length > 0
                        ? 'border-cyan-300 bg-cyan-50 hover:bg-cyan-100 text-cyan-900 active:scale-95'
                        : 'border-slate-300 bg-slate-100 text-slate-600 cursor-not-allowed'
                    }`}
                    title="Przetestuj: Śnieżne Wzgórze"
                  >
                    ❄️ Test: Śnieżki 🔑
                  </button>

                  <button
                    type="button"
                    disabled={selectedIds.length === 0}
                    onClick={() => {
                      playSfx('click');
                      onQuickTestWeb();
                    }}
                    className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-sm font-extrabold border-2 transition ${
                      selectedIds.length > 0
                        ? 'border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 active:scale-95'
                        : 'border-slate-300 bg-slate-100 text-slate-600 cursor-not-allowed'
                    }`}
                    title="Poćwicz bez skrzyń: Etap 2 — Angielska Pajęczyna"
                  >
                    🕸️ Trening: Pajęczyna
                  </button>

                  <button
                    type="button"
                    disabled={selectedIds.length === 0}
                    onClick={() => {
                      playSfx('click');
                      onQuickTestCastle();
                    }}
                    className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-sm font-extrabold border-2 transition ${
                      selectedIds.length > 0
                        ? 'border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 active:scale-95'
                        : 'border-slate-300 bg-slate-100 text-slate-600 cursor-not-allowed'
                    }`}
                    title="Poćwicz bez skrzyń: Labirynt Zamku Skarbów"
                  >
                    🏰 Trening: Labirynt
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {modalOpen && (
        <AvatarCreatorModal
          existingProfile={editingProfile}
          initialTab={modalInitialTab}
          onPurchaseItem={onUpdateProfile}
          onClose={() => {
            setModalOpen(false);
            setEditingProfileId(null);
          }}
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
            setEditingProfileId(null);
          }}
        />
      )}

      {dictionaryProfile && (
        <WordDictionaryModal
          profile={dictionaryProfile}
          onClose={() => setDictionaryProfile(null)}
        />
      )}

      {backupModalOpen && (
        <ProfileBackupModal
          profiles={profiles}
          onImport={onImportProfiles}
          onClose={() => setBackupModalOpen(false)}
        />
      )}

      {confirmOverwriteOpen && savedBoardSession && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl border-2 border-amber-300 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-2xl bg-amber-100 text-amber-700 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg sm:text-xl font-black text-slate-800">
                  Rozpocząć nową wyprawę inną drużyną?
                </h2>
                <p className="text-xs sm:text-sm font-medium text-slate-600">
                  Masz zapisaną wyprawę drużyny{' '}
                  <strong className="text-slate-800">
                    {savedTeamPlayers.map((p) => p.name).join(', ')}
                  </strong>{' '}
                  (Tura {savedBoardSession.turnNumber}, Klucze: {savedKeysCount}/
                  {KEYS_REQUIRED_FOR_CASTLE}). Rozpoczęcie wyprawy w nowym składzie zastąpi tę
                  planszę od Obozu.
                </p>
                <p className="text-xs font-bold text-emerald-700">
                  Gwiazdki ⭐, stroje i Osobisty Słowniczek wszystkich bohaterów są bezpieczne!
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  playSfx('win');
                  setConfirmOverwriteOpen(false);
                  onResumeSavedExpedition();
                }}
                className="w-full px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow"
              >
                ◀️ Kontynuuj zapisaną wyprawę
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  setConfirmOverwriteOpen(false);
                  onStartNewExpedition();
                }}
                className="w-full px-5 py-3 rounded-2xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 font-extrabold text-sm"
              >
                Rozpocznij nową wyprawę
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  setConfirmOverwriteOpen(false);
                }}
                className="w-full px-5 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
              >
                Anuluj
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
