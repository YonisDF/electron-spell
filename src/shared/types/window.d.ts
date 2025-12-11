export interface WinControls {
  minimize: () => void
  maximize: () => void
  close: () => void
}

declare global {
  interface Window {
    winControls: WinControls
  }
}

export {}
