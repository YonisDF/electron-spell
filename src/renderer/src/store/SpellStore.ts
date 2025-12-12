import { defineStore } from 'pinia'
import type { Spell } from '../../../shared/types/Spell'

export const useSpellStore = defineStore('spells', {
  state: () => ({
    spells: [] as Spell[],
    loaded: false
  }),

  getters: {
    getById: (state) => (id: string) => state.spells.find((s) => s.id === id) ?? null,

    sortedByLevel: (state) => [...state.spells].sort((a, b) => a.level - b.level)
  },

  actions: {
    async load(): Promise<void> {
      if (this.loaded) return

      try {
        const data = await window.api.getSpells()
        this.spells = data
        this.loaded = true
      } catch (e) {
        console.error('[useSpellStore] Failed to load spells:', e)
      }
    },

    async add(spell: Spell): Promise<void> {
      try {
        await window.api.upsertSpell(spell)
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
        await window.api.upsertSpell(spell)
        this.spells[index] = spell
      } catch (e) {
        console.error('[useSpellStore] Failed to update spell:', e)
      }
    },

    async remove(id: string): Promise<void> {
      const index = this.spells.findIndex((s) => s.id === id)

      if (index === -1) {
        console.warn('[useSpellStore] Tried to remove non-existing spell:', id)
        return
      }

      try {
        await window.api.deleteSpell(id)
        this.spells.splice(index, 1)
      } catch (e) {
        console.error('[useSpellStore] Failed to delete spell:', e)
      }
    },

    async reload(): Promise<void> {
      this.loaded = false
      this.spells = []
      await this.load()
    }
  }
})
