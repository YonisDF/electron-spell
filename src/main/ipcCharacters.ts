import { ipcMain } from 'electron'
import type { Character } from '../shared/types/Character'
import { getAllCharacters, getCharacterById, upsertCharacter, deleteCharacter } from './db'

export function registerCharacterIpc(): void {
  ipcMain.handle('characters:get', async () => {
    return getAllCharacters()
  })

  ipcMain.handle('characters:getById', async (_event, id: string) => {
    return getCharacterById(id)
  })

  ipcMain.handle('characters:upsert', async (_event, character: Character) => {
    upsertCharacter(character)
  })

  ipcMain.handle('characters:delete', async (_event, id: string) => {
    deleteCharacter(id)
  })
}
