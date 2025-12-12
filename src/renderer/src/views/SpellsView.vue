<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useSpellStore } from '../store/SpellStore'
import type { SpellSchool } from '../../../shared/types/Spellschool'
import { Spell } from '../../../shared/types/Spell'
import type { Class } from '../../../shared/types/Class'
import { useRouter } from 'vue-router'

const router = useRouter()

const spellStore = useSpellStore()

const searchQuery = ref('')
const levelFilter = ref<number[]>([])
const schoolFilter = ref<SpellSchool[]>([])
const classFilter = ref<Class[]>([])
const concentrationFilter = ref(false)
const ritualFilter = ref(false)

const resetFilters = (): void => {
  searchQuery.value = ''
  levelFilter.value = []
  schoolFilter.value = []
  classFilter.value = []
  concentrationFilter.value = false
  ritualFilter.value = false
}

const spells = computed(() => spellStore.spells)

const levels = computed(() => {
  const set = new Set<number>()
  for (const s of spells.value) set.add(s.level)
  return Array.from(set).sort((a, b) => a - b)
})

const schools = computed<SpellSchool[]>(() => {
  const set = new Set<SpellSchool>()
  for (const s of spells.value) set.add(s.school)
  return Array.from(set).sort()
})

const classes = computed<Class[]>(() => {
  const set = new Set<Class>()
  for (const s of spells.value) {
    for (const c of s.classes ?? []) {
      set.add(c)
    }
  }
  return Array.from(set).sort()
})

const filteredSpells = computed(() =>
  spells.value.filter((spell: Spell) => {
    if (levelFilter.value.length > 0 && !levelFilter.value.includes(spell.level)) {
      return false
    }

    if (schoolFilter.value.length > 0 && !schoolFilter.value.includes(spell.school)) {
      return false
    }

    if (
      classFilter.value.length > 0 &&
      (!spell.classes || !spell.classes.some((c) => classFilter.value.includes(c)))
    ) {
      return false
    }

    if (concentrationFilter.value && !spell.concentration) {
      return false
    }

    if (ritualFilter.value && !spell.ritual) {
      return false
    }

    const q = searchQuery.value.trim().toLowerCase()
    if (!q) return true

    const haystack = `${spell.name} ${spell.description}`.toLowerCase()
    return haystack.includes(q)
  })
)

function goEdit(id: string): void {
  router.push({ name: 'SpellEdit', params: { id } })
}

onMounted(() => {
  spellStore.load()
})
</script>

