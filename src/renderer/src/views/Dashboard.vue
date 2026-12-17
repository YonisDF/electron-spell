<script lang="ts"></script>

<template>
  <div class="dashboard">
    <img src="../assets/dnd-emblem.png" alt="Dashboard" class="dashboard-image" />
  </div>
</template>

<style scoped>
.dashboard {
  width: 100%;
  height: 100%;

  display: flex;
  align-items: center;
  justify-content: center;

  overflow: hidden;
}

.dashboard-image {
  width: 50%;
  height: 50%;

  object-fit: cover;
  object-position: center;

  user-select: none;
  pointer-events: none;
}

/* Écran en portrait : l'image (16:9) est affichée en entier au lieu d'être rognée sur les côtés. */
@media (max-width: 768px) {
  .dashboard-image {
    width: 100%;
    height: auto;
    max-height: 80%;
    object-fit: contain;
  }
}
</style>
