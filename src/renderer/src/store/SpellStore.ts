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
    async load() {
      if (this.loaded) return
      try {
        const data = await window.api.getSpells()
        this.spells = data
        this.loaded = true
      } catch (e) {
        console.error('[useSpellStore] Failed to load spells:', e)
      }
    },

    async save() {
      try {
        const plainSpells: Spell[] = JSON.parse(JSON.stringify(this.spells))
        await window.api.saveSpells(plainSpells)
      } catch (e) {
        console.error('[useSpellStore] Failed to save spells:', e)
      }
    },

    async add(spell: Spell) {
      this.spells.push(spell)
      await this.save()
    },

    async update(spell: Spell) {
      const index = this.spells.findIndex((s) => s.id === spell.id)

      if (index === -1) {
        console.error('[useSpellStore] Trying to update a spell that does not exist:', spell.id)
        return
      }

      this.spells[index] = spell
      await this.save()
    },

    async remove(id: string) {
      const before = this.spells.length
      this.spells = this.spells.filter((s) => s.id !== id)

      if (this.spells.length === before) {
        console.warn('[useSpellStore] Tried to remove non-existing spell:', id)
      }

      await this.save()
    }
  }
})