<template>
  <div class="spells-view">
    <header class="spells-toolbar">
      <div class="spells-toolbar-left">
        <h2 class="spells-title">Sorts</h2>
        <span class="spells-count"> {{ filteredSpells.length }} / {{ spells.length }} sorts </span>
      </div>

      <div class="spells-toolbar-right">
        <!-- Level Filter -->
        <label class="field">
          <span class="field-label">Niveaux</span>
          <select v-model="levelFilter" class="field-input" multiple>
            <option v-for="lvl in levels" :key="lvl" :value="lvl">
              {{ lvl === 0 ? '0 - Tour de magie' : lvl }}
            </option>
          </select>
        </label>

        <!-- School Filter -->
        <label class="field">
          <span class="field-label">Écoles</span>
          <select v-model="schoolFilter" class="field-input" multiple>
            <option v-for="school in schools" :key="school" :value="school">
              {{ school }}
            </option>
          </select>
        </label>

        <!-- Classes Filter -->
        <label class="field">
          <span class="field-label">Classes</span>
          <select v-model="classFilter" class="field-input" multiple>
            <option v-for="cls in classes" :key="cls" :value="cls">
              {{ cls }}
            </option>
          </select>
        </label>

        <!-- Flags Filter -->
        <label class="field">
          <span class="field-label">Propriétés</span>
          <div class="flags-group">
            <label class="checkbox checkbox--small">
              <input v-model="concentrationFilter" type="checkbox" />
              <span>Concentration</span>
            </label>
            <label class="checkbox checkbox--small">
              <input v-model="ritualFilter" type="checkbox" />
              <span>Rituel</span>
            </label>
          </div>
        </label>

        <!-- Search -->
        <label class="field field--search">
          <span class="field-label">Recherche</span>
          <input
            v-model="searchQuery"
            type="text"
            class="field-input"
            placeholder="Nom ou description..."
          />
        </label>

        <button type="button" class="reset-btn" @click="resetFilters">Réinitialiser</button>
      </div>
    </header>

    <!-- Filtered List -->
    <section class="spells-list">
      <article v-for="spell in filteredSpells" :key="spell.id" class="spell-card">
        <header class="spell-card-header">
          <div class="spell-header-top">
            <div class="spell-meta">
              <span class="badge badge--level">Niv. {{ spell.level }}</span>
              <span class="badge badge--school">{{ spell.school }}</span>
            </div>

            <button class="edit-btn" type="button" title="Éditer" @click="goEdit(spell.id)">
              <img src="../assets/feather.png" alt="Éditer" class="edit-icon" />
            </button>
          </div>

          <h3 class="spell-name">{{ spell.name }}</h3>
        </header>

        <span class="spell-detail"> <strong>Incantation :</strong> {{ spell.castingTime }} </span>
        <span class="spell-detail"> <strong>Portée :</strong> {{ spell.range }} </span>
        <span class="spell-detail">
          <strong>Composantes :</strong>
          {{ spell.spellComponents.verbal ? 'V ' : '' }}
          {{ spell.spellComponents.somatic ? 'S ' : '' }}

          <span v-if="spell.spellComponents.material">
            M ({{ spell.spellComponents.material }})
          </span>
        </span>
        <span class="spell-detail"> <strong>Durée :</strong> {{ spell.duration }} </span>
        <span class="spell-detail">
          <strong>Classes :</strong>
          {{ spell.classes.join(', ') }}
        </span>
        <span class="spell-detail">
          <div class="spell-properties">
            <div class="prop-line">
              <strong>Concentration :</strong>
              <span :class="spell.concentration ? 'prop-yes' : 'prop-no'">
                {{ spell.concentration ? '✔' : '✘' }}
              </span>
              <strong style="margin-left: 8rem">Rituel :</strong>
              <span :class="spell.ritual ? 'prop-yes' : 'prop-no'">
                {{ spell.ritual ? '✔' : '✘' }}
              </span>
            </div>
          </div>
        </span>

        <footer class="spell-footer">
          <p class="spell-description">
            {{ spell.description }}
          </p>
        </footer>
      </article>

      <div v-if="!filteredSpells.length" class="no-results-card">
        <img src="@renderer/assets/no-spell.png" alt="Aucun sort" class="no-results-image" />

        <div class="no-results-content">
          <h3 class="no-results-title">Aucun sort trouvé</h3>
          <p class="no-results-text">Aucun sort ne correspond aux filtres actuels</p>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.spells-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 1rem 1.5rem;
  box-sizing: border-box;
  gap: 1rem;
  overflow-x: hidden;
}

