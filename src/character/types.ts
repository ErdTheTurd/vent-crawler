export type SkinTone = 0 | 1 | 2 | 3;
export type HairStyle = 0 | 1 | 2;
export type HairColor = 0 | 1 | 2 | 3;
export type OutfitTop = 0 | 1 | 2;
export type OutfitPants = 0 | 1 | 2;
export type Accessory = 'none' | 'headlamp' | 'goggles' | 'hardhat';

export interface CharacterData {
  name: string;
  skin: SkinTone;
  hairStyle: HairStyle;
  hairColor: HairColor;
  top: OutfitTop;
  pants: OutfitPants;
  accessory: Accessory;
}

export const SAVE_KEY = 'vent_crawler_character_v1';

export const DEFAULT_CHARACTER: CharacterData = {
  name: 'TECH',
  skin: 1,
  hairStyle: 1,
  hairColor: 2,
  top: 0,
  pants: 1,
  accessory: 'headlamp',
};