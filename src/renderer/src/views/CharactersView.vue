<script setup lang="ts">
import { compareFr } from '../utils/collator'
import { computed, onMounted, ref } from 'vue'
import { useCharacterStore } from '../store/CharacterStore'
import { useSpellStore } from '../store/SpellStore'
import { useRouter } from 'vue-router'
import type { Spell } from '../../../shared/types/Spell'
import type { SpellSchool } from '../../../shared/types/Spellschool'
import '../styles/spell-form.css'

const characterStore = useCharacterStore()
const spellStore = useSpellStore()
const router = useRouter()

const selectedId = ref<string | null>(null)
const selectedSpellId = ref<string | null>(null)

const showConfirmDelete = ref(false)

// Mobile : un seul panneau visible à la fois (liste -> sorts du personnage -> détail du sort).
const mobileSpellOpen = ref(false)
const mobileStep = computed<'list' | 'spells' | 'detail'>(() => {
  if (!selectedCharacter.value) return 'list'
  return mobileSpellOpen.value && selectedSpell.value ? 'detail' : 'spells'
})

function backToCharacters(): void {
  selectedId.value = null
  selectedSpellId.value = null
  mobileSpellOpen.value = false
}

function backToSpells(): void {
  mobileSpellOpen.value = false
}

const levelFilter = ref<number | ''>('')
const schoolFilter = ref<SpellSchool | ''>('')

const characters = computed(() => characterStore.characters)

const selectedCharacter = computed(
  () => characters.value.find((c) => c.id === selectedId.value) ?? null
)

const characterSpellsBase = computed<Spell[]>(() => {
  if (!selectedCharacter.value) return []
  return selectedCharacter.value.spellIds
    .map((id) => spellStore.getById(id))
    .filter((s): s is Spell => s !== null)
})

const spellLevels = computed(() => {
  const set = new Set<number>()
  for (const s of characterSpellsBase.value) set.add(s.level)
  return Array.from(set).sort((a, b) => a - b)
})

const spellSchools = computed<SpellSchool[]>(() => {
  const set = new Set<SpellSchool>()
  for (const s of characterSpellsBase.value) set.add(s.school as SpellSchool)
  return Array.from(set).sort()
})

const selectedSpells = computed<Spell[]>(() => {
  let list = [...characterSpellsBase.value]

  if (levelFilter.value !== '') {
    list = list.filter((s) => s.level === levelFilter.value)
  }

  if (schoolFilter.value !== '') {
    list = list.filter((s) => s.school === schoolFilter.value)
  }

  return list.sort((a, b) => {
    if (a.level !== b.level) return a.level - b.level
    return compareFr(a.name, b.name)
  })
})

const selectedSpell = computed<Spell | null>(() => {
  if (!selectedSpellId.value) return null
  return spellStore.getById(selectedSpellId.value)
})

function selectCharacter(id: string): void {
  selectedId.value = id
  mobileSpellOpen.value = false
  levelFilter.value = ''
  schoolFilter.value = ''

  const ch = characters.value.find((c) => c.id === id)

  if (ch && ch.spellIds.length > 0) {
    selectedSpellId.value = ch.spellIds[0]
  } else {
    selectedSpellId.value = null
  }
}

function selectSpell(id: string): void {
  selectedSpellId.value = id
  mobileSpellOpen.value = true
}

function newCharacter(): void {
  router.push({ name: 'CharacterNew' })
}

function editCharacter(): void {
  if (!selectedCharacter.value) return
  router.push({ name: 'CharacterEdit', params: { id: selectedCharacter.value.id } })
}

function askDeleteCharacter(): void {
  if (!selectedCharacter.value) return
  showConfirmDelete.value = true
}

function cancelDelete(): void {
  showConfirmDelete.value = false
}

async function confirmDelete(): Promise<void> {
  if (!selectedCharacter.value) return

  const idToDelete = selectedCharacter.value.id
  await characterStore.remove(idToDelete)

  if (selectedId.value === idToDelete) {
    selectedId.value = null
    selectedSpellId.value = null
  }

  showConfirmDelete.value = false
}

onMounted(() => {
  spellStore.load()
  characterStore.load()
})
</script>

