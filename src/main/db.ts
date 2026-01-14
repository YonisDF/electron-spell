import { app } from 'electron'
import path from 'path'
import Database from 'better-sqlite3'

import type { Spell } from '../shared/types/Spell'
import type { Class } from '../shared/types/Class'
import type { SpellSchool } from '../shared/types/Spellschool'
import type { Character } from '../shared/types/Character'

let db: Database.Database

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

  const dbPath = path.join(app.getPath('userData'), 'spells.db')
  db = new Database(dbPath)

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

      classes TEXT NOT NULL,          -- JSON.stringify(Class[])
      concentration INTEGER NOT NULL, -- 0/1
      ritual INTEGER NOT NULL         -- 0/1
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

  return db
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
    ritual: intToBool(row.ritual)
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
    ritual: boolToInt(spell.ritual)
  }
}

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
  const stmt = db.prepare(`
    INSERT INTO spells (
      id, name, level, school, castingTime, range,
      components_verbal, components_somatic, components_material,
      duration, description, classes, concentration, ritual
    ) VALUES (
      @id, @name, @level, @school, @castingTime, @range,
      @components_verbal, @components_somatic, @components_material,
      @duration, @description, @classes, @concentration, @ritual
    )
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
      ritual = excluded.ritual
  `)

  stmt.run(spellToParams(spell))
}

export function upsertSpells(spells: Spell[]): void {
  const db = getDb()
  const stmt = db.prepare(`
    INSERT INTO spells (
      id, name, level, school, castingTime, range,
      components_verbal, components_somatic, components_material,
      duration, description, classes, concentration, ritual
    ) VALUES (
      @id, @name, @level, @school, @castingTime, @range,
      @components_verbal, @components_somatic, @components_material,
      @duration, @description, @classes, @concentration, @ritual
    )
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
      ritual = excluded.ritual
  `)

  const tx = db.transaction((items: Spell[]) => {
    for (const s of items) stmt.run(spellToParams(s))
  })

  tx(spells)
}

export function deleteSpell(id: string): void {
  const db = getDb()
  db.prepare('DELETE FROM spells WHERE id = ?').run(id)
}

export function replaceAllSpells(spells: Spell[]): void {
  const db = getDb()
  const insert = db.prepare(`
    INSERT INTO spells (
      id, name, level, school, castingTime, range,
      components_verbal, components_somatic, components_material,
      duration, description, classes, concentration, ritual
    ) VALUES (
      @id, @name, @level, @school, @castingTime, @range,
      @components_verbal, @components_somatic, @components_material,
      @duration, @description, @classes, @concentration, @ritual
    )
  `)

  const tx = db.transaction((items: Spell[]) => {
    db.exec('DELETE FROM spells;')
    for (const s of items) insert.run(spellToParams(s))
  })

  tx(spells)
}

// --- CHARACTERS -------------------------------------------------------------
export function getAllCharacters(): Character[] {
  return (
    db
      .prepare('SELECT * FROM characters')
      .all()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((row: any) => ({
        id: row.id,
        name: row.name,
        class: row.class,
        spellIds: JSON.parse(row.spellIds ?? '[]')
      }))
  )
}

export function getCharacterById(id: string): Character | null {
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

export function upsertCharacter(character: Character): void {
  db.prepare(
    `INSERT INTO characters (id, name, class, spellIds)
     VALUES (@id, @name, @class, @spellIds)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       class = excluded.class,
       spellIds = excluded.spellIds`
  ).run({
    ...character,
    spellIds: JSON.stringify(character.spellIds ?? [])
  })
}

export function upsertCharacters(characters: Character[]): void {
  const stmt = db.prepare(
    `INSERT INTO characters (id, name, class, spellIds)
     VALUES (@id, @name, @class, @spellIds)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       class = excluded.class,
       spellIds = excluded.spellIds`
  )

  const tx = db.transaction((chars: Character[]) => {
    for (const c of chars) {
      stmt.run({
        ...c,
        spellIds: JSON.stringify(c.spellIds ?? [])
      })
    }
  })
  tx(characters)
}

export function deleteCharacter(id: string): void {
  db.prepare('DELETE FROM characters WHERE id = ?').run(id)
}

export function replaceAllCharacters(characters: Character[]): void {
  db.prepare('DELETE FROM characters').run()
  upsertCharacters(characters)
}
