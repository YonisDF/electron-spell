<script setup lang="ts">
import SidebarNav from './components/Sidebar.vue'
import { isElectron } from './api'
</script>

<template>
  <div class="app-shell" :class="{ 'app-shell--mobile': !isElectron }">
    <header v-if="isElectron" class="titlebar">
      <img src="./assets/icon.png" class="titlebar-icon" alt="" />
      <span class="titlebar-title">Spell Manager</span>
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
  /* Hauteur et largeur fournies par le système (Window Controls Overlay) ; les boutons
     natifs réduire / agrandir / fermer sont dessinés par Windows dans la zone de droite. */
  flex: 0 0 auto;
  height: env(titlebar-area-height, 36px);
  width: env(titlebar-area-width, 100%);
  box-sizing: border-box;
  background: #1b1b1b;
  color: #e9ddc5;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  font-family: 'Segoe UI Variable Text', 'Segoe UI', system-ui, sans-serif;
  font-size: 12px;
  user-select: none;
  -webkit-app-region: drag;
}

.titlebar-icon {
  width: 16px;
  height: 16px;
}

.titlebar-title {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
