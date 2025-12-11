import { contextBridge, ipcRenderer } from 'electron'
import type { Spell } from '../shared/types/Spell'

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
  getSpells(): Promise<Spell[]> {
    return ipcRenderer.invoke('spells:get')
  },
  saveSpells(spells: Spell[]): Promise<void> {
    return ipcRenderer.invoke('spells:save', spells)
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
  // @ts-expect-error electron
  window.electron = electronApi
  // @ts-expect-error api
  window.api = api
}
