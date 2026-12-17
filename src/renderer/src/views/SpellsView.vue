<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { useSpellStore } from '../store/SpellStore'
import type { SpellSchool } from '../../../shared/types/Spellschool'
import { Spell } from '../../../shared/types/Spell'
import type { Class } from '../../../shared/types/Class'
import { useRouter } from 'vue-router'
import '../styles/spell-form.css'

const router = useRouter()

const spellStore = useSpellStore()

const searchQuery = ref('')
const levelFilter = ref<number[]>([])
const schoolFilter = ref<SpellSchool[]>([])
const classFilter = ref<Class[]>([])
const concentrationFilter = ref(false)
const ritualFilter = ref(false)
const showHidden = ref(false)
const listMode = ref<'cards' | 'rows'>('rows')
const filtersOpen = ref(false)
const viewMode = ref<'list' | 'detail'>('list')
const selectedSpellId = ref<string | null>(null)
const cardsListRef = ref<HTMLElement | null>(null)
const rowsListRef = ref<HTMLElement | null>(null)

const resetFilters = (): void => {
  searchQuery.value = ''
  levelFilter.value = []
  schoolFilter.value = []
  classFilter.value = []
  concentrationFilter.value = false
  ritualFilter.value = false
  showHidden.value = false
}

function setViewMode(mode: 'cards' | 'rows'): void {
  listMode.value = mode
  viewMode.value = 'list'
  selectedSpellId.value = null
}

function openSpellDetail(id: string): void {
  selectedSpellId.value = id
  viewMode.value = 'detail'
}

function closeSpellDetail(): void {
  viewMode.value = 'list'
  nextTick(() => {
    const list = listMode.value === 'rows' ? rowsListRef.value : cardsListRef.value
    if (!list || !selectedSpellId.value) return
    const item = list.querySelector<HTMLElement>(`[data-spell-id="${selectedSpellId.value}"]`)
    if (!item) return
    requestAnimationFrame(() => {
      item.scrollIntoView({ block: 'start', inline: 'nearest' })
    })
  })
}

// Liste normale : sorts visibles. Case « sorts masqués » : uniquement les sorts de base masqués, pour les restaurer.
const spells = computed(() =>
  showHidden.value ? spellStore.spells.filter((s) => s.hidden) : spellStore.visibleSpells
)

