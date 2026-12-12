import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NightRecord, SessionRecord } from '../domain/history';
import { GOALS, SCROLL_HABITS, type Goal, type ScrollHabit } from '../domain/onboarding';
import { isProgramId } from '../domain/programs';
import { DEFAULT_ROUTINE, routineIssue, type Routine } from '../domain/routine';
import { isSoundId, type SoundId } from '../domain/sounds';
import type { Weekday } from '../domain/time';

export type Prefs = { haptics: boolean; voice: boolean; dimScreen: boolean; soundscape: SoundId | null; health: boolean };

export type Saved = {
  version: 1;
  onboarding: { status: 'pending' } | { status: 'complete'; at: number };
  profile: { goals: Goal[]; scroll: ScrollHabit | null };
  routine: Routine;
  prefs: Prefs;
  sessions: SessionRecord[];
  nights: NightRecord[];
};

export const DEFAULT_PREFS: Prefs = { haptics: true, voice: false, dimScreen: true, soundscape: 'rain', health: false };

export const DEFAULT_SAVED: Saved = {
  version: 1,
  onboarding: { status: 'pending' },
  profile: { goals: [], scroll: null },
  routine: DEFAULT_ROUTINE,
  prefs: DEFAULT_PREFS,
  sessions: [],
  nights: [],
};

const KEY = 'offswitch.state.v1';
const CORRUPT_KEY = 'offswitch.state.corrupt';
const MAX_RECORDS = 1000;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isMinute = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 1440;
const isBool = (v: unknown): v is boolean => typeof v === 'boolean';

function routine(v: unknown): Routine | null {
  if (!isObj(v)) return null;
  const nights = Array.isArray(v.nights) ? v.nights : null;
  if (!isMinute(v.bedtime) || !isMinute(v.wake) || !nights || !nights.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)) return null;
  if (!isNum(v.windDownMinutes) || !(v.reminderMinutes === null || isNum(v.reminderMinutes)) || !isProgramId(v.sessionId)) return null;
  const r: Routine = {
    bedtime: v.bedtime,
    wake: v.wake,
    nights: [...new Set(nights as Weekday[])].sort(),
    windDownMinutes: v.windDownMinutes,
    reminderMinutes: v.reminderMinutes as number | null,
    sessionId: v.sessionId,
  };
  return routineIssue(r) ? null : r;
}

function prefs(v: unknown): Prefs | null {
  if (!isObj(v)) return null;
  if (![v.haptics, v.voice, v.dimScreen, v.health].every(isBool)) return null;
  if (!(v.soundscape === null || isSoundId(v.soundscape))) return null;
  return v as unknown as Prefs;
}

const session = (v: unknown): v is SessionRecord =>
  isObj(v) && typeof v.id === 'string' && isProgramId(v.programId) && isNum(v.startedAt) && isNum(v.elapsedMs) && isBool(v.completed);

const night = (v: unknown): v is NightRecord =>
  isObj(v) && typeof v.id === 'string' && isNum(v.start) && (v.end === null || isNum(v.end)) && isBool(v.manual) &&
  (v.endedBy === null || v.endedBy === 'schedule' || v.endedBy === 'user' || v.endedBy === 'failsafe');

export function parseSaved(raw: string | null): { saved: Saved; corrupt: boolean } {
  if (raw === null) return { saved: DEFAULT_SAVED, corrupt: false };
  try {
    const v: unknown = JSON.parse(raw);
    if (!isObj(v) || v.version !== 1 || !isObj(v.onboarding) || !isObj(v.profile)) throw new Error('shape');
    const r = routine(v.routine);
    const p = prefs(v.prefs);
    if (!r || !p || !Array.isArray(v.sessions) || !Array.isArray(v.nights)) throw new Error('fields');
    const onboarding: Saved['onboarding'] =
      v.onboarding.status === 'complete' && isNum(v.onboarding.at) ? { status: 'complete', at: v.onboarding.at } : { status: 'pending' };
    const goals = Array.isArray(v.profile.goals) ? v.profile.goals.filter((g): g is Goal => GOALS.some((x) => x.id === g)) : [];
    const scroll = SCROLL_HABITS.find((h) => h.id === (v.profile as Obj).scroll)?.id ?? null;
    return {
      saved: {
        version: 1,
        onboarding,
        profile: { goals, scroll },
        routine: r,
        prefs: p,
        sessions: v.sessions.filter(session).slice(-MAX_RECORDS),
        nights: v.nights.filter(night).slice(-MAX_RECORDS),
      },
      corrupt: false,
    };
  } catch {
    return { saved: DEFAULT_SAVED, corrupt: true };
  }
}

export async function loadSaved(): Promise<{ saved: Saved; corrupt: boolean }> {
  const raw = await AsyncStorage.getItem(KEY);
  const result = parseSaved(raw);
  // Keep the unreadable copy so it can be recovered; never overwrite it silently.
  if (result.corrupt && raw !== null) await AsyncStorage.setItem(CORRUPT_KEY, raw);
  return result;
}

export const writeSaved = (s: Saved) => AsyncStorage.setItem(KEY, JSON.stringify(s));
export const clearSaved = () => AsyncStorage.multiRemove([KEY, CORRUPT_KEY]);
