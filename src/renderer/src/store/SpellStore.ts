import { defineStore } from 'pinia'
import { api } from '../api'
import { useCharacterStore } from './CharacterStore'
import type { Spell } from '../../../shared/types/Spell'

export const useSpellStore = defineStore('spells', {
  state: () => ({
    spells: [] as Spell[],
    loaded: false
  }),

  getters: {
    getById: (state) => (id: string) => state.spells.find((s) => s.id === id) ?? null,

    sortedByLevel: (state) => [...state.spells].sort((a, b) => a.level - b.level),

    /** Sorts proposés dans les listes et les sélecteurs (hors sorts de base masqués). */
    visibleSpells: (state) => state.spells.filter((s) => !s.hidden),

    hiddenCount: (state) => state.spells.filter((s) => s.hidden).length
  },

  actions: {
    async load(): Promise<void> {
      if (this.loaded) return

      try {
        const data = await api.getSpells()
        this.spells = data
        this.loaded = true
      } catch (e) {
        console.error('[useSpellStore] Failed to load spells:', e)
      }
    },

    async add(spell: Spell): Promise<void> {
      try {
        await api.upsertSpell(spell)
        this.spells.push(spell)
      } catch (e) {
        console.error('[useSpellStore] Failed to add spell:', e)
      }
    },

    async update(spell: Spell): Promise<void> {
      const index = this.spells.findIndex((s) => s.id === spell.id)

      if (index === -1) {
        console.error('[useSpellStore] Trying to update unknown spell:', spell.id)
        return
      }

      try {
        await api.upsertSpell(spell)
        this.spells[index] = spell
      } catch (e) {
        console.error('[useSpellStore] Failed to update spell:', e)
      }
    },

    /** Masque (true) ou restaure (false) un sort de base. */
    async setHidden(id: string, hidden: boolean): Promise<void> {
      const spell = this.spells.find((s) => s.id === id)
      if (!spell) {
        console.warn('[useSpellStore] setHidden on unknown spell:', id)
        return
      }

      try {
        await api.upsertSpell({ ...spell, hidden })
        spell.hidden = hidden
      } catch (e) {
        console.error('[useSpellStore] Failed to change spell visibility:', e)
      }
    },

    /** Supprime définitivement un sort personnalisé (refusé pour un sort de base). */
    async deleteCustom(id: string): Promise<void> {
      const index = this.spells.findIndex((s) => s.id === id)
      if (index === -1 || this.spells[index].isBase) {
        console.warn('[useSpellStore] deleteCustom refused for:', id)
        return
      }

      try {
        await api.deleteSpell(id)
        this.spells.splice(index, 1)
      } catch (e) {
        console.error('[useSpellStore] Failed to delete spell:', e)
      }
    },

    /**
     * Action appelée par le bouton « Masquer / Supprimer » de l'écran d'édition.
     */
    async remove(id: string): Promise<void> {
      const spell = this.spells.find((s) => s.id === id)
      if (!spell) {
        console.warn('[useSpellStore] remove on unknown spell:', id)
        return
      }

      // Sort de base : masqué, restaurable. Les personnages qui le connaissent le gardent.
      if (spell.isBase) {
        await this.setHidden(id, true)
        return
      }

      // Sort personnalisé : supprimé définitivement, puis retiré des personnages
      // pour ne pas laisser d'id orphelin dans leurs spellIds.
      await this.deleteCustom(id)
      const characterStore = useCharacterStore()
      await characterStore.load()
      for (const character of characterStore.characters) {
        if (character.spellIds.includes(id)) {
          await characterStore.unassignSpell(character.id, id)
        }
      }
    },

    async reload(): Promise<void> {
      this.loaded = false
      this.spells = []
      await this.load()
    }
  }
})
