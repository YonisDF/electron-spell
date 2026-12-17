/**
 * Exporte les sorts de spells.db vers src/shared/data/spells.seed.json.
 * Ce fichier contient les « sorts de base » de l'application (desktop et mobile).
 *
 * better-sqlite3 est compilé pour Electron (postinstall), donc le script
 * se relance lui-même via le binaire Electron en mode Node.
 *
 * Usage : npm run export:seed
 */
const path = require('path')
const fs = require('fs')
const { spawnSync } = require('child_process')

if (!process.versions.electron) {
  const electronBinary = require('electron')
  const result = spawnSync(electronBinary, [__filename], {
    stdio: 'inherit',
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }
  })
  process.exit(result.status ?? 1)
}

const Database = require('better-sqlite3')

const root = path.resolve(__dirname, '..')
const dbPath = path.join(root, 'spells.db')
const outPath = path.join(root, 'src', 'shared', 'data', 'spells.seed.json')

function parseClasses(value) {
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const db = new Database(dbPath, { readonly: true, fileMustExist: true })
const rows = db.prepare('SELECT * FROM spells ORDER BY level, name').all()
db.close()

const spells = rows.map((row) => ({
  id: row.id,
  name: row.name,
  level: row.level,
  school: row.school,
  castingTime: row.castingTime,
  range: row.range,
  spellComponents: {
    verbal: row.components_verbal === 1,
    somatic: row.components_somatic === 1,
    material: row.components_material
  },
  duration: row.duration,
  description: row.description,
  classes: parseClasses(row.classes),
  concentration: row.concentration === 1,
  ritual: row.ritual === 1
}))

fs.mkdirSync(path.dirname(outPath), { recursive: true })
fs.writeFileSync(outPath, JSON.stringify(spells) + '\n', 'utf8')
console.log(`${spells.length} sorts exportés vers ${path.relative(root, outPath)}`)
