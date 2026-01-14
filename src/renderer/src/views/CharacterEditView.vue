<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCharacterStore } from '../store/CharacterStore'
import { useSpellStore } from '../store/SpellStore'
import { ALL_CLASSES, type Class } from '../../../shared/types/Class'
import type { Spell } from '../../../shared/types/Spell'
import type { Character } from '../../../shared/types/Character'

const route = useRoute()
const router = useRouter()
const characterStore = useCharacterStore()
const spellStore = useSpellStore()

const loading = ref(true)
const notFound = ref(false)

const allClasses = ALL_CLASSES

interface CharacterForm {
  name: string
  class: Class | ''
  spellIds: string[]
}

const form = reactive<CharacterForm>({
  name: '',
  class: '',
  spellIds: []
})

const searchQuery = ref('')

const allSpells = computed<Spell[]>(() => spellStore.spells)

const filteredSpells = computed<Spell[]>(() => {
  let list = allSpells.value

  if (form.class) {
    list = list.filter((sp) => sp.classes.includes(form.class as Class))
  }

  const q = searchQuery.value.trim().toLowerCase()
  if (q) {
    list = list.filter((sp) => {
      const haystack = `${sp.name} ${sp.description}`.toLowerCase()
      return haystack.includes(q)
    })
  }

  return [...list].sort((a, b) => {
    if (a.level !== b.level) return a.level - b.level
    return a.name.localeCompare(b.name, 'fr')
  })
})

const isValid = computed(() => {
  return form.name.trim().length > 0 && form.class !== ''
})

function toggleSpell(id: string): void {
  const index = form.spellIds.indexOf(id)
  if (index === -1) {
    form.spellIds.push(id)
  } else {
    form.spellIds.splice(index, 1)
  }
}

function isSpellSelected(id: string): boolean {
  return form.spellIds.includes(id)
}

function buildCharacter(): Character {
  const routeId = route.params.id as string
  return {
    id: routeId,
    name: form.name.trim(),
    class: form.class as Class,
    spellIds: [...form.spellIds]
  }
}

async function handleSubmit(): Promise<void> {
  if (!isValid.value) return

  const character = buildCharacter()
  await characterStore.update(character)
  router.push({ name: 'Characters' })
}

function resetForm(): void {
  const routeId = route.params.id as string
  const existing = characterStore.getById(routeId)
  if (!existing) return

  form.name = existing.name
  form.class = existing.class as Class
  form.spellIds = [...existing.spellIds]
  searchQuery.value = ''
}

function goBack(): void {
  router.push({ name: 'Characters' })
}

onMounted(async () => {
  const id = route.params.id as string

  await spellStore.load()
  await characterStore.load()

  const character = characterStore.getById(id)
  if (!character) {
    notFound.value = true
    loading.value = false
    return
  }

  form.name = character.name
  form.class = character.class as Class
  form.spellIds = [...character.spellIds]

  loading.value = false
})
</script>

<template>
  <div class="character-edit-view">
    <section class="character-form-card">
      <header class="character-form-header">
        <div class="header-left">
          <h2>Modifier un personnage</h2>
          <p>Met à jour son nom, sa classe, et ses sorts connus.</p>
        </div>
        <div class="header-actions">
          <button type="button" class="btn btn--ghost" @click="goBack">
            ← Retour aux personnages
          </button>
        </div>
      </header>

      <div v-if="loading" class="loading">Chargement du personnage...</div>

      <div v-else-if="notFound" class="not-found">
        Aucun personnage trouvé pour cet identifiant.
      </div>

      <form v-else class="character-form" @submit.prevent="handleSubmit">
        <div class="form-row">
          <label class="field field--wide">
            <span class="field-label">Nom *</span>
            <input v-model="form.name" type="text" class="field-input" required />
          </label>

          <label class="field">
            <span class="field-label">Classe *</span>
            <select v-model="form.class" class="field-input" required>
              <option value="" disabled>Choisir...</option>
              <option v-for="cls in allClasses" :key="cls" :value="cls">
                {{ cls }}
              </option>
            </select>
          </label>
        </div>

        <div class="form-row">
          <label class="field field--wide">
            <span class="field-label">Recherche de sorts</span>
            <input
              v-model="searchQuery"
              type="text"
              class="field-input"
              placeholder="Rechercher par nom ou description..."
            />
          </label>
        </div>

        <div class="form-row">
          <label class="field field--wide">
            <span class="field-label">Sorts connus</span>

            <div v-if="allSpells.length === 0" class="hint">
              Aucun sort disponible pour le moment.
            </div>

            <div v-else-if="filteredSpells.length === 0" class="hint">
              Aucun sort ne correspond aux filtres actuels.
            </div>

            <div v-else class="spell-choices">
              <label
                v-for="sp in filteredSpells"
                :key="sp.id"
                class="spell-pill"
                :class="{ 'spell-pill--selected': isSpellSelected(sp.id) }"
              >
                <input
                  type="checkbox"
                  :value="sp.id"
                  :checked="isSpellSelected(sp.id)"
                  @change="toggleSpell(sp.id)"
                />
                <span class="spell-pill-main">
                  <span class="spell-pill-name">
                    {{ sp.name }}
                  </span>
                  <span class="spell-pill-meta"> Niv. {{ sp.level }} · {{ sp.school }} </span>
                </span>
              </label>
            </div>
          </label>
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn--ghost" @click="resetForm">
            Réinitialiser les modifications
          </button>
          <button type="submit" class="btn btn--primary" :disabled="!isValid">
            Enregistrer les modifications
          </button>
        </div>
      </form>
    </section>
  </div>
