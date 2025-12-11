export const ALL_SPELL_SCHOOLS = [
  'Abjuration',
  'Invocation',
  'Divination',
  'Enchantement',
  'Évocation',
  'Illusion',
  'Nécromancie',
  'Transmutation'
] as const

export type SpellSchool = (typeof ALL_SPELL_SCHOOLS)[number]
