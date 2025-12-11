export const ALL_CLASSES = [
  'Barbare',
  'Barde',
  'Clerc',
  'Druide',
  'Guerrier',
  'Moine',
  'Paladin',
  'Rôdeur',
  'Roublard',
  'Ensorceleur',
  'Occultiste',
  'Magicien',
  'Artificier'
] as const

export type Class = (typeof ALL_CLASSES)[number]
