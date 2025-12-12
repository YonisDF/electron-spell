export const ALL_SPELL_SCHOOLS = [
  'Abjuration',
  'Divination',
  'Enchantement',
  'Évocation',
  'Illusion',
  'Invocation',
  'Nécromancie',
  'Transmutation'
] as const

export type SpellSchool = (typeof ALL_SPELL_SCHOOLS)[number]
