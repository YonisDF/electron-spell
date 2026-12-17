/// <reference types="vite/client" />

import type { RendererApi } from '../../preload'

declare global {
  interface Window {
    api: RendererApi
  }

  /** Version de package.json, injectée par Vite (voir vite.mobile.config.ts). */
  const __APP_VERSION__: string
}

export {}
