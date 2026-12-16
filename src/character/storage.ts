import { DEFAULT_CHARACTER, SAVE_KEY, type CharacterData } from './types';

export function loadCharacter(): CharacterData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as CharacterData;
    if (!data.name) return null;
    return { ...DEFAULT_CHARACTER, ...data };
  } catch {
    return null;
  }
}

export function saveCharacter(ch: CharacterData): void {
  localStorage.setItem(SAVE_KEY, JSON.stringify(ch));
}