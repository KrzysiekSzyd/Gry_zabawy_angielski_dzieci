let isMuted = false;
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
  if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function getMuted(): boolean {
  return isMuted;
}

export function speakEnglish(text: string, rate = 0.92) {
  if (isMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-GB';
    utterance.rate = rate;
    utterance.pitch = 1.05;

    const voices = window.speechSynthesis.getVoices();
    const enVoice =
      voices.find((v) => v.lang.startsWith('en-GB')) ||
      voices.find((v) => v.lang.startsWith('en-'));
    if (enVoice) {
      utterance.voice = enVoice;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignoruj błędy TTS w środowiskach bez syntezy mowy
  }
}

export type SfxType = 'click' | 'correct' | 'wrong' | 'fuel' | 'star' | 'jump' | 'win';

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
  }
}
