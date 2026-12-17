import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { compareFr } from '../utils/collator'
import type { DataApi } from '../../../shared/types/DataApi'
import type { SeedSpell, Spell } from '../../../shared/types/Spell'
import type { Character } from '../../../shared/types/Character'

/**
 * Stockage mobile : deux fichiers JSON dans le dossier privé de l'application.
 * Toutes les données tiennent en mémoire (≈ 500 sorts), comme côté desktop où
 * les stores chargent déjà l'intégralité des tables.
 */
const SPELLS_FILE = 'spells.json'
const CHARACTERS_FILE = 'characters.json'

async function readJson<T>(path: string): Promise<T | null> {
  try {
    const { data } = await Filesystem.readFile({
      path,
      directory: Directory.Data,
      encoding: Encoding.UTF8
    })
    return JSON.parse(typeof data === 'string' ? data : await data.text()) as T
  } catch {
    return null
  }
}

async function writeJson(path: string, value: unknown): Promise<void> {
  await Filesystem.writeFile({
    path,
    directory: Directory.Data,
    encoding: Encoding.UTF8,
    data: JSON.stringify(value)
  })
}

function sortSpells(spells: Spell[]): Spell[] {
  return spells.sort((a, b) => a.level - b.level || compareFr(a.name, b.name))
}

let spells: Spell[] = []
let characters: Character[] = []

/**
 * Même règle que syncBaseSpells() côté desktop : les sorts de spells.seed.json
 * sont les « sorts de base ». On ajoute ceux qui manquent (premier lancement ou
 * mise à jour de l'app) et on marque les autres isBase, sans toucher aux
 * modifications de l'utilisateur (texte, masquage).
 */
async function init(): Promise<void> {
  const [storedSpells, storedCharacters] = await Promise.all([
    readJson<Spell[]>(SPELLS_FILE),
    readJson<Character[]>(CHARACTERS_FILE)
  ])
  characters = storedCharacters ?? []

  const { default: seed } = (await import('../../../shared/data/spells.seed.json')) as {
    default: SeedSpell[]
  }
  const seedIds = new Set(seed.map((s) => s.id))

  const stored = (storedSpells ?? []).map((s) => ({
    ...s,
    isBase: seedIds.has(s.id),
    hidden: s.hidden ?? false
  }))
  const storedIds = new Set(stored.map((s) => s.id))
  const missing = seed
    .filter((s) => !storedIds.has(s.id))
    .map((s) => ({ ...s, isBase: true, hidden: false }))

  spells = sortSpells([...stored, ...missing])

  const changed =
    !storedSpells ||
    missing.length > 0 ||
    storedSpells.some((s, i) => s.isBase !== stored[i].isBase || s.hidden !== stored[i].hidden)
  if (changed) await writeJson(SPELLS_FILE, spells)
}

const ready = init()

// Les écritures sont sérialisées pour qu'un fichier ne soit jamais écrit deux fois en parallèle.
let writeQueue: Promise<void> = Promise.resolve()
function persist(path: string, value: unknown): Promise<void> {
  const snapshot = JSON.parse(JSON.stringify(value))
  writeQueue = writeQueue.then(() => writeJson(path, snapshot))
  return writeQueue
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value))

export const mobileApi: DataApi = {
  async getAppVersion() {
    return __APP_VERSION__
  },

  async getSpells() {
    await ready
    return clone(spells)
  },

  async getSpellById(id) {
    await ready
    const spell = spells.find((s) => s.id === id)
    return spell ? clone(spell) : null
  },

  async upsertSpell(spell) {
    await ready
    const index = spells.findIndex((s) => s.id === spell.id)
    // isBase n'est jamais modifiable : c'est l'application qui décide qu'un sort est « de base ».
    const copy = { ...clone(spell), isBase: index !== -1 && spells[index].isBase }
    if (index === -1) spells.push(copy)
    else spells[index] = copy
    sortSpells(spells)
    await persist(SPELLS_FILE, spells)
  },

  /** Supprime un sort personnalisé. Un sort de base ne peut être que masqué (hidden). */
  async deleteSpell(id) {
    await ready
    spells = spells.filter((s) => s.id !== id || s.isBase)
    await persist(SPELLS_FILE, spells)
  },

  async getCharacters() {
    await ready
    return clone(characters)
  },

  async getCharacterById(id) {
    await ready
    const character = characters.find((c) => c.id === id)
    return character ? clone(character) : null
  },

  async saveCharacter(character) {
    await ready
    const copy = clone(character)
    const index = characters.findIndex((c) => c.id === character.id)
    if (index === -1) characters.push(copy)
    else characters[index] = copy
    await persist(CHARACTERS_FILE, characters)
  },

  async deleteCharacter(id) {
    await ready
    characters = characters.filter((c) => c.id !== id)
    await persist(CHARACTERS_FILE, characters)
  }
}
