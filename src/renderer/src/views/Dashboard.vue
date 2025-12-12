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
</style>
