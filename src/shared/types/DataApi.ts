import type { Spell } from './Spell'
import type { Character } from './Character'

/**
 * Accès aux données, commun à toutes les plateformes.
 * - Desktop : implémenté par le preload Electron (IPC -> SQLite).
 * - Mobile : implémenté dans le renderer (fichiers JSON via Capacitor Filesystem).
 */
export interface DataApi {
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
