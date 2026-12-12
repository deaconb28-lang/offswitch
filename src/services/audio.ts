import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import type { SoundId } from '../domain/sounds';

const SOURCES: Record<SoundId | 'chime', number> = {
  rain: require('../../assets/sounds/rain.m4a'),
  tide: require('../../assets/sounds/tide.m4a'),
  embers: require('../../assets/sounds/embers.m4a'),
  'night-air': require('../../assets/sounds/night-air.m4a'),
  chime: require('../../assets/sounds/chime.m4a'),
};

let modeReady: Promise<void> | null = null;
const ensureMode = () =>
  (modeReady ??= setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }));

export type Loop = {
  player: AudioPlayer;
  fadeTo: (volume: number, ms: number) => Promise<void>;
  /** Fades out, then releases the native player. Safe to call more than once. */
  stop: (ms?: number) => Promise<void>;
};

export async function startLoop(id: SoundId, volume = 0.8, fadeInMs = 2500): Promise<Loop> {
  await ensureMode();
  const player = createAudioPlayer(SOURCES[id]);
  player.loop = true;
  player.volume = 0;
  player.play();
  let timer: ReturnType<typeof setInterval> | null = null;
  let released = false;
  const fadeTo = (target: number, ms: number) =>
    new Promise<void>((resolve) => {
      if (timer) clearInterval(timer);
      if (released) return resolve();
      const from = player.volume;
      const steps = Math.max(1, Math.round(ms / 50));
      let i = 0;
      timer = setInterval(() => {
        i++;
        if (!released) player.volume = from + (target - from) * (i / steps);
        if (i >= steps) {
          if (timer) clearInterval(timer);
          timer = null;
          resolve();
        }
      }, 50);
    });
  const loop: Loop = {
    player,
    fadeTo,
    stop: async (ms = 1500) => {
      if (released) return;
      await fadeTo(0, ms);
      released = true;
      player.pause();
      player.remove();
    },
  };
  void fadeTo(volume, fadeInMs);
  return loop;
}

export async function playChime(): Promise<void> {
  await ensureMode();
  const player = createAudioPlayer(SOURCES.chime);
  player.volume = 0.6;
  player.play();
  setTimeout(() => player.remove(), 5000);
}
