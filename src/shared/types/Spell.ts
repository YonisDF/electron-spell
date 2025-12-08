import { SpellSchool } from './Spellschool'
import { SpellComponent } from './SpellComponent'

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
}
