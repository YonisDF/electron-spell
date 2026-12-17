import { app } from 'electron'
import path from 'path'
import Database from 'better-sqlite3'
import { existsSync, copyFileSync } from 'fs'

import type { SeedSpell, Spell } from '../shared/types/Spell'
import seedSpells from '../shared/data/spells.seed.json'
import type { Class } from '../shared/types/Class'
import type { SpellSchool } from '../shared/types/Spellschool'
import type { Character } from '../shared/types/Character'

let db: Database.Database | null = null

function boolToInt(v: boolean): 0 | 1 {
  return v ? 1 : 0
}
function intToBool(v: unknown): boolean {
  return v === 1 || v === true
}

function safeParseClasses(value: unknown): Class[] {
  if (typeof value !== 'string' || value.trim() === '') return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? (parsed as Class[]) : []
  } catch {
    return []
  }
}

export function getDb(): Database.Database {
  if (db) return db

  const dbFileName = 'spells.db'
  const userDbPath = path.join(app.getPath('userData'), dbFileName)

  if (app.isPackaged) {
    if (!existsSync(userDbPath)) {
      const bundledPath = path.join(process.resourcesPath, dbFileName)
      if (existsSync(bundledPath)) {
        copyFileSync(bundledPath, userDbPath)
      }
    }
  }

  db = new Database(userDbPath)

  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  db.exec(`
    CREATE TABLE IF NOT EXISTS spells (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      level INTEGER NOT NULL,
      school TEXT NOT NULL,
      castingTime TEXT NOT NULL,
      range TEXT NOT NULL,

      components_verbal INTEGER NOT NULL,
      components_somatic INTEGER NOT NULL,
      components_material TEXT,

      duration TEXT NOT NULL,
      description TEXT NOT NULL,

      classes TEXT NOT NULL,
      concentration INTEGER NOT NULL,
      ritual INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_spells_level ON spells(level);
    CREATE INDEX IF NOT EXISTS idx_spells_school ON spells(school);
    CREATE INDEX IF NOT EXISTS idx_spells_name ON spells(name);

    CREATE TABLE IF NOT EXISTS characters (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      class TEXT NOT NULL,
      spellIds TEXT DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS character_spells (
      character_id TEXT NOT NULL,
      spell_id TEXT NOT NULL,
      PRIMARY KEY (character_id, spell_id),
      FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE,
      FOREIGN KEY (spell_id)    REFERENCES spells(id)      ON DELETE CASCADE
    );
  `)

  migrateSpellFlags(db)
  syncBaseSpells(db)

  return db
}

/** Ajoute les colonnes is_base / hidden aux bases créées avant leur apparition. */
function migrateSpellFlags(db: Database.Database): void {
  const columns = db.prepare<[], { name: string }>("PRAGMA table_info('spells')").all()
  const names = new Set(columns.map((c) => c.name))
  if (!names.has('is_base')) {
    db.exec('ALTER TABLE spells ADD COLUMN is_base INTEGER NOT NULL DEFAULT 0')
  }
  if (!names.has('hidden')) {
    db.exec('ALTER TABLE spells ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0')
  }
}

/**
 * Les sorts de spells.seed.json sont les « sorts de base » : on ajoute ceux qui
 * manquent et on marque les autres is_base = 1, sans toucher aux modifications
 * de l'utilisateur (texte, masquage).
 */
function syncBaseSpells(db: Database.Database): void {
  const stmt = db.prepare(`${INSERT_SPELL_SQL} ON CONFLICT(id) DO UPDATE SET is_base = 1`)
  const tx = db.transaction((items: SeedSpell[]) => {
    for (const s of items) stmt.run(spellToParams({ ...s, isBase: true, hidden: false }))
  })
  tx(seedSpells as SeedSpell[])
}

// --- SPELLS -------------------------------------------------------------

type SpellRow = {
  id: string
  name: string
  level: number
  school: string
  castingTime: string
  range: string
  components_verbal: number
  components_somatic: number
  components_material: string | null
  duration: string
  description: string
  classes: string
  concentration: number
  ritual: number
  is_base: number
  hidden: number
}

function rowToSpell(row: SpellRow): Spell {
  return {
    id: row.id,
    name: row.name,
    level: row.level,
    school: row.school as SpellSchool,
    castingTime: row.castingTime,
    range: row.range,
    spellComponents: {
      verbal: intToBool(row.components_verbal),
      somatic: intToBool(row.components_somatic),
      material: row.components_material
    },
    duration: row.duration,
    description: row.description,
    classes: safeParseClasses(row.classes),
    concentration: intToBool(row.concentration),
    ritual: intToBool(row.ritual),
    isBase: intToBool(row.is_base),
    hidden: intToBool(row.hidden)
  }
}

// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
function spellToParams(spell: Spell) {
  return {
    id: spell.id,
    name: spell.name,
    level: spell.level,
    school: spell.school,
    castingTime: spell.castingTime,
    range: spell.range,

    components_verbal: boolToInt(spell.spellComponents.verbal),
    components_somatic: boolToInt(spell.spellComponents.somatic),
    components_material: spell.spellComponents.material,

    duration: spell.duration,
    description: spell.description,

    classes: JSON.stringify(spell.classes ?? []),
    concentration: boolToInt(spell.concentration),
    ritual: boolToInt(spell.ritual),
    is_base: boolToInt(spell.isBase),
    hidden: boolToInt(spell.hidden)
  }
}

const INSERT_SPELL_SQL = `
  INSERT INTO spells (
    id, name, level, school, castingTime, range,
    components_verbal, components_somatic, components_material,
    duration, description, classes, concentration, ritual, is_base, hidden
  ) VALUES (
    @id, @name, @level, @school, @castingTime, @range,
    @components_verbal, @components_somatic, @components_material,
    @duration, @description, @classes, @concentration, @ritual, @is_base, @hidden
  )`

// is_base n'est jamais mis à jour : c'est l'application qui décide qu'un sort est « de base ».
const UPSERT_SPELL_SQL = `${INSERT_SPELL_SQL}
  ON CONFLICT(id) DO UPDATE SET
    name = excluded.name,
    level = excluded.level,
    school = excluded.school,
    castingTime = excluded.castingTime,
    range = excluded.range,
    components_verbal = excluded.components_verbal,
    components_somatic = excluded.components_somatic,
    components_material = excluded.components_material,
    duration = excluded.duration,
    description = excluded.description,
    classes = excluded.classes,
    concentration = excluded.concentration,
    ritual = excluded.ritual,
    hidden = excluded.hidden`

export function getAllSpells(): Spell[] {
  const db = getDb()
  const rows = db.prepare<[], SpellRow>('SELECT * FROM spells ORDER BY level, name').all()
  return rows.map(rowToSpell)
}

export function getSpellById(id: string): Spell | null {
  const db = getDb()
  const row = db.prepare<[string], SpellRow>('SELECT * FROM spells WHERE id = ?').get(id)
  return row ? rowToSpell(row) : null
}

export function upsertSpell(spell: Spell): void {
  const db = getDb()
  db.prepare(UPSERT_SPELL_SQL).run(spellToParams(spell))
}

export function upsertSpells(spells: Spell[]): void {
  const db = getDb()
  const stmt = db.prepare(UPSERT_SPELL_SQL)

  const tx = db.transaction((items: Spell[]) => {
    for (const s of items) stmt.run(spellToParams(s))
  })

  tx(spells)
}

/** Supprime un sort personnalisé. Un sort de base ne peut être que masqué (hidden). */
export function deleteSpell(id: string): void {
  const db = getDb()
  db.prepare('DELETE FROM spells WHERE id = ? AND is_base = 0').run(id)
}

export function replaceAllSpells(spells: Spell[]): void {
  const db = getDb()
  const insert = db.prepare(INSERT_SPELL_SQL)

  const tx = db.transaction((items: Spell[]) => {
    db.exec('DELETE FROM spells;')
    for (const s of items) insert.run(spellToParams(s))
  })

  tx(spells)
}

// --- CHARACTERS -------------------------------------------------------------

export function getAllCharacters(): Character[] {
  const db = getDb()
  const rows = db.prepare('SELECT * FROM characters').all() as {
    id: string
    name: string
    class: string
    spellIds?: string | null
  }[]

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    class: row.class as Character['class'],
    spellIds: JSON.parse(row.spellIds ?? '[]')
  }))
}

export function saveCharacter(character: Character): void {
  const db = getDb()
  db.prepare(
    `INSERT INTO characters (id, name, class, spellIds)
     VALUES (@id, @name, @class, @spellIds)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       class = excluded.class,
       spellIds = excluded.spellIds`
  ).run({
    id: character.id,
    name: character.name,
    class: character.class,
    spellIds: JSON.stringify(character.spellIds)
  })
}

export function getCharacterById(id: string): Character | null {
  const db = getDb()
  const row = db.prepare('SELECT * FROM characters WHERE id = ?').get(id) as
    | { id: string; name: string; class: string; spellIds?: string | null }
    | undefined

  if (!row) return null

  return {
    id: row.id,
    name: row.name,
    class: row.class as Character['class'],
    spellIds: JSON.parse(row.spellIds ?? '[]')
  }
}

export function deleteCharacter(id: string): void {
  const db = getDb()
  db.prepare('DELETE FROM characters WHERE id = ?').run(id)
}
