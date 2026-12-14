import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileUp,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { PlayerProfile } from '../types/game';
import { exportProfilesBackup, parseProfilesBackup } from '../utils/storage';
import { playSfx } from '../utils/audio';

interface ProfileBackupModalProps {
  profiles: PlayerProfile[];
  onImport: (incoming: PlayerProfile[], mode: 'merge' | 'replace') => void;
  onClose: () => void;
}

function formatDateTag(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function slugifyName(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'bohater'
  );
}

function triggerJsonDownload(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const ProfileBackupModal: React.FC<ProfileBackupModalProps> = ({
  profiles,
  onImport,
  onClose,
}) => {
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [pendingProfiles, setPendingProfiles] = useState<PlayerProfile[] | null>(null);
  const [pendingFileName, setPendingFileName] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportAll = () => {
    playSfx('click');
    const json = exportProfilesBackup(profiles);
    triggerJsonDownload(`druzyna-slow-kopia-${formatDateTag()}.json`, json);
    setStatusMessage({
      type: 'ok',
      text: `Pobrano kopię zapasową (${profiles.length} bohaterów).`,
    });
  };

  const handleExportSingle = (profile: PlayerProfile) => {
    playSfx('click');
    const json = exportProfilesBackup([profile]);
    triggerJsonDownload(
      `druzyna-slow-${slugifyName(profile.name)}-${formatDateTag()}.json`,
      json
    );
    setStatusMessage({
      type: 'ok',
      text: `Pobrano kopię bohatera: ${profile.name}.`,
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseProfilesBackup(text);
      if (!parsed.ok) {
        playSfx('wrong');
        setPendingProfiles(null);
        setPendingFileName('');
        setStatusMessage({ type: 'error', text: parsed.error });
      } else {
        playSfx('star');
        setPendingProfiles(parsed.profiles);
        setPendingFileName(file.name);
        setStatusMessage({
          type: 'ok',
          text: `Wczytano plik „${file.name}” (${parsed.profiles.length} bohaterów). Kliknij „Wgraj kopię”, aby zapisać.`,
        });
      }
    } catch {
      playSfx('wrong');
      setPendingProfiles(null);
      setStatusMessage({
        type: 'error',
        text: 'Nie udało się odczytać wybranego pliku.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmImport = () => {
    if (!pendingProfiles || pendingProfiles.length === 0) return;
    playSfx('win');
    onImport(pendingProfiles, importMode);
    setStatusMessage({
      type: 'ok',
      text:
        importMode === 'merge'
          ? `Połączono postępy (${pendingProfiles.length} bohaterów z kopii).`
          : `Zastąpiono listę bohaterów (${pendingProfiles.length} wczytanych z kopii).`,
    });
    setPendingProfiles(null);
    setPendingFileName('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-lg max-h-[92vh] overflow-y-auto overflow-x-hidden p-5 sm:p-6 shadow-2xl border-2 border-emerald-200 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0" />
            <h2 className="text-lg sm:text-xl font-black text-slate-800 truncate">
              Kopia zapasowa bohaterów
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij okno kopii zapasowej"
            className="p-2 rounded-full hover:bg-slate-100 text-slate-500 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sekcja Eksportu */}
        <section className="rounded-2xl bg-emerald-50/80 border border-emerald-200 p-4 space-y-3">
          <div className="space-y-1">
            <h3 className="text-sm font-black uppercase tracking-wide text-emerald-800 flex items-center gap-1.5">
              <Download className="w-4 h-4" />
              Eksport na komputer / telefon
            </h3>
            <p className="text-xs text-slate-600 font-medium">
              Zapisz gwiazdki ⭐, odblokowane stroje i postęp Słowniczka w pliku .json, żeby łatwo
              przenieść je na inne urządzenie.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportAll}
            disabled={profiles.length === 0}
            className="w-full py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-black text-sm shadow transition flex items-center justify-center gap-2"
          >
            📥 Pobierz kopię wszystkich bohaterów (.json)
          </button>

          {profiles.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase text-slate-500">
                Lub pobierz pojedynczego bohatera:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {profiles.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleExportSingle(p)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-emerald-200 hover:border-emerald-400 text-xs font-bold text-slate-700"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-600" />
                    {p.name} ({p.stars} ⭐)
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Sekcja Importu */}
        <section className="rounded-2xl bg-sky-50/80 border border-sky-200 p-4 space-y-3">
          <div className="space-y-1">
            <h3 className="text-sm font-black uppercase tracking-wide text-sky-900 flex items-center gap-1.5">
              <Upload className="w-4 h-4" />
              Wczytaj z pliku .json
            </h3>
            <p className="text-xs text-slate-600 font-medium">
              Wybierz tryb łączenia danych przed wskazaniem pliku kopii.
            </p>
          </div>

          <div className="space-y-2">
            <label
              className={`flex items-start gap-2.5 p-2.5 rounded-xl border-2 cursor-pointer transition ${
                importMode === 'merge'
                  ? 'border-sky-500 bg-white shadow-xs'
                  : 'border-slate-200 bg-white/60 hover:border-sky-300'
              }`}
            >
              <input
                type="radio"
                name="backup-import-mode"
                value="merge"
                checked={importMode === 'merge'}
                onChange={() => setImportMode('merge')}
                className="mt-1 accent-sky-600"
              />
              <div className="text-xs">
                <p className="font-extrabold text-slate-800">
                  Połącz z obecnymi — zachowaj najwyższe wyniki (zalecane)
                </p>
                <p className="text-slate-600 mt-0.5">
                  Zachowuje lokalnych bohaterów, łączy przedmioty i wybiera wyższe gwiazdki oraz
                  lepsze opanowanie słówek.
                </p>
              </div>
            </label>

            <label
              className={`flex items-start gap-2.5 p-2.5 rounded-xl border-2 cursor-pointer transition ${
                importMode === 'replace'
                  ? 'border-amber-500 bg-amber-50/70 shadow-xs'
                  : 'border-slate-200 bg-white/60 hover:border-amber-300'
              }`}
            >
              <input
                type="radio"
                name="backup-import-mode"
                value="replace"
                checked={importMode === 'replace'}
                onChange={() => setImportMode('replace')}
                className="mt-1 accent-amber-600"
              />
              <div className="text-xs">
                <p className="font-extrabold text-amber-900 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  Zastąp wszystkich bohaterów
                </p>
                <p className="text-amber-800 mt-0.5">
                  Uwaga: obecna lista bohaterów na tym urządzeniu zostanie nadpisana zawartością pliku.
                </p>
              </div>
            </label>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              aria-label="Wybierz plik kopii zapasowej .json"
              className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-extrabold file:bg-sky-600 file:text-white hover:file:bg-sky-700 cursor-pointer"
            />
          </div>

          {pendingProfiles && (
            <div className="rounded-xl bg-white border border-sky-200 p-3 space-y-2">
              <p className="text-xs font-extrabold text-slate-800">
                Gotowe do wgrania z „{pendingFileName}”:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {pendingProfiles.map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 text-[11px] font-bold"
                  >
                    {p.name} • {p.stars} ⭐ • Poz. {p.englishLevel}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={handleConfirmImport}
                className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-black text-sm shadow flex items-center justify-center gap-1.5"
              >
                <FileUp className="w-4 h-4" />
                Wgraj kopię ({pendingProfiles.length})
              </button>
            </div>
          )}
        </section>

        {statusMessage && (
          <div
            className={`p-3 rounded-2xl text-xs sm:text-sm font-bold flex items-start gap-2 ${
              statusMessage.type === 'ok'
                ? 'bg-emerald-100 text-emerald-900'
                : 'bg-rose-100 text-rose-900'
            }`}
          >
            {statusMessage.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}
      </div>
    </div>
  );
};
