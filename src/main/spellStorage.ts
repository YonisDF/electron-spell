import { app } from 'electron'
import { promises as fs } from 'fs'
import path from 'path'
import type { Spell } from '../shared/types/Spell'

const FILE_NAME = 'spells.json'

function getSpellsFilePath(): string {
  const userData = app.getPath('userData')
  return path.join(userData, FILE_NAME)
}

export async function loadSpells(): Promise<Spell[]> {
  const filePath = getSpellsFilePath()

  try {
    const data = await fs.readFile(filePath, 'utf-8')
    const parsed = JSON.parse(data)
    if (!Array.isArray(parsed)) return []
    return parsed
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return []
    }
    console.error('[spellStorage] Failed to load spells:', error)
    throw error
  }
}

export async function saveSpells(spells: Spell[]): Promise<void> {
  const filePath = getSpellsFilePath()

  const json = JSON.stringify(spells, null, 2)
  await fs.mkdir(path.dirname(filePath), { recursive: true })
  await fs.writeFile(filePath, json, 'utf-8')
}
