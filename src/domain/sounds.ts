export type SoundId = 'rain' | 'tide' | 'embers' | 'night-air';

export type Soundscape = { id: SoundId; title: string; detail: string; premium: boolean };

export const SOUNDSCAPES: readonly Soundscape[] = [
  { id: 'rain', title: 'Soft Rain', detail: 'Steady rain on a quiet roof', premium: false },
  { id: 'tide', title: 'Low Tide', detail: 'Slow waves on a far shore', premium: true },
  { id: 'embers', title: 'Embers', detail: 'A fire burning down', premium: true },
  { id: 'night-air', title: 'Night Air', detail: 'Wind and distant crickets', premium: true },
];

export const isSoundId = (v: unknown): v is SoundId => SOUNDSCAPES.some((s) => s.id === v);
export const soundById = (id: SoundId) => SOUNDSCAPES.find((s) => s.id === id) ?? SOUNDSCAPES[0];
export const SLEEP_TIMER_MINUTES = [15, 30, 60] as const;
