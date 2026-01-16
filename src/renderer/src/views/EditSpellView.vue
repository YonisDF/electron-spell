<script setup lang="ts">
import { computed, onMounted, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSpellStore } from '../store/SpellStore'
import type { Spell } from '../../../shared/types/Spell'
import { ALL_SPELL_SCHOOLS, type SpellSchool } from '../../../shared/types/Spellschool'
import { ALL_CLASSES, type Class } from '../../../shared/types/Class'
import '../styles/spell-form.css'

const spellStore = useSpellStore()
const route = useRoute()
const router = useRouter()

const allSchools = ALL_SPELL_SCHOOLS
const allClasses = ALL_CLASSES

const spellId = computed(() => String(route.params.id ?? ''))

interface SpellForm {
  name: string
  level: number | null
  school: SpellSchool | ''
  castingTime: string
  range: string
  verbal: boolean
  somatic: boolean
  material: string
  duration: string
  description: string
  classes: Class[]
  concentration: boolean
  ritual: boolean
}

const emptyForm = (): SpellForm => ({
  name: '',
  level: null,
  school: '',
  castingTime: '',
  range: '',
  verbal: false,
  somatic: false,
  material: '',
  duration: '',
  description: '',
  classes: [],
  concentration: false,
  ritual: false
})

const form = reactive<SpellForm>(emptyForm())
let originalSpell: Spell | null = null

const isValid = computed(() => {
  return (
    form.name.trim().length > 0 &&
    form.level !== null &&
    form.school !== '' &&
    form.description.trim().length > 0
  )
})

function fillFormFromSpell(spell: Spell): void {
  form.name = spell.name
  form.level = spell.level
  form.school = spell.school
  form.castingTime = spell.castingTime
  form.range = spell.range
  form.verbal = !!spell.spellComponents?.verbal
  form.somatic = !!spell.spellComponents?.somatic
  form.material = spell.spellComponents?.material ?? ''
  form.duration = spell.duration
  form.description = spell.description
  form.classes = [...(spell.classes ?? [])]
  form.concentration = !!spell.concentration
  form.ritual = !!spell.ritual
}

function buildUpdatedSpell(): Spell {
  if (!originalSpell) {
    throw new Error('No original spell loaded')
  }

  return {
    ...originalSpell,
    name: form.name.trim(),
    level: form.level ?? 0,
    school: form.school as SpellSchool,
    castingTime: form.castingTime.trim() || '1 action',
    range: form.range.trim() || 'Portée : —',
    spellComponents: {
      verbal: form.verbal,
      somatic: form.somatic,
      material: form.material.trim() || null
    },
    duration: form.duration.trim() || 'Instantanée',
    description: form.description.trim(),
    classes: [...form.classes],
    concentration: form.concentration,
    ritual: form.ritual
  }
}

async function handleSubmit(): Promise<void> {
  if (!isValid.value || !originalSpell) return
  const updated = buildUpdatedSpell()
  await spellStore.update(updated)
  router.push({ name: 'Spells' })
}

function cancel(): void {
  router.push({ name: 'Spells' })
}

onMounted(async () => {
  await spellStore.load()

  originalSpell = spellStore.getById(spellId.value)

  if (!originalSpell) {
    console.warn('[EditSpellView] Spell not found:', spellId.value)
    router.push({ name: 'Spells' })
    return
  }

  fillFormFromSpell(originalSpell)
})
</script>

<template>
  <div class="spell-create-view">
    <section class="spell-form-card">
      <header class="spell-form-header">
        <h2>Éditer un sort</h2>
      </header>

      <form class="spell-form" @submit.prevent="handleSubmit">
        <!-- Ligne 1 : nom, niveau, école -->
        <div class="form-row">
          <label class="field field--wide">
            <span class="field-label">Nom du sort *</span>
            <input v-model="form.name" type="text" class="field-input" required />
          </label>

          <label class="field">
            <span class="field-label">Niveau *</span>
            <select v-model.number="form.level" class="field-input" required>
              <option :value="null" disabled>Choisir...</option>
              <option :value="0">0 - Tour de magie</option>
              <option v-for="lvl in 9" :key="lvl" :value="lvl">{{ lvl }}</option>
            </select>
          </label>

          <label class="field">
            <span class="field-label">École *</span>
            <select v-model="form.school" class="field-input" required>
              <option value="" disabled>Choisir...</option>
              <option v-for="school in allSchools" :key="school" :value="school">
                {{ school }}
              </option>
            </select>
          </label>
        </div>

        <!-- Ligne 2 : incantation, portée, durée -->
        <div class="form-row">
          <label class="field">
            <span class="field-label">Temps d'incantation *</span>
            <input v-model="form.castingTime" type="text" class="field-input" required />
          </label>

          <label class="field">
            <span class="field-label">Portée *</span>
            <input v-model="form.range" type="text" class="field-input" required />
          </label>

          <label class="field">
            <span class="field-label">Durée *</span>
            <input v-model="form.duration" type="text" class="field-input" required />
          </label>
        </div>

        <!-- Ligne 3 : composantes -->
        <div class="form-row form-row--components">
          <div class="field">
            <span class="field-label">Composantes</span>
            <div class="components-group">
              <label class="checkbox">
                <input v-model="form.verbal" type="checkbox" />
                <span>V</span>
              </label>
              <label class="checkbox">
                <input v-model="form.somatic" type="checkbox" />
                <span>S</span>
              </label>
            </div>
          </div>

          <label class="field field--wide">
            <span class="field-label">Matériel</span>
            <input v-model="form.material" type="text" class="field-input" />
          </label>

          <div class="field">
            <span class="field-label">Propriétés</span>
            <div class="components-group">
              <label class="checkbox">
                <input v-model="form.concentration" type="checkbox" />
                <span>Concentration</span>
              </label>
              <label class="checkbox">
                <input v-model="form.ritual" type="checkbox" />
                <span>Rituel</span>
              </label>
            </div>
          </div>
        </div>

        <!-- Ligne 4 : classes -->
        <div class="form-row">
          <label class="field field--wide">
            <span class="field-label">Classes</span>

            <div class="class-choices">
              <label
                v-for="cls in allClasses"
                :key="cls"
                class="class-pill"
                :class="{ 'class-pill--selected': form.classes.includes(cls) }"
              >
                <input v-model="form.classes" type="checkbox" :value="cls" />
                <span>{{ cls }}</span>
              </label>
            </div>
          </label>
        </div>

        <!-- Ligne 5 : description -->
        <div class="form-row">
          <label class="field field--wide">
            <span class="field-label">Description *</span>
            <textarea
              v-model="form.description"
              class="field-input field-input--textarea"
              rows="6"
            />
          </label>
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn--ghost" @click="cancel">Annuler</button>
          <button type="submit" class="btn btn--primary" :disabled="!isValid">
            Enregistrer les changements
          </button>
        </div>
      </form>
    </section>
  </div>
</template>