.spells-toolbar {
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  gap: 2rem;
  padding: 0.75rem 1rem;
  border-radius: 0.75rem;
  background: rgba(12, 8, 4, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(10px);
}

.spells-toolbar-left {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.spells-title {
  margin: 0;
  font-size: 1.25rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.spells-count {
  font-size: 0.8rem;
  opacity: 0.8;
}

.spells-toolbar-right {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-left: 5rem;
  align-items: center;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  min-width: 150px;
}

.field--search {
  min-width: 220px;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
}

.field-label {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  opacity: 0.8;
}

.field-input {
  border-radius: 0.45rem;
  border: 1px solid rgba(255, 255, 255, 0.18);
  padding: 0.35rem 0.6rem;
  font-size: 0.9rem;
  background: rgba(15, 10, 6, 0.9);
  color: #f6eddc;
  outline: none;
}

.field-input:focus {
  border-color: rgba(222, 186, 112, 0.9);
  box-shadow: 0 0 0 1px rgba(222, 186, 112, 0.35);
}

.spells-list {
  flex: 1;
  overflow: auto;
  padding-right: 0.25rem;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 0.75rem;
  overflow-x: hidden;
}

.spell-card {
  background: rgba(17, 12, 7, 0.92);
  border-radius: 0.75rem;
  padding: 0.75rem 0.9rem;
  border: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  min-width: 0;
}

.spell-card-header {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.spell-header-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.spell-name {
  margin: 0;
  font-size: 1.45rem;
  font-weight: 600;
  line-height: 1.25;
  white-space: normal;
  overflow: visible;
}

.spell-meta {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  flex-wrap: nowrap;
}

.badge {
  border-radius: 999px;
  padding: 0.1rem 0.45rem;
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.badge--level {
  background: rgba(222, 186, 112, 0.2);
  border: 1px solid rgba(222, 186, 112, 0.6);
}

.badge--school {
  background: rgba(152, 145, 130, 0.2);
  border: 1px solid rgba(152, 145, 130, 0.6);
}

.spell-description {
  margin: 0.2rem 0 0.3rem;
  font-size: 0.9rem;
  opacity: 0.92;
  white-space: pre-wrap;
}

.spell-footer {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  font-size: 0.8rem;
  opacity: 0.85;
}

.spell-detail strong {
  font-weight: 600;
}

.no-results {
  grid-column: 1 / -1;
  text-align: center;
  opacity: 0.8;
  margin-top: 1.5rem;
  font-size: 0.9rem;
}

.flags-group {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.checkbox {
  display: flex;
  align-items: center;
  gap: 0.35rem;
}

.checkbox--small span {
  font-size: 0.85rem;
}

.spell-properties {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 2px;
}

.prop-line {
  display: flex;
  align-items: center;
  gap: 6px;
}

.prop-yes {
  color: #7ed957;
  font-weight: bold;
  font-size: 1rem;
}

.prop-no {
  color: #d9534f;
  font-weight: bold;
  font-size: 1rem;
}

.reset-btn {
  height: 32px;
  padding: 0 0.9rem;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: transparent;
  color: #f6eddc;
  font-size: 0.8rem;
  cursor: pointer;
  white-space: nowrap;
  margin-left: auto;
}

.reset-btn:hover {
  border-color: rgba(222, 186, 112, 0.9);
  background: rgba(222, 186, 112, 0.15);
}

.no-results-card {
  grid-column: 1 / -1;
  display: flex;
  justify-content: center;
  align-items: center;
  text-align: center;
  gap: 0.9rem;
  padding: 0.9rem 1.1rem;
  margin-top: 1rem;
  border-radius: 0.75rem;
  background: rgba(12, 8, 4, 0.9);
  border: 1px solid rgba(255, 255, 255, 0.06);
  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.4);
}

.no-results-icon {
  font-size: 1.8rem;
  opacity: 0.9;
}

.no-results-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2rem;
}

.no-results-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}

.no-results-text {
  margin: 0;
  font-size: 0.85rem;
  opacity: 0.85;
}

.no-results-image {
  width: 256px;
  height: 256px;
  object-fit: contain;
  opacity: 0.8;
  filter: drop-shadow(0 0 4px rgba(0, 0, 0, 0.4));
}

.spell-right {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
  white-space: nowrap;
  margin-left: auto;
}

.edit-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border: none;
  background: transparent;
  border-radius: 999px;
  cursor: pointer;
  padding: 0;
  flex-shrink: 0;
}

.edit-icon {
  width: 32px;
  height: 32px;
  object-fit: contain;
  opacity: 0.85;
  pointer-events: none;
}

.edit-btn:hover {
  background: rgba(222, 186, 112, 0.18);
  transform: translateY(-1px);
}

.edit-btn:hover .edit-icon {
  opacity: 1;
}
</style>
