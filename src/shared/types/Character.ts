import type { Class } from './Class'

export interface Character {
  id: string
  name: string
  class: Class
  spellIds: string[]
}

export type CharacterId = Character['id']