</template>

<style scoped>
.character-edit-view {
  height: 100%;
  padding: 1.5rem;
  box-sizing: border-box;
  display: flex;
  justify-content: center;
  overflow: auto;
}

.character-form-card {
  width: 100%;
  max-width: 900px;
  background: rgba(15, 10, 6, 0.96);
  border-radius: 0.9rem;
  border: 1px solid rgba(255, 255, 255, 0.06);
  padding: 1.5rem 1.75rem 1.25rem;
  box-sizing: border-box;
}

.character-form-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  margin-bottom: 1rem;
}

.header-left h2 {
  margin: 0;
  font-size: 1.4rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.header-left p {
  margin: 0.25rem 0 0;
  font-size: 0.9rem;
  opacity: 0.8;
}

.header-actions {
  display: flex;
  align-items: center;
}

.character-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.loading,
.notFound,
.not-found {
  font-size: 0.95rem;
  opacity: 0.85;
}

.form-row {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  min-width: 180px;
  flex: 1;
}

.field--wide {
  flex: 2;
  min-width: 260px;
}

.field-label {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  opacity: 0.85;
}

.field-input {
  border-radius: 0.45rem;
  border: 1px solid rgba(255, 255, 255, 0.18);
  padding: 0.4rem 0.6rem;
  font-size: 0.9rem;
  background: rgba(10, 7, 4, 0.9);
  color: #f6eddc;
  outline: none;
}

.field-input:focus {
  border-color: rgba(222, 186, 112, 0.9);
  box-shadow: 0 0 0 1px rgba(222, 186, 112, 0.35);
}

.hint {
  font-size: 0.8rem;
  opacity: 0.75;
  margin-top: 0.25rem;
  font-style: italic;
}

.spell-choices {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin-top: 0.25rem;
  max-height: 260px;
  overflow-y: auto;
  padding-right: 0.25rem;
}

.spell-pill {
  display: flex;
  align-items: flex-start;
  gap: 0.45rem;
  padding: 0.35rem 0.5rem;
  border-radius: 0.45rem;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(15, 10, 6, 0.9);
  cursor: pointer;
  transition:
    background 0.12s ease,
    border-color 0.12s ease,
    transform 0.08s ease;
}

.spell-pill input {
  margin-top: 0.15rem;
  cursor: pointer;
}

.spell-pill-main {
  display: flex;
  flex-direction: column;
}

.spell-pill-name {
  font-size: 0.9rem;
  font-weight: 600;
}

.spell-pill-meta {
  font-size: 0.78rem;
  opacity: 0.8;
}

.spell-pill:hover {
  border-color: rgba(222, 186, 112, 0.7);
  background: rgba(222, 186, 112, 0.1);
}

.spell-pill--selected {
  border-color: rgba(255, 224, 150, 0.95);
  background: rgba(222, 186, 112, 0.22);
  transform: translateY(-1px);
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.btn {
  border-radius: 999px;
  border: 1px solid transparent;
  padding: 0.4rem 1.1rem;
  font-size: 0.9rem;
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

.btn--primary {
  background: rgba(222, 186, 112, 0.9);
  color: #120d07;
}

.btn--primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn--primary:not(:disabled):hover {
  background: rgba(232, 199, 132, 1);
}
</style>
