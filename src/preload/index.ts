import { contextBridge, ipcRenderer } from 'electron'
import type { Spell } from '../shared/types/Spell'
import type { Character } from '../shared/types/Character'

const electronApi = {
  ipcRenderer: {
    send(channel: string, ...args: unknown[]) {
      ipcRenderer.send(channel, ...args)
    },
    on(channel: string, func: (...args: unknown[]) => void) {
      ipcRenderer.on(channel, (_event, ...data) => func(...data))
    },
    once(channel: string, func: (...args: unknown[]) => void) {
      ipcRenderer.once(channel, (_event, ...data) => func(...data))
    }
  },
  process: {
    versions: process.versions
  }
}

const api = {
  getAppVersion(): Promise<string> {
    return ipcRenderer.invoke('app:getVersion')
  },

  // --- SPELLS ---
  getSpells(): Promise<Spell[]> {
    return ipcRenderer.invoke('spells:get')
  },
  getSpellById(id: string): Promise<Spell | null> {
    return ipcRenderer.invoke('spells:getById', id)
  },
  upsertSpell(spell: Spell): Promise<void> {
    return ipcRenderer.invoke('spells:upsert', spell)
  },
  deleteSpell(id: string): Promise<void> {
    return ipcRenderer.invoke('spells:delete', id)
  },

  // --- CHARACTERS ---
  getCharacters(): Promise<Character[]> {
    return ipcRenderer.invoke('characters:get')
  },
  getCharacterById(id: string): Promise<Character | null> {
    return ipcRenderer.invoke('characters:getById', id)
  },
  saveCharacter(character: Character): Promise<void> {
    return ipcRenderer.invoke('characters:save', character)
  },
  deleteCharacter(id: string): Promise<void> {
    return ipcRenderer.invoke('characters:delete', id)
  }
}

if (process.contextIsolated) {
  contextBridge.exposeInMainWorld('electron', electronApi)
  contextBridge.exposeInMainWorld('api', api)
  contextBridge.exposeInMainWorld('winControls', {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close')
  })
} else {
  // @ts-ignore electron is injecté au runtime
  window.electron = electronApi
  // @ts-ignore api est injecté au runtime
  window.api = api
}

export type RendererApi = typeof api
