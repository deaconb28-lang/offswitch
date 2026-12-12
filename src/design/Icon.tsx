import Svg, { Path, Circle } from 'react-native-svg';
import { color as palette } from './tokens';

export type IconName =
  | 'moon' | 'breath' | 'chart' | 'settings' | 'chevron' | 'back' | 'close' | 'check'
  | 'pause' | 'play' | 'lock' | 'sound' | 'bell' | 'heart' | 'shield' | 'sparkle' | 'help' | 'more' | 'plus' | 'sun';

const STROKE: Record<IconName, string> = {
  moon: 'M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z',
  breath: 'M3 9c3-3 6-3 9 0s6 3 9 0M3 15c3-3 6-3 9 0s6 3 9 0',
  chart: 'M5 20V11M12 20V5M19 20v-6',
  settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4.5v5M8 14.5v5',
  chevron: 'M9.5 6l6 6-6 6',
  back: 'M14.5 6l-6 6 6 6',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  pause: 'M9 6v12M15 6v12',
  play: 'M8 5.5v13l10-6.5-10-6.5Z',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13z',
  sound: 'M4 10v4h4l5 4V6L8 10H4ZM16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16ZM10 20.5a2 2 0 0 0 4 0',
  heart: 'M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z',
  shield: 'M12 3.5l7 3v5.5c0 4.2-3 7.4-7 8.5-4-1.1-7-4.3-7-8.5V6.5l7-3Z',
  sparkle: 'M12 4v4M12 16v4M4 12h4M16 12h4',
  help: 'M9.2 9a2.9 2.9 0 0 1 5.6 1c0 2-2.8 2.4-2.8 4.2M12 17.6v.4',
  more: 'M6 12h.01M12 12h.01M18 12h.01',
  plus: 'M12 5v14M5 12h14',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
};

export function Icon({ name, size = 22, color = palette.text, weight = 1.6 }: { name: IconName; size?: number; color?: string; weight?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={STROKE[name]} stroke={color} strokeWidth={name === 'more' ? weight * 2.2 : weight} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {name === 'sparkle' && <Circle cx={12} cy={12} r={1.6} fill={color} />}
    </Svg>
  );
}
