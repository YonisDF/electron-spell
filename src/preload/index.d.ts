import type { ElectronAPI } from '@electron-toolkit/preload'
import type { Spell } from '../shared/types/Spell'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      getSpells(): Promise<Spell[]>
      saveSpells(spells: Spell[]): Promise<void>
    }
    winControls: {
      minimize: () => void
      maximize: () => void
      close: () => void
    }
  }
}

export {}
