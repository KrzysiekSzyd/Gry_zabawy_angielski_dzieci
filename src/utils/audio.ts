let isMuted = false;
let audioCtx: AudioContext | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesChecked = false;
let speakTimer: number | null = null;
let speakToken = 0;

export interface AudioAvailabilitySnapshot {
  muted: boolean;
  voiceUnavailable: boolean;
}

function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

function normalizeLang(lang: string): string {
  return lang.toLowerCase().replace('_', '-');
}

function pickEnglishVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  if (voices.length === 0) return undefined;

  const preferredGbNames = [
    'google uk english',
    'daniel',
    'martha',
    'serena',
    'kate',
    'libby',
    'sonia',
    'arthur',
  ];
  const preferredUsNames = ['google us english', 'samantha', 'ava', 'aria', 'alex'];

  const gbVoices = voices.filter((v) => normalizeLang(v.lang).startsWith('en-gb'));
  const bestGb = gbVoices.find((v) =>
    preferredGbNames.some((name) => v.name.toLowerCase().includes(name))
  );
  if (bestGb) return bestGb;
  if (gbVoices.length > 0) return gbVoices[0];

  const usVoices = voices.filter((v) => normalizeLang(v.lang).startsWith('en-us'));
  const bestUs = usVoices.find((v) =>
    preferredUsNames.some((name) => v.name.toLowerCase().includes(name))
  );
  if (bestUs) return bestUs;

  return voices.find((v) => normalizeLang(v.lang).startsWith('en'));
}

function computeVoiceUnavailable(): boolean {
  return isMuted || !isSpeechSupported() || (voicesChecked && !pickEnglishVoice(cachedVoices));
}

let audioSnapshot: AudioAvailabilitySnapshot = {
  muted: false,
  voiceUnavailable: !isSpeechSupported(),
};
const audioListeners = new Set<() => void>();

function syncAudioSnapshot(): void {
  const nextMuted = isMuted;
  const nextUnavailable = computeVoiceUnavailable();
  if (
    audioSnapshot.muted === nextMuted &&
    audioSnapshot.voiceUnavailable === nextUnavailable
  ) {
    return;
  }
  audioSnapshot = {
    muted: nextMuted,
    voiceUnavailable: nextUnavailable,
  };
  audioListeners.forEach((listener) => listener());
}

function refreshVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSupported()) return [];
  try {
    const list = window.speechSynthesis.getVoices();
    if (list.length > 0) {
      cachedVoices = list;
      voicesChecked = true;
      syncAudioSnapshot();
    }
    return cachedVoices.length > 0 ? cachedVoices : list;
  } catch {
    return cachedVoices;
  }
}

if (isSpeechSupported()) {
  refreshVoices();
  try {
    const synth = window.speechSynthesis;
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', refreshVoices);
    } else {
      synth.onvoiceschanged = refreshVoices;
    }
  } catch {
    // Ignoruj ograniczenia przeglądarki przy rejestracji voiceschanged
  }

  if (!voicesChecked) {
    window.setTimeout(() => {
      refreshVoices();
      if (!voicesChecked) {
        voicesChecked = true;
        syncAudioSnapshot();
      }
    }, 1200);
  }
}

export function getAudioAvailabilitySnapshot(): AudioAvailabilitySnapshot {
  return audioSnapshot;
}

export function subscribeAudioState(listener: () => void): () => void {
  audioListeners.add(listener);
  return () => {
    audioListeners.delete(listener);
  };
}

export function isVoiceUnavailable(): boolean {
  return audioSnapshot.voiceUnavailable;
}