<template>
  <div class="characters-view" :class="`characters-view--${mobileStep}`">
    <!-- Left : Characters + Spell list -->
    <aside class="characters-pane">
      <div class="characters-list">
        <header class="characters-header">
          <h2>Personnages</h2>
          <button class="add-btn" @click="newCharacter">+ Nouveau</button>
        </header>

        <ul class="character-items">
          <li
            v-for="ch in characters"
            :key="ch.id"
            :class="['character-item', { active: selectedId === ch.id }]"
            @click="selectCharacter(ch.id)"
          >
            <h4>{{ ch.name }}</h4>
            <span class="char-class">{{ ch.class }}</span>
          </li>

          <p v-if="characters.length === 0" class="empty">Aucun personnage</p>
        </ul>
      </div>

      <section v-if="selectedCharacter" class="char-spells">
        <div class="char-spells-header">
          <h3 class="char-spells-title">Sorts connus ({{ selectedSpells.length }})</h3>

          <div v-if="characterSpellsBase.length" class="char-spell-filters">
            <label class="filter-field">
              <span class="filter-label">Niveau</span>
              <select v-model="levelFilter" class="filter-input">
                <option value="">Tous</option>
                <option v-for="lvl in spellLevels" :key="lvl" :value="lvl">
                  {{ lvl === 0 ? '0 - Cantrip' : `Niv. ${lvl}` }}
                </option>
              </select>
            </label>

            <label class="filter-field">
              <span class="filter-label">École</span>
              <select v-model="schoolFilter" class="filter-input">
                <option value="">Toutes</option>
                <option v-for="school in spellSchools" :key="school" :value="school">
                  {{ school }}
                </option>
              </select>
            </label>
          </div>
        </div>

        <div v-if="selectedSpells.length === 0" class="no-spells">
          Aucun sort ne correspond aux filtres.
        </div>

        <ul v-else class="char-spell-list">
          <li
            v-for="sp in selectedSpells"
            :key="sp.id"
            :class="['char-spell-item', { active: selectedSpell && selectedSpell.id === sp.id }]"
            @click="selectSpell(sp.id)"
          >
            <div class="char-spell-name">{{ sp.name }}</div>
            <div class="char-spell-meta">Niv. {{ sp.level }} · {{ sp.school }}</div>
          </li>
        </ul>
      </section>
    </aside>

    <!-- Right : Spell detail + Top bar -->
    <main class="character-details">
      <div v-if="!selectedCharacter" class="no-results-card">
        <img src="@renderer/assets/no-spell.png" alt="Aucun sort" class="no-results-image" />

        <div class="no-results-content">
          <h3 class="no-results-title">Aucun personnage sélectionné</h3>
        </div>
      </div>

      <template v-else>
        <header class="details-header">
          <button type="button" class="mobile-back" @click="backToCharacters">
            ← Personnages
          </button>
          <div class="details-header-main">
            <h2>{{ selectedCharacter.name }}</h2>
            <span class="char-class">{{ selectedCharacter.class }}</span>
          </div>

          <div class="details-header-actions">
            <button class="edit-btn" type="button" @click="editCharacter">✎ Modifier</button>
            <button class="delete-btn" type="button" @click="askDeleteCharacter">Supprimer</button>
          </div>
        </header>

        <section class="spell-details">
          <button type="button" class="mobile-back mobile-back--block" @click="backToSpells">
            ← Sorts de {{ selectedCharacter.name }}
          </button>

          <div v-if="!selectedSpell" class="no-spell-selected">
            Sélectionne un sort dans la liste à gauche pour voir ses détails.
          </div>

          <article v-else class="spell-card">
            <header class="spell-card-header">
              <h3 class="spell-name">{{ selectedSpell.name }}</h3>
              <div class="spell-meta">
                <span class="badge badge--level">Niv. {{ selectedSpell.level }}</span>
                <span class="badge badge--school">{{ selectedSpell.school }}</span>
              </div>
            </header>

            <div class="spell-line">
              <strong>Incantation :</strong>
              <span>{{ selectedSpell.castingTime }}</span>
            </div>

            <div class="spell-line">
              <strong>Portée :</strong>
              <span>{{ selectedSpell.range }}</span>
            </div>

            <div class="spell-line">
              <strong>Composantes :</strong>
              <span>
                {{ selectedSpell.spellComponents.verbal ? 'V ' : '' }}
                {{ selectedSpell.spellComponents.somatic ? 'S ' : '' }}
                <span v-if="selectedSpell.spellComponents.material">
                  M ({{ selectedSpell.spellComponents.material }})
                </span>
              </span>
            </div>

            <div class="spell-line">
              <strong>Durée :</strong>
              <span>{{ selectedSpell.duration }}</span>
            </div>

            <div class="spell-line">
              <strong>Classes :</strong>
              <span>{{ selectedSpell.classes.join(', ') }}</span>
            </div>

            <div class="spell-line spell-line--props">
              <div class="prop-line">
                <strong>Concentration :</strong>
                <span :class="selectedSpell.concentration ? 'prop-yes' : 'prop-no'">
                  {{ selectedSpell.concentration ? '✔' : '✘' }}
                </span>
              </div>

              <div class="prop-line">
                <strong>Rituel :</strong>
                <span :class="selectedSpell.ritual ? 'prop-yes' : 'prop-no'">
                  {{ selectedSpell.ritual ? '✔' : '✘' }}
                </span>
              </div>
            </div>

            <footer class="spell-footer">
              <p class="spell-description">
                {{ selectedSpell.description }}
              </p>
            </footer>
          </article>
        </section>
      </template>

      <div
        v-if="showConfirmDelete && selectedCharacter"
        class="confirm-backdrop"
        @click.self="cancelDelete"
      >
        <div class="confirm-card">
          <h3 class="confirm-title">Supprimer ce personnage ?</h3>
          <p class="confirm-text">
            Es-tu sûr de vouloir supprimer
            <strong>{{ selectedCharacter.name }}</strong> ? Cette action retirera aussi ses
            associations de sorts.
          </p>

          <div class="confirm-actions">
            <button type="button" class="btn btn--ghost" @click="cancelDelete">Annuler</button>
            <button type="button" class="btn btn--danger" @click="confirmDelete">Supprimer</button>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.characters-view {
  display: flex;
  height: 100%;
  gap: 1rem;
  overflow: hidden;
}

