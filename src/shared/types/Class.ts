export const ALL_CLASSES = [
  'Artificier',
  'Barbare',
  'Barde',
  'Clerc',
  'Druide',
  'Ensorceleur',
  'Guerrier',
  'Magicien',
  'Moine',
  'Occultiste',
  'Paladin',
  'Rôdeur',
  'Roublard'
] as const

export type Class = (typeof ALL_CLASSES)[number]
