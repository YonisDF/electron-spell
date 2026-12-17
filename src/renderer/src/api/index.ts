import type { DataApi } from '../../../shared/types/DataApi'

/** Vrai quand le renderer tourne dans Electron (le preload expose window.api). */
export const isElectron = typeof window !== 'undefined' && 'winControls' in window

// L'implémentation mobile (et ses ~670 Ko de sorts initiaux) n'est chargée
// que hors Electron, pour ne pas alourdir le bundle desktop.
const impl: Promise<DataApi> = isElectron
  ? Promise.resolve(window.api)
  : import('./mobileApi').then((m) => m.mobileApi)

export const api: DataApi = {
  getAppVersion: async () => (await impl).getAppVersion(),

  getSpells: async () => (await impl).getSpells(),
  getSpellById: async (id) => (await impl).getSpellById(id),
  upsertSpell: async (spell) => (await impl).upsertSpell(spell),
  deleteSpell: async (id) => (await impl).deleteSpell(id),

  getCharacters: async () => (await impl).getCharacters(),
  getCharacterById: async (id) => (await impl).getCharacterById(id),
  saveCharacter: async (character) => (await impl).saveCharacter(character),
  deleteCharacter: async (id) => (await impl).deleteCharacter(id)
}