export function stopSpeaking(): void {
  if (speakTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(speakTimer);
    speakTimer = null;
  }
  speakToken += 1;
  if (isSpeechSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignoruj błędy TTS
    }
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setMuted(muted: boolean) {
  isMuted = muted;
  if (muted) {
    stopSpeaking();
  }
  syncAudioSnapshot();
}

export function getMuted(): boolean {
  return isMuted;
}

export function speakEnglish(text: string, rate = 0.92) {
  if (isMuted || !isSpeechSupported() || !text.trim()) {
    return;
  }
  try {
    if (speakTimer !== null) {
      window.clearTimeout(speakTimer);
      speakTimer = null;
    }
    speakToken += 1;
    const token = speakToken;

    window.speechSynthesis.cancel();

    speakTimer = window.setTimeout(() => {
      speakTimer = null;
      if (isMuted || token !== speakToken || !isSpeechSupported()) {
        return;
      }
      try {
        const voices = refreshVoices();
        const enVoice = pickEnglishVoice(voices);
        try {
          window.speechSynthesis.resume();
        } catch {
          // Ignoruj jeśli przeglądarka nie wymaga resume
        }

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = enVoice?.lang || 'en-GB';
        utterance.rate = rate;
        utterance.pitch = 1.05;
        if (enVoice) {
          utterance.voice = enVoice;
        }
        window.speechSynthesis.speak(utterance);
      } catch {
        // Ignoruj błędy TTS w środowiskach bez syntezy mowy
      }
    }, 45);
  } catch {
    // Ignoruj błędy TTS w środowiskach bez syntezy mowy
  }
}

export type SfxType =
  | 'click'
  | 'correct'
  | 'wrong'
  | 'fuel'
  | 'star'
  | 'jump'
  | 'win'
  | 'smash'
  | 'boost'
  | 'mud'
  | 'lap'
  | 'snap'
  | 'rescue'
  | 'whoosh'
  | 'splash'
  | 'wood'
  | 'crack'
  | 'snowhit'
  | 'gate';

export function playSfx(type: SfxType) {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playTone = (
    freq: number,
    duration: number,
    oscType: OscillatorType = 'sine',
    delay = 0,
    gainVal = 0.14
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = oscType;
    osc.frequency.setValueAtTime(freq, now + delay);
    gain.gain.setValueAtTime(gainVal, now + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + duration);
  };

  switch (type) {
    case 'click':
      playTone(520, 0.06, 'triangle', 0, 0.08);
      break;
    case 'correct':
      playTone(523.25, 0.12, 'triangle', 0, 0.15);
      playTone(659.25, 0.12, 'triangle', 0.09, 0.15);
      playTone(783.99, 0.2, 'triangle', 0.18, 0.16);
      break;
    case 'wrong':
      playTone(260, 0.15, 'sawtooth', 0, 0.09);
      playTone(210, 0.22, 'sawtooth', 0.12, 0.09);
      break;
    case 'fuel':
      playTone(440, 0.08, 'sine', 0, 0.12);
      playTone(587.33, 0.12, 'sine', 0.07, 0.14);
      break;
    case 'star':
      playTone(880, 0.08, 'sine', 0, 0.12);
      playTone(1174.66, 0.16, 'sine', 0.06, 0.14);
      break;
    case 'jump':
      playTone(300, 0.08, 'sine', 0, 0.1);
      playTone(480, 0.12, 'sine', 0.05, 0.1);
      break;
    case 'win':
      playTone(523.25, 0.14, 'triangle', 0, 0.16);
      playTone(659.25, 0.14, 'triangle', 0.12, 0.16);
      playTone(783.99, 0.14, 'triangle', 0.24, 0.16);
      playTone(1046.5, 0.35, 'triangle', 0.36, 0.18);
      break;
    case 'smash':
      playTone(160, 0.07, 'sawtooth', 0, 0.13);
      playTone(115, 0.08, 'triangle', 0.04, 0.13);
      playTone(90, 0.1, 'sawtooth', 0.07, 0.1);
      break;
    case 'boost':
      playTone(320, 0.09, 'sine', 0, 0.13);
      playTone(640, 0.1, 'triangle', 0.05, 0.14);
      playTone(960, 0.14, 'sine', 0.11, 0.14);
      break;
    case 'mud':
      playTone(180, 0.09, 'sine', 0, 0.12);
      playTone(110, 0.13, 'sine', 0.05, 0.11);
      break;
    case 'lap':
      playTone(587.33, 0.11, 'triangle', 0, 0.16);
      playTone(739.99, 0.11, 'triangle', 0.1, 0.16);
      playTone(880, 0.12, 'triangle', 0.2, 0.16);
      playTone(1174.66, 0.28, 'triangle', 0.31, 0.18);
      break;
    case 'snap':
      playTone(680, 0.05, 'triangle', 0, 0.14);
      playTone(340, 0.09, 'sine', 0.03, 0.12);
      playTone(860, 0.1, 'sine', 0.07, 0.11);
      break;
    case 'rescue':
      playTone(523.25, 0.1, 'triangle', 0, 0.15);
      playTone(659.25, 0.1, 'triangle', 0.09, 0.15);
      playTone(783.99, 0.1, 'triangle', 0.18, 0.15);
      playTone(1046.5, 0.14, 'triangle', 0.27, 0.17);
      playTone(1318.5, 0.32, 'sine', 0.39, 0.18);
      break;
    case 'whoosh':
      playTone(340, 0.07, 'sine', 0, 0.1);
      playTone(520, 0.09, 'sine', 0.03, 0.12);
      playTone(280, 0.12, 'sine', 0.08, 0.08);
      break;
    case 'splash':
      playTone(220, 0.08, 'triangle', 0, 0.14);
      playTone(150, 0.12, 'sine', 0.05, 0.13);
      playTone(320, 0.1, 'sine', 0.08, 0.09);
      break;
    case 'wood':
      playTone(240, 0.04, 'triangle', 0, 0.14);
      playTone(180, 0.05, 'square', 0.02, 0.06);
      break;
    case 'crack':
      playTone(190, 0.05, 'sawtooth', 0, 0.13);
      playTone(120, 0.09, 'sawtooth', 0.03, 0.14);
      playTone(85, 0.11, 'triangle', 0.06, 0.11);
      break;
    case 'snowhit':
      playTone(280, 0.05, 'sine', 0, 0.13);
      playTone(170, 0.08, 'triangle', 0.03, 0.11);
      break;
    case 'gate':
      playTone(392.0, 0.12, 'triangle', 0, 0.15);
      playTone(523.25, 0.13, 'triangle', 0.08, 0.15);
      playTone(659.25, 0.15, 'sine', 0.16, 0.15);
      playTone(783.99, 0.28, 'sine', 0.24, 0.16);
      break;
  }
}
