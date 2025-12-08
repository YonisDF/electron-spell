import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import { Spell } from '../shared/types/Spell'

// Custom APIs for renderer
const api = {
  getSpells(): Promise<Spell[]> {
    return ipcRenderer.invoke('spells:get')
  },
  saveSpells(spells: Spell[]): Promise<void> {
    return ipcRenderer.invoke('spells:save', spells)
  }
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