.characters-pane {
  width: 320px;
  background: rgba(15, 10, 6, 0.92);
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  box-sizing: border-box;
}

.characters-list {
  display: flex;
  flex-direction: column;
  max-height: 50%;
}

.characters-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.6rem;
}

.add-btn {
  border-radius: 999px;
  padding: 0.3rem 0.6rem;
  font-size: 0.75rem;
  cursor: pointer;
  background: rgba(222, 186, 112, 0.9);
  border: none;
  color: #120d07;
  font-weight: 600;
}

.character-items {
  flex: 1;
  overflow-y: auto;
  padding: 0;
  margin: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.character-item {
  padding: 0.5rem 0.6rem;
  border-radius: 0.45rem;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.04);
  transition: background 0.15s;
}

.character-item:hover {
  background: rgba(222, 186, 112, 0.15);
}

.character-item.active {
  background: rgba(222, 186, 112, 0.25);
}

.char-class {
  font-size: 0.75rem;
  opacity: 0.8;
}

.empty {
  margin-top: 2rem;
  font-size: 0.9rem;
  opacity: 0.7;
}

.char-spells {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.char-spells-header {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin-bottom: 0.3rem;
}

.char-spells-title {
  margin: 0;
  font-size: 0.95rem;
}

.char-spell-filters {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.filter-field {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  min-width: 120px;
}

.filter-label {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  opacity: 0.8;
}

.filter-input {
  border-radius: 0.45rem;
  border: 1px solid rgba(255, 255, 255, 0.18);
  padding: 0.3rem 0.5rem;
  font-size: 0.85rem;
  background: rgba(10, 7, 4, 0.9);
  color: #f6eddc;
  outline: none;
}

.filter-input:focus {
  border-color: rgba(222, 186, 112, 0.9);
  box-shadow: 0 0 0 1px rgba(222, 186, 112, 0.35);
}

.no-spells {
  font-size: 0.85rem;
  opacity: 0.75;
  font-style: italic;
}

.char-spell-list {
  list-style: none;
  padding: 0;
  margin: 0;
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.char-spell-item {
  padding: 0.4rem 0.5rem;
  border-radius: 0.4rem;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.03);
  transition: background 0.12s ease;
}

.char-spell-item:hover {
  background: rgba(222, 186, 112, 0.18);
}

.char-spell-item.active {
  background: rgba(222, 186, 112, 0.28);
}

.char-spell-name {
  font-size: 0.9rem;
  font-weight: 600;
}

.char-spell-meta {
  font-size: 0.78rem;
  opacity: 0.8;
}

.character-details {
  flex: 1;
  padding: 1rem;
  overflow-y: auto;
  box-sizing: border-box;
}

.details-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 0.8rem;
  background: rgba(17, 12, 7, 0.96);
  border-radius: 0.75rem;
  border: 1px solid rgba(255, 255, 255, 0.06);
  padding: 0.75rem 0.9rem;
  box-sizing: border-box;
}

.details-header-main {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  flex: 1;
}

.details-header h2 {
  margin: 0;
}

.details-header-actions {
  display: flex;
  gap: 0.4rem;
}

.edit-btn,
.delete-btn {
  cursor: pointer;
  border-radius: 999px;
  padding: 0.3rem 0.8rem;
  font-size: 0.8rem;
  font-weight: 600;
  border: 1px solid transparent;
}

.edit-btn {
  background: rgba(222, 186, 112, 0.9);
  color: #120d07;
}

.edit-btn:hover {
  background: rgba(232, 199, 132, 1);
}

.delete-btn {
  background: rgba(160, 48, 48, 0.9);
  color: #fceae8;
}

.delete-btn:hover {
  background: rgba(185, 60, 60, 1);
}

.spell-details {
  margin-top: 0.25rem;
}

.no-spell-selected {
  opacity: 0.7;
  font-style: italic;
  margin-top: 1rem;
}

.spell-card {
  background: rgba(17, 12, 7, 0.96);
  border-radius: 0.75rem;
  padding: 0.75rem 0.9rem;
  border: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  margin-top: 0.8rem;
}

.spell-card-header {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  align-items: flex-start;
}

.spell-name {
  margin: 0;
  font-size: 1.3rem;
  font-weight: 600;
}

.spell-meta {
  display: flex;
  gap: 0.3rem;
  flex-wrap: wrap;
}

.spell-line {
  display: flex;
  gap: 0.4rem;
  font-size: 0.9rem;
}

.spell-line strong {
  min-width: 110px;
  font-weight: 600;
}

.spell-line--props {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
}

.prop-line {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.spell-footer {
  margin-top: 0.3rem;
}

.spell-description {
  margin: 0;
  font-size: 0.9rem;
  opacity: 0.92;
  white-space: pre-wrap;
}

.no-results-card {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  gap: 0.9rem;
  padding: 1.5rem 1.25rem;
  margin: 2rem auto 0;
  width: 90%;
  max-width: 90%;
  height: 90%;
  max-height: 90%;
  border-radius: 0.75rem;
  background: rgba(12, 8, 4, 0.9);
  border: 1px solid rgba(255, 255, 255, 0.06);
  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.4);
}

.no-results-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}

