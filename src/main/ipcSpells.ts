import { ipcMain } from 'electron'
import type { Spell } from '../shared/types/Spell'
import {
  getAllSpells,
  getSpellById,
  upsertSpell,
  upsertSpells,
  deleteSpell,
  replaceAllSpells
} from './db'

export function registerSpellIpc(): void {
  ipcMain.handle('spells:get', async () => {
    return getAllSpells()
  })

  ipcMain.handle('spells:getById', async (_event, id: string) => {
    return getSpellById(id)
  })

  ipcMain.handle('spells:upsert', async (_event, spell: Spell) => {
    upsertSpell(spell)
  })

  ipcMain.handle('spells:upsertMany', async (_event, spells: Spell[]) => {
    upsertSpells(spells)
  })

  ipcMain.handle('spells:delete', async (_event, id: string) => {
    deleteSpell(id)
  })

  ipcMain.handle('spells:replaceAll', async (_event, spells: Spell[]) => {
    replaceAllSpells(spells)
  })
}
