import { ipcMain } from 'electron'
import type { Spell } from '../shared/types/Spell'
import { loadSpells, saveSpells } from './spellStorage'

export function registerSpellIpc(): void {
  ipcMain.handle('spells:get', async () => {
    const spells = await loadSpells()
    return spells
  })

  ipcMain.handle('spells:save', async (_event, spells: Spell[]) => {
    await saveSpells(spells)
    return true
  })
}
