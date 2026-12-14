import { useSyncExternalStore } from 'react';
import {
  AudioAvailabilitySnapshot,
  getAudioAvailabilitySnapshot,
  subscribeAudioState,
} from './audio';

export function useVoiceAvailability(): AudioAvailabilitySnapshot {
  return useSyncExternalStore(
    subscribeAudioState,
    getAudioAvailabilitySnapshot,
    getAudioAvailabilitySnapshot
  );
}
