import type { ImageSourcePropType } from 'react-native';
import type { SoundId } from '../domain/sounds';

/** Original OffSwitch illustrations. */
export const SOUND_ART: Record<SoundId, ImageSourcePropType> = {
  rain: require('../../assets/art/rain.jpg'),
  tide: require('../../assets/art/tide.jpg'),
  embers: require('../../assets/art/embers.jpg'),
  'night-air': require('../../assets/art/night-air.jpg'),
};

export const SCENE_ART = {
  hills: require('../../assets/art/hills.jpg') as ImageSourcePropType,
  bedroom: require('../../assets/art/bedroom.jpg') as ImageSourcePropType,
};