function restore(id: string): void {
  spellStore.setHidden(id, false)
}
const selectedSpell = computed(() =>
  selectedSpellId.value ? spellStore.getById(selectedSpellId.value) : null
)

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
  spells.value
    .filter((spell: Spell) => {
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
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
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
        <div class="view-switch">
          <span class="view-switch-label">Affichage</span>
          <div class="view-switch-buttons">
            <button
              type="button"
              class="view-switch-btn"
              :class="{ 'view-switch-btn--active': listMode === 'cards' }"
              @click="setViewMode('cards')"
            >
              Cartes
            </button>
            <button
              type="button"
              class="view-switch-btn"
              :class="{ 'view-switch-btn--active': listMode === 'rows' }"
              @click="setViewMode('rows')"
            >
              Lignes
            </button>
          </div>
        </div>
        <button type="button" class="filters-toggle" @click="filtersOpen = !filtersOpen">
          {{ filtersOpen ? 'Masquer les filtres' : 'Filtres et recherche' }}
        </button>
      </div>

      <div class="spells-toolbar-right" :class="{ 'spells-toolbar-right--open': filtersOpen }">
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
            <label class="checkbox checkbox--small">
              <input v-model="showHidden" type="checkbox" />
              <span>Sorts masqués ({{ spellStore.hiddenCount }})</span>
            </label>
          </div>
        </label>

        <!-- Search -->
        <div class="search-reset">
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
      </div>
    </header>

    <!-- Filtered List -->
    <section
      v-if="viewMode === 'list' && listMode === 'cards'"
      ref="cardsListRef"
      class="spells-list"
    >
      <article
        v-for="spell in filteredSpells"
        :key="spell.id"
        class="spell-card"
        :data-spell-id="spell.id"
      >
        <header class="spell-card-header">
          <div class="spell-header-top">
            <div class="spell-meta">
              <span class="badge badge--level">Niv. {{ spell.level }}</span>
              <span class="badge badge--school">{{ spell.school }}</span>
              <span v-if="!spell.isBase" class="badge badge--custom">Perso</span>
            </div>

            <button v-if="spell.hidden" class="restore-btn" type="button" @click="restore(spell.id)">
              Restaurer
            </button>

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
              <strong class="prop-gap">Rituel :</strong>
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
          <p class="no-results-text">
            {{
              showHidden
                ? 'Aucun sort masqué'
                : 'Aucun sort ne correspond aux filtres actuels'
            }}
          </p>
        </div>
      </div>
    </section>

    <section
      v-else-if="viewMode === 'list' && listMode === 'rows'"
      ref="rowsListRef"
      class="spells-rows"
    >
      <div v-if="filteredSpells.length" class="spell-row-header">
        <span>Nom</span>
        <span>Niveau</span>
        <span>École</span>
        <span>Incantation</span>
        <span>Portée</span>
        <span></span>
      </div>

      <article
        v-for="spell in filteredSpells"
        :key="spell.id"
        class="spell-row"
        :data-spell-id="spell.id"
        @click="openSpellDetail(spell.id)"
      >
        <span class="spell-row-name">{{ spell.name }}</span>
        <span class="spell-row-cell">Niv. {{ spell.level }}</span>
        <span class="spell-row-cell">{{ spell.school }}</span>
        <span class="spell-row-cell">{{ spell.castingTime }}</span>
        <span class="spell-row-cell">{{ spell.range }}</span>
        <button
          v-if="spell.hidden"
          class="restore-btn restore-btn--icon"
          type="button"
          title="Restaurer"
          aria-label="Restaurer"
          @click.stop="restore(spell.id)"
        >
          ↺
        </button>
        <button v-else class="edit-btn" type="button" title="Éditer" @click.stop="goEdit(spell.id)">
          <img src="../assets/feather.png" alt="Éditer" class="edit-icon" />
        </button>
      </article>

      <div v-if="!filteredSpells.length" class="no-results-card">
        <img src="@renderer/assets/no-spell.png" alt="Aucun sort" class="no-results-image" />

        <div class="no-results-content">
          <h3 class="no-results-title">Aucun sort trouvé</h3>
          <p class="no-results-text">
            {{
              showHidden
                ? 'Aucun sort masqué'
                : 'Aucun sort ne correspond aux filtres actuels'
            }}
          </p>
        </div>
      </div>
    </section>

    <section v-else class="spells-detail">
      <div class="detail-toolbar">
        <button type="button" class="detail-back" @click="closeSpellDetail">
          Retour à la liste
        </button>
      </div>

      <article v-if="selectedSpell" class="spell-card spell-card--detail">
        <header class="spell-card-header">
          <div class="spell-header-top">
            <div class="spell-meta">
              <span class="badge badge--level">Niv. {{ selectedSpell.level }}</span>
              <span class="badge badge--school">{{ selectedSpell.school }}</span>
              <span v-if="!selectedSpell.isBase" class="badge badge--custom">Perso</span>
            </div>

            <button
              v-if="selectedSpell.hidden"
              class="restore-btn"
              type="button"
              @click="restore(selectedSpell.id)"
            >
              Restaurer
            </button>

            <button class="edit-btn" type="button" title="Éditer" @click="goEdit(selectedSpell.id)">
              <img src="../assets/feather.png" alt="Éditer" class="edit-icon" />
            </button>
          </div>

          <h3 class="spell-name">{{ selectedSpell.name }}</h3>
        </header>

        <span class="spell-detail">
          <strong>Incantation :</strong> {{ selectedSpell.castingTime }}
        </span>
        <span class="spell-detail"> <strong>Portée :</strong> {{ selectedSpell.range }} </span>
        <span class="spell-detail">
          <strong>Composantes :</strong>
          {{ selectedSpell.spellComponents.verbal ? 'V ' : '' }}
          {{ selectedSpell.spellComponents.somatic ? 'S ' : '' }}

          <span v-if="selectedSpell.spellComponents.material">
            M ({{ selectedSpell.spellComponents.material }})
          </span>
        </span>
        <span class="spell-detail"> <strong>Durée :</strong> {{ selectedSpell.duration }} </span>
        <span class="spell-detail">
          <strong>Classes :</strong>
          {{ selectedSpell.classes.join(', ') }}
        </span>
        <span class="spell-detail">
          <div class="spell-properties">
            <div class="prop-line">
              <strong>Concentration :</strong>
              <span :class="selectedSpell.concentration ? 'prop-yes' : 'prop-no'">
                {{ selectedSpell.concentration ? '✔' : '✘' }}
              </span>
              <strong class="prop-gap">Rituel :</strong>
              <span :class="selectedSpell.ritual ? 'prop-yes' : 'prop-no'">
                {{ selectedSpell.ritual ? '✔' : '✘' }}
              </span>
            </div>
          </div>
        </span>

        <footer class="spell-footer">
          <p class="spell-description">
            {{ selectedSpell.description }}
          </p>
        </footer>
      </article>

      <div v-else class="no-results-card">
        <img src="@renderer/assets/no-spell.png" alt="Aucun sort" class="no-results-image" />

        <div class="no-results-content">
          <h3 class="no-results-title">Aucun sort trouvé</h3>
          <p class="no-results-text">Ce sort n'existe plus.</p>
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

.view-switch {
  margin-top: 0.35rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.view-switch-label {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  opacity: 0.8;
}

.view-switch-buttons {
  display: inline-flex;
  gap: 0.35rem;
}

.view-switch-btn {
  height: 28px;
  padding: 0 0.65rem;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: transparent;
  color: #f6eddc;
  font-size: 0.75rem;
  cursor: pointer;
  white-space: nowrap;
}

.view-switch-btn:hover {
  border-color: rgba(222, 186, 112, 0.9);
  background: rgba(222, 186, 112, 0.15);
}

.view-switch-btn--active {
  background: rgba(222, 186, 112, 0.9);
  color: #120d07;
  border-color: rgba(255, 224, 150, 1);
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

.search-reset {
  display: flex;
  flex-direction: column;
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

.spells-rows {
  flex: 1;
  overflow: auto;
  padding-right: 0.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.spells-detail {
  flex: 1;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.detail-toolbar {
  display: flex;
  justify-content: flex-start;
}

.detail-back {
  height: 32px;
  padding: 0 0.9rem;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: rgba(17, 12, 7, 0.9);
  color: #f6eddc;
  font-size: 0.8rem;
  cursor: pointer;
  white-space: nowrap;
}

.detail-back:hover {
  border-color: rgba(222, 186, 112, 0.8);
  background: rgba(32, 22, 14, 0.98);
}

.spell-row-header {
  display: grid;
  grid-template-columns: 1.6fr 0.7fr 0.9fr 1.2fr 1fr 44px;
  gap: 0.6rem;
  padding: 0.45rem 0.7rem;
  border-radius: 0.7rem;
  background: rgba(12, 8, 4, 0.75);
  border: 1px solid rgba(255, 255, 255, 0.06);
  text-transform: uppercase;
  font-size: 0.7rem;
  letter-spacing: 0.08em;
  opacity: 0.8;
}

.spell-row {
  display: grid;
  grid-template-columns: 1.6fr 0.7fr 0.9fr 1.2fr 1fr 44px;
  gap: 0.6rem;
  align-items: center;
  background: rgba(17, 12, 7, 0.92);
  border-radius: 0.75rem;
  padding: 0.6rem 0.7rem;
  border: 1px solid rgba(255, 255, 255, 0.06);
  cursor: pointer;
  content-visibility: auto;
  contain-intrinsic-size: 56px 1000px;
}

.spell-row:hover {
  border-color: rgba(222, 186, 112, 0.8);
  background: rgba(32, 22, 14, 0.98);
}

.spell-row-name {
  font-size: 1rem;
  font-weight: 600;
}

.spell-row-cell {
  font-size: 0.85rem;
  opacity: 0.9;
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
  content-visibility: auto;
  contain-intrinsic-size: 220px 1000px;
}

.spell-card--detail {
  width: 100%;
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

.prop-gap {
  margin-left: 8rem;
}

.badge--custom {
  border-color: rgba(120, 180, 140, 0.7);
  color: #bfe3c8;
}

.restore-btn {
  height: 32px;
  min-width: 40px;
  padding: 0 0.8rem;
  border-radius: 999px;
  border: 1px solid rgba(222, 186, 112, 0.8);
  background: rgba(222, 186, 112, 0.15);
  color: #f6eddc;
  font-size: 0.85rem;
  cursor: pointer;
  white-space: nowrap;
}

.restore-btn--icon {
  width: 40px;
  height: 40px;
  min-width: 0;
  padding: 0;
  font-size: 1.2rem;
}

.restore-btn:hover {
  background: rgba(222, 186, 112, 0.3);
}

.filters-toggle {
  display: none;
}

@media (max-width: 768px) {
  .spells-view {
    padding: 0.75rem;
    gap: 0.75rem;
  }

  .spells-toolbar {
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.75rem;
  }

  .spells-toolbar-left {
    width: 100%;
  }

  .filters-toggle {
    display: block;
    margin-top: 0.5rem;
    height: 36px;
    border-radius: 999px;
    border: 1px solid rgba(222, 186, 112, 0.6);
    background: rgba(222, 186, 112, 0.12);
    color: #f6eddc;
    font-size: 0.85rem;
    cursor: pointer;
  }

  .spells-toolbar-right {
    display: none;
    margin-left: 0;
    width: 100%;
    flex-direction: column;
    align-items: stretch;
  }

  .spells-toolbar-right--open {
    display: flex;
    flex-wrap: nowrap;
    max-height: 55vh;
    overflow-y: auto;
  }

  .field,
  .field--search {
    min-width: 0;
  }

  .field--search {
    flex-direction: column;
    align-items: stretch;
  }

  .field-input {
    font-size: 1rem;
  }

  .spells-list {
    grid-template-columns: minmax(0, 1fr);
  }

  .spell-row-header {
    display: none;
  }

  .spell-row {
    grid-template-columns: minmax(0, 1fr) auto 44px;
  }

  .spell-row-name,
  .spell-name {
    overflow-wrap: anywhere;
  }

  /* Sur téléphone : nom, niveau et bouton d'édition seulement. */
  .spell-row > .spell-row-cell:nth-child(n + 3) {
    display: none;
  }

  .prop-gap {
    margin-left: 1.5rem;
  }

  .prop-line {
    flex-wrap: wrap;
  }

  .no-results-image {
    width: 160px;
    height: 160px;
  }
}
</style>