.no-results-image {
  width: 256px;
  height: 256px;
  object-fit: contain;
  opacity: 0.8;
  filter: drop-shadow(0 0 4px rgba(0, 0, 0, 0.4));
}

.confirm-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
}

.confirm-card {
  background: rgba(17, 12, 7, 0.97);
  border-radius: 0.85rem;
  padding: 1.25rem 1.5rem;
  border: 1px solid rgba(255, 255, 255, 0.09);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);
  max-width: 420px;
  width: 100%;
  box-sizing: border-box;
}

.confirm-title {
  margin: 0 0 0.5rem;
  font-size: 1.1rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.confirm-text {
  margin: 0 0 1rem;
  font-size: 0.9rem;
  opacity: 0.9;
}

.confirm-text strong {
  font-weight: 600;
}

.confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}

.btn {
  border-radius: 999px;
  border: 1px solid transparent;
  padding: 0.35rem 1rem;
  font-size: 0.85rem;
  cursor: pointer;
  font-weight: 600;
}

.btn--ghost {
  background: transparent;
  border-color: rgba(255, 255, 255, 0.25);
  color: #f6eddc;
}

.btn--ghost:hover {
  border-color: rgba(255, 255, 255, 0.45);
}

.btn--danger {
  background: rgba(160, 48, 48, 0.96);
  color: #fceae8;
  border-color: rgba(193, 72, 72, 1);
}

.btn--danger:hover {
  background: rgba(185, 60, 60, 1);
}

.mobile-back {
  display: none;
}

@media (max-width: 768px) {
  .characters-view {
    flex-direction: column;
    gap: 0;
  }

  .characters-pane {
    width: 100%;
    flex: 1 1 auto;
    min-height: 0;
    order: 2;
  }

  .character-details {
    order: 1;
    flex: 1 1 auto;
    padding: 0.75rem;
  }

  .mobile-back {
    display: inline-flex;
    align-self: flex-start;
    border: 1px solid rgba(255, 255, 255, 0.25);
    background: rgba(17, 12, 7, 0.9);
    color: #f6eddc;
    border-radius: 999px;
    padding: 0.4rem 0.9rem;
    font-size: 0.85rem;
    cursor: pointer;
  }

  .mobile-back--block {
    margin-bottom: 0.75rem;
  }

  .details-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.6rem;
  }

  /* Étape 1 : liste des personnages seule. */
  .characters-view--list .char-spells,
  .characters-view--list .character-details {
    display: none;
  }

  /* Étape 2 : en-tête du personnage + liste de ses sorts. */
  .characters-view--spells .characters-list,
  .characters-view--spells .spell-details {
    display: none;
  }

  .characters-view--spells .character-details {
    flex: 0 0 auto;
    padding-bottom: 0;
  }

  /* Étape 3 : détail du sort seul. */
  .characters-view--detail .characters-pane,
  .characters-view--detail .details-header {
    display: none;
  }

  .spell-line {
    flex-wrap: wrap;
  }
}
</style>
