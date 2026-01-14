import { defineStore } from 'pinia'
import type { Character } from '../../../shared/types/Character'
import type { Spell } from '../../../shared/types/Spell'
import { useSpellStore } from './SpellStore'

export const useCharacterStore = defineStore('characters', {
  state: () => ({
    characters: [] as Character[],
    loaded: false
  }),

  getters: {
    getById: (state) => (id: string) => state.characters.find((c) => c.id === id) ?? null,

    getSpellsForCharacter:
      (state) =>
      (id: string): Spell[] => {
        const spellStore = useSpellStore()
        const character = state.characters.find((c) => c.id === id)
        if (!character) return []

        return character.spellIds
          .map((spellId) => spellStore.getById(spellId))
          .filter((s): s is Spell => !!s)
      }
  },

  actions: {
    async load(force = false) {
      if (this.loaded && !force) return
      try {
        const data = await window.api.getCharacters()
        this.characters = data
        this.loaded = true
      } catch (e) {
        console.error('[useCharacterStore] Failed to load characters:', e)
      }
    },

    async add(character: Character) {
      try {
        await window.api.saveCharacter(character)
        this.characters.push(character)
      } catch (e) {
        console.error('[useCharacterStore] Failed to add character:', e)
      }
    },

    async update(character: Character) {
      try {
        await window.api.saveCharacter(character)
        const index = this.characters.findIndex((c) => c.id === character.id)
        if (index === -1) {
          console.warn('[useCharacterStore] Trying to update non-existing character:', character.id)
          this.characters.push(character)
        } else {
          this.characters[index] = character
        }
      } catch (e) {
        console.error('[useCharacterStore] Failed to update character:', e)
      }
    },

    async remove(id: string) {
      try {
        await window.api.deleteCharacter(id)
        this.characters = this.characters.filter((c) => c.id !== id)
      } catch (e) {
        console.error('[useCharacterStore] Failed to delete character:', e)
      }
    },

    async assignSpell(characterId: string, spellId: string) {
      const character = this.characters.find((c) => c.id === characterId)
      if (!character) {
        console.warn('[useCharacterStore] assignSpell on unknown character:', characterId)
        return
      }

      if (!character.spellIds.includes(spellId)) {
        character.spellIds.push(spellId)
        try {
          await window.api.saveCharacter(character)
        } catch (e) {
          console.error('[useCharacterStore] Failed to save character on assignSpell:', e)
        }
      }
    },

    async unassignSpell(characterId: string, spellId: string) {
      const character = this.characters.find((c) => c.id === characterId)
      if (!character) {
        console.warn('[useCharacterStore] unassignSpell on unknown character:', characterId)
        return
      }

      const before = character.spellIds.length
      character.spellIds = character.spellIds.filter((id) => id !== spellId)

      if (character.spellIds.length !== before) {
        try {
          await window.api.saveCharacter(character)
        } catch (e) {
          console.error('[useCharacterStore] Failed to save character on unassignSpell:', e)
        }
      }
    },

    async setCharacterSpells(characterId: string, spellIds: string[]) {
      const character = this.characters.find((c) => c.id === characterId)
      if (!character) {
        console.warn('[useCharacterStore] setCharacterSpells on unknown character:', characterId)
        return
      }

      character.spellIds = [...new Set(spellIds)]
      try {
        await window.api.saveCharacter(character)
      } catch (e) {
        console.error('[useCharacterStore] Failed to save character on setCharacterSpells:', e)
      }
    }
  }
})
