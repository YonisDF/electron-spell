import { ipcMain } from 'electron'
import type { Character } from '../shared/types/Character'
import { getAllCharacters, getCharacterById, deleteCharacter, saveCharacter } from './db'

export function registerCharacterIpc(): void {
  ipcMain.handle('characters:get', async () => {
    return getAllCharacters()
  })

  ipcMain.handle('characters:getById', async (_e, id: string) => {
    return getCharacterById(id)
  })

  ipcMain.handle('characters:save', async (_e, character: Character) => {
    saveCharacter(character)
  })

  ipcMain.handle('characters:delete', async (_e, id: string) => {
    deleteCharacter(id)
  })
}
