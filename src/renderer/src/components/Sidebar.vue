<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api'

const route = useRoute()
const router = useRouter()

const items = [
  { label: 'Sorts', path: '/spells' },
  { label: 'Personnages', path: '/characters' },
  { label: 'Nouveau Sort', path: '/spells/new' }
] as const

const appVersion = ref('...')

function go(path: string): void {
  if (route.path !== path) {
    router.push(path)
  }
}

onMounted(async () => {
  try {
    appVersion.value = await api.getAppVersion()
  } catch {
    appVersion.value = 'inconnue'
  }
})
</script>

<template>
  <aside class="sidebar">
    <div class="sidebar-header">
      <h1 class="sidebar-title">Spell Manager</h1>
      <p class="sidebar-subtitle">D&D 5e</p>
    </div>

    <nav class="sidebar-nav">
      <button
        v-for="item in items"
        :key="item.path"
        type="button"
        class="nav-item"
        :class="{ 'nav-item--active': route.path === item.path }"
        @click="go(item.path)"
      >
        <span class="nav-label">{{ item.label }}</span>
      </button>
    </nav>

    <div class="sidebar-footer">
      <span class="sidebar-footer-text">v{{ appVersion }}</span>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  display: flex;
  flex-direction: column;
  flex: 0 0 260px;
  width: 260px;
  height: 100%;
  padding: 1.5rem 1.25rem;
  box-sizing: border-box;
  background: #15110c;
  background: radial-gradient(circle at top, #3b2b19 0, #15110c 55%, #0b0805 100%);
  color: #f8f3e8;
  border-right: 1px solid rgba(255, 255, 255, 0.06);
}

.sidebar-header {
  margin-bottom: 2rem;
}

.sidebar-title {
  font-size: 1.3rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.sidebar-subtitle {
  margin-top: 0.2rem;
  font-size: 0.8rem;
  opacity: 0.7;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  flex: 1 1 auto;
}

.nav-item {
  width: 100%;
  text-align: left;
  border: none;
  outline: none;
  background: transparent;
  padding: 0.65rem 0.75rem;
  border-radius: 0.45rem;
  cursor: pointer;
  font-size: 0.95rem;
  color: #e9ddc5;
  display: flex;
  align-items: center;
  transition:
    background 0.16s ease-out,
    color 0.16s ease-out,
    transform 0.08s ease-out;
}

.nav-item:hover {
  background: rgba(255, 255, 255, 0.06);
  transform: translateX(2px);
}

.nav-item--active {
  background: rgba(205, 162, 92, 0.2);
  color: #f9e3b0;
}

.nav-item--active::before {
  content: '';
  width: 3px;
  height: 70%;
  margin-right: 0.5rem;
  border-radius: 999px;
  background: #d9a543;
}

.nav-label {
  flex: 1;
}

.sidebar-footer {
  margin-top: 2rem;
  font-size: 0.75rem;
  opacity: 0.65;
}

/* Mobile : la barre latérale devient une barre d'onglets en bas de l'écran. */
@media (max-width: 768px) {
  .sidebar {
    order: 2;
    flex: 0 0 auto;
    width: 100%;
    height: auto;
    padding: 0.35rem 0.5rem calc(0.35rem + env(safe-area-inset-bottom));
    border-right: none;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    background: #15110c;
  }

  .sidebar-header,
  .sidebar-footer {
    display: none;
  }

  .sidebar-nav {
    flex-direction: row;
    gap: 0.25rem;
  }

  .nav-item {
    flex: 1 1 0;
    justify-content: center;
    text-align: center;
    min-height: 48px;
    padding: 0.4rem 0.25rem;
    font-size: 0.85rem;
  }

  .nav-item:hover {
    transform: none;
  }

  .nav-item--active::before {
    display: none;
  }
}
</style>
