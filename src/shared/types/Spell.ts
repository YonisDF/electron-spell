import { SpellSchool } from './Spellschool'
import { SpellComponent } from './SpellComponent'
import { Class } from './Class'

export interface Spell {
  id: string
  name: string
  level: number
  school: SpellSchool
  castingTime: string
  range: string
  spellComponents: SpellComponent
  duration: string
  description: string
  classes: Class[]
  concentration: boolean
  ritual: boolean
  /** Sort fourni avec l'application (spells.seed.json) : il peut être masqué, pas supprimé. */
  isBase: boolean
  /** Sort de base masqué par l'utilisateur ; restaurable depuis la liste des sorts. */
  hidden: boolean
}

/** Sort tel qu'il est stocké dans spells.seed.json (les drapeaux sont déduits à l'import). */
export type SeedSpell = Omit<Spell, 'isBase' | 'hidden'>
