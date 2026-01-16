import type { ElectronAPI } from '@electron-toolkit/preload'
import type { Spell } from '../shared/types/Spell'
import type { Character } from '../shared/types/Character'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      getAppVersion(): Promise<string>
      getSpells(): Promise<Spell[]>
      getSpellById(id: string): Promise<Spell | null>
      upsertSpell(spell: Spell): Promise<void>
      deleteSpell(id: string): Promise<void>
      getCharacters(): Promise<Character[]>
      getCharacterById(id: string): Promise<Character | null>
      saveCharacter(character: Character): Promise<void>
      deleteCharacter(id: string): Promise<void>
    }
    winControls: {
      minimize: () => void
      maximize: () => void
      close: () => void
    }
  }
}

export {}
