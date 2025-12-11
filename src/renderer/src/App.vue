<script setup lang="ts">
import SidebarNav from './components/Sidebar.vue'
</script>

<template>
  <div class="app-root">
    <SidebarNav />
    <main class="app-main">
      <router-view />
    </main>
  </div>
</template>

<style scoped>
.app-root {
  display: flex;
  min-height: 100vh;
}

.app-main {
  flex: 1;
  min-width: 0;
}
</style>
