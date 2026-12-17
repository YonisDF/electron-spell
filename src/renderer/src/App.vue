<script setup lang="ts">
import SidebarNav from './components/Sidebar.vue'
import { isElectron } from './api'

const minimize = (): void => window.winControls.minimize()
const maximize = (): void => window.winControls.maximize()
const close = (): void => window.winControls.close()
</script>

<template>
  <div class="app-shell" :class="{ 'app-shell--mobile': !isElectron }">
    <header v-if="isElectron" class="titlebar">
      <img src="./assets/icon.png" class="titlebar-icon" />

      <span class="titlebar-title">Spell Manager</span>

      <div class="titlebar-drag-region"></div>

      <div class="titlebar-buttons">
        <button @click="minimize">—</button>
        <button @click="maximize">▢</button>
        <button @click="close">✕</button>
      </div>
    </header>

    <div class="app-root">
      <SidebarNav />
      <main class="app-main">
        <router-view />
      </main>
    </div>
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  flex-direction: column;
  height: 100vh;
  height: 100dvh;
  width: 100vw;
  overflow: hidden;
}

/* Mobile : contenu en haut, barre d'onglets en bas, marges des zones système. */
.app-shell--mobile {
  padding-top: env(safe-area-inset-top);
  box-sizing: border-box;
}

@media (max-width: 768px) {
  .app-root {
    flex-direction: column;
  }

  .app-main {
    order: 1;
  }
}

.app-root {
  display: flex;
  flex: 1 1 auto;
  min-height: 0;
}

.app-main {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow: auto;
}

.titlebar {
  flex: 0 0 32px;
  height: 32px;
  background: #1b1b1b;
  color: #eee;
  display: flex;
  align-items: center;
  padding: 0 8px;
  user-select: none;
}

.titlebar-drag-region {
  -webkit-app-region: drag;
  height: 100%;
  flex: 1;
}

.titlebar-buttons button {
  -webkit-app-region: no-drag;
  background: transparent;
  border: none;
  color: #ddd;
  width: 36px;
  height: 100%;
  cursor: pointer;
}

.titlebar-buttons button:hover {
  background: rgba(255, 255, 255, 0.12);
}

.titlebar-icon {
  width: 18px;
  height: 18px;
  margin-right: 6px;
}

.titlebar-title {
  margin-right: auto;
  z-index: 10;
  pointer-events: none;
}
</style>
